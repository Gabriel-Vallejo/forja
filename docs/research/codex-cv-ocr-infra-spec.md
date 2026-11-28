# Especificación CV, OCR y trabajos asíncronos

Fecha: 2026-11-28. Alcance: fase 2 (pose) y fase 4 (suplementos). Las decisiones
aceptadas de ADR 0003, 0004 y 0007 prevalecen sobre esta propuesta.

## 1. Decisiones y reconciliación

1. Las fotos de cuerpo y etiquetas se procesan **síncronamente, en RAM y en
   CPU** en `vision-service`; no viajan por `trabajo`. Es vinculante por ADR
   0003 y 0004. La cola solo recibe el texto OCR y JSON posteriores, cifrados.
2. Se mantiene MediaPipe Pose Landmarker *full* para pose. ADR 0003 y
   `arquitectura.md` ya lo fijan; RTMPose ONNX queda como experimento de eval,
   no como sustitución silenciosa.
3. Florence-2 base continúa siendo el OCR de producción porque ADR 0003 lo
   fija. PaddleOCR es el candidato técnicamente preferible si la evaluación no
   alcanza la meta; cambiarlo exige enmienda del ADR, `models.yaml` y eval.
4. La tabla conserva los cuatro estados canónicos del ADR:
   `pendiente`, `en_curso`, `hecho`, `fallido`. Los nombres pedidos por este
   encargo son una vista de protocolo: `PENDING`, `PROCESSING`, `COMPLETED`,
   `FAILED`. `EXPIRED` **no es un quinto estado persistido**: es el motivo de
   transición `en_curso -> pendiente|fallido` al vencer el lease, expuesto en
   evento/métrica `trabajo_lease_expirado_total`. No se introducen dos máquinas
   de estados incompatibles.
5. El proceso de GPU será `vision-service` como paquete/comando
   `worker.py`, no un endpoint FastAPI ni un proceso con JDBC: reclama y entrega
   por HTTPS al backend y no posee credenciales MySQL. Esta ubicación reutiliza
   contratos/Pydantic; sigue siendo el worker pull del portátil tras NAT.

## 2. Antropometría 2D: pipeline y límites

### Modelo y licencias

**Elección: MediaPipe Pose Landmarker full, modo IMAGE, una persona.** Ofrece
33 landmarks de cuerpo completo y llamadas síncronas de imagen
([guía oficial](https://developers.google.com/mediapipe/solutions/vision/pose_landmarker)).
El SDK es Apache-2.0 ([LICENSE](https://github.com/google-ai-edge/mediapipe/blob/master/LICENSE));
el peso concreto `pose_landmarker_full/float16/1` fue confirmado Apache-2.0
por un mantenedor de MediaPipe
([referencia](https://github.com/google-ai-edge/mediapipe/issues/6306)).
`models.yaml` debe fijar URL, revisión `1`, SHA-256, licencia y fecha de
descarga; no descargar en arranque. Se bloquea telemetría saliente del SDK.

Alternativa: RTMPose-M ONNX es desplegable con ONNX Runtime
([guía de MMPose](https://github.com/open-mmlab/mmpose/blob/main/docs/en/user_guides/how_to_deploy.md))
y el código MMPose es Apache-2.0
([fuente](https://github.com/open-mmlab/mmpose/blob/main/LICENSE)); la licencia
del *checkpoint* COCO concreto no se ha comprobado en su tarjeta de modelo:
**[sin verificar]**, por tanto no se incorpora.

### Protocolo y cálculo

- Petición `application/octet-stream`, JPEG/PNG/WebP, máximo 8 MiB y 16 MP;
  validar cabecera mágica, decodificar con límites anti-bomba y redimensionar a
  altura 1.536 px. No aceptar HEIC hasta disponer de decodificador evaluado.
- Guía de captura: frontal, cuerpo entero, pies separados al ancho de cadera,
  brazos relajados, ropa ceñida, cámara a altura del ombligo, trípode a 3 m y
  focal equivalente >= 50 mm. No es una medición clínica.
- Coordenadas 2D normalizadas: `cadera=(izq+der)/2`, `hombro=(izq+der)/2`;
  fémur `cadera-rodilla`, torso `hombro-cadera`, húmero `hombro-codo`,
  antebrazo `codo-muñeca`, envergadura `muñeca_izq-muñeca_der` y altura
  `nariz-promedio(talones)`. Nunca se usan los valores «world» como longitud
  real ni se guardan coordenadas.
- Ratios: `femur/torso`, `humero/antebrazo`, `envergadura/altura`. Se calcula
  su IC95 % por Monte Carlo (1.000 muestras): perturbar cada landmark con la
  sigma calibrada por visibilidad y por el error medido contra anotaciones. Sin
  esa calibración, devolver `confianza="baja"`, no fingir un IC estadístico.

### Tramos, incertidumbre y pre-flight

Los límites siguientes son **propuesta propia operativa**, no umbrales
biomecánicos ni reglas del solver: fémur/torso `<0,90`, `0,90..1,10`, `>1,10`;
húmero/antebrazo `<0,93`, `0,93..1,07`, `>1,07`; envergadura/altura
`<0,98`, `0,98..1,02`, `>1,02`. Salen de bandas simétricas alrededor de 1 para
evitar clasificar diferencias pequeñas; ADR 0007 confirma que no existen
umbrales validados para elegir ejercicios. Solo se persiste `corto|medio|largo`
si **todo** el IC95 % cae dentro del tramo. Si lo cruza: `indeterminado`,
`confianza=baja`, mensaje «repite con la cámara más lejos y recta o indícalo
manualmente»; no se persiste ni desempata nada.

| Código | Regla inicial (calibrar y versionar) | Mensaje al usuario |
|---|---|---|
| `imagen_borrosa` | varianza Laplaciano gris a 512 px < 100 | «Limpia la lente y repite sin mover la cámara.» |
| `iluminacion_baja` / `alta` | luminancia media < 60 / > 210, escala 0--255 | «Ponte frente a luz uniforme; evita contraluz o flash directo.» |
| `contraste_bajo` | desviación típica de luminancia < 25 | «Usa una pared y ropa que contrasten.» |
| `cuerpo_incompleto` | faltan nariz, hombros, caderas, rodillas o talones con visibilidad >=0,80; o margen vertical <2 % | «Aléjate hasta que salgan cabeza y ambos pies.» |
| `postura_no_neutra` | hombros/caderas con inclinación >5°, codos o rodillas con flexión >15° | «Mira al frente, relaja brazos y estira las rodillas.» |
| `perspectiva_alta` | asimetría izq/der de segmentos >10 % o roll >3° | «Centra y nivela la cámara; no la inclines ni te gires.» |
| `persona_multiple` / `pose_no_detectada` | poses != 1 o confianza media <0,80 | «Que solo aparezcas tú, entero y de frente.» |

Estos números no tienen validación aún: se congelan por versión y se ajustan
solo tras eval. La perspectiva profunda/rotación no puede certificarse con una
foto 2D; por eso un pase de pre-flight no prueba exactitud.

### RAM volátil de extremo a extremo

No usar `UploadFile`, `request.form()` ni multipart. Starlette usa
`SpooledTemporaryFile` y su umbral por defecto es 1 MiB
([código fuente](https://github.com/Kludex/starlette/blob/main/starlette/formparsers.py)).
La ruta lee `await request.body()` tras verificar `Content-Length <= 8 MiB`,
y, si falta/falsea, aplica límite en streaming con contador y aborta en 413;
mantiene `bytes`/`ndarray` locales, los sobrescribe cuando sea factible y deja
que salgan de ámbito. El backend reenvía el mismo cuerpo octet-stream, tampoco
multipart; `/tmp` de ambos contenedores es `tmpfs` y un test de integración
vigila que no aparezcan ficheros temporales durante la petición.

Desactivar trazas de cuerpos en Caddy/Uvicorn/httpx; logs estructurados solo
con `traceId`, código, bytes y latencia, nunca bytes, OCR, landmarks ni excepción
serializada. Capturar excepciones y devolver `ProblemDetail` sin `repr(request)`;
desactivar core dumps y no registrar `DEBUG` de PIL/OpenCV. El objeto de imagen
no se manda a cola, base, caché, Sentry ni métricas.

## 3. OCR de etiquetas y matcher determinista

### Pipeline síncrono

1. Validar/decode en memoria; localizar ROI de etiqueta con bordes, contornos y
   cuadrilátero. Si no hay ROI con área >=15 %: `ocr_etiqueta_no_detectada`.
2. Corregir perspectiva con homografía si el cuadrilátero es plano. Para bote
   cilíndrico, estimar dos bordes verticales y deshacer curvatura con malla
   cilíndrica; si solo se ve una franja o la malla no es estable, no inventar la
   parte oculta: pedir foto frontal y trasera (`ocr_curvatura_no_resuelta`).
3. Gris, denoise bilateral suave, CLAHE (clip 2,0, tiles 8x8), binarización
   adaptativa Gaussian y deskew por Hough/minAreaRect (corregir solo |ángulo|<=15°).
   Ejecutar OCR en original y variante; conservar por línea texto, caja y score.
4. Detectar encabezados «ingredientes», «composición», «por dosis»; extraer sus
   líneas. Si no hay encabezado o la media de score <0,80, responder
   `no_legible`, texto parcial marcado, y «haz una foto nítida y recta con toda
   la lista». No se normaliza a ingredientes ni se da una ficha de riesgo.

### Comparativa y elección

| Motor | Licencia/peso | Tamaño y CPU VPS | Recall de ingredientes |
|---|---|---|---|
| Florence-2-base | MIT, 0,23B parámetros ([modelo](https://huggingface.co/microsoft/Florence-2-base)) | grande para CPU; medir p50/p95 y RAM | no hay benchmark de etiquetas propio; no prometer >95 % |
| PaddleOCR PP-OCRv5 server | Apache-2.0 del proyecto ([licencia](https://github.com/PaddlePaddle/PaddleOCR/blob/main/LICENSE)); peso a fijar con SHA | rec 81 MB, ~31 ms CPU publicado; falta detector y E2E ([tabla](https://github.com/PaddlePaddle/PaddleOCR/blob/main/docs/version3.x/pipeline_usage/OCR.en.md)) | candidato más adecuado; verificar >95 % en eval propio |
| EasyOCR | Apache-2.0 ([repo](https://github.com/JaidedAI/EasyOCR)) | PyTorch y pesos mayores; no se ha medido | desconocido para etiquetas españolas |
| Tesseract + `tessdata_best` | Apache-2.0, incluidos datos ([repo](https://github.com/tesseract-ocr/tessdata_best)) | CPU ligero/instalable; sensible a caja/curvatura | base de comparación, no meta |

**Elección vinculante: Florence-2-base**, por ADR 0003; fijar commit/SHA y
licencia MIT en `models.yaml`. Su tamaño hace inviable afirmar latencia de VPS
sin medición. **Gate:** si recall de ingredientes críticos <95 % o p95 >10 s
en VPS, proponer ADR para reemplazarlo por PP-OCRv5 server (detector+recognizer
local); no usar su API alojada. Las licencias de pesos de Paddle/EasyOCR deben
comprobarse en la tarjeta/artefacto exacto antes de distribuirlos **[sin verificar]**.

### Normalización y decisión

El OCR solo transcribe; el matcher determinista decide coincidencias. Aplicar
NFKC, `casefold`, quitar diacríticos y puntuación no semántica, unificar `µ→u`,
`α→alpha`, espacios/guiones y tokenizar alfanumérico. Primero diccionario
exacto de nombre BOE/sinónimo/versionado; después Jaro-Winkler >=0,94 y
Levenshtein normalizada <=0,08 si longitud >=8; para 5--7: >=0,97 y <=0,04;
para <=4, solo exacta. Nunca corregir por fuzzy si OCR score <0,80.

Lista de bloqueo inicial de confusiones (exacta o revisión manual):
`cafeina/caseina`, `creatina/carnitina`, `citrulina/citicolina`,
`taurina/tiamina`, `sinefrina/sertralina`, `sinefrina/octopamina`,
`higenamina/harmine`, `dmha/dmaa`,
`1,3-dimetilamilamina/1,3-dimetilbutilamina`, `geranio/germanio`,
`methylhexanamine/metanfetamina`, `nandrolona/androstenediona`. Mantener pares reales, su fuente y decisión de
revisión en el dataset; si una cadena está a distancia de dos entradas o toca
un par bloqueado: `coincidencia_ambigua`, sin alerta positiva/negativa.

La salida dice «riesgo por ingredientes declarados», nunca certifica ausencia
de sustancias ni «libre de dopaje». El BOE y sinónimos versionados son la base
de reglas; un LLM posterior puede estructurar el texto, jamás resolver una
coincidencia ambigua.

## 4. Cola MySQL 8.4 y worker

### Esquema propuesto

```sql
CREATE TABLE trabajo (
  id BIGINT AUTO_INCREMENT PRIMARY KEY,
  uuid BINARY(16) NOT NULL,
  usuario_id BIGINT NOT NULL,
  tipo VARCHAR(48) NOT NULL,
  estado ENUM ('pendiente','en_curso','hecho','fallido') NOT NULL,
  prioridad TINYINT NOT NULL DEFAULT 5,
  carga VARBINARY(8192) NOT NULL, resultado VARBINARY(16384) NULL,
  intentos TINYINT NOT NULL DEFAULT 0, max_intentos TINYINT NOT NULL DEFAULT 3,
  disponible_en DATETIME(6) NOT NULL, lease_hasta DATETIME(6) NULL,
  lease_token BINARY(32) NULL, worker_id VARCHAR(64) NULL,
  modelo_usado VARCHAR(128) NULL, clave_idempotencia VARCHAR(80) NOT NULL,
  creado_en DATETIME(6) NOT NULL, actualizado_en DATETIME(6) NOT NULL,
  terminado_en DATETIME(6) NULL, caduca_en DATETIME(6) NOT NULL,
  codigo_fallo VARCHAR(64) NULL,
  CONSTRAINT uk_trabajo_uuid UNIQUE (uuid),
  CONSTRAINT uk_trabajo_idempotencia UNIQUE (clave_idempotencia),
  CONSTRAINT fk_trabajo_usuario FOREIGN KEY (usuario_id)
    REFERENCES usuario(id) ON DELETE CASCADE,
  INDEX ix_trabajo_reclamar (estado,tipo,disponible_en,prioridad,id),
  INDEX ix_trabajo_lease (estado,lease_hasta),
  INDEX ix_trabajo_ttl (caduca_en)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;
```

`carga`/`resultado` son JSON UTF-8 cifrado con el `Cifrador` existente y AAD
`trabajo,carga|resultado,uuid_de_trabajo`; el `uuid` binario de esta tabla es
el AAD estable. No usar columna JSON: cifrado y consultable son incompatibles.
La migración deberá usar el formato AES-GCM vigente, FK y Testcontainers MySQL.

Reclamo, en transacción corta `READ COMMITTED`:

```sql
SELECT id FROM trabajo FORCE INDEX (ix_trabajo_reclamar)
 WHERE estado='pendiente' AND tipo IN (?) AND disponible_en<=UTC_TIMESTAMP(6)
   AND caduca_en>UTC_TIMESTAMP(6)
 ORDER BY prioridad DESC, disponible_en, id LIMIT 1 FOR UPDATE SKIP LOCKED;
UPDATE trabajo SET estado='en_curso', intentos=intentos+1, worker_id=?,
 lease_token=?, lease_hasta=UTC_TIMESTAMP(6)+INTERVAL 120 SECOND,
 actualizado_en=UTC_TIMESTAMP(6) WHERE id=?;
```

`SKIP LOCKED` no espera locks ([manual MySQL](https://dev.mysql.com/doc/refman/8.0/en/innodb-locking-reads.html));
`READ COMMITTED` evita gap locks de rangos de reclamo
([manual 8.4](https://dev.mysql.com/doc/refman/8.4/en/innodb-transaction-isolation-levels.html)).

| Transición | Regla |
|---|---|
| `pendiente -> en_curso` | reclamo atómico; nuevo token aleatorio de 32 bytes; lease 120 s. |
| latido | cada 30 s; `UPDATE ... WHERE id=? AND estado='en_curso' AND lease_token=?`, extiende a ahora+120 s. |
| entrega | único `UPDATE` con mismo predicado a `hecho`; si afecta 0 filas, comprobar `hecho` y el mismo token antes de devolver 200; otro caso es 409. |
| lease vencido | barrido cada 30 s anula token; si `intentos<max`, `pendiente` con backoff, si no `fallido/codigo_fallo=lease_expirado`. |
| error | mismo criterio; espera `min(5 s*2^(intentos-1),300 s)` con jitter ±20 %. |

`caduca_en=creado_en+24 h` para pendientes/en curso; un barrido los marca
fallidos `expirado` (la vista externa usa `EXPIRED`). Todo `hecho` o `fallido`
se purga 24 h después de `terminado_en`; no conservar texto de salud más tiempo.
El historial de transición va a métricas/audit sin carga ni resultado.

El worker GPU manda `/worker/latido` cada 30 s aun ocioso. Si no hay latido de
GPU durante 60 s, el worker CPU reclama el tipo permitido, como ordena la
enmienda 0003; guarda `modelo_usado`. El worker usa Ollama local
`qwen3.5:9b` solo para normalizar texto/JSON, nunca para recibir imágenes; su
revisión y licencia se fijan en `models.yaml` antes de usarlo. Con 8 GB VRAM,
limitar GPU a concurrencia 1 y cola local 1; tras 60 s sin trabajo llamar a
Ollama con `keep_alive: 0` para
descargar y liberar VRAM, y liberar referencias/`gc.collect()` de imágenes y
modelos CPU. La API local de Ollama está en `localhost:11434`
([documentación](https://docs.ollama.com/api/introduction)); confirmar el
semántico de `keep_alive:0` contra la versión fijada antes de producción
**[sin verificar]**.

### Observabilidad

Micrometer/Prometheus, sin etiquetas de usuario, OCR ni texto: gauges
`forja_trabajos_pendientes{tipo,prioridad}`, `forja_trabajos_en_curso{tipo}`;
counters `forja_trabajos_reclamados_total`, `..._hechos_total`,
`..._fallidos_total{codigo}`, `..._lease_expirados_total`,
`forja_ocr_no_legible_total{codigo}`; histogramas `forja_trabajo_espera_segundos`,
`..._duracion_segundos{tipo,modelo}`, `forja_vision_latencia_segundos{ruta}`;
gauge/heartbeat `forja_worker_ultimo_latido_segundos{worker}`. En perfil `obs`,
Prometheus scrapea backend y `vision-service` cada 15 s; panel: cola/edad,
éxitos-fallos, p50/p95, leases, RAM/VRAM y worker ausente. Alertas: GPU sin
latido >90 s, edad p95 >10 min, fallos >5 %/15 min y disco tmpfs no aplicable.

## 5. Evaluación reproducible

Cada carpeta `eval/pose/` y `eval/ocr_suplementos/` lleva `DATASET.md`:
propósito, origen/licencia/consentimiento, versión, hash, etiquetado, partición
fija y exclusiones. Semilla fija; scripts no registran imágenes/texto sensible;
resultados JSON/CSV agregados versionados. Fotos reales de 15--20 personas,
cinta y consentimiento específico viven cifradas fuera del repo; CI valida solo
el resultado firmado/hash, como exige ADR 0004.

| Área | Hoy sintético | No demuestra | Gate real antes de activar |
|---|---|---|---|
| Pose | esqueletos/transformaciones: rotación, blur, luz, oclusión y propiedades de IC/tramo | precisión de landmark ni ratio frente a cinta en personas | >=15 personas, 3 capturas/persona; MAE ratio y tasa de cruce de umbral reportados por ratio, sin prometer máximo aún |
| Rechazo pose | imágenes degradadas etiquetadas; precisión/recall por código | que una foto aceptada sea exacta | recall >=95 % para cuerpo incompleto y falsos rechazos <=10 % en fotos conformes, ambos IC95 % reportados |
| OCR | etiquetas sintéticas tipográficas/degradadas y listas BOE sintéticas | envases, reflejos, curvatura, tipografías y composición reales | >=100 etiquetas reales consentidas/fuentes licenciadas; recall >=95 % de ingredientes críticos (IC95 % unilateral >=90 %), precisión >=98 %, CER <=2 % y `no_legible` auditado |
| Matcher | nombres/sinónimos/typos sintéticos y pares peligrosos | recall del OCR ni cobertura de sustancias abiertas | recall 100 % de conjunto de falsos negativos conocidos y 0 confusiones de pares bloqueados |

Particiones por **producto**, nunca por recorte de la misma etiqueta. Métricas OCR:
CER, word recall, precisión/recall/F1 de ingrediente crítico, detección de ROI
IoU>=0,5, tasa `no_legible`, p50/p95 CPU VPS. CI bloquea cualquier descenso
frente al JSON baseline con tolerancia explícita; la meta 95 % no se declara
cumplida con sintéticos.

## 6. Contratos backend ↔ vision-service

Todos internos por mTLS/red privada; `X-Trace-Id` UUID, `Content-Type:
application/octet-stream`, límite 8 MiB para rutas de imagen. Backend exige
antes los consentimientos `fotos_cuerpo` o `suplementos`; vision-service no
conoce usuario ni base. Respuestas y errores no incluyen la imagen.

```json
// POST /v1/pose/analizar -> 200
{"type":"object","required":["version_modelo","proporciones","rechazos"],"properties":{
 "version_modelo":{"type":"string"},"proporciones":{"type":"array","items":{"type":"object","required":["nombre","tramo","ic95","confianza"],"properties":{"nombre":{"enum":["femur_torso","humero_antebrazo","envergadura_altura"]},"tramo":{"enum":["corto","medio","largo","indeterminado"]},"ic95":{"type":"array","minItems":2,"maxItems":2,"items":{"type":"number"}},"confianza":{"enum":["alta","media","baja"]}}}},"rechazos":{"type":"array","items":{"type":"string"}}}}
// POST /v1/ocr/suplemento -> 200
{"type":"object","required":["version_modelo","estado","lineas"],"properties":{"version_modelo":{"type":"string"},"estado":{"enum":["legible","no_legible"]},"lineas":{"type":"array","items":{"type":"object","required":["texto","confianza"],"properties":{"texto":{"type":"string","maxLength":500},"confianza":{"type":"number","minimum":0,"maximum":1}}}},"codigos":{"type":"array","items":{"type":"string"}}}}
// GET /health/ready -> 200/503
{"type":"object","required":["estado","version","modelos"],"properties":{"estado":{"enum":["listo","degradado"]},"version":{"type":"string"},"modelos":{"type":"array","items":{"type":"object","required":["nombre","revision","cargado"],"properties":{"nombre":{"type":"string"},"revision":{"type":"string"},"cargado":{"type":"boolean"}}}}}}
```

`GET /metrics` usa el formato Prometheus/OpenMetrics, no JSON; sus series están
arriba. El backend crea `trabajo` solo con `{texto_ocr, version_ocr}` y la
respuesta normalizada/riesgo, ambos cifrados; nunca una URL, base64 o hash de
foto. Worker: `POST /worker/trabajos/reclamar`, `/renovar`, `/resultado` y
`/latido`, Bearer de worker hasheado/revocable; resultado requiere `lease_token`.

Errores RFC 9457: `400 imagen_formato_invalido`, `413 imagen_demasiado_grande`,
`422 imagen_borrosa|iluminacion_baja|cuerpo_incompleto|postura_no_neutra|
perspectiva_alta|ocr_etiqueta_no_detectada|ocr_curvatura_no_resuelta|
no_legible`, `403 consentimiento_faltante`, `409 lease_no_valido|
trabajo_terminado`, `429 limite_excedido`, `502 modelo_no_disponible`, `503
vision_no_lista`. Nunca devolver detalle que contenga contenido de imagen/texto.

## Fuentes comprobadas

- MediaPipe: [guía Pose](https://developers.google.com/mediapipe/solutions/vision/pose_landmarker),
  [licencia SDK](https://github.com/google-ai-edge/mediapipe/blob/master/LICENSE),
  [licencia del peso full](https://github.com/google-ai-edge/mediapipe/issues/6306).
- OCR: [Florence-2-base MIT](https://huggingface.co/microsoft/Florence-2-base),
  [PaddleOCR Apache-2.0](https://github.com/PaddlePaddle/PaddleOCR/blob/main/LICENSE),
  [tamaños/CPU PP-OCRv5](https://github.com/PaddlePaddle/PaddleOCR/blob/main/docs/version3.x/pipeline_usage/OCR.en.md),
  [EasyOCR](https://github.com/JaidedAI/EasyOCR),
  [tessdata_best](https://github.com/tesseract-ocr/tessdata_best).
- Infraestructura: [Starlette multipart](https://github.com/Kludex/starlette/blob/main/starlette/formparsers.py),
  [MySQL locking reads](https://dev.mysql.com/doc/refman/8.0/en/innodb-locking-reads.html),
  [MySQL 8.4 aislamiento](https://dev.mysql.com/doc/refman/8.4/en/innodb-transaction-isolation-levels.html),
  [Ollama local](https://docs.ollama.com/api/introduction).
