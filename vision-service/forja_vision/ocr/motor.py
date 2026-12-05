"""Motor de OCR detrás de una interfaz: RapidOCR 3.10.0 en producción (modelos PP-OCR en ONNX dentro del paquete)."""

from dataclasses import dataclass
from typing import Any, Protocol

from forja_vision.core.imagen import Imagen

VERSION_RAPIDOCR = "rapidocr-3.10.0-ppocrv6-small"
HILOS_ONNX = 1


@dataclass(frozen=True)
class Linea:
    texto: str
    confianza: float


class MotorOcr(Protocol):
    version: str

    def leer(self, imagen_bgr: Imagen) -> list[Linea]: ...


class MotorRapidOcr:
    """No descarga nada: usa los modelos que trae el paquete (se comprueba en eval con la red cortada)."""

    version = VERSION_RAPIDOCR

    def __init__(self) -> None:
        from rapidocr import RapidOCR

        # Un hilo: onnxruntime abre uno por núcleo del nodo, no del límite del contenedor, y con 1 vCPU se pisan
        # (42-46 s por lectura frente a ~6 s). La concurrencia la dan las peticiones.
        self._motor: Any = RapidOCR(
            params={
                "Global.log_level": "error",
                "EngineConfig.onnxruntime.intra_op_num_threads": HILOS_ONNX,
                "EngineConfig.onnxruntime.inter_op_num_threads": HILOS_ONNX,
            }
        )

    def leer(self, imagen_bgr: Imagen) -> list[Linea]:
        resultado = self._motor(imagen_bgr)
        textos = resultado.txts or ()
        confianzas = resultado.scores or ()
        return [Linea(str(t), float(c)) for t, c in zip(textos, confianzas, strict=True)]
