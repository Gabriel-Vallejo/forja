"""Imágenes en memoria: tipo por cabecera mágica y megapíxeles comprobados antes de decodificar (ADR 0010 §4.4)."""

import struct

import cv2
import numpy as np
from numpy.typing import NDArray

from forja_vision.core.errores import ErrorServicio

MAX_BYTES = 8 * 1024 * 1024
MAX_PIXELES = 16_000_000
_SOF = {0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF}

Imagen = NDArray[np.uint8]


def no_valida() -> ErrorServicio:
    return ErrorServicio(400, "imagen_no_valida", "La imagen no es un JPEG, PNG o WebP válido")


def demasiado_grande() -> ErrorServicio:
    return ErrorServicio(413, "imagen_demasiado_grande", "La imagen supera 8 MiB o 16 megapíxeles")


def _dimensiones_jpeg(datos: bytes) -> tuple[int, int]:
    i = 2
    while i + 9 < len(datos):
        if datos[i] != 0xFF:
            raise no_valida()
        marcador = datos[i + 1]
        if marcador == 0xFF:  # relleno entre marcadores
            i += 1
            continue
        if marcador in (0xD8, 0x01) or 0xD0 <= marcador <= 0xD7:
            i += 2
            continue
        (longitud,) = struct.unpack(">H", datos[i + 2 : i + 4])
        if marcador in _SOF:
            alto, ancho = struct.unpack(">HH", datos[i + 5 : i + 9])
            return ancho, alto
        i += 2 + longitud
    raise no_valida()


def _dimensiones_webp(datos: bytes) -> tuple[int, int]:
    trozo = datos[12:16]
    if trozo == b"VP8X" and len(datos) >= 30:
        ancho = int.from_bytes(datos[24:27], "little") + 1
        alto = int.from_bytes(datos[27:30], "little") + 1
        return ancho, alto
    if trozo == b"VP8L" and len(datos) >= 25:
        bits = int.from_bytes(datos[21:25], "little")
        return (bits & 0x3FFF) + 1, ((bits >> 14) & 0x3FFF) + 1
    if trozo == b"VP8 " and len(datos) >= 30:
        ancho, alto = struct.unpack("<HH", datos[26:30])
        return ancho & 0x3FFF, alto & 0x3FFF
    raise no_valida()


def dimensiones(datos: bytes) -> tuple[int, int]:
    """Ancho y alto leídos de la cabecera, sin decodificar. Lanza 400 si el formato no se reconoce."""
    if datos.startswith(b"\x89PNG\r\n\x1a\n") and len(datos) >= 24:
        ancho, alto = struct.unpack(">II", datos[16:24])
        return ancho, alto
    if datos.startswith(b"\xff\xd8\xff"):
        return _dimensiones_jpeg(datos)
    if datos[:4] == b"RIFF" and datos[8:12] == b"WEBP":
        return _dimensiones_webp(datos)
    raise no_valida()


def decodificar(datos: bytes) -> Imagen:
    """Comprueba tamaño, cabecera y megapíxeles y solo entonces decodifica a BGR en memoria."""
    if len(datos) > MAX_BYTES:
        raise demasiado_grande()
    ancho, alto = dimensiones(datos)
    if ancho <= 0 or alto <= 0:
        raise no_valida()
    if ancho * alto > MAX_PIXELES:
        raise demasiado_grande()
    imagen = cv2.imdecode(np.frombuffer(datos, dtype=np.uint8), cv2.IMREAD_COLOR)
    # OpenCV aplica la orientación EXIF y puede girar 90°: se comparan los píxeles, no el ancho y el alto
    if imagen is None or imagen.shape[0] * imagen.shape[1] != ancho * alto:
        raise no_valida()
    return np.asarray(imagen, dtype=np.uint8)
