# Seguridad: señales de alarma y cribado

Consulta: 2026-12-22 · Método: [metodologia-y-fuentes.md](metodologia-y-fuentes.md) · Propuestas: [mejoras-propuestas.md](mejoras-propuestas.md)

> **Nada de este documento es un criterio clínico aprobado.** Son preguntas para un profesional sanitario. Forja tiene finalidad de fitness: no diagnostica ni valora lesiones. Ninguna regla de parada se cambia sin Gabriel y sin ese profesional.

## 1. Resumen ejecutivo
- **Las reglas de texto libre reconocen la señal correcta en 22 de 50 frases nuevas** (44 %; intervalo 31-58 %). Su evaluación da 100 % porque las frases y las reglas las escribió el mismo equipo.
- «Cuéntame» usa ese flujo. **Está enlazada en la app de `main`**, aunque la v0.1.11 publicada no la lleva y el servidor responde 503 si visión no está activada. Gabriel ha decidido ocultarla en el próximo APK (ver 4.1). **No debería activarse como única barrera.**
- _Corrección del 2026-12-22: la primera versión decía que la app no usaba ese flujo. Era falso para el código de `main`._
- El marco IFOMPT, que el proyecto no pudo leer, distingue el déficit nuevo o progresivo. Apoya el cambio del 22-11-2026, pendiente de revisión profesional.
- Una señal aislada informa poco: preguntar más no siempre es más seguro.
- El backend genera una rutina aunque el cribado no se haya contestado nunca.

## 2. Preguntas de investigación
1. ¿Reconoce Forja las señales con palabras que no conocía?
2. ¿Coinciden sus preguntas con las guías?
3. ¿Qué riesgos del entrenamiento no contempla?
4. ¿Qué hacer con embarazo y con principiantes?

## 3. Metodología
Dos lotes de frases redactados sin leer el léxico: uno abierto (50 con señal, 25 sin ella) y otro ciego (44 y 20). Etiquetas fijadas antes de medir. Lectura del texto completo de IFOMPT y de revisiones sobre señales de alarma, declaración de la AHA y rabdomiólisis.

## 4. Hallazgos

### 4.1 Reconocimiento en texto libre

| Lote | Señal correcta | Falsas alarmas |
|---|---|---|
| Evaluación del repo | 24 de 24 (el intervalo empieza en 86 %) | 0 |
| Abierto | **22 de 50 (44 %)** | 2 de 25 |
| Ciego | **21 de 44 (48 %)** | 2 de 20 |

Se escapan formas corrientes: «Cada vez tengo menos fuerza en el brazo», «Estoy preñada», «Perdiendo peso y no sé por qué». Saltan sin motivo «Mi mujer está embarazada…» y «Mi padre tuvo un infarto…»: no distinguen quién es el sujeto.

Un modelo de lenguaje no resuelve esto por sí solo: en Zhou y Li 2026 reconocen entre el 42 y el 65 % de las urgencias, y las normas del proyecto impiden que decida. **La barrera fiable es el cuestionario con botones, siempre**, y el texto libre solo puede añadir avisos.

**Condiciones para mostrar «Cuéntame»,** fijadas por Gabriel el 2026-12-22: mejorar el reconocimiento de las señales existentes, superar el lote ciego y revisar el comportamiento con un profesional sanitario. Hasta entonces, desactivada en el servidor y sin acceso en la interfaz.

### 4.2 Contraste con IFOMPT

| Tema | Forja hoy | IFOMPT 2020 | Pregunta para el profesional |
|---|---|---|---|
| Debilidad u hormigueo | «Nuevo o que va a más» | Nuevo o progresivo; bilateral, alta sospecha | ¿Añadir «en las dos piernas» como urgencia? |
| Cola de caballo | Esfínteres y zona dormida | También retención de orina y cambios en la función sexual | ¿Añadirlos? |
| Pérdida de peso | Sin explicación | Más del 5 % en 6 meses | ¿Concretar la cifra? |
| Dolor nocturno | «Te despierta» | Preocupa más si no deja volver a dormir | ¿Afinar la pregunta? |
| Fiebre y dolor de espalda | Las dos a la vez | Cerca de la mitad de las infecciones vertebrales no dan fiebre | ¿Basta la pregunta? |
| Corticoides u osteoporosis | No se pregunta | Factores de riesgo de fractura | ¿Añadirlos? |

Downie 2013 pone el contrapunto: muchas señales apenas cambian la probabilidad de algo grave. Las que más, tener antecedentes de cáncer y uso prolongado de corticoides, y aun así alrededor del 33 %. **No se contradicen:** IFOMPT pide valorar el conjunto con criterio clínico y Downie mide cada señal suelta. Forja no puede hacer lo primero, así que debe mandar a consultar, no graduar.

### 4.3 Riesgos no contemplados
- **Rabdomiólisis por esfuerzo.** Schlegel 2024 reúne 63 casos tras entrenamientos de alta intensidad: orina oscura en el 40 % y brazos en el 63 %. Es una serie de casos: no dice con qué frecuencia ocurre ni permite calcular riesgo para principiantes. Forja no pregunta por orina oscura ni tiene semana de introducción.
- **Inicio.** La AHA sugiere empezar con el 40-60 % del 1RM y 1-3 series de 8-12. Forja puede dar más volumen a un principiante desde la primera semana.

El riesgo general es bajo: el ACSM de 2026 no encuentra más efectos adversos graves en más de 38.000 participantes. Un aviso informa; una alarma exagerada también hace daño.

### 4.4 Embarazo
Duchette 2024 concluye que la fuerza adaptada es segura en embarazos sin complicaciones. Forja manda consultar antes de entrenar. Es más prudente que la evidencia y **conviene mantenerlo**, porque Forja no sabe adaptar el plan ni conoce la situación médica.

### 4.5 Cribado sin contestar
`ServicioBloqueo.exigirSinBloqueo` solo mira si hay un bloqueo guardado. Si el cribado no se ha contestado, no hay bloqueo y el plan se genera. En la app el recorrido lo presenta, pero el servidor no lo exige.

## 5. Evidencia y calidad de las fuentes
IFOMPT es consenso de expertos (D). Downie es una revisión sistemática con pocos estudios por señal (B). La serie de rabdomiólisis es evidencia baja (C). Los porcentajes de reconocimiento son míos, sobre frases escritas por un modelo, no por pacientes.

## 6. Limitaciones
Las frases son sintéticas y no representan la frecuencia real de cada expresión. No ha participado ningún profesional sanitario. No se ha validado con personas.

## 7. Implicaciones para Forja
El 1,00 de la evaluación debe leerse como «no se ha roto nada». Activar «Cuéntame» como puerta de entrada requiere mantener el cuestionario obligatorio. Más preguntas clínicas pueden acercar la app a producto sanitario: esa frontera la lleva la revisión legal.

## 8. Propuestas de mejora
INV-04 (léxico y sujeto), INV-05 (nota de IFOMPT), INV-07 (intervalos en la evaluación), INV-18 a INV-21 (con profesional).

## 9. Prioridad
Alta: INV-04, INV-19. Media: INV-05, INV-07, INV-18, INV-20. Baja: INV-21.

## 10. Referencias verificadas
Consultadas el 2026-12-22. **R** = resumen; **T** = texto.

- Currier et al. 2026, ACSM. [doi:10.1249/MSS.0000000000003897](https://doi.org/10.1249/MSS.0000000000003897) (T, parcial)
- Downie et al. 2013, *BMJ*. [doi:10.1136/bmj.f7095](https://doi.org/10.1136/bmj.f7095) (T)
- Duchette et al. 2024, *Int J Womens Health*. [doi:10.2147/IJWH.S462591](https://doi.org/10.2147/IJWH.S462591) (T; narrativa)
- Finucane et al. 2020, marco IFOMPT, *J Orthop Sports Phys Ther*. [doi:10.2519/jospt.2020.9971](https://doi.org/10.2519/jospt.2020.9971) (T, en [CORE](https://core.ac.uk/download/387934007.pdf))
- Paluch et al. 2023, AHA. [doi:10.1161/CIR.0000000000001189](https://doi.org/10.1161/CIR.0000000000001189) (T)
- Schlegel et al. 2024, *Apunts Sports Med*. [doi:10.1016/j.apunsm.2024.100447](https://doi.org/10.1016/j.apunsm.2024.100447) (T)
- Zhou, Li 2026, [arXiv:2605.15680](https://arxiv.org/abs/2605.15680) (preprint)
