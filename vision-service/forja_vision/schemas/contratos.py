"""Contratos del ADR 0010 §5.1: JSON en camelCase y `extra="forbid"` en todo."""

from typing import Literal

from pydantic import BaseModel, ConfigDict, Field
from pydantic.alias_generators import to_camel


class Contrato(BaseModel):
    model_config = ConfigDict(extra="forbid", alias_generator=to_camel, populate_by_name=True, frozen=True)


NombreProporcion = Literal["femur_torso", "humero_antebrazo"]
Tramo = Literal["corto", "medio", "largo", "indeterminado"]
Veredicto = Literal["PROHIBIDO", "ALERTA_SANITARIA", "PRECAUCION", "NO_LEGIBLE", "SIN_HALLAZGOS_EN_LISTA"]
Ambito = Literal["siempre", "en_competicion", "ciertos_deportes", "alerta", "vigilancia"]
NivelBandera = Literal["urgencias_hoy", "profesional_en_dias"]


class Salud(Contrato):
    class Modelos(Contrato):
        pose: bool
        ocr: bool

    estado: Literal["listo", "degradado"]
    version: str
    modelos: Modelos


class Proporcion(Contrato):
    nombre: NombreProporcion
    tramo: Tramo
    confianza: Literal["media", "baja"]


class RespuestaPose(Contrato):
    version_modelo: str
    proporciones: list[Proporcion]


class Hallazgo(Contrato):
    sustancia: str
    categoria: str
    ambito: Ambito
    coincidencia: Literal["exacta", "aproximada"]
    texto_leido: str
    url: str | None


class CoberturaAlertas(Contrato):
    fuentes: list[str]
    alertas: int
    fecha_corte: str
    completa: bool


class RespuestaEscaneo(Contrato):
    veredicto: Veredicto
    lectura_incompleta: bool
    confianza_ocr: float = Field(ge=0, le=1)
    version_ocr: str
    version_lista: str
    lista_caducada: bool
    cobertura_alertas: CoberturaAlertas
    hallazgos: list[Hallazgo]
    sellos: list[Literal["informed_sport", "nsf_sport"]]
    aviso: str


class PeticionBanderas(Contrato):
    texto: str = Field(min_length=1, max_length=2000)


class Bandera(Contrato):
    codigo: str
    nivel: NivelBandera
    motivo: str


class RespuestaBanderas(Contrato):
    banderas: list[Bandera]


class Problema(Contrato):
    """RFC 9457. `detail` nunca repite la entrada."""

    type: str = "about:blank"
    title: str
    status: int
    codigo: str
