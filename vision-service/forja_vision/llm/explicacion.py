"""Explicación de por qué el solver eligió un ejercicio (ADR 0010 §5.2). Solo hechos de la traza: nada del usuario.

Se rechaza (`explicacion_rechazada`) si cita un id no dado, si una referencia trae un DOI fuera de la lista blanca, si
el texto tiene una cifra que no estaba en `ejercicio`, en `hechos` ni en las citas dadas, un DOI o una URL, o un
término prohibido. Con el rechazo, la app enseña los motivos deterministas del solver. Los ids que el modelo cuela en el
texto («(r1)») se quitan: la app ya enseña las fuentes aparte.
"""

import json
import re
from typing import Any

from pydantic import ValidationError

from forja_vision.core.errores import ErrorTrabajo
from forja_vision.llm.ollama import ClienteOllama
from forja_vision.llm.referencias import lista_blanca
from forja_vision.ocr.normalizador import normalizar
from forja_vision.schemas.trabajos import MAX_EXPLICACION, CargaExplicacion, ResultadoExplicacion

_CIFRA = re.compile(r"\d+(?:[.,]\d+)?")
_ID = r"r\d{1,2}\b"
_IDS_ENTRE_SIGNOS = re.compile(rf"\s*[(\[](?:referencias?:?\s*)?{_ID}(?:\s*(?:,|y)\s*{_ID})*[)\]]", re.IGNORECASE)
_ID_SUELTO = re.compile(rf"\b{_ID}")
_DOI_O_URL = re.compile(r"10\.\d{4,9}/|https?://|www\.|\bdoi\b", re.IGNORECASE)
PALABRAS_PROHIBIDAS = frozenset({"cura", "curan", "curar", "trata", "tratan", "tratar", "tratamiento"})
# Al menos lo mismo que rechaza ValidadorResultados en el backend.
RAICES_PROHIBIDAS = (
    "rehabilit",
    "alivi",
    "corrig",
    "correg",
    "correccion",
    "curar",
    "previen",
    "preven",
    "diagnostic",
    "detect",
)
_FRASES_PROHIBIDAS = re.compile(r"\bseguro para (tu|tus)\b|\blibre de dopaje\b|\bevit\w*\s+(la\s+|las\s+)?lesion")

SISTEMA = """Redactas en español, de tú y en 2-4 frases, por qué se ha elegido un ejercicio en una rutina de
gimnasio. Usa solo los hechos que se te dan: no añadas cifras, porcentajes, estudios, enlaces, DOI ni conceptos que no
estén en ellos (como periodización). Puedes apoyarte en las referencias dadas citando su id en "referencias", nunca en
el texto. No hables de salud, lesiones, curar, tratar ni prevenir: es
una app de fitness. Devuelve solo el JSON pedido."""


def esquema_llm(ids: list[str]) -> dict[str, Any]:
    return {
        "type": "object",
        "additionalProperties": False,
        "required": ["texto", "referencias"],
        "properties": {
            "texto": {"type": "string", "maxLength": MAX_EXPLICACION},
            # Un enum vacío no es JSON Schema válido: sin referencias dadas, la lista solo puede ir vacía
            "referencias": {
                "type": "array",
                "items": {"type": "string", **({"enum": ids} if ids else {})},
                "maxItems": len(ids),
            },
        },
    }


def mensaje_usuario(carga: CargaExplicacion) -> str:
    datos = {
        "ejercicio": carga.ejercicio,
        "hechos": carga.hechos,
        "referencias": [{"id": r.id, "cita": r.cita} for r in carga.referencias],
    }
    return json.dumps(datos, ensure_ascii=False)


def termino_prohibido(texto: str) -> bool:
    normalizado = normalizar(texto)
    tokens = normalizado.split()
    if any(t in PALABRAS_PROHIBIDAS or t.startswith(RAICES_PROHIBIDAS) for t in tokens):
        return True
    return bool(_FRASES_PROHIBIDAS.search(normalizado))


def _cifras(texto: str) -> set[str]:
    return {c.replace(",", ".") for c in _CIFRA.findall(texto)}


def validar(crudo: Any, carga: CargaExplicacion) -> ResultadoExplicacion:
    """Lanza ErrorTrabajo si alguna barrera salta; ValueError si el JSON no tiene la forma (para el reintento)."""
    try:
        resultado = ResultadoExplicacion.model_validate(crudo)
    except ValidationError as error:
        raise ValueError("forma no válida") from error
    texto = _IDS_ENTRE_SIGNOS.sub("", resultado.texto).strip()
    ids = {r.id for r in carga.referencias}
    dados = [carga.ejercicio, *carga.hechos, *(r.cita for r in carga.referencias)]
    permitidas = {c for t in dados for c in _cifras(t)}
    rechazos = (
        not texto,
        not set(resultado.referencias) <= ids,
        any(r.doi is not None and r.doi.lower() not in lista_blanca() for r in carga.referencias),
        not _cifras(_ID_SUELTO.sub("", texto)) <= permitidas,
        bool(_DOI_O_URL.search(texto)),
        termino_prohibido(texto),
    )
    if any(rechazos):
        raise ErrorTrabajo("explicacion_rechazada")
    return resultado.model_copy(update={"texto": texto})


def explicar(carga: CargaExplicacion, cliente: ClienteOllama) -> ResultadoExplicacion:
    ids = [r.id for r in carga.referencias]
    return cliente.pedir(SISTEMA, mensaje_usuario(carga), esquema_llm(ids), lambda crudo: validar(crudo, carga))
