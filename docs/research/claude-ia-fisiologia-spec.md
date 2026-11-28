# Frente A (Claude): arquitectura de IA, límites de entreno y contratos del LLM

Fecha: 2026-11-28. Informe de trabajo: lo vinculante es el [ADR 0010](../adr/0010-limites-y-arquitectura-vision-ia.md).

Niveles: **A** metaanálisis o revisión sistemática · **B** ensayo · **C** evidencia indirecta · **D** consenso de expertos · **H** heurística de entrenadores · **P** propuesta propia.

## 0. Estado real del repositorio

- `vision-service/` y `eval/` solo tienen un README. No hay cola, ni `ratio_corporal`, ni endpoints de foto o etiqueta.
- El solver ya impone: 2-5 series por ejercicio y día, 3-8 ejercicios y ≤20 series por sesión, ≤6 series directas por músculo y día, ≤6 por patrón y día (salvo aislamiento, core y similares), ≤2 ejercicios por patrón y día, ≤20 series fraccionales por músculo y semana y básico pesado sin repetir el mismo ejercicio en días seguidos.
- **Huecos encontrados:**
  1. No hay tope de carga axial por sesión: sentadilla, peso muerto y remo con barra pueden caer el mismo día.
  2. No hay tope de series **fraccionales** por músculo y día: 6 directas más las indirectas de otros ejercicios no tienen techo.
  3. No hay tope de frecuencia por músculo.
- **Los ajustes no pueden saltarse los topes:** `ServicioAjustes` no escribe series, solo preferencias, y el plan siempre sale de `GeneradorRutina`. Si las series fijadas no caben, el generador las quita y el ajuste responde 422. Las dos rutas de relajación (sin series fijadas y sin mínimos por sesión) conservan todos los máximos.

## 1. El LLM local

### 1.1 Alcance cerrado
| Puede | No puede |
|---|---|
| Transcribir limitaciones declaradas a un esquema cerrado | Crear rutinas, series, repeticiones o cargas |
| Redactar el porqué de una decisión que ya tomó CP-SAT | Decidir banderas rojas, diagnosticar o quitar restricciones |
|  | Participar en el veredicto de un suplemento |

El último punto **enmienda el [ADR 0003](../adr/0003-cola-de-trabajos-gpu.md)**, que encolaba el texto del OCR para que un LLM lo normalizara. El emparejamiento pasa a ser solo determinista: un LLM que «corrige» ingredientes puede borrar una sustancia, y ese falso negativo es el fallo peligroso.

La garantía no es el prompt, es la forma de la salida: el único texto libre de la transcripción es `cita`, que se descarta si no está en lo que escribió el usuario. No hay ningún campo donde quepa una rutina.

### 1.2 Modelo
| Uso | Modelo | VRAM / RAM | Objetivo |
|---|---|---|---|
| GPU (portátil, 8 GB; ~7,3 libres) | `qwen3.5:9b` (cuantizado, 6,6 GB en disco), ya instalado | cabe con `num_ctx` 4096 | p95 ≤ 30 s por trabajo |
| Respaldo en CPU | sin definir: hay que medir un modelo pequeño antes de elegirlo | — | — |

- Parámetros: `temperature` 0, semilla fija, `think` desactivado, `format` = JSON Schema, `keep_alive` corto para liberar VRAM.
- El nombre del modelo es configuración, y cada resultado guarda `modelo_usado`.
- La licencia de los pesos se apunta en `vault/Decisiones.md` antes de darlo por bueno.
- La latencia es un objetivo, no un dato: la mide `eval/`.

### 1.3 Capas contra inyección e invenciones
1. El texto del usuario va en un bloque delimitado y el sistema lo trata como dato.
2. `format` con enums cerrados y `additionalProperties: false`.
3. Validación Pydantic y como mucho un reintento; si falla, no se inventa nada: «no entendido».
4. Comprobaciones deterministas por restricción:
   - la `cita` aparece en el texto (comparando sin tildes, mayúsculas ni espacios repetidos);
   - si hay `region`, la cita contiene una palabra de esa región (léxico propio);
   - si hay `patron`, lo mismo con el léxico de patrones;
   - `origen = profesional` solo si el texto menciona a un profesional.
5. Nunca se usa la confianza que declare el modelo.

### 1.4 Ambigüedad, abstención y banderas rojas
- Un campo `desconocido`, o una cita que no supera el léxico, produce una **ambigüedad**: la app hace una pregunta cerrada. Sin respuesta, se aplica la opción conservadora (la elige el usuario entre las propuestas; nunca se aplica sola).
- **Abstención:** ninguna restricción válida y texto no vacío → `requiere_revision = true`.
- **Banderas rojas de texto libre:** reglas de palabras clave, con negación simple («no tengo dolor en el pecho»), que corren **sobre el texto original, antes del LLM y aunque el LLM no responda**. Ante la duda, saltan. El LLM no puede quitarlas. Nivel P, pendiente de revisión por un fisio.
- Las reglas viven en un fichero de datos versionado que leen el backend (que bloquea) y `eval/` (que mide), para que no haya dos listas.

### 1.5 Explicaciones
- Entrada: solo hechos de la traza (ejercicio, motivos, series) y una lista de referencias permitidas con su id y DOI sacadas de `docs/referencias.md`. **Nada de texto del usuario.**
- Salida: `{texto, referencias:[id]}` con `id` en un enum.
- Se rechaza si cita un id que no se le dio, escribe una cifra que no estaba en los hechos, incluye un DOI o URL en el texto, o usa un término sanitario prohibido por el ADR 0007.
- Si se rechaza, se muestran los motivos deterministas que ya genera el solver.

## 2. Límites de entreno

### 2.1 Qué dice la evidencia
- **Volumen semanal:** hay dosis-respuesta con rendimientos decrecientes (Schoenfeld 2017; Pelland 2026, nivel A). Baz-Valle 2022 (A; 7 estudios, hombres jóvenes entrenados) propone 12-20 series y no ve diferencia entre moderado y alto en cuádriceps y bíceps, aunque en tríceps gana el alto. El posicionamiento del ACSM de 2026 (revisión de revisiones) sitúa la mejora de hipertrofia en volúmenes de 10 o más series por semana. Aube 2022 (B; n = 35) no ve diferencias significativas de masa entre 12, 18 y 24 series de tren inferior.
- **MEV, MAV y MRV:** son de Israetel/RP, un libro de entrenadores (H). **Ningún estudio fija un máximo recuperable.** El tope de 20 es prudencia, no fisiología demostrada.
- **Por sesión:** Remmert y cols. (2025, **preprint sin revisión por pares**) sitúan en ~11 series fraccionales el punto a partir del cual no se detecta ventaja en hipertrofia. Helms 2015 recomienda ~40-70 repeticiones por músculo y sesión (D/H, en preparación de culturismo).
- **Frecuencia:** con el volumen igualado no cambia la hipertrofia de forma relevante (Schoenfeld 2019, A); ayuda a la fuerza con rendimientos decrecientes (Grgic 2018; Pelland 2026, A).
- **Recuperación:** entrenar al fallo la alarga 24-48 h (Morán-Navarro 2017, B, n = 10). El peso muerto **no** tardó más en recuperarse que la sentadilla o la banca (Belcher 2019, B, n = 12).
- **Fatiga axial:** **no he encontrado evidencia que fije cuántos básicos con carga axial caben en una sesión.** Y Belcher 2019 va contra la idea de que el peso muerto sea especial. El tope es H, y así hay que decirlo.
- **Sobreentrenamiento:** el consenso ECSS/ACSM (Meeusen 2013, D) lo define por mala adaptación prolongada y diagnóstico por exclusión; **no da umbrales de series**. La app no puede decir que lo previene.
- **Descarga:** el Delphi de Bell 2023 (D) la define como un periodo de menos estrés; ya existe en la progresión (RF-26).

### 2.2 Propuesta de topes duros
| Tope | Valor | Nivel | Estado |
|---|---|---|---|
| Series fraccionales por músculo y semana | ≤ 20 | H (apoyado por A de forma indirecta) | existe |
| Series directas por músculo y día | ≤ 6 | H | existe |
| Series fraccionales por músculo y día | ≤ 11 | C (preprint) | **nuevo** |
| Series por sesión | ≤ 20 | H | existe |
| Ejercicios por sesión | ≤ 8 | H | existe |
| Series por ejercicio y día | 2-5 | H | existe |
| Series por patrón y día / ejercicios por patrón | ≤ 6 / ≤ 2 | H | existe |
| Básicos pesados (compuesto con carga axial) por sesión | ≤ 2 | H | **nuevo** |
| Series de básicos pesados por sesión | ≤ 10 | H | **nuevo** |
| Mismo básico pesado en días seguidos | prohibido | H | existe |
| Días por semana con trabajo directo de un músculo | ≤ 4 | H (la A dice que más frecuencia no aporta hipertrofia) | **nuevo** |

- El mínimo (10 por músculo con meta; 6 en deltoides lateral y posterior) y el objetivo (14 / 10) siguen **blandos**: un mínimo duro obligaría a generar volumen cuando no cabe.
- **Por nivel:** el perfil no guarda la experiencia, así que hay una sola tabla (intermedio). Subir topes por nivel no tiene evidencia suficiente; bajarlos para principiantes queda para cuando exista el campo.
- Las series de calentamiento no cuentan. El registro de sesiones no se limita: es lo que el usuario hizo, no lo que se le prescribe.
- «Descanso entre sesiones equivalentes»: los días del plan no son días de calendario, así que lo único que el solver puede garantizar es no poner el mismo básico pesado en días consecutivos del plan. La app no promete 48 h.

### 2.3 Proporciones: desempate acotado
Con peso lineal, un término «pequeño» puede acabar cambiando el volumen. La fórmula elegida es de **dos fases**:

1. Se resuelve sin palancas: plan base con objetivo `F*` y series dobles `V*[m]` por músculo, y `S*[d]` por día.
2. Solo si hay proporciones con confianza, se vuelve a resolver maximizando `T = Σ s[e][d] · p[e]`, con `p[e] ∈ {-1, 0, 1}`, sujeto a todas las restricciones duras y además:
   - `F(x) ≥ F* − ε`, con `ε = 3` puntos (menos que lo que premia una serie de compuesto, 4);
   - `V[m](x) = V*[m]` para todo músculo;
   - `S[d](x) = S*[d]` para todo día;
   - cada patrón principal presente en el plan base sigue presente;
   - las holguras de volumen, frecuencia y básicos no empeoran.
3. Si la fase 2 no encuentra solución, queda el plan base.

Con esto el volumen no cambia **por construcción**, aunque el solver pare en `FEASIBLE`. Las palancas nunca excluyen: no tocan el filtro. Una medida de confianza `baja` no puntúa. Las reglas de qué ejercicio puntúa son H.

## 3. Suplementos, determinista

### 3.1 Datos
- **BOE-A-2025-25042** (lista 2026, en vigor el 2026-01-01). El XML está en `https://www.boe.es/diario_boe/xml.php?id=BOE-A-2025-25042` (descargado y leído el 2026-11-28). El seed se construye con una lista curada de nombres y un test comprueba que cada nombre marcado `boe` aparece **literalmente** en el texto descargado.
- **Sinónimos:** los que trae el propio BOE entre paréntesis van como `boe`; los demás («extracto de geranio», «DMAA»…) como `propio`, revisables. PubChem queda fuera hasta comprobar su licencia.
- **Alertas:** AESAN, comprobadas el 2026-11-28: ES2026/147 (Royal Honey), ES2026/292 (Pro V) y ES2026/293 (Potent Plus), las tres por sildenafilo no declarado. Es una muestra, **no el histórico completo**, y no se ha cargado ninguna alerta de la CELAD. La app lo dice.
- La cafeína, la sinefrina y las demás del Programa de Seguimiento **no** están prohibidas según el propio BOE.

### 3.2 Normalización
NFKD sin diacríticos, minúsculas, letras griegas transliteradas (β → beta), guiones, comas decimales y puntuación unificados (`1,3-DMAA`, `1.3 dmaa` → `1 3 dmaa`), y variante sin espacios para códigos (`LGD-4033`, `LGD 4033`). Los pares que se parecen y no son lo mismo (testosterona/epitestosterona, efedrina/pseudoefedrina…) son entradas distintas y se exige palabra completa.

### 3.3 Veredictos
| Veredicto | Cuándo | Texto |
|---|---|---|
| `PROHIBIDO` | coincidencia de una sustancia del BOE (en todo momento, en competición o en ciertos deportes, indicado) | «riesgo por ingredientes declarados» |
| `ALERTA_SANITARIA` | el producto o un ingrediente figura en una alerta cargada | enlace a la alerta |
| `PRECAUCION` | coincidencia aproximada, mezcla patentada o sin cantidades, sinefrina u otro caso de vigilancia | revisar a mano |
| `NO_LEGIBLE` | OCR por debajo del umbral o sin lista de ingredientes reconocible, y sin ningún hallazgo | repetir la foto |
| `SIN_HALLAZGOS_EN_LISTA` | lectura suficiente y nada encontrado | nunca «libre de dopaje»; las clases abiertas no se detectan por nombre |

- Precedencia: `PROHIBIDO` > `ALERTA_SANITARIA` > `PRECAUCION` > `NO_LEGIBLE` > `SIN_HALLAZGOS_EN_LISTA`.
- **La incertidumbre nunca borra un hallazgo:** con mala lectura se informan los positivos y se marca `lectura_incompleta`; sin positivos, es `NO_LEGIBLE`, jamás «sin hallazgos».
- Los sellos Informed Sport o NSF se anuncian como «sello leído en la etiqueta, compruébalo», no como certificación verificada.

## Fuentes nuevas
Comprobadas el 2026-11-28 contra PubMed (E-utilities: registro y resumen); el detalle y los DOI están en [referencias.md](../referencias.md). Remmert 2025 es un preprint de SportRxiv que solo se ha visto en el resumen que devolvió el buscador.
