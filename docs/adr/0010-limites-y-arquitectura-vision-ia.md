# 0010. Límites de entreno y arquitectura de visión e IA

- **Estado:** aceptada (2026-11-28)
- **Fecha:** 2026-11-28
- **Enmienda:** [0003](0003-cola-de-trabajos-gpu.md) (qué se encola, motor de OCR, estado `expirado`) y [0007](0007-motor-de-seleccion-de-ejercicios.md) (cómo desempatan las palancas, `limitar_carga`).
- **Número:** el encargo pedía `0008`, pero ya lo ocupa la [sincronización sin conexión](0008-sincronizacion-sin-conexion.md).
- **Respaldo:** [investigación de Claude](../research/claude-ia-fisiologia-spec.md), [de Codex](../research/codex-cv-ocr-infra-spec.md) y [auditoría cruzada](../research/auditoria-cruzada.md). Si discrepan de este ADR, manda este.

## 1. Topes duros

Son heurísticas (H) o propuestas propias (P). Ningún estudio fija un máximo recuperable ni cuántos básicos axiales caben en una sesión ([referencias](../referencias.md)). La app no dice que prevengan el sobreentrenamiento ni lesiones.

| Tope | Valor | Clave en `forja.rutina` | Nivel |
|---|---|---|---|
| Series fraccionales (secundario = 0,5) por músculo y semana | ≤ 20 | `volumen.maximo` | H |
| Series directas por músculo y día | ≤ 6 | `sesion.series-maximas-por-musculo-y-dia` | H |
| Series fraccionales por músculo y día | ≤ 11 | `sesion.series-fraccionales-maximas-por-musculo-y-dia` | H/P (preprint) |
| Series por sesión | ≤ 25 (era 20 hasta el 2026-12-04: cortaba las sesiones de 90 min en ~58) | `sesion.series-maximas-por-sesion` | H |
| Ejercicios por sesión | ≤ 8 | `sesion.ejercicios-maximos` | H |
| Series por ejercicio y día | 2-5 | `sesion.series-*-por-ejercicio` | H |
| Series por patrón y día (salvo aislamiento, core, acarreo, pliometría, movilidad y cardio) | ≤ 6 | `sesion.series-maximas-por-patron-y-dia` | H |
| Ejercicios del mismo patrón por día | ≤ 2 | `sesion.maximo-por-patron` | H |
| Básicos pesados (compuesto con carga axial) por sesión | ≤ 2 | `sesion.basicos-pesados-maximos` | H |
| Series de básicos pesados por sesión | ≤ 10 | `sesion.series-pesadas-maximas` | H |
| Mismo básico pesado en días consecutivos del plan | prohibido | (código) | H |
| Días por semana con trabajo directo de un músculo | ≤ 4 | `sesion.frecuencia-maxima` | H |
| Peso del desempate por proporciones | pérdida ≤ `ε = 3` puntos, volumen idéntico | `pesos.palancas-tolerancia` | P |

- Son **máximos duros** en el modelo CP-SAT y se mantienen en las dos relajaciones (sin series fijadas y sin mínimos por sesión). Los mínimos y objetivos siguen blandos.
- Ningún ajuste (`mas`, `menos`, `reemplazar`, `no_recomendar`, `variedad`, `enfocar`) ni `PUT /planes/preferencias` escribe series: todo plan sale del generador. Un ajuste que no cabe responde 422.
- No hay topes por nivel de experiencia: el perfil no guarda ese dato. Queda pendiente.
- El registro de lo entrenado no se limita.

## 2. Desempate por proporciones (Nivel H)

1. **Fase 1:** se resuelve sin palancas. Es el plan base.
2. **Fase 2**, solo si hay proporciones guardadas: se maximiza `Σ series[e][d] · p[e]`, `p[e] ∈ {0, 1}`, con todas las restricciones duras y además:
   - objetivo principal ≥ el de la fase 1 − `ε`;
   - series dobles de cada músculo y series de cada día, **iguales** a las de la fase 1;
   - cada patrón principal que tenía un compuesto lo sigue teniendo;
   - ninguna holgura (volumen, frecuencia, básicos) empeora.
3. Sin solución o sin mejora, queda el plan base.

Las palancas no filtran ni excluyen. Las reglas de fémur/torso se retiraron (enmienda 2026-12-22, INV-13): el valor no puntúa, no se cita y la foto ya no lo guarda ni lo devuelve. Reglas (H, «suele ir bien a gente con tus proporciones; pruébalo»):

| Proporción y tramo | Puntúan |
|---|---|
| `humero_antebrazo` largo | `Dumbbell_Bench_Press` |
| `envergadura_altura` largo | `Barbell_Deadlift` |
| `envergadura_altura` corto | `Sumo_Deadlift` |

## 3. Correcciones al motor actual

1. **Plan vigente revalidado.** `GET /planes/actual` aplica el bloqueo (409 `bandera_roja_activa`) y quita de la respuesta los ejercicios que las limitaciones **actuales** excluyen o sustituyen; sus nombres van en `retirados`. La versión guardada no cambia.
2. **`limitar_carga`** (P) incumple si el ejercicio carga en axial, exige agarre pesado o es con barra; sigue la escalera, y si es de profesional, excluye. A los ejercicios anotados con `limitar_carga` no se les arrastra la carga de la última sesión. **`tempo_controlado`** incumple si el ejercicio tiene impacto.
3. **Progresión:** `GET /progresion/{id}` responde 409 con bloqueo activo, y 409 `ejercicio_no_compatible` si las limitaciones actuales excluyen o sustituyen el ejercicio.

## 4. Qué hace cada pieza

| Pieza | Dónde corre | Decide |
|---|---|---|
| Pose y calidad de foto | `vision-service`, CPU, síncrono, en RAM | tramos, con rechazo previo |
| OCR y emparejamiento de suplementos | `vision-service`, CPU, síncrono, en RAM. **Sin LLM** | veredicto por reglas |
| Banderas rojas de texto libre | `vision-service`, CPU, síncrono. **Sin LLM** | por reglas; el backend bloquea |
| Transcribir limitaciones y redactar explicaciones | worker GPU + Ollama, por la cola | nada: propone y el usuario confirma |

- El LLM nunca genera rutinas, series, repeticiones, cargas ni diagnósticos, y no toca los suplementos.
- Sin `vision-service`, las rutas de foto, etiqueta y texto libre responden 503 `vision_no_disponible` (**falla cerrado**: sin reglas de banderas no se acepta texto libre). Todo lo demás funciona igual. Sin worker GPU, los trabajos caducan y la app usa el formulario guiado y los motivos deterministas.
- `limitaciones/texto` llama primero a las banderas. Con alguna: guarda el bloqueo (origen `texto`), no encola nada y devuelve las banderas. Una lista de perfiles que no se adaptan sin profesional (embarazo, lesión medular, enfermedad neuromuscular, cardiopatía) cuenta como bandera. La lista es P y la tiene que revisar un fisio.
- **Preguntas con botones siempre (enmienda 2026-12-22, decisión de Gabriel, INV-26).** El texto viaja con las diez señales de alarma del cuestionario de dolor contestadas en el mismo envío; sin alguna, 400 y no se mira nada. Primero deciden los botones (bloqueo de origen `banderas`, el texto no sale del backend) y el texto solo puede añadir un bloqueo. Al bloquear se borran las transcripciones anteriores. Con todo limpio se levantan los bloqueos `banderas` y `texto`, ya con el trabajo encolado. Las respuestas no se guardan. Diseño en `docs/investigacion/diseno-cuentame.md`.
- **Desactivado (2026-12-22, decisión de Gabriel).** «Cuéntame» no se ofrece en la app y `limitaciones/texto` responde 503 aunque haya `vision-service` (`forja.texto-libre.activo`, `false` por defecto). Se reactiva cuando las banderas reconozcan mejor las señales que ya existen, superen el lote ciego y las revise un profesional sanitario.

### 4.1 OCR
**RapidOCR 3.10.0** (modelos PP-OCR en ONNX dentro del paquete, Apache-2.0, CPU). Si no supera los umbrales con etiquetas reales, se reconsidera. Preprocesado en OpenCV: ROI, perspectiva, CLAHE y enderezado; se lee la imagen original y la procesada y **se unen** los hallazgos. La corrección cilíndrica no se implementa: una etiqueta curva que no se lee es `NO_LEGIBLE` y se pide otra foto.

### 4.2 Emparejamiento
- Un normalizador: NFKD sin diacríticos, minúsculas, griegas transliteradas, puntuación y guiones a espacio, y comparación también sin espacios para códigos y nombres partidos.
- Palabra completa. Aproximado por distancia de edición: hasta 5 caracteres, solo exacta; 6-8, una; 9 o más, dos.
- Lista de pares que no se confunden (entradas distintas; si el texto es exactamente la inocua, no se marca la otra).
- Exacta con una sustancia del BOE → `PROHIBIDO`. Aproximada → `PRECAUCION`, también con OCR de baja confianza.
- Precedencia: `PROHIBIDO` > `ALERTA_SANITARIA` > `PRECAUCION` > `NO_LEGIBLE` > `SIN_HALLAZGOS_EN_LISTA`. **La incertidumbre nunca borra un hallazgo**; `NO_LEGIBLE` solo sin hallazgos, cuando la confianza media es < 0,80 o no hay lista de ingredientes reconocible.
- Texto fijo: «riesgo por ingredientes declarados». Nunca «libre de dopaje». La respuesta lleva la cobertura de alertas y su fecha de corte.

### 4.3 Pose
MediaPipe Pose Landmarker *full* (Apache-2.0), descargado por script con URL y SHA-256 fijados; nunca al arrancar. Solo `femur_torso` y `humero_antebrazo`; la envergadura no se saca de la foto.

| Proporción | corto | medio | largo |
|---|---|---|---|
| `femur_torso` | < 0,79 | 0,79-0,91 | > 0,91 |
| `humero_antebrazo` | < 1,19 | 1,19-1,35 | > 1,35 |
| `envergadura_altura` (solo manual) | < 0,98 | 0,98-1,04 | > 1,04 |

**Estos cortes son P y no están validados.** El intervalo del ratio se propaga desde un error supuesto de cada punto (σ = 0,4 % de la altura de la persona en la imagen, configurable); si cruza un corte, el tramo es `indeterminado` y no se guarda. Una foto nunca da confianza `alta`. Es esperable que muchas fotos salgan indeterminadas.

Rechazos previos (valores iniciales, a calibrar), cada uno con mensaje accionable: `imagen_borrosa` (varianza del Laplaciano a 512 px < 100), `iluminacion_baja` (< 60) y `iluminacion_alta` (> 210), `contraste_bajo` (σ < 25), `pose_no_detectada`, `persona_multiple`, `cuerpo_incompleto` (visibilidad < 0,8 en hombros, codos, muñecas, caderas, rodillas, tobillos y nariz, o pegados al borde), `postura_no_neutra` (hombros o caderas > 5°, rodillas flexionadas > 15°) y `perspectiva_alta` (asimetría izquierda-derecha de un segmento > 10 %).

### 4.4 Privacidad
Cuerpo `application/octet-stream`, nunca multipart; máximo 8 MiB y 16 megapíxeles, comprobados por cabecera antes de decodificar. Nada en disco, base, cola, logs, métricas ni mensajes de error. El tope de 8 MiB del backend vale solo para las dos rutas exactas de imagen; el resto sigue en 256 KiB. «Borrar los buffers» significa soltar las referencias: Python y la JVM no garantizan la sobrescritura, y no se promete. En la app, el fichero temporal de la cámara se borra siempre (también si falla el envío) y la foto no va a la galería.

## 5. Contratos

JSON en camelCase. Errores RFC 9457 con `codigo`. Ningún error repite el contenido recibido.

### 5.1 `vision-service` (interno)
`Authorization: Bearer ${FORJA_VISION_TOKEN}` en `/v1/**` y en `/metrics`. `/health` sin token. *Enmienda 2026-12-04:* en Azure el puerto está expuesto a internet (el backend no llega a una app interna en ese entorno; decisión de Gabriel), así que el token es la única barrera. Solo el compose, con el puerto en 127.0.0.1, abre `/metrics` (`FORJA_METRICAS_PUBLICAS=1`).

```
GET  /health  → {"estado":"listo"|"degradado","version":str,"modelos":{"pose":bool,"ocr":bool}}
GET  /metrics → texto Prometheus

POST /v1/pose/analizar            (octet-stream)
 200 {"versionModelo":str,"proporciones":[{"nombre":"femur_torso"|"humero_antebrazo",
      "tramo":"corto"|"medio"|"largo"|"indeterminado","confianza":"media"|"baja"}]}
 422 codigo = rechazo de §4.3 · 400 imagen_no_valida · 413 imagen_demasiado_grande · 503 modelo_no_disponible

POST /v1/suplementos/escanear     (octet-stream)
 200 {"veredicto":"PROHIBIDO"|"ALERTA_SANITARIA"|"PRECAUCION"|"NO_LEGIBLE"|"SIN_HALLAZGOS_EN_LISTA",
      "lecturaIncompleta":bool,"confianzaOcr":0..1,"versionOcr":str,"versionLista":str,
      "coberturaAlertas":{"fuentes":[str],"alertas":int,"fechaCorte":"AAAA-MM-DD","completa":bool},
      "hallazgos":[{"sustancia":str,"categoria":str,
        "ambito":"siempre"|"en_competicion"|"ciertos_deportes"|"alerta"|"vigilancia",
        "coincidencia":"exacta"|"aproximada","textoLeido":str,"url":str|null}],
      "sellos":["informed_sport"|"nsf_sport"],"aviso":str}
 400 · 413 · 503 como en pose

POST /v1/limitaciones/banderas    {"texto":str (1..2000)}
 200 {"banderas":[{"codigo":str,"nivel":"urgencias_hoy"|"profesional_en_dias","motivo":str}]}
```

### 5.2 Trabajos
`carga` y `resultado` por tipo. Los códigos son los de los enums de `es.forja.restricciones.modelo` en minúsculas.

`transcribir_limitaciones`
```json
{"carga": {"texto": "str 1..2000"},
 "resultado": {
  "restricciones": [{"region": "código|null", "lado": "izquierdo|derecho|ambos|no_aplica", "patron": "código|null",
                     "tipo": "código", "estado": "actual|ultimos_12_meses|historico_sin_limitacion",
                     "origen": "usuario|profesional", "cita": "str ≤500, literal del texto"}],
  "ambiguedades":  [{"cita": "str", "motivo": "sin_zona|zona_no_confirmada|patron_no_confirmado|sin_tipo|origen_no_confirmado"}],
  "requiereRevision": true}}
```
- El esquema que ve el LLM admite `desconocido` en cada campo; en `restricciones` no llega ninguno. Si `lado` es desconocido, `ambos` (conservador); si lo es `estado`, `actual`. Si falta zona **y** patrón, o el tipo, es ambigüedad.
- La cita tiene que estar en el texto; la zona y el patrón, apoyados por el léxico de su cita. `requiereRevision` si hay ambigüedades o no sale ninguna restricción.
- Máximo 10 restricciones y 10 ambigüedades. `additionalProperties: false` en todo.

`explicar_ejercicio`
```json
{"carga": {"ejercicio": "str", "hechos": ["str"], "referencias": [{"id": "r1", "cita": "str", "doi": "str|null"}]},
 "resultado": {"texto": "str ≤900", "referencias": ["r1"]}}
```
Se rechaza (`fallo` con `explicacion_rechazada`) si cita un id no dado, si hay una referencia con un DOI que no esté en la lista blanca generada desde `docs/referencias.md`, si el texto trae una cifra que no estaba en `ejercicio`, en `hechos` ni en las citas dadas (un id como `r1` no cuenta), un DOI o URL, o un término prohibido (rehabilita, alivia, corrige, previene, cura, trata, diagnostica, detecta, seguro para tu lesión, libre de dopaje).

Modelo: `qwen3.5:9b` (configurable), `temperature` 0, semilla fija, sin *thinking*, `num_ctx` 4096, `format` = JSON Schema, un reintento si la salida no cumple el esquema (una explicación rechazada por cifra inventada o término prohibido **no** se reintenta, a propósito) y `keep_alive: 0` cuando la cola se vacía.

### 5.3 Cola
Tabla `trabajo`: `uuid`, `usuario_id` (FK con borrado en cascada), `tipo`, `estado` (`pendiente`, `en_curso`, `hecho`, `fallido`, `expirado`), `carga` y `resultado` **cifrados**, `intentos`, `max_intentos` (3), `disponible_en`, `lease_hasta`, `lease_token`, `worker_id`, `modelo_usado`, `codigo_fallo`, `clave_idempotencia` (única **por usuario**), fechas y `caduca_en`. Índices para reclamar `(estado, tipo, disponible_en, id)`, leases `(estado, lease_hasta)` y TTL.

- El `SELECT … FOR UPDATE SKIP LOCKED` (en `READ COMMITTED`) está en el **backend**. El worker, `vision-service/worker/`, tira por HTTPS y **no tiene credenciales de MySQL** (ADR 0003 §2).
- Lease 120 s; latido cada 30 s. Entrega y fallo con un único `UPDATE` condicionado al `lease_token`; reentregar un trabajo `hecho` con su token responde 204. Reintento tras `min(5 · 2^(n-1), 300)` s; al agotar, `fallido`.
- `caduca_en` = creado + 24 h → `expirado`. Los terminados se borran 24 h después. Máximo 5 trabajos vivos por usuario (429). Revocar el consentimiento `limitaciones` borra sus trabajos.
- El respaldo en CPU del ADR 0003 §6 **no se implementa**: no hay modelo de CPU elegido ni medido.

```
Worker (Authorization: Bearer ${FORJA_WORKER_TOKEN}; sin token configurado, las rutas responden 401)
POST /api/v1/worker/trabajos/reclamar        {"workerId":str,"tipos":[str]} → 200 {"id","tipo","carga":{…},"leaseToken","leaseSegundos"} | 204
POST /api/v1/worker/trabajos/{id}/latido     {"leaseToken"} → 204 | 409
POST /api/v1/worker/trabajos/{id}/resultado  {"leaseToken","modeloUsado","resultado":{…}} → 204 | 409 | 422
POST /api/v1/worker/trabajos/{id}/fallo      {"leaseToken","codigo"} → 204 | 409
```
El backend **valida** el resultado contra el esquema (códigos, longitudes y cita literal): no se fía del worker.

### 5.4 API para la app
| Ruta | Consentimiento | Respuesta |
|---|---|---|
| `POST /api/v1/perfil/proporciones/foto` (octet-stream) | `fotos_cuerpo` | 200 con la respuesta de pose; guarda solo tramos determinados · 422 rechazo · 503 |
| `GET` · `PUT` · `DELETE /api/v1/perfil/proporciones` | `fotos_cuerpo` | tramos guardados, cifrados; `PUT` es la entrada manual `{"proporciones":[{"nombre","tramo"}]}` |
| `POST /api/v1/suplementos/escaneo` (octet-stream) | `suplementos` | 200 con la respuesta del escáner; no guarda nada |
| `POST /api/v1/limitaciones/texto` `{"texto","senales"}` | `limitaciones` | 200 `{"banderas":[…],"trabajo":null}` · 202 `{"banderas":[],"trabajo":uuid}` · 400 · 503 |
| `POST /api/v1/planes/actual/ejercicios/{dia}/{idExterno}/explicacion` | los de `por-que` | 202 `{"trabajo":uuid}` |
| `GET /api/v1/trabajos/{uuid}` | dueño (si no, 404) | `{"uuid","tipo","estado","resultado":obj|null,"codigoFallo":str|null}` |

## 6. Umbrales de `eval/`
`eval/comprobar.py` falla si un resultado versionado no llega. **Con datos sintéticos no se demuestra la precisión con personas ni con envases reales**; la columna «real» sigue pendiente y bloquea decir que el modelo está validado.

| Evaluación | Métrica | Umbral (hoy, sintético o redactado) | Real, pendiente |
|---|---|---|---|
| Tramos | acierto entre los determinados | ≥ 0,98 (esqueletos con ruido) | ≥ 15 personas contra cinta |
| Calidad de foto | rechazo por defecto simulado / rechazo falso | ≥ 0,95 / ≤ 0,10 | fotos reales |
| Emparejador | recall en falsos negativos conocidos / confusiones de pares bloqueados | 1,00 / 0 | — |
| OCR + veredicto | recall de sustancias críticas / precisión | ≥ 0,95 / ≥ 0,98 (etiquetas generadas y degradadas) | ≥ 100 etiquetas |
| OCR + veredicto | etiquetas con sustancia que salen `SIN_HALLAZGOS_EN_LISTA` | 0 | 0 |
| Banderas de texto | sensibilidad / especificidad | 1,00 / ≥ 0,90 sobre las frases del conjunto | frases de usuarios |
| Transcripción (100 frases) | restricciones inventadas (cita no literal, o zona o patrón no apoyados) | 0 | — |
| Transcripción | acierto de zona + tipo / ambiguas detectadas | ≥ 0,80 / ≥ 0,90 | — |

El conjunto de frases lo escribe el mismo equipo que las reglas: el 1,00 de banderas mide regresión, no sensibilidad real. Los tests adversariales del solver van en JUnit (el solver es Java); en `pytest` van los de las barreras del LLM.

## Alternativas descartadas
| Opción | Por qué no |
|---|---|
| Palancas con peso pequeño en el objetivo | Un peso «pequeño» puede cambiar el volumen |
| Florence-2 | Generativo, sin confianza por línea y con PyTorch en un servidor sin GPU |
| Worker con acceso directo a MySQL | Expone la base al portátil (ADR 0003 §2) |
| LLM para normalizar ingredientes | Puede borrar una sustancia: falso negativo |
| Dos copias de las reglas de banderas (Java y Python) | Divergen; se prefiere una y fallar cerrado |

## Consecuencias y pendiente
- Un APK nuevo (cámara) y desplegar `vision-service` en Azure, que no está hecho.
- Pendiente: revisión por un fisio de banderas y perfiles; datos reales de pose y etiquetas; histórico de alertas de AESAN y CELAD; topes por nivel; respaldo en CPU del LLM.
