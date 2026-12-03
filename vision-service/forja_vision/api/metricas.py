"""Métricas Prometheus. Las etiquetas solo llevan ruta, estado y códigos fijos: nunca datos del usuario."""

from prometheus_client import CollectorRegistry, Counter, Histogram


class Metricas:
    def __init__(self) -> None:
        self.registro = CollectorRegistry()
        self.peticiones = Counter(
            "forja_vision_peticiones", "Peticiones por ruta y estado HTTP", ["ruta", "estado"], registry=self.registro
        )
        self.latencia = Histogram(
            "forja_vision_latencia_segundos", "Latencia por ruta", ["ruta"], registry=self.registro
        )
        self.rechazos = Counter(
            "forja_vision_rechazos", "Rechazos y errores por código", ["codigo"], registry=self.registro
        )
        self.veredictos = Counter(
            "forja_vision_veredictos", "Veredictos del escáner", ["veredicto"], registry=self.registro
        )
        self.banderas = Counter("forja_vision_banderas", "Banderas rojas por nivel", ["nivel"], registry=self.registro)
