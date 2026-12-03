import cv2
import numpy as np
import pytest

from forja_vision.core.errores import ErrorServicio
from forja_vision.cv import calidad, landmarks, proporciones, sintetico
from forja_vision.cv.analizar import MENSAJES_RECHAZO, analizar
from forja_vision.cv.landmarks import Punto
from tests.conftest import DetectorFalso, imagen_nitida


def _rechazo(e):
    return landmarks.rechazo_pose([e.pose], e.ancho, e.alto)


def test_imagen_nitida_pasa_y_las_degradadas_se_rechazan_con_su_codigo():
    buena = imagen_nitida()
    assert calidad.rechazo_calidad(buena) is None
    assert calidad.rechazo_calidad(cv2.GaussianBlur(buena, (0, 0), 6)) == "imagen_borrosa"
    assert calidad.rechazo_calidad((buena * 0.3).astype(np.uint8)) == "iluminacion_baja"
    assert calidad.rechazo_calidad(np.clip(buena.astype(int) + 140, 0, 255).astype(np.uint8)) == "iluminacion_alta"
    plana = (buena.astype(float) * 0.1 + 115).astype(np.uint8)
    assert calidad.rechazo_calidad(plana) == "contraste_bajo"


def test_pose_neutra_sin_ruido_pasa_y_da_el_tramo_esperado():
    e = sintetico.esqueleto(0.70, 1.50)
    assert _rechazo(e) is None
    medidas = {m.nombre: m for m in proporciones.medir(landmarks.a_pixeles(e.pose, e.ancho, e.alto), 0.004)}
    assert medidas["femur_torso"].tramo == "corto"
    assert medidas["humero_antebrazo"].tramo == "largo"
    assert medidas["femur_torso"].confianza == "media"
    assert medidas["femur_torso"].ratio == pytest.approx(0.70, abs=1e-6)


def test_cerca_de_un_corte_sale_indeterminado_y_baja():
    e = sintetico.esqueleto(0.79, 1.19)
    medidas = proporciones.medir(landmarks.a_pixeles(e.pose, e.ancho, e.alto), 0.004)
    assert all(m.tramo == "indeterminado" and m.confianza == "baja" for m in medidas)


def test_ninguna_medida_da_confianza_alta():
    for ft in (0.6, 0.85, 1.1):
        e = sintetico.esqueleto(ft, 1.27, 0.002, semilla=1)
        medidas = proporciones.medir(landmarks.a_pixeles(e.pose, e.ancho, e.alto), 0.004)
        assert {m.confianza for m in medidas} <= {"media", "baja"}


def test_el_intervalo_es_determinista():
    e = sintetico.esqueleto(0.85, 1.27, 0.003, semilla=7)
    px = landmarks.a_pixeles(e.pose, e.ancho, e.alto)
    assert proporciones.medir(px, 0.004) == proporciones.medir(px, 0.004)


@pytest.mark.parametrize(
    ("nombre", "valor", "tramo"),
    [("femur_torso", 0.5, "corto"), ("femur_torso", 0.85, "medio"), ("humero_antebrazo", 1.4, "largo")],
)
def test_tramo_de(nombre, valor, tramo):
    assert proporciones.tramo_de(nombre, valor) == tramo


@pytest.mark.parametrize(
    ("defecto", "codigo"),
    [
        ("oculto", "cuerpo_incompleto"),
        ("borde", "cuerpo_incompleto"),
        ("hombros", "postura_no_neutra"),
        ("caderas", "postura_no_neutra"),
        ("rodilla", "postura_no_neutra"),
        ("asimetria", "perspectiva_alta"),
    ],
)
def test_defectos_de_pose(defecto, codigo):
    assert _rechazo(sintetico.con_defecto(sintetico.esqueleto(0.85, 1.27), defecto)) == codigo


def test_ninguna_o_varias_personas_y_pose_incompleta():
    e = sintetico.esqueleto(0.85, 1.27)
    assert landmarks.rechazo_pose([], e.ancho, e.alto) == "pose_no_detectada"
    assert landmarks.rechazo_pose([e.pose, e.pose], e.ancho, e.alto) == "persona_multiple"
    assert landmarks.rechazo_pose([e.pose[:10]], e.ancho, e.alto) == "pose_no_detectada"


def test_segmento_nulo_cuenta_como_perspectiva_y_flexion_degenerada():
    e = sintetico.esqueleto(0.85, 1.27)
    pose = list(e.pose)
    pose[landmarks.CODO_I] = pose[landmarks.MUNECA_I]
    pose[landmarks.CODO_D] = pose[landmarks.MUNECA_D]
    assert landmarks.rechazo_pose([pose], e.ancho, e.alto) == "perspectiva_alta"
    punto = np.array([1.0, 1.0])
    assert landmarks._flexion(punto, punto, punto) == 180.0
    assert landmarks._inclinacion(punto, punto) == 0.0


def test_defecto_desconocido():
    with pytest.raises(ValueError):
        sintetico.con_defecto(sintetico.esqueleto(0.85, 1.27), "otro")


def test_analizar_orquesta_calidad_deteccion_y_tramos():
    e = sintetico.esqueleto(0.70, 1.50)
    respuesta = analizar(imagen_nitida(), DetectorFalso([e.pose]), 0.004)
    assert respuesta.version_modelo == "detector-falso"
    assert [p.nombre for p in respuesta.proporciones] == ["femur_torso", "humero_antebrazo"]
    with pytest.raises(ErrorServicio) as error:
        analizar(imagen_nitida(), DetectorFalso([]), 0.004)
    assert error.value.estado == 422 and error.value.codigo == "pose_no_detectada"
    with pytest.raises(ErrorServicio) as error:
        analizar(np.zeros((100, 100, 3), np.uint8), DetectorFalso([e.pose]), 0.004)
    assert error.value.codigo == "iluminacion_baja"


def test_cada_rechazo_tiene_mensaje_accionable():
    codigos = {
        "imagen_borrosa",
        "iluminacion_baja",
        "iluminacion_alta",
        "contraste_bajo",
        "pose_no_detectada",
        "persona_multiple",
        "cuerpo_incompleto",
        "postura_no_neutra",
        "perspectiva_alta",
    }
    assert set(MENSAJES_RECHAZO) == codigos


def test_punto_es_inmutable():
    p = Punto(0.1, 0.2, 0.9)
    with pytest.raises(AttributeError):
        p.x = 0.5  # type: ignore[misc]
