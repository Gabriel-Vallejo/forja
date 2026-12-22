# Evaluación de impacto (EIPD)

> **Borrador** para que lo cierre una asesoría. Mientras no se cierre, no se activan con usuarios las fotos, «Cuéntame» ni «Explícamelo».

## Por qué hace falta
La [lista de la AEPD](https://www.aepd.es/documento/listas-dpia-es-35-4.pdf) pide una EIPD, por lo general, cuando se cumplen dos criterios o más. Forja cumple dos claros: datos de categorías especiales y uso de tecnologías nuevas (visión y LLM). Puede que también un tercero, el perfilado, porque arma un plan según tus datos. El [ADR 0004](../adr/0004-privacidad-fotos-y-datos-de-salud.md) ya la ponía como requisito para abrir la app.

## Qué se trata
El detalle está en el [registro de actividades](registro-actividades.md). El recorrido:

1. La persona declara limitaciones, dolor y medidas. Van por TLS al backend y se cifran por columna.
2. Una foto de cuerpo o de etiqueta va al servicio de visión en Azure, se analiza en memoria y se descarta. Vuelven tramos o ingredientes.
3. Un texto de «Cuéntame» espera cifrado en una cola. Un worker en el equipo del responsable lo recoge y un modelo local propone limitaciones, que la persona confirma.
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

## Riesgos
Valoración propia, sin datos de incidentes detrás.

| # | Riesgo para la persona | Antes | Medidas que ya hay | Después | Qué falta |
|---|---|---|---|---|---|
| R1 | Alguien accede a la base de datos y ve datos de salud | Alto | Cifrado por columna, clave aparte, acceso limitado | Medio | Ensayar la rotación de la clave |
| R2 | Una foto de cuerpo queda en disco o en un registro | Alto | Memoria, sin multipart, contenedor de solo lectura, sin registro de accesos | Bajo | Repetir la prueba antes de activar |
| R3 | Roban o miran el portátil que corre el modelo | Alto | Cola cifrada, caducidad de 24 h | Medio | `[GABRIEL: confirmar cifrado de disco y bloqueo]`; comprobar que Ollama no guarda los textos |
| R4 | El modelo inventa o se salta una limitación | Alto | Esquema cerrado, cita literal, confirmación, reglas aparte | Medio | Prueba con personas, con su permiso |
| R5 | La persona se fía de la app ante una señal grave | Alto | Banderas por reglas, bloqueo, aviso de acudir a urgencias | Medio | Revisión de un fisioterapeuta o médico |
| R6 | Un dato borrado vuelve al restaurar una copia | Medio | Copias de 7 días | Medio | Registro de cuentas borradas para repetir el borrado |
| R7 | Se guardan cuentas abandonadas sin límite | Medio | Borrado a petición | Medio | Fijar un plazo y programar la purga |
| R8 | Google recibe datos del dispositivo por ML Kit | Medio | El APK publicado no lo lleva | Medio | Quitarlo antes del próximo APK |
| R9 | Alguien coge el móvil desbloqueado y ve el dolor anotado | Medio | Bloqueo del móvil; la copia de Android no incluye la base local | Bajo | Valorar cifrar la base local |

## Conclusión provisional
Con R3, R5, R6, R7 y R8 resueltos no se ve un riesgo residual alto, que es lo que obligaría a consultar a la AEPD (art. 36). La decisión y la firma son del responsable, con la asesoría.

- **Opinión de personas afectadas (art. 35.9):** `[PENDIENTE]`
- **Revisión de la asesoría:** `[PENDIENTE: nombre y fecha]`
- **Aprobado por el responsable:** `[PENDIENTE: fecha]`
- **Repetirla** si cambia el modelo, el alojamiento, la finalidad o los datos.
