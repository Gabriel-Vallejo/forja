"""Evaluación sintética de pose: tramos sobre esqueletos con ruido y rechazos sobre imágenes y poses degradadas.

    cd vision-service && uv run python ../eval/pose/evaluar.py

Determinista (semillas fijas). No usa MediaPipe: mide el cálculo de ratios, la incertidumbre y el pre-flight.
"""

import sys
from collections import Counter
from pathlib import Path

import cv2
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from comun import guardar, proporcion  # noqa: E402

from forja_vision.core.config import SIGMA_POR_DEFECTO  # noqa: E402
from forja_vision.cv import calidad, landmarks, proporciones, sintetico  # noqa: E402

N_ESQUELETOS = 600
RUIDOS = (0.002, 0.004, 0.006)
RUIDO_DE_REFERENCIA = 0.004  # igual al σ supuesto por el servicio
N_IMAGENES = 200
N_DEFECTOS_POR_CODIGO = 100
DEFECTOS_POSE = {
    "oculto": "cuerpo_incompleto",
    "borde": "cuerpo_incompleto",
    "hombros": "postura_no_neutra",
    "caderas": "postura_no_neutra",
    "rodilla": "postura_no_neutra",
    "asimetria": "perspectiva_alta",
}


def tramos(ruido: float) -> dict[str, float]:
    generador = np.random.default_rng(1)
    determinados = aciertos = rechazados = 0
    total = 0
    for i in range(N_ESQUELETOS):
        ft, ha = float(generador.uniform(0.65, 1.05)), float(generador.uniform(1.05, 1.50))
        e = sintetico.esqueleto(ft, ha, ruido_relativo=ruido, semilla=1000 + i)
        if landmarks.rechazo_pose([e.pose], e.ancho, e.alto):
            rechazados += 1
            continue
        for m in proporciones.medir(landmarks.a_pixeles(e.pose, e.ancho, e.alto), SIGMA_POR_DEFECTO):
            total += 1
            if m.tramo == "indeterminado":
                continue
            determinados += 1
            real = ft if m.nombre == "femur_torso" else ha
            aciertos += m.tramo == proporciones.tramo_de(m.nombre, real)
    return {
        "acierto_determinados": proporcion(aciertos, determinados),
        "tasa_determinados": proporcion(determinados, total),
        "rechazo_falso_pose": proporcion(rechazados, N_ESQUELETOS),
    }


def escena(generador: np.random.Generator) -> np.ndarray:
    alto, ancho = 1200, 800
    fondo = np.linspace(90, 170, alto, dtype=np.float32)[:, None].repeat(ancho, axis=1)
    imagen = np.stack([fondo] * 3, axis=-1)
    for _ in range(int(generador.integers(80, 150))):
        x, y = int(generador.integers(0, ancho)), int(generador.integers(0, alto))
        color = tuple(float(c) for c in generador.uniform(15, 240, 3))
        if generador.random() < 0.5:
            fin = (x + int(generador.integers(20, 160)), y + int(generador.integers(20, 160)))
            cv2.rectangle(imagen, (x, y), fin, color, -1)
        else:
            cv2.circle(imagen, (x, y), int(generador.integers(10, 80)), color, -1)
    imagen *= float(generador.uniform(0.75, 1.25))
    imagen += generador.normal(0, 8, imagen.shape)  # grano de sensor
    return np.clip(imagen, 0, 255).astype(np.uint8)


def degradar(imagen: np.ndarray, codigo: str, generador: np.random.Generator) -> np.ndarray:
    f = imagen.astype(np.float32)
    if codigo == "imagen_borrosa":
        return cv2.GaussianBlur(imagen, (0, 0), float(generador.uniform(4, 10)))
    if codigo == "iluminacion_baja":
        return np.clip(f * generador.uniform(0.1, 0.35), 0, 255).astype(np.uint8)
    if codigo == "iluminacion_alta":
        return np.clip(f * 0.4 + generador.uniform(170, 220), 0, 255).astype(np.uint8)
    media = f.mean()
    return np.clip((f - media) * generador.uniform(0.05, 0.25) + media, 0, 255).astype(np.uint8)


def calidad_imagen() -> tuple[dict[str, float], dict[str, dict[str, int]]]:
    generador = np.random.default_rng(2)
    falsos = sum(calidad.rechazo_calidad(escena(generador)) is not None for _ in range(N_IMAGENES))
    por_codigo: dict[str, dict[str, int]] = {}
    for codigo in ("imagen_borrosa", "iluminacion_baja", "iluminacion_alta", "contraste_bajo"):
        obtenidos = Counter(
            str(calidad.rechazo_calidad(degradar(escena(generador), codigo, generador)))
            for _ in range(N_DEFECTOS_POR_CODIGO)
        )
        por_codigo[codigo] = dict(obtenidos)
    return {"rechazo_falso_imagen": proporcion(falsos, N_IMAGENES)}, por_codigo


def defectos_pose() -> dict[str, dict[str, int]]:
    generador = np.random.default_rng(3)
    por_defecto: dict[str, dict[str, int]] = {}
    for defecto in DEFECTOS_POSE:
        obtenidos: Counter[str] = Counter()
        for i in range(N_DEFECTOS_POR_CODIGO):
            base = sintetico.esqueleto(float(generador.uniform(0.7, 1.0)), float(generador.uniform(1.1, 1.45)),
                                       ruido_relativo=RUIDO_DE_REFERENCIA, semilla=5000 + i)
            e = sintetico.con_defecto(base, defecto, float(generador.uniform(0.8, 2.0)))
            obtenidos[str(landmarks.rechazo_pose([e.pose], e.ancho, e.alto))] += 1
        por_defecto[defecto] = dict(obtenidos)
    e = sintetico.esqueleto(0.85, 1.27)
    por_defecto["ninguna"] = {str(landmarks.rechazo_pose([], e.ancho, e.alto)): N_DEFECTOS_POR_CODIGO}
    por_defecto["varias"] = {str(landmarks.rechazo_pose([e.pose, e.pose], e.ancho, e.alto)): N_DEFECTOS_POR_CODIGO}
    return por_defecto


def main() -> None:
    por_ruido = {str(r): tramos(r) for r in RUIDOS}
    referencia = por_ruido[str(RUIDO_DE_REFERENCIA)]
    metricas_imagen, por_codigo = calidad_imagen()
    por_defecto = defectos_pose()
    sin_pose = {"ninguna": "pose_no_detectada", "varias": "persona_multiple"}
    esperado = {**{c: c for c in por_codigo}, **DEFECTOS_POSE, **sin_pose}
    todos = {**por_codigo, **por_defecto}
    correctos = sum(conteo.get(esperado[k], 0) for k, conteo in todos.items())
    totales = sum(sum(conteo.values()) for conteo in todos.values())
    metricas = {
        "ruido_relativo": RUIDO_DE_REFERENCIA,
        "acierto_determinados": referencia["acierto_determinados"],
        "tasa_determinados": referencia["tasa_determinados"],
        "rechazo_por_defecto": proporcion(correctos, totales),
        "rechazo_falso": max(metricas_imagen["rechazo_falso_imagen"], referencia["rechazo_falso_pose"]),
        **metricas_imagen,
        "rechazo_falso_pose": referencia["rechazo_falso_pose"],
    }
    guardar("pose", "sintetico (sin MediaPipe)", metricas, {"por_ruido": por_ruido, "rechazos": todos})


if __name__ == "__main__":
    main()
