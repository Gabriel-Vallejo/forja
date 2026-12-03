"""Léxicos de región, patrón y profesional (datos/lexicos.json) y búsqueda de citas literales."""

import json
import re
from dataclasses import dataclass
from functools import cache
from pathlib import Path

from forja_vision.core.config import DIR_DATOS
from forja_vision.ocr.normalizador import contiene_frase, normalizar

_PALABRA = re.compile(r"\w+", re.UNICODE)


@dataclass(frozen=True)
class Lexicos:
    regiones: dict[str, tuple[str, ...]]
    patrones: dict[str, tuple[str, ...]]
    profesional: tuple[str, ...]


def cargar(ruta: Path = DIR_DATOS / "lexicos.json") -> Lexicos:
    datos = json.loads(ruta.read_text(encoding="utf-8"))

    def normalizar_mapa(mapa: dict[str, list[str]]) -> dict[str, tuple[str, ...]]:
        return {k: tuple(normalizar(t) for t in v) for k, v in mapa.items()}

    return Lexicos(
        regiones=normalizar_mapa(datos["regiones"]),
        patrones=normalizar_mapa(datos["patrones"]),
        profesional=tuple(normalizar(t) for t in datos["profesional"]),
    )


@cache
def lexicos_por_defecto() -> Lexicos:
    return cargar()


def apoya(cita: str, terminos: tuple[str, ...]) -> bool:
    normalizada = normalizar(cita)
    return any(contiene_frase(normalizada, t) for t in terminos)


def cita_literal(cita: str, texto: str) -> str | None:
    """El trozo exacto del texto original que corresponde a la cita (comparando sin tildes, mayúsculas,
    puntuación ni espacios repetidos), o None si la cita no está en el texto."""
    objetivo = normalizar(cita).split()
    if not objetivo:
        return None
    piezas: list[tuple[str, int, int]] = []
    for m in _PALABRA.finditer(texto):
        for parte in normalizar(m.group()).split():
            piezas.append((parte, m.start(), m.end()))
    n = len(objetivo)
    for i in range(len(piezas) - n + 1):
        if [p[0] for p in piezas[i : i + n]] == objetivo:
            return texto[piezas[i][1] : piezas[i + n - 1][2]]
    return None
