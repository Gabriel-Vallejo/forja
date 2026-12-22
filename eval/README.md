# eval

Datasets etiquetados, scripts de evaluación y resultados agregados y versionados en `resultados/` (con versión, fecha y modelo). Se ejecutan con el entorno de `vision-service` (`uv`), que ya instala `forja_vision`:

```bash
cd vision-service
uv sync --extra dev --extra pose
uv run python ../eval/pose/evaluar.py                          # sintético, ~1 min
unshare -rn uv run --offline python ../eval/suplementos/evaluar.py   # emparejador + RapidOCR real sin red
uv run python ../eval/suplementos/evaluar.py --sin-ocr         # solo el emparejador
uv run python ../eval/limitaciones/evaluar.py                  # banderas + Ollama local (qwen3.5:9b)
uv run python ../eval/limitaciones/evaluar.py --sin-llm        # solo banderas
python3 ../eval/comprobar.py                                   # umbrales del ADR 0010 §6
```

`comprobar.py` solo usa la biblioteca estándar y el CI lo pasa sobre los resultados versionados (job `vision-service`). Nunca se escribe un resultado a mano: si un umbral no se cumple, se mejora el código o se deja el resultado real.

| Carpeta | Qué mide | Dataset |
|---|---|---|
| `pose/` | tramos, tasa de determinados y rechazos | [DATASET.md](pose/DATASET.md) |
| `suplementos/` | emparejador y OCR + veredicto | [DATASET.md](suplementos/DATASET.md) |
| `limitaciones/` | banderas y transcripción del LLM | [DATASET.md](limitaciones/DATASET.md) |
| `generador/` | rutinas del solver en 30 configuraciones y sustituciones del filtro (la ejecuta el CI del backend) | [DATASET.md](generador/DATASET.md) |

Todo es sintético o redactado: **no demuestra la precisión con personas ni con envases reales** (ADR 0010 §6, columna «real»).
