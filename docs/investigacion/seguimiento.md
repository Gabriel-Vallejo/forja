# Seguimiento de las mejoras aplicadas

Mide si los arreglos hacen lo que se propuso en [mejoras-propuestas.md](mejoras-propuestas.md). Datos sintéticos: comprueban el código, no el resultado en personas.

| Medición | Commit | Antes | Meta | Después | ¿Cumple? |
|---|---|---|---|---|---|
| I-01 · Isquios, gimnasio | `2d54ed2` (PR 6) | 15 de 15 planes por debajo de 10 series | 1 de 15 como mucho | **1 de 15** | Sí |
| I-02 · Descarga, compuesto de 80 kg, progresando 1 %/sem | `a2827f0` (PR 6) | 100 % | En torno al 1 % | **1 %** | Sí |
| I-02 · Descarga, compuesto de 80 kg, perdiendo 1 %/sem | `a2827f0` | 100 % | 100 % | **100 %** | Sí |
| I-02 · Descarga, aislamiento de 30 kg, perdiendo 1 %/sem | `a2827f0` | 100 % | 100 % | **83 %** | **No** |
| I-03 · Gasto energético, sedentaria | `e3e436c` (PR 6) | −21 % frente a NASEM 2023 | Menos del 10 % de diferencia | **0 %** | Sí |
| I-04 · Señales de alarma, lote ciego | Sin commit | 21 de 44; 2 falsas alarmas de 20 | 40 de 44; 2 de 20 como mucho | — | Pendiente |

Medido el 2026-12-22 sobre la rama del PR 6, **sin fusionar** en ese momento: I-01 e I-02 en `a2827f0`, I-03 en `489d9f8`, que incluye `e3e436c`.

## I-01 · Isquios

| Media por semana | Gimnasio, antes | Gimnasio, después | Casa, antes | Casa, después |
|---|---|---|---|---|
| Series de isquios que cuenta Forja | 12,8 | 12,1 | 10,6 | 8,2 |
| Series reales | 6,3 | **12,1** | 5,1 | **8,2** |
| Planes por debajo de 10 | 15 de 15 | **1 de 15** | 15 de 15 | **8 de 15** |
| Series de cuádriceps | 12,5 | 12,5 | 11,1 | **8,3** |

Forja cuenta ya lo mismo que trabaja el músculo. El plan de gimnasio que no llega es el de 2 días y 60 minutos, con 9,5 series. El coste en casa es el que se avisó al aprobarlo, y sigue pendiente de INV-17.

## I-02 · Aviso de descarga

Porcentaje de casos con alguna descarga en 12 semanas, con un 2,5 % de ruido diario:

| Ejercicio | Progresa 1 %/sem | 0,5 %/sem | Estancado | Pierde 1 %/sem |
|---|---|---|---|---|
| Compuesto, 80 kg | 1 % | 6 % | 42 % | 100 % |
| Aislamiento, 30 kg | 1 % | 0 % | 0 % | 83 % |
| Aislamiento ligero, 10 kg con saltos de 5 | 1 % | — | 0 % | 83 % |

- **El aviso falso desaparece**, también con ruido del 1 y del 4,2 % (3 % como máximo).
- **En aislamientos detecta peor.** Con más ruido (4,2 %) baja al 60 % en quien pierde un 1 % semanal. Una causa probable: las series por encima de 12 repeticiones, ya con el RIR sumado, no cuentan, y un aislamiento se trabaja a 10-15. No he aislado esa causa. Con pérdidas del 2 % semanal en el aislamiento ligero salta en el 100 %.
- **Quien se estanca en un aislamiento casi nunca recibe el aviso.** Es consecuencia de la regla aprobada, no un fallo del código.
- El cambio de INV-03 (no subir de peso si el salto no cabe) no altera estos resultados.

**Recomendación:** dejar la regla como está, que era provisional, y revisarla con registros reales antes de afinar los aislamientos.

## I-03 · Gasto energético

Se volcó lo que devuelve el código real en 1.125 casos: 75 perfiles por cada opción de sexo y nivel de actividad.

- **Coincide con las ecuaciones de NASEM 2023** en todos: la diferencia máxima es de 0,5 kcal, por redondeo. El rango también (±339 kcal en hombres, ±246 en mujeres).
- **Eso solo prueba que están bien copiadas,** porque el código usa ya esas mismas ecuaciones. Como control aparte, dividí el gasto entre el metabolismo en reposo de Mifflin: en «Poco o nada activa» sale entre 1,42 y 1,63, dentro del 1,40-1,69 que FAO da a un estilo de vida sedentario. Antes era 1,2.
- El gasto sube siempre con la actividad en esos perfiles, y el mínimo del rango nunca baja del metabolismo en reposo.

**Dos cosas que afinar:**

1. **El rango promete más de lo que da.** Es ±1 error típico: si los errores siguen una distribución normal, cubre a unas dos de cada tres personas. La app dice «Entre 2607 y 3285 kcal» sin avisar. El intervalo del 95 % sería casi el doble de ancho (unas ±660 kcal en hombres y ±480 en mujeres). Propongo mantener el rango y añadir: «Aproximadamente una de cada tres personas queda fuera».
2. **En hombres de 150 cm o menos, «Muy alta» puede dar menos que «Alta».** Con 120 cm y 36 kg la diferencia llega a unas 300 kcal. Viene de las ecuaciones, no de un error al copiarlas, y la API acepta desde 120 cm. Propongo no dejar que un nivel dé menos que el anterior.

## Límites
- La descarga usa las mismas semillas que la simulación inicial. El resultado coincide con lo previsto: confirma que el código aplica la regla simulada, no es una prueba independiente de que la regla sea buena.
- Los isquios coinciden al decimal con la predicción por la misma razón: mismo catálogo corregido y solver determinista.
- Solo se han ejecutado estos experimentos y `CalculoObjetivosTest`, no la suite del backend con MySQL.

## Cómo repetirlo
En la rama del PR 6, según [experimentos/README.md](experimentos/README.md). Datos: [isquios-seguimiento.csv](experimentos/isquios-seguimiento.csv), [descarga-seguimiento.csv](experimentos/descarga-seguimiento.csv) y [gasto-seguimiento.csv](experimentos/gasto-seguimiento.csv).
