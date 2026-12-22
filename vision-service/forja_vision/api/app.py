"""API interna de vision-service (ADR 0010 §5.1).

Privacidad: ni cuerpos, ni texto, ni OCR, ni excepciones serializadas en logs o errores. Los errores son RFC 9457 con
`codigo` y nunca repiten la entrada (tampoco el 422 de validación, que en FastAPI la devuelve por defecto).
"""

import asyncio
import hmac
import logging
import time
from collections.abc import AsyncIterator, Awaitable, Callable
from contextlib import asynccontextmanager
from dataclasses import dataclass, field

from fastapi import APIRouter, Depends, FastAPI, Request, Response
from fastapi.concurrency import run_in_threadpool
from fastapi.exceptions import RequestValidationError
from fastapi.responses import JSONResponse
from prometheus_client import CONTENT_TYPE_LATEST, generate_latest
from starlette.exceptions import HTTPException as StarletteHTTPException

from forja_vision.api.cuerpo import RUTAS_DE_IMAGEN, acotar_json, leer_imagen
from forja_vision.api.metricas import Metricas
from forja_vision.core.config import VERSION, Ajustes
from forja_vision.core.errores import ErrorServicio
from forja_vision.core.imagen import decodificar
from forja_vision.cv.analizar import DetectorPose, analizar
from forja_vision.llm import banderas
from forja_vision.ocr.emparejador import Emparejador
from forja_vision.ocr.escaner import escanear
from forja_vision.ocr.motor import MotorOcr
from forja_vision.ocr.sustancias import Lista, lista_por_defecto
from forja_vision.schemas.contratos import (
    PeticionBanderas,
    Problema,
    RespuestaBanderas,
    RespuestaEscaneo,
    RespuestaPose,
    Salud,
)

log = logging.getLogger("forja_vision.api")
CODIGOS_HTTP = {404: "no_encontrado", 405: "metodo_no_permitido", 401: "no_autorizado"}


@dataclass
class Estado:
    ajustes: Ajustes
    detector: DetectorPose | None
    motor: MotorOcr | None
    lista: Lista = field(default_factory=lista_por_defecto)
    metricas: Metricas = field(default_factory=Metricas)

    def __post_init__(self) -> None:
        self.emparejador = Emparejador(self.lista)


def problema(estado: int, codigo: str, titulo: str) -> JSONResponse:
    cuerpo = Problema(title=titulo, status=estado, codigo=codigo).model_dump()
    return JSONResponse(cuerpo, status_code=estado, media_type="application/problem+json")


def _cargar_detector(ajustes: Ajustes) -> DetectorPose | None:
    if not ajustes.ruta_modelo_pose.is_file():
        log.warning("modelo de pose no encontrado: ejecuta forja_vision.cv.descargar_modelo")
        return None
    from forja_vision.cv.mediapipe_pose import DetectorMediapipe

    return DetectorMediapipe(ajustes.ruta_modelo_pose)


def _cargar_motor() -> MotorOcr | None:
    try:
        from forja_vision.ocr.motor import MotorRapidOcr

        return MotorRapidOcr()
    except Exception:  # noqa: BLE001 - sin OCR el servicio arranca degradado y responde 503
        log.warning("no se pudo cargar RapidOCR")
        return None


def crear_app(
    ajustes: Ajustes | None = None,
    detector: DetectorPose | None = None,
    motor: MotorOcr | None = None,
    cargar_modelos: bool = True,
) -> FastAPI:
    ajustes = ajustes or Ajustes.desde_entorno()
    estado = Estado(ajustes=ajustes, detector=detector, motor=motor)

    @asynccontextmanager
    async def ciclo(_: FastAPI) -> AsyncIterator[None]:
        if cargar_modelos:
            estado.detector = estado.detector or _cargar_detector(ajustes)
            estado.motor = estado.motor or _cargar_motor()
        yield

    app = FastAPI(
        title="forja-vision", version=VERSION, lifespan=ciclo, docs_url=None, redoc_url=None, openapi_url=None
    )
    app.state.forja = estado
    _exigir_token_antes_del_cuerpo(app, estado)
    _manejadores(app, estado.metricas)
    _rutas_publicas(app, estado)
    app.include_router(_rutas_v1(estado))
    return app


def _manejadores(app: FastAPI, metricas: Metricas) -> None:
    @app.exception_handler(ErrorServicio)
    async def error_servicio(_: Request, e: ErrorServicio) -> JSONResponse:
        metricas.rechazos.labels(codigo=e.codigo).inc()
        return problema(e.estado, e.codigo, e.titulo)

    @app.exception_handler(RequestValidationError)
    async def validacion(_: Request, __: RequestValidationError) -> JSONResponse:
        metricas.rechazos.labels(codigo="peticion_no_valida").inc()
        return problema(422, "peticion_no_valida", "La petición no cumple el contrato")

    @app.exception_handler(StarletteHTTPException)
    async def http(_: Request, e: StarletteHTTPException) -> JSONResponse:
        codigo = CODIGOS_HTTP.get(e.status_code, "error_http")
        return problema(e.status_code, codigo, "Error HTTP")

    @app.middleware("http")
    async def privacidad(request: Request, siguiente: Callable[[Request], Awaitable[Response]]) -> Response:
        inicio = time.perf_counter()
        try:
            respuesta = await siguiente(request)
        except Exception:  # noqa: BLE001 - la excepción puede llevar datos: no se registra ni se devuelve
            log.error("error_interno en %s", request.url.path)
            respuesta = problema(500, "error_interno", "Error interno")
        ruta = getattr(request.scope.get("route"), "path", "desconocida")
        metricas.peticiones.labels(ruta=ruta, estado=str(respuesta.status_code)).inc()
        metricas.latencia.labels(ruta=ruta).observe(time.perf_counter() - inicio)
        respuesta.headers["Cache-Control"] = "no-store"
        return respuesta


def _exigir_token_antes_del_cuerpo(app: FastAPI, estado: Estado) -> None:
    """FastAPI lee y decodifica el JSON antes de resolver las dependencias: en `/v1` token y tamaño se miran antes."""
    verificar_token = _verificador(estado)

    @app.middleware("http")
    async def token(request: Request, siguiente: Callable[[Request], Awaitable[Response]]) -> Response:
        if request.url.path.startswith("/v1/"):
            try:
                verificar_token(request)
                if request.url.path not in RUTAS_DE_IMAGEN:
                    await acotar_json(request)
            except ErrorServicio as e:
                estado.metricas.rechazos.labels(codigo=e.codigo).inc()
                return problema(e.estado, e.codigo, e.titulo)
        return await siguiente(request)


def _rutas_publicas(app: FastAPI, estado: Estado) -> None:
    @app.get("/health", response_model=Salud, response_model_by_alias=True)
    async def salud() -> Salud:
        pose, ocr = estado.detector is not None, estado.motor is not None
        return Salud(
            estado="listo" if pose and ocr else "degradado",
            version=VERSION,
            modelos=Salud.Modelos(pose=pose, ocr=ocr),
        )

    @app.get("/metrics", dependencies=[] if estado.ajustes.metricas_publicas else [Depends(_verificador(estado))])
    async def metricas() -> Response:
        return Response(generate_latest(estado.metricas.registro), media_type=CONTENT_TYPE_LATEST)


def _verificador(estado: Estado) -> Callable[[Request], None]:
    def verificar_token(request: Request) -> None:
        """Comparación en tiempo constante. Sin token configurado, responde siempre 401."""
        esperado = estado.ajustes.token
        recibido = request.headers.get("authorization", "")
        if not esperado or not hmac.compare_digest(recibido.encode(), f"Bearer {esperado}".encode()):
            raise ErrorServicio(401, "no_autorizado", "Falta el token de servicio o no es válido")

    return verificar_token


def _rutas_v1(estado: Estado) -> APIRouter:
    verificar_token = _verificador(estado)

    v1 = APIRouter(prefix="/v1", dependencies=[Depends(verificar_token)])
    # El OCR va de uno en uno: con 1 vCPU, en paralelo no acaba antes y la RAM se acerca al límite (medido 2026-12-05).
    turno_ocr = asyncio.Semaphore(1)

    def no_disponible() -> ErrorServicio:
        return ErrorServicio(503, "modelo_no_disponible", "El modelo no está cargado")

    @v1.post("/pose/analizar", response_model=RespuestaPose, response_model_by_alias=True)
    async def pose(request: Request) -> RespuestaPose:
        imagen = decodificar(await leer_imagen(request))
        detector = estado.detector
        if detector is None:
            raise no_disponible()
        return await run_in_threadpool(analizar, imagen, detector, estado.ajustes.sigma_punto)

    @v1.post("/suplementos/escanear", response_model=RespuestaEscaneo, response_model_by_alias=True)
    async def suplementos(request: Request) -> RespuestaEscaneo:
        imagen = decodificar(await leer_imagen(request))
        motor = estado.motor
        if motor is None:
            raise no_disponible()
        async with turno_ocr:
            respuesta = await run_in_threadpool(escanear, imagen, motor, estado.lista, estado.emparejador)
        estado.metricas.veredictos.labels(veredicto=respuesta.veredicto).inc()
        return respuesta

    @v1.post("/limitaciones/banderas", response_model=RespuestaBanderas, response_model_by_alias=True)
    async def evaluar_banderas(peticion: PeticionBanderas) -> RespuestaBanderas:
        resultado = banderas.evaluar(peticion.texto)
        for b in resultado:
            estado.metricas.banderas.labels(nivel=b.nivel).inc()
        return RespuestaBanderas(banderas=resultado)

    return v1


def app_por_defecto() -> FastAPI:
    """Factoría para `uvicorn --factory forja_vision.api.app:app_por_defecto`."""
    return crear_app()
