"""El único normalizador de texto del servicio (ADR 0010 §4.2).

NFKD sin diacríticos, minúsculas, letras griegas transliteradas, puntuación y guiones a espacio. Lo usan el
emparejador de suplementos, las banderas rojas y las barreras del LLM, para que no haya dos criterios.
"""

import re
import unicodedata

GRIEGAS = {
    "α": "alfa",
    "β": "beta",
    "γ": "gamma",
    "δ": "delta",
    "ε": "epsilon",
    "κ": "kappa",
    "μ": "mu",
    "µ": "mu",
    "ω": "omega",
    "ß": "beta",  # el BOE escribe «ß-metilfeniletil-amina» con la eszett en lugar de la beta
}
_NO_ALFANUMERICO = re.compile(r"[^a-z0-9]+")


def normalizar(texto: str) -> str:
    """Devuelve el texto en minúsculas ASCII, con palabras separadas por un solo espacio."""
    minusculas = texto.lower()
    transliterado = "".join(f" {GRIEGAS[c]} " if c in GRIEGAS else c for c in minusculas)
    descompuesto = unicodedata.normalize("NFKD", transliterado)
    sin_diacriticos = "".join(c for c in descompuesto if not unicodedata.combining(c))
    return _NO_ALFANUMERICO.sub(" ", sin_diacriticos).strip()


def palabras(texto: str) -> list[str]:
    """Las palabras del texto ya normalizado."""
    normalizado = normalizar(texto)
    return normalizado.split(" ") if normalizado else []


def sin_espacios(texto: str) -> str:
    """Variante para comparar códigos y nombres partidos («LGD 4033» = «LGD-4033» = «lgd4033»)."""
    return normalizar(texto).replace(" ", "")


def contiene_frase(texto_normalizado: str, frase_normalizada: str) -> bool:
    """¿Aparece la frase como palabras completas dentro del texto? Ambos ya normalizados."""
    if not frase_normalizada:
        return False
    return f" {frase_normalizada} " in f" {texto_normalizado} "


def distancia_edicion(a: str, b: str, maximo: int) -> int:
    """Levenshtein con corte: devuelve `maximo + 1` en cuanto se sabe que lo supera."""
    if abs(len(a) - len(b)) > maximo:
        return maximo + 1
    anterior = list(range(len(b) + 1))
    for i, ca in enumerate(a, start=1):
        actual = [i]
        for j, cb in enumerate(b, start=1):
            actual.append(min(anterior[j] + 1, actual[j - 1] + 1, anterior[j - 1] + (ca != cb)))
        if min(actual) > maximo:
            return maximo + 1
        anterior = actual
    return min(anterior[-1], maximo + 1)
