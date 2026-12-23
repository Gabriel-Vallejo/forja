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
