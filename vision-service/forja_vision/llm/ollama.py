"""Cliente de Ollama (ADR 0010 §5.2): /api/chat con `format` = JSON Schema, sin *thinking*, temperatura 0, semilla
fija, `num_ctx` 4096 y un reintento. Nunca se registran el prompt ni la respuesta."""

import json
from collections.abc import Callable
from typing import Any, TypeVar

import httpx
from pydantic import ValidationError

from forja_vision.core.errores import ErrorTrabajo

MODELO_POR_DEFECTO = "qwen3.5:9b"
SEMILLA = 2026
NUM_CTX = 4096
INTENTOS = 2  # el primero y un reintento
TIEMPO_MAXIMO_SEGUNDOS = 120.0

T = TypeVar("T")


class ClienteOllama:
    def __init__(
        self,
        url: str = "http://127.0.0.1:11434",
        modelo: str = MODELO_POR_DEFECTO,
        http: httpx.Client | None = None,
    ) -> None:
        self.modelo = modelo
        self._http = http or httpx.Client(base_url=url, timeout=TIEMPO_MAXIMO_SEGUNDOS)

    def _chat(self, sistema: str, usuario: str, esquema: dict[str, Any]) -> Any:
        cuerpo = {
            "model": self.modelo,
            "messages": [{"role": "system", "content": sistema}, {"role": "user", "content": usuario}],
            "format": esquema,
            "stream": False,
            "think": False,
            "options": {"temperature": 0, "seed": SEMILLA, "num_ctx": NUM_CTX},
        }
        try:
            respuesta = self._http.post("/api/chat", json=cuerpo)
            respuesta.raise_for_status()
            contenido = respuesta.json()["message"]["content"]
        except (httpx.HTTPError, KeyError, TypeError, ValueError) as error:
            raise ErrorTrabajo("modelo_no_disponible") from error
        return json.loads(contenido)

    def pedir(self, sistema: str, usuario: str, esquema: dict[str, Any], validar: Callable[[Any], T]) -> T:
        """Pide JSON con el esquema y lo valida; si falla, reintenta una vez y después «no entendido»."""
        for _ in range(INTENTOS):
            try:
                return validar(self._chat(sistema, usuario, esquema))
            except (json.JSONDecodeError, ValidationError, ValueError):
                continue
        raise ErrorTrabajo("respuesta_no_valida")

    def descargar_modelo(self) -> None:
        """`keep_alive: 0` con la cola vacía: Ollama suelta la VRAM. Un fallo aquí no es grave."""
        try:
            self._http.post("/api/chat", json={"model": self.modelo, "messages": [], "keep_alive": 0})
        except httpx.HTTPError:
            return
