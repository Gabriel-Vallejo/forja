"""Carga de datos/sustancias.json y datos/alertas.json, ya normalizados para el emparejador."""

import json
from dataclasses import dataclass
from datetime import date
from functools import cache
from pathlib import Path

from forja_vision.core.config import DIR_DATOS
from forja_vision.ocr.normalizador import normalizar


@dataclass(frozen=True)
class Variante:
    """Un nombre o sinónimo de una sustancia, normalizado."""

    sustancia: str
    categoria: str
    ambito: str
    texto: str
    compacto: str
    palabras: int
    origen: str


@dataclass(frozen=True)
class Alerta:
    referencia: str
    producto: str
    producto_normalizado: str
    url: str


@dataclass(frozen=True)
class Lista:
    version: str
    variantes: tuple[Variante, ...]
    inocuas: frozenset[str]
    alertas: tuple[Alerta, ...]
    fuentes_alertas: tuple[str, ...]
    fecha_corte: str
    alertas_completas: bool
    vigente_hasta: date


def _variantes(categoria: dict[str, object], entrada: dict[str, object]) -> list[Variante]:
    nombre = str(entrada["nombre"])
    origen_nombre = str(entrada.get("origen", "boe"))
    pares = [(nombre, origen_nombre)]
    pares += [(str(s), "boe") for s in entrada.get("boe", [])]  # type: ignore[attr-defined]
    pares += [(str(s), "propio") for s in entrada.get("propio", [])]  # type: ignore[attr-defined]
    resultado = []
    for texto, origen in pares:
        normalizado = normalizar(texto)
        resultado.append(
            Variante(
                sustancia=nombre,
                categoria=str(categoria["nombre"]),
                ambito=str(categoria["ambito"]),
                texto=normalizado,
                compacto=normalizado.replace(" ", ""),
                palabras=len(normalizado.split(" ")),
                origen=origen,
            )
        )
    return resultado


def cargar(directorio: Path = DIR_DATOS) -> Lista:
    datos = json.loads((directorio / "sustancias.json").read_text(encoding="utf-8"))
    alertas = json.loads((directorio / "alertas.json").read_text(encoding="utf-8"))
    variantes = [v for c in datos["categorias"] for e in c["sustancias"] for v in _variantes(c, e)]
    return Lista(
        version=datos["version"],
        vigente_hasta=date.fromisoformat(datos["vigenteHasta"]),
        variantes=tuple(variantes),
        inocuas=frozenset(normalizar(i) for i in datos["inocuas"]),
        alertas=tuple(
            Alerta(a["referencia"], a["producto"], normalizar(a["producto"]), a["url"]) for a in alertas["alertas"]
        ),
        fuentes_alertas=tuple(alertas["fuentes"]),
        fecha_corte=alertas["fechaCorte"],
        alertas_completas=bool(alertas["completa"]),
    )


@cache
def lista_por_defecto() -> Lista:
    return cargar()
