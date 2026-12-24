"""Las zonas que carga cada ejercicio, sobre el catálogo entero que se publica."""

import json

import descargar
import generar
from modelo import Ejercicio


def _catalogo() -> dict[str, Ejercicio]:
    curados, _ = generar.cargar_curado()
    registros = json.loads(descargar.asegurar().read_text(encoding="utf-8"))
    return {
        e.id_externo: e for e in generar.catalogo(registros, curados) + generar.cargar_propios()
    }


_APOYO_O_COLGADO = (
    "hanging", "plank", "push up", "pushup", "push-up", "dip", "handstand", "rollout",
    "ab roller", "muscle up", "pullup", "pull up", "chin-up", "chin up",
)  # fmt: skip


def _carga_los_brazos(e: Ejercicio) -> bool:
    nombre = e.nombre_original.lower()
    return e.por_encima_cabeza or any(t in nombre for t in _APOYO_O_COLGADO)


def test_nada_por_encima_colgado_o_en_apoyo_de_brazos_queda_sin_hombro() -> None:
    sin_hombro = sorted(
        e.id_externo
        for e in _catalogo().values()
        if _carga_los_brazos(e) and "hombro" not in e.regiones
    )

    assert sin_hombro == []


def test_zonas_revisadas_a_mano_en_los_curados() -> None:
    catalogo = _catalogo()
    esperadas = {
        "Ab_Roller": {"hombro", "codo", "muneca"},
        "Plank": {"hombro", "codo"},
        "Hanging_Leg_Raise": {"hombro", "codo", "cadera"},
        "Barbell_Curl": {"muneca"},
        "EZ-Bar_Skullcrusher": {"muneca"},
        "Barbell_Deadlift": {"rodilla"},
        "Sumo_Deadlift": {"rodilla"},
        "Trap_Bar_Deadlift": {"rodilla"},
        "Cable_Crunch": {"rodilla"},
        "Farmers_Walk": {"cadera", "rodilla"},
        "Rickshaw_Carry": {"cadera", "rodilla"},
    }

    faltan = {i: sorted(z - set(catalogo[i].regiones)) for i, z in esperadas.items()}

    assert {i: z for i, z in faltan.items() if z} == {}


def test_la_rueda_abdominal_cuenta_como_por_encima_de_la_cabeza() -> None:
    # Al estirarse, los brazos pasan por encima de la cabeza (convención de curado.yaml).
    assert _catalogo()["Ab_Roller"].por_encima_cabeza
