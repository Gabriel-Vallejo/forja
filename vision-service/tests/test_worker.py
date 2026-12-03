import json
import threading
import time

import httpx
import pytest

from forja_vision.core.errores import ErrorTrabajo
from forja_vision.llm.ollama import ClienteOllama
from forja_vision.worker import bucle
from forja_vision.worker.bucle import Latido, Worker
from forja_vision.worker.cliente import BackendNoDisponible, ClienteBackend, Trabajo, comprobar_url

RECLAMADO = {
    "id": "t1",
    "tipo": "transcribir_limitaciones",
    "carga": {"texto": "me duele la rodilla al hacer sentadilla"},
    "leaseToken": "lt",
    "leaseSegundos": 120,
}
RESPUESTA_LLM = {
    "restricciones": [
        {
            "region": "rodilla",
            "lado": "ambos",
            "patron": "sentadilla",
            "tipo": "evitar",
            "estado": "actual",
            "origen": "usuario",
            "cita": "rodilla al hacer sentadilla",
        }
    ],
    "ambiguedades": [],
}


class BackendFalso:
    def __init__(self, reclamos, latido=204):
        self.reclamos = list(reclamos)
        self.latido = latido
        self.llamadas: list[tuple[str, dict]] = []

    def __call__(self, peticion: httpx.Request) -> httpx.Response:
        cuerpo = json.loads(peticion.content)
        ruta = peticion.url.path
        self.llamadas.append((ruta, cuerpo))
        assert peticion.headers["authorization"] == "Bearer tok"
        if ruta.endswith("/reclamar"):
            siguiente = self.reclamos.pop(0) if self.reclamos else 204
            if isinstance(siguiente, int):
                return httpx.Response(siguiente)
            return httpx.Response(200, json=siguiente)
        if ruta.endswith("/latido"):
            return httpx.Response(self.latido)
        return httpx.Response(204)


def montar(reclamos, respuestas_llm=(), latido=204, latido_segundos=30.0):
    falso = BackendFalso(reclamos, latido)
    http = httpx.Client(
        base_url="https://backend", transport=httpx.MockTransport(falso), headers={"Authorization": "Bearer tok"}
    )
    backend = ClienteBackend("https://backend", "tok", "w1", http=http)
    llm_respuestas = list(respuestas_llm)
    llm_peticiones = []

    def ollama(peticion: httpx.Request) -> httpx.Response:
        llm_peticiones.append(json.loads(peticion.content))
        contenido = llm_respuestas.pop(0) if llm_respuestas else {}
        return httpx.Response(200, json={"message": {"content": json.dumps(contenido)}})

    llm = ClienteOllama(http=httpx.Client(base_url="http://ollama", transport=httpx.MockTransport(ollama)))
    parar = threading.Event()
    parar.wait = lambda *_: True  # type: ignore[method-assign]  # sin esperas reales
    return Worker(backend, llm, parar, latido_segundos=latido_segundos), falso, llm_peticiones


@pytest.mark.parametrize("url", ["http://backend.forja.es", "ftp://x", "http://192.168.1.2"])
def test_exige_https_salvo_localhost(url):
    with pytest.raises(ValueError):
        comprobar_url(url)


def test_acepta_https_y_localhost():
    assert comprobar_url("https://api.forja.es/") == "https://api.forja.es"
    assert comprobar_url("http://localhost:8080") == "http://localhost:8080"
    with pytest.raises(ValueError):
        ClienteBackend("https://x", "", "w")


def test_reclama_procesa_y_entrega():
    worker, backend, llm = montar([RECLAMADO], [RESPUESTA_LLM])
    worker.paso()
    rutas = [r for r, _ in backend.llamadas]
    assert rutas == ["/api/v1/worker/trabajos/reclamar", "/api/v1/worker/trabajos/t1/resultado"]
    cuerpo = backend.llamadas[1][1]
    assert cuerpo["leaseToken"] == "lt" and cuerpo["modeloUsado"] == "qwen3.5:9b"
    assert cuerpo["resultado"]["requiereRevision"] is False
    assert backend.llamadas[0][1] == {"workerId": "w1", "tipos": ["transcribir_limitaciones", "explicar_ejercicio"]}


def test_fallo_con_codigo_sin_texto():
    invalido = RECLAMADO | {"carga": {"texto": ""}}
    desconocido = RECLAMADO | {"tipo": "otro"}
    worker, backend, _ = montar([invalido, desconocido])
    worker.paso()
    worker.paso()
    fallos = [c for r, c in backend.llamadas if r.endswith("/fallo")]
    assert fallos == [{"leaseToken": "lt", "codigo": "carga_no_valida"}] * 2


def test_errores_del_manejador_se_convierten_en_codigo(monkeypatch):
    def explota(carga, ollama):
        raise RuntimeError(carga["texto"])

    def trabajo_error(carga, ollama):
        raise ErrorTrabajo("explicacion_rechazada")

    worker, backend, _ = montar([RECLAMADO, RECLAMADO])
    monkeypatch.setitem(bucle.MANEJADORES, "transcribir_limitaciones", explota)
    worker.paso()
    monkeypatch.setitem(bucle.MANEJADORES, "transcribir_limitaciones", trabajo_error)
    worker.paso()
    fallos = [c["codigo"] for r, c in backend.llamadas if r.endswith("/fallo")]
    assert fallos == ["error_interno", "explicacion_rechazada"]
    assert all("rodilla" not in json.dumps(c) for r, c in backend.llamadas if not r.endswith("/reclamar"))


def test_cola_vacia_descarga_el_modelo_una_vez():
    worker, _, llm = montar([204, 204])
    worker.paso()
    worker.paso()
    assert llm == [{"model": "qwen3.5:9b", "messages": [], "keep_alive": 0}]


def test_backoff_cuando_el_backend_no_responde():
    worker, _, _ = montar([503, 500, 401, RECLAMADO], [RESPUESTA_LLM])
    worker.paso()
    worker.paso()
    assert worker._espera == 4 * bucle.BACKOFF_INICIAL
    worker.paso()
    worker.paso()
    assert worker._espera == bucle.BACKOFF_INICIAL


def test_backend_inalcanzable_y_respuesta_rara():
    def caido(_):
        raise httpx.ConnectError("no")

    backend = ClienteBackend("https://b", "tok", "w", http=httpx.Client(transport=httpx.MockTransport(caido)))
    with pytest.raises(BackendNoDisponible):
        backend.reclamar(["x"])
    raro = ClienteBackend(
        "https://b",
        "tok",
        "w",
        http=httpx.Client(base_url="https://b", transport=httpx.MockTransport(lambda _: httpx.Response(302))),
    )
    with pytest.raises(BackendNoDisponible):
        raro.reclamar(["x"])


def test_latido_en_paralelo_y_lease_perdido_no_entrega(monkeypatch):
    def lento(carga, ollama):
        time.sleep(0.15)
        return {"restricciones": [], "ambiguedades": [], "requiereRevision": True}

    worker, backend, _ = montar([RECLAMADO], latido=409, latido_segundos=0.02)
    monkeypatch.setitem(bucle.MANEJADORES, "transcribir_limitaciones", lento)
    worker.paso()
    rutas = [r for r, _ in backend.llamadas]
    assert "/api/v1/worker/trabajos/t1/latido" in rutas
    assert not any(r.endswith(("/resultado", "/fallo")) for r in rutas)


def test_latido_tolera_backend_caido():
    llamadas = []

    class Caido:
        def latido(self, trabajo):
            llamadas.append(1)
            raise BackendNoDisponible

    trabajo = Trabajo("t", "x", {}, "lt", 120)
    with Latido(Caido(), trabajo, 0.01) as latido:  # type: ignore[arg-type]
        time.sleep(0.05)
    assert llamadas and latido.perdido is False


def test_entrega_fallida_no_rompe_el_bucle():
    worker, backend, _ = montar([RECLAMADO], [RESPUESTA_LLM])
    original = backend.__call__

    def con_500(peticion):
        if peticion.url.path.endswith("/resultado"):
            return httpx.Response(500)
        return original(peticion)

    worker.backend._http._transport = httpx.MockTransport(con_500)
    worker.paso()


def test_ejecutar_para_con_el_evento():
    worker, _, _ = montar([])
    worker.parar.set()
    worker.ejecutar()


def test_explicar_ejercicio_por_el_worker():
    reclamado = {
        "id": "t2",
        "tipo": "explicar_ejercicio",
        "leaseToken": "lt",
        "leaseSegundos": 120,
        "carga": {"ejercicio": "Remo con barra", "hechos": ["Trabaja dorsal"], "referencias": []},
    }
    worker, backend, _ = montar([reclamado], [{"texto": "Se eligió por el dorsal.", "referencias": []}])
    worker.paso()
    assert backend.llamadas[-1][1]["resultado"] == {"texto": "Se eligió por el dorsal.", "referencias": []}
