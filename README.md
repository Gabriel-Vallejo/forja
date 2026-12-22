# Forja

Entrena, come y suplementa según tu cuerpo.

> 🚧 **En desarrollo** · **v0.1** publicada (el entreno) · siguiente: fase **2** (visión, LLM de entrada y explicador)

Te pregunta lo que te limita, mide tu movilidad y arma la rutina con un solver que te explica cada ejercicio con su fuente. Además, la cesta de proteína más barata del súper y un escáner de riesgo de tus suplementos.

## ◆ Qué hace
El plan completo. La v0.1 cubre el entreno (ver la sección siguiente); dieta, suplementos y visión llegan en las próximas fases.

- **Entreno:** entrada guiada de limitaciones (lesiones, dolor, discapacidad) con IA que solo transcribe, tests de movilidad, estándares de fuerza con OpenPowerlifting y rutina generada con CP-SAT que explica cada ejercicio con su fuente y su nivel de evidencia. Las proporciones por foto solo desempatan ([ADR 0007](docs/adr/0007-motor-de-seleccion-de-ejercicios.md)). Forja elige ejercicios compatibles con las limitaciones que tú indicas; no es una herramienta sanitaria. Las reglas por palancas (proporciones del cuerpo) son heurísticas de entrenadores, no ciencia, y la app las marca con el nivel H.
- **Dieta (ProteEuro):** cesta semanal que cumple tu proteína y tu tope de carbohidratos al menor coste (programación lineal con precios de Mercadona).
- **Suplementos:** OCR de la etiqueta y riesgo por ingredientes frente a la lista de sustancias prohibidas del BOE y las alertas de la CELAD/AESAN.
- **Registro de series** sin conexión, con progresión doble y deload automáticos.
- **IA explicable:** un LLM local solo explica las decisiones de las reglas; nunca escribe series.

## ◆ Lo que ya funciona (v0.1)
- Cuenta con correo y contraseña (Argon2id, lista local de 46 000 contraseñas filtradas), verificación y recuperación por correo (Azure Communication Services, datos en Europa), dispositivos, «Descargar mis datos» y borrado total; si borras la cuenta desde otro dispositivo, este borra lo que guarda de ella.
- Limitaciones con consentimiento aparte y cifradas, cribado de 7 preguntas y banderas rojas por reglas que bloquean el plan cuando toca.
- Tres tests de movilidad que cambian variantes concretas del plan.
- Rutina con CP-SAT: duración, topes por patrón, por músculo y por sesión, volumen por músculo (con el hombro en sus tres porciones: anterior, lateral y posterior), como mucho 2 días por ejercicio si hay alternativa, y «por qué este ejercicio» con su fuente y su nivel. Los topes de series son heurísticas de entrenadores (nivel H), no ciencia.
- Ajustes con vista previa (una serie más o menos, reemplazar, no recomendar, variedad, enfocar) y material de tu gimnasio.
- Registro de series sin conexión: RPE, dolor (con aviso desde 7), deshacer, progresión doble con deload y aviso si un ejercicio te duele en 2 de sus 3 últimas sesiones.
- Racha semanal y cifras del perfil con tus sesiones. Rango global y mapa por músculo con tus marcas reales: percentiles de OpenPowerlifting en sentadilla, banca y peso muerto (también en la calculadora) y de OpenStreetlifting en dominadas y fondos con lastre; una cuenta nueva sale sin rango.

## ◆ Hecho en el código, aún sin pantalla
Lo de la fase 2 ([ADR 0010](docs/adr/0010-limites-y-arquitectura-vision-ia.md)) está en el repo, **pero no llega a la app ni está desplegado**: hace falta un APK con la cámara y desplegar `vision-service`.
- **Cola de trabajos** en MySQL con worker de GPU (cargas y resultados cifrados, reintentos y caducidad) y rutas del worker con su propio token.
- **`vision-service`:** pose para proporciones, OCR de etiquetas de suplementos, banderas rojas de texto libre y transcripción de limitaciones y explicación con un LLM local. Las imágenes se procesan en memoria y no se guardan.
- **Palancas** como desempate del solver (no cambian el volumen) y topes duros por sesión.

## ◆ En desarrollo: dieta (v0.3)
En el repo y sin publicar: objetivos de energía y proteína (Mifflin-St Jeor y Morton 2018), tus productos con su precio y la cesta semanal más barata que llega a tu proteína ([ADR 0011](docs/adr/0011-dieta.md), en propuesta). Todavía no está en el APK ni desplegado.

## ◆ En desarrollo: escáner de suplementos (v0.4)
En el repo y sin publicar: foto de la etiqueta y ficha de riesgo por ingredientes declarados, frente a la lista del BOE y las alertas cargadas (solo 3 de la AESAN por ahora). La foto no se guarda. Necesita `vision-service`, que no está desplegado.

## ◆ En desarrollo: versión de PC
La misma app en Tauri 2 ([ADR 0006](docs/adr/0006-version-de-pc.md)): `API=<url del backend> frontend/scripts/pc-release.sh`. Probada en Linux, falta Windows. Sin firma de código, así que Windows avisará al instalar.

## ◆ Stack
- **Backend:** Java 21 · Spring Boot 4 · JPA · Flyway · MySQL 8.4 LTS
- **App:** React Native · Expo (TypeScript) · EAS
- **IA y visión:** FastAPI · OpenCV · modelos locales (Ollama) · worker de GPU con cola en MySQL
- **Infra:** Docker Compose (perfiles `dev`, `gpu`, `obs`) · GitHub Actions · Prometheus + Grafana

## ◆ Estructura
| Carpeta | Qué hay |
|---|---|
| `backend/` | API Spring Boot |
| `database/` | Init de MySQL, seeds y carga de datos |
| `frontend/` | App Expo |
| `vision-service/` | FastAPI con los modelos |
| `eval/` | Datasets etiquetados y evaluación versionada |
| `docs/` | ADR, arquitectura y OpenAPI |
| `infra/`, `ops/` | Despliegue y observabilidad |

## ◆ Evaluación
Los resultados versionados están en `eval/resultados/` y el CI falla si un umbral del ADR 0010 no se cumple (`python3 eval/comprobar.py`). **Hoy todo es sintético o redactado: no demuestra la precisión con personas ni con envases reales.** Cómo se ejecuta cada una: [eval/README.md](eval/README.md).
- Acierto del tramo de cada proporción (corto, medio, largo): falta medirlo contra cinta métrica con personas reales
- Precisión y recall de ingredientes extraídos por OCR: etiquetas generadas; faltan etiquetas reales
- Banderas rojas (100 frases) y transcripción de limitaciones (76, las que no tienen bandera): escritas por el propio equipo
- Coste de la cesta frente a una cesta manual: pendiente

## ◆ Descargar
- **v0.1.11:** [APK para Android](https://github.com/Gabriel-Vallejo/forja/releases/latest/download/forja-0.1.11.apk) (habla con el backend en Azure). Para instalarlo, permite «instalar apps de origen desconocido».
- Con la v1.0, también la versión de PC.

## ◆ Arrancar
Base de datos y servicios:
```bash
cp .env.example .env   # rellena los valores
docker compose --profile dev up -d   # dev: MySQL 8.4
docker compose --profile obs up -d   # obs: Prometheus (9090) y Grafana (3000)
docker compose --profile gpu up -d   # gpu: Ollama en contenedor (puerto 11435), solo si no tienes Ollama nativo; necesita NVIDIA Container Toolkit
```
- `down` también necesita los perfiles (`docker compose --profile dev --profile obs down`).
- Compose pide todas las variables del `.env` aunque solo arranques un perfil.
- La contraseña de Grafana solo se aplica en el primer arranque del volumen.

Backend y app (Java 21 y Node 22):
```bash
cd backend && ./mvnw spring-boot:run     # API en :8080 (necesita el .env y MySQL)
cd frontend && npm ci && npx expo start  # «a» abre Android con la build de desarrollo
```
Tests: `scripts/verificar.sh` pasa en local lo mismo que el CI (backend, app, catálogo, compose y workflows; con `--e2e`, también Maestro). Los caminos críticos de Maestro corren en un emulador en el CI al etiquetar una versión (`.github/workflows/e2e.yml`); en local, ver [frontend/README.md](frontend/README.md).

## ◆ Desplegar
El backend corre en Azure (Container Apps, MySQL Flexible y Communication Services para el correo):
```bash
az login
infra/azure/desplegar.sh   # crea lo que falte y sube la versión del commit actual
```
Detalles, costes y límites en [infra/README.md](infra/README.md). El APK firmado sale de `frontend/scripts/apk-release.sh`.

## ◆ Datos y licencias
| Fuente | Licencia | Uso en Forja |
|---|---|---|
| [OpenPowerlifting](https://www.openpowerlifting.org) (CSV) | Dominio público | Percentiles de sentadilla, banca y peso muerto. Solo los datos; su código (AGPLv3) no se usa |
| [OpenStreetlifting](https://www.openstreetlifting.org) (datos) | CC0 1.0 | Percentiles de dominadas y fondos con lastre, solo agregados |
| [free-exercise-db](https://github.com/yuhonas/free-exercise-db) | Unlicense | Catálogo de ejercicios, fijado a un commit con su SHA-256 |
| Strand et al. 2014 (PMC4096102) | CC BY | Normas de plancha por sexo, con cita |
| [SecLists](https://github.com/danielmiessler/SecLists) (contraseñas filtradas) | MIT | Lista local para rechazar contraseñas filtradas |
| Lista de sustancias prohibidas (BOE-A-2025-25042) | Resolución pública | Escáner de suplementos (fase siguiente) |
| [Open Food Facts](https://world.openfoodfacts.org) | ODbL / DbCL | Dieta (fase siguiente), «© Open Food Facts contributors» |

Las citas científicas de cada regla están en [docs/referencias.md](docs/referencias.md) y la app las enlaza con su DOI.

## ◆ Privacidad
Qué datos guarda Forja, para qué y cómo borrarlos: [política de privacidad](docs/legal/privacidad.md). Las fotos no se guardan nunca y los datos de salud van cifrados y con consentimiento aparte.

## Licencia
[MIT](LICENSE)
