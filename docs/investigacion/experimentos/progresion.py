"""Con qué carga el salto fijo del material deja a la persona por debajo del mínimo de repeticiones.

Aritmética con la fórmula de Epley, no datos de personas. La descarga se simula con el código real de Forja:
codigo/ExperimentoDescargaTest.java.txt.
Uso: python3 progresion.py
"""

def rm(uno, carga):  # repeticiones al fallo según Epley
    return 30 * (uno / carga - 1)


print("== Carga mínima para que el salto no deje por debajo del rango")
for nombre, salto, minimo, maximo, rir in (("aislado polea/máquina", 5, 10, 15, 1), ("aislado mancuerna", 2, 10, 15, 1),
                                           ("aislado polea a 2,5", 2.5, 10, 15, 1), ("compuesto polea/máquina", 5, 6, 10, 2),
                                           ("compuesto barra", 2.5, 6, 10, 2), ("compuesto mancuerna", 2, 6, 10, 2)):
    carga = 1.0
    while rm(carga * (1 + (maximo + rir) / 30), carga + salto) - rir < minimo:
        carga += 0.5
    print(f"{nombre}: +{salto} kg cabe desde {carga} kg (salto del {100 * salto / carga:.0f} %)")
for c in (5, 7.5, 10, 15, 20, 30, 40):
    r = rm(c * (1 + 16 / 30), c + 5) - 1
    print(f"  aislado en polea a {c} kg: +5 kg = +{500 / c:.0f} %, esperables {max(0, r):.1f} repeticiones de 10-15")
