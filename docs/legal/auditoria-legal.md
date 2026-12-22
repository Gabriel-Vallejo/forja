# Auditoría legal

Revisión del 2026-12-22 sobre `main` (`f19e892`) y el APK v0.1.11.

> **No es un dictamen ni asesoría legal.** Es una revisión documental que contrasta el código, los textos y la norma para llegar a una asesoría con el trabajo hecho. No dice que Forja cumpla la ley.

## Resumen
- **Lo que está bien hecho:** consentimientos separados y con versión, retirada que borra en el momento, exportación, borrado en cascada, cifrado por columna, fotos solo en memoria, sin analítica ni publicidad, mayores de 18.
- **Lo urgente:** la lista de sustancias caduca el 1 de enero de 2027, y el próximo APK llevaría una biblioteca propietaria de Google que envía datos.
- **Lo que frena abrir fotos, IA y escáner a usuarios:** falta cerrar la EIPD, revisar los textos nuevos con una asesoría y que un profesional sanitario mire los avisos de dolor.
- **No he encontrado ningún hallazgo crítico.**

## Matriz
**Tipo:** *Confirmado* es un incumplimiento o desajuste visto en el código o los textos. *Potencial* depende de cómo se use o se interprete. *Asesoría* es una duda jurídica que no puedo cerrar.

| ID | Área | Estado | Riesgo | Tipo | Norma/fuente | Acción necesaria |
|---|---|---|---|---|---|---|
| L-01 | Suplementos: lista vigente | Usa la lista de 2026 (BOE-A-2025-25042). La de 2027 (BOE-A-2026-26479) se publicó el 18-12-2026 y vale desde el 1-1-2027 | Alto | Confirmado, con fecha | Resolución del CSD de 14-12-2026 | Actualizar datos, evaluación y textos antes del 1-1-2027. El escáner debe avisar si su lista es de otro año |
| L-02 | EIPD | Era requisito propio (ADR 0004) y no existía | Alto | Confirmado | RGPD art. 35; lista de la AEPD | [Borrador](eipd.md) hecho. Cerrarlo con asesoría antes de activar fotos e IA |
| L-03 | Avisos de dolor y señales de alarma | Reglas que mandan a urgencias o al 112 y bloquean el plan. La finalidad declarada es fitness, pero esto se parece a un triaje | Alto | Asesoría | MDR arts. 2 y 51 y regla 11; MDCG 2019-11 rev. 1 | Ver «Producto sanitario». Revisión de asesoría y de un profesional sanitario |
| L-04 | ML Kit en el próximo APK | `expo-camera` lo incluye por defecto; envía datos del dispositivo y de uso. La v0.1.11 no lo lleva | Alto | Potencial | RGPD arts. 5.1.c y 13; LSSI art. 22.2; términos de Google | `barcodeScannerEnabled: false` y comprobar el árbol de Gradle |
| L-05 | Dieta: base jurídica | Altura, peso y actividad van por contrato; en «Medidas» los mismos datos piden consentimiento explícito. No se guardan | Alto | Asesoría | RGPD arts. 6 y 9; STJUE C-21/23 | Decidir antes de publicar la dieta. Opción prudente: pedir consentimiento explícito también ahí |
| L-06 | Condiciones de uso y aviso legal | No existían | Medio | Confirmado (condiciones); asesoría (LSSI) | LSSI art. 10; RDL 1/2007 | [Borrador](condiciones-y-aviso-legal.md) hecho. Completar datos, revisar y enlazar en el registro |
| L-07 | Política frente a código | Omitía sexo, experiencia, objetivo, disponibilidad, preferencias, planes, copias de 7 días y copia en el móvil | Medio | Confirmado, **corregido** | RGPD arts. 5.1.a y 13 | [Política v3](privacidad.md) en este cambio; pendiente de asesoría |
| L-08 | Texto de limitaciones | «Ni se comparte con nadie», pero lo aloja Azure | Medio | Confirmado | RGPD arts. 7 y 13 | [Texto propuesto](revision-consentimiento.md); sube la versión |
| L-09 | Consentimientos sin responsable ni enlace | Las pantallas no llevan a la política | Medio | Confirmado | RGPD arts. 7 y 13; Directrices 05/2020 del CEPD | Añadir la línea propuesta |
| L-10 | Plazos | Cuentas sin verificar, inactivas, dispositivos revocados y tokens caducados no se purgan | Medio | Confirmado | RGPD art. 5.1.e | Gabriel fija plazos; programar la purga. Propuesta: 7 días sin verificar, 24 meses inactiva con aviso previo, 30 días para tokens y dispositivos |
| L-11 | Restaurar una copia | Podría devolver cuentas borradas. El registro previsto en el ADR 0004 no está hecho | Medio | Confirmado | RGPD arts. 17 y 32 | Guardar los identificadores borrados fuera de la copia y repetir el borrado al restaurar |
| L-12 | Transparencia de la IA | «Cuéntame» y «Explícamelo» hablan de «un modelo», sin decir claro que es IA | Medio | Potencial | Reglamento de IA art. 50.1, aplicable desde el 2-8-2026 | Añadir la frase propuesta antes de publicarlos |
| L-13 | Avisos de licencia en el APK | La v0.1.11 no los lleva | Medio | Confirmado | MIT, BSD, Apache-2.0, OFL | [Avisos](avisos-terceros.txt) generados; falta enseñarlos en la app y añadir los nativos |
| L-14 | Alojamiento en una suscripción de estudiante | La producción está en Azure for Students | Medio | Asesoría | [Oferta MS-AZR-0170P](https://azure.microsoft.com/en-us/pricing/offers/ms-azr-0170p); RGPD art. 28 | Confirmar que cubre un servicio a terceros, quién firma el encargo y qué pasa si se agota el crédito. Si hay duda, pasar a pago por uso |
| L-15 | Verificación de desarrolladores en Android | El despliegue mundial empieza en enero de 2027 y tarda varios meses. Alcanza a lo que se instala fuera de Play; sin registro, hará falta un paso avanzado | Medio | Potencial | [Android, plan para 2027](https://developer.android.com/blog/posts/android-developer-verification-2027) | Gabriel registra el paquete. La cuenta limitada es gratis y sin DNI, pero llega solo a 50 móviles; para publicar a cualquiera, la normal con identidad verificada |
| L-16 | Ciberresiliencia y responsabilidad por productos | El software libre sin negocio queda fuera, pero las guías ven actividad comercial si usar la app exige tratar datos personales para algo más que seguridad o compatibilidad. Forja exige cuenta | Medio | Asesoría | Reglamento (UE) 2024/2847 y [guía C/2026/6013](https://eur-lex.europa.eu/eli/C/2026/6013), párr. 54; Directiva (UE) 2024/2853 | Preguntar si ese criterio alcanza a una app gratuita sin ingresos. Si sí, hay deber de notificar vulnerabilidades explotadas desde el 11-9-2026 |
| L-17 | NIF y correo personal en un repo público | Visibles en la política y en el historial | Medio | Asesoría | RGPD art. 13 (no pide NIF); LSSI art. 10 (sí, si aplica) | Decide Gabriel. Mejor un correo solo del proyecto. Sacarlos del historial obliga a reescribirlo |
| L-18 | Portátil que corre el modelo | Trata textos de salud y sus medidas no están documentadas | Medio | Potencial | RGPD art. 32 | Confirmar cifrado de disco, bloqueo y que Ollama no guarda textos |
| L-19 | Permisos del APK | Pide `SYSTEM_ALERT_WINDOW` y acceso al almacenamiento, sin uso conocido | Bajo | Confirmado | RGPD art. 25; políticas de Google Play | Bloquearlos y probar la descarga de datos |
| L-20 | Prueba del consentimiento | Se borra con la cuenta | Bajo | Asesoría | RGPD arts. 7.1 y 17.3.e | Preguntar si conviene conservar una prueba mínima |
| L-21 | Registro de actividades y brechas | No existían | Bajo | Confirmado, **corregido** en borrador | RGPD arts. 30, 33 y 34 | [Borrador](registro-actividades.md) hecho; revisar |
| L-22 | «Suplementos» en Privacidad | Dice «Sin usar todavía» | Bajo | Confirmado | RGPD art. 12 | Poner su ruta en `catalogo.ts` |
| L-26 | Dieta y alergias | No pregunta ni avisa de alergias o intolerancias | Medio | Potencial | Reglamento (UE) 1169/2011 como referencia; deber de información | Aviso visible en la cesta antes de publicarla. Preguntarlas añadiría otro dato de salud |
| L-23 | Transferencias a EE. UU. | El Marco de Privacidad sigue vigente. El recurso C-703/25 P estaba pendiente en septiembre de 2026 | Informativo | Potencial | Decisión (UE) 2023/1795 | Vigilarlo. Las cláusulas tipo quedan como respaldo |
| L-24 | Precios de Mercadona | `mercaapi` está apagado | Informativo | Potencial | LPI art. 133 | No encenderlo sin permiso o dictamen |
| L-25 | Copia de Android | `allowBackup` está activo, pero las reglas solo copian preferencias y excluyen las claves. La base con el dolor **no** se copia | Informativo | Comprobado en el APK | RGPD art. 32 | Nada obligatorio. `allowBackup: false` lo haría más claro |

## Qué normas aplican
| Norma | ¿Aplica? | Por qué |
|---|---|---|
| RGPD y LOPDGDD | **Sí** | Hay cuentas y datos de salud. La excepción doméstica no vale para una app abierta a otros |
| MDR (UE) 2017/745 | **En duda** | Según la finalidad declarada, no; ver abajo |
| Reglamento de IA (UE) 2024/1689, modificado por el (UE) 2026/1744 | **Sí, poco** | Transparencia del art. 50.1. No parece de alto riesgo mientras no sea producto sanitario. Los plazos de alto riesgo pasan a diciembre de 2027 y agosto de 2028 |
| LSSI-CE | **En duda** | Alcanza a servicios que son actividad económica para quien los presta. Forja no tiene ingresos hoy. Con cobros, publicidad o patrocinio, sí |
| Consumidores (RDL 1/2007) y contratación electrónica | **En parte** | No hay venta, pero la norma cubre servicios digitales a cambio de datos que no sean los imprescindibles. Asesoría |
| Menores (LOPDGDD art. 7) | **Cubierto** | Solo mayores de 18; la edad es declarada |
| DSA (UE) 2022/2065 | **No parece** | Nadie publica contenido para otros. Cambiaría con un muro o comentarios |
| Publicidad y declaraciones | **Sí, en los textos** | No prometer efectos. Los suplementos tienen su propio reglamento, el (CE) 1924/2006; Forja no los vende ni los recomienda |
| Antidopaje (LO 11/2021) | **Como fuente** | Forja no es organismo antidopaje; tiene que citar la lista vigente |
| Ciberresiliencia (UE) 2024/2847 y productos defectuosos (UE) 2024/2853 | **En duda** | L-16 |
| Accesibilidad (Ley 11/2023) | **No parece** | No es de los servicios listados y hay exención para microempresas. Cuidarla sigue siendo requisito del proyecto |
| Propiedad intelectual y licencias | **Sí** | [Inventario](licencias.md) |
| Google Play | **Todavía no** | Se distribuye por GitHub. Si va a Play: [declaración de apps de salud](https://support.google.com/googleplay/android-developer/answer/16679511), seguridad de los datos, aviso de que no es producto sanitario y enlace web para borrar la cuenta |

## Producto sanitario
La [guía MDCG 2019-11 rev. 1](https://health.ec.europa.eu/document/download/b45335c5-1679-4c71-a91c-fc7a4d37f12b_en?filename=mdcg_2019_11_en.pdf) deja fuera las apps de bienestar y fitness. Lo que cuenta es la finalidad: la que se declara y también la que dan a entender los textos y lo que la app hace. Un descargo no arregla una función que la contradice.

| Función | A favor de fitness | En contra | Valoración |
|---|---|---|---|
| Elegir ejercicios según limitaciones | Las declara la persona; no se pide diagnóstico | Usa datos de salud | Riesgo bajo |
| Movilidad y proporciones | Sirven para elegir variantes | «Medir» puede sonar a valoración clínica | Riesgo bajo si no se habla de desequilibrios |
| Cuestionario de dolor y señales de alarma | Es un freno: bloquea y manda a un profesional | Clasifica por gravedad y dice cuándo ir a urgencias | **La duda principal** |
| «Cuéntame» | Solo transcribe y la persona confirma | Lee texto clínico | Riesgo medio |
| «Explícamelo» | Redacta razones ya calculadas | | Riesgo bajo |

Lo que baja el riesgo de los avisos sin quitar seguridad:
- Presentarlos como condiciones para no entrenar hoy, no como el resultado de una valoración.
- Mismo mensaje para todas las señales de un nivel, sin nombrar enfermedades posibles.
- No enseñar puntuaciones ni evolución del dolor como seguimiento de una lesión.

Es una propuesta. No la he pasado al código porque toca un control de seguridad: decide Gabriel, con la asesoría y un profesional sanitario. Busqué los términos vetados («rehabilita», «alivia», «previene lesiones» y demás) en los textos de la app y solo salen en las listas que los bloquean.

## Fotos: lo prometido frente al código
| Promesa | Comprobado |
|---|---|
| No se guardan en el servidor | Sí. Viajan como `octet-stream`, sin multipart; contenedor de solo lectura con `/tmp` en memoria |
| No salen en los registros | Sí. Sin registro de accesos; los logs del backend no llevan datos personales |
| No se quedan en el móvil | Pasan por la caché de la app y se borran al terminar, también si falla. Hay tests |
| Solo quedan tramos | Sí, cifrados |

Es una revisión de código y de tests, no una prueba en el servidor real: el servicio de visión no está desplegado.

## Preguntas para la asesoría
1. ¿Los avisos de dolor y las señales de alarma convierten a Forja en producto sanitario? (L-03)
2. ¿La dieta necesita consentimiento explícito? (L-05)
3. ¿Aplican LSSI, consumidores, ciberresiliencia y productos defectuosos a una app gratuita, de código abierto y con cuenta? (L-06, L-16)
4. ¿Qué datos del titular hay que publicar? (L-17)
5. ¿Vale una suscripción de estudiante para tratar datos de salud de terceros? (L-14)
6. ¿Son correctos la política v3, los consentimientos propuestos y la EIPD? (L-02, L-07 a L-09)
7. ¿Hay que guardar prueba del consentimiento tras borrar la cuenta? (L-20)
8. ¿Son razonables los plazos propuestos? (L-10)

## Lo que tiene que aportar Gabriel
- [ ] Correo de contacto solo para el proyecto y dirección que quiera publicar.
- [ ] Si hay o habrá actividad económica: cobros, patrocinio o publicidad.
- [ ] Plazos de conservación (L-10).
- [ ] Cifrado de disco y bloqueo del portátil que corre el modelo (L-18).
- [ ] Titular y condiciones de la suscripción de Azure (L-14).
- [ ] Nombre de la asesoría y del profesional sanitario, y fecha de cada revisión.
- [ ] Verificación de desarrollador en Android (L-15).

## Límites de esta revisión
- **No pude abrir** el BOE ni los reglamentos de IA en EUR-Lex. Lo que digo de la lista de 2027 sale de [prensa](https://www.diariodeleon.es/leon/261218/2106476/boe-publica-nueva-lista-cambia-deportistas-prohibido-tomar-partir-2027.html) y de [USADA](https://www.usada.org/spirit-of-sport/athlete-advisory-2027-prohibited-list/); lo del Reglamento de IA, de un [despacho](https://www.primelaw.nl/en/corporate-and-commercial-law/eu-ai-act-deferral-high-risk-transparency/). Del Marco UE-EE. UU., de [Privacy Law Network](https://www.privacylawnetwork.com/news/eu-us-data-privacy-framework-status.html).
- La LSSI la leí en un [texto consolidado de 2014](https://www.dominios.es/sites/dominios/files/files/[5]%20BOE-A-2002-13758-consolidado.pdf); hay que mirar el vigente.
- **Sin consulta de fuente en esta revisión:** RDL 1/2007, Ley 11/2023, Reglamento 1924/2006, LO 11/2021, DSA, LPI, Reglamento 1169/2011, Directrices 05/2020 y la sentencia C-21/23. Lo que digo de ellas es de conocimiento general.
- No he visto la configuración real de Azure ni sus contratos, solo los scripts.
