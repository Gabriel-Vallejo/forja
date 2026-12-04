# Fase 2 → v0.2 «Cuerpo y estándares»: diseño

- **Fecha:** 2026-12-04
- **Estado:** aprobado por Gabriel el 2026-12-04. [Plan](../plans/2026-12-04-fase-2.md)
- **Manda sobre este documento:** [PRD](../../PRD.md), [ADR 0007](../../adr/0007-motor-de-seleccion-de-ejercicios.md) y [ADR 0010](../../adr/0010-limites-y-arquitectura-vision-ia.md). Aquí solo está lo que falta para publicar la v0.2.

## Intención
Publicar la v0.2 y su post (el mapa muscular y el error medido de la foto). El backend de la fase 2 está desplegado y los percentiles, las marcas y el mapa ya están en la app. Faltan las pantallas de visión e IA, `vision-service` en producción, la parte legal y los datos reales.

## Objetivos
1. Foto de proporciones desde la app (RF-10, RF-11), con la entrada a mano igual de cuidada.
2. «Cuéntame» en texto libre con confirmación (RF-05, RF-06) y también desde los ajustes del plan (RF-20, **propuesta**: misma pantalla, segunda entrada).
3. «Explícamelo» en la ficha del «por qué».
4. Pantalla «Datos y licencias» (RF-48).
5. `vision-service` en Azure.
6. Error de la foto frente a cinta en 15-20 personas, publicado en `eval/` y en el README.

## No objetivos (propuesta)
- Foto de etiquetas de suplementos en la app: es de la v0.4.
- Percentiles de plancha y sentadilla frontal; RF-52 a 55.
- RF-31 (accesorios con ratios) y el agarre de banca sugerido (≈1,5 × anchura biacromial, criterio del PRD). Ninguno tiene código. Sacarlos cambia el PRD y lo decide Gabriel.
- LLM en la nube, respaldo del LLM en CPU y pose en el móvil.

## Anti-objetivos
- Que una foto se guarde en disco, base, cola o logs, o quede en la galería.
- Enseñar un ratio exacto, «palancas malas» o cualquier palabra prohibida de `CLAUDE.md` §4.
- Que una restricción propuesta por el LLM entre al solver sin confirmar.
- Que la app dependa del portátil o de la visión para funcionar: sin ellos, formulario guiado y motivos deterministas.

## Restricciones
- Azure for Students; `spaincentral`. El LLM y el worker se quedan en el portátil (RTX 5070).
- Antes de activar la visión en producción: política de privacidad actualizada y vista por la asesoría. Antes de publicar la v0.2: un fisio revisa banderas y perfiles.
- TDD, 80 % de cobertura, OpenAPI y `npm run api` en el mismo cambio.

## Enfoques para `vision-service` en Azure
| Enfoque | A favor | En contra |
|---|---|---|
| **A. Container App aparte, ingress interno, 0-1 réplicas** (elegido por Gabriel) | Inaccesible desde internet, solo consume al usarse, se despliega por separado | Arranque en frío sin medir |
| B. Igual, con 1 réplica fija | Responde siempre | Paga las 24 h |
| C. Contenedor junto al backend | Sin red entre ellos | Agranda la réplica siempre encendida y acopla despliegues |

## Cómo

### Despliegue
> **Enmienda 2026-12-04 (decisión de Gabriel):** el enfoque A no funcionó (el backend recibe 404 de una app interna). `forja-vision` va con ingress exterior protegido por token, `/metrics` incluido.

- `infra/azure/desplegar.sh` compila y sube también `forja-vision` y crea o actualiza la app: mismo entorno, `--ingress internal`, puerto 8000, 0-1 réplicas, 1 vCPU y 2 GiB (**propuesta**, ajustar con lo medido).
- `FORJA_VISION_TOKEN` y `FORJA_WORKER_TOKEN` se generan en `.env.azure` y van como secretos. El backend recibe `FORJA_VISION_URL` con el FQDN interno en `https://`.
- La URL solo se pone con una bandera explícita (`ACTIVAR_VISION=1`) hasta que la asesoría dé el visto bueno. Ponerla activa también `/suplementos/escaneo`, así que la política cubre la foto de etiqueta aunque la app no la use.
- Arranque en frío: medir 5 veces desde cero con una foto y con un texto. Si alguna pasa de 20 s: subir `forja.vision.respuesta` (la app hoy no corta por tiempo) y añadir `POST /api/v1/vision/despertar` (autenticada y limitada), que la app llama al abrir la cámara o «Cuéntame». Si aun así no basta, 1 réplica.
- Worker: `docker compose --profile gpu` en el portátil contra la URL pública; documentar el arranque en `infra/README.md`.

### Foto de proporciones
- Consentimiento `fotos_cuerpo` en pantalla aparte (hoy no tiene `rutaParaDar`); su texto de retirada pasa a decir que borra los tramos. Solo mayores de edad (ya lo exige el backend).
- Una foto de frente, entera y recta. Móvil: cámara con silueta guía y temporizador (`expo-camera`); PC y web: subir archivo. Reducir antes de enviar a menos de 16 MP y 8 MiB; borrar el temporal siempre, también si falla.
- El ADR 0010 analiza una imagen por petición; el PRD dice «dos fotos». Manda el ADR (**propuesta**: corregir el PRD).
- Resultado: tramos con confianza; `indeterminado` se dice y ofrece repetir o ponerlo a mano. Los 422 enseñan su mensaje. Con 503, solo entrada a mano.
- Entrada a mano (`PUT /perfil/proporciones`): las tres proporciones, con cómo medirlas con cinta. En la evaluación sintética solo el 41 % de los tramos sale determinado, así que no es un plan B escondido.

### «Cuéntame»
- Entrada desde Limitaciones y desde los ajustes del plan. Consentimiento `limitaciones`.
- Banderas → la pantalla de bloqueo que ya existe. Sin banderas → trabajo; la app consulta `GET /trabajos/{uuid}`.
- «Esto es lo que he entendido»: cada restricción con su cita, para confirmar, editar o descartar; las confirmadas se guardan con el CRUD actual y se ofrece regenerar. Las ambigüedades abren el formulario guiado relleno con lo que haya; si queda ambiguo, opción conservadora.
- Espera (**propuesta**): a los 60 s sin resultado se dice que puede tardar, se puede salir y queda el formulario guiado. Caducado o fallido, lo mismo.

### Explicador
- Botón en la ficha del «por qué»: pide el trabajo, enseña el texto con sus referencias y la nota de que lo redacta un modelo a partir de la traza. Misma espera; los motivos deterministas siguen siempre visibles.

### Datos y licencias
Pantalla desde Perfil con © Open Food Facts contributors, la frase de OpenPowerlifting, autores y licencia de wger, OpenStreetlifting, el identificador del BOE, MediaPipe, RapidOCR y qwen (Apache-2.0).

### Legal
Añadir a `docs/legal/privacidad.md`: foto de cuerpo (se procesa en memoria en Azure y no se guarda), tramos (cifrados), foto de etiqueta, y texto libre (cifrado en la cola, **lo procesa un modelo en el equipo del responsable** y se borra con el trabajo). Cambia «Forja no guarda fotos» solo si hace falta precisarlo. Subir la versión de los consentimientos afectados, en el backend (`TipoConsentimiento.versionVigente`) y en `frontend/src/privacidad/versiones.ts` a la vez.

### Evaluación
- **Foto frente a cinta (≥ 15 personas):** script en `eval/pose/` que procesa con `vision-service` en local y guarda solo ratios, tramos y medidas de cinta, sin nombre ni foto. Protocolo de medida y hoja de consentimiento en `DATASET.md`. Se publica acierto entre determinados, tasa de determinados y error del ratio. Si sale mal, se publica igual y la foto se presenta como orientativa o se retira.
- **Texto libre:** el PRD pide 100-200 frases y hay 50; ampliar sin bajar los umbrales del ADR 0010 §6.

## Hecho cuando
- Foto, «Cuéntame», explicador y «Datos y licencias» funcionan en el APK contra Azure, y degradan bien sin visión y sin worker.
- Arranque en frío medido y anotado.
- Resultados reales de pose en `eval/` y README.
- Asesoría y fisio contestados; APK v0.2.0 publicado y borrador del post 2.

## Lo hace Gabriel
Reunir y medir a las personas, asesoría, fisio y probar en el S24.

## Queda para quien implemente
Diseño de pantallas dentro de Crimson Ink, cadencia de consulta de trabajos, reparto en tareas y orden (la medición con personas, cuanto antes). Comprobar si la «página de método con ejemplo trabajado» de la calculadora (PRD v0.2) está completa.
