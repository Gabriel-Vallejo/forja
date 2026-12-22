# vision-service

Servicio interno de Forja ([ADR 0010](../docs/adr/0010-limites-y-arquitectura-vision-ia.md)): pose y tramos de proporciones, escáner de suplementos (OCR + reglas, sin LLM) y banderas rojas de texto libre (reglas, sin LLM). En el mismo paquete va el worker de GPU que transcribe limitaciones y redacta explicaciones con Ollama, tirando de la cola del backend por HTTPS.

```bash
uv sync --extra dev --extra pose
uv run python -m forja_vision.cv.descargar_modelo         # modelo de pose, con SHA-256 fijado
FORJA_VISION_TOKEN=... uv run uvicorn --factory forja_vision.api.app:app_por_defecto --port 8090 --no-access-log
FORJA_BACKEND_URL=https://... FORJA_WORKER_TOKEN=... uv run python -m forja_vision.worker
uv run ruff check . && uv run mypy --strict forja_vision && uv run pytest
uv run python -m forja_vision.llm.referencias            # regenera datos/referencias.json desde docs/referencias.md
```

| Ruta | Qué hace |
|---|---|
| `GET /health` | sin token |
| `GET /metrics` | con token, salvo `FORJA_METRICAS_PUBLICAS=1` (compose) |
| `POST /v1/pose/analizar` | `application/octet-stream`, ≤ 8 MiB y 16 MP |
| `POST /v1/suplementos/escanear` | ídem; veredicto por reglas, «riesgo por ingredientes declarados» |
| `POST /v1/limitaciones/banderas` | `{"texto"}` (1-2000) |

- **Privacidad:** cuerpo leído en streaming con tope, nunca multipart; nada en disco ni en logs; errores RFC 9457 con `codigo` que no repiten la entrada.
- **Datos** (`datos/`): `sustancias.json` (a mano desde `boe-2026-26479.txt`; pasado su `vigenteHasta`, el escáner avisa de que la lista ya no está vigente), `alertas.json` (3 alertas de AESAN, no completa), `banderas.json`, `lexicos.json` y `referencias.json`. Todos son propuesta propia revisable; las banderas, pendientes de un fisio.
- **Modelos:** [models.yaml](models.yaml). **Evaluación:** [eval/](../eval/README.md).
