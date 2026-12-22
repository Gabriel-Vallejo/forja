# Registro de actividades y brechas

> **Borrador interno**, pendiente de asesoría. El registro (art. 30 RGPD) hace falta aunque Forja sea pequeña, porque trata datos de salud de forma no ocasional.

**Responsable:** el que figura en la [política de privacidad](privacidad.md). **Delegado de protección de datos:** no hay; `[ASESORÍA: confirmar que la escala no lo exige]`.

## Actividades
| Actividad | Datos | Base | Encargados | Plazo |
|---|---|---|---|---|
| Cuenta y acceso | Correo, hash de contraseña, año de nacimiento, dispositivos, tokens | Contrato | Azure (alojamiento y correo) | Mientras haya cuenta. Sin purga de cuentas sin verificar ni inactivas |
| Entrenamiento | Sexo, experiencia, objetivo, disponibilidad, material, preferencias, planes, sesiones | Contrato | Azure | Mientras haya cuenta |
| Limitaciones y dolor | Limitaciones, dolor por serie, nivel de aviso, texto de «Cuéntame» | Consentimiento explícito | Azure. El modelo corre en un equipo del responsable | Hasta retirarlo. El texto, 24 h más otras 24 h de purga |
| Medidas y movilidad | Altura, peso, circunferencias, tests | Consentimiento explícito | Azure | Hasta retirarlo |
| Proporciones por foto | Foto en memoria; tramos | Consentimiento explícito | Azure | Foto: no se guarda. Tramos: hasta retirarlo |
| Etiquetas de suplementos | Foto en memoria | Consentimiento explícito | Azure | No se guarda |
| Dieta | Productos y precios; sexo, edad, altura, peso y actividad al calcular | Contrato, en duda (L-05) | Azure | Productos: mientras haya cuenta. Lo demás no se guarda |
| Seguridad | Dirección IP | Interés legítimo | Azure | En memoria, 1 h como mucho |
| Copias de seguridad | Toda la base de datos | La de cada dato | Azure | 7 días |

Fotos, visión, dieta y escáner están en el código pero no en la app publicada (v0.1.11).

**Destinatarios:** ninguno aparte de los encargados. **Fuera de la UE:** soporte de Microsoft, con el Marco UE-EE. UU. y cláusulas tipo. **Medidas:** cifrado AES-GCM por columna de los datos de salud, TLS, Argon2id, límite de intentos, registros sin datos personales, borrado en cascada, consentimiento con versión.

## Si hay una brecha
Una brecha es perder, alterar o dejar ver datos personales, también por accidente.

1. **Contener.** Apunta la hora en que lo supiste: el plazo empieza ahí. Corta el acceso, rota las claves afectadas y no borres registros.
2. **Valorar.** Qué datos, de cuántas personas, si iban cifrados y si la clave también salió. Con datos de salud, parte de que hay riesgo. La AEPD tiene una herramienta, [Asesora Brecha](https://www.aepd.es/preguntas-frecuentes/2-tus-obligaciones-como-responsable-del-tratamiento/11-brechas-de-datos-personales/FAQ-0233-a-quien-hay-que-notificar-las-brechas-de-datos-personales).
3. **Avisar a la AEPD** en 72 horas como mucho, por su sede electrónica, salvo que sea improbable que haya riesgo. Si falta información, se manda lo que haya y se completa después.
4. **Avisar a las personas** sin demora si el riesgo es alto (art. 34): qué pasó, qué puede pasarles, qué has hecho y qué pueden hacer.
5. **Apuntar todas**, también las que no se notifican: fecha, hechos, efectos y medidas (art. 33.5). En un sitio privado, nunca en este repo.
