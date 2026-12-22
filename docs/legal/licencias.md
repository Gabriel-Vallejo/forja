# Inventario de licencias

Revisado el 2026-12-22 sobre `main` (`f19e892`). Lo de las bibliotecas sale de los paquetes instalados o de sus POM, no de memoria; donde no se pudo comprobar, lo dice. No es asesoría legal.

**Conclusión:** no hay ninguna dependencia AGPL ni GPL dentro de lo que Forja distribuye hoy (código y APK), y la licencia MIT del código es compatible con lo que usa. Quedan cuatro cosas abiertas: los avisos dentro del APK, ML Kit en el próximo APK, las imágenes de servidor si algún día se publican y tres orígenes de datos sin confirmar.

## Qué se distribuye
La obligación de copyleft o de conservar avisos nace casi siempre al **distribuir**, así que importa qué sale de casa.

| Pieza | ¿Se distribuye hoy? | Qué obliga |
|---|---|---|
| Código del repo | Sí, público | `LICENSE` y `NOTICE` |
| APK (GitHub Releases, v0.1.11) | Sí | Avisos de npm, fuentes y bibliotecas nativas |
| PC (Tauri) | No | Al publicarla: avisos de Rust y enlace al código de lo que es MPL-2.0 |
| Backend y `vision-service` | No, corren en Azure desde un registro privado | Nada mientras no se publiquen las imágenes |
| Modelos | No van en el repo ni en el APK | Citar licencia y revisión |

## App (npm)
`package-lock.json`: 1409 paquetes, todos con licencia declarada y permitida. En el JavaScript de Android entran 64 ([avisos](avisos-terceros.txt)).

| Licencia | Dónde | Obligación | Riesgo |
|---|---|---|---|
| MIT, ISC, BSD, 0BSD, BlueOak, Unlicense, CC0, Python-2.0 | Casi todo | Conservar el aviso en lo distribuido | Bajo |
| Apache-2.0 | Algunas | Conservar aviso, licencia y NOTICE | Bajo |
| OFL-1.1 (más MIT del envoltorio) | Inter 0.4.2, JetBrains Mono 0.4.1, Noto Serif JP 0.4.4 | Incluir la licencia; no vender la fuente suelta | Bajo |
| MPL-2.0 | `lightningcss` 1.33.0 | Solo herramienta de build; no va en la app | Bajo |
| CC-BY-4.0 | `caniuse-lite` | Solo build | Bajo |
| BSD-3-Clause o GPL-2.0 | `node-forge` | Se elige BSD-3-Clause; solo build | Bajo |

## App (bibliotecas nativas de Android)
| Componente | Licencia | Comprobada en |
|---|---|---|
| React Native 0.88.1, Fresco 3.7.0, infer-annotation 0.18.0 | MIT | POM |
| OkHttp 4.9.2, Okio, zstd-kmp 0.4.0, android-image-cropper 4.7.0, jsr305 3.0.2 | Apache-2.0 | POM |
| SoLoader 0.12.1, fbjni 0.7.0 | Apache-2.0 | POM |
| Kotlin, coroutines, serialization | Apache-2.0 | POM |
| Public Suffix List (dentro de OkHttp) | MPL-2.0 | `NOTICE` dentro del APK |
| AndroidX, CameraX, Material 1.13.0 | Apache-2.0 | **Sin comprobar**: el repositorio de Google no era accesible |
| commons-codec, commons-io, brotli `dec`, gson | Apache-2.0 o MIT | **Sin comprobar**: el POM la hereda del padre |
| Bouncy Castle | Licencia propia de tipo MIT | POM (versión del APK sin comprobar) |
| C++ dentro de React Native y Fresco (Hermes, Folly, glog, fmt, Boost, double-conversion, libwebp, giflib, libjpeg-turbo) | Permisivas | **Sin comprobar una a una** |
| **ML Kit y Google Play Services** (los trae `expo-camera`) | **Propietarios**, términos de Google | No autorizados: ver abajo |

**ML Kit.** No está en el APK publicado: la v0.1.11 no lleva cámara. El siguiente APK sí lo llevaría, porque `expo-camera` incluye por defecto el lector de códigos de barras. No es software libre y [envía datos de uso y del dispositivo](https://developers.google.com/ml-kit/android-data-disclosure). Forja no lee códigos de barras: se quita con `barcodeScannerEnabled: false`. Hecho cuando el árbol de dependencias de Gradle no tenga `com.google.mlkit` ni `play-services`.

**Avisos que faltan en el APK.** MIT, BSD, ISC, Apache-2.0 y OFL piden conservar su texto en las copias, y la v0.1.11 no lo hace. Los de npm ya están generados. Los nativos se sacan mejor en la compilación, con un plugin de Gradle que lea los POM de lo que se empaqueta de verdad.

## PC (Rust y Tauri)
Resueltas con `cargo metadata --locked`. Todo permisivo salvo cinco piezas MPL-2.0: `cssparser` 0.38.0, `cssparser-macros` 0.7.1, `dtoa-short` 0.3.5, `option-ext` 0.2.0 y `selectors` 0.41.0. MPL es copyleft por archivo: no afecta al código de Forja, pero al publicar el instalador hay que decir dónde está el código de esas piezas. `r-efi` ofrece MIT, Apache o LGPL: se elige MIT.

## Backend (Java)
Obtenidas con `license-maven-plugin`, sin las de test.

| Componente | Licencia | Nota |
|---|---|---|
| Spring Boot 4.0.9, Flyway 11.14.1, OR-Tools 9.15.6755, springdoc, bucket4j | Apache-2.0 | |
| slf4j | MIT | |
| protobuf, ANTLR | BSD | |
| Jakarta, AspectJ, Angus | EPL-2.0 o EDL-1.0 | Sin modificar |
| Logback 1.5.38 | EPL-2.0 o LGPL-2.1 | Se elige EPL-2.0 |
| JNA 5.14.0 | Apache-2.0 o LGPL-2.1+ | Se elige Apache-2.0 |
| **MySQL Connector/J 9.7.0** | **GPL-2.0 con Universal FOSS Exception** | Solo en el servidor. Si se publica la imagen, hay que cumplir la excepción y ofrecer su código |

## vision-service (Python)
No hay lock, así que otra instalación puede traer otras versiones. Estas son las instaladas el 2026-12-22.

| Componente | Licencia | Nota |
|---|---|---|
| mediapipe 1.5.0, RapidOCR 3.10.0 | Apache-2.0 | |
| onnxruntime 1.32.0 | MIT | |
| numpy 2.5.5, Pillow 13.0.0 | BSD-3-Clause, MIT-CMU | |
| certifi, tqdm | MPL-2.0 (tqdm, también MIT) | Sin modificar |
| **opencv 5.1.0.95** (contrib y headless) | Apache-2.0, con **FFmpeg y Qt 5 (LGPL)** dentro | Solo en el servidor. Si se publica la imagen, van sus avisos y su código |

## Imágenes y herramientas
Las licencias de esta tabla son las que publican sus proyectos; no las he comprobado capa a capa. Se usan sin modificar y no se redistribuyen.

| Imagen | Licencia del programa |
|---|---|
| `mysql:8.4.13` | GPL-2.0 |
| `grafana/grafana:13.4.0` | AGPL-3.0. Sin modificar y para uso propio; si se modifica y se da acceso a otros, hay que ofrecer el código |
| `prom/prometheus:v3.17.0`, Trivy 0.76.2, ZAP | Apache-2.0 |
| `ollama/ollama:0.40.23`, Gitleaks 8.30.1, actionlint 1.7.12 | MIT |
| `eclipse-temurin:21` | GPL-2.0 con Classpath Exception |
| `python:3.12.13-slim` | PSF, más los paquetes de Debian |

## Modelos
| Modelo | Revisión | Licencia | Evaluación |
|---|---|---|---|
| MediaPipe Pose Landmarker full | float16/1 | Apache-2.0 | `eval/pose` |
| PP-OCRv6 small (det y rec) y cls v2.0, en RapidOCR | 3.10.0 | Apache-2.0 | `eval/suplementos` |
| Qwen 3.5 9B, Q4_K_M | digest en `models.yaml` | Apache-2.0 | `eval/limitaciones` |

Los tres permiten uso comercial. La licencia del modelo no dice nada de los datos con los que se entrenó.

## Datos
| Fuente | Licencia | Atribución | Estado |
|---|---|---|---|
| OpenPowerlifting (CSV) | Dominio público | Pedida, puesta en la app y en `NOTICE` | Bien. Su código es AGPL-3.0 y no se usa |
| OpenStreetlifting | CC0 | No obliga; puesta | Bien |
| free-exercise-db (`f00c92c`) | Unlicense | No obliga; puesta | Riesgo bajo: el origen de algunas imágenes y textos no está documentado. Mejor no usar sus imágenes |
| Ray et al. 2017 | CC BY 4.0 | Obligatoria, puesta | Bien |
| Strand et al. 2014 | CC BY | Obligatoria | En el README; no he encontrado su uso en la app. Añadir a la pantalla si se usa |
| SecLists | MIT | Obligatoria | En `backend/`; **falta en la app**. La cesión original de la lista de Burnett está **sin confirmar** |
| BOE (sustancias) | Texto legal, art. 13 LPI | Citar fuente y fecha | **La lista de 2025-25042 caduca el 2027-01-01** (ver [auditoría](auditoria-legal.md)) |
| AESAN (3 alertas) | Reutilización de información pública | Citar fuente y fecha | Aviso legal **sin confirmar** |
| Open Food Facts | ODbL (base) y DbCL (contenido) | Obligatoria | Aún no se usa. Al mezclar, la base derivada va también en ODbL: el [ADR 0005](../adr/0005-fuentes-de-datos.md) ya la separa |
| wger | CC BY-SA, por ejercicio | Autor y licencia por ejercicio | Aún no se usa |
| `mercaapi` | Sin licencia de datos conocida | | **No autorizada.** Apagada por defecto; puede chocar con el derecho sobre bases de datos (art. 133 LPI). Alternativa: precios que escribe la persona |

## Comprobarlo
```bash
node scripts/licencias.mjs comprobar        # falla si entra una licencia no permitida
node --test scripts/licencias.test.mjs
```
La regla está en `scripts/licencias.mjs`. Cubre npm; Java, Python y Rust se revisan a mano por ahora. Si falla, mira la licencia real del paquete y apúntala aquí antes de permitirla. Una licencia ambigua no se autoriza: se busca otra dependencia.

Para regenerar los avisos después de cambiar dependencias:
```bash
cd frontend && npm ci && npx expo export -p android --source-maps --output-dir /tmp/forja-export
cd .. && node scripts/licencias.mjs avisos /tmp/forja-export/_expo/static/js/android/*.map
```
