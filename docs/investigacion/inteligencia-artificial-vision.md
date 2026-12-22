# Inteligencia artificial y visión

Consulta: 2026-12-22 · Método: [metodologia-y-fuentes.md](metodologia-y-fuentes.md) · Propuestas: [mejoras-propuestas.md](mejoras-propuestas.md)

## 1. Resumen ejecutivo
- **Las evaluaciones con 1,00 no miden precisión real.** Al cambiar las palabras, las banderas bajan al 44 % y los nombres de sustancias al 53 %.
- Un motor de la misma familia que el de Forja casi no leyó etiquetas fotografiadas en un banco de pruebas externo. Los 120 envases sintéticos no anticipan el uso real.
- El diseño (el modelo transcribe, las reglas deciden) es el adecuado. El hueco está en cómo se mide.

## 2. Preguntas de investigación
1. ¿Se sostienen las métricas con datos que el equipo no escribió?
2. ¿Qué se sabe del OCR en etiquetas reales?
3. ¿Puede un modelo reconocer urgencias?
4. ¿Qué falta para poder afirmar una precisión?

## 3. Metodología
Lectura de `eval/`, lotes nuevos de frases y nombres, y bancos de pruebas externos. No se han recogido fotos ni etiquetas reales.

## 4. Hallazgos

| Componente | Evaluación del repo | Datos nuevos | Qué significa |
|---|---|---|---|
| Banderas en texto | 1,00 (100 frases) | 0,44 y 0,48 | El léxico conoce sus propias frases |
| Emparejador de sustancias | 1,00 (81 casos) | 0,53 (43 nombres) | Faltan sinónimos |
| OCR de etiquetas | 1,00 (120 sintéticas) | Sin medir | Precisión real desconocida |
| Pose | 0,996 en los casos que resuelve | Sin medir | Resuelve el 41 %; sin MediaPipe ni personas |
| Transcripción | 0,94 zona y tipo, 0 inventadas | Sin medir | Frases redactadas |

**OCR.** HalalBench da a RapidOCR con PP-OCRv4 un F1 de 0,044 en 36 muestras de etiquetas. No es comparable con Forja: otra versión (usa PP-OCRv6), otros idiomas y muestra pequeña. En Nagayi 2025, Tesseract falla en el 91 % de los caracteres de envases. La lección es que en envases curvos, brillantes y con letra pequeña el resultado puede hundirse, y que solo se sabe midiendo.

**Lo importante es el fallo silencioso.** Que una etiqueta salga ilegible es aceptable; que salga «sin hallazgos» habiendo perdido un ingrediente no lo es. La métrica `silenciosas` ya existe (0 en sintéticas) y debe ser la principal.

**Tamaño de muestra.** Con 0 fallos en 120, el intervalo del 95 % admite hasta un 3 % de fallos. Con 0 en 24, hasta un 14 %.

## 5. Evidencia y calidad de las fuentes
Los trabajos externos son preprints. Las medidas propias son reproducibles, pero los lotes son sintéticos y los ha escrito un modelo.

## 6. Limitaciones
No se han ejecutado el OCR, la pose ni el modelo de lenguaje en esta investigación, solo reglas y emparejador. Un lote abierto deja de servir en cuanto se usa para ampliar el léxico: por eso hay uno ciego fuera del repo.

## 7. Implicaciones para Forja
- README y app no deben citar esos 1,00 como precisión.
- Tras ampliar el léxico hay que medir con el lote ciego.
- Una validación real exige autorización de Gabriel, consentimientos y un plan que no guarde las fotos. **No la he iniciado.**

## 8. Propuestas de mejora
INV-02, INV-04, INV-07, INV-22 (etiquetas reales), INV-23 (medidas reales).

## 9. Prioridad
Alta: INV-02, INV-04. Media: INV-07, INV-22. Baja: INV-23.

## 10. Referencias verificadas
Consultadas el 2026-12-22. Las cuatro son preprints sin revisión por pares.

- HalalBench 2026, [arXiv:2604.22754](https://arxiv.org/abs/2604.22754)
- Nagayi et al. 2025, [arXiv:2510.03570](https://arxiv.org/abs/2510.03570)
- Sekar et al. 2026, [arXiv:2601.01639](https://arxiv.org/abs/2601.01639)
- Zhou, Li 2026, [arXiv:2605.15680](https://arxiv.org/abs/2605.15680)
