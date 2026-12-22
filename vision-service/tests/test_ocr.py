from datetime import date

import numpy as np
import pytest

from forja_vision.ocr import preprocesado
from forja_vision.ocr.emparejador import Emparejador, ediciones_permitidas
from forja_vision.ocr.escaner import AVISO, confianza_media, escanear, evaluar_texto, veredicto
from forja_vision.ocr.motor import Linea
from forja_vision.ocr.normalizador import normalizar
from forja_vision.ocr.sustancias import lista_por_defecto
from forja_vision.schemas.contratos import Hallazgo
from tests.conftest import MotorFalso, imagen_nitida

LISTA = lista_por_defecto()
EMPAREJADOR = Emparejador(LISTA)


def buscar(texto: str) -> dict[str, bool]:
    return {c.variante.sustancia: c.exacta for c in EMPAREJADOR.buscar(normalizar(texto))}


def test_la_lista_caducada_se_dice_y_la_vigente_no() -> None:
    lectura = [[Linea("Ingredientes: agua", 0.95)]]

    antes = evaluar_texto(lectura, LISTA, EMPAREJADOR, "v", hoy=date(2027, 12, 31))
    despues = evaluar_texto(lectura, LISTA, EMPAREJADOR, "v", hoy=date(2028, 1, 1))

    assert not antes.lista_caducada
    assert despues.lista_caducada


def escaneo(*textos: str, confianza: float = 0.95):
    return evaluar_texto([[Linea(t, confianza) for t in textos]], LISTA, EMPAREJADOR, "v")


@pytest.mark.parametrize(("longitud", "ediciones"), [(4, 0), (5, 0), (6, 1), (8, 1), (9, 2), (20, 2)])
def test_ediciones_por_longitud(longitud, ediciones):
    assert ediciones_permitidas(longitud) == ediciones


@pytest.mark.parametrize(
    ("texto", "sustancia"),
    [
        ("1,3-DMAA", "4-metilhexan-2-amina"),
        ("1.3 dmaa", "4-metilhexan-2-amina"),
        ("LGD 4033", "LGD-4033"),
        ("lgd4033", "LGD-4033"),
        ("Ostarina", "enobosarm"),
        ("MK-677", "ibutamorén"),
        ("DMHA", "octodrina"),
        ("extracto de geranio", "4-metilhexan-2-amina"),
        ("β-metilfeniletil-amina", "2-fenilpropan-1-amina"),
    ],
)
def test_coincidencias_exactas_y_sin_espacios(texto, sustancia):
    assert buscar(texto) == {sustancia: True}


def test_aproximadas_segun_longitud():
    assert buscar("sibutramlna") == {"sibutramina": False}  # 11 letras, una errata
    assert buscar("LGD-4O33") == {"LGD-4033": False}  # O por 0
    # 8 letras, una errata; «mefedrona» (9) admite dos: ante la duda, se avisan las dos
    assert buscar("efedrlna") == {"efedrina": False, "mefedrona": False}
    assert buscar("thx") == {}  # 3 letras: solo exacta


def test_palabra_completa_y_pares_que_no_se_confunden():
    assert buscar("epitestosterona") == {"epitestosterona": True}
    assert buscar("pseudoefedrina") == {"pseudoefedrina": True}
    assert buscar("metilsinefrina") == {"oxilofrina": True}
    assert buscar("1,3-dimetilbutilamina") == {"4-metilpentan-2-amina": True}
    inocuas = ("fenilefrina", "cafeína", "cannabidiol", "caseína", "creatina", "L-carnitina", "germanio", "inulina")
    for inocua in inocuas:
        assert buscar(inocua) == {}, inocua


def test_nombre_partido_entre_lineas():
    assert buscar("1,3-dimetil- amilamina") == {"4-metilhexan-2-amina": True}


def test_exacta_gana_a_aproximada_de_la_misma_sustancia():
    assert buscar("sibutramina y sibutramlna") == {"sibutramina": True}


def _h(ambito: str, coincidencia: str = "exacta") -> Hallazgo:
    return Hallazgo(sustancia="x", categoria="c", ambito=ambito, coincidencia=coincidencia, texto_leido="x", url=None)


def test_precedencia_de_veredictos():
    assert veredicto([_h("alerta"), _h("en_competicion")], False) == "PROHIBIDO"
    assert veredicto([_h("alerta"), _h("vigilancia")], False) == "ALERTA_SANITARIA"
    assert veredicto([_h("siempre", "aproximada")], True) == "PRECAUCION"
    assert veredicto([_h("alerta", "aproximada")], False) == "PRECAUCION"
    assert veredicto([], True) == "NO_LEGIBLE"
    assert veredicto([], False) == "SIN_HALLAZGOS_EN_LISTA"


def test_la_incertidumbre_nunca_borra_un_hallazgo():
    r = escaneo("Ingredientes: proteína, sibutramina", confianza=0.3)
    assert r.veredicto == "PROHIBIDO" and r.lectura_incompleta is True
    r = escaneo("proteína, sibutramlna", confianza=0.3)
    assert r.veredicto == "PRECAUCION"


def test_sin_lista_de_ingredientes_o_baja_confianza_es_no_legible():
    assert escaneo("proteína de suero, cacao").veredicto == "NO_LEGIBLE"
    assert escaneo("Ingredientes: proteína de suero", confianza=0.5).veredicto == "NO_LEGIBLE"
    r = escaneo("Ingredientes: proteína de suero, cacao, cafeína, fenilefrina")
    assert r.veredicto == "SIN_HALLAZGOS_EN_LISTA" and r.hallazgos == []


def test_alertas_y_sildenafilo():
    r = escaneo("ROYAL HONEY", "Ingredientes: miel")
    assert r.veredicto == "ALERTA_SANITARIA"
    assert r.hallazgos[0].url == "https://www.aesan.gob.es/alertas/2026_20"
    assert escaneo("Ingredientes: maca, sildenafilo").veredicto == "ALERTA_SANITARIA"


def test_sinefrina_y_mezcla_patentada_dan_precaucion():
    assert escaneo("Ingredientes: sinefrina 20 mg").veredicto == "PRECAUCION"
    assert escaneo("Ingredientes: mezcla patentada 500 mg").veredicto == "PRECAUCION"


def test_respuesta_lleva_cobertura_aviso_y_sellos():
    r = escaneo("Ingredientes: proteína. Informed Sport. NSF Certified for Sport")
    assert r.cobertura_alertas.alertas == 3 and r.cobertura_alertas.completa is False
    assert r.cobertura_alertas.fecha_corte == "2026-11-28"
    assert r.sellos == ["informed_sport", "nsf_sport"]
    assert "riesgo por ingredientes declarados" in r.aviso.lower()
    assert "libre de dopaje" not in AVISO.lower()


def test_confianza_media_ponderada():
    assert confianza_media([]) == 0.0
    assert confianza_media([Linea("aaaa", 1.0), Linea("aaaa", 0.5)]) == pytest.approx(0.75)


def test_escanear_une_la_lectura_original_y_la_procesada():
    motor = MotorFalso([Linea("Ingredientes: clembuterol", 0.9)])
    r = escanear(imagen_nitida(), motor, LISTA, EMPAREJADOR)
    assert r.veredicto == "PROHIBIDO" and r.version_ocr == "motor-falso"


def test_preprocesado_endereza_y_recorta():
    gris = np.full((400, 600), 200, np.uint8)
    gris[100:300, 100:500] = 255
    for y in range(140, 280, 20):
        gris[y : y + 6, 130:470] = 0
    recorte = preprocesado.recortar_etiqueta(gris)
    assert recorte.shape[0] < 400 and recorte.shape[1] < 600
    assert preprocesado.angulo_texto(np.full((50, 50), 255, np.uint8)) == 0.0
    import cv2

    girada = cv2.warpAffine(gris, cv2.getRotationMatrix2D((300, 200), 8, 1.0), (600, 400), borderValue=(200,))
    assert abs(preprocesado.angulo_texto(girada)) > 1
    assert preprocesado.enderezar(girada).shape == girada.shape
    assert preprocesado.preprocesar(imagen_nitida()).ndim == 3


@pytest.mark.parametrize("texto", ["inulina 5", "inulina 5 g", "5 g inulina", "Inulina (fibra) 3"])
def test_una_palabra_inocua_con_un_numero_no_se_empareja_con_insulina(texto):
    assert buscar(texto) == {}


def test_el_motor_fija_un_hilo_de_onnxruntime(monkeypatch):
    # Caso real (2026-12-05): con 1 vCPU y los núcleos del nodo a la vista, onnxruntime abría un hilo por núcleo y
    # cada lectura tardaba 42-46 s; con un hilo, unos 6 s.
    import rapidocr

    from forja_vision.ocr.motor import MotorRapidOcr

    recibidos = {}
    monkeypatch.setattr(rapidocr, "RapidOCR", lambda params: recibidos.update(params))

    MotorRapidOcr()

    assert recibidos["EngineConfig.onnxruntime.intra_op_num_threads"] == 1
    assert recibidos["EngineConfig.onnxruntime.inter_op_num_threads"] == 1
