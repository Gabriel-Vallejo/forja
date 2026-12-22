// Los valores salen de .env.azure, cargado antes en la terminal: aquí no hay ningún secreto.
//   set -a; . infra/azure/.env.azure; set +a
using 'main.bicep'

param sufijo = readEnvironmentVariable('SUFIJO')
param versionImagen = readEnvironmentVariable('VERSION', '')
param mysqlPassword = readEnvironmentVariable('MYSQL_PASSWORD')
param jwtKid = readEnvironmentVariable('FORJA_JWT_KID_ACTUAL')
param jwtClavePrivada = readEnvironmentVariable('FORJA_JWT_CLAVE_PRIVADA_ACTUAL')
param cifradoKid = readEnvironmentVariable('FORJA_CIFRADO_KID_ACTUAL')
param cifradoClave = readEnvironmentVariable('FORJA_CIFRADO_CLAVE_ACTUAL')
param visionToken = readEnvironmentVariable('FORJA_VISION_TOKEN')
param workerToken = readEnvironmentVariable('FORJA_WORKER_TOKEN')
