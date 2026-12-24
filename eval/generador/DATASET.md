# Matriz del generador de rutinas

Mide qué rutinas produce el solver para poder comparar antes y después de cada cambio.

- **Origen:** 30 configuraciones sintéticas (2 a 6 días; 45, 60 y 90 min; gimnasio con todo el material y casa con mancuernas y peso corporal), sin limitaciones, sobre el catálogo curado que siembra Flyway. No hay datos de personas.
- **Sustituciones y retiradas:** el filtro de cada material con una sola limitación (cada zona y cada patrón con cada tipo, origen usuario). Se listan los cambios entre ejercicios sin músculo primario común y se cuenta cuántos ejercicios se sustituyen y se retiran.
- **Planes con limitación:** un plan de 4 días y 60 min por cada una de las 22 combinaciones de material, zona o patrón y tipo que daban algún cambio sin primario común antes de corregirlo.
- **Licencia:** la del repositorio; el catálogo conserva la suya por ejercicio.
- **Limitaciones:** mide el código, no el resultado en personas. No cubre limitaciones combinadas, planes con limitación de otros días o duraciones, músculos a enfocar, «más variedad», ajustes ni planes de partida.

## Ejecutar

Necesita Docker (MySQL con Testcontainers). Tarda unos 3 minutos.

```bash
cd backend
./mvnw test -Dtest=MatrizGeneradorTest                                # compara con la línea base
./mvnw test -Dtest=MatrizGeneradorTest -Dforja.matriz.escribir=true   # fija una línea base nueva
```

El resultado de cada ejecución queda en `backend/target/matriz/`, con los tiempos en `tiempos.csv`.

Falla ante cualquier diferencia con la línea base en los cinco archivos comparados: a peor, a mejor o porque una medición deja de medir. Un cambio que altere los planes exige fijar una línea base nueva a propósito y explicar la diferencia en el PR.

## Archivos

| Archivo | Contenido |
|---|---|
| `configuraciones.csv` | Una fila por configuración. `familias_repetidas_en_dia` cuenta cada ejercicio de más de una familia en el mismo día, tenga o no alternativa |
| `planes.txt` | Ejercicios y series de cada día |
| `sustituciones.csv` | Sustituciones sin músculo primario común |
| `retiradas.csv` | Ejercicios sustituidos y retirados por cada limitación que cambia algo |
| `limitaciones.csv` | Una fila por plan con limitación: retirados, sustituidos y las mismas métricas que las configuraciones |

## Línea base (2026-12-22, sobre `b4cc6d0`)

| Métrica (suma de las 30) | Valor |
|---|---|
| Planes con óptimo demostrado | 7 de 30 (los otros 23, factibles) |
| Planes relajados | 0 |
| Músculos bajo el mínimo | 55, en 13 planes (faltan 174 series) |
| Frecuencias incumplidas | 36 |
| Patrones básicos que faltan | 18 |
| Series | 2.188 |
| Series de core | 4 |
| Familias repetidas en un día | 24 |
| Sustituciones sin primario común | 0 (antes 43 filas: 36 en gimnasio, 7 en casa; 27 parejas distintas) |

Tiempo de reloj de `generar` (con sus alternativas) en un contenedor de 4 núcleos: media 3,2 s, máximo 4,4 s. Depende de la máquina y no se compara.

Ejecuciones seguidas en la misma máquina dan los mismos archivos.

### Con limitaciones

| Métrica, sumando el barrido | Antes | Después |
|---|---|---|
| Sustituidos | 352 | 323 |
| Retirados | 552 | 581 |
| Sustituciones sin primario común | 43 | 0 |

Las 29 sustituciones que pasan a retirada son ejercicios sin ningún relevo que trabaje lo mismo; las otras 14 cambian de sustituto. Los planes no cambian, porque al solver solo entran los ejercicios permitidos.

El detalle por plan está en `limitaciones.csv`.

## Paso 3: presupuesto y parámetros del solver (2026-12-24)

Suma de las 30 configuraciones, un worker, mismo catálogo. «Referencia» es el mismo modelo con mucho más tiempo, para saber cuánto queda por encontrar. Los tiempos son del solve del plan en un contenedor de 4 núcleos, sin las alternativas.

| Variante | Límite determinista | Objetivo | Óptimos | Bajo mínimo (series que faltan) | Frecuencias | Tiempo medio / máximo |
|---|---|---|---|---|---|---|
| Antes (cortes y sondeo activos) | 1 | 12.917 | 7 | 55 (174) | 36 | 1,5 / 2,5 s |
| Antes, más tiempo | 4 | 16.158 | 10 | 49 (168) | 35 | 3,8 / 7,7 s |
| Antes, referencia | 16 | 17.319 | 10 | 50 (167) | 33 | 12,1 / 26,2 s |
| Antes, 4 workers intercalados | 1 | 16.702 | 9 | 51 (169,5) | 31 | 3,8 / 4,6 s |
| **Elegida: sin cortes ni sondeo, restricciones de una vez** | 1 | 16.998 | 5 | 50 (169) | 31 | 1,7 / 2,2 s |
| Elegida, más tiempo (sondeo activo) | 4 | 17.326 | 8 | 49 (169) | 31 | 5,5 / 7,8 s |

También se probaron, y se descartaron por dar menos objetivo: linealización 0 y 1, romper la simetría entre días, `symmetry_level` 4, ramificación por cartera rápida y por pseudocoste, sin presolve y 2 workers.

- El límite no se sube: con la variante elegida, doblar el tiempo suma menos del 1 % de objetivo.
- La brecha se estima contra la referencia (2 %), no contra la cota del solver: sin cortes la cota es peor y se demuestran menos óptimos (5 frente a 7). Un plan «factible» no es un plan óptimo.
- Dos ejecuciones seguidas dan los mismos planes.
- Las series de core pasan de 4 a 0 porque el solver cumple ahora mejor la penalización de los músculos sin meta; lo corrige el paso 2.


## Paso 2: músculos sin meta y core (2026-12-24)

- Con meta: mínimo, objetivo y frecuencia, como antes. Complementario (abdominales): se premian hasta 4 series, sin mínimo. Deltoides anterior: tope suave de 14. Antebrazos, lumbares, trapecio y aductores: ni premio ni penalización; el máximo sigue valiendo.
- El core entra en una segunda búsqueda que solo puede recortar el resto y no puede dejar ningún músculo más lejos de su mínimo, ni perder frecuencias o básicos respecto a la primera.
- Para que no rellenen la sesión, cada serie de un ejercicio que no es básico principal ni trabaja como primario un músculo con meta cuesta 3 puntos.

| Suma de las 30 | Paso 3 | Paso 2 |
|---|---|---|
| Músculos bajo mínimo (series que faltan) | 50 (169) | 50 (171.5) |
| Frecuencias incumplidas | 31 | 31 |
| Básicos que faltan | 17 | 17 |
| Series | 2.200 | 2240 |
| Series de core | 0 | 56 |
| Planes con core | 0 de 30 | 18 de 30 |
| Familias repetidas en un día | 25 | 23 |

La segunda búsqueda añade un solve de 1 segundo determinista cuando hay ejercicios de core. Las cifras 4, 14, 3 y 50 son heurísticas propias, no ciencia.

## Paso 4: familias repetidas en un día (2026-12-24)

Cada ejercicio de más de una familia de sustitución en el mismo día resta 60 puntos (heurística propia). No se prohíbe: si no hay otro, el plan sale igual. Probado también con 30: quedaba una repetición y las series que faltaban no mejoraban.

| Suma de las 30 | Paso 2 | Paso 4 |
|---|---|---|
| Familias repetidas en un día | 23 | 0 |
| Músculos bajo mínimo (series que faltan) | 50 (171.5) | 55 (174) |
| Frecuencias incumplidas | 31 | 31 |
| Básicos que faltan | 17 | 17 |
| Series / de core | 2.240 / 56 | 2233 / 54 |
| Planes con core | 18 de 30 | 19 de 30 |

En los 22 planes con limitación las repeticiones pasan de 9 a 0 sin perder mínimos.

## Peso muerto por familia y flexiones con carga disponible (2026-12-24)

La regla de básicos pesados en días seguidos miraba cada ejercicio, así que alternaba barra, sumo y hexagonal casi a diario. Ahora la familia `peso_muerto` va como mucho dos días por semana, nunca seguidos ni dos en la misma sesión, y las flexiones restan 4 puntos por serie cuando hay barra, mancuernas o máquinas. Los dos valores son heurísticas propias.

La matriz gana dos columnas: `dias_seguidos_familia_pesada` y `familias_pesadas_dias_series` (días y series por familia de básicos con carga axial).

| Suma | 30 antes | 30 después | 22 con limitación, antes | 22 con limitación, después |
|---|---|---|---|---|
| Planes con peso muerto 3 días o más | 1 | 0 | 1 | 0 |
| Días seguidos con la misma familia pesada | 15 | 14 | 7 | 5 |
| Series que faltan para los mínimos | 174 | 172 | 101 | 100 |
| Frecuencias incumplidas | 31 | 30 | 15 | 15 |
| Básicos que faltan | 17 | 17 | 24 | 24 |
| Series / de core | 2233 / 54 | 2243 / 76 | 1888 / 69 | 1881 / 87 |
| Familias repetidas en un día | 0 | 1 | 0 | 0 |
| Planes óptimos | 5 | 4 | 2 | 2 |

Sumando los dos ficheros, los planes con flexiones pasan de 24 días a ninguno. Los días seguidos que quedan son de otras familias (sentadilla sobre todo), que solo se limitan por ejercicio.

## Bisagra con carga en conjunto y curl sin espalda (2026-12-24)

Con la rodilla evitada salía bisagra todos los días, alternando peso muerto y rumano. Ahora las bisagras con carga axial de cualquier familia van como mucho dos días, no seguidos y una por sesión. Cuando las limitaciones no dejan ningún tirón, el curl de bíceps va como mucho dos días y el plan lo dice. Los dos topes son heurísticas propias. La matriz suma los casos `gimnasio;RODILLA;EVITAR` y `gimnasio;HOMBRO;EVITAR` (24 planes con limitación).

Medido sobre 228 planes (herramienta de investigación, `61fd943` frente a este cambio), en los 141 de gimnasio:

| | Antes | Después |
|---|---|---|
| Planes con bisagra cargada 3 días o más | 8 | 0 |
| Planes con dos bisagras cargadas en una sesión | 7 | 0 |
| Planes sin tirón con curl 3 días o más | 2 | 0 |
| Series que faltan para los mínimos | 269 | 267 |
| Familias repetidas en un día | 1 | 0 |
| Planes óptimos | 5 | 5 |
| Planes con flexiones | 1 | 2 |

En la matriz de 30 (sin limitaciones) empeora un poco: series que faltan de 172 a 175, frecuencias incumplidas de 30 a 31 y familias repetidas de 1 a 2; los óptimos suben de 4 a 5.
## Paso 5: torso y pierna en días distintos (2026-12-24)

Con cuatro días o más, los días impares son de torso y los pares de pierna (con un número impar, el último queda libre). Es una fase aparte, después de la de complementarios: resta 60 puntos (heurística propia, no hay evidencia de que un reparto sea superior a otro) por cada ejercicio fuera de su día y tiene prohibido perder mínimos, frecuencias, básicos o series, subir el volumen de un músculo con meta o repetir familia. Al ajustar un plan ya repartido el reparto sigue contando, salvo para lo que se pide enfocar. Con dos o tres días las sesiones siguen siendo de cuerpo completo.

| Suma de las 30 | Antes | Con reparto |
|---|---|---|
| Ejercicios de torso o pierna fuera de su día (4 días o más) | 206 de 390 | 146 de 385 |
| Músculos bajo mínimo (series que faltan) | 52 (175) | 52 (175) |
| Frecuencias incumplidas | 31 | 30 |
| Básicos que faltan | 17 | 17 |
| Series / de core | 2237 / 71 | 2246 / 104 |
| Familias repetidas en un día | 2 | 1 |
| Días seguidos con la misma familia pesada | 10 | 7 |
| Planes óptimos | 5 | 5 |

El reparto no es completo: donde separar costaría un mínimo, el ejercicio se queda donde estaba.

## Duración con descansos largos (2026-12-24)

El solver sigue calculando con 40 s por serie y 90 s de descanso. Aparte, el plan estima lo que duraría cada sesión con 3 min de descanso en los básicos pesados, 2 en otros compuestos, 90 s en aislamientos y 3 min de aproximación por básico pesado (heurísticas), y lo dice en sus notas cuando la más larga se pasa más de 5 minutos del tiempo pedido. No cambia ningún plan. La columna `relajado` pasa a contar solo las notas de reglas rebajadas, así que los casos sin tirón dejan de marcar 1.

## Enfoque muscular (2026-12-24)

Al enfocar, cada músculo elegido tiene como suelo las series que tendría sin enfocar, y el plan dice en sus notas cuántas series lleva (o que no se han podido añadir más). No da la cifra «sin enfocar»: la de la primera búsqueda no coincidía con el plan real sin enfoque en 27 de 108 casos medidos. En los 8 casos con prioridad de la medición de investigación, ningún músculo enfocado queda por debajo (antes, glúteos en casa a 3 días bajaba de 16 a 14). La matriz no usa prioridades, así que no cambia.

## «Más variedad» (RUT-05)

Antes, «más variedad» restaba 3 puntos por serie a todo lo del plan anterior, básicos incluidos: con 4 días y 60 min solo seguían 2 de 11 básicos, y sin el mismo ejercicio no se puede comparar la carga de un plan con otro. Ahora resta en los accesorios y suma en los básicos (compuestos de los patrones básicos). Medido sobre gimnasio y 60 min (`VariedadTest`):

| Días | Básicos que siguen (antes → ahora) | Accesorios que cambian (antes → ahora) |
|---|---|---|
| 3 | 5/9 → 8/9 | 4/6 → 4/6 |
| 4 | 2/11 → 9/11 | 5/6 → 4/6 |

La matriz no cambia: sin «más variedad» no hay plan anterior que puntuar.

## Zonas que faltaban en el catálogo

Investigación midió que, con el hombro en «evitar», seguían saliendo extensiones de tríceps por encima de la cabeza, elevaciones de piernas colgado y rueda abdominal. Ahora todo lo que va por encima de la cabeza, colgado o en apoyo de brazos carga el hombro (regla en `derivar.py`), y a los curados se les añaden a mano las zonas que faltaban (`regiones_extra`, criterio propio y solo hacia más restricción).

Cambian `limitaciones.csv` y `retiradas.csv`: se retiran más ejercicios y algunos planes con limitaciones quedan más cortos. Ejemplo, gimnasio con hombro en «evitar»: de 30 a 35 retirados y de 27 a 32 series por debajo del mínimo. Dos escenarios de `GeneradorAjustesTest` se ajustan porque el plan base cambia (con la rodilla «sin carga axial» ya no entra el peso muerto convencional).

## Tope de core

El core rellenaba el tiempo libre (hasta 19 series con el hombro limitado). Ahora los ejercicios cuyo músculo principal es el core no pasan de sus series premiadas (4), salvo que se pida enfocarlo. En las 30 configuraciones las series de core bajan de 104 a 74 y hay un óptimo más (6). A cambio, la búsqueda cambia en algún caso: un músculo bajo mínimo más (53), y sube de 7 a 8 las configuraciones con una familia pesada en días seguidos (de 0 a 3 en los planes con limitaciones; son sentadillas y similares, el peso muerto sigue espaciado).
