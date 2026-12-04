"""Banderas rojas de texto libre por reglas, sin LLM (ADR 0010 §4). Corren sobre el texto original, antes del LLM.

Conservadoras: ante la duda, saltan. La negación solo vale si va justo antes, separada como mucho por unas pocas
palabras de relleno («no tengo dolor en el pecho»), y no cuenta si es una duda («no sé si es dolor en el pecho»).
"""

import json
import re
from dataclasses import dataclass
from functools import cache
from pathlib import Path

from forja_vision.core.config import DIR_DATOS
from forja_vision.ocr.normalizador import normalizar
from forja_vision.schemas.contratos import Bandera

_SEPARADORES_DE_CLAUSULA = re.compile(r"[.;:!?¿¡,\n()]|\bpero\b|\baunque\b|\bsalvo\b", re.IGNORECASE)
ORDEN_NIVEL = {"urgencias_hoy": 0, "profesional_en_dias": 1}


@dataclass(frozen=True)
class Regla:
    codigo: str
    nivel: str
    motivo: str
    grupos: tuple[tuple[tuple[str, ...], ...], ...]
    excluye_si: tuple[str, ...]
    juntos: tuple[tuple[tuple[str, ...], ...], ...] = ()
    """Otra vía: grupos que tienen que aparecer en la misma cláusula o en dos seguidas («duele, aunque esté quieto»)."""


@dataclass(frozen=True)
class Reglas:
    version: str
    reglas: tuple[Regla, ...]
    negaciones: frozenset[str]
    relleno: frozenset[str]
    maximo_relleno: int
    dudas: tuple[tuple[str, ...], ...]


def _grupos(datos: list[list[str]]) -> tuple[tuple[tuple[str, ...], ...], ...]:
    return tuple(tuple(tuple(normalizar(p).split()) for p in g) for g in datos)


def cargar(ruta: Path = DIR_DATOS / "banderas.json") -> Reglas:
    datos = json.loads(ruta.read_text(encoding="utf-8"))
    negacion = datos["negacion"]
    return Reglas(
        version=datos["version"],
        reglas=tuple(
            Regla(
                codigo=r["codigo"],
                nivel=r["nivel"],
                motivo=r["motivo"],
                grupos=_grupos(r["grupos"]),
                juntos=_grupos(r.get("juntos", [])),
                excluye_si=tuple(r.get("excluye_si", [])),
            )
            for r in datos["reglas"]
        ),
        negaciones=frozenset(negacion["palabras"]),
        relleno=frozenset(negacion["relleno"]),
        maximo_relleno=int(negacion["maximo_relleno"]),
        dudas=tuple(tuple(normalizar(d).split()) for d in negacion["dudas"]),
    )


@cache
def reglas_por_defecto() -> Reglas:
    return cargar()


def clausulas(texto: str) -> list[list[str]]:
    return [t for t in (normalizar(c).split() for c in _SEPARADORES_DE_CLAUSULA.split(texto)) if t]


def _contiene(tokens: list[str], frase: tuple[str, ...], desde: int = 0) -> int:
    """Posición de la primera aparición de la frase desde `desde`, o -1."""
    n = len(frase)
    for i in range(desde, len(tokens) - n + 1):
        if tuple(tokens[i : i + n]) == frase:
            return i
    return -1


def _negada(tokens: list[str], posicion: int, reglas: Reglas) -> bool:
    if any(_contiene(tokens[:posicion], d) >= 0 for d in reglas.dudas):
        return False
    for rellenos, token in enumerate(reversed(tokens[:posicion])):
        if token in reglas.negaciones:
            return True
        if token not in reglas.relleno or rellenos >= reglas.maximo_relleno:
            return False
    return False


def _aparece_sin_negar(trozos: list[list[str]], frase: tuple[str, ...], reglas: Reglas) -> bool:
    for tokens in trozos:
        posicion = _contiene(tokens, frase)
        while posicion >= 0:
            if not _negada(tokens, posicion, reglas):
                return True
            posicion = _contiene(tokens, frase, posicion + 1)
    return False


def _cumple(trozos: list[list[str]], grupos: tuple[tuple[tuple[str, ...], ...], ...], reglas: Reglas) -> bool:
    return all(any(_aparece_sin_negar(trozos, f, reglas) for f in grupo) for grupo in grupos)


def evaluar(texto: str, reglas: Reglas | None = None) -> list[Bandera]:
    """Banderas del texto, primero las de urgencias. Cada grupo de una regla tiene que aparecer sin negar."""
    reglas = reglas or reglas_por_defecto()
    trozos = clausulas(texto)
    activas: dict[str, Regla] = {}
    for regla in reglas.reglas:
        if _cumple(trozos, regla.grupos, reglas) or (
            regla.juntos and any(_cumple(trozos[i : i + 2], regla.juntos, reglas) for i in range(len(trozos)))
        ):
            activas[regla.codigo] = regla
    banderas = [
        Bandera(codigo=r.codigo, nivel=r.nivel, motivo=r.motivo)
        for r in activas.values()
        if not any(e in activas for e in r.excluye_si)
    ]
    return sorted(banderas, key=lambda b: ORDEN_NIVEL[b.nivel])
