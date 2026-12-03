"""Lectura del cuerpo en streaming con tope: nunca multipart ni UploadFile, que vuelcan a disco (ADR 0010 §4.4)."""

from fastapi import Request

from forja_vision.core.errores import ErrorServicio
from forja_vision.core.imagen import MAX_BYTES, demasiado_grande

TIPO_IMAGEN = "application/octet-stream"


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
