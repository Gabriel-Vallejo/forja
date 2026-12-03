"""Preprocesado de la etiqueta en OpenCV (ADR 0010 §4.1): ROI con perspectiva, CLAHE y enderezado.

La corrección cilíndrica no se implementa: una etiqueta curva que no se lee sale `NO_LEGIBLE`.
"""

import cv2
import numpy as np
from numpy.typing import NDArray

from forja_vision.core.imagen import Imagen

AREA_MINIMA_ROI = 0.15
AREA_MAXIMA_ROI = 0.95
ANGULO_MAXIMO = 15.0
CLAHE_CLIP = 2.0
CLAHE_TESELAS = (8, 8)


def _ordenar_esquinas(puntos: NDArray[np.float32]) -> NDArray[np.float32]:
    suma, resta = puntos.sum(axis=1), np.diff(puntos, axis=1).ravel()
    return np.array(
        [puntos[np.argmin(suma)], puntos[np.argmin(resta)], puntos[np.argmax(suma)], puntos[np.argmax(resta)]],
        dtype=np.float32,
    )


def recortar_etiqueta(gris: Imagen) -> Imagen:
    """Si hay un cuadrilátero que ocupa entre el 15 % y el 95 % de la foto, lo endereza en perspectiva."""
    bordes = cv2.Canny(cv2.GaussianBlur(gris, (5, 5), 0), 50, 150)
    contornos, _ = cv2.findContours(bordes, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    area_total = gris.shape[0] * gris.shape[1]
    for contorno in sorted(contornos, key=cv2.contourArea, reverse=True)[:5]:
        aproximado = cv2.approxPolyDP(contorno, 0.02 * cv2.arcLength(contorno, True), True)
        area = cv2.contourArea(aproximado)
        if len(aproximado) != 4 or not AREA_MINIMA_ROI <= area / area_total <= AREA_MAXIMA_ROI:
            continue
        esquinas = _ordenar_esquinas(aproximado.reshape(4, 2).astype(np.float32))
        ancho = int(max(np.linalg.norm(esquinas[0] - esquinas[1]), np.linalg.norm(esquinas[3] - esquinas[2])))
        alto = int(max(np.linalg.norm(esquinas[0] - esquinas[3]), np.linalg.norm(esquinas[1] - esquinas[2])))
        destino = np.array([[0, 0], [ancho - 1, 0], [ancho - 1, alto - 1], [0, alto - 1]], dtype=np.float32)
        matriz = cv2.getPerspectiveTransform(esquinas, destino)
        return np.asarray(cv2.warpPerspective(gris, matriz, (ancho, alto)), dtype=np.uint8)
    return gris


def angulo_texto(gris: Imagen) -> float:
    """Ángulo del texto por minAreaRect de los píxeles de tinta; 0 si supera ±15° (no se corrige)."""
    tinta = cv2.threshold(gris, 0, 255, cv2.THRESH_BINARY_INV | cv2.THRESH_OTSU)[1]
    coordenadas = np.column_stack(np.where(tinta > 0)).astype(np.float32)
    if len(coordenadas) < 50:
        return 0.0
    (_, _), (w, h), angulo = cv2.minAreaRect(coordenadas[:, ::-1])
    if w < h:
        angulo -= 90.0
    angulo = (angulo + 90.0) % 180.0 - 90.0
    return float(angulo) if abs(angulo) <= ANGULO_MAXIMO else 0.0


def enderezar(gris: Imagen) -> Imagen:
    angulo = angulo_texto(gris)
    if angulo == 0.0:
        return gris
    alto, ancho = gris.shape[:2]
    matriz = cv2.getRotationMatrix2D((ancho / 2, alto / 2), angulo, 1.0)
    return np.asarray(
        cv2.warpAffine(gris, matriz, (ancho, alto), flags=cv2.INTER_CUBIC, borderMode=cv2.BORDER_REPLICATE),
        dtype=np.uint8,
    )


def preprocesar(imagen: Imagen) -> Imagen:
    """Variante procesada en BGR para el motor: se lee junto a la original y se unen los hallazgos."""
    gris = cv2.cvtColor(imagen, cv2.COLOR_BGR2GRAY)
    recorte = recortar_etiqueta(np.asarray(gris, dtype=np.uint8))
    clahe = cv2.createCLAHE(clipLimit=CLAHE_CLIP, tileGridSize=CLAHE_TESELAS)
    contrastada = np.asarray(clahe.apply(recorte), dtype=np.uint8)
    return np.asarray(cv2.cvtColor(enderezar(contrastada), cv2.COLOR_GRAY2BGR), dtype=np.uint8)
