# Auditoría cruzada Claude ↔ Codex (2026-11-28)

Cómo se hizo: Codex (`gpt-5.6-terra`, solo lectura) auditó el [informe de Claude](claude-ia-fisiologia-spec.md) contra el código; Claude revisó el [informe de Codex](codex-cv-ocr-infra-spec.md). Los dos informes quedan como se escribieron. Lo que vale es el [ADR 0010](../adr/0010-limites-y-arquitectura-vision-ia.md).

## Codex sobre Claude y sobre el código
| Gravedad | Hallazgo | Comprobado | Resolución |
|---|---|---|---|
| Crítica | Un bloqueo o una limitación nueva no afecta al plan ya generado: `GET /planes/actual` lo sigue sirviendo | sí | ADR §3.1 |
| Crítica | `limitar_carga` y `tempo_controlado` no restringen nada (`Reglas.incumple` devuelve `false`), ni siquiera si vienen de un profesional | sí | ADR §3.2 |
| Alta | `GET /progresion/{id}` da series y carga de cualquier ejercicio, filtrado o no | sí | ADR §3.3 |
| Alta | Una carga registrada de hasta 1.000 kg pasa a ser la carga inicial del siguiente plan | sí | **Se acepta**: es lo que el usuario dice haber levantado, no una prescripción nueva. Con `limitar_carga` ya no se arrastra |
| Alta | Banderas de texto libre y perfiles no adaptables sin integrar | sí | ADR §4 |
| Alta | La fase 2 del desempate podía cambiar un compuesto por un aislamiento del mismo patrón | sí (error de Claude) | ADR §2 |
| Crítica | Codex descartaba positivos con OCR de baja confianza; Claude exige conservarlos | sí | Los positivos nunca se suprimen |
| Crítica | Codex dejaba un LLM normalizando ingredientes | sí | No hay LLM en suplementos |
| Alta | Dos normalizadores distintos (NFKC con µ y α; NFKD con β y coma decimal) | sí | Uno solo, en `ocr/` |
| Alta | Con 3 alertas y ninguna de la CELAD, «sin hallazgos» promete de más | sí | La respuesta lleva la cobertura y la fecha de corte; la app las enseña |
| Media | El tope de 11 series fraccionales se apoyaba en un preprint visto solo por resumen | sí | Pasa a nivel H/P |

## Claude sobre Codex
| Gravedad | Hallazgo | Resolución |
|---|---|---|
| Crítica | Centros de los tramos en 1,0. Con proporciones segmentarias habituales (fémur/torso ≈ 0,85; húmero/antebrazo ≈ 1,27), casi todos saldrían «corto» en una y «largo» en la otra | Centros en 0,85 y 1,27, propuesta propia sin validar |
| Crítica | `envergadura` como distancia muñeca-muñeca **con los brazos relajados**: no mide la envergadura | Fuera de la foto; solo se declara a mano |
| Crítica | Umbrales difusos que casi nunca se activan (5-7 letras: distancia ≤ 0,04 es 0 ediciones; con ≥ 8 hacen falta 13 letras para admitir una): `sibutramina` con una errata del OCR se perdía | Distancia de edición por longitud: ≤ 5 exacta, 6-8 una, ≥ 9 dos; lo aproximado es `PRECAUCION` |
| Crítica | `coincidencia_ambigua` «sin alerta positiva ni negativa» | La duda es `PRECAUCION`, nunca silencio |
| Alta | Florence-2 no da confianza por línea (su propio contrato la exige), es generativo y puede inventar u omitir texto, y arrastra PyTorch | RapidOCR 3.10.0 (PP-OCR en ONNX, Apache-2.0, CPU, modelos incluidos). **Enmienda el ADR 0003** |
| Alta | Sin autenticación entre backend y `vision-service` («mTLS/red privada» sin definir) | Token de servicio en cabecera |
| Media | `clave_idempotencia` única global: choca entre usuarios | Única por usuario |
| Media | `EXPIRED` no persistido | Se persiste `expirado`: el encargo lo pide como estado |
| Reconciliado bien | SKIP LOCKED con worker sin credenciales de MySQL; imágenes fuera de la cola | Se mantiene |
