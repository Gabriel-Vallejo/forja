"""Verificador de planes ajeno al solver: recalcula todo desde el catálogo y las series de cada plan.

Uso: python3 verificar_planes.py catalogo-generador.tsv volcado.tsv [otro.tsv] [> resumen.csv]
El volcado lo escribe codigo/VolcadoPlanes.java.txt. Los planes son sintéticos. Las infracciones de topes salen por stderr
y hacen que el programa termine con error. No comprueba las limitaciones: eso se miró aparte.
"""
import csv
import sys
from collections import Counter, defaultdict
from itertools import pairwise
from pathlib import Path

INFERIOR = {"cuadriceps", "aductores", "isquiotibiales", "gluteos", "gemelos"}
META = {"pecho": 10, "dorsales": 10, "espalda_media": 10, "cuadriceps": 10, "isquiotibiales": 10, "gluteos": 10,
        "biceps": 10, "triceps": 10, "gemelos": 10, "deltoides_lateral": 6, "deltoides_posterior": 6}
BASICOS = {"sentadilla", "bisagra", "empuje_horizontal", "empuje_vertical", "traccion_horizontal", "traccion_vertical"}
CASA = {"mancuerna", "peso_corporal"}


def catalogo(ruta):
    with open(ruta, encoding="utf-8") as f:
        return {c[0]: {"patron": c[2], "zonas": set(c[3].split(",")), "axial": c[4] == "True", "cabeza": c[7] == "True",
                       "familia": c[8], "material": c[10], "compuesto": c[12] == "compuesto",
                       "lados": 2 if c[14] == "unilateral" else 1, "pri": set(filter(None, c[15].split(","))),
                       "sec": set(filter(None, c[16].split(",")))} for c in csv.reader(f, delimiter="\t")}


def volcado(ruta):
    casos = {}
    with open(ruta, encoding="utf-8") as f:
        for r in csv.reader(f, delimiter="\t", quoting=csv.QUOTE_NONE):
            if r[0] == "C":
                casos[r[1]] = {"estado": r[2], "ms": int(r[3]), "notas": r[4], "dias": defaultdict(list), "seg": {}}
            elif r[0] == "E":
                casos[r[1]]["dias"][int(r[2])].append((r[4], int(r[5])))
                casos[r[1]]["seg"][int(r[2])] = int(r[3])
            elif r[0] == "X":
                casos[r[1]] = None
    return casos


def medir(cat, caso, plan):
    _, material, forma = caso.split("|")[:3]
    dias, minutos = map(int, forma.split("x"))
    m, duros = Counter(), []
    directas, total, frecuencia, veces = Counter(), Counter(), Counter(), Counter()
    vistos, pesados = set(), {}
    for d, ejercicios in plan["dias"].items():
        familias, dia_dir, dia_tot, patrones, tipos = Counter(), Counter(), Counter(), Counter(), Counter()
        segundos = real = 0
        aproximados = set()
        for i, s in ejercicios:
            e = cat[i]
            pesado = e["compuesto"] and e["axial"]
            segundos += s * (40 * e["lados"] + 90) + 120
            real += s * (40 * e["lados"] + (180 if pesado else 120 if e["compuesto"] else 90)) + 120
            if e["compuesto"] and e["patron"] not in aproximados | {"core", "acarreo"}:
                aproximados.add(e["patron"])
                real += 180
            familias[e["familia"]] += 1
            patrones[e["patron"]] += s
            tipos[e["patron"]] += 1
            veces[i] += 1
            for x in e["pri"]:
                dia_dir[x] += s
                dia_tot[x] += s
            for x in e["sec"]:
                dia_tot[x] += s / 2
            if e["compuesto"]:
                vistos.add(e["patron"])
            if pesado:
                pesados.setdefault(d, []).append(i)
            m["core"] += s if e["patron"] == "core" else 0
            m["series"] += s
            if material == "casa" and e["material"] not in CASA:
                duros.append(f"d{d} material {i}")
            if not 2 <= s <= 5:
                duros.append(f"d{d} {i} x{s}")
        directas += dia_dir
        total += dia_tot
        for x in dia_dir:
            frecuencia[x] += 1
        m["familias"] += sum(n - 1 for n in familias.values())
        m["real_max"] = max(m["real_max"], real / 60 - minutos)
        if segundos != plan["seg"][d]:
            duros.append(f"d{d} duración {plan['seg'][d]} y no {segundos}")
        if segundos > minutos * 60:
            duros.append(f"d{d} pasa del tiempo")
        if max(dia_dir.values()) > 6 or max(dia_tot.values()) > 11:
            duros.append(f"d{d} tope por músculo")
        if any(n > 6 for p, n in patrones.items() if p not in ("core", "aislamiento_brazo", "aislamiento_hombro",
                                                              "aislamiento_pierna", "aislamiento_pecho", "acarreo")):
            duros.append(f"d{d} tope por patrón {dict(patrones)}")
        if max(tipos.values()) > 2 or sum(s for _, s in ejercicios) > 25 or len(ejercicios) > 8:
            duros.append(f"d{d} tope de sesión")
        if len(pesados.get(d, [])) > 2:
            duros.append(f"d{d} más de 2 pesados")
    if any(v > 20 for v in total.values()) or any(v > 4 for v in frecuencia.values()):
        duros.append("tope semanal")
    if len(plan["dias"]) != dias:
        duros.append(f"{len(plan['dias'])} días de {dias}")
    muerto = sorted(d for d, e in plan["dias"].items() if any(cat[i]["familia"] == "peso_muerto" for i, _ in e))
    m["muerto_3_dias"] = len(muerto) > 2
    m["muerto_seguido"] = any(b - a == 1 for a, b in pairwise(muerto))
    m["bisagra_a_diario"] = all(any(cat[i]["patron"] == "bisagra" and cat[i]["axial"] for i, _ in e) for e in plan["dias"].values())
    m["con_flexiones"] = any("push" in i.lower() and "up" in i.lower() for e in plan["dias"].values() for i, _ in e)
    m["ejercicio_3_dias"] = sum(v > 2 for v in veces.values())
    m["bajo"] = sum(total[x] < n for x, n in META.items())
    m["faltan"] = sum(max(0, n - total[x]) for x, n in META.items())
    m["frecuencia"] = sum(max(0, 2 - frecuencia[x]) for x in META)
    m["basicos"] = len(BASICOS - vistos)
    m["sin_directas"] = sum(directas[x] == 0 for x in META)
    m["optimo"] = plan["estado"] == "OPTIMAL"
    m["con_core"] = m["core"] > 0
    m["pasa_10"] = m["real_max"] > 10
    m["relajado"] = plan["notas"] != "[]"
    return m, duros


CAMPOS = ["optimo", "relajado", "series", "bajo", "faltan", "frecuencia", "basicos", "core", "con_core", "familias", "sin_directas", "pasa_10",
          "muerto_3_dias", "muerto_seguido", "bisagra_a_diario", "con_flexiones", "ejercicio_3_dias"]


def main():
    cat = catalogo(sys.argv[1])
    salida = csv.writer(sys.stdout, lineterminator="\n")
    salida.writerow(["volcado", "grupo", "planes", "sin_plan", *CAMPOS])
    fallos = 0
    for ruta in sys.argv[2:]:
        grupos = defaultdict(Counter)
        for caso, plan in volcado(ruta).items():
            grupo = grupos["|".join(caso.split("|")[:2])]
            if plan is None:
                grupo["sin_plan"] += 1
                continue
            m, duros = medir(cat, caso, plan)
            grupo["planes"] += 1
            for c in CAMPOS:
                grupo[c] += m[c]
            for x in duros:
                print(f"{ruta} {caso}: {x}", file=sys.stderr)
            fallos += len(duros)
        for g, c in grupos.items():
            salida.writerow([Path(ruta).stem, g, c["planes"], c["sin_plan"], *(f"{float(c[k]):g}" for k in CAMPOS)])
    sys.exit(1 if fallos else 0)


if __name__ == "__main__":
    main()
