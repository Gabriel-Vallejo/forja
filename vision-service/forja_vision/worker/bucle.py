"""Bucle del worker de GPU: reclama, procesa con latido en paralelo, entrega o falla con un código.

Nunca registra cargas ni resultados; solo el id del trabajo y códigos.
"""

import logging
import threading
from collections.abc import Callable
from typing import Any

from pydantic import ValidationError

from forja_vision.core.errores import ErrorTrabajo
from forja_vision.llm import explicacion, transcripcion
from forja_vision.llm.ollama import ClienteOllama
from forja_vision.schemas.trabajos import CargaExplicacion, CargaTranscripcion
from forja_vision.worker.cliente import BackendNoDisponible, ClienteBackend, Trabajo

LATIDO_SEGUNDOS = 30.0
SONDEO_SEGUNDOS = 5.0
BACKOFF_INICIAL = 5.0
BACKOFF_MAXIMO = 300.0

log = logging.getLogger("forja_vision.worker")

Manejador = Callable[[dict[str, Any], ClienteOllama], dict[str, Any]]


def _transcribir(carga: dict[str, Any], ollama: ClienteOllama) -> dict[str, Any]:
    texto = CargaTranscripcion.model_validate(carga).texto
    return transcripcion.transcribir(texto, ollama).model_dump(by_alias=True)


def _explicar(carga: dict[str, Any], ollama: ClienteOllama) -> dict[str, Any]:
    return explicacion.explicar(CargaExplicacion.model_validate(carga), ollama).model_dump(by_alias=True)


MANEJADORES: dict[str, Manejador] = {"transcribir_limitaciones": _transcribir, "explicar_ejercicio": _explicar}


class Latido:
    """Hilo que renueva el lease cada 30 s mientras dura la inferencia."""

    def __init__(self, backend: ClienteBackend, trabajo: Trabajo, intervalo: float) -> None:
        self.perdido = False
        self._fin = threading.Event()
        self._hilo = threading.Thread(target=self._latir, args=(backend, trabajo, intervalo), daemon=True)

    def _latir(self, backend: ClienteBackend, trabajo: Trabajo, intervalo: float) -> None:
        while not self._fin.wait(intervalo):
            try:
                if not backend.latido(trabajo):
                    self.perdido = True
                    return
            except BackendNoDisponible:
                continue  # el lease dura 120 s: se reintenta en el siguiente latido

    def __enter__(self) -> "Latido":
        self._hilo.start()
        return self

    def __exit__(self, *_: object) -> None:
        self._fin.set()
        self._hilo.join()


class Worker:
    def __init__(
        self,
        backend: ClienteBackend,
        ollama: ClienteOllama,
        parar: threading.Event | None = None,
        latido_segundos: float = LATIDO_SEGUNDOS,
    ) -> None:
        self.backend = backend
        self.ollama = ollama
        self.parar = parar or threading.Event()
        self.latido_segundos = latido_segundos
        self._espera = BACKOFF_INICIAL
        self._cola_vacia = False

    def ejecutar(self) -> None:
        while not self.parar.is_set():
            self.paso()

    def paso(self) -> None:
        """Una vuelta del bucle: útil para probarlo sin hilos ni esperas reales."""
        try:
            trabajo = self.backend.reclamar(list(MANEJADORES))
        except BackendNoDisponible:
            log.warning("backend no disponible; espero %.0f s", self._espera)
            self.parar.wait(self._espera)
            self._espera = min(self._espera * 2, BACKOFF_MAXIMO)
            return
        self._espera = BACKOFF_INICIAL
        if trabajo is None:
            if not self._cola_vacia:
                self.ollama.descargar_modelo()  # keep_alive 0: libera la VRAM
                self._cola_vacia = True
            self.parar.wait(SONDEO_SEGUNDOS)
            return
        self._cola_vacia = False
        self.procesar(trabajo)

    def procesar(self, trabajo: Trabajo) -> None:
        resultado: dict[str, Any] | None = None
        codigo: str | None = None
        with Latido(self.backend, trabajo, self.latido_segundos) as latido:
            try:
                resultado = MANEJADORES[trabajo.tipo](trabajo.carga, self.ollama)
            except ErrorTrabajo as error:
                codigo = error.codigo
            except (ValidationError, KeyError):
                codigo = "carga_no_valida"
            except Exception:  # noqa: BLE001 - nunca se serializa la excepción: puede llevar el texto
                codigo = "error_interno"
        trabajo.carga = {}  # suelta la referencia al texto de salud
        if latido.perdido:
            log.warning("trabajo %s: lease perdido, no se entrega", trabajo.id)
            return
        try:
            if resultado is not None:
                estado = self.backend.entregar(trabajo, self.ollama.modelo, resultado)
            else:
                estado = self.backend.fallar(trabajo, codigo or "error_interno")
            log.info("trabajo %s: %s (%d)", trabajo.id, codigo or "hecho", estado)
        except BackendNoDisponible:
            log.warning("trabajo %s: no se pudo entregar; caducará su lease", trabajo.id)
        finally:
            del resultado
