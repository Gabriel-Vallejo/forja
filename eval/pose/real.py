"""Evaluación de pose contra cinta métrica en personas (PROTOCOLO.md). Fotos y medidas viven fuera del repo.

    cd vision-service && uv run python ../eval/pose/real.py /ruta/privada

De cada persona solo salen agregados: ni identificadores, ni fotos, ni medidas.
"""

import csv
import sys
from collections import Counter
from pathlib import Path

import cv2
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from comun import guardar, proporcion  # noqa: E402

from forja_vision.core.config import Ajustes  # noqa: E402
from forja_vision.core.errores import ErrorServicio  # noqa: E402
from forja_vision.core.imagen import decodificar  # noqa: E402
from forja_vision.cv import calidad, landmarks, proporciones  # noqa: E402
from forja_vision.cv.analizar import DetectorPose  # noqa: E402

# Igual que la app antes de enviar (frontend/src/proporciones/foto.ts): el error publicado es el de producción.
LADO_MAXIMO, CALIDAD_JPEG = 3000, 85


def como_la_app(datos: bytes) -> bytes:
    imagen = cv2.imdecode(np.frombuffer(datos, dtype=np.uint8), cv2.IMREAD_COLOR)
    if imagen is None:
        return datos
    escala = min(1.0, LADO_MAXIMO / max(imagen.shape[:2]))
    if escala < 1:
        imagen = cv2.resize(imagen, None, fx=escala, fy=escala, interpolation=cv2.INTER_AREA)
    return cv2.imencode(".jpg", imagen, [cv2.IMWRITE_JPEG_QUALITY, CALIDAD_JPEG])[1].tobytes()


def evaluar_real(directorio: Path, detector: DetectorPose, sigma: float) -> dict[str, object]:
    """Lee `medidas.csv` y `<id>.jpg`; una foto que falta es un error, una rechazada se cuenta."""
    with (directorio / "medidas.csv").open(encoding="utf-8", newline="") as f:
        filas = list(csv.DictReader(f))
    rechazos: Counter[str] = Counter()
    determinados = aciertos = 0
    errores: dict[str, list[float]] = {nombre: [] for nombre in proporciones.CORTES}
    for fila in filas:
        cinta = {
            "femur_torso": float(fila["femur_cm"]) / float(fila["torso_cm"]),
            "humero_antebrazo": float(fila["humero_cm"]) / float(fila["antebrazo_cm"]),
        }
        datos = como_la_app((directorio / f"{fila['id']}.jpg").read_bytes())
        try:
            imagen = decodificar(datos)
        except ErrorServicio as e:
            rechazos[e.codigo] += 1
            continue
        codigo = calidad.rechazo_calidad(imagen)
        if codigo is None:
            alto, ancho = imagen.shape[:2]
            poses = detector.detectar(imagen)
            codigo = landmarks.rechazo_pose(poses, ancho, alto)
        if codigo is not None:
            rechazos[codigo] += 1
            continue
        for m in proporciones.medir(landmarks.a_pixeles(poses[0], ancho, alto), sigma):
            errores[m.nombre].append(abs(m.ratio - cinta[m.nombre]))
            if m.tramo != "indeterminado":
                determinados += 1
                aciertos += m.tramo == proporciones.tramo_de(m.nombre, cinta[m.nombre])
    return {
        "personas": len(filas),
        "rechazos": dict(rechazos),
        # Sobre todas las proporciones pedidas: una foto rechazada también es un tramo sin determinar.
        "tasa_determinados": proporcion(determinados, len(filas) * len(proporciones.CORTES)),
        "acierto_determinados": proporcion(aciertos, determinados),
        "error_ratio_medio": {n: round(sum(v) / len(v), 4) if v else None for n, v in errores.items()},
    }


def main() -> None:
    if len(sys.argv) != 2:
        sys.exit("uso: real.py <directorio con medidas.csv y las fotos>")
    from forja_vision.cv.mediapipe_pose import DetectorMediapipe

    ajustes = Ajustes.desde_entorno()
    detector = DetectorMediapipe(ajustes.ruta_modelo_pose)
    guardar("pose_real", detector.version, evaluar_real(Path(sys.argv[1]), detector, ajustes.sigma_punto))


if __name__ == "__main__":
    main()
