"""Compara la energía de Forja (Mifflin-St Jeor × factor) con las ecuaciones de gasto total de NASEM 2023 (tabla 5-5).

Aritmética sobre una rejilla de perfiles sintéticos: mide la diferencia entre dos modelos, no la precisión con personas.
Uso: python3 energia.py
"""
from itertools import product
from statistics import mean

FACTORES = {"sedentaria": 1.2, "ligera": 1.375, "moderada": 1.55, "alta": 1.725, "muy_alta": 1.9}
# (constante, edad, altura cm, peso kg)
NASEM = {
    "hombre": {"inactivo": (753.07, 10.83, 6.50, 14.10), "poco activo": (581.47, 10.83, 8.30, 14.94),
               "activo": (1004.82, 10.83, 6.52, 15.91), "muy activo": (-517.88, 10.83, 15.61, 19.11)},
    "mujer": {"inactivo": (584.90, 7.01, 5.72, 11.71), "poco activo": (575.77, 7.01, 6.60, 12.14),
              "activo": (710.25, 7.01, 6.54, 12.34), "muy activo": (511.83, 7.01, 9.07, 12.56)},
}
RMSE = {"hombre": 339, "mujer": 246}
# La categoría de NASEM cuyo tramo de PAL (1,00-1,53 / 1,53-1,68 / 1,68-1,85 / 1,85-2,50) contiene el factor de Forja.
PAREJA = {"sedentaria": "inactivo", "ligera": "inactivo", "moderada": "poco activo", "alta": "activo", "muy_alta": "muy activo"}


def mifflin(sexo, edad, altura, peso):
    return 10 * peso + 6.25 * altura - 5 * edad + (5 if sexo == "hombre" else -161)


def nasem(sexo, categoria, edad, altura, peso):
    c, e, a, p = NASEM[sexo][categoria]
    return c - e * edad + a * altura + p * peso


ALTURAS = {"hombre": (165, 175, 185), "mujer": (155, 163, 172)}
print("sexo;actividad Forja;categoría NASEM;diferencia media kcal;mín;máx;media %;fuera de ±1 RMSE")
for sexo in NASEM:
    for actividad, factor in FACTORES.items():
        difs, pct = [], []
        for edad, altura, imc in product((20, 30, 40, 50, 60), ALTURAS[sexo], (20, 23, 26, 30, 35)):
            peso = imc * (altura / 100) ** 2
            forja = mifflin(sexo, edad, altura, peso) * factor
            otro = nasem(sexo, PAREJA[actividad], edad, altura, peso)
            difs.append(forja - otro)
            pct.append(100 * (forja - otro) / otro)
        fuera = sum(abs(d) > RMSE[sexo] for d in difs)
        print(f"{sexo};{actividad};{PAREJA[actividad]};{mean(difs):+.0f};{min(difs):+.0f};{max(difs):+.0f};{mean(pct):+.1f};{fuera}/{len(difs)}")
