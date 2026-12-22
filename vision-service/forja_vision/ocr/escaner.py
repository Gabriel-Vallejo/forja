"""Del texto leído al veredicto (ADR 0010 §4.1-4.2). Sin LLM.

Precedencia: PROHIBIDO > ALERTA_SANITARIA > PRECAUCION > NO_LEGIBLE > SIN_HALLAZGOS_EN_LISTA. La incertidumbre nunca
borra un hallazgo: con lectura mala se informan los positivos y se marca `lecturaIncompleta`.
"""

from datetime import date, datetime
from zoneinfo import ZoneInfo

from forja_vision.core.imagen import Imagen
from forja_vision.ocr import preprocesado
from forja_vision.ocr.emparejador import Coincidencia, Emparejador
from forja_vision.ocr.motor import Linea, MotorOcr
from forja_vision.ocr.normalizador import contiene_frase, normalizar
from forja_vision.ocr.sustancias import Lista
from forja_vision.schemas.contratos import CoberturaAlertas, Hallazgo, RespuestaEscaneo

CONFIANZA_MINIMA = 0.80
# La lista del BOE cambia el 1 de enero en hora peninsular.
ZONA = ZoneInfo("Europe/Madrid")
ENCABEZADOS_LISTA = ("ingredientes", "ingredients", "composicion", "por dosis", "por porcion", "ingredientes activos")
SELLOS = {
    "informed_sport": ("informed sport",),
    "nsf_sport": ("nsf certified for sport", "nsf sport", "certified for sport"),
}
AVISO = (
    "Riesgo por ingredientes declarados: solo se revisa lo que la etiqueta declara y se lee en la foto, y las clases "
    "abiertas de la lista no se detectan por nombre. Las alertas cargadas son una muestra. Un sello leído en la "
    "etiqueta no está verificado: compruébalo en la web del sello."
)
AVISO_CADUCADA = "La lista de sustancias cargada ya no está vigente: puede faltar alguna incorporación nueva. "
PROHIBIDOS = ("siempre", "en_competicion", "ciertos_deportes")


def confianza_media(lineas: list[Linea]) -> float:
    """Media ponderada por longitud del texto de cada línea."""
    total = sum(len(linea.texto) for linea in lineas)
    if not total:
        return 0.0
    return sum(linea.confianza * len(linea.texto) for linea in lineas) / total


def hay_lista(texto_normalizado: str) -> bool:
    return any(contiene_frase(texto_normalizado, e) for e in ENCABEZADOS_LISTA)


def _hallazgo(c: Coincidencia) -> Hallazgo:
    return Hallazgo(
        sustancia=c.variante.sustancia,
        categoria=c.variante.categoria,
        ambito=c.variante.ambito,
        coincidencia="exacta" if c.exacta else "aproximada",
        texto_leido=c.texto_leido,
        url=None,
    )


def _alertas(texto: str, lista: Lista) -> list[Hallazgo]:
    return [
        Hallazgo(
            sustancia=a.producto,
            categoria=f"alerta sanitaria {a.referencia}",
            ambito="alerta",
            coincidencia="exacta",
            texto_leido=a.producto_normalizado,
            url=a.url,
        )
        for a in lista.alertas
        if contiene_frase(texto, a.producto_normalizado)
    ]


def veredicto(hallazgos: list[Hallazgo], lectura_incompleta: bool) -> str:
    if any(h.coincidencia == "exacta" and h.ambito in PROHIBIDOS for h in hallazgos):
        return "PROHIBIDO"
    if any(h.coincidencia == "exacta" and h.ambito == "alerta" for h in hallazgos):
        return "ALERTA_SANITARIA"
    if hallazgos:
        return "PRECAUCION"
    return "NO_LEGIBLE" if lectura_incompleta else "SIN_HALLAZGOS_EN_LISTA"


def evaluar_texto(
    lecturas: list[list[Linea]], lista: Lista, emparejador: Emparejador, version_ocr: str, hoy: date | None = None
) -> RespuestaEscaneo:
    """Une todas las lecturas (original y procesada) y decide. Separada del OCR para probarla sin modelo."""
    texto = normalizar(" ".join(linea.texto for lectura in lecturas for linea in lectura))
    confianza = max((confianza_media(lectura) for lectura in lecturas), default=0.0)
    incompleta = confianza < CONFIANZA_MINIMA or not hay_lista(texto)
    hallazgos = [_hallazgo(c) for c in emparejador.buscar(texto)] + _alertas(texto, lista)
    caducada = (hoy or datetime.now(ZONA).date()) > lista.vigente_hasta
    sellos = [s for s, frases in SELLOS.items() if any(contiene_frase(texto, f) for f in frases)]
    return RespuestaEscaneo(
        veredicto=veredicto(hallazgos, incompleta),
        lectura_incompleta=incompleta,
        confianza_ocr=round(confianza, 4),
        version_ocr=version_ocr,
        version_lista=lista.version,
        lista_caducada=caducada,
        cobertura_alertas=CoberturaAlertas(
            fuentes=list(lista.fuentes_alertas),
            alertas=len(lista.alertas),
            fecha_corte=lista.fecha_corte,
            completa=lista.alertas_completas,
        ),
        hallazgos=hallazgos,
        sellos=sellos,
        aviso=(AVISO_CADUCADA if caducada else "") + AVISO,
    )


def escanear(imagen: Imagen, motor: MotorOcr, lista: Lista, emparejador: Emparejador) -> RespuestaEscaneo:
    procesada = preprocesado.preprocesar(imagen)
    lecturas = [motor.leer(imagen), motor.leer(procesada)]
    del procesada
    return evaluar_texto(lecturas, lista, emparejador, motor.version)
