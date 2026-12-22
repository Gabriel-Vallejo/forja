// La infraestructura de desplegar.sh como código (fase 5). Todavía NO se ha aplicado ni comparado con Azure:
// antes de usarla, `az deployment group what-if` (ver infra/README.md). Hasta entonces manda desplegar.sh.
// Las imágenes se compilan y suben aparte: primero `registroSolo=true`, luego las imágenes y luego todo.
targetScope = 'resourceGroup'

param location string = resourceGroup().location

@description('El SUFIJO de .env.azure: con él los nombres coinciden con los que creó desplegar.sh.')
param sufijo string

@description('Solo crea el registro de imágenes, para poder subirlas antes del resto.')
param registroSolo bool = false

param versionImagen string = ''
@minValue(0)
@maxValue(1)
param replicasMinimas int = 1
@description('Que el backend llame al vision-service. Apagado hasta que la asesoría dé el visto bueno.')
param activarVision bool = false

@secure()
param mysqlPassword string
param jwtKid string
@secure()
param jwtClavePrivada string
param cifradoKid string
@secure()
param cifradoClave string
@secure()
param visionToken string
@secure()
param workerToken string

var app = 'forja-api'
var appVision = 'forja-vision'

resource registro 'Microsoft.ContainerRegistry/registries@2023-07-01' = {
  name: 'forja${sufijo}'
  location: location
  sku: { name: 'Basic' }
  properties: { adminUserEnabled: true }
}

resource mysql 'Microsoft.DBforMySQL/flexibleServers@2023-12-30' = if (!registroSolo) {
  name: 'forja-mysql-${sufijo}'
  location: location
  sku: { name: 'Standard_B1ms', tier: 'Burstable' }
  properties: {
    administratorLogin: 'forja'
    administratorLoginPassword: mysqlPassword
    version: '8.4'
    storage: { storageSizeGB: 20 }
    backup: { backupRetentionDays: 7 }
  }

  resource base 'databases' = {
    name: 'forja'
  }

  // shortcut: acceso público solo desde servicios de Azure, como en desplegar.sh. La red privada cambia el coste y
  // obliga a recrear el servidor: se decide aparte.
  resource servicios 'firewallRules' = {
    name: 'servicios-de-azure'
    properties: { startIpAddress: '0.0.0.0', endIpAddress: '0.0.0.0' }
  }
}

resource email 'Microsoft.Communication/emailServices@2023-04-01' = if (!registroSolo) {
  name: 'forja-email-${sufijo}'
  location: 'global'
  properties: { dataLocation: 'Europe' }

  resource dominio 'domains' = {
    name: 'AzureManagedDomain'
    location: 'global'
    properties: { domainManagement: 'AzureManaged' }
  }
}

resource correo 'Microsoft.Communication/communicationServices@2023-04-01' = if (!registroSolo) {
  name: 'forja-correo-${sufijo}'
  location: 'global'
  properties: {
    dataLocation: 'Europe'
    linkedDomains: [email::dominio.id]
  }
}

resource entorno 'Microsoft.App/managedEnvironments@2024-03-01' = if (!registroSolo) {
  name: 'forja-entorno'
  location: location
  properties: {}
}

var credencialesRegistro = [
  { server: registro.properties.loginServer, username: registro.name, passwordSecretRef: 'registro' }
]

resource vision 'Microsoft.App/containerApps@2024-03-01' = if (!registroSolo) {
  name: appVision
  location: location
  properties: {
    managedEnvironmentId: entorno.id
    configuration: {
      // Exterior con token: en este entorno el backend no llega a una app interna.
      ingress: { external: true, targetPort: 8000, transport: 'auto' }
      registries: credencialesRegistro
      secrets: [
        { name: 'registro', value: registro.listCredentials().passwords[0].value }
        { name: 'vision-token', value: visionToken }
      ]
    }
    template: {
      containers: [
        {
          name: appVision
          image: '${registro.properties.loginServer}/forja-vision:${versionImagen}'
          resources: { cpu: json('1.0'), memory: '2Gi' }
          env: [{ name: 'FORJA_VISION_TOKEN', secretRef: 'vision-token' }]
        }
      ]
      scale: { minReplicas: 0, maxReplicas: 1 }
    }
  }
}

resource backend 'Microsoft.App/containerApps@2024-03-01' = if (!registroSolo) {
  name: app
  location: location
  properties: {
    managedEnvironmentId: entorno.id
    configuration: {
      ingress: { external: true, targetPort: 8080, transport: 'auto' }
      registries: credencialesRegistro
      secrets: [
        { name: 'registro', value: registro.listCredentials().passwords[0].value }
        { name: 'mysql-password', value: mysqlPassword }
        { name: 'jwt-clave', value: jwtClavePrivada }
        { name: 'cifrado-clave', value: cifradoClave }
        { name: 'correo-cadena', value: correo!.listKeys().primaryConnectionString }
        { name: 'vision-token', value: visionToken }
        { name: 'worker-token', value: workerToken }
      ]
    }
    template: {
      containers: [
        {
          name: app
          image: '${registro.properties.loginServer}/forja-backend:${versionImagen}'
          resources: { cpu: json('0.5'), memory: '1Gi' }
          env: [
            { name: 'MYSQL_HOST', value: mysql!.properties.fullyQualifiedDomainName }
            { name: 'MYSQL_PUERTO', value: '3306' }
            { name: 'MYSQL_DATABASE', value: 'forja' }
            { name: 'MYSQL_USER', value: 'forja' }
            { name: 'MYSQL_PASSWORD', secretRef: 'mysql-password' }
            { name: 'FORJA_JWT_KID_ACTUAL', value: jwtKid }
            { name: 'FORJA_JWT_CLAVE_PRIVADA_ACTUAL', secretRef: 'jwt-clave' }
            { name: 'FORJA_CIFRADO_KID_ACTUAL', value: cifradoKid }
            { name: 'FORJA_CIFRADO_CLAVE_ACTUAL', secretRef: 'cifrado-clave' }
            { name: 'FORJA_CORREO_CADENA_CONEXION', secretRef: 'correo-cadena' }
            { name: 'FORJA_CORREO_REMITENTE', value: 'DoNotReply@${email::dominio!.properties.mailFromSenderDomain}' }
            { name: 'FORJA_CORREO_URL_ENLACES', value: 'https://${app}.${entorno!.properties.defaultDomain}' }
            // Detrás del ingress de Azure la IP del cliente sale de X-Forwarded-For (el límite de intentos va por IP).
            { name: 'SERVER_FORWARD_HEADERS_STRATEGY', value: 'native' }
            {
              name: 'FORJA_VISION_URL'
              value: activarVision ? 'https://${appVision}.${entorno!.properties.defaultDomain}' : ''
            }
            { name: 'FORJA_VISION_TOKEN', secretRef: 'vision-token' }
            { name: 'FORJA_WORKER_TOKEN', secretRef: 'worker-token' }
          ]
        }
      ]
      scale: { minReplicas: replicasMinimas, maxReplicas: 1 }
    }
  }
}

output url string = registroSolo ? '' : 'https://${backend!.properties.configuration.ingress.fqdn}'
