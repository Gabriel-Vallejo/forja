# Mejoras propuestas

Backlog de la investigación del 2026-12-22. Cada fila acaba en algo que se puede medir. El código lo lleva el thread de desarrollo; aquí no hay cambios de código. Las mejoras anteriores del generador siguen en [mejoras-generador.md](mejoras-generador.md) (sección 7); aquí solo se citan si hay datos nuevos.

## Resumen

| Grupo | Propuestas | Quién decide |
|---|---|---|
| **A. Seguras y de bajo riesgo** | INV-01 a INV-08, INV-27 a INV-29 | Desarrollo, con revisión normal |
| **B. Decisión de producto** | INV-09 a INV-17, INV-24, INV-25 | Gabriel |
| **C. Con profesional sanitario** | INV-18 a INV-21, INV-26 | Gabriel y un profesional |
| **D. Con datos reales** | INV-22, INV-23 | Gabriel, con consentimientos |

**Estado a 2026-12-22, 16:06 UTC.** Los PR 6, 11, 15, 16, 19, 20 y 21 están fusionados en `main`. Eso no significa publicado ni desplegado.

| Propuesta | Estado |
|---|---|
| INV-01, INV-02, INV-03 | En `main` (PR 6) |
| INV-09, INV-10, INV-11 | En `main` (PR 6) y medidas en [seguimiento.md](seguimiento.md) |
| INV-04 | En `main` (PR 11), pero sin cumplir: 23 de 44 en el lote ciego, **no llega a la meta**. «Cuéntame» sigue oculta |
| INV-26 | Elegida por Gabriel el 2026-12-22. [Diseño](diseno-cuentame.md) en `main` (PR 15), oculto y desactivado; falta el sanitario |
| INV-27 | En `main` (PR 16), con un test sobre el catálogo real |
| INV-13 | Aprobada por Gabriel el 2026-12-22. En `main` (PR 19). Un tramo de fémur ya guardado se conserva sin usarse; queda por cerrar que el servidor todavía lo acepta si se le envía a mano |
| INV-24 | Aprobada, solo para que cada persona vea lo suyo. **Ya existía en parte:** la racha enseña «Días cumplidos». En `main` (PR 21) la racha enseña las dos: el porcentaje desde el principio y la cuenta de las últimas semanas completas |
| Experiencia y objetivo | Aprobado dejar de pedirlos, sin borrar lo guardado. En `main` (PR 20). No tiene número INV: aquí INV-27 es la del hombro |
| Resto | Sin empezar |

**Generador y Progreso (2026-12-23):** la [auditoría integral](auditoria-integral-generador-2026.md) lleva su propia matriz de mejoras, evidencia y tests. INV-28 (sustituciones que cambian de músculo) ya está en `main` (PR 37), e INV-12 (cumplir el tiempo) continúa allí con mediciones nuevas y seguimiento del 2026-12-24.

**Orden recomendado:** INV-01 (antes del 1 de enero), INV-02 y INV-03, INV-04, INV-09, INV-10, INV-11.

---

## A. Seguras y de bajo riesgo

### INV-01 · Lista antidopaje de 2027
- **Problema:** el escáner usa la lista de 2026, que deja de aplicarse el 1-1-2027. Reconoce 0 de 9 novedades probadas.
- **Evidencia:** BOE-A-2026-26479; USADA. [suplementacion.md](suplementacion.md)
- **Mejora:** cargar el texto oficial y actualizar versión, evaluación y citas.
- **Componentes:** `vision-service/datos`, `eval/`, README, `Informacion.tsx`, ADR 0005.
- **Beneficio:** resultados vigentes. **Riesgos:** errores al transcribir nombres. **Complejidad:** media.
- **Medir:** tests contra el texto oficial y 9 de 9 novedades detectadas.
- **Dependencias:** texto oficial, ya aportado por Gabriel. **Prioridad:** urgente.

### INV-02 · Sinónimos que faltan en el escáner
- **Problema:** 23 de 43 nombres nuevos reconocidos.
- **Evidencia:** medida propia (nivel P); lista del BOE para cada equivalencia.
- **Mejora:** añadir sinónimos químicos como PROHIBIDO solo si corresponden a una sustancia de la lista; botánicos como PRECAUCIÓN.
- **Componentes:** `sustancias.json`, `eval/`.
- **Beneficio:** menos resultados limpios por error. **Riesgos:** falsos positivos. **Complejidad:** baja.
- **Medir:** detectados sobre 43 y 0 falsos positivos en los inocuos; después, una lista nueva.
- **Dependencias:** INV-01. **Prioridad:** alta.

### INV-03 · Saltos de carga que no caben
- **Problema:** +5 kg en aislamientos de polea o máquina deja a quien mueve 20 kg en unas 6 repeticiones de un mínimo de 10.
- **Evidencia:** aritmética con Epley; AHA 2023 sugiere subir un 2-10 %. [entrenamiento.md](entrenamiento.md)
- **Mejora:** si con el salto no se esperan las repeticiones mínimas, mantener la carga y pedir una repetición más.
- **Componentes:** `MaquinaProgresion`, `application.yml`, regla sin conexión de la app.
- **Beneficio:** nadie se atasca por la placa. **Riesgos:** servidor y app deben decir lo mismo. **Complejidad:** baja-media.
- **Medir:** casos de 10, 20 y 45 kg; 0 saltos con repeticiones esperadas por debajo del mínimo.
- **Dependencias:** ninguna. **Prioridad:** alta.

### INV-04 · Más vocabulario en las señales de alarma
- **Problema:** 22 de 50 frases nuevas con la señal correcta; confunde a familiares con la persona.
- **Evidencia:** dos lotes propios (P). [medicina-seguridad.md](medicina-seguridad.md)
- **Mejora:** ampliar formas y sinónimos de las señales **ya existentes** y no contar las que se refieren a otra persona. Sin señales nuevas ni cambios en qué se hace con cada una.
- **Componentes:** `BanderasRojas`, `datos/banderas.json`, `eval/`.
- **Beneficio:** menos señales perdidas. **Riesgos:** más falsas alarmas; descartar por error una señal propia, por lo que ante la duda debe saltar. **Complejidad:** media.
- **Medir:** lote ciego, que hoy da 21 de 44. Meta propuesta: 40 o más de 44 y no más de 2 falsas alarmas en 20.
- **Dependencias:** avisar a investigación para medir. **Prioridad:** alta. Gabriel exige esta mejora, superar el lote ciego y una revisión sanitaria antes de mostrar «Cuéntame».

### INV-05 · Fuentes que faltaban
- **Problema:** `revision-fisio.md` dice que IFOMPT no se pudo leer y el ADR 0007 no cita base para el tobillo.
- **Evidencia:** Finucane 2020, Kim 2015.
- **Mejora:** corregir la nota y añadir la cita, sin cambiar reglas.
- **Componentes:** `docs/revision-fisio.md`, `docs/referencias.md`, ADR 0007.
- **Beneficio:** el profesional revisa con la fuente delante. **Riesgos:** ninguno relevante. **Complejidad:** baja.
- **Medir:** ninguna afirmación de «no leído» sobre IFOMPT. **Dependencias:** ninguna. **Prioridad:** media.

### INV-06 · Límite español de creatina
- **Problema:** `referencias.md` toma 3-5 g al día como referencia para el escáner; AESAN fija 3 g de creatina (3,41 g de monohidrato).
- **Evidencia:** AESAN-2024-002.
- **Mejora:** añadir el límite de AESAN y usarlo si algún día se enseña una dosis. Hoy la app no enseña ninguna.
- **Componentes:** `docs/referencias.md`.
- **Beneficio:** coherencia con la etiqueta. **Riesgos:** ninguno relevante. **Complejidad:** baja.
- **Medir:** revisión del texto. **Dependencias:** ninguna. **Prioridad:** media.

### INV-07 · Evaluaciones con intervalo y procedencia
- **Problema:** un 1,00 con 24 casos parece precisión y solo garantiza más del 86 %.
- **Evidencia:** intervalo de Wilson; caída al 44 % y 53 % con datos nuevos. [inteligencia-artificial-vision.md](inteligencia-artificial-vision.md)
- **Mejora:** añadir a cada resultado tamaño, intervalo del 95 % y quién escribió los casos; en README, llamarlo «prueba de regresión».
- **Componentes:** `eval/`, README.
- **Beneficio:** no prometer de más. **Riesgos:** ninguno relevante. **Complejidad:** baja.
- **Medir:** todos los JSON de `eval/resultados` con esos campos. **Dependencias:** ninguna. **Prioridad:** media.

### INV-08 · Más alertas oficiales
- **Problema:** hay tres alertas, todas de AESAN y del mismo tipo.
- **Evidencia:** `alertas.json` se declara incompleto; Jagim 2023 sobre contaminación.
- **Mejora:** ampliar a mano con alertas oficiales y enseñar la fecha de corte.
- **Componentes:** `alertas.json`, pantalla del escáner.
- **Beneficio:** cobertura. **Riesgos:** quedarse anticuado. **Complejidad:** media.
- **Medir:** número de alertas y días desde la última revisión. **Dependencias:** acceso a las webs oficiales. **Prioridad:** media.

### INV-27 · «Por encima de la cabeza» con el hombro
- **Problema:** con esa limitación se seguían permitiendo dos extensiones de tríceps por encima de la cabeza y la elevación de piernas colgado.
- **Evidencia:** `FiltroRestricciones.cumple` sobre el catálogo curado: 3 de 11 ejercicios marcados así pasaban, porque no declaran la región hombro.
- **Mejora:** que la limitación alcance a todo ejercicio marcado por encima de la cabeza. **Componentes:** `Reglas`.
- **Beneficio:** se respeta lo que la persona declara. **Riesgos:** menos variedad para ella. **Complejidad:** baja.
- **Medir:** 0 de 11 permitidos, con un test sobre el catálogo real. **Dependencias:** ninguna. **Prioridad:** alta.

### INV-28 · Sustituciones que cambian de músculo
- **Problema:** con «limitar rango» en rodilla, la app dice «elevación de talones sentado en vez de curl femoral sentado». Comparten patrón, no músculo.
- **Evidencia:** tres casos en una rutina de prueba: curl femoral, extensión de cuádriceps y GHR.
- **Mejora:** exigir un músculo principal en común en el último escalón; si no lo hay, decir que no hay variante.
- **Componentes:** `FiltroRestricciones`. **Beneficio:** motivos creíbles. **Riesgos:** más ejercicios sin sustituto. **Complejidad:** baja.
- **Medir:** 0 sustituciones sin músculo principal en común en el catálogo. **Dependencias:** ninguna. **Prioridad:** media.

### INV-29 · Aviso de volumen que se lee al revés
- **Problema:** «No llegas a 10 series de cuádriceps; te quedan 0» parece decir que no falta ninguna. Significa que haces 0.
- **Evidencia:** lectura del texto generado; no se ha probado con personas.
- **Mejora:** «haces 0 de 10 series». **Componentes:** mensajes del solver.
- **Beneficio:** claridad. **Riesgos:** ninguno relevante. **Complejidad:** baja.
- **Medir:** test del texto. **Dependencias:** ninguna. **Prioridad:** media.

---

## B. Decisión de producto

### INV-09 · Contar bien los isquios
- **Problema:** 12,8 series declaradas y 6,3 reales en gimnasio.
- **Evidencia:** Kubo 2019 y Plotkin 2023 (B), 60 rutinas comparadas.
- **Mejora:** quitar `isquiotibiales` de 9 ejercicios y añadir `aductores` a dos sentadillas.
- **Componentes:** `curado.yaml`, migración del catálogo, tests del solver.
- **Beneficio:** 12,1 series reales en gimnasio. **Riesgos:** cambia rutinas; en casa el cuádriceps baja de 11,1 a 8,3. **Complejidad:** baja.
- **Medir:** repetir las 30 configuraciones; planes de gimnasio por debajo de 10: de 15 a 1.
- **Dependencias:** INV-17 para casa. **Prioridad:** alta. **Recomendación:** sí.

### INV-10 · Gasto energético «sedentario»
- **Problema:** 430-550 kcal por debajo de NASEM 2023.
- **Evidencia:** NASEM y FAO (A). [nutricion.md](nutricion.md)
- **Mejora:** usar las ecuaciones de NASEM, con sus cuatro niveles, y enseñar un rango. Alternativa mínima: subir el factor sedentario a 1,4.
- **Componentes:** `CalculoObjetivos`, `Actividad`, pantalla de dieta, RF-33, ADR 0011.
- **Beneficio:** no presentar un déficit como mantenimiento. **Riesgos:** cambia contrato y textos si se pasa a cuatro niveles. **Complejidad:** media (mínima: baja).
- **Medir:** `energia.py`; diferencia sedentaria media por debajo del 10 %.
- **Dependencias:** aprobar el ADR 0011. **Prioridad:** alta. **Recomendación:** NASEM.

### INV-11 · Aviso de descarga
- **Problema:** salta en el 100 % de los casos simulados, también progresando.
- **Evidencia:** simulación con el código real (P); variación del 1RM del 4,2 % (Grgic 2020).
- **Mejora:** ventana de 4 semanas, caída del 2,5 % y RIR en el e1RM, las tres juntas.
- **Componentes:** `application.yml`, `E1rm`, RF-26.
- **Beneficio:** del 100 al 1 % de avisos en quien progresa. **Riesgos:** menos avisos a quien está justo estancado (42 %); RF-26 dice 2-3 semanas. **Complejidad:** baja.
- **Medir:** repetir la simulación y, con usuarios, cuántas descargas se ignoran.
- **Dependencias:** ninguna. **Prioridad:** alta. **Recomendación:** sí, como valor provisional.

### INV-12 · Cumplir el tiempo de sesión
- **Problema:** la sesión dura un 39 % más de lo calculado.
- **Evidencia:** 30 configuraciones; los segundos de descanso son un supuesto (B/H).
- **Mejora:** descanso por tipo de ejercicio y aproximaciones en el modelo de tiempo.
- **Componentes:** `EjercicioRutina`, `application.yml`, solver.
- **Beneficio:** de 8 de 10 planes que se pasan más de 15 min, a 0. **Riesgos:** alrededor de un 11 % menos de series. **Complejidad:** media.
- **Medir:** `arreglos-rutinas.csv`; con usuarios, duración real frente a prevista.
- **Dependencias:** INV-09. **Prioridad:** media. **Recomendación:** medir antes la duración real en el registro.

### INV-13 · Regla de fémur/torso
- **Problema:** pide una foto corporal para una regla sin apoyo.
- **Evidencia:** Ferland 2020, Keith 2023, Fuglsang 2017, Berglund 2024. [anatomia-biomecanica.md](anatomia-biomecanica.md)
- **Mejora:** retirarla y conservar la de envergadura, que se puede medir con una cinta.
- **Componentes:** `ReglasPalancas`, `ReglasExplicadas`, ADR 0007 y 0010.
- **Beneficio:** menos datos sensibles. **Riesgos:** perder un rasgo distintivo del producto. **Complejidad:** baja.
- **Medido el 2026-12-22:** en 20 planes de gimnasio (2 a 6 días, 45 y 60 min, tramo largo y corto) la regla no cambió **ninguno**. Son configuraciones sin limitaciones; en otras podría cambiar algo. Datos: [palancas-femur.csv](experimentos/palancas-femur.csv).
- **Ojo:** retirarla no elimina la foto por sí sola, porque también mide húmero y antebrazo. **Dependencias:** ninguna. **Prioridad:** media. **Recomendación:** retirarla.

### INV-14 · Tope de peso para la proteína
- **Problema:** con 170 cm y 120 kg salen 192 g; con el tope, 139 g.
- **Evidencia:** Weijs (D), una sola fuente: por eso no va en el grupo A.
- **Mejora:** calcular con el peso que daría un IMC de 30 si se supera.
- **Componentes:** `CalculoObjetivos`. **Beneficio:** cestas más realistas. **Riesgos:** mensaje delicado sobre el peso. **Complejidad:** baja.
- **Medir:** tests por debajo, en y por encima del límite. **Dependencias:** INV-10. **Prioridad:** media.

### INV-15 · Fibra y variedad en la cesta
- **Problema:** solo optimiza coste, proteína, hidratos y kilocalorías.
- **Evidencia:** van Dooren 2018, EFSA 2010.
- **Mejora:** enseñar la fibra que aporta la cesta y permitir un mínimo de productos distintos.
- **Componentes:** `OptimizadorCesta`, API, pantalla. **Beneficio:** cestas más variadas. **Riesgos:** más caras; datos incompletos de fibra. **Complejidad:** media.
- **Medir:** coste adicional y fibra en un conjunto fijo de productos. **Dependencias:** calidad del dato. **Prioridad:** baja.

### INV-16 · Cafeína por toma
- **Problema:** una dosis alta no genera ningún aviso.
- **Evidencia:** EFSA 2015 (200 mg por toma, 400 al día); Jagim 2023 (la etiqueta puede no ser exacta).
- **Mejora:** si la etiqueta da la cantidad, enseñarla junto al valor de EFSA, sin consejo.
- **Componentes:** OCR, contrato, pantalla. **Beneficio:** información útil. **Riesgos:** leer mal la unidad; acercarse al consejo sanitario. **Complejidad:** media.
- **Medir:** cantidad y unidad correctas en etiquetas etiquetadas. **Dependencias:** INV-22, revisión legal. **Prioridad:** baja.

### INV-17 · Pierna sin máquinas
- **Problema:** en casa faltan ejercicios de cuádriceps y de flexión de rodilla.
- **Evidencia:** 40 rutinas en casa; el curl nórdico solo no lo resuelve.
- **Mejora:** curar el nórdico y una o dos opciones de cuádriceps con mancuerna o peso corporal.
- **Componentes:** `curado.yaml`. **Beneficio:** compensa INV-09 en casa. **Riesgos:** el nórdico es difícil para principiantes. **Complejidad:** media.
- **Medir:** isquios y cuádriceps en 10 series o más en al menos 8 de 10 configuraciones. **Dependencias:** INV-09. **Prioridad:** media.

### INV-24 · Medir si se completan los planes
- **Problema:** no se sabe si la gente termina lo que Forja propone.
- _Corrección del 2026-12-22: cada persona ya veía en la racha su porcentaje de días cumplidos desde la primera sesión (`ResumenProgreso.porcentaje`). No lo vi al proponerlo. Lo que falta es la cifra de varias personas, que exige revisión legal._
- **Evidencia:** ACSM 2026, Rhodes 2017 (correlación).
- **Mejora:** calcular en el propio registro sesiones hechas frente a previstas, sin datos nuevos.
- **Componentes:** estadísticas de sesiones. **Beneficio:** permite juzgar el resto de mejoras. **Riesgos:** usarlo para otra finalidad exige revisar el consentimiento. **Complejidad:** baja.
- **Medir:** porcentaje de sesiones completadas a 4 y 12 semanas. **Dependencias:** revisión legal si se agregan datos. **Prioridad:** media.

### INV-25 · Auditoría de accesibilidad
- **Problema:** hay normas (44 × 44, contraste AA), no una comprobación completa.
- **Evidencia:** WCAG 2.2.
- **Mejora:** recorrer los flujos clave con TalkBack y texto al 200 %.
- **Componentes:** `frontend/`. **Beneficio:** uso real con lector de pantalla. **Riesgos:** ninguno relevante. **Complejidad:** media.
- **Medir:** fallos por pantalla y nivel WCAG. **Dependencias:** un móvil. **Prioridad:** media.

---

## C. Con profesional sanitario

No se implementa nada de este grupo sin Gabriel y sin esa revisión. Las preguntas concretas están en [medicina-seguridad.md](medicina-seguridad.md), sección 4.

### INV-18 · Preguntas que IFOMPT incluye y Forja no
- **Problema:** faltan retención de orina, cambios en la función sexual, síntomas en ambas piernas, corticoides y osteoporosis.
- **Evidencia:** Finucane 2020 (D); Downie 2013 advierte del exceso de alarmas.
- **Mejora:** que el profesional diga cuáles añadir. **Componentes:** cribado, `revision-fisio.md`.
- **Beneficio:** menos huecos. **Riesgos:** más bloqueos y más datos de salud. **Complejidad:** media.
- **Medir:** acuerdo del profesional fila a fila. **Dependencias:** encontrarlo. **Prioridad:** media.

### INV-19 · Cribado sin contestar
- **Problema:** el servidor genera un plan aunque el cribado no se haya respondido.
- **Evidencia:** `ServicioBloqueo.exigirSinBloqueo` solo mira bloqueos guardados.
- **Mejora:** exigir una respuesta vigente antes de generar. **Componentes:** `restricciones`, `ServicioRutina`, contrato, app.
- **Beneficio:** la barrera no depende de la pantalla. **Riesgos:** quien rechaza el consentimiento de limitaciones debe poder seguir usando la app (RF-46). **Complejidad:** media.
- **Medir:** test que pide un plan sin cribado. **Dependencias:** decisión de Gabriel sobre RF-46. **Prioridad:** alta.

### INV-20 · Introducción gradual y aviso de orina oscura
- **Problema:** no hay semana de introducción ni mención a la rabdomiólisis.
- **Evidencia:** Schlegel 2024 (C, serie de casos), AHA 2023 (D).
- **Mejora:** menos volumen la primera semana de quien empieza y un texto informativo revisado.
- **Componentes:** solver, textos. **Beneficio:** comienzo más prudente. **Riesgos:** alarmar. **Complejidad:** media.
- **Medir:** series de la primera semana; planes completados (INV-24). **Dependencias:** profesional. **Prioridad:** media.

### INV-21 · Embarazo
- **Problema:** Forja remite siempre a consultar; la evidencia admite fuerza adaptada.
- **Evidencia:** Duchette 2024 (narrativa).
- **Mejora:** **mantenerlo como está** y que el profesional revise el texto. **Componentes:** cribado.
- **Beneficio:** prudencia. **Riesgos:** resultar excluyente. **Complejidad:** baja.
- **Medir:** visto bueno del texto. **Dependencias:** profesional. **Prioridad:** baja.

### INV-26 · El texto libre no sustituye a las preguntas
- **Problema:** ampliar el léxico llevó las frases conocidas al 100 % y las ciegas solo al 52 %.
- **Evidencia:** I-04, en [seguimiento.md](seguimiento.md) (P); Zhou y Li 2026 encuentran entre el 42 y el 65 % en modelos de lenguaje (preprint).
- **Mejora:** en «Cuéntame», enseñar siempre las preguntas de alarma con botones y no proponer nada hasta que se contesten. El léxico solo puede añadir un aviso, nunca dar vía libre.
- **Componentes:** `Cuentame.tsx`, flujo de limitaciones, contrato, ADR 0007 y 0010.
- **Beneficio:** la seguridad no depende de adivinar frases. **Riesgos:** más pasos; que se contesten sin leer. **Complejidad:** media.
- **Medir:** 0 propuestas generadas sin las preguntas contestadas, con un test en el servidor.
- **Dependencias:** revisión sanitaria y orden de Gabriel antes de activarla. Diseño en [diseno-cuentame.md](diseno-cuentame.md). **Prioridad:** alta si se quiere recuperar «Cuéntame».

---

## D. Con datos reales

Requieren autorización expresa de Gabriel, consentimientos y un protocolo. No se ha contactado con nadie ni se ha recogido nada.

### INV-22 · Validar el escáner con envases reales
- **Problema:** la precisión real se desconoce.
- **Evidencia:** HalalBench y Nagayi (preprints) apuntan a caídas grandes.
- **Mejora:** 100 o más etiquetas compradas o cedidas, etiquetadas por dos personas y sin guardar las fotos fuera del protocolo.
- **Componentes:** `eval/`. **Beneficio:** poder dar una cifra. **Riesgos:** derechos sobre las imágenes, coste. **Complejidad:** alta.
- **Medir:** fallos silenciosos; con 0 en 100, el intervalo admite hasta un 4 %. **Dependencias:** autorización y revisión legal. **Prioridad:** media.

### INV-23 · Validar las proporciones con cinta métrica
- **Problema:** el error de la medida con foto no se ha comprobado con personas.
- **Evidencia:** Sekar 2026 (4 personas).
- **Mejora:** comparar tramo de la app y cinta, solo si se mantiene la función (INV-13).
- **Componentes:** pose, `eval/`. **Beneficio:** saber si acierta. **Riesgos:** fotos corporales. **Complejidad:** alta.
- **Medir:** acierto de tramo y porcentaje de «no determinado». **Dependencias:** INV-13, consentimientos. **Prioridad:** baja.
