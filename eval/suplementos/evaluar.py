"""Evaluación del escáner de suplementos.

    cd vision-service && uv run python ../eval/suplementos/evaluar.py              # emparejador + OCR real
    cd vision-service && uv run python ../eval/suplementos/evaluar.py --sin-ocr    # solo el emparejador

1) Emparejador sobre casos.json (falsos negativos conocidos y pares que no se confunden), sin OCR.
2) Etiquetas generadas con PIL y degradadas (rotación, desenfoque, ruido, contraste, JPEG), leídas con RapidOCR REAL
   en CPU. Para comprobar que no descarga nada: `unshare -rn uv run --offline python ...` (sin red).
"""

import argparse
import json
import sys
import time
from collections import Counter
from pathlib import Path

import cv2
import numpy as np
from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, str(Path(__file__).resolve().parents[1]))

from comun import guardar, proporcion  # noqa: E402

from forja_vision.ocr.emparejador import Emparejador  # noqa: E402
from forja_vision.ocr.escaner import escanear, evaluar_texto  # noqa: E402
from forja_vision.ocr.motor import Linea  # noqa: E402
from forja_vision.ocr.normalizador import normalizar  # noqa: E402
from forja_vision.ocr.sustancias import lista_por_defecto  # noqa: E402

AQUI = Path(__file__).resolve().parent
N_ETIQUETAS = 120
PROBABILIDAD_SUSTANCIA = 0.6
FUENTES = ("/usr/share/fonts/TTF/DejaVuSans.ttf", "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf")
ENCABEZADOS = ("INGREDIENTES:", "Ingredientes:", "Composición:", "INGREDIENTS:")
INOCUOS = (
    "proteína de suero de leche", "cacao desgrasado", "sucralosa", "aroma", "lecitina de soja", "goma xantana",
    "ácido cítrico", "dióxido de silicio", "estearato de magnesio", "maltodextrina", "creatina monohidrato",
    "beta-alanina", "L-citrulina malato", "taurina", "L-tirosina", "cafeína anhidra", "extracto de té verde",
    "vitamina B6", "vitamina B12", "niacina", "L-carnitina", "caseína micelar", "colágeno hidrolizado",
    "glucosamina", "extracto de pimienta negra", "ashwagandha", "maca", "ginseng", "citrato de potasio",
    "cloruro de sodio", "óxido de zinc", "vitamina D3", "fenilefrina", "teobromina", "cannabidiol", "betaína",
    "glutamina", "isomaltulosa", "inulina", "almidón de maíz", "aceite de girasol", "sal",
)
# Texto en la etiqueta → sustancia esperada (cómo aparece en envases reales; sin cantidades inventadas)
CRITICAS = (
    ("1,3-dimetilamilamina", "4-metilhexan-2-amina"), ("DMAA", "4-metilhexan-2-amina"),
    ("extracto de geranio", "4-metilhexan-2-amina"), ("DMHA", "octodrina"), ("sibutramina", "sibutramina"),
    ("higenamina", "higenamina"), ("efedrina", "efedrina"), ("ostarina", "enobosarm"), ("LGD-4033", "LGD-4033"),
    ("clembuterol", "clembuterol"), ("octopamina", "octopamina"), ("BMPEA", "2-fenilpropan-1-amina"),
    ("1,3-dimetilbutilamina", "4-metilpentan-2-amina"), ("DHEA", "prasterona"), ("meldonio", "meldonio"),
    ("sinefrina", "sinefrina"), ("sildenafilo", "sildenafilo"), ("RAD140", "RAD140"), ("MK-677", "ibutamorén"),
    ("estricnina", "estricnina"), ("furosemida", "furosemida"), ("tamoxifeno", "tamoxifeno"),
)


def evaluar_emparejador(emparejador: Emparejador) -> dict[str, object]:
    casos = json.loads((AQUI / "casos.json").read_text(encoding="utf-8"))
    lista = lista_por_defecto()

    def sustancias(texto: str) -> set[str]:
        r = evaluar_texto([[Linea(texto, 0.99)]], lista, emparejador, "eval")
        return {h.sustancia for h in r.hallazgos}

    fallidos = [c["texto"] for c in casos["falsos_negativos"] if c["sustancia"] not in sustancias(c["texto"])]
    confusiones = []
    for par in casos["pares"]:
        encontradas = sustancias(par["texto"])
        if ("*" in par["no_debe"] and encontradas) or encontradas & set(par["no_debe"]):
            confusiones.append(par["texto"])
    total = len(casos["falsos_negativos"])
    return {
        "recall_falsos_negativos": proporcion(total - len(fallidos), total),
        "confusiones_pares": len(confusiones),
        "casos": total,
        "pares": len(casos["pares"]),
        "no_encontrados": fallidos,
        "confundidos": confusiones,
    }


def fuente(tamano: int) -> ImageFont.FreeTypeFont:
    for ruta in FUENTES:
        if Path(ruta).exists():
            return ImageFont.truetype(ruta, tamano)
    return ImageFont.load_default(size=tamano)


def envolver(texto: str, caracteres: int) -> list[str]:
    lineas, actual = [], ""
    for palabra in texto.split(" "):
        if actual and len(actual) + 1 + len(palabra) > caracteres:
            lineas.append(actual)
            actual = palabra
        else:
            actual = f"{actual} {palabra}".strip()
    return [*lineas, actual]


def etiqueta(generador: np.random.Generator, i: int) -> tuple[np.ndarray, set[str]]:
    plantadas: list[tuple[str, str]] = []
    if generador.random() < PROBABILIDAD_SUSTANCIA:
        indices = generador.choice(len(CRITICAS), size=int(generador.integers(1, 3)), replace=False)
        plantadas = [CRITICAS[j] for j in indices]
    ingredientes = [str(x) for x in generador.choice(INOCUOS, size=int(generador.integers(6, 12)), replace=False)]
    for texto, _ in plantadas:
        ingredientes.insert(int(generador.integers(0, len(ingredientes) + 1)), texto)
    cuerpo = f"{ENCABEZADOS[i % len(ENCABEZADOS)]} " + ", ".join(ingredientes) + "."
    tamano = int(generador.integers(24, 34))
    letra = fuente(tamano)
    lineas = [f"Producto de prueba {i:03d}", "Complemento alimenticio", *envolver(cuerpo, 900 // (tamano // 2 + 2))]
    alto = 60 + len(lineas) * int(tamano * 1.5)
    papel = Image.new("RGB", (1000, alto), (250, 248, 240))
    dibujo = ImageDraw.Draw(papel)
    for n, linea in enumerate(lineas):
        dibujo.text((40, 30 + n * int(tamano * 1.5)), linea, fill=(20, 20, 25), font=letra)
    lienzo = Image.new("RGB", (1200, alto + 200), tuple(int(c) for c in generador.integers(40, 120, 3)))
    lienzo.paste(papel, (100, 100))
    return degradar(np.array(lienzo)[:, :, ::-1].copy(), generador), {s for _, s in plantadas}


def degradar(imagen: np.ndarray, generador: np.random.Generator) -> np.ndarray:
    alto, ancho = imagen.shape[:2]
    giro = cv2.getRotationMatrix2D((ancho / 2, alto / 2), float(generador.uniform(-8, 8)), 1.0)
    imagen = cv2.warpAffine(imagen, giro, (ancho, alto), borderMode=cv2.BORDER_REPLICATE)
    sigma = float(generador.uniform(0, 1.5))
    if sigma > 0.3:
        imagen = cv2.GaussianBlur(imagen, (0, 0), sigma)
    f = imagen.astype(np.float32)
    f = (f - 128) * float(generador.uniform(0.55, 1.0)) + 128 + float(generador.uniform(-25, 25))
    f += generador.normal(0, float(generador.uniform(0, 12)), f.shape)
    imagen = np.clip(f, 0, 255).astype(np.uint8)
    calidad = int(generador.integers(65, 95))
    return cv2.imdecode(cv2.imencode(".jpg", imagen, [cv2.IMWRITE_JPEG_QUALITY, calidad])[1], cv2.IMREAD_COLOR)


def evaluar_ocr(emparejador: Emparejador) -> tuple[dict[str, object], str]:
    from forja_vision.ocr.motor import MotorRapidOcr

    motor = MotorRapidOcr()
    lista = lista_por_defecto()
    generador = np.random.default_rng(7)
    plantadas_total = detectadas = hallazgos_total = hallazgos_ciertos = silenciosas = 0
    veredictos: Counter[str] = Counter()
    limpias_no_legibles = limpias = 0
    falsos: Counter[str] = Counter()
    tiempos = []
    for i in range(N_ETIQUETAS):
        imagen, plantadas = etiqueta(generador, i)
        inicio = time.perf_counter()
        r = escanear(imagen, motor, lista, emparejador)
        tiempos.append(time.perf_counter() - inicio)
        encontradas = {h.sustancia for h in r.hallazgos}
        veredictos[r.veredicto] += 1
        plantadas_total += len(plantadas)
        detectadas += len(plantadas & encontradas)
        hallazgos_total += len(encontradas)
        hallazgos_ciertos += len(encontradas & plantadas)
        falsos.update(normalizar(h.texto_leido) for h in r.hallazgos if h.sustancia not in plantadas)
        if plantadas and r.veredicto == "SIN_HALLAZGOS_EN_LISTA":
            silenciosas += 1
        if not plantadas:
            limpias += 1
            limpias_no_legibles += r.veredicto == "NO_LEGIBLE"
    metricas = {
        "etiquetas": N_ETIQUETAS,
        "recall_criticas": proporcion(detectadas, plantadas_total),
        "precision": proporcion(hallazgos_ciertos, hallazgos_total),
        "silenciosas": silenciosas,
        "no_legible_en_limpias": proporcion(limpias_no_legibles, limpias),
        "latencia_p50_s": round(float(np.percentile(tiempos, 50)), 2),
        "latencia_p95_s": round(float(np.percentile(tiempos, 95)), 2),
    }
    return {**metricas, "veredictos": dict(veredictos), "falsos_positivos_leidos": dict(falsos)}, motor.version


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--sin-ocr", action="store_true", help="solo el emparejador (no necesita RapidOCR)")
    args = parser.parse_args()
    emparejador = Emparejador(lista_por_defecto())
    resultado = evaluar_emparejador(emparejador)
    metricas = {k: v for k, v in resultado.items() if not isinstance(v, list)}
    guardar("emparejador", lista_por_defecto().version, metricas,
            {"no_encontrados": resultado["no_encontrados"], "confundidos": resultado["confundidos"]})
    if args.sin_ocr:
        return
    ocr, version = evaluar_ocr(emparejador)
    detalle = {k: ocr.pop(k) for k in ("veredictos", "falsos_positivos_leidos")}
    guardar("suplementos_ocr", version, ocr, detalle)


if __name__ == "__main__":
    main()
