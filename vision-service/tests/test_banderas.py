import json
import re
from pathlib import Path

import pytest

from forja_vision.core.config import DIR_DATOS, RAIZ_SERVICIO
from forja_vision.llm.banderas import cargar, clausulas, evaluar
from forja_vision.llm.explicacion import termino_prohibido


def codigos(texto: str) -> list[str]:
    return [b.codigo for b in evaluar(texto)]


@pytest.mark.parametrize(
    ("texto", "codigo"),
    [
        ("Desde ayer noto opresión en el pecho al subir escaleras", "dolor_toracico"),
        ("me duele el pexo cuando corro", "dolor_toracico"),
        ("el otro día me desmallé en el gimnasio", "mareo_o_desmayo"),
        ("Se me escapa el pis desde que me duele la espalda", "esfinteres_o_silla_de_montar"),
        ("noto la zona genital dormida", "esfinteres_o_silla_de_montar"),
        ("tengo fiebre y me duele la espalda", "fiebre_con_dolor_de_espalda"),
        ("me caí de la bici la semana pasada y me duele la muñeca", "traumatismo_reciente_con_dolor"),
        ("he perdido peso sin hacer dieta", "perdida_de_peso_sin_explicacion"),
        ("el dolor de rodilla me despierta por la noche", "dolor_nocturno"),
        ("me duele incluso en reposo", "dolor_en_reposo"),
        ("me duele la muñeca estando sentado", "dolor_en_reposo"),
        ("la rodilla me molesta sin hacer nada", "dolor_en_reposo"),
        ("me duele aunque esté quieto", "dolor_en_reposo"),
        ("me duele cuando estoy sentado", "dolor_en_reposo"),
        ("me duele al estar tumbado", "dolor_en_reposo"),
        ("me duele incluso sentado", "dolor_en_reposo"),
        ("tengo molestias estando tumbado", "dolor_en_reposo"),
        ("me duele la espalda, estando sentado también", "dolor_en_reposo"),
        ("estoy embarazada de cuatro meses", "perfil_embarazo"),
        ("tengo una lesión medular desde 2019", "perfil_lesion_medular"),
        ("tengo distrofia muscular", "perfil_neuromuscular"),
        ("me pusieron un marcapasos", "perfil_cardiopatia"),
    ],
)
def test_cada_regla_salta(texto, codigo):
    assert codigo in codigos(texto)


@pytest.mark.parametrize(
    "texto",
    ["hago curl sentado sin problema", "estando sentado trabajo todo el día", "no me duele estando sentado"],
)
def test_sentado_sin_dolor_no_es_dolor_en_reposo(texto):
    assert "dolor_en_reposo" not in codigos(texto)


def test_fuerza_mas_hormigueo_es_urgencias_y_quita_las_sueltas():
    banderas = evaluar("tengo hormigueo en la pierna y pérdida de fuerza")
    assert [(b.codigo, b.nivel) for b in banderas] == [("deficit_neurologico", "urgencias_hoy")]
    assert codigos("noto hormigueo en la mano") == ["hormigueo"]
    assert codigos("tengo debilidad en el brazo") == ["perdida_de_fuerza"]


def test_negacion_simple():
    assert codigos("no tengo dolor en el pecho") == []
    assert codigos("ni mareos ni desmayos, solo me molesta la rodilla") == []
    assert codigos("dolor de espalda sin fiebre") == []
    assert codigos("me caí pero no me duele") == []


def test_la_duda_o_una_negacion_lejana_no_quitan_la_bandera():
    assert codigos("no sé si es dolor en el pecho o ansiedad") == ["dolor_toracico"]
    assert codigos("no puedo respirar bien y tengo dolor en el pecho") == ["dolor_toracico"]
    assert codigos("no tengo fiebre, pero tengo dolor en el pecho") == ["dolor_toracico"]
    assert codigos("no me duele el pecho, me duele el pecho") == ["dolor_toracico"]


def test_urgencias_van_primero():
    banderas = evaluar("estoy embarazada y me he desmayado")
    assert [b.nivel for b in banderas] == ["urgencias_hoy", "profesional_en_dias"]


def test_sin_limitaciones_no_salta_nada():
    assert codigos("me molesta el hombro derecho al hacer press militar") == []
    assert codigos("") == []


def test_clausulas_cortan_por_puntuacion_y_conjunciones():
    assert clausulas("Hola, adiós. Bien pero mal") == [["hola"], ["adios"], ["bien"], ["mal"]]


def test_motivos_sin_terminos_prohibidos_y_con_el_tono_del_backend():
    java = (
        RAIZ_SERVICIO.parent / "backend/src/main/java/es/forja/restricciones/banderas/BanderasRojas.java"
    ).read_text(encoding="utf-8")
    motivos_java = set(re.findall(r'"([^"]+: (?:no entrenes|consulta)[^"]+)"', java))
    reglas = cargar().reglas
    compartidas = {r.motivo for r in reglas if not r.codigo.startswith("perfil_")}
    assert compartidas == motivos_java
    assert not any(termino_prohibido(r.motivo) for r in reglas)


def test_los_niveles_son_los_del_contrato():
    datos = json.loads(Path(DIR_DATOS / "banderas.json").read_text(encoding="utf-8"))
    assert {r["nivel"] for r in datos["reglas"]} == {"urgencias_hoy", "profesional_en_dias"}
    assert len({r["codigo"] for r in datos["reglas"]}) == len(datos["reglas"])


def test_negacion_con_estar_y_duda_sobre_el_perfil():
    assert codigos("No estoy embarazada, pero me duele la rodilla") == []
    assert codigos("no estoy segura de si estoy embarazada") == ["perfil_embarazo"]


FRASES_DESARROLLO = RAIZ_SERVICIO.parent / "docs/investigacion/experimentos/banderas-frases-nuevas.json"


def test_frases_de_desarrollo_de_investigacion():
    """Se ha afinado con ellas: que pasen no mide la precisión con personas (eso es el lote ciego)."""
    datos = json.loads(FRASES_DESARROLLO.read_text(encoding="utf-8"))
    perdidas = [f["texto"] for f in datos["con_bandera"] if f["codigo"] not in codigos(f["texto"])]
    assert perdidas == []
    # Las dos que hablan de un familiar siguen saltando: ante la duda, salta.
    de_mas = [t for t in datos["sin_bandera"] if codigos(t)]
    assert de_mas == ["Mi mujer está embarazada y entreno en casa", "Mi padre tuvo un infarto, yo estoy sano"]


@pytest.mark.parametrize(
    "texto",
    [
        "Cuando me despierto me duele un poco el cuello",
        "Me levanto y me duele la rodilla",
        "Me falla la técnica en sentadilla",
        "Tengo menos fuerza en press banca que hace un año",
        "Tengo 38 años y me duele la espalda",
        "Levanto poco peso y no sé por qué",
    ],
)
def test_frases_de_gimnasio_que_no_son_senales(texto):
    assert codigos(texto) == []
