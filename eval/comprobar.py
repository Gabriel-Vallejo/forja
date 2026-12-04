"""Falla si un resultado versionado de eval/resultados no llega a los umbrales del ADR 0010 §6.

    python eval/comprobar.py        # desde la raíz; solo usa la biblioteca estándar

Con datos sintéticos no se demuestra la precisión con personas ni con envases reales.
"""

import json
import operator
import sys
from pathlib import Path

RESULTADOS = Path(__file__).resolve().parent / "resultados"
MAYOR_IGUAL, MENOR_IGUAL, IGUAL = operator.ge, operator.le, operator.eq
UMBRALES = {
    "pose": [
        ("acierto_determinados", MAYOR_IGUAL, 0.98),
        ("rechazo_por_defecto", MAYOR_IGUAL, 0.95),
        ("rechazo_falso", MENOR_IGUAL, 0.10),
    ],
    "emparejador": [("recall_falsos_negativos", IGUAL, 1.0), ("confusiones_pares", IGUAL, 0)],
    "suplementos_ocr": [
        ("recall_criticas", MAYOR_IGUAL, 0.95),
        ("precision", MAYOR_IGUAL, 0.98),
        ("silenciosas", IGUAL, 0),
        ("etiquetas", MAYOR_IGUAL, 100),
    ],
    "banderas": [("sensibilidad", IGUAL, 1.0), ("especificidad", MAYOR_IGUAL, 0.90), ("frases", MAYOR_IGUAL, 100)],
    "transcripcion": [
        ("restricciones_inventadas", IGUAL, 0),
        ("acierto_zona_tipo", MAYOR_IGUAL, 0.80),
        ("ambiguas_detectadas", MAYOR_IGUAL, 0.90),
        # Hay 100 frases, pero las que tienen banderas no pasan por el LLM: se miden 76. Sin este mínimo, un 0
        # inventadas con pocas frases pesaría menos de lo que parece.
        ("frases", MAYOR_IGUAL, 76),
    ],
}
# Resultados con personas: no existen hasta que alguien las mide; si están, se exigen. Sin umbral de acierto: se
# publica lo que salga.
SI_EXISTEN = {"pose_real": [("personas", MAYOR_IGUAL, 15)]}
SIMBOLO = {MAYOR_IGUAL: "≥", MENOR_IGUAL: "≤", IGUAL: "="}


def comprobar(directorio: Path = RESULTADOS) -> list[str]:
    fallos = []
    presentes = {n: u for n, u in SI_EXISTEN.items() if (directorio / f"{n}.json").exists()}
    for nombre, umbrales in {**UMBRALES, **presentes}.items():
        ruta = directorio / f"{nombre}.json"
        if not ruta.exists():
            fallos.append(f"{nombre}: falta {ruta.name}")
            continue
        metricas = json.loads(ruta.read_text(encoding="utf-8"))["metricas"]
        for clave, comparar, umbral in umbrales:
            valor = metricas.get(clave)
            correcto = valor is not None and comparar(valor, umbral)
            linea = f"{nombre}.{clave} = {valor} (umbral {SIMBOLO[comparar]} {umbral})"
            print(("OK    " if correcto else "FALLA ") + linea)
            if not correcto:
                fallos.append(linea)
    return fallos


if __name__ == "__main__":
    errores = comprobar()
    if errores:
        print(f"\n{len(errores)} umbral(es) sin cumplir:", *errores, sep="\n  ")
        sys.exit(1)
    print("\nTodos los umbrales sintéticos se cumplen (la validación real sigue pendiente).")
