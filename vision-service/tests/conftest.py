"""Dobles de prueba: ni MediaPipe, ni RapidOCR, ni Ollama, ni GPU. Todo sintético."""

from pathlib import Path

import cv2
import numpy as np
import pytest
from fastapi.testclient import TestClient

from forja_vision.api.app import crear_app
from forja_vision.core.config import Ajustes
from forja_vision.core.imagen import Imagen
from forja_vision.cv.landmarks import Pose
from forja_vision.ocr.motor import Linea

TOKEN = "token-de-prueba"


class DetectorFalso:
    version = "detector-falso"

    def __init__(self, poses: list[Pose] | None = None) -> None:
        self.poses = poses or []

    def detectar(self, imagen_bgr: Imagen) -> list[Pose]:
        return self.poses


class MotorFalso:
    version = "motor-falso"

    def __init__(self, lineas: list[Linea] | None = None) -> None:
        self.lineas = lineas or []

    def leer(self, imagen_bgr: Imagen) -> list[Linea]:
        return self.lineas


def imagen_nitida(ancho: int = 600, alto: int = 900, semilla: int = 0) -> Imagen:
    """Escena con bordes y luz media: pasa los rechazos de calidad."""
    generador = np.random.default_rng(semilla)
    imagen = np.full((alto, ancho, 3), 128, dtype=np.uint8)
    lado = max(4, min(ancho, alto) // 6)
    for _ in range(60):
        x, y = int(generador.integers(0, ancho - lado)), int(generador.integers(0, alto - lado))
        color = int(generador.choice([30, 225]))
        cv2.rectangle(imagen, (x, y), (x + lado, y + lado), (color, color, color), -1)
    return imagen


def codificar(imagen: Imagen, extension: str = ".png") -> bytes:
    ok, datos = cv2.imencode(extension, imagen)
    assert ok
    return bytes(datos.tobytes())


@pytest.fixture
def ajustes(tmp_path: Path) -> Ajustes:
    return Ajustes(token=TOKEN, ruta_modelo_pose=tmp_path / "no-existe.task", sigma_punto=0.004)


@pytest.fixture
def detector() -> DetectorFalso:
    return DetectorFalso()


@pytest.fixture
def motor() -> MotorFalso:
    return MotorFalso()


@pytest.fixture
def cliente(ajustes: Ajustes, detector: DetectorFalso, motor: MotorFalso) -> TestClient:
    app = crear_app(ajustes, detector=detector, motor=motor, cargar_modelos=False)
    return TestClient(app, headers={"Authorization": f"Bearer {TOKEN}"})
