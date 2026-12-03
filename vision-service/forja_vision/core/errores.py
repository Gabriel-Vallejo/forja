"""Errores con código estable. Nunca llevan el contenido recibido (ADR 0010 §5)."""


class ErrorServicio(Exception):
    """Error que la API convierte en un ProblemDetail (RFC 9457) con `codigo`."""

    def __init__(self, estado: int, codigo: str, titulo: str) -> None:
        super().__init__(codigo)
        self.estado = estado
        self.codigo = codigo
        self.titulo = titulo


class ErrorTrabajo(Exception):
    """Fallo de un trabajo del worker: solo viaja el código, nunca texto."""

    def __init__(self, codigo: str) -> None:
        super().__init__(codigo)
        self.codigo = codigo
