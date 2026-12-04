"""eval/pose/real.py: la foto contra la cinta. Aquí solo con esqueletos sintéticos y un detector doble."""

import json
import sys
from pathlib import Path

import cv2
import numpy as np
import pytest

EVAL = Path(__file__).resolve().parents[2] / "eval"
sys.path[:0] = [str(EVAL), str(EVAL / "pose")]

from comprobar import comprobar  # noqa: E402
from real import evaluar_real  # noqa: E402

from forja_vision.cv import sintetico  # noqa: E402

RATIOS = ((0.70, 1.10), (0.85, 1.27), (0.99, 1.45))


class Doble:
    version = "doble"

    def __init__(self, respuestas):
        self._respuestas = iter(respuestas)

    def detectar(self, imagen_bgr):
        return next(self._respuestas)


def preparar(directorio: Path, personas):
    """`personas`: (id, femur_torso, humero_antebrazo). Escribe el CSV de cinta y una imagen nítida por persona."""
    filas = ["id,femur_cm,torso_cm,humero_cm,antebrazo_cm"]
    imagen = np.random.default_rng(1).integers(40, 210, (1200, 1000, 3), dtype=np.uint8)
    for ident, ft, ha in personas:
        filas.append(f"{ident},{ft * 50},50,{ha * 25},25")
        cv2.imwrite(str(directorio / f"{ident}.jpg"), imagen)
    (directorio / "medidas.csv").write_text("\n".join(filas) + "\n", encoding="utf-8")


def test_agrega_sin_identificadores(tmp_path):
    personas = [(f"persona-secreta-{i}", ft, ha) for i, (ft, ha) in enumerate(RATIOS)]
    preparar(tmp_path, personas)
    esqueletos = [sintetico.esqueleto(ft, ha) for _, ft, ha in personas]

    r = evaluar_real(tmp_path, Doble([[e.pose] for e in esqueletos]), 0.004)

    assert r["personas"] == 3
    assert r["rechazos"] == {}
    assert 0 <= r["acierto_determinados"] <= 1
    assert 0 < r["tasa_determinados"] <= 1
    assert set(r["error_ratio_medio"]) == {"femur_torso", "humero_antebrazo"}
    assert "secreta" not in json.dumps(r)


def test_foto_rechazada_cuenta_y_no_rompe(tmp_path):
    preparar(tmp_path, [("a", 0.85, 1.27)])

    r = evaluar_real(tmp_path, Doble([[]]), 0.004)

    assert r["personas"] == 1
    assert r["rechazos"] == {"pose_no_detectada": 1}
    assert r["tasa_determinados"] == 0


@pytest.mark.parametrize(("personas", "falla"), [(14, True), (15, False)])
def test_comprobar_exige_quince_personas_si_hay_resultado_real(tmp_path, personas, falla):
    (tmp_path / "pose_real.json").write_text(json.dumps({"metricas": {"personas": personas}}), encoding="utf-8")

    assert any(f.startswith("pose_real.") for f in comprobar(tmp_path)) is falla


def test_sin_resultado_real_no_falla(tmp_path):
    assert not any("pose_real" in f for f in comprobar(tmp_path))


def test_falta_una_foto(tmp_path):
    preparar(tmp_path, [("a", 0.85, 1.27)])
    (tmp_path / "a.jpg").unlink()

    with pytest.raises(FileNotFoundError):
        evaluar_real(tmp_path, Doble([]), 0.004)


def test_una_foto_de_movil_grande_se_reduce_como_en_la_app(tmp_path):
    preparar(tmp_path, [("a", 0.85, 1.27)])
    grande = np.random.default_rng(2).integers(40, 210, (5000, 4000, 3), dtype=np.uint8)
    cv2.imwrite(str(tmp_path / "a.jpg"), grande)

    r = evaluar_real(tmp_path, Doble([[sintetico.esqueleto(0.85, 1.27).pose]]), 0.004)

    assert "imagen_demasiado_grande" not in r["rechazos"]
