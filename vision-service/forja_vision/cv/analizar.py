"""Orquesta el análisis de pose: calidad → detección → comprobaciones → tramos."""

from typing import Protocol

from forja_vision.core.errores import ErrorServicio
from forja_vision.core.imagen import Imagen
from forja_vision.cv import calidad, landmarks, proporciones
from forja_vision.schemas.contratos import Proporcion, RespuestaPose

MENSAJES_RECHAZO = {
    "imagen_borrosa": "La foto está borrosa: limpia la lente y repite sin mover la cámara.",
    "iluminacion_baja": "Hay poca luz: ponte frente a una luz uniforme.",
    "iluminacion_alta": "Hay demasiada luz: evita el contraluz y el flash directo.",
    "contraste_bajo": "Falta contraste: usa una pared y ropa que contrasten.",
    "pose_no_detectada": "No se te ve: colócate de frente y entero en la foto.",
    "persona_multiple": "Sale más de una persona: que solo aparezcas tú.",
    "cuerpo_incompleto": "No sales entero: aléjate hasta que se vean la cabeza y los dos pies.",
    "postura_no_neutra": "Ponte recto: mira al frente, relaja los brazos y estira las rodillas.",
    "perspectiva_alta": "La cámara está torcida: céntrala a la altura del ombligo y no te gires.",
}


class DetectorPose(Protocol):
    """Interfaz inyectable: los tests usan un doble; producción, MediaPipe."""

    version: str

    def detectar(self, imagen_bgr: Imagen) -> list[landmarks.Pose]: ...


def rechazar(codigo: str) -> ErrorServicio:
    return ErrorServicio(422, codigo, MENSAJES_RECHAZO[codigo])


def analizar(imagen: Imagen, detector: DetectorPose, sigma: float) -> RespuestaPose:
    codigo = calidad.rechazo_calidad(imagen)
    if codigo:
        raise rechazar(codigo)
    alto, ancho = imagen.shape[:2]
    poses = detector.detectar(imagen)
    codigo = landmarks.rechazo_pose(poses, ancho, alto)
    if codigo:
        raise rechazar(codigo)
    medidas = proporciones.medir(landmarks.a_pixeles(poses[0], ancho, alto), sigma)
    return RespuestaPose(
        version_modelo=detector.version,
        proporciones=[Proporcion(nombre=m.nombre, tramo=m.tramo, confianza=m.confianza) for m in medidas],
    )
