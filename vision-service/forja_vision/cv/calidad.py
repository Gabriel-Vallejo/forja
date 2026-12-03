"""Rechazos previos por calidad de imagen (ADR 0010 §4.3). Funciones puras; los valores son iniciales, a calibrar.

La iluminación y el contraste van antes que el desenfoque: una foto oscura también tiene poca varianza del
Laplaciano, y el mensaje útil es «más luz», no «limpia la lente».
"""

from dataclasses import dataclass

import cv2
import numpy as np

from forja_vision.core.imagen import Imagen

LADO_NITIDEZ = 512
NITIDEZ_MINIMA = 100.0
LUZ_MINIMA = 60.0
LUZ_MAXIMA = 210.0
CONTRASTE_MINIMO = 25.0


@dataclass(frozen=True)
class MedidasCalidad:
    nitidez: float
    luminancia: float
    contraste: float


def medir(imagen: Imagen) -> MedidasCalidad:
    gris = cv2.cvtColor(imagen, cv2.COLOR_BGR2GRAY)
    escala = LADO_NITIDEZ / max(gris.shape)
    reducida = cv2.resize(gris, None, fx=escala, fy=escala, interpolation=cv2.INTER_AREA)
    nitidez = float(cv2.Laplacian(reducida, cv2.CV_64F).var())
    return MedidasCalidad(nitidez=nitidez, luminancia=float(np.mean(gris)), contraste=float(np.std(gris)))


def rechazo_calidad(imagen: Imagen) -> str | None:
    """Código del primer rechazo de calidad, o None si la foto pasa."""
    m = medir(imagen)
    if m.luminancia < LUZ_MINIMA:
        return "iluminacion_baja"
    if m.luminancia > LUZ_MAXIMA:
        return "iluminacion_alta"
    if m.contraste < CONTRASTE_MINIMO:
        return "contraste_bajo"
    if m.nitidez < NITIDEZ_MINIMA:
        return "imagen_borrosa"
    return None
