"""En sentadillas, prensa, zancadas y hip thrust los isquios apenas trabajan (INV-09)."""

from pathlib import Path
from typing import Any

import yaml

CURADO = yaml.safe_load((Path(__file__).parents[1] / "curado.yaml").read_text(encoding="utf-8"))


def _ejercicios(nodo: object) -> list[dict[str, Any]]:
    if isinstance(nodo, dict):
        if "musculos_primarios" in nodo:
            return [nodo]
        return [e for v in nodo.values() for e in _ejercicios(v)]
    return [e for v in nodo for e in _ejercicios(v)] if isinstance(nodo, list) else []


def test_los_patrones_de_rodilla_no_cuentan_series_de_isquios() -> None:
    rodilla = [e for e in _ejercicios(CURADO) if e.get("patron") in ("sentadilla", "zancada")]

    assert rodilla
    con_isquios = [
        e["id"]
        for e in rodilla
        if "isquiotibiales" in [*e["musculos_primarios"], *e.get("musculos_secundarios", [])]
    ]
    assert con_isquios == []
