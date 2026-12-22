# Evaluación de impacto (EIPD)

> **Borrador sin aprobar.** Que exista este documento no significa que la evaluación esté hecha: falta la asesoría, la opinión de personas afectadas y la firma del responsable. Hasta entonces no se activan con usuarios las fotos, «Cuéntame», «Explícamelo» ni el escáner.

## Por qué hace falta
La [lista de la AEPD](https://www.aepd.es/documento/listas-dpia-es-35-4.pdf) la pide, por lo general, con dos criterios o más. Forja cumple al menos dos: categorías especiales de datos y tecnologías nuevas (visión y LLM). El perfilado es un tercero probable. El art. 35.1 del [RGPD](https://publications.europa.eu/resource/celex/32016R0679) la exige **antes** del tratamiento, y la v0.1.11 ya trata limitaciones y dolor: es un retraso que hay que cerrar, no un trámite para la próxima versión.

## Qué se trata
Dato a dato, en la [matriz de tratamientos](matriz-tratamientos.md). El recorrido:

1. La persona declara limitaciones, dolor y medidas. Van por TLS al backend y se cifran por columna.
2. Una foto de cuerpo o de etiqueta va al servicio de visión en Azure, se analiza en memoria y se descarta. Vuelven tramos o ingredientes.
3. Cuando se active, un texto de «Cuéntame» (oculta y desactivada desde el 2026-12-22) espera cifrado en una cola. Un worker en el equipo del responsable lo recoge y un modelo local propone limitaciones, que la persona confirma.
4. Unas reglas y un solver arman el plan. Ningún modelo decide ejercicios, restricciones ni avisos.

## ¿Es necesario y proporcionado?
| Dato | ¿Se puede hacer con menos? |
|---|---|
| Limitaciones | Ya es lo mínimo: limitación funcional, no diagnóstico. Es opcional |
| Dolor | Opcional; del cuestionario solo queda el nivel |
| Foto de cuerpo | Opcional. Hay vía manual con el mismo resultado y solo quedan tramos |
| Medidas | Opcionales |
| Texto libre | Opcional; se pueden marcar las limitaciones a mano |
| Año de nacimiento | Mínimo: la fecha completa no se guarda |

Las decisiones no producen efectos jurídicos ni similares, así que el art. 22 no parece aplicable. `[ASESORÍA: confirmar]`

## Cómo se valora
Con la escala de la [guía de la AEPD](https://www.aepd.es/guias/gestion-riesgo-y-evaluacion-impacto-en-tratamientos-datos-personales.pdf) (tablas 14 y 15):

| Probabilidad | Impacto muy limitado | Limitado | Significativo | Muy significativo |
|---|---|---|---|---|
| Muy alta | Medio | Alto | Muy alto | Muy alto |
| Alta | Bajo | Alto | Muy alto | Muy alto |
| Baja | Bajo | Medio | Alto | Muy alto |
| Improbable | Bajo | Bajo | Medio | **Muy alto** |

El impacto es «muy significativo» si toca categorías especiales de datos y no tiene vuelta atrás. Con ese impacto, **el riesgo sale «muy alto» aunque sea improbable**: las medidas que lo bajan son las que reducen el daño, no solo las que reducen la probabilidad.

La valoración es mía, orientativa y sin datos de incidentes. La probabilidad real depende de cosas que no he visto, como la configuración de Azure o el portátil.

## Riesgos
**P** es probabilidad e **I**, impacto.

| # | Riesgo para la persona | Antes (P · I = riesgo) | Medidas comprobadas | Después (P · I = riesgo) | Qué falta |
|---|---|---|---|---|---|
| R1 | Sale la base de datos, sin la clave | Baja · muy significativo = **muy alto** | AES-GCM por columna, clave fuera de la base, sin salud en los registros | Baja · limitado = **medio**: lo de salud no se lee; correo, sexo y entrenos, sí | Ensayar la rotación de la clave. Valorar red privada: hoy la base acepta conexiones de cualquier servicio de Azure |
| R2 | Salen la base de datos **y** la clave | Improbable · muy significativo = **muy alto** | Secretos fuera del repo, acceso de una sola persona | Igual = **muy alto** | Clave en un almacén gestionado con acceso registrado, doble factor en Azure y GitHub, plan de brecha ensayado |
| R3 | Una foto de cuerpo queda en disco o en un registro | Alta · muy significativo = **muy alto** | Memoria, sin multipart, contenedor de solo lectura, sin registro de accesos. En el móvil, borrado al acabar y al arrancar | Improbable · significativo = **medio** | Repetir la prueba en el servidor real antes de activar |
| R4 | Roban o miran el portátil que corre el modelo | Alta · muy significativo = **muy alto** | Cola cifrada, 24 h de caducidad, el worker solo registra id y estado | Sin valorar | `[GABRIEL: cifrado de disco y bloqueo]`; comprobar en ese equipo que Ollama no guarda textos |
| R5 | El modelo inventa o se salta una limitación | Alta · significativo = **muy alto** | Esquema cerrado, cita literal, confirmación de la persona, reglas aparte | Baja · significativo = **alto** | Prueba con personas, con su permiso. La evaluación actual es sintética |
| R6 | La persona se fía de la app ante una señal grave | Baja · muy significativo = **muy alto** | Señales por reglas, bloqueo y aviso de acudir a urgencias | Improbable · muy significativo = **muy alto** | Revisión de un profesional sanitario. No tocar los avisos hasta entonces |
| R7 | Un dato borrado vuelve al restaurar una copia | Baja · significativo = **alto** | Copias de 7 días | Baja · significativo = **alto** | Repetir los borrados al restaurar ([propuesta](matriz-tratamientos.md#copias-de-seguridad-del-servidor)) |
| R8 | Se guardan cuentas abandonadas sin límite | Muy alta · limitado = **alto** | Borrado a petición | Muy alta · limitado = **alto** | Fijar plazos y programar la purga |
| R9 | Google recibe datos del dispositivo por ML Kit | Muy alta · limitado = **alto** | Quitado de la compilación y vigilado en CI | Ver [licencias](licencias.md#ml-kit) | Repetir la comprobación en cada APK |
| R10 | Alguien con acceso al móvil lee el dolor o el plan | Baja · significativo = **alto** | Bloqueo y cifrado del móvil; no entra en la copia de Android; se borra al salir y al retirar; lo no enviado se conserva o se borra, a elección de la persona | Improbable · significativo = **medio** | Valorar SQLCipher |
| R11 | Se guarda dolor sin permiso | Alta · significativo = **muy alto** | El servidor lo descarta. La app lo borra antes de enviar si no hay consentimiento y, si no puede comprobarlo, no envía los entrenos que lo llevan | Baja · limitado = **medio** | Decidir si el campo de dolor debe esperar al consentimiento |
| R12 | El plan guardado delata una limitación ya retirada | Baja · limitado = **medio** | En el móvil se borra el plan; el motivo no se guarda en el servidor | Baja · limitado = **medio** | Decidir si se regenera al retirar |
| R13 | Un proveedor accede desde fuera de la UE | Baja · significativo = **alto** | Región en la UE, cláusulas tipo de Microsoft, salud cifrada por Forja | Improbable · limitado = **bajo** para lo cifrado; el resto, sin valorar | Ver el contrato real y qué registra Azure |

## Conclusión provisional
**No se puede decir que no quede riesgo alto.** R2 y R6 siguen en «muy alto» con la escala de la AEPD; R5, R7 y R8, en «alto»; R4 está sin valorar.

El art. 36 obliga a consultar a la AEPD antes de tratar los datos si, después de las medidas, el riesgo sigue siendo alto. La asesoría tiene que decidir dos cosas:

1. Si el impacto de R2 y R6 es de verdad irreversible en Forja, o baja a «significativo».
2. Si, con lo que falta hecho, hay que presentar la consulta previa. La AEPD tiene 8 semanas para contestar, ampliables en 6 (art. 36.2).

- **Opinión de personas afectadas (art. 35.9):** `[PENDIENTE]`
- **Revisión de la asesoría:** `[PENDIENTE: nombre y fecha]`
- **Revisión sanitaria de R6:** `[PENDIENTE: nombre y fecha]`
- **Aprobado por el responsable:** `[PENDIENTE: fecha]`
- **Repetirla** si cambia el modelo, el alojamiento, la finalidad o los datos.
