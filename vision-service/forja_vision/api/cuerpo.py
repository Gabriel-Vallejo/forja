"""Lectura del cuerpo en streaming con tope: nunca multipart ni UploadFile, que vuelcan a disco (ADR 0010 §4.4)."""

from fastapi import Request

from forja_vision.core.errores import ErrorServicio
from forja_vision.core.imagen import MAX_BYTES, demasiado_grande

TIPO_IMAGEN = "application/octet-stream"
# El JSON más largo del contrato (2000 caracteres escapados) no llega a 32 KiB.
MAX_BYTES_JSON = 64 * 1024
# Estas leen su cuerpo con `leer_imagen`, que ya tiene tope. Cualquier otra ruta de `/v1` va con el de JSON.
RUTAS_DE_IMAGEN = frozenset({"/v1/pose/analizar", "/v1/suplementos/escanear"})


async def leer_imagen(request: Request) -> bytes:
    tipo = request.headers.get("content-type", "").split(";")[0].strip().lower()
    if tipo != TIPO_IMAGEN:
        raise ErrorServicio(415, "tipo_no_soportado", "El cuerpo tiene que ser application/octet-stream")
    declarado = request.headers.get("content-length")
    if declarado is not None and declarado.isdigit() and int(declarado) > MAX_BYTES:
        raise demasiado_grande()
    trozos = bytearray()
    async for trozo in request.stream():
        trozos.extend(trozo)
        if len(trozos) > MAX_BYTES:  # la cabecera puede faltar o mentir
            raise demasiado_grande()
    if not trozos:
        raise ErrorServicio(400, "imagen_no_valida", "El cuerpo está vacío")
    return bytes(trozos)


async def acotar_json(request: Request) -> None:
    """Lee el cuerpo con tope antes que FastAPI, que lo leería entero, y se lo deja ya leído."""

    def grande() -> ErrorServicio:
        return ErrorServicio(413, "peticion_demasiado_grande", "La petición supera 64 KiB")

    declarado = request.headers.get("content-length")
    if declarado is not None and declarado.isdigit() and int(declarado) > MAX_BYTES_JSON:
        raise grande()
    trozos = bytearray()
    async for trozo in request.stream():
        trozos.extend(trozo)
        if len(trozos) > MAX_BYTES_JSON:  # la cabecera puede faltar o mentir
            raise grande()
    request._body = bytes(trozos)  # Starlette reenvía este cuerpo a la ruta
