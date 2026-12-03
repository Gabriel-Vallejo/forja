import struct

import cv2
import numpy as np
import pytest

from forja_vision.core import imagen
from forja_vision.core.config import Ajustes
from forja_vision.core.errores import ErrorServicio
from forja_vision.ocr.normalizador import contiene_frase, distancia_edicion, normalizar, palabras, sin_espacios
from tests.conftest import codificar, imagen_nitida


def test_normalizar_quita_tildes_griegas_y_puntuacion():
    assert normalizar("1,3-DMAA") == "1 3 dmaa"
    assert normalizar("Cafeína  ANHIDRA") == "cafeina anhidra"
    assert normalizar("Timosina-β4") == "timosina beta 4"
    assert normalizar("ß-metilfeniletil-amina") == "beta metilfeniletil amina"
    assert normalizar("") == ""


def test_sin_espacios_y_palabras():
    assert sin_espacios("LGD 4033") == sin_espacios("lgd-4033") == "lgd4033"
    assert palabras("") == []
    assert palabras("Hola, mundo") == ["hola", "mundo"]


def test_contiene_frase_exige_palabra_completa():
    assert contiene_frase("epitestosterona", "testosterona") is False
    assert contiene_frase("1 testosterona y mas", "testosterona") is True
    assert contiene_frase("algo", "") is False


@pytest.mark.parametrize(
    ("a", "b", "maximo", "esperado"),
    [("sibutramina", "sibutramlna", 2, 1), ("abc", "abc", 0, 0), ("abc", "abcdef", 1, 2), ("kitten", "sitting", 1, 2)],
)
def test_distancia_edicion_con_corte(a, b, maximo, esperado):
    assert distancia_edicion(a, b, maximo) == esperado


@pytest.mark.parametrize("extension", [".png", ".jpg", ".webp"])
def test_dimensiones_por_cabecera(extension):
    datos = codificar(imagen_nitida(320, 200), extension)
    assert imagen.dimensiones(datos) == (320, 200)
    assert imagen.decodificar(datos).shape == (200, 320, 3)


def test_webp_sin_perdida_y_extendido():
    sin_perdida = cv2.imencode(".webp", imagen_nitida(64, 48), [cv2.IMWRITE_WEBP_QUALITY, 101])[1].tobytes()
    assert imagen.dimensiones(sin_perdida) == (64, 48)
    vp8x = b"RIFF\x00\x00\x00\x00WEBPVP8X" + b"\x00" * 8 + (99).to_bytes(3, "little") + (49).to_bytes(3, "little")
    assert imagen.dimensiones(vp8x) == (100, 50)


def test_rechaza_formatos_desconocidos_y_truncados():
    for datos in (b"GIF89a....", b"\xff\xd8\xff\xe0", b"RIFF\x00\x00\x00\x00WEBPXXXX", b"\xff\xd8\xff\x00\x00" * 4):
        with pytest.raises(ErrorServicio) as error:
            imagen.dimensiones(datos)
        assert error.value.codigo == "imagen_no_valida"


def test_megapixeles_se_comprueban_antes_de_decodificar():
    # PNG falso de 5000 × 5000: no se llega a decodificar
    cabecera = b"\x89PNG\r\n\x1a\n" + b"\x00\x00\x00\x0dIHDR" + struct.pack(">II", 5000, 5000)
    with pytest.raises(ErrorServicio) as error:
        imagen.decodificar(cabecera)
    assert error.value.codigo == "imagen_demasiado_grande"


def test_tamano_maximo_y_imagen_corrupta():
    with pytest.raises(ErrorServicio) as error:
        imagen.decodificar(b"\x00" * (imagen.MAX_BYTES + 1))
    assert error.value.estado == 413
    corrupta = b"\x89PNG\r\n\x1a\n" + b"\x00\x00\x00\x0dIHDR" + struct.pack(">II", 10, 10) + b"basura"
    with pytest.raises(ErrorServicio) as error:
        imagen.decodificar(corrupta)
    assert error.value.codigo == "imagen_no_valida"
    cero = b"\x89PNG\r\n\x1a\n" + b"\x00\x00\x00\x0dIHDR" + struct.pack(">II", 0, 10)
    with pytest.raises(ErrorServicio):
        imagen.decodificar(cero)


def test_jpeg_con_relleno_entre_marcadores():
    datos = codificar(imagen_nitida(40, 30), ".jpg")
    con_relleno = datos[:2] + b"\xff" + datos[2:]
    assert imagen.dimensiones(con_relleno) == (40, 30)


def test_ajustes_desde_entorno(monkeypatch):
    monkeypatch.setenv("FORJA_VISION_TOKEN", "x")
    monkeypatch.setenv("FORJA_POSE_SIGMA", "0.01")
    ajustes = Ajustes.desde_entorno()
    assert ajustes.token == "x"
    assert ajustes.sigma_punto == 0.01
    monkeypatch.setenv("FORJA_VISION_TOKEN", "")
    assert Ajustes.desde_entorno().token is None


def test_imagen_nitida_es_determinista():
    assert np.array_equal(imagen_nitida(semilla=3), imagen_nitida(semilla=3))
