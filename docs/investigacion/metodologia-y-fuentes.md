# Metodología y fuentes

Consulta de todas las fuentes: 2026-12-22 · Base de código: `main` en f19e892

## 1. Resumen ejecutivo
Investigación dirigida a decisiones: cada pregunta sale de algo que Forja calcula hoy y acaba en una propuesta que se puede medir. No es una revisión sistemática. También recoge las áreas sin documento propio: adherencia, accesibilidad y privacidad.

## 2. Preguntas de investigación
¿Qué hace el código? ¿Qué dice la evidencia? ¿Cuánto cambia el resultado? ¿Cómo sabremos que mejora?

## 3. Metodología
1. Leer la regla en el código, no en la documentación.
2. Buscar primero consensos, metaanálisis y organismos oficiales; después, estudios sueltos.
3. Medir el efecto en Forja con datos sintéticos.
4. Proponer con riesgo, medida de éxito y quién decide.

**Regla de Gabriel:** ningún estudio aislado se convierte en regla. Las propuestas que dependen de uno solo quedan como informativas.

| Nivel | Qué es |
|---|---|
| **A** | Metaanálisis, revisión sistemática u organismo oficial con revisión |
| **B** | Ensayos o cohortes que miden justo lo que se decide |
| **C** | Muestra pequeña, población distinta o evidencia indirecta |
| **D** | Consenso o propuesta de expertos |
| **H** | Heurística de entrenadores |
| **P** | Propuesta propia o simulación |

**Grado de lectura:** O (página oficial), T (texto o secciones relevantes), R (solo resumen). La lectura se hizo con una herramienta que extrae el contenido de la página, no siempre sobre el PDF maquetado.

## 4. Hallazgos de las áreas sin documento propio
- **Adherencia.** El ACSM de 2026 concluye que completar cualquier programa importa más que afinar sus variables. Rhodes 2017 (51 muestras) asocia la práctica de fuerza con autoeficacia, intención, autorregulación y calidad del programa: son **correlaciones**. En intervenciones móviles, Cox 2025 (32 ensayos) ve una mejora pequeña de fuerza (0,21). Forja no mide si la gente termina los planes, que sería su indicador más útil.
- **Accesibilidad.** WCAG 2.2 pide objetivos táctiles de 24 × 24 px como mínimo (nivel AA). Forja se exige 44 × 44, más estricto. No he auditado la app.
- **Privacidad.** Retirar datos que no aportan es la mejora con mejor relación entre coste y beneficio: ver INV-13. El resto lo lleva la revisión legal.

## 5. Evidencia y calidad de las fuentes
Lo más sólido: ACSM 2026, NASEM 2023, EFSA, AESAN, COI 2018 e IFOMPT 2020. Lo más débil: preprints de IA y estudios de proporciones con 4 a 59 personas.

## 6. Limitaciones

| No se pudo leer | Consecuencia |
|---|---|
| BOE y web de la AMA | Novedades de 2027 contrastadas con USADA; el texto oficial lo aportó Gabriel al thread de desarrollo |
| ACSM 2007 sobre hidratación | Se cita la versión de 1996, ya sustituida |
| Registros de PubMed sueltos | Alguna referencia va con PMID y sin DOI ni autores |
| Preprint de Remmert (series por sesión) | No se usa como apoyo |

No se han ejecutado los tests del repo con MySQL: la imagen no se pudo descargar. No hay datos reales de usuarios.

## 7. Implicaciones para Forja
Cada cifra de estos documentos es una de tres cosas: dato publicado, medida sintética o supuesto. En la app y el README solo caben las primeras, con su fuente.

## 8. Propuestas de mejora
INV-07 (intervalos), INV-24 (medir si se completan los planes), INV-25 (auditoría de accesibilidad).

## 9. Prioridad
Media las tres.

## 10. Referencias verificadas
- Cox et al. 2025, *Int J Behav Nutr Phys Act*. [doi:10.1186/s12966-025-01868-8](https://doi.org/10.1186/s12966-025-01868-8) (T)
- Currier et al. 2026. [doi:10.1249/MSS.0000000000003897](https://doi.org/10.1249/MSS.0000000000003897) (T, parcial)
- Rhodes et al. 2017, *Br J Sports Med* 51(20):1466-1472. [doi:10.1136/bjsports-2016-096950](https://doi.org/10.1136/bjsports-2016-096950) (R; metadatos en el repositorio de la Universidad de Victoria)
- W3C, WCAG 2.2, [criterio 2.5.8](https://www.w3.org/WAI/WCAG22/Understanding/target-size-minimum.html) (O)

Revisión de cada fuente: al cambiar la regla que apoya o, como tarde, en un año. Las listas de sustancias, cada diciembre.
