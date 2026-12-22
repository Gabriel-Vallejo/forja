# Diseño de INV-26: preguntas obligatorias en «Cuéntame»

**Estado:** diseño aplicado, 2026-12-22. Gabriel eligió este camino ese día. El código está en `main` (PR 15). «Cuéntame» sigue oculta y desactivada, y este documento no autoriza a activarla.

## El problema
Hoy el texto libre decide solo si hay una señal de alarma. Si la lista de palabras no la reconoce, el texto pasa al modelo y la persona recibe propuestas. En el lote ciego reconoce 23 de 44 ([I-04](seguimiento.md)): las otras 21 habrían seguido adelante.

## La idea
**No se propone nada a partir de un texto sin las diez preguntas de alarma contestadas en ese mismo envío.** El texto solo puede añadir un aviso; no encontrar nada en él no significa nada.

Las preguntas ya existen: son las del cuestionario de dolor (`Dolor.tsx`), con sus reglas en `BanderasRojas.java`. No se inventa ningún criterio nuevo.

## Recorrido
1. La persona contesta el dolor por zona y las diez señales. Ninguna viene marcada.
2. Escribe su texto y lo envía todo junto.
3. El servidor evalúa **primero los botones**. Con una señal, bloquea, no envía el texto a ningún sitio y enseña el motivo.
4. Sin señales en los botones, revisa el texto con la lista de palabras. Con una señal, bloquea igual, aunque los botones digan que no.
5. Solo si las dos comprobaciones salen limpias se encola la transcripción. La persona confirma cada propuesta, como ahora.

Las preguntas van antes del texto para que la persona vea las señales antes de contar su caso.

## Contrato
`POST /api/v1/limitaciones/texto` pasó de `{"texto"}` a `{"texto", "senales"}`. `senales` es el `SolicitudBanderas` que ya usa `POST /api/v1/banderas`.

| Caso | Respuesta | Efecto |
|---|---|---|
| Función desactivada | 503, como hoy | Ninguno |
| Falta `senales` o una respuesta | 400 | Ninguno: ni bloqueo, ni lista, ni trabajo |
| Señal en los botones | 200 con banderas, `trabajo` nulo | Bloqueo de origen `banderas`; el texto se descarta |
| Señal solo en el texto | 200 con banderas, `trabajo` nulo | Bloqueo de origen `texto` |
| Botones limpios y `vision-service` caído | 503 | No se levanta ningún bloqueo |
| Todo limpio | 202 con `trabajo` | Se levantan los bloqueos `banderas` y `texto`, ya con el trabajo encolado |

Al bloquear se borran también las transcripciones anteriores de esa persona, para que no queden propuestas viejas a mano.

**Alternativa descartada:** guardar que el cuestionario se contestó hace poco y aceptar el texto después. Ahorra repetir preguntas, pero guarda otro dato de salud y obliga a inventar cuánto tiempo vale una respuesta. En el mismo envío no hace falta guardar nada nuevo.

## Dónde se toca
- **Backend:** `TextoLibreControlador`, `ServicioTextoLibre`; reutiliza `SolicitudBanderas` y `BanderasRojas`. Sin migración.
- **App:** sacar el cuestionario de `Dolor.tsx` a un componente que usen las dos pantallas, para que no haya dos copias de las preguntas. `Cuentame.tsx` lo enseña antes del texto.
- **Documentos:** enmienda al ADR 0010 (§4 y tabla de la API), `docs/api/openapi.json`, PRD (RF-05) y `docs/arquitectura.md`.
- **No se toca:** `CUENTAME_DISPONIBLE` y `forja.texto-libre.activo`, que siguen en `false`.

## Cómo se comprueba
| Criterio | Prueba |
|---|---|
| 0 trabajos creados si falta cualquiera de las diez respuestas | Test parametrizado en el servidor, quitando una cada vez |
| Cada señal de los botones bloquea y el texto no sale del backend | Un caso por regla; sin llamadas a `ClienteVision` ni a la cola |
| Una señal en el texto bloquea con todos los botones en «no» | Test en el servidor |
| Un texto limpio no levanta nada si los botones marcan una señal | Test en el servidor |
| Un fallo a medias no levanta bloqueos | Ampliar `ServicioTextoLibreOrdenTest` |
| No se puede enviar sin contestar y ninguna respuesta viene marcada | Test de `Cuentame.tsx` |
| Las respuestas no se guardan ni van al log | Revisión del diff y test del log |

### Contraste con lo que entró en `main` (PR 15)
Leído el código el 2026-12-22. El contrato, el orden y los efectos de la tabla coinciden con el diseño. La función sigue apagada en la app y en el servidor.

Queda por debajo de la tabla de pruebas:
- **Bloqueo por cada señal:** la ruta se prueba con dolor en el pecho y con mareo. Las diez reglas se prueban aparte, en `BanderasRojasTest`.
- **Respuestas en el log:** estas clases no escriben ninguno, pero ningún test lo vigila en esta ruta.

Las dos van antes de activarla; ninguna afecta a nadie mientras siga oculta.

**Lo que esto no demuestra:** que la gente entienda las preguntas o las conteste bien. Garantiza que se hacen, no que se acierte. Medirlo exige personas, y por tanto autorización y consentimientos.

## Lo que queda abierto
**Para el profesional sanitario** (hoy no está en `docs/revision-fisio.md`):
1. La lista de palabras bloquea por **lesión medular** y **enfermedad neuromuscular**, pero ningún cuestionario con botones pregunta por ellas. Si el texto no las reconoce, nadie más las recoge. ¿Hay que añadirlas y con qué redacción?
2. **Embarazo** y **problema de corazón** sí están en el cribado, pero con distinto efecto: en el texto bloquean el plan; en el cribado recomiendan consultar y no lo bloquean. ¿Cuál es el correcto?
3. Si los botones dicen «no» y el texto dice que sí, se bloquea. ¿Basta con reescribir el texto para levantarlo, como hoy?
4. ¿Valen las diez preguntas tal como están para quien cuenta una discapacidad o una asimetría sin dolor?

**Para Gabriel, cuando toque activarla:** sus tres condiciones siguen vigentes, incluida la de superar el lote ciego. Con este diseño la lista de palabras pasa a ser una segunda red, así que puede decidir si mantiene la meta de 40 de 44 o la cambia. Hasta entonces no se cambia.
