# docs/adr

Decisiones de arquitectura numeradas (0001-…).

| ADR | Decisión | Estado |
|---|---|---|
| [0001](0001-stack.md) | Monolito modular en Java 21 + Spring Boot 4, MySQL 8.4 LTS, FastAPI para IA, Expo | aceptada |
| [0002](0002-solver-cp-sat.md) | Rutina con OR-Tools CP-SAT: filtro previo, volumen y frecuencia con holgura, traza | aceptada |
| [0003](0003-cola-de-trabajos-gpu.md) | Cola en MySQL con `SKIP LOCKED`; el worker de GPU del portátil tira por HTTPS; las imágenes no se encolan | aceptada |
| [0004](0004-privacidad-fotos-y-datos-de-salud.md) | Fotos en memoria, consentimiento del art. 9.2.a, cifrado por columna, borrado real | aceptada |
| [0005](0005-fuentes-de-datos.md) | free-exercise-db, OpenPowerlifting CSV, OFF, mercaapi autoalojado, lista del BOE y CELAD/AESAN | aceptada |
| [0006](0006-version-de-pc.md) | Versión de PC: export web de Expo dentro de Tauri 2 (Windows y Linux); en PC las fotos se suben como archivo | aceptada |
| [0007](0007-motor-de-seleccion-de-ejercicios.md) | Motor de selección: restricciones de la entrada de limitaciones (IA que solo transcribe), movilidad y reglas con evidencia; las palancas por foto solo desempatan | aceptada |
| [0008](0008-sincronizacion-sin-conexion.md) | Registro sin conexión: UUID del cliente, `PUT /sesiones/{uuid}`, outbox en el móvil, series que solo se añaden y plan versionado | aceptada |
| [0009](0009-autenticacion.md) | Autenticación: JWT de 15 min en cabecera, refresco rotatorio por dispositivo, Argon2id y recuperación por correo | aceptada |
| [0010](0010-limites-y-arquitectura-vision-ia.md) | Topes duros de entreno, desempate por proporciones en dos fases, pose y OCR en CPU sin LLM en suplementos, cola de trabajos de IA | aceptada |
| [0011](0011-dieta.md) | Objetivos de dieta sin guardar datos y cesta semanal con envases enteros en CP-SAT | propuesta |
| [0012](0012-plan-manual-plantillas-y-ajustes.md) | Plan manual como versión de plan, plantillas en código y ajustes de la app en el servidor | propuesta |
