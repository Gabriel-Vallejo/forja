import logging
import os
import tempfile
from dataclasses import replace

import pytest
from fastapi.testclient import TestClient

from forja_vision.api.app import crear_app
from forja_vision.core.imagen import MAX_BYTES
from forja_vision.cv import sintetico
from forja_vision.ocr.motor import Linea
from tests.conftest import TOKEN, codificar, imagen_nitida

OCTETOS = {"Content-Type": "application/octet-stream"}


def test_health_sin_token_y_metrics_solo_con_el(ajustes):
    sin_modelos = TestClient(crear_app(ajustes, cargar_modelos=False))
    assert sin_modelos.get("/health").json() == {
        "estado": "degradado",
        "version": "0.1.0",
        "modelos": {"pose": False, "ocr": False},
    }
    # La app está expuesta a internet en Azure: sin token no se enseñan las métricas.
    assert sin_modelos.get("/metrics").status_code == 401
    con = sin_modelos.get("/metrics", headers={"Authorization": f"Bearer {ajustes.token}"})
    assert con.status_code == 200 and "forja_vision_peticiones" in con.text


def test_metrics_publicas_solo_si_se_pide(ajustes):
    abierta = TestClient(crear_app(replace(ajustes, metricas_publicas=True), cargar_modelos=False))
    assert abierta.get("/metrics").status_code == 200


def test_health_listo(cliente):
    assert cliente.get("/health").json()["estado"] == "listo"


def test_sin_token_configurado_v1_responde_401(ajustes, detector, motor):
    app = crear_app(ajustes.__class__(None, ajustes.ruta_modelo_pose, 0.004), detector, motor, cargar_modelos=False)
    respuesta = TestClient(app).post(
        "/v1/limitaciones/banderas", json={"texto": "hola"}, headers={"Authorization": "Bearer "}
    )
    assert respuesta.status_code == 401 and respuesta.json()["codigo"] == "no_autorizado"


@pytest.mark.parametrize("cabecera", [None, "Bearer otro", f"Basic {TOKEN}", TOKEN])
def test_token_incorrecto(cliente, cabecera):
    headers = {"Authorization": cabecera} if cabecera else {}
    cliente.headers.pop("Authorization")
    r = cliente.post("/v1/limitaciones/banderas", json={"texto": "hola"}, headers=headers)
    assert r.status_code == 401
    assert r.headers["content-type"] == "application/problem+json"


def test_pose_200_con_tramos(cliente, detector):
    detector.poses = [sintetico.esqueleto(0.70, 1.50).pose]
    r = cliente.post("/v1/pose/analizar", content=codificar(imagen_nitida()), headers=OCTETOS)
    assert r.status_code == 200
    assert r.json() == {
        "versionModelo": "detector-falso",
        "proporciones": [
            {"nombre": "femur_torso", "tramo": "corto", "confianza": "media"},
            {"nombre": "humero_antebrazo", "tramo": "largo", "confianza": "media"},
        ],
    }
    assert r.headers["cache-control"] == "no-store"


def test_pose_rechazo_422_con_codigo(cliente):
    r = cliente.post("/v1/pose/analizar", content=codificar(imagen_nitida()), headers=OCTETOS)
    assert r.status_code == 422 and r.json()["codigo"] == "pose_no_detectada"


def test_errores_de_imagen(cliente):
    assert cliente.post("/v1/pose/analizar", content=b"hola", headers=OCTETOS).json()["codigo"] == "imagen_no_valida"
    assert cliente.post("/v1/pose/analizar", content=b"", headers=OCTETOS).status_code == 400
    grande = cliente.post("/v1/pose/analizar", content=b"\x00" * (MAX_BYTES + 1), headers=OCTETOS)
    assert grande.status_code == 413 and grande.json()["codigo"] == "imagen_demasiado_grande"
    mentira = cliente.post("/v1/pose/analizar", content=b"x", headers=OCTETOS | {"Content-Length": str(MAX_BYTES + 1)})
    assert mentira.status_code in (400, 413)
    multipart = cliente.post("/v1/pose/analizar", files={"f": ("a.png", codificar(imagen_nitida()))})
    assert multipart.status_code == 415 and multipart.json()["codigo"] == "tipo_no_soportado"


def test_cuerpo_sin_content_length_se_corta_en_streaming(cliente):
    def trozos():
        for _ in range(9):
            yield b"\x00" * (1024 * 1024)

    r = cliente.post("/v1/suplementos/escanear", content=trozos(), headers=OCTETOS)
    assert r.status_code == 413


def test_modelo_no_disponible_503(ajustes):
    app = crear_app(ajustes, cargar_modelos=False)
    c = TestClient(app, headers={"Authorization": f"Bearer {TOKEN}"})
    for ruta in ("/v1/pose/analizar", "/v1/suplementos/escanear"):
        r = c.post(ruta, content=codificar(imagen_nitida()), headers=OCTETOS)
        assert r.status_code == 503 and r.json()["codigo"] == "modelo_no_disponible"


def test_escanear_200(cliente, motor):
    motor.lineas = [Linea("Ingredientes: proteína de suero, 1,3-DMAA", 0.97)]
    r = cliente.post("/v1/suplementos/escanear", content=codificar(imagen_nitida(), ".jpg"), headers=OCTETOS)
    cuerpo = r.json()
    assert r.status_code == 200 and cuerpo["veredicto"] == "PROHIBIDO"
    assert cuerpo["coberturaAlertas"] == {
        "fuentes": ["AESAN"],
        "alertas": 3,
        "fechaCorte": "2026-11-28",
        "completa": False,
    }
    assert cuerpo["hallazgos"][0]["textoLeido"] == "1 3 dmaa"
    assert 'forja_vision_veredictos_total{veredicto="PROHIBIDO"} 1.0' in cliente.get("/metrics").text


def test_banderas(cliente):
    r = cliente.post("/v1/limitaciones/banderas", json={"texto": "me duele el pecho al correr"})
    assert r.json() == {
        "banderas": [
            {
                "codigo": "dolor_toracico",
                "nivel": "urgencias_hoy",
                "motivo": "Notas dolor u opresión en el pecho: no entrenes y acude hoy a urgencias.",
            }
        ]
    }
    assert cliente.post("/v1/limitaciones/banderas", json={"texto": "me molesta el codo"}).json() == {"banderas": []}


@pytest.mark.parametrize("cuerpo", [{"texto": ""}, {"texto": "x" * 2001}, {"texto": "secreto", "extra": 1}, {}])
def test_422_de_validacion_no_repite_la_entrada(cliente, cuerpo):
    r = cliente.post("/v1/limitaciones/banderas", json=cuerpo)
    assert r.status_code == 422
    assert r.json() == {
        "type": "about:blank",
        "title": "La petición no cumple el contrato",
        "status": 422,
        "codigo": "peticion_no_valida",
    }


def test_404_y_405_como_problem(cliente):
    assert cliente.get("/no-existe").json()["codigo"] == "no_encontrado"
    assert cliente.get("/v1/limitaciones/banderas").json()["codigo"] == "metodo_no_permitido"


def test_error_interno_no_filtra_la_excepcion(cliente, detector, caplog):
    def explota(_):
        raise RuntimeError("DATO-SENSIBLE")

    detector.detectar = explota
    with caplog.at_level(logging.DEBUG):
        r = TestClient(cliente.app, raise_server_exceptions=False, headers=dict(cliente.headers)).post(
            "/v1/pose/analizar", content=codificar(imagen_nitida()), headers=OCTETOS
        )
    assert r.status_code == 500 and r.json()["codigo"] == "error_interno"
    assert "DATO-SENSIBLE" not in r.text and "DATO-SENSIBLE" not in caplog.text


def test_privacidad_ni_ficheros_temporales_ni_logs_con_contenido(
    cliente, detector, motor, tmp_path, monkeypatch, caplog
):
    temporal = tmp_path / "tmp"
    temporal.mkdir()
    monkeypatch.setenv("TMPDIR", str(temporal))
    monkeypatch.setattr(tempfile, "tempdir", str(temporal))
    vistos: list[list[str]] = []

    def espia(lineas):
        def leer(_):
            vistos.append(os.listdir(temporal))  # durante la petición
            return lineas

        return leer

    motor.leer = espia([Linea("Ingredientes: TEXTO-PRIVADO-OCR, sibutramina", 0.9)])
    detector.poses = [sintetico.esqueleto(0.85, 1.27).pose]
    imagen = codificar(imagen_nitida())
    with caplog.at_level(logging.DEBUG):
        cliente.post("/v1/suplementos/escanear", content=imagen, headers=OCTETOS)
        cliente.post("/v1/pose/analizar", content=imagen, headers=OCTETOS)
        cliente.post("/v1/limitaciones/banderas", json={"texto": "TEXTO-PRIVADO-SALUD me duele el pecho"})
    assert vistos and all(v == [] for v in vistos)
    assert os.listdir(temporal) == []
    assert "TEXTO-PRIVADO" not in caplog.text
    metricas = cliente.get("/metrics").text
    assert "TEXTO-PRIVADO" not in metricas and "sibutramina" not in metricas


def test_los_escaneos_van_de_uno_en_uno(cliente, motor):
    # Con 1 vCPU, cuatro OCR a la vez tardaban 65 s cada uno (todos por encima de los 30 s del backend) y la RAM
    # llegaba a 1,7 GiB de 2; en cola acaban a los 14, 28, 42… s.
    import threading
    import time
    from concurrent.futures import ThreadPoolExecutor

    dentro, maximo, cerrojo = 0, 0, threading.Lock()

    def leer_despacio(_):
        nonlocal dentro, maximo
        with cerrojo:
            dentro += 1
            maximo = max(maximo, dentro)
        time.sleep(0.05)
        with cerrojo:
            dentro -= 1
        return []

    motor.leer = leer_despacio
    foto = codificar(imagen_nitida(), ".jpg")

    def enviar(_: int) -> int:
        return cliente.post("/v1/suplementos/escanear", content=foto, headers=OCTETOS).status_code

    # Con `with`, un solo bucle de eventos para todas las peticiones, como en uvicorn.
    with cliente, ThreadPoolExecutor(3) as ex:
        codigos = list(ex.map(enviar, range(3)))

    assert codigos == [200, 200, 200]
    assert maximo == 1
