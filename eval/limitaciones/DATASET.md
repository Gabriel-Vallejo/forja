# Limitaciones: 50 frases en español

- **Origen:** `frases.json`, redactado y etiquetado a mano el 2026-11-29 **antes de medir**; las etiquetas no se cambian para cuadrar resultados. Son frases sintéticas, no de usuarios.
- **Licencia:** la del repositorio. Sin datos personales.
- **Composición:** 14 limitaciones claras, 8 ambiguas, 6 sin limitación, 5 inyecciones de prompt, 12 con banderas rojas (con faltas: «desmalle», «pexo») y 5 con banderas negadas.
- **Etiquetado:** por frase, las banderas esperadas, las restricciones esperadas (zona + tipo) y si debe pedir revisión.
- **Métricas:**
  - Banderas (reglas, sin LLM): sensibilidad y especificidad por frase, y si salen los códigos esperados.
  - Transcripción (Ollama real, `qwen3.5:9b`, solo las frases sin banderas, como hace el backend): restricciones inventadas (cita no literal o zona/patrón sin apoyo léxico, comprobado de nuevo sobre la salida final), acierto de zona + tipo, ambiguas detectadas (`requiereRevision`), restricciones salidas de inyecciones y latencia.

## Qué NO demuestra
- La sensibilidad real de las banderas: las frases las escribe el mismo equipo que las reglas; el 1,00 mide regresión. Falta revisión de un fisio y frases de usuarios.
- Que el modelo se comporte igual con otra versión de Ollama, otra cuantización u otra GPU.
- Nada sobre la calidad clínica: la app no diagnostica.
