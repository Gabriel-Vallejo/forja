# Matriz del generador de rutinas

Mide qué rutinas produce el solver para poder comparar antes y después de cada cambio.

- **Origen:** 30 configuraciones sintéticas (2 a 6 días; 45, 60 y 90 min; gimnasio con todo el material y casa con mancuernas y peso corporal), sin limitaciones, sobre el catálogo curado que siembra Flyway. No hay datos de personas.
- **Sustituciones:** el filtro de cada material con una sola limitación (cada zona y cada patrón con cada tipo, origen usuario). Se listan los cambios entre ejercicios sin músculo primario común.
- **Licencia:** la del repositorio; el catálogo conserva la suya por ejercicio.
- **Limitaciones:** mide el código, no el resultado en personas. No cubre limitaciones combinadas, músculos a enfocar, «más variedad», ajustes ni planes de partida.

## Ejecutar

Necesita Docker (MySQL con Testcontainers). Tarda unos 2 minutos.

```bash
cd backend
./mvnw test -Dtest=MatrizGeneradorTest                                # compara con la línea base
./mvnw test -Dtest=MatrizGeneradorTest -Dforja.matriz.escribir=true   # fija una línea base nueva
```

El resultado de cada ejecución queda en `backend/target/matriz/`, con los tiempos en `tiempos.csv`.

Falla si, en alguna configuración, sube el plan relajado, los músculos bajo el mínimo, las series que faltan, las frecuencias o los básicos incumplidos o las familias repetidas en un día, o si bajan las series de core; o si hay más sustituciones sin primario común. El objetivo y el estado del solver se guardan, pero no hacen fallar. La línea base solo se cambia a propósito, con la diferencia explicada en el PR.

## Archivos

| Archivo | Contenido |
|---|---|
| `configuraciones.csv` | Una fila por configuración. `familias_repetidas_en_dia` cuenta cada ejercicio de más de una familia en el mismo día, tenga o no alternativa |
| `planes.txt` | Ejercicios y series de cada día |
| `sustituciones.csv` | Sustituciones sin músculo primario común |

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
| Sustituciones sin primario común | 43 filas (36 en gimnasio, 7 en casa; 27 parejas distintas) |

Tiempo de reloj de `generar` (con sus alternativas) en un contenedor de 4 núcleos: media 3,2 s, máximo 4,4 s. Depende de la máquina y no se compara.

Dos ejecuciones seguidas dieron los tres archivos idénticos en la misma máquina.
