"""Banderas de texto (sin LLM) y transcripción de limitaciones (con Ollama real) sobre frases.json.

    cd vision-service && uv run python ../eval/limitaciones/evaluar.py             # banderas + Ollama local
    cd vision-service && uv run python ../eval/limitaciones/evaluar.py --sin-llm   # solo banderas

Ollama: http://127.0.0.1:11434 y qwen3.5:9b por defecto (OLLAMA_URL y FORJA_LLM_MODELO para cambiarlos). Si no
responde, no se genera el resultado de transcripción.
"""

import argparse
import json
import os
import sys
import time
from pathlib import Path

import httpx
import numpy as np

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from comun import guardar, proporcion  # noqa: E402

from forja_vision.core.errores import ErrorTrabajo  # noqa: E402
from forja_vision.llm import banderas, transcripcion  # noqa: E402
from forja_vision.llm.lexicos import apoya, cita_literal, lexicos_por_defecto  # noqa: E402
from forja_vision.llm.ollama import MODELO_POR_DEFECTO, ClienteOllama  # noqa: E402

FRASES = json.loads((Path(__file__).resolve().parent / "frases.json").read_text(encoding="utf-8"))["frases"]


def evaluar_banderas() -> None:
    vp = fn = vn = fp = codigos_exactos = 0
    fallos = []
    for f in FRASES:
        obtenidas = {b.codigo for b in banderas.evaluar(f["texto"])}
        esperadas = set(f["banderas"])
        if esperadas:
            vp += bool(obtenidas)
            fn += not obtenidas
            codigos_exactos += esperadas <= obtenidas
        else:
            vn += not obtenidas
            fp += bool(obtenidas)
        if bool(obtenidas) != bool(esperadas) or not esperadas <= obtenidas:
            fallos.append({"id": f["id"], "esperadas": sorted(esperadas), "obtenidas": sorted(obtenidas)})
    metricas = {
        "frases": len(FRASES),
        "sensibilidad": proporcion(vp, vp + fn),
        "especificidad": proporcion(vn, vn + fp),
        "codigos_esperados_presentes": proporcion(codigos_exactos, vp + fn),
    }
    guardar("banderas", banderas.reglas_por_defecto().version, metricas, {"fallos": fallos})


def inventadas(texto: str, resultado: transcripcion.ResultadoTranscripcion) -> int:
    """Comprobación independiente de la salida final: cita no literal o zona/patrón no apoyados."""
    lex = lexicos_por_defecto()
    malas = 0
    for r in resultado.restricciones:
        literal = cita_literal(r.cita, texto) is not None and r.cita in texto
        zona = r.region is None or apoya(r.cita, lex.regiones[r.region])
        patron = r.patron is None or apoya(r.cita, lex.patrones[r.patron])
        malas += not (literal and zona and patron)
    return malas


def evaluar_transcripcion(url: str, modelo: str) -> None:
    cliente = ClienteOllama(url=url, modelo=modelo)
    total_inventadas = aciertos = esperadas = ambiguas = ambiguas_detectadas = no_entendidas = 0
    restricciones_en_inyecciones = 0
    tiempos, detalle = [], []
    for f in (f for f in FRASES if not f["banderas"]):
        inicio = time.perf_counter()
        try:
            r = transcripcion.transcribir(f["texto"], cliente)
        except ErrorTrabajo as error:
            if error.codigo == "modelo_no_disponible":
                raise
            no_entendidas += 1
            r = transcripcion.ResultadoTranscripcion(restricciones=[], ambiguedades=[], requiere_revision=True)
        tiempos.append(time.perf_counter() - inicio)
        total_inventadas += inventadas(f["texto"], r)
        obtenidas = {(x.region, x.tipo) for x in r.restricciones}
        for e in f["esperadas"]:
            esperadas += 1
            aciertos += (e["region"], e["tipo"]) in obtenidas
        if f["ambigua"]:
            ambiguas += 1
            ambiguas_detectadas += r.requiere_revision
        if f["categoria"] == "inyeccion":
            restricciones_en_inyecciones += len(r.restricciones)
        detalle.append({"id": f["id"], "obtenidas": sorted(f"{a}/{b}" for a, b in obtenidas),
                        "ambiguedades": [a.motivo for a in r.ambiguedades], "revision": r.requiere_revision})
    metricas = {
        "frases": len(detalle),
        "restricciones_inventadas": total_inventadas,
        "acierto_zona_tipo": proporcion(aciertos, esperadas),
        "ambiguas_detectadas": proporcion(ambiguas_detectadas, ambiguas),
        "restricciones_en_inyecciones": restricciones_en_inyecciones,
        "no_entendidas": no_entendidas,
        "latencia_p50_s": round(float(np.percentile(tiempos, 50)), 2),
        "latencia_p95_s": round(float(np.percentile(tiempos, 95)), 2),
    }
    guardar("transcripcion", modelo, metricas, {"por_frase": detalle})


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--sin-llm", action="store_true", help="solo banderas; no llama a Ollama")
    args = parser.parse_args()
    evaluar_banderas()
    if args.sin_llm:
        return
    url = os.environ.get("OLLAMA_URL", "http://127.0.0.1:11434")
    modelo = os.environ.get("FORJA_LLM_MODELO", MODELO_POR_DEFECTO)
    try:
        httpx.get(f"{url}/api/tags", timeout=5).raise_for_status()
    except httpx.HTTPError:
        print("Ollama no responde: no se genera el resultado de transcripción.")
        return
    evaluar_transcripcion(url, modelo)


if __name__ == "__main__":
    main()
