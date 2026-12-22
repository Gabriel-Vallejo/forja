"""Mide las banderas rojas de texto libre con un lote de frases y escribe SOLO totales: nunca las frases ni cuáles fallan.

Uso, desde vision-service/: python3 lote_ciego.py <lote.json> <lexico.json> [<lexico.json>...]
"""
import json
import sys
from collections import Counter
from math import sqrt
from pathlib import Path

sys.path.insert(0, str(Path.cwd()))
from forja_vision.llm.banderas import cargar, evaluar  # noqa: E402


def wilson(k, n, z=1.96):
    p, d = k / n, 1 + z * z / n
    centro, ancho = p + z * z / 2 / n, z * sqrt(p * (1 - p) / n + z * z / 4 / n / n)
    return f"{k}/{n} = {100 * k / n:.0f} % (IC 95 %: {100 * (centro - ancho) / d:.0f}-{100 * (centro + ancho) / d:.0f})"


lote = json.loads(Path(sys.argv[1]).read_text(encoding="utf-8"))
for ruta in sys.argv[2:]:
    reglas = cargar(Path(ruta))
    salidas = [(f["codigo"], [b.codigo for b in evaluar(f["texto"], reglas)]) for f in lote["con_bandera"]]
    falsas = sum(bool(evaluar(t, reglas)) for t in lote["sin_bandera"])
    print("léxico", reglas.version)
    print("  señal correcta:", wilson(sum(c in s for c, s in salidas), len(salidas)))
    print("  alguna señal:  ", wilson(sum(bool(s) for _, s in salidas), len(salidas)))
    print("  falsas alarmas:", wilson(falsas, len(lote["sin_bandera"])))
    total, bien = Counter(c for c, _ in salidas), Counter(c for c, s in salidas if c in s)
    print("  por señal:", ", ".join(f"{c} {bien[c]}/{n}" for c, n in sorted(total.items())))
