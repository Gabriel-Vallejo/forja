# Pose: esqueletos e imágenes sintéticos

- **Origen:** generado por código, con semillas fijas: `forja_vision/cv/sintetico.py` (esqueletos de 33 puntos de MediaPipe, frontales y neutros, con los ratios pedidos y ruido gaussiano) y `evaluar.py` (escenas con formas y grano, y sus versiones degradadas). No hay ninguna persona ni foto real.
- **Licencia:** el del repositorio; no hay datos de terceros.
- **Etiquetado:** por construcción. El tramo real sale del ratio con el que se genera el esqueleto; el código de rechazo esperado, del defecto aplicado (luz, contraste, desenfoque, punto oculto o en el borde, hombros o caderas inclinados, rodilla flexionada, asimetría, ninguna o varias personas).
- **Partición:** no hay entrenamiento; todo es prueba.
- **Métricas:** acierto de tramos entre los determinados y tasa de determinados (ruido 0,2 %, 0,4 % y 0,6 % de la altura; el umbral se mide con 0,4 %, igual al σ supuesto por el servicio), rechazo con el código correcto por defecto simulado y rechazo falso de fotos y poses buenas.

## Con personas (`real.py`)
Fotos y cinta de 15-20 personas, según [PROTOCOLO.md](PROTOCOLO.md). Se versiona solo `resultados/pose_real.json`: agregados, sin identificadores, fotos ni medidas.

## Qué NO demuestra
- La precisión de MediaPipe ni de los ratios frente a una cinta métrica en personas reales (pendiente: ≥ 15 personas).
- Que los cortes de los tramos (P) sirvan para elegir ejercicios: no están validados.
- Que los umbrales de calidad (Laplaciano, luz, contraste) estén calibrados con fotos reales: las escenas «buenas» son nítidas por construcción.
- Que una foto aceptada sea exacta: el pre-flight solo descarta defectos evidentes.
