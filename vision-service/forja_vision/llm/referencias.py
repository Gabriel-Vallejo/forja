"""Lista blanca de DOIs, generada desde docs/referencias.md:

uv run python -m forja_vision.llm.referencias        # reescribe datos/referencias.json
"""

import json
import re
from functools import cache
from pathlib import Path

from forja_vision.core.config import DIR_DATOS, RAIZ_SERVICIO

REFERENCIAS_MD = RAIZ_SERVICIO.parent / "docs" / "referencias.md"
REFERENCIAS_JSON = DIR_DATOS / "referencias.json"
_DOI = re.compile(r"https://doi\.org/(10\.\d{4,9}/[^\s)\]]+)")


def extraer_dois(markdown: str) -> list[str]:
    return sorted({d.lower() for d in _DOI.findall(markdown)})


def generar(origen: Path = REFERENCIAS_MD, destino: Path = REFERENCIAS_JSON) -> list[str]:
    dois = extraer_dois(origen.read_text(encoding="utf-8"))
    contenido = {"origen": "docs/referencias.md", "dois": dois}
    destino.write_text(json.dumps(contenido, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    return dois


@cache
def lista_blanca() -> frozenset[str]:
    return frozenset(json.loads(REFERENCIAS_JSON.read_text(encoding="utf-8"))["dois"])


if __name__ == "__main__":
    print(f"{len(generar())} DOIs en {REFERENCIAS_JSON}")
