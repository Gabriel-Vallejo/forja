"""`python -m forja_vision.worker`: worker de GPU que tira de la cola del backend por HTTPS."""

import logging
import os
import signal
import socket
import threading

from forja_vision.llm.ollama import MODELO_POR_DEFECTO, ClienteOllama
from forja_vision.worker.bucle import Worker
from forja_vision.worker.cliente import ClienteBackend


def main() -> None:
    logging.basicConfig(level=logging.INFO, format="%(asctime)s %(levelname)s %(name)s %(message)s")
    backend = ClienteBackend(
        url=os.environ["FORJA_BACKEND_URL"],
        token=os.environ.get("FORJA_WORKER_TOKEN", ""),
        worker_id=os.environ.get("FORJA_WORKER_ID") or socket.gethostname(),
    )
    ollama = ClienteOllama(
        url=os.environ.get("OLLAMA_URL") or "http://127.0.0.1:11434",
        modelo=os.environ.get("FORJA_LLM_MODELO") or MODELO_POR_DEFECTO,
    )
    parar = threading.Event()
    signal.signal(signal.SIGTERM, lambda *_: parar.set())
    signal.signal(signal.SIGINT, lambda *_: parar.set())
    Worker(backend, ollama, parar).ejecutar()


if __name__ == "__main__":
    main()
