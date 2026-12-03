"""Cargas y resultados de los trabajos de la cola (ADR 0010 §5.2)."""

from typing import Literal

from pydantic import Field

from forja_vision.schemas.contratos import Contrato

# Códigos de los enums de es.forja.restricciones.modelo en minúsculas (ConCodigo).
Region = Literal["columna_lumbar", "columna_cervical", "hombro", "codo", "muneca", "cadera", "rodilla", "tobillo"]
Patron = Literal[
    "sentadilla",
    "bisagra",
    "zancada",
    "empuje_horizontal",
    "empuje_vertical",
    "traccion_horizontal",
    "traccion_vertical",
    "aislamiento_brazo",
    "aislamiento_pierna",
    "core",
    "acarreo",
    "pliometria",
    "movilidad",
    "cardio",
]
TipoRestriccion = Literal[
    "evitar",
    "limitar_rango",
    "limitar_carga",
    "sin_carga_axial",
    "sin_impacto",
    "sin_agarre_pesado",
    "sin_por_encima_cabeza",
    "tempo_controlado",
]
Lado = Literal["izquierdo", "derecho", "ambos", "no_aplica"]
Estado = Literal["actual", "ultimos_12_meses", "historico_sin_limitacion"]
Origen = Literal["usuario", "profesional"]
MotivoAmbiguedad = Literal["sin_zona", "zona_no_confirmada", "patron_no_confirmado", "sin_tipo", "origen_no_confirmado"]

MAX_TEXTO = 2000
MAX_CITA = 500
MAX_ELEMENTOS = 10
MAX_EXPLICACION = 900


class CargaTranscripcion(Contrato):
    texto: str = Field(min_length=1, max_length=MAX_TEXTO)


class RestriccionTranscrita(Contrato):
    region: Region | None
    lado: Lado
    patron: Patron | None
    tipo: TipoRestriccion
    estado: Estado
    origen: Origen
    cita: str = Field(min_length=1, max_length=MAX_CITA)


class Ambiguedad(Contrato):
    cita: str = Field(min_length=1, max_length=MAX_CITA)
    motivo: MotivoAmbiguedad


class ResultadoTranscripcion(Contrato):
    restricciones: list[RestriccionTranscrita] = Field(max_length=MAX_ELEMENTOS)
    ambiguedades: list[Ambiguedad] = Field(max_length=MAX_ELEMENTOS)
    requiere_revision: bool


class ReferenciaDada(Contrato):
    id: str = Field(pattern=r"^r[0-9]{1,2}$")
    cita: str = Field(min_length=1, max_length=MAX_CITA)
    doi: str | None


class CargaExplicacion(Contrato):
    ejercicio: str = Field(min_length=1, max_length=200)
    hechos: list[str] = Field(max_length=20)
    referencias: list[ReferenciaDada] = Field(max_length=10)


class ResultadoExplicacion(Contrato):
    texto: str = Field(min_length=1, max_length=MAX_EXPLICACION)
    referencias: list[str] = Field(max_length=10)
