"""Adaptador de MediaPipe Pose Landmarker *full* (Apache-2.0). El modelo se descarga antes con descargar_modelo.py."""

from pathlib import Path

import cv2

from forja_vision.core.imagen import Imagen
from forja_vision.cv.landmarks import Pose, Punto

VERSION = "mediapipe-pose-landmarker-full-float16-1"
MAX_POSES = 2  # dos para poder detectar `persona_multiple`


class DetectorMediapipe:
    version = VERSION

    def __init__(self, ruta_modelo: Path) -> None:
        from mediapipe.tasks.python import BaseOptions, vision

        opciones = vision.PoseLandmarkerOptions(
            base_options=BaseOptions(model_asset_path=str(ruta_modelo)),
            running_mode=vision.RunningMode.IMAGE,
            num_poses=MAX_POSES,
        )
        self._detector = vision.PoseLandmarker.create_from_options(opciones)

    def detectar(self, imagen_bgr: Imagen) -> list[Pose]:
        import mediapipe as mp

        rgb = cv2.cvtColor(imagen_bgr, cv2.COLOR_BGR2RGB)
        resultado = self._detector.detect(mp.Image(image_format=mp.ImageFormat.SRGB, data=rgb))
        del rgb
        return [
            [Punto(x=float(p.x), y=float(p.y), visibilidad=float(p.visibility or 0.0)) for p in pose]
            for pose in resultado.pose_landmarks
        ]
