"""Ratios segmentarios, propagación de la incertidumbre y tramos (ADR 0010 §4.3).

Los cortes son propuesta propia sin validar. El intervalo se propaga por Monte Carlo con semilla fija desde un error
supuesto de cada punto (σ = fracción de la altura de la persona en la imagen); si cruza un corte, el tramo es
`indeterminado` y no se guarda. Una foto nunca da confianza `alta`.
"""

from dataclasses import dataclass

import numpy as np
from numpy.typing import NDArray

from forja_vision.cv import landmarks as lm

CORTES: dict[str, tuple[float, float]] = {
    "femur_torso": (0.79, 0.91),
    "humero_antebrazo": (1.19, 1.35),
}
MUESTRAS = 1000
SEMILLA = 2026
PERCENTILES = (2.5, 97.5)


@dataclass(frozen=True)
class Medida:
    nombre: str
    ratio: float
    intervalo: tuple[float, float]
    tramo: str
    confianza: str


def _longitud(px: NDArray[np.float64], a: int, b: int) -> NDArray[np.float64]:
    return np.asarray(np.linalg.norm(px[..., a, :] - px[..., b, :], axis=-1), dtype=np.float64)


def _medio(px: NDArray[np.float64], a: int, b: int) -> NDArray[np.float64]:
    return np.asarray((px[..., a, :] + px[..., b, :]) / 2, dtype=np.float64)


def ratios(px: NDArray[np.float64]) -> dict[str, NDArray[np.float64]]:
    """Funciona con una pose (33, 2) o con un lote de muestras (n, 33, 2)."""
    femur = (_longitud(px, lm.CADERA_I, lm.RODILLA_I) + _longitud(px, lm.CADERA_D, lm.RODILLA_D)) / 2
    torso = np.linalg.norm(_medio(px, lm.HOMBRO_I, lm.HOMBRO_D) - _medio(px, lm.CADERA_I, lm.CADERA_D), axis=-1)
    humero = (_longitud(px, lm.HOMBRO_I, lm.CODO_I) + _longitud(px, lm.HOMBRO_D, lm.CODO_D)) / 2
    antebrazo = (_longitud(px, lm.CODO_I, lm.MUNECA_I) + _longitud(px, lm.CODO_D, lm.MUNECA_D)) / 2
    return {"femur_torso": femur / torso, "humero_antebrazo": humero / antebrazo}


def altura_persona(px: NDArray[np.float64]) -> float:
    """Nariz a punto medio de los tobillos: se queda corta respecto a la altura real, y por eso σ es supuesto."""
    return float(np.linalg.norm(px[lm.NARIZ] - _medio(px, lm.TOBILLO_I, lm.TOBILLO_D)))


def tramo_de(nombre: str, valor: float) -> str:
    bajo, alto = CORTES[nombre]
    if valor < bajo:
        return "corto"
    return "largo" if valor > alto else "medio"


def medir(px: NDArray[np.float64], sigma_relativa: float) -> list[Medida]:
    sigma = sigma_relativa * altura_persona(px)
    generador = np.random.default_rng(SEMILLA)
    muestras = px[None, :, :] + generador.normal(0.0, sigma, size=(MUESTRAS, *px.shape))
    centrales = ratios(px)
    simulados = ratios(muestras)
    medidas = []
    for nombre in CORTES:
        valor = float(centrales[nombre])
        bajo, alto = (float(v) for v in np.percentile(simulados[nombre], PERCENTILES))
        tramo = tramo_de(nombre, valor)
        determinado = tramo_de(nombre, bajo) == tramo == tramo_de(nombre, alto)
        medidas.append(
            Medida(
                nombre=nombre,
                ratio=valor,
                intervalo=(bajo, alto),
                tramo=tramo if determinado else "indeterminado",
                confianza="media" if determinado else "baja",
            )
        )
    return medidas
