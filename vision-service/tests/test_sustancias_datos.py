"""Los datos versionados cuadran con el BOE y con el ADR 0010."""

import json

import pytest

from forja_vision.core.config import DIR_DATOS
from forja_vision.ocr.normalizador import contiene_frase, normalizar
from forja_vision.ocr.sustancias import cargar

BOE = normalizar((DIR_DATOS / "boe-2026-26479.txt").read_text(encoding="utf-8"))
DATOS = json.loads((DIR_DATOS / "sustancias.json").read_text(encoding="utf-8"))
SEGUIMIENTO = ["bupropión", "cafeína", "fenilefrina", "fenilpropanolamina", "nicotina", "pipradrol", "sinefrina"]


def test_cada_nombre_boe_aparece_literalmente_en_el_texto_del_boe():
    faltan = [v.texto for v in cargar().variantes if v.origen == "boe" and not contiene_frase(BOE, v.texto)]
    assert faltan == []


def test_cubre_todas_las_secciones_del_boe():
    codigos = {c["codigo"] for c in DATOS["categorias"]}
    assert {"S0", "S1", "S2", "S3", "S4", "S5", "S6", "S7", "S8", "S9", "P1"} <= codigos


@pytest.mark.parametrize(
    "nombre",
    [
        "imlunestrant",
        "seladelpar",
        "SLU-PP-332",
        "SLU-PP-915",
        "eplerenona",
        "finerenona",
        "Δ8-THC",
        "Δ10-THC",
        "HHC",
        "AB-FUBINACA",
        "5F-ADB",
        "gonadotropina coriónica",
        "gonadotrofina coriónica",
    ],
)
def test_reconoce_lo_nuevo_de_la_lista_de_2027_y_la_grafia_anterior(nombre: str) -> None:
    assert normalizar(nombre) in {v.texto for v in cargar().variantes}


@pytest.mark.parametrize(
    ("escrito", "sustancia"),
    [
        ("1,3-dimethylpentylamine", "4-metilhexan-2-amina"),
        ("2-amino-6-methylheptane", "octodrina"),
        ("1,5-dimethylhexylamine", "octodrina"),
        ("AMP citrate", "4-metilpentan-2-amina"),
        ("methylsynephrine", "oxilofrina"),
        ("norcoclaurine", "higenamina"),
        ("demethylcoclaurine", "higenamina"),
        ("hydrochlorothiazide", "hidroclorotiazida"),
        ("bitter orange extract", "sinefrina"),
        ("Acacia rigidula", "botánico asociado a estimulantes"),
        ("Pelargonium graveolens", "botánico asociado a estimulantes"),
        ("Nandina domestica", "botánico asociado a estimulantes"),
        ("Sida cordifolia", "botánico asociado a estimulantes"),
    ],
)
def test_reconoce_como_se_escribe_en_una_etiqueta(escrito: str, sustancia: str) -> None:
    halladas = {v.sustancia for v in cargar().variantes if contiene_frase(normalizar(escrito), v.texto)}
    assert sustancia in halladas


def test_un_botanico_solo_pide_precaucion() -> None:
    ambitos = {v.ambito for v in cargar().variantes if v.sustancia == "botánico asociado a estimulantes"}
    assert ambitos == {"vigilancia"}


def test_ambitos_por_seccion():
    ambitos = {c["codigo"]: c["ambito"] for c in DATOS["categorias"]}
    assert {ambitos[s] for s in ("S0", "S1", "S2", "S3", "S4", "S5")} == {"siempre"}
    assert {ambitos[s] for s in ("S6", "S7", "S8", "S9")} == {"en_competicion"}
    assert ambitos["P1"] == "ciertos_deportes"


def test_el_programa_de_seguimiento_no_esta_prohibido_y_solo_la_sinefrina_vigila():
    lista = cargar()
    prohibidas = {v.texto for v in lista.variantes if v.ambito in ("siempre", "en_competicion", "ciertos_deportes")}
    for nombre in SEGUIMIENTO:
        assert normalizar(nombre) not in prohibidas
    vigiladas = {v.sustancia for v in lista.variantes if v.ambito == "vigilancia"}
    assert vigiladas == {"sinefrina", "mezcla patentada", "botánico asociado a estimulantes"}
    assert {normalizar(n) for n in SEGUIMIENTO if n != "sinefrina"} <= lista.inocuas


def test_las_excepciones_del_boe_son_inocuas():
    inocuas = cargar().inocuas
    for nombre in ("cannabidiol", "drospirenona", "pamabrom", "clonidina", "felipresina"):
        assert normalizar(nombre) in inocuas


def test_los_sinonimos_propios_estan_marcados():
    propios = {v.texto for v in cargar().variantes if v.origen == "propio"}
    for nombre in ("dmaa", "extracto de geranio", "ostarine", "mk 2866", "cardarine", "dmha"):
        assert nombre in propios


def test_alertas_son_exactamente_las_tres_verificadas():
    alertas = json.loads((DIR_DATOS / "alertas.json").read_text(encoding="utf-8"))
    assert alertas["fechaCorte"] == "2026-11-28"
    assert alertas["completa"] is False
    assert alertas["fuentes"] == ["AESAN"]
    assert {(a["referencia"], a["producto"], a["fecha"], a["url"]) for a in alertas["alertas"]} == {
        ("ES2026/147", "Royal Honey", "2026-03-23", "https://www.aesan.gob.es/alertas/2026_20"),
        ("ES2026/293", "Potent Plus", "2026-05-21", "https://www.aesan.gob.es/alertas/2026_39"),
        (
            "ES2026/292",
            "Pro V male sexual performance enhancer",
            "2026-05-21",
            "https://www.aesan.gob.es/alertas/2026_40",
        ),
    }
