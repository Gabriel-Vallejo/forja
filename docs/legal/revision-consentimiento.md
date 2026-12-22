# Revisión del texto de consentimiento (preliminar)

> **No es asesoría legal.** Es una revisión hecha al desarrollar Forja (2026-11-21) contra el RGPD y la LOPDGDD, para llegar a la asesoría con el trabajo hecho. El 2026-11-21 hubo además una consulta presencial con una asesoría sobre el consentimiento v2 y la política. **Fue verbal y no hay ningún documento: lo cuenta Gabriel y no vale como validación.** Falta que confirmen por escrito qué dieron por bueno. La línea de encargados y la fila de la dirección IP son posteriores.

## Qué se revisó
- Consentimiento de **limitaciones** (`frontend/src/pantallas/ConsentimientoLimitaciones.tsx`), base del art. 9.2.a RGPD para datos de salud.
- Consentimiento de **medidas de salud** (`frontend/src/pantallas/ConsentimientoMedidas.tsx`).
- Registro: edad mínima (`ReglasCuenta.EDAD_MINIMA`).

## Hallazgos y qué se hizo

| # | Hallazgo | Norma | Estado |
|---|---|---|---|
| 1 | El texto de limitaciones solo nombraba «la limitación funcional», pero ese consentimiento cubre también el **dolor de cada serie** y el **nivel de aviso** del cuestionario de dolor (se borran al retirarlo). Un consentimiento no es informado si no dice todo lo que se guarda. | RGPD arts. 4.11, 7, 9.2.a y 13 | Arreglado en el texto **v2** |
| 2 | No decía que retirar el consentimiento no afecta a lo tratado antes. | RGPD art. 7.3 | Arreglado en v2 |
| 3 | «No sale en registros» era ambiguo (¿el registro de series?). | Transparencia, art. 12 | Arreglado: «registros técnicos (logs)» |
| 4 | Faltaba cuánto tiempo se guarda. | art. 13.2.a | Arreglado: «hasta que lo retires o borres la cuenta» |
| 5 | Falta la información del art. 13 que va fuera de la pantalla: responsable y contacto, base jurídica de cada tratamiento, encargados (hosting, correo), transferencias fuera de la UE, derechos y cómo ejercerlos, reclamación ante la AEPD. | art. 13 | **Pendiente**: política de privacidad (borrador abajo) |
| 6 | Los consentimientos dados con la v1 siguen valiendo tras pasar a v2. Sin usuarios reales no importa; con ellos, un cambio sustancial obliga a pedirlo otra vez. | art. 7.1 (poder demostrarlo) | Arreglado (2026-11-22): al entrar, la app enseña el texto nuevo y no deja seguir sin aceptarlo o retirarlo (que borra). El backend respeta el antiguo mientras tanto, para que el plan no pierda las limitaciones sin avisar |
| 7 | Edad mínima 18 años: por encima de los 14 de la LOPDGDD. | LOPDGDD art. 7 | Correcto |
| 8 | Medidas de salud: dice qué, para qué, que es opcional y cómo retirarlo. Falta la conservación y el art. 7.3. | arts. 7.3 y 13 | Arreglado en medidas **v2**: cuánto y cómo se guarda (las medidas, cifradas; los tramos de movilidad no) y art. 7.3 |

## Política de privacidad
Publicada el 2026-11-26 en [privacidad.md](privacidad.md) y enlazada desde el registro de la app (v0.1.7) y el README. Ese archivo es la única versión que vale.

## Segunda revisión (2026-12-22): textos propuestos
Pendientes de la asesoría, salvo el 19, que ya está en el PR 9. Cada cambio sube la versión del texto (`versiones.ts` y `TipoConsentimiento.versionVigente`), para que la app lo vuelva a pedir.

| # | Dónde | Problema | Texto propuesto |
|---|---|---|---|
| 9 | Limitaciones, «Cómo se guarda» | «Ni se comparte con nadie» no es exacto: la base de datos la aloja Azure. Y falta la copia del móvil | «Cifrado en el servidor y ligado a tu cuenta, hasta que lo retires o borres la cuenta. El dolor de tus series se guarda también en tu móvil. No sale en los registros técnicos (logs). No se lo damos a nadie más que a Microsoft Azure, que aloja la base de datos en la UE por encargo nuestro.» |
| 10 | Todas las pantallas de consentimiento | No dicen quién es el responsable ni llevan a la política (art. 13) | Al final, con enlace: «Responsable: el que figura en la política de privacidad. Ahí tienes también tus derechos y cómo reclamar.» |
| 11 | «Cuéntame» y «Explícamelo» | No dicen de forma clara que responde una IA | «Esto lo lee una IA y puede equivocarse. Revisa lo que propone: no decide nada por ti.» y «Texto redactado por una IA a partir de las razones que calculó Forja.» |
| 12 | Suplementos, en «Privacidad» | Sale como «Sin usar todavía», pero la pantalla del escáner ya existe | Poner su `rutaParaDar` |
| 13 | Copias de seguridad, todas | «Se borra» no cuenta los 7 días de las copias | «Se borra al momento de la base de datos y, como mucho 7 días después, de sus copias de seguridad.» |
| 14 | Limitaciones, «Si te arrepientes» | No dice que el plan ya hecho sigue en la cuenta | «El plan que ya tienes sigue hasta que generes otro.» |
| 15 | Dolor de las series | Se puede anotar sin haber dado el permiso. No se guarda en el servidor y la app lo borra antes de enviar, pero la persona no lo sabe | Junto al campo, si no hay consentimiento: «Forja no guardará este dato sin tu permiso.» **No tocar el aviso de dolor alto**, que sale igual |
| 16 | Medidas, «Cómo se guarda» | Dice que solo van cifradas las medidas; desde la migración V16 los tramos de movilidad también | «Cifrado y ligado a tu cuenta, hasta que lo retires o borres la cuenta.» |
| 17 | Todas | El texto de cada versión solo está en el historial de git | Archivar cada versión con su fecha en un documento aparte |
| 18 | Dieta | Usa altura y peso por contrato, y la pantalla de medidas los trata como datos de salud | Decisión de la asesoría: ver L-05 en la [auditoría](auditoria-legal.md) |
| 19 | Limitaciones, «Si usas «Cuéntame»» (texto v3) | Pide permiso para algo que no se puede usar: Gabriel la ocultó el 2026-12-22. Además, el servidor acepta como permiso para «Cuéntame» cualquier v3, así que al activarla no se volvería a preguntar. El RGPD pide un consentimiento «específico» e «informado» (art. 4.11). La v3 no ha salido en ningún APK: la v0.1.11 lleva la v2 | **Hecho en el PR 9, decidido por Gabriel el 2026-12-22: v4**, sin «Cuéntame». El punto pasa a llamarse «Si pides «Explícamelo»»: «Las razones de ese ejercicio, que pueden mencionar tus limitaciones, las redacta un modelo que corre en un equipo del responsable de Forja, no en la nube de un tercero. El texto se borra con el trabajo, como mucho dos días después.» «Cuéntame» volverá con su propia versión cuando se active. La asesoría aún no ha visto la v4 |

**Qué supone la v4.** Cambia el texto y la versión en la app y en el servidor a la vez, con sus tests. Quien dio la v2 iba a tener que aceptar un texto nuevo igualmente, así que no es una pregunta de más. No se corrige la v3 en su sitio: cada versión tiene que corresponder a un solo texto para poder demostrar qué se aceptó (art. 7.1). El servidor solo admite la versión vigente; con la v3 o la v4 desplegada, la v0.1.11 ya no puede dar este permiso y hay que actualizar la app.
