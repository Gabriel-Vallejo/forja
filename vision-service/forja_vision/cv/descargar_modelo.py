"""Descarga el modelo de pose con URL y SHA-256 fijados. Nunca se llama al arrancar el servicio.

uv run python -m forja_vision.cv.descargar_modelo [--destino modelos/pose_landmarker_full.task]
"""

import argparse
import hashlib
import sys
import urllib.request
from pathlib import Path

from forja_vision.core.config import MODELO_POSE_POR_DEFECTO

URL = (
    "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_full/float16/1/"
    "pose_landmarker_full.task"
)
SHA256 = "5134a3aad27a58b93da0088d431f366da362b44e3ccfbe3462b3827a839011b1"  # calculado el 2026-11-28


def descargar(destino: Path) -> None:
    if destino.exists() and hashlib.sha256(destino.read_bytes()).hexdigest() == SHA256:
        print(f"Ya está y el hash cuadra: {destino}")
        return
    with urllib.request.urlopen(URL, timeout=60) as respuesta:  # noqa: S310 (URL https fija)
        datos = respuesta.read()
    obtenido = hashlib.sha256(datos).hexdigest()
    if obtenido != SHA256:
        sys.exit(f"El SHA-256 no coincide: {obtenido}")
    destino.parent.mkdir(parents=True, exist_ok=True)
    destino.write_bytes(datos)
    print(f"Descargado y verificado: {destino}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--destino", type=Path, default=MODELO_POSE_POR_DEFECTO)
    descargar(parser.parse_args().destino)
