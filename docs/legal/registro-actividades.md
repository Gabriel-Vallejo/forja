# Registro de actividades y brechas

> **Borrador interno**, pendiente de asesoría. El registro (art. 30 RGPD) hace falta aunque Forja sea pequeña, porque trata datos de salud de forma no ocasional (art. 30.5). El detalle, dato a dato, está en la [matriz](matriz-tratamientos.md).

**Responsable:** el que figura en la [política de privacidad](privacidad.md). **Delegado de protección de datos:** no hay designado; `[ASESORÍA: confirmar que la escala no lo exige]`.

## Actividades
| Actividad | Datos | Base | Encargados | Plazo |
|---|---|---|---|---|
| Cuenta y acceso | Correo, hash de contraseña, año de nacimiento, dispositivos, tokens | Contrato | Azure (alojamiento y correo) | Mientras haya cuenta. Sin purga de cuentas sin verificar ni inactivas |
| Entrenamiento | Sexo, experiencia y objetivo (sin uso; el código nuevo ya no los pide y la v0.1.11 sí), disponibilidad, material, preferencias, planes, sesiones | Contrato | Azure | Mientras haya cuenta |
| Limitaciones y dolor | Limitaciones, dolor por serie, nivel de aviso, texto de «Cuéntame» (aún sin activar) | Consentimiento explícito | Azure. El modelo corre en un equipo del responsable | Hasta retirarlo. El texto, 24 h más otras 24 h de purga |
| Medidas y movilidad | Altura, peso, circunferencias, tests | Consentimiento explícito | Azure | Hasta retirarlo |
| Proporciones por foto | Foto en memoria; tramos | Consentimiento explícito | Azure | Foto: no se guarda. Tramos: hasta retirarlo |
| Etiquetas de suplementos | Foto en memoria | Consentimiento explícito | Azure | No se guarda |
| Dieta | Productos y precios; sexo, edad, altura, peso y actividad al calcular | Contrato, en duda (L-05) | Azure | Productos: mientras haya cuenta. Lo demás no se guarda |
| Seguridad | Dirección IP | Interés legítimo | Azure | En memoria, 1 h como mucho |
| Consentimientos | Tipo, versión y fechas | Obligación legal (6.1.c y 7.1) | Azure | Se borran con la cuenta |
| Copias de seguridad | Toda la base de datos | La de cada dato | Azure | 7 días, comprobado en la cuenta |

Fotos, visión, dieta y escáner están en el código pero no en la app publicada (v0.1.11).

**Destinatarios:** ninguno aparte de los encargados. **Fuera de la UE:** posible acceso de Microsoft y sus subencargados, con cláusulas tipo y, además, el Marco UE-EE. UU. **Medidas:** cifrado AES-GCM por columna de los datos de salud, TLS, Argon2id, límite de intentos, registros sin datos personales, borrado en cascada, consentimiento con versión.

**Pendiente de decidir:** si el art. 32 de la [LOPDGDD](https://www.boe.es/buscar/act.php?id=BOE-A-2018-16673) obliga a bloquear los datos antes de borrarlos. Hoy se borran sin bloqueo. `[ASESORÍA]`

## Azure
Sale de `infra/azure/desplegar.sh` y de la documentación de Microsoft, no del portal. Residencia, acceso remoto, subencargado y transferencia son cosas distintas: que los datos se guarden en España no impide que alguien acceda desde fuera.

| Servicio | Datos | Dónde se guardan | Fuera de la UE | Pendiente de Gabriel |
|---|---|---|---|---|
| Container Apps (backend) | Todos, de paso | `spaincentral` | Soporte y seguridad de Microsoft | Región real |
| Container Apps (visión, apagado) | Fotos, en memoria | `spaincentral` | Igual | No activar hasta cerrar la EIPD |
| MySQL Flexible Server | Toda la base de datos | `spaincentral`, copias de 7 días con redundancia local por defecto | Igual | Retención y redundancia reales. Acceso abierto a servicios de Azure |
| Communication Services Email | Correo de la persona y mensajes de verificación | Geografía «Europe» | La documentación admite tránsito y proceso en otras zonas. No he visto que «Europe» sea solo la UE | Buscar reemplazo: **Microsoft lo retira el 30-09-2028** |
| Log Analytics | Los registros de los contenedores, y quizá la IP | El que cree el entorno | Igual | Guarda 30 días. Falta revisar el contenido: una búsqueda por patrones no encontró IP públicas de usuarios |
| Container Registry | Imágenes del programa, sin datos personales | `spaincentral` | — | — |

- **Encargo (art. 28):** el [anexo de protección de datos](https://www.microsoft.com/licensing/docs/view/Microsoft-Products-and-Services-Data-Protection-Addendum-DPA) de Microsoft, edición de noviembre de 2026. Falta comprobar que la suscripción de Gabriel lo incorpora.
- **Azure for Students:** la [página de la oferta](https://azure.microsoft.com/en-us/pricing/offers/ms-azr-0170p) prohíbe dar servicio a otros con las descargas de software. No dice lo mismo del crédito. El contrato de la suscripción no lo he leído, así que sigue abierto.
- **Marco UE-EE. UU.:** vigente. Hay un recurso pendiente (C-703/25 P) y el CEPD pidió en julio de 2026 revisar si le afecta una sentencia de EE. UU. Tenerlo, o tener cláusulas tipo, no cierra por sí solo la evaluación.


## Si hay una brecha
Una brecha es perder, alterar o dejar ver datos personales, también por accidente.

1. **Contener.** Apunta la hora en que lo supiste: el plazo empieza ahí. Corta el acceso, rota las claves afectadas y no borres registros.
2. **Valorar.** Qué datos, de cuántas personas, si iban cifrados y si la clave también salió. Con datos de salud, parte de que hay riesgo. La AEPD tiene una herramienta, [Asesora Brecha](https://www.aepd.es/preguntas-frecuentes/2-tus-obligaciones-como-responsable-del-tratamiento/11-brechas-de-datos-personales/FAQ-0233-a-quien-hay-que-notificar-las-brechas-de-datos-personales).
3. **Avisar a la AEPD** en 72 horas como mucho, por su sede electrónica, salvo que sea improbable que haya riesgo. Si falta información, se manda lo que haya y se completa después.
4. **Avisar a las personas** sin demora si el riesgo es alto (art. 34): qué pasó, qué puede pasarles, qué has hecho y qué pueden hacer.
5. **Apuntar todas**, también las que no se notifican: fecha, hechos, efectos y medidas (art. 33.5). En un sitio privado, nunca en este repo.
