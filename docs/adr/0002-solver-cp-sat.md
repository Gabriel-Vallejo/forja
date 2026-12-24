# 0002. Generar la rutina con CP-SAT

- **Estado:** aceptada (2026-11-15)
- **Fecha:** 2026-11-15

## Contexto
La rutina semanal tiene que cumplir a la vez:
- volumen por músculo dentro de un rango,
- duración máxima por sesión,
- material disponible y lesiones,
- variedad,
- encaje con las palancas del usuario.

Además, cada elección tiene que poder explicarse («por qué hack y no barra baja»). Es un problema combinatorio de asignación con restricciones y un objetivo ponderado. Las reglas tienen que ser auditables y testeables; un LLM no puede escribir las series (ver [CONTEXT.md](../../CONTEXT.md) §1.2.A.6).

## Decisión
**OR-Tools CP-SAT** (Apache 2.0) desde Java, con este diseño:

1. **Las restricciones absolutas se aplican como filtro antes del modelo:** material, contraindicación por lesión y ejercicios que el usuario excluye. Cada ejercicio descartado guarda su motivo («sin barra», «lesión de hombro → sin press por encima de la cabeza»). Así el modelo es más pequeño y la traza de los descartes sale gratis.
2. **Las restricciones duras del modelo son pocas y siempre satisfacibles:**
   - duración máxima por sesión,
   - máximo de ejercicios por patrón y día,
   - máximo de series por patrón y día (enmienda de 2026-11-17),
   - no repetir un básico pesado en días consecutivos.
3. **El volumen y la frecuencia son metas con holgura,** no restricciones duras. Cada una tiene una variable de holgura con una penalización alta en el objetivo, así que el solver siempre devuelve un plan. Si usa holgura, la app lo dice: «con 3 días y 45 min no llegas a 10 series de espalda; te quedan 8».
   - Las series de los músculos secundarios cuentan como 0,5 (Pelland 2026).
   - Frecuencia ≥ 2 por músculo: **heurística práctica** con penalización alta por defecto, que el usuario puede bajar a 1. Con el volumen igualado, la evidencia no la exige (Schoenfeld 2019, ver [referencias](../referencias.md#frecuencia-de-entreno)).
4. **Objetivo (maximizar)**, como suma de términos con pesos en configuración y no en código:
   - cobertura de los músculos débiles y prioritarios,
   - encaje por movilidad y, con peso bajo, por palancas en tramos (ver [0007](0007-motor-de-seleccion-de-ejercicios.md)),
   - preferencias,
   - menos fatiga,
   - menos holgura.
5. **Traza:** después de resolver, se calcula la contribución de cada término del objetivo a cada ejercicio elegido, más los motivos de descarte del paso 1. El LLM solo convierte esa traza en texto.
6. **Reproducible:** parámetros fijos, semilla fija y límite de tiempo (5 s de partida **[estimación, medir en la fase 1]**). Los tests no comparan con un plan exacto: comprueban **propiedades** con generadores de semilla fija, por ejemplo «nunca supera la duración» o «con lesión de hombro no hay press por encima de la cabeza».
7. **Diagnóstico de inviabilidad:** las asunciones de CP-SAT (`addAssumptions` y la lista de asunciones que bastan para la inviabilidad) solo se usan como **herramienta de depuración**, no en el camino normal. Su resultado no es mínimo y hay errores abiertos en el tracker de OR-Tools. La holgura del punto 3 cubre el caso del usuario.

La dieta usa el mismo paquete (OR-Tools): GLOP para la programación lineal, o CP-SAT si hay raciones enteras. No necesita ADR aparte.

## Alternativas
| Opción | A favor | En contra |
|---|---|---|
| Plantillas + reglas voraces (if/else) | Simple, rápido de escribir | No equilibra objetivos a la vez; cada caso nuevo es un parche; difícil de probar con propiedades |
| Timefold Solver (Java, Apache 2.0) | Muy Java, búsqueda local buena en problemas grandes | Nuestro problema es pequeño (~7 días × ~100 ejercicios candidatos); CP-SAT da el óptimo o una cota y es más conocido |
| MILP (GLOP/SCIP o CBC) | Estándar | Las restricciones lógicas (si va este, no va aquel) se modelan peor que en CP |
| Que un LLM genere la rutina | Rápido de prototipar | No auditable ni reproducible, alucina volúmenes; contradice la regla del proyecto |

## Consecuencias
- **Gana:** un plan siempre válido para las restricciones absolutas, explicaciones trazables y tests por propiedades. También es el contenido estrella del post y de la entrevista («mi app arma la rutina con un solver»).
- **Cuesta:** hay que modelar con cuidado y ajustar los pesos (se evalúan con planes revisados a mano). Además, la librería nativa de OR-Tools va en la imagen Docker del backend: comprobar en la fase 1 que funciona en la imagen base elegida (glibc).
- **Riesgo:** el tiempo de resolución crece con el catálogo. Mitigación: el filtro previo del punto 1, el límite de tiempo y devolver la mejor solución encontrada.

## Fuentes
- [CP-SAT Solver (OR-Tools)](https://developers.google.com/optimization/cp/cp_solver)
- [CpModel.addAssumptions (Javadoc)](https://javadoc.io/static/com.google.ortools/ortools-java/9.10.4067/com/google/ortools/sat/CpModel.html) · [el núcleo de inviabilidad no es mínimo](https://groups.google.com/g/or-tools-discuss/c/qlVv2uSq1uo)
- [docs/referencias.md](../referencias.md): volumen y frecuencia

## Enmienda (2026-11-15, revisión)
- **El máximo de volumen es duro.** La holgura vale solo para el **mínimo** de volumen y para la frecuencia. Si el máximo fuera blando, unos pesos mal ajustados podrían superarlo, y el máximo es la protección contra lesiones del plan. La propiedad de test pasa a ser «nunca supera el máximo de series por músculo», en lugar de «todo músculo prioritario ≥ 2 veces», que es falsa si el usuario baja la frecuencia a 1.
- **Reproducible de verdad:** el límite es `max_deterministic_time`, no el tiempo de reloj, con un número fijo de workers. Una semilla fija con 5 s de reloj no da el mismo plan cuando se agota el tiempo.
- **La traza dice si el plan es óptimo.** Guarda `OPTIMAL` o `FEASIBLE`. Si es `FEASIBLE`, la app no dice «el mejor plan», sino «un buen plan».
- **«Por qué este y no aquel»:** para las 2-3 alternativas más cercanas a cada ejercicio elegido, se fuerza el cambio, se vuelve a resolver y se guarda la diferencia del objetivo, o la restricción que lo impide. Es lo que permite al LLM explicar la elección y no solo listar contribuciones.

## Enmienda (2026-11-16)
- **Restricciones de la entrada de limitaciones** ([0007](0007-motor-de-seleccion-de-ejercicios.md)): solo `evitar` o una restricción con origen profesional excluyen ejercicios en el filtro previo. `limitar_rango` y `limitar_carga` eligen otra variante de la escalera de sustitución. La propiedad de test «con lesión de hombro no hay press por encima de la cabeza» pasa a ser: «con `evitar` en un patrón, ningún ejercicio de ese patrón; con `limitar`, solo variantes permitidas».

## Enmienda (2026-11-17)
- **Tope de series por patrón y día (duro):** como máximo **6 series** de un mismo patrón de movimiento en una sesión (`series-maximas-por-patron-y-dia` en `application.yml`), además del máximo de ejercicios por patrón y día. Sin él, 3×60 daba 10 series de empuje horizontal el mismo día (press de banca 5 + fondos 5) y 4×60 llegaba a 7 de sentadilla. Es una heurística de entrenadores, no ciencia: pasado ese punto se suma fatiga con poco estímulo, y el volumen semanal se reparte entre días. Quedan **exentos** aislamiento, core, acarreo, pliometría, movilidad y cardio, porque cada uno mezcla músculos distintos.
- **Valor:** con 7 falló el test de 4×60 (dorsales por encima del margen del objetivo); con 5 todo pasaba, pero el pecho quedaba en 7,5 en 2×60 y en 8 en 3×45. El 6 sale de ese compromiso y depende en parte de la búsqueda (el solver suele cortar por tiempo con una solución buena, no la mejor); si cambian los pesos o el modelo, conviene revisarlo.

## Enmienda (2026-11-18)
- **Los ajustes parten del plan actual.** Como CP-SAT corta por tiempo, resolver desde cero daba otro plan: «una serie menos» de press inclinado con barra (4×60, rodilla «sin carga axial» y hombro limitado) metía 5 ejercicios, sacaba 2 y cambiaba las series de 10. Ahora la vista previa y aplicar pasan el plan actual como **partida**: pista (`addHint`) con sus series y un término que resta `cambio-plan` (50) por cada serie y cada presencia por día que cambia. El 50 es más de lo que gana una serie en el objetivo (≤ ~45) y menos que la holgura de volumen (100 por serie doble): solo cambia lo que el ajuste obliga y lo que haga falta para los mínimos. Con él, ese «menos» solo cambia el press inclinado.
- **Es blanda:** lo que ya no es candidato o cae en un día que ya no existe se ignora, así que nunca hace inviable el modelo. El hueco de un ejercicio que ya no está (mismo patrón y día) queda libre: «no recomendar» lo cambia por otro.
- **«Enfocar»** tiene `cambios-libres-enfocar` (6) sin coste; sin ellos no se movía nada. **«Más variedad»** no usa partida (pide lo contrario); con la variedad ya guardada, en el resto de ajustes la partida pesa más que `repetir-plan` y este solo desempata. **«Regenerar»** tampoco la usa.
- El objetivo que se guarda y el «por qué este y no aquel» no incluyen el coste de cambiar.

## Enmienda (2026-12-24): parámetros de búsqueda y músculos sin meta

- El solve del plan va sin cortes ni sondeo y con las restricciones lineales cargadas de una vez; el límite, los workers y la semilla no cambian. Medidas en [`eval/generador/DATASET.md`](../../eval/generador/DATASET.md).
- Un músculo sin meta ya no se penaliza como si su objetivo fuera cero. Abdominales es complementario y se busca en una segunda resolución que no puede empeorar mínimos, frecuencias ni básicos.

