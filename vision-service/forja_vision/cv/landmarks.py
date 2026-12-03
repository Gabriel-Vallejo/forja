"""Puntos de MediaPipe Pose y comprobaciones previas sobre ellos (ADR 0010 §4.3). Funciones puras."""

import math
from dataclasses import dataclass

import numpy as np
from numpy.typing import NDArray

NARIZ = 0
HOMBRO_I, HOMBRO_D = 11, 12
CODO_I, CODO_D = 13, 14
MUNECA_I, MUNECA_D = 15, 16
CADERA_I, CADERA_D = 23, 24
RODILLA_I, RODILLA_D = 25, 26
TOBILLO_I, TOBILLO_D = 27, 28
NUM_PUNTOS = 33

OBLIGATORIOS = (
    NARIZ, HOMBRO_I, HOMBRO_D, CODO_I, CODO_D, MUNECA_I, MUNECA_D,
    CADERA_I, CADERA_D, RODILLA_I, RODILLA_D, TOBILLO_I, TOBILLO_D,
)  # fmt: skip
VISIBILIDAD_MINIMA = 0.8
MARGEN_BORDE = 0.02
INCLINACION_MAXIMA_GRADOS = 5.0
FLEXION_RODILLA_MAXIMA_GRADOS = 15.0
ASIMETRIA_MAXIMA = 0.10
SEGMENTOS_PARES = (
    ((CADERA_I, RODILLA_I), (CADERA_D, RODILLA_D)),
    ((RODILLA_I, TOBILLO_I), (RODILLA_D, TOBILLO_D)),
    ((HOMBRO_I, CODO_I), (HOMBRO_D, CODO_D)),
    ((CODO_I, MUNECA_I), (CODO_D, MUNECA_D)),
)


@dataclass(frozen=True)
class Punto:
    """Coordenadas normalizadas (0..1) como las da MediaPipe, y su visibilidad."""

    x: float
    y: float
    visibilidad: float


Pose = list[Punto]


def a_pixeles(pose: Pose, ancho: int, alto: int) -> NDArray[np.float64]:
    """Matriz (33, 2) en píxeles: así los ángulos y las longitudes no dependen del encuadre."""
    return np.array([[p.x * ancho, p.y * alto] for p in pose], dtype=np.float64)


def _inclinacion(a: NDArray[np.float64], b: NDArray[np.float64]) -> float:
    dx, dy = abs(b[0] - a[0]), abs(b[1] - a[1])
    return math.degrees(math.atan2(dy, dx)) if dx or dy else 0.0


def _flexion(cadera: NDArray[np.float64], rodilla: NDArray[np.float64], tobillo: NDArray[np.float64]) -> float:
    u, v = cadera - rodilla, tobillo - rodilla
    normas = float(np.linalg.norm(u) * np.linalg.norm(v))
    if normas == 0:
        return 180.0
    coseno = max(-1.0, min(1.0, float(np.dot(u, v)) / normas))
    return 180.0 - math.degrees(math.acos(coseno))


def _cuerpo_incompleto(pose: Pose) -> bool:
    for i in OBLIGATORIOS:
        p = pose[i]
        if p.visibilidad < VISIBILIDAD_MINIMA:
            return True
        if not (MARGEN_BORDE <= p.x <= 1 - MARGEN_BORDE and MARGEN_BORDE <= p.y <= 1 - MARGEN_BORDE):
            return True
    return False


def _postura_no_neutra(px: NDArray[np.float64]) -> bool:
    if _inclinacion(px[HOMBRO_I], px[HOMBRO_D]) > INCLINACION_MAXIMA_GRADOS:
        return True
    if _inclinacion(px[CADERA_I], px[CADERA_D]) > INCLINACION_MAXIMA_GRADOS:
        return True
    rodillas = ((CADERA_I, RODILLA_I, TOBILLO_I), (CADERA_D, RODILLA_D, TOBILLO_D))
    return any(_flexion(px[c], px[r], px[t]) > FLEXION_RODILLA_MAXIMA_GRADOS for c, r, t in rodillas)


def _perspectiva_alta(px: NDArray[np.float64]) -> bool:
    for (a1, b1), (a2, b2) in SEGMENTOS_PARES:
        izquierdo = float(np.linalg.norm(px[a1] - px[b1]))
        derecho = float(np.linalg.norm(px[a2] - px[b2]))
        mayor = max(izquierdo, derecho)
        if mayor == 0 or abs(izquierdo - derecho) / mayor > ASIMETRIA_MAXIMA:
            return True
    return False


def rechazo_pose(poses: list[Pose], ancho: int, alto: int) -> str | None:
    """Código del primer rechazo sobre los puntos detectados, o None si se puede medir."""
    if not poses:
        return "pose_no_detectada"
    if len(poses) > 1:
        return "persona_multiple"
    pose = poses[0]
    if len(pose) != NUM_PUNTOS:
        return "pose_no_detectada"
    if _cuerpo_incompleto(pose):
        return "cuerpo_incompleto"
    px = a_pixeles(pose, ancho, alto)
    if _postura_no_neutra(px):
        return "postura_no_neutra"
    if _perspectiva_alta(px):
        return "perspectiva_alta"
    return None
