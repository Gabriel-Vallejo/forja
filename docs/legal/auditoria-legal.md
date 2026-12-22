# Auditoría legal

Revisión del 2026-12-22 sobre `main` (`f19e892`), la rama del [PR 9](https://github.com/Gabriel-Vallejo/forja/pull/9) y el APK v0.1.11. La segunda ronda, con lo corregido y lo que falta, está en la [revisión del PR 7](revision-pr7-diciembre-2026.md).

> **No es un dictamen ni asesoría legal.** Es una revisión documental que contrasta el código, los textos y la norma para llegar a una asesoría con el trabajo hecho. No dice que Forja cumpla la ley.

## Resumen
- **Lo que está bien hecho:** consentimientos separados y con versión, retirada que borra en el momento, exportación, borrado en cascada, cifrado por columna, fotos solo en memoria, sin analítica ni publicidad, mayores de 18. Es lo que dice el código: no lo he visto en el servidor real.
- **Lo urgente:** la lista de sustancias caduca el 1 de enero de 2027, y falta una EIPD aprobada para datos de salud que la app publicada ya trata.
- **Lo que frena abrir fotos, IA y escáner a usuarios:** falta cerrar la EIPD, revisar los textos nuevos con una asesoría y que un profesional sanitario mire los avisos de dolor.
- **No he calificado ningún hallazgo de crítico.** Eso no significa que no los haya: hay partes que no he podido ver.

## Matriz
**Tipo:** *Confirmado* es un incumplimiento o desajuste visto en el código o los textos. *Potencial* depende de cómo se use o se interprete. *Asesoría* es una duda jurídica que no puedo cerrar.

| ID | Área | Estado | Riesgo | Tipo | Norma/fuente | Acción necesaria |
|---|---|---|---|---|---|---|
| L-01 | Suplementos: lista vigente | Usa la lista de 2026 (BOE-A-2025-25042). La de 2027 entra en vigor el 1-1-2027 y deroga la anterior | Alto | Confirmado, con fecha | [BOE-A-2026-26479](https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-26479), leído | Cargar la lista nueva antes de esa fecha. Va en el PR 6, no en este |
| L-02 | EIPD | No existía, y la v0.1.11 ya trata limitaciones y dolor | Alto | Confirmado | RGPD arts. 35.1 y 36; guía y lista de la AEPD | [Borrador](eipd.md) rehecho con la escala de la AEPD. **Deja riesgos en «muy alto»**: la asesoría decide si hay que consultar a la AEPD |
| L-03 | Avisos de dolor y señales de alarma | Reglas que mandan a urgencias o al 112 y bloquean el plan. La finalidad declarada es fitness, pero esto se parece a un triaje | Alto | Asesoría | MDR arts. 2 y 51 y regla 11; MDCG 2019-11 rev. 1 | [Análisis](producto-sanitario.md). Revisión de asesoría y de un profesional sanitario |
| L-04 | ML Kit en el próximo APK | `expo-camera` lo incluye por defecto; envía datos del dispositivo y de uso. La v0.1.11 no lo lleva | Alto | **Corregido**; ver la comprobación en [licencias](licencias.md#ml-kit) | RGPD arts. 5.1.c y 13; LSSI art. 22.2; términos de Google | Hecho: fuera de la compilación. CI falla si vuelve |
| L-05 | Dieta: base jurídica | Altura, peso y actividad van por contrato; en «Medidas» los mismos datos piden consentimiento explícito. No se guardan | Alto | Asesoría | RGPD arts. 6 y 9; STJUE C-21/23 | Decidir antes de publicar la dieta. Opción prudente: pedir consentimiento explícito también ahí |
| L-06 | Condiciones de uso y aviso legal | No existían | Medio | Confirmado (condiciones); asesoría (LSSI) | LSSI art. 10; RDL 1/2007 | [Borrador](condiciones-y-aviso-legal.md) hecho. Completar datos, revisar y enlazar en el registro |
| L-07 | Política frente a código | Omitía datos, copias de 7 días y lo que queda en el móvil. Decía que experiencia y objetivo sirven para armar el plan, y no es así | Medio | Confirmado, **corregido** en borrador | RGPD arts. 5.1.a y 13 | [Política v3, en borrador](privacidad-v3-borrador.md); pendiente de asesoría |
| L-08 | Texto de limitaciones | «Ni se comparte con nadie», pero lo aloja Azure | Medio | Confirmado | RGPD arts. 7 y 13 | [Texto propuesto](revision-consentimiento.md); sube la versión |
| L-09 | Consentimientos sin responsable ni enlace | Las pantallas no llevan a la política | Medio | Confirmado | RGPD arts. 7 y 13; Directrices 05/2020 del CEPD | Añadir la línea propuesta |
| L-10 | Plazos | Cuentas sin verificar, inactivas, dispositivos revocados y tokens caducados no se purgan | Medio | Confirmado | RGPD art. 5.1.e | Gabriel fija plazos; programar la purga. Propuesta: 7 días sin verificar, 24 meses inactiva con aviso previo, 30 días para tokens y dispositivos |
| L-11 | Restaurar una copia | Podría devolver cuentas borradas. El registro previsto en el ADR 0004 no está hecho | Medio | Confirmado | RGPD arts. 17 y 32 | Guardar los identificadores borrados fuera de la copia y repetir el borrado al restaurar |
| L-12 | Transparencia de la IA | «Cuéntame» y «Explícamelo» hablan de «un modelo», sin decir claro que es IA | Medio | Potencial | Reglamento de IA art. 50.1, aplicable desde el 2-8-2026 | Añadir la frase propuesta antes de publicarlos |
| L-13 | Avisos de licencia en el APK | La v0.1.11 no los lleva | Medio | Confirmado, **corregido** para el próximo APK | MIT, BSD, Apache-2.0, OFL | La app los enseña en «Datos y licencias». La v0.1.11 sigue sin ellos |
| L-14 | Alojamiento en una suscripción de estudiante | La producción está en Azure for Students. La oferta prohíbe dar servicio a otros con las descargas de software; del crédito no lo dice | Medio | Asesoría | [Oferta MS-AZR-0170P](https://azure.microsoft.com/en-us/pricing/offers/ms-azr-0170p); RGPD art. 28 | Leer el contrato de la suscripción, que no he visto: si cubre un servicio a terceros y si incorpora el anexo de protección de datos. Al agotar el crédito, se para |
| L-15 | Verificación de desarrolladores en Android | El despliegue mundial empieza en enero de 2027 y tarda varios meses. Alcanza a lo que se instala fuera de Play; sin registro, hará falta un paso avanzado | Medio | Potencial | [Android, plan para 2027](https://developer.android.com/blog/posts/android-developer-verification-2027) | Gabriel registra el paquete. La cuenta limitada es gratis y sin DNI, pero llega solo a 50 móviles; para publicar a cualquiera, la normal con identidad verificada |
| L-16 | Ciberresiliencia y responsabilidad por productos | El software libre sin negocio queda fuera, pero la guía ve actividad comercial si usar la app exige tratar datos para fines como la publicidad (ejemplo 16). Forja exige cuenta, pero no hace publicidad ni vende datos | Medio | Asesoría | Reglamento (UE) 2024/2847 y [guía C/2026/6013](https://eur-lex.europa.eu/eli/C/2026/6013), párr. 54; Directiva (UE) 2024/2853 | Preguntar si ese criterio alcanza a una app gratuita sin ingresos. Si sí, hay deber de notificar vulnerabilidades explotadas desde el 11-9-2026 |
| L-17 | NIF y correo personal en un repo público | Visibles en la política y en el historial | Medio | Asesoría | RGPD art. 13 (no pide NIF); LSSI art. 10 (sí, si aplica) | Decide Gabriel. Mejor un correo solo del proyecto. Sacarlos del historial obliga a reescribirlo |
| L-18 | Portátil que corre el modelo | Trata textos de salud y sus medidas no están documentadas | Medio | Potencial | RGPD art. 32 | Confirmar cifrado de disco, bloqueo y que Ollama no guarda textos |
| L-19 | Permisos del APK | La v0.1.11 pide `SYSTEM_ALERT_WINDOW` y acceso al almacenamiento, sin uso conocido | Bajo | Confirmado, **corregido** para el próximo APK | RGPD art. 25; políticas de Google Play | Bloqueados en `app.json`. Probar la descarga de datos en un móvil |
| L-20 | Prueba del consentimiento | Se borra con la cuenta | Bajo | Asesoría | RGPD arts. 7.1 y 17.3.e | [Propuesta](matriz-tratamientos.md#la-prueba-del-consentimiento) sin implementar |
| L-21 | Registro de actividades y brechas | No existían | Bajo | Confirmado, **corregido** en borrador | RGPD arts. 30, 33 y 34 | [Borrador](registro-actividades.md) hecho; revisar |
| L-22 | «Suplementos» en Privacidad | Dice «Sin usar todavía» | Bajo | Confirmado | RGPD art. 12 | Poner su ruta en `catalogo.ts` |
| L-26 | Dieta y alergias | No pregunta ni avisa de alergias o intolerancias | Medio | Potencial | Reglamento (UE) 1169/2011 como referencia; deber de información | Aviso visible en la cesta antes de publicarla. Preguntarlas añadiría otro dato de salud |
| L-27 | Experiencia y objetivo sin uso | El código nuevo ya no los pide (PR 20); la app publicada, la v0.1.11, sí. Lo guardado antes sigue en el servidor sin finalidad, y la persona no lo ve ni lo cambia en la app | Medio | Confirmado, **corregido** en parte | RGPD arts. 5.1.c, 5.1.e y 16 | Decisión pendiente de Gabriel y de la asesoría: conservar lo guardado con un fin y un plazo, o borrarlo. Borrarlo no se puede deshacer |
| L-28 | Dolor en el móvil sin permiso | La app guardaba y enviaba el dolor aunque no hubiera consentimiento; el servidor lo descartaba | Medio | Confirmado, **corregido** | RGPD arts. 9 y 25 | Hecho. Queda decidir si se avisa junto al campo |
| L-29 | Copias locales | Al salir, al retirar el permiso en otro móvil o al cerrarse la app a mitad de una foto quedaban datos | Medio | Confirmado, **corregido** en el PR 9 | RGPD arts. 17 y 32 | Hecho. Con entrenos sin enviar, la app pregunta si se conservan o se borran |
| L-30 | Bloqueo antes de borrar | La ley española obliga a bloquear los datos al suprimirlos. Forja los borra sin bloqueo | Medio | Asesoría | [LOPDGDD](https://www.boe.es/buscar/act.php?id=BOE-A-2018-16673) art. 32 | Preguntar si alcanza aquí y cómo se concilia con minimizar datos de salud |
| L-31 | Plan hecho con limitaciones ya retiradas | El plan sigue en el servidor y podría dejar deducirlas | Bajo | Potencial | RGPD arts. 9 y 17; C-21/23 | Decidir si se regenera al retirar. La política ya lo cuenta |
| L-32 | Correo de Azure | Microsoft retira Communication Services Email el 30-09-2028 | Informativo | Confirmado | [Guía de retirada](https://learn.microsoft.com/en-us/azure/communication-services/acs-retirement-and-breaking-changes-guide) | Elegir reemplazo con tiempo; cambia el encargado |
| L-33 | Base de datos accesible desde Azure | La regla `0.0.0.0` deja pasar conexiones de cualquier servicio de Azure, también de otros clientes. Hace falta la contraseña | Medio | Confirmado en el script | RGPD art. 32 | Red privada: cambia el coste y obliga a recrear el servidor. Decide Gabriel |
| L-34 | Registros de Azure | El entorno crea un Log Analytics y no sé qué guarda, si incluye IP ni cuánto | Medio | Potencial | RGPD arts. 5.1.e y 13 | Mirarlo en el portal y añadirlo a la política |
| L-23 | Transferencias a EE. UU. | El Marco sigue vigente, con un recurso pendiente (C-703/25 P) y una carta del CEPD de 31-07-2026 que pide revisarlo | Informativo | Potencial | Decisión (UE) 2023/1795 | Vigilarlo. Las cláusulas tipo quedan como respaldo |
| L-24 | Precios de Mercadona | `mercaapi` está apagado | Informativo | Potencial | LPI art. 133 | No encenderlo sin permiso o dictamen |
| L-25 | Copia de Android | `allowBackup` está activo, pero las reglas solo copian preferencias y excluyen las claves. La base con el dolor **no** se copia | Informativo | Comprobado en el APK | RGPD art. 32 | Nada obligatorio. `allowBackup: false` lo haría más claro |

## Qué normas aplican
| Norma | ¿Aplica? | Por qué |
|---|---|---|
| RGPD y LOPDGDD | **Sí** | Hay cuentas y datos de salud. La excepción doméstica no vale para una app abierta a otros |
| MDR (UE) 2017/745 | **En duda** | Según la finalidad declarada, no; ver abajo |
| Reglamento de IA (UE) 2024/1689, modificado por el (UE) 2026/1744 | **Sí, poco** | Transparencia del art. 50.1, y quizá el marcado del texto generado del 50.2; los dos se aplican desde el 2-8-2026. No parece de alto riesgo mientras no sea producto sanitario. El alto riesgo empieza el 2-12-2027 (anexo III) y el 2-8-2028 (anexo I) |
| LSSI-CE | **En duda** | Alcanza a servicios que son actividad económica para quien los presta. Forja no tiene ingresos hoy. Con cobros, publicidad o patrocinio, sí |
| Consumidores (RDL 1/2007) y contratación electrónica | **En parte** | No hay venta. El art. 59.4 alcanza a servicios digitales a cambio de datos, salvo que se usen solo para dar el servicio, que es el caso hoy. Cambiaría con analítica o publicidad |
| Menores (LOPDGDD art. 7) | **Cubierto** | Solo mayores de 18; la edad es declarada |
| DSA (UE) 2022/2065 | **No parece** | Nadie publica contenido para otros. Cambiaría con un muro o comentarios |
| Publicidad y declaraciones | **Sí, en los textos** | No prometer efectos. Los suplementos tienen su propio reglamento, el (CE) 1924/2006; Forja no los vende ni los recomienda |
| Antidopaje (LO 11/2021) | **Como fuente** | Forja no es organismo antidopaje; tiene que citar la lista vigente |
| Ciberresiliencia (UE) 2024/2847 y productos defectuosos (UE) 2024/2853 | **En duda** | L-16 |
| Accesibilidad (Ley 11/2023) | **No parece** | No es de los servicios listados y hay exención para microempresas. Cuidarla sigue siendo requisito del proyecto |
| Propiedad intelectual y licencias | **Sí** | [Inventario](licencias.md) |
| Google Play | **Todavía no** | Se distribuye por GitHub. Si va a Play: [declaración de apps de salud](https://support.google.com/googleplay/android-developer/answer/16679511), seguridad de los datos, aviso de que no es producto sanitario y enlace web para borrar la cuenta |

## Producto sanitario
El análisis por funciones, los escenarios y las preguntas están en [su documento](producto-sanitario.md). En corto: la guía europea deja fuera las apps de fitness, pero también pone como producto sanitario un programa que recomienda ejercicios personalizados para aliviar un dolor musculoesquelético. Lo que separa a Forja es la finalidad, y los avisos de dolor siguen siendo la duda principal. No los he tocado.

Busqué los términos vetados («rehabilita», «alivia», «previene lesiones» y demás) en los textos de la app y solo salen en las listas que los bloquean.

## Fotos: lo prometido frente al código
| Promesa | Comprobado |
|---|---|
| No se guardan en el servidor | Sí. Viajan como `octet-stream`, sin multipart; contenedor de solo lectura con `/tmp` en memoria |
| No salen en los registros | Sí. Sin registro de accesos; los logs del backend no llevan datos personales |
| No se quedan en el móvil | Pasan por la caché de la app y se borran al terminar, también si falla. Si la app se cierra a mitad, se borran al volver a abrirla. Hay tests |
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

9. ¿Hay que bloquear los datos antes de borrarlos? (L-30)
10. Con los riesgos que deja la EIPD, ¿hace falta la consulta previa a la AEPD? (L-02)

## Lo que tiene que aportar Gabriel
- [ ] Correo de contacto solo para el proyecto y dirección que quiera publicar.
- [ ] Si hay o habrá actividad económica: cobros, patrocinio o publicidad.
- [ ] Plazos de conservación (L-10).
- [ ] Cifrado de disco y bloqueo del portátil que corre el modelo (L-18).
- [ ] Titular y condiciones de la suscripción de Azure (L-14).
- [ ] Nombre de la asesoría y del profesional sanitario, y fecha de cada revisión.
- [ ] Verificación de desarrollador en Android (L-15).

## Límites de esta revisión
- **Fuentes oficiales leídas** en los pasajes citados: RGPD, LOPDGDD, LSSI, RDL 1/2007, Directiva 2019/770, MDR, Reglamento de IA y su modificación, C-21/23, MDCG 2019-11, guía y lista de la AEPD, la resolución del BOE de la lista de 2027 y la guía de ciberresiliencia. Varias páginas de Microsoft, del CEPD y de la AEMPS se leyeron en una copia que puede ir unas semanas por detrás. La lista completa está en la [revisión del PR 7](revision-pr7-diciembre-2026.md#fuentes-oficiales).
- **Sin abrir en esta revisión:** Ley 11/2023, Reglamento 1924/2006, LO 11/2021 (salvo lo que cita la resolución), DSA, LPI, Reglamento 1169/2011 y Directiva 2024/2853. Lo que digo de ellas es conocimiento general y no cierra ningún hallazgo.
- **No he visto** la configuración ni los contratos de Azure, el portátil del modelo ni ningún móvil real.
