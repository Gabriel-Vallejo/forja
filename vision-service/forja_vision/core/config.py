"""Configuración por variables de entorno; los secretos solo llegan por aquí (nunca en código)."""

import os
from dataclasses import dataclass
from pathlib import Path

RAIZ_SERVICIO = Path(__file__).resolve().parents[2]
DIR_DATOS = RAIZ_SERVICIO / "datos"
MODELO_POSE_POR_DEFECTO = RAIZ_SERVICIO / "modelos" / "pose_landmarker_full.task"
SIGMA_POR_DEFECTO = 0.004  # ADR 0010 §4.3: error supuesto de cada punto, 0,4 % de la altura de la persona
VERSION = "0.1.0"


@dataclass(frozen=True)
class Ajustes:
    token: str | None
    ruta_modelo_pose: Path
    sigma_punto: float
    metricas_publicas: bool = False  # solo donde el puerto no sale de la red interna (compose)

    @staticmethod
    def desde_entorno() -> "Ajustes":
        token = os.environ.get("FORJA_VISION_TOKEN") or None
        ruta = Path(os.environ.get("FORJA_POSE_MODELO") or MODELO_POSE_POR_DEFECTO)
        sigma = float(os.environ.get("FORJA_POSE_SIGMA") or SIGMA_POR_DEFECTO)
        publicas = os.environ.get("FORJA_METRICAS_PUBLICAS") == "1"
        return Ajustes(token=token, ruta_modelo_pose=ruta, sigma_punto=sigma, metricas_publicas=publicas)
