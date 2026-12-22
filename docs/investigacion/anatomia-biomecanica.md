# Anatomía, biomecánica y palancas

Consulta: 2026-12-22 · Método: [metodologia-y-fuentes.md](metodologia-y-fuentes.md) · Propuestas: [mejoras-propuestas.md](mejoras-propuestas.md)

## 1. Resumen ejecutivo
- **La regla de fémur/torso no tiene apoyo.** En cuatro estudios las longitudes o proporciones de los segmentos no se relacionan con claridad con la sentadilla.
- La envergadura respecto a la altura sí tiene algo de apoyo en powerlifters, en peso muerto y banca.
- **La movilidad de tobillo sí importa para la profundidad de sentadilla.** Hay una fuente que faltaba en el ADR 0007.
- Medir segmentos con una sola cámara falla por centímetros: no da para decisiones finas.

## 2. Preguntas de investigación
1. ¿Predicen las proporciones qué ejercicio le va mejor a alguien?
2. ¿Tienen base las reglas de movilidad?
3. ¿Se puede medir una proporción con una foto?
4. ¿Trabajan los ejercicios los músculos que dice el catálogo?

## 3. Metodología
Lectura de `ReglasPalancas` y `ReglasMovilidad` y búsqueda de estudios que midieran segmentos y sentadilla, banca o peso muerto. La parte de músculos se midió en rutinas (ver [entrenamiento.md](entrenamiento.md)).

## 4. Hallazgos

### 4.1 Proporciones

| Estudio | Muestra | Resultado |
|---|---|---|
| Ferland 2020 | 59 powerlifters | Muslo/altura **sin** relación con el rendimiento. Envergadura/altura: a favor en peso muerto, en contra en banca |
| Keith 2023 | 11 hombres | Longitudes sin relación clara |
| Fuglsang 2017, Berglund 2024 | Ya citados en el proyecto | Proporciones sin correlación |

**Qué no dicen:** no prueban que las palancas den igual. Son muestras pequeñas y miden rendimiento o técnica, no qué ejercicio da más resultado a cada persona. Lo que sí dicen es que Forja no puede presentar la regla como respaldada.

La regla de envergadura coincide con lo observado en Ferland, pero es una correlación en gente que ya compite: quien tiene brazos largos y va mal en banca pudo dejarlo antes.

### 4.2 Movilidad
Kim 2015 (101 personas): en hombres, dorsiflexión de tobillo y flexión de cadera explican el 43,5 % de la variación en la profundidad de sentadilla; en mujeres, dorsiflexión y fuerza, el 32,4 %. Apoya que Forja prefiera variantes que piden menos tobillo cuando la persona indica que lo tiene limitado. Más de la mitad de la variación queda sin explicar, así que el peso moderado de la regla (7 por punto) es sensato.

### 4.3 Medir con una foto
Sekar 2026 encuentra errores de 2 a 26 cm en segmentos de la pierna con visión monocular. Son solo cuatro personas, pero la magnitud basta: un fémur mide menos de medio metro. Que Forja guarde tramos en lugar de cifras y responda «no determinado» cuando duda (59 % de los casos en su evaluación sintética) es lo correcto.

### 4.4 Músculos del catálogo
Kubo 2019 (17 hombres) y Plotkin 2023 (34 desentrenados) apuntan a que sentadilla y hip thrust casi no hacen crecer los isquios; la sentadilla sí los aductores. El catálogo los cuenta al revés. Medido, son 6 series semanales de más en gimnasio.

## 5. Evidencia y calidad de las fuentes

| Regla de Forja | Nivel | Veredicto |
|---|---|---|
| Fémur/torso → prensa o sentadilla | **H, con evidencia en contra débil** | Retirar o dejar como desempate |
| Envergadura/altura | C | Mantener como desempate |
| Húmero/antebrazo | H | Sin estudio directo encontrado |
| Tobillo limitado | B/C | Mantener |
| Isquios secundarios en sentadilla | B en contra | Corregir |

## 6. Limitaciones
De Sekar y Keith las muestras son mínimas. No he encontrado ningún ensayo que asigne ejercicios según proporciones y mida el resultado: **no hay evidencia suficiente** en ninguna dirección para esa pregunta.

## 7. Implicaciones para Forja
Las palancas ya actúan solo como desempate con un margen de 3 puntos (ADR 0010) y se presentan como heurística de entrenadores. Eso limita el daño. Queda decidir si compensa pedir una foto corporal, un dato sensible, para una regla sin apoyo.

## 8. Propuestas de mejora
INV-05 (fuente de tobillo), INV-09 (isquios), INV-13 (fémur/torso), INV-23 (validar la medida).

## 9. Prioridad
Alta: INV-09. Media: INV-13. Baja: INV-05. INV-23 espera autorización.

## 10. Referencias verificadas
Consultadas el 2026-12-22. **R** = resumen; **T** = texto.

- Ferland et al. 2020, *Int J Exerc Sci*. [doi:10.70252/WKTF5547](https://doi.org/10.70252/WKTF5547) (T)
- Keith et al. 2023, *Int J Exerc Sci*. [doi:10.70252/CVQH8240](https://doi.org/10.70252/CVQH8240) (T)
- Kim et al. 2015, *J Hum Kinet*. [doi:10.1515/hukin-2015-0007](https://doi.org/10.1515/hukin-2015-0007) (T)
- Kubo et al. 2019, *Eur J Appl Physiol*. [doi:10.1007/s00421-019-04181-y](https://doi.org/10.1007/s00421-019-04181-y) (verificada en [mejoras-generador.md](mejoras-generador.md))
- Plotkin et al. 2023, *Front Physiol* 14:1279170. [doi:10.3389/fphys.2023.1279170](https://doi.org/10.3389/fphys.2023.1279170) (ídem)
- Sekar et al. 2026, [arXiv:2601.01639](https://arxiv.org/abs/2601.01639) (preprint, sin revisión por pares)
- Fuglsang 2017 y Berglund 2024: en [referencias.md](../referencias.md).
