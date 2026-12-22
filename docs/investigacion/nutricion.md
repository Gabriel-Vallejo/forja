# Nutrición: gasto, proteína y cesta

Consulta: 2026-12-22 · Método común, niveles de evidencia y fuentes que no se pudieron leer: [metodologia-y-fuentes.md](metodologia-y-fuentes.md) · Propuestas: [mejoras-propuestas.md](mejoras-propuestas.md)

Resultado tras aplicar el arreglo: [seguimiento.md](seguimiento.md)

## 1. Resumen ejecutivo
- **El gasto «sedentario» sale unas 430-550 kcal más bajo que con las ecuaciones de NASEM 2023** (−21 %), en los 75 perfiles sintéticos probados por sexo. En actividad alta y muy alta la diferencia es de −2 % o menos.
- El problema no es Mifflin, que sigue siendo una elección razonable. Es el factor 1,2.
- La proteína por defecto (1,6 g/kg) tiene buen apoyo. Falta un tope cuando el peso es muy alto.
- La cesta optimiza proteína, carbohidratos y kilocalorías. No mira fibra, grasa ni variedad, y no debe presentarse como dieta completa.

## 2. Preguntas de investigación
1. ¿Acierta el gasto que calcula Forja?
2. ¿Qué cantidad de proteína tiene apoyo, y sobre qué peso se calcula?
3. ¿Importa repartirla por tomas?
4. ¿Qué le falta a la cesta para no empujar a una compra pobre?

## 3. Metodología
Lectura de `CalculoObjetivos`, `Actividad` y `OptimizadorCesta`. Comparación numérica de Forja con NASEM 2023 en 150 perfiles sintéticos y 5 niveles de actividad ([energia.py](experimentos/energia.py)). Búsqueda dirigida de revisiones y documentos oficiales; no es una revisión sistemática.

## 4. Hallazgos

### 4.1 Gasto energético
Diferencia de Forja respecto a NASEM 2023:

| Actividad en Forja | Factor | Categoría NASEM | Hombres | Mujeres |
|---|---|---|---|---|
| Sedentaria | 1,2 | Inactivo | **−552 kcal (−21,1 %)** | **−426 kcal (−20,8 %)** |
| Ligera | 1,375 | Inactivo | −250 (−9,6 %) | −185 (−9,2 %) |
| Moderada | 1,55 | Poco activo | −162 (−5,8 %) | −110 (−5,2 %) |
| Alta | 1,725 | Activo | −52 (−1,8 %) | −8 (−0,7 %) |
| Muy alta | 1,9 | Muy activo | −82 (−2,4 %) | +2 (−0,3 %) |

El emparejamiento de categorías es mío: las dos escalas no son equivalentes. En «sedentaria» el resultado no depende de eso, porque se compara con la categoría más baja de NASEM y aun así los 150 perfiles quedan fuera de su error típico (RMSE 339 kcal en hombres, 246 en mujeres).

FAO, por otro camino, llega a lo mismo: sitúa el estilo de vida sedentario en 1,40-1,69 veces el metabolismo basal y describe 1,21 como un nivel de supervivencia, insuficiente incluso para ayuda de emergencia.

**Efecto en Forja:** quien se declara sedentario recibe un mantenimiento que en realidad sería un déficit notable. Murphy y Koehler estiman que un déficit de unas 500 kcal al día anula la ganancia de masa magra con entrenamiento de fuerza, así que el error tiene el tamaño de un efecto conocido.

### 4.2 Fórmula del metabolismo en reposo
Mifflin acierta dentro del 10 % en el 82 % de 337 adultos (Frankenfield 2013). En deportistas hay resultados distintos: en la revisión de O'Neill 2023 difiere de lo medido, y la ecuación de Ten Haaf es la que más acierta (80,2 % dentro del 10 %). **Por qué no se contradicen:** son poblaciones distintas, y quien tiene más masa muscular gasta más a igual peso. La mayoría de usuarios de Forja no encaja en las muestras de deportistas de esos estudios, así que no propongo cambiar de fórmula.

### 4.3 Proteína
- Nunes 2022 (74 ensayos): en menores de 65 años con entrenamiento de fuerza, 1,6 g/kg o más se asocia a algo más de masa magra (diferencia estandarizada 0,30). Coincide con Morton 2018, ya en [referencias.md](../referencias.md).
- En déficit, la relación es menos clara: en Refalo 2025 el análisis por kilo de peso no descarta el efecto nulo. No justifica subir el valor por defecto.
- Con IMC de 30 o más, calcular por peso total infla la cifra. Weijs propone usar como máximo el peso que daría un IMC de 30. **Ejemplo:** 170 cm y 120 kg dan 192 g con el cálculo actual y 139 g con el tope.

### 4.4 Reparto por tomas
Schoenfeld 2013 (23 estudios, 525 personas) encontró ventaja en tomar proteína junto al entreno, pero desapareció al ajustar por la cantidad total. El reparto de unos 0,4 g/kg en cuatro tomas de Schoenfeld y Aragon 2018 sale de una revisión narrativa. **No hay base para una regla:** como mucho, un consejo opcional.

### 4.5 Cesta, coste y alérgenos
- Optimizar solo por coste tiene un sesgo conocido hacia alimentos densos en energía, y los modelos necesitan restricciones de aceptabilidad para dar menús realistas (van Dooren 2018, 52 estudios).
- EFSA da como referencia 25 g de fibra al día, 20-35 % de la energía en grasas y 45-60 % en hidratos. Son cifras para la dieta entera, no para una cesta parcial.
- La cesta no lee alérgenos. El Reglamento (UE) 1169/2011 obliga a declarar 14 grupos, pero Forja no garantiza que su fuente de productos los traiga completos. El aviso añadido en el PR 6 es la opción prudente; un filtro que falle sería peor que no tenerlo.
- **Incertidumbre de precios:** sin fecha de cada precio no se puede decir cuánto se ahorra. No hay medida publicable de ahorro.

## 5. Evidencia y calidad de las fuentes

| Afirmación | Nivel | Comentario |
|---|---|---|
| El factor 1,2 se queda corto | A | Dos organismos y agua doblemente marcada, más cálculo propio |
| Mifflin sirve para población general | B | Muestras de adultos sanos, sobre todo de EE. UU. |
| Proteína ≥1,6 g/kg | A | Efecto pequeño |
| Tope por IMC 30 | D | Propuesta de experto |
| Reparto por tomas | C | Narrativa y estudios agudos |

## 6. Limitaciones
Los perfiles son sintéticos y comparan una ecuación con otra, no con gasto medido. De NASEM se han usado las ecuaciones publicadas. De varios artículos solo se ha leído el resumen (sección 10). Ninguna ecuación acierta en una persona concreta con más precisión que unos cientos de kilocalorías.

## 7. Implicaciones para Forja
- RF-33 y el ADR 0011 recogen la cadena Mifflin × factor. Cambiar los factores toca una decisión de producto, aunque el ADR siga en estado «propuesta».
- El resultado debería enseñarse como rango, no como una cifra exacta.
- Nada de esto autoriza a proponer déficits, pautas para enfermedades ni dietas cerradas.

## 8. Propuestas de mejora
INV-10 (gasto), INV-14 (tope de peso para la proteína), INV-15 (fibra y variedad en la cesta).

## 9. Prioridad
Alta: INV-10. Media: INV-14. Baja: INV-15.

## 10. Referencias verificadas
Consultadas el 2026-12-22. **R** = leído el resumen; **T** = texto o secciones relevantes; **O** = página oficial.

- Bajunaid et al. 2025, *Nature Food* 6:58-71. [doi:10.1038/s43016-024-01089-5](https://doi.org/10.1038/s43016-024-01089-5) (R; 6.497 medidas con agua doblemente marcada, R² 0,70)
- EFSA 2010, valores de referencia de hidratos, fibra y grasas. [Nota oficial](https://www.efsa.europa.eu/en/press/news/nda100326) (O)
- FAO/WHO/UNU 2001, *Human energy requirements*. [Documento](https://www.fao.org/4/y5686e/y5686e07.htm) (O)
- Frankenfield 2013, *Clin Nutr*. [doi:10.1016/j.clnu.2013.03.022](https://doi.org/10.1016/j.clnu.2013.03.022) (R)
- Jäger et al. 2017, *J Int Soc Sports Nutr* 14:20. [doi:10.1186/s12970-017-0177-8](https://doi.org/10.1186/s12970-017-0177-8) (T; posicionamiento de una sociedad del sector)
- Mifflin et al. 1990, *Am J Clin Nutr*. PMID 2305711 (R)
- Murphy, Koehler 2022, *Scand J Med Sci Sports*. PMID 34623696 (R)
- NASEM 2023, *Dietary Reference Intakes for Energy*. [Capítulo](https://nap.nationalacademies.org/read/26818/chapter/7) (O)
- Nunes et al. 2022, *J Cachexia Sarcopenia Muscle*. [doi:10.1002/jcsm.12922](https://doi.org/10.1002/jcsm.12922) (T)
- O'Neill, Corish, Horner 2023, *Sports Med*. [doi:10.1007/s40279-023-01896-z](https://doi.org/10.1007/s40279-023-01896-z) (T)
- Refalo et al. 2025, *Strength Cond J*. [doi:10.1519/SSC.0000000000000888](https://doi.org/10.1519/SSC.0000000000000888) (R; exploratorio)
- Reglamento (UE) 1169/2011, anexo II, citado en la [página de AESAN](https://www.aesan.gob.es/gl/seguridad-alimentaria/informacion-alimentaria/etiquetado-sustancias) (O)
- Schoenfeld, Aragon, Krieger 2013, *J Int Soc Sports Nutr* 10:53. [doi:10.1186/1550-2783-10-53](https://doi.org/10.1186/1550-2783-10-53) (T)
- Schoenfeld, Aragon 2018, *J Int Soc Sports Nutr* 15:10. [doi:10.1186/s12970-018-0215-1](https://doi.org/10.1186/s12970-018-0215-1) (T; narrativa)
- van Dooren 2018, *Front Nutr*. [doi:10.3389/fnut.2018.00048](https://doi.org/10.3389/fnut.2018.00048) (T)
- Weijs 2025, *Curr Opin Clin Nutr Metab Care*. [doi:10.1097/MCO.0000000000001087](https://doi.org/10.1097/MCO.0000000000001087) (R)
