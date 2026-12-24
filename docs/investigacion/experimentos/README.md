# Experimentos

Comprobaciones hechas el 2026-12-22 sobre el código de `main` (f19e892). Todo es sintético: no hay datos de personas, fotos ni etiquetas reales. Sirven para comparar reglas entre sí, no para decir cómo le irá a nadie.

| Archivo | Qué mide | Cómo repetirlo |
|---|---|---|
| `energia.py` | Gasto de Forja (Mifflin × factor) frente a las ecuaciones de NASEM 2023, 75 perfiles por celda | `python3 energia.py` |
| `progresion.py` | Desde qué carga cabe cada salto de peso | `python3 progresion.py` |
| `isquios-60-rutinas.csv` | 30 configuraciones con el catálogo actual y con el corregido | `codigo/ExperimentoIsquiosTest.java.txt` |
| `arreglos-rutinas.csv` | 20 configuraciones con curl nórdico, con y sin descansos por tipo dentro del solver | `codigo/ExperimentoArreglosTest.java.txt` y el `.diff` |
| `descarga-simulada.csv` | Avisos de descarga con la `MaquinaProgresion` real y un deportista simulado, 400 casos por fila | `codigo/ExperimentoDescargaTest.java.txt` y el `.diff` |
| `isquios-seguimiento.csv`, `descarga-seguimiento.csv` | Lo mismo tras los arreglos del PR 6, ver [seguimiento.md](../seguimiento.md) | Los `.seguimiento.java.txt`, con `catalogo-pr6.tsv` y sin aplicar el `.diff` |
| `palancas-femur.csv` | 20 planes con y sin la regla de fémur y torso (INV-13) | `codigo/ExperimentoPalancasTest.java.txt`, con `catalogo-pr6.tsv` y sin el `.diff`; `resto` elige 45 o 60 min |
| `gasto-seguimiento.csv` | Gasto que devuelve el código del PR 6 en 1.125 casos | `codigo/ExperimentoGastoTest.java.txt` |
| `banderas-frases-nuevas.json` | 50 frases con señal de alarma y 25 sin ella, escritas sin leer el léxico | `POST` a las reglas de `vision-service` |
| `suplementos-nombres-nuevos.json` | Nombres comerciales y sinónimos que puede traer una etiqueta | Emparejador de `vision-service` |
| `generador-diciembre.csv` | 17 variantes del solver sobre la matriz de 30 configuraciones, código `d646bab` | `codigo/ExperimentoGenerador.java.txt` y `codigo/parametros-generador-diciembre.diff`, con `catalogo-generador.tsv` |
| `planes-diciembre.csv` | De 228 a 496 planes por grupo en `d646bab`, `33e5702`, `61fd943`, `52aa308` y `12ff5ba`, recalculados fuera del solver | `codigo/VolcadoPlanes.java.txt` y `python3 verificar_planes.py catalogo-generador.tsv <volcados>`; para `12ff5ba`, `catalogo-generador-12ff5ba.tsv`, con las zonas de `R__catalogo_semilla.sql` |
| `planes-tipos-ed4d5c9.csv` | 690 casos con cada tipo de rutina en `ed4d5c9` | El mismo volcado con `-Dtipos=true` y `catalogo-generador-12ff5ba.tsv` (el catálogo no ha cambiado). El programa termina con error por los 14 días de full body de la sección 15 |
| `planes-tipos-68bdc8a.csv` | 740 casos con cada tipo de rutina en `68bdc8a`, tras el PR 88 | Igual que el anterior, sin infracciones |
| `sensibilidad_rango.py` | Cuánto cambia el rango por el error del 1RM estimado | `python3 sensibilidad_rango.py` |

**Para los de Java:** copia el `.java.txt` como `.java` en `backend/src/test/java/` dentro del paquete que declara, aplica `codigo/parametros-de-experimento.diff` y lanza `./mvnw test -Dtest=<clase>`. Leen `/tmp/catalogo.tsv`: copia ahí `catalogo.tsv`, exportado de `database/catalogo/curado.yaml` (el orden de las columnas está en `leer()`). Van como `.txt` para que el CI no los ejecute: tardan varios minutos.

`ExperimentoGenerador` es un programa con `main`, no un test: cópialo como `ExpMain.java` en el paquete que declara, compila con `./mvnw test-compile` y lánzalo con el classpath de test. Cada variante se elige con las propiedades `exp.*` que lee el `.diff`. `VolcadoPlanes` va igual, como `DumpMain.java`, sin `.diff` y con el archivo de salida como argumento. En `d646bab`, `EjercicioCandidato` tenía un parámetro menos (los músculos primarios): quítalo para compilar.

**Límite:** el solver tiene tiempo máximo. Casi todos los planes salen `FEASIBLE`, no `OPTIMAL`, así que no son los mejores posibles. El límite y la semilla son deterministas: repetir con el mismo catálogo dio las mismas medias. Un cambio pequeño en el catálogo puede mover filas sueltas; mira las medias.

`lote_ciego.py` mide un lote contra uno o varios léxicos y solo escribe totales.

Hay un segundo lote de frases para banderas rojas que **no está en el repo a propósito**: si quien amplía el léxico lo lee, deja de servir para medir.
