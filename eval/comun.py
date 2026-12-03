"""Utilidades comunes de eval/: escribir resultados agregados con versión, fecha y modelo."""

import datetime as dt
import json
from pathlib import Path
from typing import Any

from forja_vision.core.config import VERSION

RESULTADOS = Path(__file__).resolve().parent / "resultados"


def guardar(nombre: str, modelo: str, metricas: dict[str, Any], detalle: dict[str, Any] | None = None) -> Path:
    """Solo agregados: nunca imágenes, textos de usuario ni salidas por caso con datos de salud."""
    RESULTADOS.mkdir(exist_ok=True)
    contenido = {
        "evaluacion": nombre,
        "version": VERSION,
        "fecha": dt.date.today().isoformat(),
        "modelo": modelo,
        "metricas": metricas,
        "detalle": detalle or {},
    }
    ruta = RESULTADOS / f"{nombre}.json"
    ruta.write_text(json.dumps(contenido, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(json.dumps(contenido["metricas"], ensure_ascii=False, indent=2))
    return ruta


def proporcion(aciertos: int, total: int) -> float:
    return round(aciertos / total, 4) if total else 0.0
