# Suplementación y escáner

Consulta: 2026-12-22 · Método: [metodologia-y-fuentes.md](metodologia-y-fuentes.md) · Propuestas: [mejoras-propuestas.md](mejoras-propuestas.md)

## 1. Resumen ejecutivo
- **La lista antidopaje cambia el 1 de enero de 2027** (BOE-A-2026-26479). La de `main` es la de 2026; la de 2027 ya está en el PR 6, sin fusionar, sacada del texto oficial que aportó Gabriel.
- **El escáner reconoce 23 de 43 nombres nuevos (53 %; intervalo del 95 %: 39-67 %)**, frente al 100 % de su evaluación, que usa nombres que el equipo ya conocía. No hubo falsos positivos en unos 24 ingredientes inocuos.
- Un producto limpio en la etiqueta puede no estarlo: en 25 de 66 suplementos analizados en Países Bajos (38 %) había sustancias dopantes no declaradas.
- De los suplementos habituales, solo creatina, cafeína, nitrato y bicarbonato tienen buena evidencia para un uso concreto. Forja no debería recomendar ninguno de forma automática.

## 2. Preguntas de investigación
1. ¿Reconoce el escáner los nombres que aparecen de verdad en etiquetas?
2. ¿Cuánto dice la etiqueta sobre lo que hay en el bote?
3. ¿Qué suplementos tienen evidencia y con qué límites?
4. ¿Qué puede decir Forja sin convertirse en certificador ni en consejero sanitario?

## 3. Metodología
Lista de nombres redactada antes de medir ([suplementos-nombres-nuevos.json](experimentos/suplementos-nombres-nuevos.json)) y pasada por el emparejador real. Búsqueda de consensos, metaanálisis y organismos oficiales.

## 4. Hallazgos

### 4.1 Cobertura del escáner

| Grupo | Ejemplos | Resultado |
|---|---|---|
| Sinónimos químicos | 1,3-dimethylpentylamine, 2-amino-6-methylheptane, hydrochlorothiazide | No los ve |
| Botánicos con posible sustancia prohibida | Pelargonium graveolens, Acacia rigidula, Nandina domestica, bitter orange extract | No los ve |
| Nombres en inglés parecidos | octopamine, oxilofrine, methylhexaneamine | Los ve como dudosos: PRECAUCIÓN en vez de PROHIBIDO |
| Novedades de 2027 | seladelpar, SLU-PP-332, finerenona | 0 de 9 |
| Fuera de la lista, con interés sanitario | tadalafilo, vardenafilo, phenibut, yohimbina | Sin aviso |

Los botánicos **no** deben pasar a PROHIBIDO: la planta no está en la lista y el contenido varía. Su sitio es PRECAUCIÓN.

### 4.2 Lo que la etiqueta no cuenta
- Duiven 2021: 38 % de 66 productos con sustancias dopantes no declaradas. **No es la prevalencia del mercado:** se compraron en 2014 productos con promesas consideradas de más riesgo.
- Jagim 2023: entre 14 y 50 % de las muestras contaminadas según el estudio; la cafeína real fue del 59 al 176 % de la declarada; el 44 % de los ingredientes iba en mezclas sin cantidades.
- Proteína en polvo: Bandara 2020 calculó un índice de riesgo por metales inferior a 1 con el consumo habitual. Solo el producto con más cadmio, a tres raciones al día, lo superó. Los autores trabajan en una consultora privada.

Consecuencia: «sin hallazgos en la lista» solo habla de los **ingredientes declarados**. Un sello Informed Sport o NSF reduce el riesgo de contaminación, no lo elimina.

### 4.3 Qué evidencia hay

| Suplemento | Qué se sabe | Certeza | Precaución |
|---|---|---|---|
| Creatina | Mejora esfuerzos cortos repetidos y masa magra con entrenamiento | Alta | AESAN: máximo 3 g al día, no con enfermedad renal |
| Cafeína | 3-6 mg/kg mejoran el rendimiento | Alta | EFSA: 200 mg por dosis, 400 mg al día; 200 al día en embarazo. **Con 80 kg, 3 mg/kg ya son 240 mg** |
| Proteína en polvo | Solo ayuda a llegar al total diario | Alta para el total | No es mejor que la comida |
| Nitrato | 5-9 mmol; más útil en resistencia | Moderada-alta | Poco relevante para fuerza |
| Beta-alanina | Efecto global 0,18; en esfuerzos de 0,5 a 10 min mejora la capacidad (0,50), no claramente el rendimiento (0,11, incluye el cero) | Moderada | Hormigueo |
| Citrulina | Contradictoria: un metaanálisis con 8 estudios ve unas 3 repeticiones más (0,20); otro con 4 no ve efecto (0,13; −0,21 a 0,46) | Baja | No recomendar |
| Vitamina D | Útil si hay déficit | Moderada | El déficit lo valora un profesional |
| Omega-3 | Sin efecto claro en rendimiento | Baja | |
| Electrolitos | Sin ventaja sobre el agua en sesiones de menos de una hora | Moderada, fuente de 1996 | Sesión de fuerza normal: no hacen falta |
| Quemagrasas | El consenso del COI no encuentra apoyo | | No recomendar |

**Citrulina, por qué se contradicen:** los dos trabajos miden casi lo mismo. Los intervalos se solapan y el efecto, si existe, es pequeño; uno cruza el umbral de significación y el otro no.

### 4.4 Discrepancia en la creatina
[referencias.md](../referencias.md) usa como referencia 3-5 g al día (Kreider 2017, posicionamiento científico). AESAN fija 3 g de creatina, equivalentes a 3,41 g de monohidrato, como cantidad máxima diaria en complementos en España. No se contradicen en lo mismo: uno resume eficacia y seguridad en estudios; el otro, la condición de uso legal y prudente para la población. **Forja debe enseñar el límite de AESAN**, que además es el que verá la persona en el bote.

### 4.5 Interacciones
Hay interacciones conocidas entre suplementos y medicamentos, pero no he encontrado una fuente abierta, completa y con licencia que permita comprobarlas de forma fiable. Una comprobación parcial daría falsa tranquilidad. **Propuesta: no hacerla** y mantener un aviso general.

## 5. Evidencia y calidad de las fuentes
El consenso del COI (Maughan 2018) y los dictámenes de EFSA y AESAN son las fuentes más sólidas. Kreider y Jäger son posicionamientos de una sociedad con vínculos con el sector. Los datos de contaminación salen de muestras dirigidas.

## 6. Limitaciones
No pude abrir el BOE ni la web de la AMA; las novedades de 2027 las contrasté con USADA y con un resumen de la AMA. La lista de nombres es mía, no una muestra de etiquetas reales: el 53 % compara versiones del léxico, no estima el acierto en tienda. Las alertas cargadas son tres, todas de AESAN.

## 7. Implicaciones para Forja
- El resultado sigue siendo «riesgo por ingredientes declarados».
- La evaluación actual del emparejador (1,00) debe presentarse como prueba de regresión, no como precisión.
- Si se enseña la cafeína, solo con la cantidad de la etiqueta y diciendo que puede no ser exacta.

## 8. Propuestas de mejora
INV-01 (lista 2027), INV-02 (sinónimos), INV-06 (creatina), INV-08 (alertas), INV-16 (cafeína por toma).

## 9. Prioridad
Urgente: INV-01, antes del 1 de enero. Alta: INV-02. Media: INV-06 y INV-08. Baja: INV-16.

## 10. Referencias verificadas
Consultadas el 2026-12-22. **R** = resumen; **T** = texto; **O** = página oficial.

- AESAN-2024-002, informe sobre creatina en complementos (O; límite citado también en el RD 1487/2009)
- Aguiar, Casonatto 2021, *J Diet Suppl*. [doi:10.1080/19390211.2021.1939473](https://doi.org/10.1080/19390211.2021.1939473) (R; 4 estudios)
- ACSM 1996, *Exercise and fluid replacement*, *Med Sci Sports Exerc*. PMID 9303999 (R; hay una versión de 2007, PMID 17277604, que no pude abrir)
- Bandara, Towle, Monnot 2020, *Toxicol Rep* 7:1255-1262. [doi:10.1016/j.toxrep.2020.08.001](https://doi.org/10.1016/j.toxrep.2020.08.001) (T)
- Duiven et al. 2021, *J Sports Sci Med*. [doi:10.52082/jssm.2021.328](https://doi.org/10.52082/jssm.2021.328) (T)
- EFSA 2015, seguridad de la cafeína. [doi:10.2903/j.efsa.2015.4102](https://doi.org/10.2903/j.efsa.2015.4102) (O)
- Jagim et al. 2023, *Front Sports Act Living*. [doi:10.3389/fspor.2023.1239121](https://doi.org/10.3389/fspor.2023.1239121) (T)
- Maughan et al. 2018, *Br J Sports Med*. [doi:10.1136/bjsports-2018-099027](https://doi.org/10.1136/bjsports-2018-099027) (T)
- Metaanálisis de citrulina y repeticiones. PMID 34010809 (R; 8 estudios, 137 personas; la página no mostraba autores)
- Saunders et al. 2017, *Br J Sports Med* 51(8):658. [doi:10.1136/bjsports-2016-096396](https://doi.org/10.1136/bjsports-2016-096396) (R; 40 estudios, 1.461 personas)
- USADA, [novedades de la lista de 2027](https://www.usada.org/spirit-of-sport/athlete-advisory-2027-prohibited-list/) (O)
