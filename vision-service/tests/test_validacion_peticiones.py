from pathlib import Path

from fastapi.testclient import TestClient

from forja_vision.api.app import crear_app
from forja_vision.core.config import Ajustes


def test_sin_token_no_se_lee_el_cuerpo() -> None:
    ajustes = Ajustes(token="secreto-de-prueba", ruta_modelo_pose=Path("/nada"), sigma_punto=0.004)
    cliente = TestClient(crear_app(ajustes, cargar_modelos=False))

    respuesta = cliente.post("/v1/limitaciones/banderas", content=b"{", headers={"content-type": "application/json"})

    assert respuesta.status_code == 401
    assert respuesta.headers["cache-control"] == "no-store"


def _cliente() -> TestClient:
    ajustes = Ajustes(token="secreto-de-prueba", ruta_modelo_pose=Path("/nada"), sigma_punto=0.004)
    return TestClient(crear_app(ajustes, cargar_modelos=False))


CABECERAS = {"authorization": "Bearer secreto-de-prueba", "content-type": "application/json"}


def test_un_json_enorme_se_rechaza_aunque_lleve_token() -> None:
    respuesta = _cliente().post("/v1/limitaciones/banderas", content=b" " * 70_000, headers=CABECERAS)

    assert respuesta.status_code == 413


def test_un_json_enorme_sin_longitud_declarada_tambien_se_rechaza() -> None:
    trozos = (b" " * 10_000 for _ in range(8))

    respuesta = _cliente().post("/v1/limitaciones/banderas", content=trozos, headers=CABECERAS)

    assert respuesta.status_code == 413


def test_el_texto_mas_largo_permitido_sigue_entrando() -> None:
    texto = "\\u00f1" * 2000
    cuerpo = ('{"texto": "' + texto + '"}').encode()

    respuesta = _cliente().post("/v1/limitaciones/banderas", content=cuerpo, headers=CABECERAS)

    assert respuesta.status_code == 200
