"""Esqueletos sintéticos deterministas para tests y para eval/pose. No representan a ninguna persona real.

Construye una pose frontal y neutra (33 puntos de MediaPipe) con los ratios pedidos; las variantes simulan los
defectos que el pre-flight tiene que rechazar.
"""

import math
from dataclasses import dataclass

import numpy as np

from forja_vision.cv import landmarks as lm
from forja_vision.cv.landmarks import Pose, Punto

TORSO_PX = 300.0
ANCHO_HOMBROS_PX = 240.0
ANCHO_CADERAS_PX = 160.0
TIBIA_SOBRE_FEMUR = 0.95
ABDUCCION_BRAZO_GRADOS = 8.0
ANCHO_IMAGEN = 1000
MARGEN_PIES_PX = 80.0


@dataclass(frozen=True)
class Esqueleto:
    pose: Pose
    ancho: int
    alto: int


def _puntos_base(femur_torso: float, humero_antebrazo: float, humero_px: float) -> dict[int, tuple[float, float]]:
    cx = ANCHO_IMAGEN / 2
    y_hombro = 320.0
    y_cadera = y_hombro + TORSO_PX
    femur = femur_torso * TORSO_PX
    antebrazo = humero_px / humero_antebrazo
    seno, coseno = math.sin(math.radians(ABDUCCION_BRAZO_GRADOS)), math.cos(math.radians(ABDUCCION_BRAZO_GRADOS))
    p: dict[int, tuple[float, float]] = {lm.NARIZ: (cx, y_hombro - 0.45 * TORSO_PX)}
    for signo, (h, c, m, ca, r, t) in (
        (-1, (lm.HOMBRO_D, lm.CODO_D, lm.MUNECA_D, lm.CADERA_D, lm.RODILLA_D, lm.TOBILLO_D)),
        (1, (lm.HOMBRO_I, lm.CODO_I, lm.MUNECA_I, lm.CADERA_I, lm.RODILLA_I, lm.TOBILLO_I)),
    ):
        hx = cx + signo * ANCHO_HOMBROS_PX / 2
        p[h] = (hx, y_hombro)
        p[c] = (hx + signo * humero_px * seno, y_hombro + humero_px * coseno)
        p[m] = (p[c][0] + signo * antebrazo * seno, p[c][1] + antebrazo * coseno)
        kx = cx + signo * ANCHO_CADERAS_PX / 2
        p[ca] = (kx, y_cadera)
        p[r] = (kx, y_cadera + femur)
        p[t] = (kx, y_cadera + femur * (1 + TIBIA_SOBRE_FEMUR))
    return p


def esqueleto(
    femur_torso: float,
    humero_antebrazo: float,
    ruido_relativo: float = 0.0,
    semilla: int = 0,
    visibilidad: float = 0.99,
) -> Esqueleto:
    """Pose con ruido gaussiano en cada coordenada (σ = ruido_relativo × altura nariz-tobillos)."""
    puntos = _puntos_base(femur_torso, humero_antebrazo, humero_px=0.6 * TORSO_PX)
    alto = int(max(y for _, y in puntos.values()) + MARGEN_PIES_PX)
    nariz = np.array(puntos[lm.NARIZ])
    tobillos = (np.array(puntos[lm.TOBILLO_I]) + np.array(puntos[lm.TOBILLO_D])) / 2
    sigma = ruido_relativo * float(np.linalg.norm(nariz - tobillos))
    generador = np.random.default_rng(semilla)
    pose = []
    for i in range(lm.NUM_PUNTOS):
        x, y = puntos.get(i, puntos[lm.NARIZ])  # los puntos que no se usan van a la nariz
        dx, dy = generador.normal(0.0, sigma, 2) if sigma else (0.0, 0.0)
        pose.append(Punto(x=(x + dx) / ANCHO_IMAGEN, y=(y + dy) / alto, visibilidad=visibilidad))
    return Esqueleto(pose=pose, ancho=ANCHO_IMAGEN, alto=alto)


def _mover(
    e: Esqueleto, indice: int, dx_px: float = 0.0, dy_px: float = 0.0, visibilidad: float | None = None
) -> Esqueleto:
    pose = list(e.pose)
    p = pose[indice]
    pose[indice] = Punto(
        x=p.x + dx_px / e.ancho,
        y=p.y + dy_px / e.alto,
        visibilidad=p.visibilidad if visibilidad is None else visibilidad,
    )
    return Esqueleto(pose=pose, ancho=e.ancho, alto=e.alto)


def con_defecto(e: Esqueleto, defecto: str, intensidad: float = 1.0) -> Esqueleto:
    """Aplica un defecto: cuerpo_incompleto, postura_no_neutra (hombros, caderas o rodilla) o perspectiva_alta."""
    if defecto == "oculto":
        return _mover(e, lm.TOBILLO_D, visibilidad=0.5)
    if defecto == "borde":
        return _mover(e, lm.TOBILLO_I, dy_px=(1 - e.pose[lm.TOBILLO_I].y) * e.alto * 0.995)
    if defecto == "hombros":
        return _mover(e, lm.HOMBRO_I, dy_px=-ANCHO_HOMBROS_PX * math.tan(math.radians(8 * intensidad)))
    if defecto == "caderas":
        return _mover(e, lm.CADERA_I, dy_px=-ANCHO_CADERAS_PX * math.tan(math.radians(8 * intensidad)))
    if defecto == "rodilla":
        femur = (e.pose[lm.RODILLA_D].y - e.pose[lm.CADERA_D].y) * e.alto
        return _mover(e, lm.RODILLA_D, dx_px=-femur * math.sin(math.radians(12 * intensidad)))
    if defecto == "asimetria":
        antebrazo = (e.pose[lm.MUNECA_I].y - e.pose[lm.CODO_I].y) * e.alto
        return _mover(e, lm.MUNECA_I, dy_px=-0.2 * intensidad * antebrazo)
    raise ValueError(defecto)
