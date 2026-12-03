# Suplementos: casos del emparejador y etiquetas generadas

- **Origen:**
  - `casos.json`: redactado a mano el 2026-11-29, antes de medir. 81 formas en que una sustancia aparece en etiquetas (sinónimos, códigos, erratas de OCR) y 35 pares de textos parecidos que no se pueden confundir.
  - Etiquetas: 120 generadas por `evaluar.py` con PIL (DejaVu Sans) a partir de una lista de ingredientes inocuos y, en el 60 % de ellas, una o dos sustancias críticas; degradadas con rotación de ±8°, desenfoque, ruido, contraste y JPEG. Semilla fija.
- **Licencia:** el del repositorio. Los nombres de sustancias salen del BOE-A-2025-25042 (dominio público).
- **Etiquetado:** por construcción (qué sustancia se planta en cada etiqueta). Sin datos personales.
- **Motor:** RapidOCR 3.10.0 real en CPU, con sus modelos PP-OCRv6 incluidos en el paquete; se ejecuta con la red cortada (`unshare -rn`) para comprobar que no descarga nada.
- **Métricas:** recall de los falsos negativos conocidos y confusiones de pares (emparejador); recall de sustancias críticas, precisión, etiquetas con sustancia que salen `SIN_HALLAZGOS_EN_LISTA` («silenciosas»), `NO_LEGIBLE` en etiquetas limpias y latencia (OCR + veredicto).

## Qué NO demuestra
- El rendimiento con envases reales: brillos, curvatura, tipografías finas, letra pequeña, fondos de color, varias columnas o idiomas mezclados (pendiente: ≥ 100 etiquetas reales).
- Que la lista cubra las clases abiertas del BOE («y otras sustancias con estructura similar»): solo se detecta por nombre.
- Que no haya más alertas sanitarias: solo hay 3 de AESAN cargadas.
