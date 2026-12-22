# Registro de Forja en la verificación de desarrolladores de Android

Preparación para registrar el paquete. Nada de esto está enviado: la verificación de identidad y la aceptación de condiciones las hace Gabriel.

## Datos del paquete

| Campo | Valor |
|---|---|
| Nombre de la app | Forja |
| Paquete | `io.github.gabrielvallejo.forja` |
| Huella SHA-256 del certificado de firma | `4D:60:51:15:6D:5C:96:EF:F8:AD:AF:6B:66:A5:85:A1:7D:CE:67:14:B1:16:89:A3:37:E2:5C:80:88:97:B4:B3` |
| Titular del certificado | `CN=Forja, O=Gabriel Vallejo, C=ES` (válido hasta 2054) |
| Última versión publicada | 0.1.11 (`versionCode` 12), APK en GitHub Releases |
| SDK objetivo | 36 |
| Distribución | APK fuera de Google Play |

La huella es pública (va dentro de cada APK). La clave privada y su contraseña están fuera del repo y no se copian aquí.

## Cómo comprobar la huella

```bash
apksigner verify --print-certs forja-0.1.11.apk
```

Comprobado el 22 de diciembre de 2026: coincide con la clave de `~/.config/forja/forja-release.jks` y con los APK locales de la 0.1.0 a la 0.1.11.

## Elegir el tipo de cuenta

Consultado el 22 de diciembre de 2026 en la [guía de Android Developer Console](https://developer.android.com/developer-verification/guides/android-developer-console) y en la de [distribución limitada](https://developer.android.com/developer-verification/guides/limited-distribution).

| | Limitada (estudiantes y aficionados) | Completa |
|---|---|---|
| Coste | Gratis | 25 $ |
| Alcance | Hasta 50 dispositivos autorizados uno a uno, sin uso comercial | Sin límite |
| Requisitos | Cuenta de Google con verificación en dos pasos, perfil de pagos y correo de contacto | Documento de identidad, justificante de domicilio, correo y teléfono |
| Cambio | Se puede pasar a completa | No se puede volver a limitada |

Para un APK que cualquiera descarga de GitHub, la limitada se queda corta. La decisión es de Gabriel.

## Plazos

La exigencia empezó el 30 de septiembre de 2026 en Brasil, Indonesia, Singapur y Tailandia. España entra en el despliegue mundial de 2027, sin fecha concreta publicada. La instalación por ADB no exige registro.

## Pasos (los hace Gabriel)

1. Crear la cuenta en <https://android.google.com/developerconsole> y verificar la identidad.
2. En «Packages», añadir el paquete y la huella de la tabla.
3. Demostrar que la clave es suya: la consola da un fragmento que se mete en los `assets` de un APK, se firma con la clave original y se sube. El nombre exacto del archivo sale en la consola.
4. Esperar el correo de confirmación; el estado pasa a «Registered».

El paso 3 se puede preparar en cuanto Gabriel pase el fragmento.
