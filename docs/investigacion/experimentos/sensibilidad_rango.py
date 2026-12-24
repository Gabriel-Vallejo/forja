"""Cuánto cambia el rango de Forja por el error de estimar el 1RM. Aritmética con las tablas públicas del repo.

No usa datos de usuarios. Uso: python3 docs/investigacion/experimentos/sensibilidad_rango.py
"""
import re
from collections import defaultdict
from pathlib import Path

RAIZ = Path(__file__).resolve().parents[3]
SQL = RAIZ / "backend/src/main/resources/db/migration/R__estandares_fuerza.sql"
FILA = re.compile(r"\('(\w+)','(\w+)','(\w+)',([\d.]+),([\d.]+|NULL),(\d+),(-?[\d.]+),(\d+)\)")
# Los mismos cortes que TOPS en frontend/src/datos/ejemplo.ts.
TOPS = [100, 92, 85, 78, 72, 66, 60, 55, 50, 45, 40, 35, 30, 26, 22, 19, 16, 13, 10, 8, 6, 5, 4, 3, 1]
ERRORES = {"±5 %": 0.05, "±10 %": 0.10, "1 repetición con Epley": 1 / 30}


def escalon(kg, cortes):
    top = max(1, 100 - sum(c <= kg for c in cortes))
    return max(i for i, t in enumerate(TOPS) if t >= top)


tablas = defaultdict(list)
for lev, metrica, sexo, desde, hasta, _p, kg, _n in FILA.findall(SQL.read_text(encoding="utf-8")):
    if metrica == "kg_1rm":
        tablas[lev, sexo, float(desde)].append(float(kg))

print(f"{len(tablas)} tablas de sentadilla, banca y peso muerto; marcas en los percentiles 10 a 90")
for nombre, error in ERRORES.items():
    saltos = []
    for cortes in tablas.values():
        assert len(cortes) == 99
        for kg in cortes[9:90]:
            bajo = kg if nombre.startswith("1 ") else kg * (1 - error)
            saltos.append(escalon(kg * (1 + error), cortes) - escalon(bajo, cortes))
    saltos.sort()
    print(f"{nombre}: mediana {saltos[len(saltos) // 2]} escalones de {len(TOPS)}, "
          f"p90 {saltos[int(len(saltos) * 0.9)]}, sin cambio {100 * saltos.count(0) / len(saltos):.0f} %")
