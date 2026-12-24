# Mejoras del generador de rutinas: variedad, sesión, volumen, progresión y biomecánica

Fecha: 2026-11-28 · Alcance: `forja.rutina` y `forja.progresion` de `application.yml`, `database/catalogo/curado.yaml` (65 ejercicios en la copia de trabajo, con `Reverse_Flyes` recién añadido) y el solver (`ModeloRutina`, `Traza`, `E1rm`).

Este documento no repite lo que ya está en [referencias.md](../referencias.md): volumen y frecuencia (Schoenfeld 2016, 2017 y 2019, Pelland 2026), posición estirada (Maeo 2021 y 2023, Kinoshita 2023, Kobayashi 2026, Pedrosa 2026) ni la conclusión del [ADR 0007](../adr/0007-motor-de-seleccion-de-ejercicios.md) de que unilateral y bilateral, o máquina y peso libre, dan la misma hipertrofia. Aquí van las fuentes nuevas y lo que cambiarían.

## Cómo leer los niveles

| Nivel | Qué es |
|---|---|
| **A** | Metaanálisis o revisión sistemática |
| **B** | Ensayo aleatorizado que compara justo lo que se decide |
| **C** | Ensayo pequeño, población distinta (solo hombres jóvenes, desentrenados) o evidencia indirecta |
| **D** | Consenso de expertos (Delphi) |
| **H** | Heurística de entrenadores |
| **P** | Propuesta propia |

**Verificación:** cada cita con PMID se ha comprobado el 2026-11-28 contra el registro y el resumen de PubMed (E-utilities): autores, año, revista, DOI y las cifras que se citan. No he leído ningún texto completo salvo donde lo digo. Lo que no se ha podido abrir lleva **[sin verificar]**.

Finalidad: todo lo de abajo sirve para elegir y ordenar ejercicios con fines de fitness. Ninguna fuente se usa, ni se puede usar en la app, para decir que algo rehabilita, alivia, corrige o previene lesiones. Algunos resúmenes (Maeo 2024, Bourne 2017) hablan de lesiones: esa parte no se traslada a la app.

---

## 1. Variedad: qué falta en el catálogo y cómo rotar

### 1.1 Un error en `curado.yaml`

El bloque `faltan` dice que la sentadilla búlgara no está en free-exercise-db. **Sí está, dos veces.** He leído las instrucciones en `.cache/exercises.json`, cuyo SHA-256 coincide con `fuente.json`:

- `One_Leg_Barbell_Squat` (barra, nivel *expert*): «Move one foot back so that your toe is resting on the flat bench».
- `Smith_Single-Leg_Split_Squat` (multipower): «place the top of your foot on the bench».

`Suspended_Split_Squat` es la misma postura con el pie trasero en una cinta de suspensión. Hay que corregir el bloque `faltan` y añadir las dos búlgaras a la familia `zancada`.

### 1.2 Huecos por músculo e implemento

Con el catálogo curado actual, estos músculos se quedan sin ejercicio directo con algún material común:

| Músculo | Implementos con ejercicio primario hoy | Hueco |
|---|---|---|
| isquiotibiales | barra, mancuerna, máquina | sin flexión de rodilla con peso corporal o polea; con solo mancuernas no hay ninguna flexión de rodilla |
| gemelos | mancuerna, máquina | sin barra ni multipower |
| deltoides_lateral | mancuerna, polea | sin máquina (aceptable) |
| trapecio | otro (acarreos) | **sin encogimientos** |
| aductores | barra (sumo) | sin máquina de aductores |
| lumbares | barra | sin hiperextensiones |
| dorsales | — | sin ejercicio monoarticular (pullover o jalón con brazos rectos) |
| espalda_media | — | sin remo con apoyo en el pecho con mancuernas ni con barra en T (los dos sin carga axial) |
| tracción horizontal con peso corporal | — | sin remo invertido: con «solo peso corporal + barra» no hay remo |

### 1.3 Candidatos comprobados en free-exercise-db

Todos los IDs existen en el JSON fijado (commit `f00c92c`, categoría `strength`). La columna «etiqueta» es una propuesta para curar a mano; la revisión sigue siendo de Gabriel (`revisado=false`).

| Patrón o músculo | ID | Implemento | Etiqueta propuesta y motivo |
|---|---|---|---|
| zancada | `One_Leg_Barbell_Squat` | barra | búlgara; unilateral; carga_axial true |
| zancada | `Smith_Single-Leg_Split_Squat` | máquina | búlgara en multipower |
| zancada | `Dumbbell_Rear_Lunge` | mancuerna | zancada atrás; unilateral |
| zancada | `Dumbbell_Step_Ups` | mancuerna | subida al cajón; unilateral |
| zancada | `Barbell_Walking_Lunge` | barra | zancada caminando |
| sentadilla | `Smith_Machine_Squat` | máquina | sentadilla en multipower |
| curl femoral | `Standing_Leg_Curl` | máquina | curl femoral de pie; unilateral |
| curl femoral | `Natural_Glute_Ham_Raise` | peso corporal | flexión de rodilla excéntrica; cubre los flexores que no extienden la cadera (Maeo 2024, abajo) |
| curl femoral | `Ball_Leg_Curl` | otro (fitball) | flexión de rodilla sin máquina |
| bisagra | `Good_Morning` | barra | buenos días; posicion_estirada solo como evidencia indirecta (C, igual que el rumano) |
| bisagra | `Kettlebell_One-Legged_Deadlift` | kettlebell | peso muerto a una pierna; unilateral |
| bisagra | `Hyperextensions_Back_Extensions` | otro | hiperextensiones; primarios lumbares y glúteos |
| bisagra | `Pull_Through` | polea | tirón entre piernas; sin carga axial |
| aductores | `Thigh_Adductor` | máquina | aductores en máquina |
| abductores | `Thigh_Abductor` | máquina | **ojo:** no hay músculo `abductores` en `GrupoMuscular`; hay que mapearlo a `gluteos` o añadir el código |
| tracción horizontal | `Dumbbell_Incline_Row` | mancuerna | remo con apoyo en el pecho; carga_axial false |
| tracción horizontal | `Lying_T-Bar_Row` | máquina | remo en T con apoyo |
| tracción horizontal | `T-Bar_Row_with_Handle` | barra | remo en T; carga_axial true |
| tracción horizontal | `Inverted_Row` | peso corporal (barra o anillas) | remo invertido |
| tracción vertical | `Close-Grip_Front_Lat_Pulldown` | polea | jalón con agarre estrecho |
| tracción vertical | `One_Arm_Lat_Pulldown` | polea | jalón a una mano; unilateral |
| dorsales, aislamiento | `Straight-Arm_Pulldown` | polea | jalón con brazos rectos |
| press inclinado | `Leverage_Incline_Chest_Press` | máquina | press inclinado en máquina |
| aperturas | `Incline_Cable_Flye` | polea | aperturas inclinadas en polea |
| aperturas | `Low_Cable_Crossover` | polea | cruce de poleas desde abajo |
| press horizontal | `Push-Ups_With_Feet_Elevated` | peso corporal | progresión de las flexiones |
| press vertical | `Seated_Cable_Shoulder_Press` | polea | press de hombros en polea |
| press vertical | `Smith_Machine_Overhead_Shoulder_Press` | máquina | press en multipower |
| elevación lateral | `One-Arm_Side_Laterals` | mancuerna | unilateral con apoyo |
| elevación lateral | `Lying_One-Arm_Lateral_Raise` | mancuerna | tumbado de lado: la carga cae al principio del recorrido |
| deltoides posterior | `Cable_Rear_Delt_Fly` | polea | pájaros en polea |
| trapecio | `Barbell_Shrug`, `Dumbbell_Shrug` | barra, mancuerna | encogimientos |
| bíceps | `Preacher_Curl` | barra | curl predicador; la alternativa de longitud corta a la del curl inclinado (Kobayashi 2026) |
| bíceps | `Standing_Biceps_Cable_Curl` | polea | curl en polea |
| bíceps | `Spider_Curl` | barra EZ | curl araña |
| tríceps | `Close-Grip_Barbell_Bench_Press` | barra | press de banca con agarre cerrado; compuesto; ya tiene relación de fuerza con la banca (Lockie 2017, en [estandares-fuerza.md](estandares-fuerza.md)) |
| tríceps | `Lying_Close-Grip_Barbell_Triceps_Extension_Behind_The_Head` | barra | press francés hasta detrás de la cabeza: hombro flexionado; posición estirada solo indirecta (C, por Maeo 2023) |
| tríceps | `Tricep_Dumbbell_Kickback` | mancuerna | patada de tríceps |
| gemelo | `Calf_Press_On_The_Leg_Press_Machine` | máquina | rodilla extendida, como el gemelo de pie: posicion_estirada como indirecta (C, por Kinoshita 2023) |
| gemelo | `Standing_Barbell_Calf_Raise`, `Smith_Machine_Calf_Raise` | barra, máquina | cubren el hueco de la barra |
| core | `Pallof_Press`, `Side_Bridge`, `Dead_Bug`, `Ab_Crunch_Machine`, `Reverse_Crunch` | polea, peso corporal, máquina | antirrotación, plancha lateral y flexión |
| antebrazos | `Palms-Up_Dumbbell_Wrist_Curl_Over_A_Bench` | mancuerna | flexión de muñeca |

Con unos 45 ejercicios más, el catálogo pasa de 65 a unos 110 y deja de haber patrones o músculos sin opción con cualquier combinación de material corriente.

### 1.4 Cómo rotar entre mesociclos

**Evidencia:**

- **Kassiano W et al. (2022).** *J Strength Cond Res* 36(6):1753-1762. [doi:10.1519/JSC.0000000000004258](https://doi.org/10.1519/JSC.0000000000004258) · PMID 35438660 · **nivel A** (revisión sistemática de 8 estudios con 241 hombres jóvenes, sin metaanálisis).
  - Una variación **sistemática** mejora la hipertrofia regional y la fuerza dinámica.
  - Una variación **excesiva y al azar**, o con ejercicios que dan un estímulo redundante, puede empeorar las ganancias.
- **Fonseca RM et al. (2014).** *J Strength Cond Res* 28(11):3085-3092. [doi:10.1519/JSC.0000000000000539](https://doi.org/10.1519/JSC.0000000000000539) · PMID 24832974 · **nivel B/C** (49 personas, 12 semanas).
  - Con la intensidad constante y los ejercicios variados (CIVE), crecieron todas las cabezas del cuádriceps y la fuerza subió más.
  - Con un solo ejercicio, el recto femoral o el vasto medial no crecieron de forma significativa.
- **Baz-Valle E et al. (2019).** *PLoS One* 14(12):e0226989. [doi:10.1371/journal.pone.0226989](https://doi.org/10.1371/journal.pone.0226989) · PMID 31881066 · **nivel B/C** (21 hombres entrenados, 8 semanas).
  - Cambiar los ejercicios al azar en cada sesión con una app dio la misma hipertrofia y la misma fuerza que mantenerlos fijos.
  - Subió la motivación intrínseca.
  - El vasto intermedio solo creció de forma significativa en el grupo fijo.

**Lo que hace Forja hoy:**

- Dentro de una semana, penaliza repetir un ejercicio más de 2 días (`variedad: 24`).
- Entre planes, solo resta puntos al plan anterior si el usuario pide «más variedad» (`repetir-plan: 3`).
- Dentro de un mesociclo, los ejercicios son fijos. Eso cuadra con la evidencia, porque la progresión necesita repetir el ejercicio.

**Regla propuesta (P sobre A/C):**

1. **Anclas:** el compuesto de cada patrón básico (`basicos.patrones`) se mantiene **2 mesociclos** y después puede cambiar por otro de su `familia_sustitucion`. Así hay tiempo para progresar y para que el e1RM sirva de algo.
2. **Satélites:** en cada mesociclo nuevo, los aislamientos rotan por defecto, sin que el usuario lo pida. Es aplicar `evitar` + `repetir-plan` solo a los `mecanica: aislamiento` del plan anterior.
3. **Rotar hacia algo distinto, no redundante:**
   - el sustituto debe cambiar la longitud del músculo o el ángulo de la articulación (inclinado ↔ predicador; tríceps por encima de la cabeza ↔ jalón de polea; curl sentado ↔ de pie o nórdico);
   - nunca debe ser solo otro implemento con la misma postura;
   - hace falta un atributo `posicion_articular` (por ejemplo `hombro_extendido`, `hombro_flexionado`, `cadera_flexionada`, `neutra`) en `curado.yaml`;
   - la familia sola no basta, porque mancuerna y polea en la misma postura son redundantes.
4. **Nunca más de un cambio de ejercicio por mesociclo y patrón**, y nunca un cambio dentro del mesociclo salvo por dolor (escalera del ADR 0007). Así no se cae en la variación aleatoria que Kassiano desaconseja.

---

## 2. Estructura de la sesión

### 2.1 El modelo de tiempo infravalora la sesión real

Hoy el tiempo de un ejercicio es `series × (40 + 90) + 120` segundos (`ModeloRutina.restriccionesPorDia`). Le faltan tres cosas:

1. **Las unilaterales cuentan como una serie.** Un remo a una mano son dos series de trabajo seguidas, una por brazo. El ADR pide marcar `lateralidad`, pero el modelo no lo usa.
2. **Todos los descansos son de 90 s**, también en una sentadilla pesada a RIR 2.
3. **No cuenta el calentamiento.**

Dos ejemplos con la regla propuesta abajo:

| Ejercicio | Modelo actual | Con la regla propuesta | Diferencia |
|---|---|---|---|
| Remo a una mano, 3 series | 3 × 130 + 120 = 510 s | 3 × (80 + 90) + 120 = 630 s | +24 % |
| Sentadilla con barra, 4 series | 4 × 130 + 120 = 640 s | 4 × (40 + 180) + 120 + calentamiento 2 × (30 + 60) = 1 180 s | +84 % |

Con dos básicos pesados y un par de unilaterales, una sesión que el solver da por buena para 60 min pasa fácilmente de 75. **Esto choca con la promesa de duración, no con una fuente:** es aritmética.

### 2.2 Descansos según el tipo de ejercicio

- **Singer A et al. (2024).** *Front Sports Act Living* 6:1429789. [doi:10.3389/fspor.2024.1429789](https://doi.org/10.3389/fspor.2024.1429789) · PMID 39205815 · **nivel A** (metaanálisis bayesiano de 9 estudios y 19 medidas).
  - Descansar más de 60 s da un beneficio pequeño en hipertrofia.
  - Por encima de 90 s no se detectan diferencias apreciables.
- **Schoenfeld BJ et al. (2016).** *J Strength Cond Res* 30(7):1805-1812. [doi:10.1519/JSC.0000000000001272](https://doi.org/10.1519/JSC.0000000000001272) · PMID 26605807 · **nivel B** (21 hombres entrenados).
  - 3 min frente a 1 min, con 7 ejercicios mayormente compuestos: más fuerza en sentadilla y banca y más grosor del muslo anterior con 3 min.
- **Grgic J et al. (2017).** *Eur J Sport Sci* 17(8):983-993. [doi:10.1080/17461391.2017.1340524](https://doi.org/10.1080/17461391.2017.1340524) · PMID 28641044 · **nivel A** (6 estudios). Los descansos largos y los cortos pueden servir; en entrenados apunta a una posible ventaja de los largos.

**Consecuencia:** 90 s está bien para los aislamientos. En los compuestos pesados es corto para la fuerza y además no es lo que hace la gente, así que el reloj miente.

**Regla:** `tiempos.descanso-por-tipo`:

| Tipo | Descanso |
|---|---|
| Compuesto con `carga_axial: true` | 180 s (B + H) |
| Resto de compuestos | 120 s (A + H) |
| Aislamiento | 90 s (A) |

El texto de la app lo dice así: «más de 90 s no suma músculo, pero en los básicos te deja mover más kilos».

### 2.3 Series unilaterales

- **Kassiano W et al. (2025).** *Sports Med* 55(4):923-936. [doi:10.1007/s40279-024-02169-z](https://doi.org/10.1007/s40279-024-02169-z) · PMID 39794667 · **nivel A** (9 estudios).
  - La hipertrofia es igual con unilateral y con bilateral.
  - La fuerza es específica: la bilateral sube más la fuerza bilateral, y la unilateral, la unilateral.

**Regla (P):**

- Con `lateralidad: unilateral`, el tiempo de trabajo por serie se dobla (`segundos-por-serie × 2`) y el descanso no cambia.
- Las series siguen contando como **una** para el volumen del músculo. Cada lado hace sus series, así que no se dobla el volumen.
- Como la hipertrofia es igual, con poco tiempo el solver prefiere solo la variante bilateral de la misma familia, que ahora le sale más barata en tiempo. No hace falta ningún peso nuevo.

### 2.4 Series de calentamiento

- **Ribeiro AS et al. (2014).** *Percept Mot Skills* 119(1):133-145. [doi:10.2466/25.29.PMS.119c17z7](https://doi.org/10.2466/25.29.PMS.119c17z7) · PMID 25153744 · **nivel C** (15 hombres).
  - Ningún calentamiento (específico, aeróbico ni combinado) cambió las repeticiones hasta el fallo al 80 %.
- **Ribeiro B et al. (2020).** *Int J Environ Res Public Health* 17(18):6882. [doi:10.3390/ijerph17186882](https://doi.org/10.3390/ijerph17186882) · PMID 32971729 · **nivel C** (40 hombres entrenados).
  - En sentadilla rindió mejor (más velocidad) calentar con 6 repeticiones al 80 % de la carga de trabajo.
  - En banca rindió mejor calentar con 2 × 6 al 40 % y al 80 %.
  - Pocas repeticiones con carga muy baja no bastan.
- **Iversen VM et al. (2021).** *Sports Med* 51(10):2079-2095. [doi:10.1007/s40279-021-01490-1](https://doi.org/10.1007/s40279-021-01490-1) · PMID 34125411 · **nivel C** (revisión narrativa). Recomienda limitarse a calentamientos **específicos del ejercicio** y estirar solo si el objetivo es flexibilidad.
- **Fradkin AJ et al. (2010).** *J Strength Cond Res* 24(1):140-148. [doi:10.1519/JSC.0b013e3181c643a0](https://doi.org/10.1519/JSC.0b013e3181c643a0) · PMID 19996770 · **nivel A**, pero sobre rendimiento deportivo en general: el calentamiento mejoró el 79 % de los criterios medidos.

**Regla (H con apoyo C):**

- **Primer compuesto de cada patrón en la sesión:** 2 series de aproximación, de unas 8 repeticiones al ~50 % de la carga de trabajo y unas 4 al ~75-80 %.
- **Aislamientos y compuestos que siguen a otro del mismo patrón:** nada.
- **Tiempo:** cada aproximación suma 30 s de trabajo y 60 s de descanso.
- **Registro:** `calentamiento = true` en `SerieEntrada`. Ya existe y ya no cuenta para la progresión.
- **Texto:** «sirve para que la primera serie de trabajo salga bien», sin hablar de lesiones.

### 2.5 Orden de los ejercicios

- **Nunes JP et al. (2021).** *Eur J Sport Sci* 21(2):149-157. [doi:10.1080/17461391.2020.1733672](https://doi.org/10.1080/17461391.2020.1733672) · PMID 32077380 · **nivel A** (11 estudios).
  - **Hipertrofia:** el orden no influye (ES = 0,03).
  - **Fuerza:** cada ejercicio gana más cuando va al principio. Los multiarticulares ganan más primero (ES = 0,32) y los monoarticulares, también primero (ES = −0,58).

**Lo que hace Forja hoy** (`Traza.ORDEN_DEL_DIA`): compuestos primero, luego aislados y, a igualdad, la posición estirada. No mira las prioridades del usuario.

**Regla (A + H):**

1. Básico pesado con carga axial.
2. Ejercicios del **músculo prioritario** («enfocar»), aunque sean aislamientos: si la fuerza va a donde va el orden, que vaya a lo que el usuario eligió.
3. Resto de compuestos.
4. Aislamientos, con la posición estirada primero.
5. Core y acarreos al final, porque fatigan el tronco que sujeta los básicos (H).

### 2.6 Superseries para sesiones cortas

- **Zhang X et al. (2025).** *Sports Med* 55(4):953-975. [doi:10.1007/s40279-025-02176-8](https://doi.org/10.1007/s40279-025-02176-8) · PMID 39903375 · **nivel A** (19 estudios y 313 personas; los datos crónicos son pocos).
  - Las superseries acortan la sesión y no cambian la fuerza máxima ni la hipertrofia a largo plazo.
  - Las de **agonista-antagonista** mantienen el volumen.
  - Las del mismo músculo lo pierden.
  - Suben el RPE y el daño muscular.
- Iversen 2021: las superseries, las series descendentes y el *rest-pause* recortan el tiempo más o menos a la mitad con el mismo volumen.

**Regla (A + P):** con `minutos ≤ 45`, o si la duración es la restricción que limita, se pueden emparejar dos aislamientos sin músculos primarios en común (bíceps con tríceps, elevación lateral con gemelo, curl femoral con extensión de cuádriceps).

- Un par cuesta `2 × serie + 1 × descanso`.
- En el plan se presenta como «A1/A2».
- Los básicos con carga axial nunca van en superserie (H).

---

## 3. Volumen por músculo, deltoides, fallo y posición estirada

### 3.1 Proximidad al fallo: la configuración ya cuadra

- **Robinson ZP et al. (2024).** *Sports Med* 54(9):2209-2231. [doi:10.1007/s40279-024-02069-2](https://doi.org/10.1007/s40279-024-02069-2) · PMID 38970765 · **nivel A** (metarregresiones exploratorias, con el RIR estimado por los autores).
  - La hipertrofia mejora cuanto más cerca del fallo acaba la serie.
  - La fuerza es parecida en un rango amplio de RIR.
- **Refalo MC et al. (2023).** *Sports Med* 53(3):649-665. [doi:10.1007/s40279-022-01784-y](https://doi.org/10.1007/s40279-022-01784-y) · PMID 36334240 · **nivel A** (15 estudios).
  - Llegar al fallo muscular momentáneo frente a no llegar no da ventaja (ES = 0,12, IC −0,13 a 0,37).
  - La relación con la proximidad al fallo puede no ser lineal.
- **Halperin I et al. (2022).** *Sports Med* 52(2):377-390. [doi:10.1007/s40279-021-01559-x](https://doi.org/10.1007/s40279-021-01559-x) · PMID 34542869 · **nivel A** (12 estudios y 414 personas).
  - De media, la gente se equivoca en ~0,95 repeticiones al predecir cuántas le quedan.
  - Acierta más cerca del fallo, con más carga y en las series finales.
  - La experiencia no cambia la precisión.

`compuestos rir 2` y `aislados rir 1` encajan con las tres fuentes. **Ajuste (H):** la última serie de cada aislamiento a RIR 0-1. Un fallo puntual en un aislamiento cuesta poco, y el RIR declarado se calibra mejor cerca del fallo (Halperin).

### 3.2 Volumen semanal y por sesión

`minimo 10 / objetivo 14 / maximo 20` sigue siendo una heurística de RP (nivel H) que cabe dentro de la dosis-respuesta de Pelland 2026. Matices nuevos:

- **Iversen 2021 (C):** con 4 series semanales por músculo en un rango de 6-15 RM ya se gana. Para usuarios con muy poco tiempo, el mínimo de 10 se podría bajar a 6-8 con el aviso «con menos tiempo, menos volumen: sigue sirviendo».
- **Gentil P et al. (2013).** *Appl Physiol Nutr Metab* 38(3):341-344. [doi:10.1139/apnm-2012-0176](https://doi.org/10.1139/apnm-2012-0176) · PMID 23537028 · **nivel C** (29 desentrenados, 10 semanas).
- **de França HS et al. (2015).** *Appl Physiol Nutr Metab* 40(8):822-826. [doi:10.1139/apnm-2015-0109](https://doi.org/10.1139/apnm-2015-0109) · PMID 26244600 · **nivel C** (20 entrenados, 8 semanas).
  - En los dos, añadir curl y extensión de codo al jalón y a la banca no dio más brazo ni más fuerza.
  - Consecuencia: con poco tiempo, que el solver deje que las medias series de los compuestos cubran bíceps y tríceps antes de recortar compuestos. Hoy `serie-compuesto: 4` ya empuja en ese sentido; basta con comprobarlo en la evaluación.
- **Por sesión:** un preprint de Remmert, Pelland, Robinson, Hinson y Zourdos en SportRxiv sitúa en unas 11 series fraccionales el punto a partir del cual no se detecta más hipertrofia por sesión. **[sin verificar]**: la página devuelve 403, solo lo he visto citado en notas de prensa y no está revisado por pares. El tope actual de 6 series directas por músculo y día (`series-maximas-por-musculo-y-dia`), con sus secundarios a medias, queda por debajo de esa cifra. **No contradice nada; queda como H.**

### 3.3 Las tres porciones del deltoides

- **Larsen S et al. (2025).** *Front Physiol* 16:1611468. [doi:10.3389/fphys.2025.1611468](https://doi.org/10.3389/fphys.2025.1611468) · PMID 40692697 · **nivel B** (24 entrenados, diseño intrasujeto).
  - 5 series de elevaciones laterales al fallo, 2 veces por semana (10 series directas a la semana), durante 8 semanas: el deltoides lateral creció un 3,3-4,6 %.
  - Con **mancuerna y con polea, lo mismo**.
  - Respalda el `objetivo: 10` del lateral y que mancuerna y polea son intercambiables por material sin preferir ninguna.
- **Posterior** (`minimo 6, objetivo 10`): no he encontrado ningún ensayo de hipertrofia que lo fije. Es una heurística (H), igual que ahora.
- **Anterior sin meta:** razonable, porque cobra medias series de todos los presses, pero **[sin verificar]**: no he encontrado un ensayo de hipertrofia del deltoides anterior solo con presses.

### 3.4 Posición estirada: lo nuevo

- **Larsen S et al. (2025).** *J Sports Sci* 43(2):210-221. [doi:10.1080/02640414.2024.2444713](https://doi.org/10.1080/02640414.2024.2444713) · PMID 39699974 · **nivel B** (22 desentrenados).
  - En la extensión de rodilla, la cadera a 40° de flexión (respaldo reclinado) hizo crecer más el recto femoral que a 90°.
  - En el vasto lateral, sin diferencia.
  - Confirma el comentario de `curado.yaml` sobre `Leg_Extensions`.
  - **Regla:** consejo de ejecución «si la máquina deja, reclina el respaldo» (B). No cambia `posicion_estirada`.
- **Pedrosa GF et al. (2022).** *Eur J Sport Sci* 22(8):1250-1260. [doi:10.1080/17461391.2021.1927199](https://doi.org/10.1080/17461391.2021.1927199) · PMID 33977835 · **nivel B/C** (45 mujeres desentrenadas). En la extensión de rodilla, el recorrido parcial en la parte de rodilla flexionada (100-65°) dio más hipertrofia regional que el completo.
- **Kassiano W et al. (2023).** *J Strength Cond Res* 37(9):1746-1753. [doi:10.1519/JSC.0000000000004460](https://doi.org/10.1519/JSC.0000000000004460) · PMID 37015016 · **nivel B/C** (42 mujeres jóvenes). En el gemelo, el parcial en la parte estirada creció más que el recorrido completo en el gemelo medial (+15,2 % frente a +6,7 %).
- **Larsen S et al. (2025).** *Front Psychol* 16:1494323. [doi:10.3389/fpsyg.2025.1494323](https://doi.org/10.3389/fpsyg.2025.1494323) · PMID 39995432 · **nivel B/C**. Añadir parciales después del fallo favoreció la hipertrofia del gemelo. He leído el resumen, pero no he comprobado las cifras exactas.
- **Wolf M et al. (2026).** *Sports Med Health Sci* 8(1):34-42. [doi:10.1016/j.smhs.2025.03.001](https://doi.org/10.1016/j.smhs.2025.03.001) · PMID 41646176 · **nivel A** (revisión sistemática de 8 estudios). Entrenar en longitudes largas **puede** dar más hipertrofia, pero la evidencia es mixta.

**Regla (B/C):** para los ejercicios de gemelo y de extensión de rodilla, una técnica opcional en la última serie de cada sesión: «cuando no salga otra completa, sigue con medias repeticiones en la parte de abajo». Se puede implementar como un atributo nuevo `parciales_estiradas: true` en el catálogo y un texto en el plan. No cambia el volumen que cuenta el solver.

---

## 4. Progresión y deload

### 4.1 Doble progresión: cuadra

- **Plotkin D et al. (2022).** *PeerJ* 10:e14142. [doi:10.7717/peerj.14142](https://doi.org/10.7717/peerj.14142) · PMID 36199287 · **nivel B** (43 entrenados, 8 semanas).
  - Progresar subiendo repeticiones con la carga fija rinde igual que subir carga.
  - El recto femoral se inclinó un poco a favor de las repeticiones y la fuerza, un poco a favor de la carga.
  - Respalda la doble progresión actual (subir carga al completar el rango alto).
- **Schoenfeld BJ et al. (2017).** *J Strength Cond Res* 31(12):3508-3523. [doi:10.1519/JSC.0000000000002200](https://doi.org/10.1519/JSC.0000000000002200) · PMID 28834797 · **nivel A** (21 estudios).
  - Con carga baja (≤ 60 % del 1RM) y alta, la hipertrofia es igual cuando se llega al fallo.
  - El 1RM sube más con carga alta.
  - Respalda los rangos 6-10 en compuestos y 10-15 en aislados.

### 4.2 Incrementos: aquí sí hay un problema

`polea: 5.0` y `maquina: 5.0` son los mismos para un jalón que para una elevación lateral en polea. Si la elevación va con 7,5 kg, saltar 5 kg es un +67 %: la siguiente sesión no llega al rango bajo y el usuario se queda atascado. No es un dato de ningún estudio, es aritmética, pero contradice la lógica de Plotkin 2022 (progresar por repeticiones cuando la carga no puede subir poco).

**Regla (P):**

- El incremento es `min(incremento_implemento, 10 % de la carga actual)`, redondeado al escalón del implemento.
- Si el escalón mínimo es más del 10 %, no se sube la carga: se amplía el rango de repeticiones hasta +5 por encima del máximo y después se sube.
- En los aislamientos con polea o máquina, el incremento por defecto es 2,5 kg (H).

### 4.3 El e1RM que decide el deload

Dos problemas en `E1rm` y `MaquinaProgresion`:

1. **El e1RM ignora el RIR.** Epley con las repeticiones hechas trata 8 repeticiones a RIR 3 igual que 8 al fallo. Si un usuario sube la carga y declara el mismo RIR, bien; pero si un día deja más repeticiones en reserva, parece un estancamiento.
   - **Regla (P):** usar `repeticiones + rir` en Epley cuando haya RIR registrado, con el límite `e1rm-repeticiones-maximas` aplicado a esa suma.
   - Halperin 2022 da un error medio de ~1 repetición: es ruido aceptable frente a ignorar el dato.
2. **Con `e1rm-repeticiones-maximas: 12`, los aislados (10-15) casi nunca cuentan.** Un curl a 13-15 repeticiones no da e1RM y el deload no salta nunca por esos ejercicios.
   - **Regla (P):** en los aislados, estancarse significa que no ha subido ni la carga ni el total de repeticiones con la misma carga en `semanas`.

### 4.4 Deload

- **Coleman M et al. (2024).** *PeerJ* 12:e16777. [doi:10.7717/peerj.16777](https://doi.org/10.7717/peerj.16777) · PMID 38274324 · **nivel B** (39 entrenados, 9 semanas).
  - Una semana **sin entrenar** a mitad del programa no cambió la hipertrofia de las piernas.
  - Empeoró un poco la fuerza isométrica y la dinámica frente a no parar.
- **Bell L et al. (2023).** *Sports Med Open* 9:87. [doi:10.1186/s40798-023-00633-0](https://doi.org/10.1186/s40798-023-00633-0) · PMID 37730925 · **nivel D** (Delphi con 21-34 entrenadores). Define el deload como «un periodo de menos estrés de entrenamiento para reducir la fatiga física y mental, recuperar y preparar lo siguiente». Las cifras concretas de reducción no las he leído en el texto completo: **[sin verificar]**.

**Consecuencia:** el deload actual (×0,9 de carga y la mitad de series) reduce sin parar, que es justo lo que Coleman sugiere frente a dejar de entrenar. **Regla:** que no se convierta nunca en «semana libre», y no programar deloads fijos por calendario para el objetivo de hipertrofia. Que salten solo por estancamiento o porque el usuario lo pida (B + D).

---

## 5. Biomecánica aplicable a la selección

### 5.1 La sentadilla y el hip thrust no hacen crecer los isquios

Esto **contradice el etiquetado actual**.

- **Kubo K et al. (2019).** *Eur J Appl Physiol* 119(9):1933-1942. [doi:10.1007/s00421-019-04181-y](https://doi.org/10.1007/s00421-019-04181-y) · PMID 31230110 · **nivel B/C** (17 hombres, 10 semanas).
  - Ni la sentadilla completa ni la media cambiaron el volumen de **isquiotibiales** ni de **recto femoral**.
  - La completa hizo crecer más los **aductores** (+6,2 % frente a +2,7 %) y el **glúteo mayor** (+6,7 % frente a +2,2 %).
- **Plotkin DL et al. (2023).** *Front Physiol* 14:1279170. [doi:10.3389/fphys.2023.1279170](https://doi.org/10.3389/fphys.2023.1279170) · PMID 37877099 (corrección en *Front Physiol* 2026;17:1987823) · **nivel B** (34 desentrenados, 9 semanas).
  - Hip thrust y sentadilla dieron una hipertrofia del glúteo parecida.
  - Los isquios apenas crecieron en ninguno de los dos.
  - El cuádriceps creció más con la sentadilla.

**En `curado.yaml`:**

- `Barbell_Squat`, `Front_Barbell_Squat`, `Hack_Squat`, `Leg_Press`, las tres zancadas y `Barbell_Hip_Thrust` llevan `isquiotibiales` como secundario y cobran 0,5 series cada vez. El solver cree que la semana tiene más volumen de isquios del que tiene.
  - **Regla (B):** quitar `isquiotibiales` de los secundarios de las sentadillas, las zancadas, la prensa y el hip thrust.
- `Barbell_Squat` no lleva `aductores` como secundario, y Kubo dice que crecen.
  - **Regla (B/C):** añadir `aductores` a las sentadillas con barra de recorrido completo. La prensa, con rango reducido, no.

### 5.2 Isquios: hace falta flexión de rodilla y bisagra

- **Maeo S et al. (2024).** *Med Sci Sports Exerc* 56(10):1893-1905. [doi:10.1249/MSS.0000000000003490](https://doi.org/10.1249/MSS.0000000000003490) · PMID 38857522 · **nivel B** (42 hombres, 12 semanas).
  - El curl excéntrico con la cadera flexionada hizo crecer más los isquios (+18 % frente a +11 %) que el nórdico.
  - El nórdico hizo crecer más los flexores de rodilla que **no** extienden la cadera.
  - La hipertrofia es específica del ejercicio.
- **Bourne MN et al. (2017).** *Br J Sports Med* 51(5):469-477. [doi:10.1136/bjsports-2016-096130](https://doi.org/10.1136/bjsports-2016-096130) · PMID 27660368 · **nivel C** (30 hombres). La extensión de cadera puede hacer crecer más la porción larga del bíceps femoral; los dos ejercicios hicieron crecer el semitendinoso.

**Regla (B):** cada semana, una meta dura de al menos un ejercicio de **flexión de rodilla** (familia `curl_femoral`) y al menos uno de **bisagra**, si el material lo permite.

- Se modela como los básicos: dos patrones más en `basicos`, o un «básico de músculo» `isquiotibiales: [curl_femoral, bisagra]`.
- Con solo mancuernas no hay flexión de rodilla en el catálogo: hace falta `Natural_Glute_Ham_Raise` o `Ball_Leg_Curl` (tabla 1.3).

### 5.3 Cuádriceps: el recto femoral necesita la extensión

Kubo 2019 dice que el recto femoral no crece con la sentadilla. Fonseca 2014 dice que solo crece si se varía el ejercicio. Larsen 2025 dice que crece más con la extensión reclinada.

**Regla (B):** si hay máquina, al menos un ejercicio de la familia `extension_cuadriceps` por semana para quien tenga el cuádriceps como prioridad, o siempre con 4 días o más (con menos días es H: no hay tiempo para todo).

### 5.4 Elección libre donde la evidencia dice que da igual

- **Haugen ME et al. (2023).** *BMC Sports Sci Med Rehabil* 15:103. [doi:10.1186/s13102-023-00713-4](https://doi.org/10.1186/s13102-023-00713-4) · PMID 37582807 · **nivel A** (13 estudios).
  - Peso libre y máquina dan la misma hipertrofia (SMD = −0,055).
  - La fuerza es específica de la modalidad.
- Con Kassiano 2025 (unilateral = bilateral) y Larsen 2025 (mancuerna = polea en la elevación lateral): el solver no debe premiar ningún implemento por hipertrofia. **Hoy no lo hace; que siga así.** Para el objetivo de fuerza, el ejercicio que se mide (sentadilla, banca, peso muerto) tiene que estar en el plan, porque la fuerza es específica.

### 5.5 Pecho inclinado

No he encontrado ningún ensayo de hipertrofia que compare press inclinado y plano en la porción clavicular. Lo que hay es EMG o mediciones de una sola sesión. **[sin verificar]** como regla de hipertrofia: si Forja reparte press plano e inclinado, es una heurística (H).

---

## 6. Dónde choca la configuración actual con la evidencia o con la aritmética

| # | Dónde | Qué pasa | Fuente |
|---|---|---|---|
| 1 | `curado.yaml`, bloque `faltan` | La búlgara sí está: `One_Leg_Barbell_Squat` y `Smith_Single-Leg_Split_Squat` | Dataset fijado |
| 2 | `curado.yaml`, secundarios | Isquios como secundario en sentadillas, zancadas, prensa y hip thrust: el solver cuenta volumen de isquios que no crece | Kubo 2019, Plotkin 2023 (B) |
| 3 | `curado.yaml`, secundarios | La sentadilla completa no cuenta los aductores, que sí crecen | Kubo 2019 (B/C) |
| 4 | `tiempos` y `ModeloRutina` | Unilateral contada como una serie, descanso plano de 90 s y sin calentamiento: la sesión real dura más de lo que promete | Aritmética; Schoenfeld 2016 (B) |
| 5 | `incrementos-kg` | +5 kg en polea y máquina para aislamientos ligeros: saltos del 50 % o más | Aritmética; Plotkin 2022 (B) |
| 6 | `E1rm` y `deload` | El e1RM ignora el RIR, y los aislados de más de 12 repeticiones no cuentan nunca para el deload | Halperin 2022 (A); P |
| 7 | `Traza.ORDEN_DEL_DIA` | No pone primero el músculo prioritario | Nunes 2021 (A) |

Lo que **cuadra** y no hay que tocar:

- RIR 2 en compuestos y 1 en aislados (Robinson 2024, Refalo 2023);
- la doble progresión (Plotkin 2022);
- un deload que reduce sin parar (Coleman 2024);
- el objetivo de 10 series del deltoides lateral (Larsen 2025);
- los ejercicios fijos dentro del mesociclo (Kassiano 2022);
- no premiar implementos (Haugen 2023, Kassiano 2025).

---

## 7. Mejoras ordenadas por impacto y esfuerzo

El orden es primero el impacto (cuánto mejora la rutina o la promesa de la app) y, a igual impacto, el menor esfuerzo. Esfuerzo: **bajo** = YAML o configuración; **medio** = cambio acotado en el solver o en la progresión, con tests; **alto** = variables o restricciones nuevas en CP-SAT.

| # | Mejora | Regla implementable | Fuente | Nivel | Impacto | Esfuerzo |
|---|---|---|---|---|---|---|
| 1 | Quitar isquios falsos | En `curado.yaml`, fuera `isquiotibiales` de los secundarios de `Barbell_Squat`, `Front_Barbell_Squat`, `Hack_Squat`, `Leg_Press`, `Barbell_Lunge`, `Dumbbell_Lunges`, `Split_Squat_with_Dumbbells` y `Barbell_Hip_Thrust`; añadir `aductores` a `Barbell_Squat` y `Front_Barbell_Squat` | Kubo 2019 (PMID 31230110), Plotkin 2023 (PMID 37877099) | B | Alto | Bajo |
| 2 | Tiempo real de la sesión | `descanso-por-tipo` (axial 180 s, compuesto 120 s, aislado 90 s); `segundos-por-serie × 2` si `lateralidad = unilateral`; +2 × (30 + 60) s en el primer compuesto de cada patrón del día | Singer 2024 (PMID 39205815), Schoenfeld 2016 (PMID 26605807), Ribeiro 2020 (PMID 32971729), Iversen 2021 (PMID 34125411) | A/B + P | Alto | Medio |
| 3 | Isquios con dos funciones | Meta semanal con holgura: ≥ 1 ejercicio `curl_femoral` y ≥ 1 `bisagra` con isquios como primario, si hay material | Maeo 2024 (PMID 38857522), Maeo 2021 (ya citado), Bourne 2017 (PMID 27660368) | B | Alto | Medio |
| 4 | Ampliar el catálogo curado | Curar los ~45 IDs de la tabla 1.3 (búlgaras, curl femoral de pie y nórdico asistido, remo con apoyo, remo invertido, encogimientos, aductores, pullover y jalón con brazos rectos, gemelo en prensa…) y corregir el bloque `faltan` | free-exercise-db `f00c92c` (Unlicense) | — | Alto | Bajo |
| 5 | Incrementos relativos | `incremento = min(incremento_implemento, 10 % de la carga)`; si el escalón supera el 10 %, ampliar el rango +5 repeticiones antes de subir; aislados en polea o máquina, 2,5 kg | Plotkin 2022 (PMID 36199287) | B + P | Medio-alto | Bajo |
| 6 | Rotación entre mesociclos | Anclas (compuesto de cada básico) fijas 2 mesociclos; aislamientos rotan por defecto en cada mesociclo hacia otra `posicion_articular`; ≤ 1 cambio por patrón y mesociclo; nunca dentro del mesociclo salvo por dolor | Kassiano 2022 (PMID 35438660), Fonseca 2014 (PMID 24832974), Baz-Valle 2019 (PMID 31881066) | A/C + P | Medio-alto | Medio |
| 7 | e1RM con RIR y estancamiento de aislados | Epley con `repeticiones + rir` cuando haya RIR; en los aislados, estancarse es no subir ni la carga ni las repeticiones con la misma carga en `semanas` | Halperin 2022 (PMID 34542869) | A + P | Medio | Bajo |
| 8 | Orden con prioridades | Básico axial → músculo prioritario → resto de compuestos → aislados (estirada primero) → core y acarreos | Nunes 2021 (PMID 32077380) | A + H | Medio | Bajo |
| 9 | Recto femoral | Con máquina y (cuádriceps prioritario o ≥ 4 días), ≥ 1 ejercicio `extension_cuadriceps` por semana; consejo «reclina el respaldo» | Larsen 2025 (PMID 39699974), Kubo 2019, Fonseca 2014 | B | Medio | Bajo |
| 10 | Parciales en posición estirada | Atributo `parciales_estiradas` en gemelo y extensión de rodilla; texto opcional para la última serie; no cambia el volumen | Kassiano 2023 (PMID 37015016), Pedrosa 2022 (PMID 33977835), Larsen 2025 (PMID 39995432), Wolf 2026 (PMID 41646176) | B/C | Bajo-medio | Bajo |
| 11 | Superseries en sesiones cortas | Con `minutos ≤ 45` o la duración como restricción activa: pares de aislamientos sin primarios comunes; coste del par `2 × serie + 1 × descanso`; nunca con básicos axiales | Zhang 2025 (PMID 39903375), Iversen 2021 | A + H | Medio | Alto |
| 12 | Volumen mínimo con poco tiempo | Con ≤ 3 días y ≤ 45 min, `minimo` 6-8 en lugar de 10, con aviso; dejar que las medias series de los compuestos cubran bíceps y tríceps | Iversen 2021, Gentil 2013 (PMID 23537028), de França 2015 (PMID 26244600) | C + H | Bajo-medio | Bajo |
| 13 | Deload sin «semana libre» | Mantener ×0,9 de carga y ×0,5 de series; sin deload fijo por calendario para hipertrofia; solo por estancamiento o a petición del usuario | Coleman 2024 (PMID 38274324), Bell 2023 (PMID 37730925) | B + D | Bajo | Bajo |
| 14 | Última serie de aislamientos más cerca del fallo | RIR 0-1 en la última serie de cada aislamiento | Robinson 2024 (PMID 38970765), Refalo 2023 (PMID 36334240), Halperin 2022 | A + H | Bajo | Bajo |

## Lo que no he podido verificar

- **Preprint de Remmert, Pelland et al. sobre el volumen por sesión** (~11 series fraccionales): SportRxiv devuelve 403. No está revisado por pares. Solo lo he visto en notas de prensa.
- **Cifras concretas de reducción del Delphi de Bell 2023:** solo he leído el resumen.
- **Hipertrofia del deltoides anterior solo con presses**, y **del posterior con un volumen dado**: no he encontrado ensayos.
- **Press inclinado frente a plano para la porción clavicular:** no he encontrado ningún ensayo de hipertrofia con medición crónica.
- **Larsen 2025 (parciales tras el fallo):** solo la dirección del efecto; no he comprobado las cifras exactas del resumen.
- Ningún texto completo leído: todas las cifras salen de los resúmenes de PubMed.

---

## 8. Qué está hecho (2026-12-22)

**Actualización del 2026-12-23:** las filas 1 y 5 ya no están pendientes. Desde el PR 6, las sentadillas, prensas y hip thrust no cuentan isquios como secundario (ver [seguimiento.md](seguimiento.md)), y si el salto de carga no cabe se mantiene el peso y se pide una repetición más. La fila 3 sigue pendiente. El estado vigente y las decisiones nuevas están en la [auditoría integral](auditoria-integral-generador-2026.md).

Contrastado con el código y `curado.yaml`, sin volver a comprobar las citas. Nada de lo pendiente está aprobado: aplicarlo es decisión de Gabriel.

| # | Mejora | Estado en el código |
|---|---|---|
| 1 | Isquios falsos | **Pendiente.** Los 8 ejercicios de la regla siguen con `isquiotibiales` como secundario |
| 2 | Tiempo real de la sesión | **En parte:** la serie unilateral ya suma el trabajo del segundo lado. Faltan el descanso por tipo y el calentamiento |
| 3 | Isquios con dos funciones | Pendiente |
| 4 | Catálogo | **En parte:** búlgara (ficha propia), `Reverse_Flyes` y bloque `faltan` vacío. 65 ejercicios de free-exercise-db curados; el resto de la tabla 1.3, sin curar |
| 5 | Incrementos relativos | Pendiente: siguen fijos (5 kg en polea y máquina) |
| 6 | Rotación entre mesociclos | Pendiente |
| 7 | e1RM con RIR | Pendiente: `E1rm` usa solo las repeticiones |
| 8 | Orden con prioridades | Pendiente: `Traza.ORDEN_DEL_DIA` no mira la prioridad |
| 9 y 10 | Recto femoral y parciales | Pendiente |
| 11 y 12 | Superseries y volumen mínimo | Pendiente |
| 13 | Deload sin semana libre | **Cumplido:** reduce carga y series, solo por estancamiento |
| 14 | Última serie de aislamientos | Pendiente |

**Por dónde empezaría (recomendación):** la 1 y la 5. Son de esfuerzo bajo, la primera corrige un recuento de volumen y la segunda evita saltos de carga imposibles. La 1 cambia las rutinas que salen, así que conviene verla junto a la revisión del fisio.
