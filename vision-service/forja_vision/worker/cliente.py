"""Cliente HTTPS de la cola del backend (ADR 0010 §5.3). El worker no tiene credenciales de MySQL."""

from dataclasses import dataclass
from typing import Any
from urllib.parse import urlsplit

import httpx

HOSTS_LOCALES = frozenset({"localhost", "127.0.0.1", "::1"})
TIEMPO_MAXIMO_SEGUNDOS = 30.0
RUTA = "/api/v1/worker/trabajos"


class BackendNoDisponible(Exception):
    """El backend no responde o da 5xx: el bucle espera con backoff."""


@dataclass
class Trabajo:
    id: str
    tipo: str
    carga: dict[str, Any]
    lease_token: str
    lease_segundos: int


def comprobar_url(url: str) -> str:
    """Exige https salvo en localhost: el token y los textos de salud no viajan en claro."""
    partes = urlsplit(url)
    if partes.scheme == "https" or (partes.scheme == "http" and partes.hostname in HOSTS_LOCALES):
        return url.rstrip("/")
    raise ValueError("FORJA_BACKEND_URL tiene que ser https (http solo en localhost)")


class ClienteBackend:
    def __init__(self, url: str, token: str, worker_id: str, http: httpx.Client | None = None) -> None:
        if not token:
            raise ValueError("falta FORJA_WORKER_TOKEN")
        self.worker_id = worker_id
        self._http = http or httpx.Client(
            base_url=comprobar_url(url), timeout=TIEMPO_MAXIMO_SEGUNDOS, headers={"Authorization": f"Bearer {token}"}
        )

    def _post(self, ruta: str, cuerpo: dict[str, Any]) -> httpx.Response:
        try:
            respuesta = self._http.post(f"{RUTA}{ruta}", json=cuerpo)
        except httpx.HTTPError as error:
            raise BackendNoDisponible from error
        if respuesta.status_code >= 500 or respuesta.status_code in (401, 403, 429):
            raise BackendNoDisponible(str(respuesta.status_code))
        return respuesta

    def reclamar(self, tipos: list[str]) -> Trabajo | None:
        respuesta = self._post("/reclamar", {"workerId": self.worker_id, "tipos": tipos})
        if respuesta.status_code == 204:
            return None
        if respuesta.status_code != 200:
            raise BackendNoDisponible(str(respuesta.status_code))
        d = respuesta.json()
        return Trabajo(str(d["id"]), d["tipo"], d["carga"], d["leaseToken"], int(d["leaseSegundos"]))

    def latido(self, trabajo: Trabajo) -> bool:
        """True si el lease sigue siendo nuestro."""
        return self._post(f"/{trabajo.id}/latido", {"leaseToken": trabajo.lease_token}).status_code == 204

    def entregar(self, trabajo: Trabajo, modelo: str, resultado: dict[str, Any]) -> int:
        cuerpo = {"leaseToken": trabajo.lease_token, "modeloUsado": modelo, "resultado": resultado}
        return self._post(f"/{trabajo.id}/resultado", cuerpo).status_code

    def fallar(self, trabajo: Trabajo, codigo: str) -> int:
        return self._post(f"/{trabajo.id}/fallo", {"leaseToken": trabajo.lease_token, "codigo": codigo}).status_code
