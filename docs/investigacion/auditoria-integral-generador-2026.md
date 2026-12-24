# Auditoría integral del generador (diciembre de 2026)

Fecha de consulta de fuentes y de las mediciones: 2026-12-23. Código medido: `d646bab`; lectura de la app y del registro de series: `f358edc`. Seguimiento del 2026-12-24 en las secciones [13](#13-seguimiento-qué-ha-cambiado-en-main) (`61fd943`), [14](#14-medición-final-12ff5ba) (`12ff5ba`) y [15](#15-elegir-el-tipo-de-rutina-ed4d5c9) (`ed4d5c9`).

Qué debe cambiar en el generador y en la pantalla de Progreso, con qué respaldo, y qué no debe convertirse en regla todavía. No repite lo que ya está en [referencias.md](../referencias.md), [mejoras-generador.md](mejoras-generador.md), [entrenamiento.md](entrenamiento.md), [anatomia-biomecanica.md](anatomia-biomecanica.md) y [estandares-fuerza.md](estandares-fuerza.md): lo enlaza y añade lo nuevo.

## 1. Conclusiones

1. **El core falta por cómo puntúa el modelo, no por falta de sitio.** Los músculos sin meta tienen objetivo 0, así que cada serie doble resta 3 puntos. Hay 4 series de core en 30 planes.
2. **Quitar ese castigo, penalizar la familia repetida y dar un incentivo pequeño al core** pasa de 4 a 97 series de core y de 24 a 4 familias repetidas en el mismo día. Con el límite actual, las series bajo mínimo suben de 174 a 190; con cuatro veces más búsqueda quedan en 169,5 frente a 168. El coste en volumen es sobre todo búsqueda sin terminar.
3. **La duración que se promete es corta.** Con descansos por tipo de ejercicio y series de aproximación, 21 de 30 planes se pasan más de 10 minutos. Al meter esos tiempos en el modelo se cumple el horario, pero las series bajo mínimo suben de 174 a 396. No es un fallo del solver: ese volumen no cabe.
4. **No hay base para imponer una partida concreta.** Con el volumen igualado, cuerpo entero y partida no se distinguen.
5. **El rango es una comparación de un levantamiento con competidores**, no una medida del músculo. Un error del 5 % en el 1RM estimado mueve la marca unos tres escalones de 25.

## 2. Cómo leer los niveles

| Etiqueta | Qué significa aquí | Equivalencia en el repo |
|---|---|---|
| **Sólida** | Metaanálisis o revisión sistemática que responde a lo que se decide | A |
| **Moderada** | Ensayo que compara justo lo que se decide, u observacional grande | B |
| **Limitada** | Muestras pequeñas, población distinta, preprint o evidencia indirecta | C, D |
| **Heurística** | Práctica de entrenadores o propuesta propia. Se dice así en la app | H, P |

Un estudio aislado nunca pasa por sí solo a ser regla. Casi todas las cifras salen de resúmenes o de un lector automático de la página, no de una lectura completa del artículo; la columna «Leído» lo dice.

## 3. Fuentes nuevas

| Fuente | Qué aporta | Leído | Calidad |
|---|---|---|---|
| Ramos-Campo DJ et al. (2024). *J Strength Cond Res* 38(7):1330-1340. [doi:10.1519/JSC.0000000000004774](https://doi.org/10.1519/JSC.0000000000004774) | 14 estudios, 392 personas. Partida menos cuerpo entero, con volumen igualado: banca 1,19 kg (IC 95 %: -1,28 a 3,65); tren inferior 2,47 (-2,11 a 7,05); masa magra -0,07 (-1,59 a 1,44) | Resumen | Sólida |
| Evangelista AL et al. (2021). *Einstein* 19:eAO5781. [doi:10.31744/einstein_journal/2021AO5781](https://doi.org/10.31744/einstein_journal/2021AO5781) | 67 hombres sin experiencia, 8 semanas, 16 series por músculo: sin diferencias entre partida y cuerpo entero. Hubo 19 abandonos | PMC | Limitada |
| Remmert JF et al. (2025). [SportRxiv 537](https://sportrxiv.org/index.php/server/preprint/view/537) | Punto sin ventaja detectable: unas 11 series fraccionales por sesión en hipertrofia y unas 2 directas en fuerza. Los autores piden cautela por falta de datos en volúmenes altos | Resumen | Limitada (preprint) |
| Schoenfeld BJ et al. (2019). *Sports* 7(7):177. [doi:10.3390/sports7070177](https://doi.org/10.3390/sports7070177) | Los compuestos pueden valer menos que los aislamientos para brazos y piernas, pero la evidencia es mixta. Aconsejaba contar 1:1 hasta tener más datos | PMC | Limitada (revisión narrativa) |
| Kassiano W et al. (2022). *J Strength Cond Res* 36(6):1753-1762. [doi:10.1519/JSC.0000000000004258](https://doi.org/10.1519/JSC.0000000000004258) | 8 estudios, 241 hombres jóvenes. Variar con criterio puede ayudar; estímulos redundantes o cambios demasiado frecuentes pueden estorbar | Resumen | Sólida en método, muestra estrecha |
| Pedrosa GF et al. (2026). *Sports Med Int Open* 10:a27337605. [doi:10.1055/a-2733-7605](https://doi.org/10.1055/a-2733-7605) | Importa la longitud a la que el músculo recibe tensión. Los autores hablan de «prueba de concepto» | Página de la revista | Limitada (revisión no sistemática) |
| Takai Y et al. (2017). *Sports Med Int Open* 1(4):E147-E154. [doi:10.1055/s-0043-115377](https://doi.org/10.1055/s-0043-115377) | 28 futbolistas, 10 semanas, 2 días. El recto abdominal creció en el grupo de rodillos y no en el de planchas y flexiones | PMC | Limitada |
| Resonancia tras Pilates (2012). *Med Sci Sports Exerc* 44(8):1589-1594. [doi:10.1249/MSS.0b013e31824fb6ae](https://doi.org/10.1249/MSS.0b013e31824fb6ae) | 9 mujeres, unos 9 meses: recto abdominal +21 %. El resumen no menciona grupo de control | Resumen | Limitada |
| Frecuencia de encogimientos (2015). *J Sports Med Phys Fitness* 55(4):280-289. [PubMed 25853876](https://pubmed.ncbi.nlm.nih.gov/25853876/) | 118 estudiantes, 6 semanas: 1, 2 y 3 días mejoran la resistencia abdominal sin diferencias entre ellos. No mide músculo | Resumen | Limitada |
| Iversen VM et al. (2021). *Sports Med* 51(10):2079-2095. [doi:10.1007/s40279-021-01490-1](https://doi.org/10.1007/s40279-021-01490-1) | Con poco tiempo: al menos 4 series por músculo y semana, y priorizar compuestos. Con más tiempo, 10 o más | PMC | Limitada (revisión narrativa) |
| Enes A et al. (2025). [SportRxiv 559](https://sportrxiv.org/index.php/server/preprint/view/559) | 29 entrenados: con cargas de 10RM, 1 o 2 series de aproximación rinden parecido a ninguna. No estudia seguridad ni cargas mayores | Resumen | Limitada (preprint) |
| Nuzzo JL et al. (2024). *Sports Med* 54(2):303-321. [doi:10.1007/s40279-023-01937-7](https://doi.org/10.1007/s40279-023-01937-7) | 269 estudios. Las repeticiones a un mismo porcentaje varían entre personas (desviación de unas 2,5 al 80 %) y entre ejercicios (al 80 %, unas 9 en banca y 13 en prensa) | PMC | Sólida |
| Reynolds JM et al. (2006). *J Strength Cond Res* 20(3):584-592. [PDF](https://www.unm.edu/~rrobergs/478RMStrengthPrediction.pdf) | 70 personas. En banca, el error típico pasa de 3,0 kg con 5RM a 5,4 con 10RM y 7,4 con 20RM. Aconseja no usar más de 10 repeticiones | PDF | Moderada |
| Sigvaldsen E et al. (2023). *PLoS ONE* 18(7):e0288649. [doi:10.1371/journal.pone.0288649](https://doi.org/10.1371/journal.pone.0288649) | 28 personas. Estimar la banca por repeticiones al fallo falla 7,2 kg de media, con series de 4 a 50 repeticiones | PMC | Limitada |
| Grgic J et al. (2020). *Sports Med Open* 6:31. [doi:10.1186/s40798-020-00260-z](https://doi.org/10.1186/s40798-020-00260-z) | 32 estudios, 1.595 personas. Incluso el 1RM medido varía entre pruebas: coeficiente de variación mediano del 4,2 % (0,5-12,1 %) | PMC | Sólida |
| Marzagao T (2026). [arXiv 2603.17495](https://arxiv.org/pdf/2603.17495) | Propone otra fórmula con datos de Fitbod. No se comparó con 1RM medidos y el autor trabaja en la empresa | PDF | Limitada: no se usa |
| Melkonian V (2019). *Am J Oper Res* 9:1-14. [doi:10.4236/ajor.2019.91001](https://doi.org/10.4236/ajor.2019.91001) | Programación entera para ordenar un circuito con límites por músculo. Un solo ejemplo, sin comparar con otros métodos | Página de la revista | Limitada |
| Herold JL, Sommer A (2021). *Sports Eng* 24:1. [doi:10.1007/s12283-020-00337-8](https://doi.org/10.1007/s12283-020-00337-8) | Control óptimo de sesiones isométricas, solo simulado | Página de la revista | Limitada: no aplicable |
| Krupke D. [CP-SAT Primer](https://d-krupke.github.io/cpsat-primer/coding_patterns.html), patrones y [parámetros](https://d-krupke.github.io/cpsat-primer/parameters.html) | Objetivos por fases, pista con la solución anterior, comprobar las soluciones fuera del solver y no comparar ejercicios sueltos en las regresiones | Página | Guía técnica, no artículo |

**No verificado:** Rosa A et al. (2022), metaanálisis de aislamientos frente a compuestos ([doi:10.1519/ssc.0000000000000720](https://doi.org/10.1519/ssc.0000000000000720)). Solo se pudo ver la ficha, así que no apoya ninguna conclusión de este documento.

## 4. Hallazgos por tema

| Tema | Qué se sabe | Fuerza | Qué hace Forja hoy | Qué implica |
|---|---|---|---|---|
| Volumen semanal | Más series dan más músculo, con rendimientos decrecientes; 10 o más es una referencia razonable (Pelland 2026, ACSM 2026) | Sólida | Mínimo 10, objetivo 14, máximo 20 | Se mantiene. El máximo de 20 es heurística, no un límite recuperable |
| Volumen por sesión | Unas 11 fraccionales sin ventaja detectable por encima | Limitada | Tope de 11 fraccionales y 6 directas | Se mantiene |
| Frecuencia | Con volumen igualado, no cambia la hipertrofia; ayuda a la fuerza | Sólida | Holgura si un músculo sale menos de 2 días | Se mantiene blanda y como heurística |
| Directas e indirectas | Contar 0,5 las indirectas es lo que mejor ajusta (Pelland 2026). No dice que dos indirectas equivalgan a una directa en una persona | Sólida para el ajuste | Primario 1, secundario 0,5 | Se mantiene; hay que enseñarlas por separado |
| Multi y monoarticulares | Evidencia mixta en brazos; en isquios, la sentadilla aporta poco (Kubo 2019, Plotkin 2023) | Moderada | Isquios ya no cuenta como secundario de sentadillas | Se mantiene |
| Longitud muscular | Señal favorable a trabajar en posición larga, desigual según el músculo | Limitada a moderada | Peso pequeño, con fuente por ejercicio | No subir el peso |
| Biomecánica y patrones | Los patrones son una forma de organizar, no una dosis demostrada | Heurística | Holgura por cada patrón básico que falta | Se mantiene blanda |
| Core | Crece con trabajo directo exigente. **No se ha encontrado una dosis semanal** | Limitada | Casi ausente | Incentivo blando con tope; ni mínimo ni obligación por sesión |
| Estabilizadores | No se ha encontrado un ensayo que justifique contarlos como series | Sin evidencia encontrada | No se cuentan | No inventar un valor |
| Descansos | Descansar más de un minuto da una ventaja pequeña; los largos ayudan a mantener repeticiones ([mejoras-generador.md](mejoras-generador.md)) | Moderada | 90 s para todo | Descanso por tipo |
| Aproximación | Con cargas moderadas puede no mejorar el rendimiento | Limitada | No se cuenta | Contar un tiempo, marcado como heurística |
| RIR | Acercarse al fallo favorece la hipertrofia y no tanto la fuerza; la gente estima el RIR con error ([mejoras-generador.md](mejoras-generador.md)) | Sólida | RIR 2 en compuestos y 1 en aislamientos | Se mantiene |
| Progresión | Subir carga o repeticiones funciona parecido (Plotkin 2022) | Moderada | Doble progresión | Se mantiene |
| Variación | Con criterio puede ayudar; al azar o demasiada, no | Moderada | Variedad entre planes a petición | Mantener los básicos y evitar familias repetidas el mismo día |
| Descargas | Una semana sin entrenar no mejora la hipertrofia (Coleman 2024) | Moderada | Solo por estancamiento | Se mantiene |
| Equipamiento, casa y gimnasio | Máquina y peso libre dan hipertrofia parecida ([ADR 0007](../adr/0007-motor-de-seleccion-de-ejercicios.md)) | Sólida | Filtro por material | Si en casa falta un estímulo, decirlo; no fingir equivalencias |
| Rutinas de 2 a 6 días | Partida y cuerpo entero no se distinguen con el mismo volumen | Sólida | Lo decide el solver | Tipos de sesión como preferencia de organización |

## 5. Qué se ha medido en Forja

30 configuraciones (gimnasio y casa, de 2 a 6 días, 45, 60 y 90 minutos), sin limitaciones, con el catálogo de 66 ejercicios. La primera fila reproduce la línea base de `eval/generador`. Todas las variantes están en [generador-diciembre.csv](experimentos/generador-diciembre.csv).

| Variante | Óptimos | Series bajo mínimo | Series totales | Series de core (planes) | Familias repetidas en el día | Planes que se pasan >10 min |
|---|---|---|---|---|---|---|
| Como está | 7 | 174 | 2.188 | 4 (2) | 24 | 21 |
| Como está, límite 4 | 10 | 168 | 2.200 | 5 (2) | 19 | 21 |
| Sin castigo a músculos sin meta | 5 | 172 | 2.279 | 43 (8) | 31 | 21 |
| Solo familia repetida, 100 | 5 | 183 | 2.191 | 6 (2) | 2 | 20 |
| **Conjunto propuesto:** sin castigo + familia 100 + core 20 hasta 6 series | 5 | 190 | 2.282 | 97 (15) | 4 | 24 |
| Conjunto, límite 4 | 10 | 169,5 | 2.306 | 90 (14) | 1 | 23 |
| Solo descansos por tipo | 4 | 293,5 | 2.029 | 0 (0) | 21 | 12 |
| Conjunto + descansos + aproximación | 4 | 396 | 1.980 | 55 (8) | 2 | 0 |
| Lo mismo, límite 4 | 5 | 381,5 | 1.996 | 75 (9) | 2 | 0 |

- **«Se pasan»** se calcula fuera del solver: 40 s por serie y por lado; 180 s de descanso en básicos pesados, 120 s en otros compuestos y 90 s en aislamientos; 120 s de transición; y 180 s la primera vez que aparece cada patrón compuesto en el día. Son supuestos, no tiempos cronometrados.
- **Efecto secundario del conjunto:** antebrazos sube de 5,3 a 9,0 series de media y deltoides anterior de 9,9 a 13,0. Siguen bajo el tope de 20, pero hay que vigilarlo.
- **Ajustes de búsqueda:** `linearization_level` 0 y 2 y `PSEUDO_COST_SEARCH` dieron las mismas cifras. `PORTFOLIO_WITH_QUICK_RESTART_SEARCH` empeoró mucho (454,5 series bajo mínimo) y `LP_SEARCH` dejó una configuración sin plan. No hay atajo por ahí.

**Límites de la medición:** la mayoría de los planes son `FEASIBLE`, así que diferencias de unas pocas series pueden ser búsqueda sin terminar. Son planes, no personas: nada de esto mide resultados de entrenamiento. No se midieron limitaciones, prioridades ni ajustes de un plan existente, y las alternativas se recortaron para ir más rápido.

## 6. Reglas que conviene implementar

1. **Músculos sin meta:** el castigo por serie sobre el objetivo se aplica solo a músculos con meta. El tope duro de 20 sigue para todos.
2. **Familia repetida el mismo día:** penalización blanda. Si no hay alternativa, se permite.
3. **Core:** incentivo pequeño con tope semanal, por debajo de cualquier mínimo o frecuencia. Los valores probados (20 puntos, 6 series) son heurística.
4. **Tiempo:** descanso por tipo y aproximación dentro de la duración, en un cambio aparte y avisando de lo que no cabe.
5. **Series directas, indirectas y total ponderado** por separado en la respuesta y en la app.
6. **1RM estimado:** con 1 repetición, el propio peso; la calculadora, con el mismo máximo de 12 repeticiones que el servidor.
7. **Comprobación independiente:** un verificador que no use las variables del solver y recalcule duración, topes, material, exclusiones y volumen de cada plan.

## 7. Reglas que no deben implementarse todavía

- Un mínimo semanal de core, core en todas las sesiones o excluir las planchas por Takai 2017.
- Una partida obligatoria según los días, presentada como ciencia.
- Bajar los mínimos de volumen para que los planes cortos «cumplan». Se enseña lo que falta.
- Valores distintos de 0,5 por ejercicio o músculo: no hay datos para fijarlos.
- Más peso a la posición estirada.
- Subir el límite de tiempo del solver. Con cuatro veces más se pasa solo de 7 a 10 óptimos.
- Percentiles por músculo, o rangos para ejercicios sin tabla.
- Cambiar Epley por la fórmula de Marzagao.

## 8. Progreso: rangos y 1RM estimado

- **Qué es el rango.** El percentil de un levantamiento frente a competidores del mismo sexo y franja de peso (OpenPowerlifting y OpenStreetlifting). No representa a la gente de gimnasio ni mide el músculo.
- **Qué es de Forja.** Los nombres, de Hierro a Forjado, y sus cortes. El rango global es la media de percentiles de levantamientos y poblaciones distintas: es un índice propio y no debe llevar «top X %».
- **Cuánto aguanta.** En las 45 tablas de sentadilla, banca y peso muerto, ir de un error de -5 % a +5 % en el 1RM cubre 3 escalones de 25 de mediana; de -10 % a +10 %, 6 ([sensibilidad_rango.py](experimentos/sensibilidad_rango.py)). Un cambio de un grado no demuestra una mejora.
- **Fallo encontrado.** Con 1 repetición, Epley da un 3,3 % más de lo levantado, y eso cambia el escalón en el 67 % de las marcas entre los percentiles 10 y 90.
- **Calculadora.** Admite 30 repeticiones, donde Epley duplica el peso. El servidor ya corta en 12.
- **Sin estándar.** El ejercicio se queda sin rango. Hoy un músculo sin rango enseña el emblema de Hierro I, y eso parece un rango.
- **Volumen.** Directas, indirectas y total ponderado son tres cifras. El 0,5 es una convención que ajusta bien en grupos, no una equivalencia.

## 9. Arquitectura propuesta

Se mantiene CP-SAT con reglas deterministas. Ningún LLM elige ejercicios ni series.

1. **Filtro previo:** material, limitaciones y ejercicios retirados. Duro.
2. **Modelo:** duros la duración, los topes y las exclusiones; blandos, con holgura visible, los mínimos, la frecuencia y los básicos; preferencias pequeñas la familia, el core y la organización por días.
3. **Prioridad entre objetivos:** hoy es una suma ponderada. Si los pesos siguen creciendo, conviene pasar a fases: primero las holguras y luego las preferencias, con la primera solución como pista. El desempate por proporciones ya trabaja así. El coste es una resolución más, así que hay que medirlo antes.
4. **Límite determinista:** semilla fija, un worker y tiempo determinista. Dos ejecuciones con la misma configuración dieron las mismas cifras.
5. **Estado honesto:** `FEASIBLE` es «un plan que cumple»; solo `OPTIMAL` es «el mejor según estas reglas».
6. **Sustituciones:** exigir un primario común, y dentro de eso preferir la misma familia. Ya en `main` (PR 37).
7. **Verificador fuera del solver** y regresión por métricas, no por ejercicios concretos: varios planes pueden valer lo mismo.

## 10. Riesgos y contradicciones

- **Volumen contra tiempo.** Diez series por músculo no caben en 2 días de 45 minutos con descansos realistas. Alguna promesa tiene que ceder, y debe verse cuál.
- **Schoenfeld 2019 aconsejaba contar 1:1 y Pelland 2026 respalda 0,5.** Se sigue a Pelland por ser posterior y tener más datos; el desacuerdo se dice.
- **Aproximación.** Enes 2025 no ve ventaja con 10RM, y el modelo le reserva 180 s. Contarla solo en básicos pesados es una alternativa sin medir.
- **Poblaciones.** Predominan hombres jóvenes; la extrapolación a otras personas es incierta.
- **Más core puede quitar sitio a otras cosas** en planes `FEASIBLE`: hay que vigilar los mínimos en cada cambio.
- **Finalidad.** Nada de esto permite hablar de lesiones, tratamiento o prevención.

## 11. Matriz de decisiones

Estado revisado en `12ff5ba` (2026-12-24). «Propuesta» significa que no está en `main`; sus tests son los que hacen falta, no tests que ya existan.

| Mejora | Decisión y por qué | Evidencia | Tests | Estado |
|---|---|---|---|---|
| Sustituto con primario común | Sí: sin él cambia el estímulo | Heurística, coherente con Kassiano 2022 | `eval/generador/sustituciones.csv` y `MatrizGeneradorTest` | En `main` (PR 37) |
| No castigar músculos sin meta | Sí: el castigo era un efecto del modelo | Medición propia | Una serie de un músculo sin meta no resta; el tope de 20 se respeta | En `main` (PR 47), con un coste de 3 a la serie sin ningún músculo con meta |
| Familia repetida, blanda | Sí: baja de 24 a 2-4 | Moderada (Kassiano 2022) + heurística | Con alternativa equivalente no se repite; sin ella, hay plan | En `main` (PR 49), con peso 60 |
| Core con incentivo y tope | Sí, sin mínimo | Limitada (Takai 2017) + heurística | No desplaza un mínimo alcanzable en un caso óptimo; no aparece por obligación | En `main` (PR 47), en una segunda resolución; desde el PR 73, 4 series como tope de los ejercicios de core |
| Peso muerto limitado por familia | Sí: por ejercicio no bastaba, alternaba variantes | Medición propia + heurística | `BasicosPesadosTest` | En `main` (PR 56): 2 días, no seguidos, uno por sesión |
| Pocas flexiones si hay carga | Sí, blanda | Medición propia + heurística | Con barra, mancuernas o máquinas no salen por defecto | En `main` (PR 56) |
| Repartir la bisagra con carga entre familias | Sí, como tope conjunto | Medición propia + heurística | Con rodilla limitada, 2 días como mucho y no seguidos | En `main` (PR 59) |
| Zona de hombro en lo que va por encima de la cabeza, colgado o en apoyo | Sí: «evitar» no lo quitaba | Coherencia del catálogo; criterio propio | `test_regiones.py`; ningún ejercicio por encima de la cabeza sin esa zona | En `main` (PR 70 y 73) |
| Curl sin tirones, 2 días como mucho | Sí, y el plan lo dice | Heurística | Sin espalda disponible, el curl no la sustituye | En `main` (PR 59) |
| Enfocar sin perder series | Sí | Regla de producto | `EnfoqueTest`; al ajustar, una serie más si cabe | En `main` (PR 65 y 73) |
| Más variedad sin cambiar los básicos | Sí: permite comparar cargas | Regla de producto + heurística | `VariedadTest` | En `main` (PR 66) |
| Descansos por tipo | Sí, en un cambio aparte | Moderada (Singer 2024, Schoenfeld 2016) | Duración recalculada fuera igual a la mostrada; ninguna sesión supera el tiempo | En `main` solo como aviso (PR 63); el solver no los usa |
| Aproximación en la duración | Sí, marcada como heurística; medir la versión solo para básicos | Limitada (Enes 2025, Iversen 2021) | Se cuenta una vez por básico pesado y día | En `main` solo como aviso (PR 63) |
| Avisar del volumen que no cabe | Sí: es la salida honesta | Sólida para el volumen; la medición es propia | Cada mínimo incumplido sale como holgura con su cifra | En `main`: holguras y aviso de duración (PR 63) |
| Tipos de sesión de 2 a 6 días | Sí como preferencia, no como regla científica | Sólida (Ramos-Campo 2024) | Quitar la preferencia no hace inviable el plan | En `main` desde 4 días (PR 62), sin perder mínimos; la separación es parcial |
| Dejar elegir el tipo de rutina | Sí, como preferencia de la persona, no como «el mejor» | Sólida en que, a igual volumen, no se distinguen; el reparto en bloques es convención | Cada día respeta su bloque; AUTO no cambia | En `main` (PR 82); los tres fallos medidos, arreglados en el PR 88 (sección 15) |
| Peso 0,5 a las indirectas | Mantener | Sólida (Pelland 2026) | `unEjercicioConDosPrimariosReparteSusSeries` y los de volumen existentes | En `main` |
| Directas e indirectas visibles | Sí | Sólida (Pelland 2026) | Total = directas + 0,5 × indirectas | En `main` para lo entrenado (PR 39 y 45); en el plan, propuesta |
| Tope de 11 por sesión | Mantener como heurística | Limitada (Remmert 2025) | `GeneradorTopesTest` | En `main` |
| 1 repetición = su peso | Sí: es una igualdad, no una estimación | Definición de 1RM | 100 × 1 = 100; 100 × 2 = 106,67; lastre 20 con 80 kg × 1 = 20 | En `main` (PR 39) |
| Máximo de 12 en la calculadora | Sí: igual que el servidor | Moderada (Reynolds 2006) | La calculadora no admite 13 | En `main` (PR 48) |
| Global sin «top X %» | Sí: no es un percentil | Aritmética | El texto no lleva percentil | En `main` (PR 50) |
| Emblema neutro sin estándar | Sí: evita un rango aparente | Regla de producto | Un músculo sin tabla no usa Hierro | En `main` (PR 48): sin rango no se enseña emblema |
| Verificador independiente | Sí | Guía técnica (CP-SAT Primer) | Un plan alterado a mano se rechaza | [verificar_planes.py](experimentos/verificar_planes.py) para investigar y `ValidadorPlanRealTest` en el CI (PR 67) |
| Subir el límite del solver | No: mucho coste y poca mejora | Medición propia | La matriz conserva 1,0 | Descartada |
| Mínimo de core | No: sin dosis conocida | Sin evidencia encontrada | No aplica | Descartada |

## 12. Decisiones tomadas

- **Orden:** músculos sin meta, familias y core primero; el tiempo, después y separado. Si se mezclan, la bajada de volumen por el tiempo taparía el efecto de lo demás.
- **Los pesos 20, 6 y 100** son puntos de partida medidos en 30 planes, no óptimos. Core 40 y familia 50 dieron resultados parecidos.
- **La línea base no se toca.** Cada cambio se compara con ella aunque alguna métrica empeore, y se explica.
- **Traspaso:** los bloques del generador, de la app y del 1RM se han enviado a sus responsables el 2026-12-23. Este documento no cambia código de producto.

## 13. Seguimiento: qué ha cambiado en `main`

Medido el 2026-12-24 con un programa aparte: 228 planes, las 30 configuraciones de la sección 5 más 182 con una limitación, 8 con dos y 8 con prioridades. Todo se recalcula desde el catálogo, sin usar las cifras del solver. Datos por grupo en [planes-diciembre.csv](experimentos/planes-diciembre.csv).

**Las 30 configuraciones sin limitaciones**

| | Línea base `d646bab` | Pasos 1 a 4 `33e5702` | Con el PR 56 `61fd943` |
|---|---|---|---|
| Óptimos demostrados | 7 | 5 | 4 |
| Series bajo mínimo | 174 | 174 | 172 |
| Frecuencias incumplidas | 50 | 44 | 43 |
| Series de core (planes) | 4 (2) | 54 (19) | 76 (19) |
| Familias repetidas en el día | 24 | 0 | 1 |
| Series totales | 2.188 | 2.233 | 2.243 |
| Planes con flexiones | 1 | 20 | 0 |
| Planes que se pasan >10 min | 21 | 22 | 21 |

**Gimnasio con una limitación, 118 planes**

| | `d646bab` | `33e5702` | `61fd943` |
|---|---|---|---|
| Peso muerto 3 días o más | 6 | 12 | 0 |
| Peso muerto en días seguidos | 7 | 28 | 0 |
| Bisagra con carga todos los días | 8 | 11 | 2 |
| Con flexiones | 0 | 51 | 1 |
| Series bajo mínimo | 203 | 196 | 208,5 |
| Series de core (planes) | 54 (11) | 298 (85) | 382 (94) |

- **Qué se consiguió.** Core presente sin mínimo obligatorio, familias casi sin repetir y los mismos mínimos.
- **Qué falló por el camino.** Los pasos 1 a 4 empeoraban el peso muerto con limitaciones y metían flexiones con el gimnasio completo. La matriz de 30 sin limitaciones no enseñaba lo primero. El PR 56 lo arregla y cuesta 12,5 series bajo mínimo repartidas en 118 planes.
- **Reglas de Forja.** Los 228 planes respetan tiempo, topes y material según el verificador, y ninguno sale relajado. Un repaso aparte por zonas y patrones no encontró ejercicios contrarios a «evitar», «sin carga axial» ni «por encima de la cabeza». **Corrección:** ese repaso se fiaba de las zonas del catálogo y no vio que con el hombro en «evitar» salían ejercicios por encima de la cabeza (sección 14).
- **Óptimos.** Hay menos demostrados que al empezar. La mayoría de los planes son factibles, no los mejores posibles.

**Lo que sigue pendiente**

- Con rodilla limitada, 2 planes de 118 y 2 de los 4 de gimnasio con dos limitaciones llevan bisagra con carga todos los días: peso muerto unos, rumano o piernas rígidas otros.
- Con 2 días de 45 minutos quedan 7 músculos bajo mínimo en el gimnasio; con 3 días de 45, 5. No caben.
- La duración sigue corta: 21 de 30 planes se pasan más de 10 minutos con los supuestos de la sección 5.
- En casa faltan 770,5 series en 64 planes con una limitación, casi igual que al principio: es el material, no la búsqueda.

**Límites:** planes simulados, sin personas ni validación sanitaria. Las diferencias de unas pocas series pueden ser búsqueda sin terminar.

## 14. Medición final: `12ff5ba`

Medido el 2026-12-24, con el mismo programa y el catálogo de ese commit: 496 planes. A los grupos de la sección 13 se suman enfoque (78), enfoque sobre un plan ya hecho (44), «más variedad» (10) y rodilla y hombro con otros días (128). La comparación con todos los cortes está en [planes-diciembre.csv](experimentos/planes-diciembre.csv).

**Las 30 configuraciones sin limitaciones**

| | Línea base `d646bab` | `61fd943` | `52aa308` | Final `12ff5ba` |
|---|---|---|---|---|
| Óptimos demostrados | 7 | 4 | 5 | 6 |
| Series bajo mínimo | 174 | 172 | 175 | 174 |
| Músculos bajo mínimo | 55 | 52 | 52 | 53 |
| Frecuencias incumplidas | 50 | 43 | 43 | 43 |
| Básicos ausentes | 18 | 17 | 17 | 17 |
| Series de core (planes) | 4 (2) | 76 (19) | 104 (19) | 74 (20) |
| Planes con más de 4 series de core | 0 | 3 | 6 | 0 |
| Familias repetidas en el día | 24 | 1 | 1 | 1 |
| Ejercicios fuera de su día (4 días o más) | 220 de 399 | 203 de 393 | 146 de 393 | 148 de 380 |
| Series totales | 2.188 | 2.243 | 2.246 | 2.250 |
| Planes que se pasan >10 min | 21 | 21 | 22 | 21 |

**Con limitaciones**

- **Fallo encontrado y corregido.** Con el hombro en «evitar», los 12 planes medidos en `61fd943` y en `52aa308` llevaban ejercicios por encima de la cabeza, porque el catálogo no les ponía la zona. Pasaba desde la línea base. En `12ff5ba`, ninguno de los 326 planes con limitaciones lleva un ejercicio contrario a la suya según el catálogo.
- **Coste.** Con el hombro en «evitar» faltan de 3,5 a 5 series más en el gimnasio y de 9 a 10 en casa. En casa, con 5 o 6 días, algún día queda con menos de 3 ejercicios (4 planes) y el plan lo avisa.
- **Bisagra con carga.** Tres días o más: 0 planes. En días seguidos o dos en una sesión: 0.

**Funciones nuevas**

- **Enfoque.** Ningún músculo pierde series frente al plan sin enfocar. En 34 de 108 casos tampoco gana, 32 de ellos en casa. Sobre un plan ya hecho gana al menos una serie en 43 de 44; el que falta ya estaba en el tope de 20.
- **«Más variedad».** En el gimnasio siguen 44 de 51 básicos y cambian 22 de 29 accesorios.
- **Aviso de duración.** Las cifras coinciden con el cálculo aparte en los 496 planes.

**Lo que sigue pendiente**

- **La separación de torso y pierna es parcial.** De los 84 días medidos con 4 días o más, solo 12 son puros. No se debe presentar como «torso y pierna».
- **La duración no cambia, solo se avisa.** 21 de 30 planes se pasan más de 10 minutos con los supuestos de la sección 5.
- **La cifra «sin enfocar» de la nota** sale de una búsqueda previa y en 27 de 108 casos no coincide con el plan que saldría sin enfoque.
- **Tiempo.** 3,6 s de media por plan sin limitaciones y 6,1 s con enfoque, con 4 planes en paralelo; el máximo fue 10,4 s con «más variedad», que aquí incluye generar también el plan anterior.

**Límites:** los de la sección 13. Son planes simulados; que respeten las zonas del catálogo no significa que un ejercicio sea adecuado para una persona concreta.

## 15. Elegir el tipo de rutina: `ed4d5c9`

Medido el 2026-12-24. El PR 82 deja elegir entre torso y pierna, anterior y posterior, empuje/tirón/pierna y full body, o que decida Forja. Son 690 casos: 138 por tipo, con 2 a 6 días, 45, 60 y 90 min, gimnasio y casa, limitaciones de rodilla y hombro, y enfoque. Resultados en [planes-tipos-ed4d5c9.csv](experimentos/planes-tipos-ed4d5c9.csv).

- **«Que elija Forja» no cambia.** Los 496 planes de la sección 14 salen idénticos.
- **Los bloques se respetan.** Ningún ejercicio está fuera de su bloque según una clasificación escrita aparte. Tampoco hay infracciones de tiempo, topes, material ni limitación.
- **«No cabe» sale en 26 casos.** Seis son empuje/tirón/pierna con 2 días. Los otros 20 son limitaciones de hombro.

**Lo que cuesta elegir.** Series bajo mínimo sumando 45, 60 y 90 min, sin limitaciones:

| | Gimnasio, 3 días | Gimnasio, 4 días | Casa, 3 días | Casa, 4 días |
|---|---|---|---|---|
| Que elija Forja | 9,5 | 0 | 28 | 4 |
| Full body | 9,5 | 0 | 25 | 5 |
| Torso y pierna | 19 | 6 | 75 | 30 |
| Anterior y posterior | 25 | 0 | 73,5 | 7 |
| Empuje, tirón y pierna | 43 | 18,5 | 114 | 99,5 |

Con 6 días en el gimnasio, ningún tipo se queda bajo mínimo. No significa que un tipo sea mejor: los mínimos son los de Forja, y con pocos días un bloque que solo sale una vez choca con el tope de 6 series directas por músculo y día.

**Fallos encontrados, pasados al desarrollo del generador**

1. En casa, con el hombro en «evitar» o con rango limitado, «full body» deja 14 días sin torso o sin pierna en 6 planes, aunque promete las dos cosas.
2. «Anterior y posterior» en casa con 6 días y el hombro limitado falla al generar, pero la comprobación previa dice que cabe (2 casos).
3. Cuando el déficit viene del tipo elegido, el aviso culpa a los días y los minutos. Ocurre en 220 de los 352 planes con bloques.

**Repetido sobre `68bdc8a`, con el PR 88.** Son los mismos casos y 50 más de 30 min: 740. Resultados en [planes-tipos-68bdc8a.csv](experimentos/planes-tipos-68bdc8a.csv).

- **Los tres fallos están cerrados.** Ningún día incumple el tipo elegido; la comprobación previa y la generación coinciden en los 740 casos; y los avisos de volumen y de frecuencia nombran el tipo.
- **«No cabe» pasa de 26 a 32 casos.** Dos se suman por los de 30 min; «full body» en casa con el hombro limitado añade seis y «anterior y posterior» quita dos, que ahora sí tienen plan.
- **Sin elegir tipo**, los 496 planes de la sección 14 siguen idénticos.
- **Lo que cuesta cada tipo** no cambia de forma apreciable frente a la tabla de arriba.
- **Queda un caso pobre, no un fallo.** «Anterior y posterior» en casa con el hombro limitado deja días de un solo ejercicio en 6 planes. El plan lo avisa.
