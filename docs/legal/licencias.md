# Inventario de licencias

Revisado el 2026-12-22. Lo de las bibliotecas sale de los paquetes instalados o de sus POM, no de memoria; donde no se pudo comprobar, lo dice. No es asesoría legal.

**Lo que se puede decir hoy:** en el JavaScript y en las bibliotecas Java y Kotlin del próximo APK, comprobadas una a una, no hay GPL ni AGPL. En el servidor sí hay GPL (MySQL Connector/J, con excepción) y no se distribuye.

**Lo que no se puede decir:** que no haya ninguna licencia conflictiva en *todo* lo distribuido. El C y C++ compilado de Android está inventariado a mano, y el APK v0.1.11, que ya se descargó, se compiló antes de tener este control.

## Qué se distribuye
La obligación de copyleft o de conservar avisos nace casi siempre al **distribuir**, así que importa qué sale de casa.

| Pieza | ¿Se distribuye hoy? | Qué obliga |
|---|---|---|
| Código del repo | Sí, público | `LICENSE` y `NOTICE` |
| APK (GitHub Releases, v0.1.11) | Sí | Avisos de npm, fuentes y bibliotecas nativas. **Esa versión no los lleva**; la próxima, sí |
| PC (Tauri) | No | Al publicarla: avisos de Rust y enlace al código de lo que es MPL-2.0 |
| Backend y `vision-service` | No, corren en Azure desde un registro privado | Nada mientras no se publiquen las imágenes |
| Modelos | No van en el repo ni en el APK | Citar licencia y revisión |

## App (npm)
`package-lock.json`: 1409 paquetes, todos con licencia declarada y permitida. En el JavaScript de Android entran 64 ([avisos](avisos-terceros.txt)).

| Licencia | Dónde | Obligación | Riesgo |
|---|---|---|---|
| MIT, ISC, BSD, 0BSD, BlueOak, Unlicense, CC0, Python-2.0 | Casi todo | Conservar el aviso en lo distribuido | Bajo |
| Apache-2.0 | Algunas | Conservar aviso, licencia y NOTICE | Bajo |
| OFL-1.1 (más MIT del envoltorio) | Inter 0.4.2, JetBrains Mono 0.4.1, Montserrat 0.4.2, Noto Serif JP 0.4.4 | Incluir la licencia; no vender la fuente suelta | Bajo |
| MPL-2.0 | `lightningcss` 1.33.0 | Solo herramienta de build; no va en la app | Bajo |
| CC-BY-4.0 | `caniuse-lite` | Solo build | Bajo |
| BSD-3-Clause o GPL-2.0 | `node-forge` | Se elige BSD-3-Clause; solo build | Bajo |

## App (bibliotecas nativas de Android)
La lista completa, con versión y licencia, está en [`modulos-android.json`](../../scripts/licencias/modulos-android.json). La saca Gradle de lo que resuelve para la versión de release, no de lo que dice `package.json`. CI falla si cambia sin actualizarla.

Son 183, todas con licencia declarada en su POM y permitida:

| Licencia | Bibliotecas |
|---|---|
| Apache-2.0 | 122 |
| MIT | 55 |
| Apache-2.0 y BSD-2-Clause | 4 |
| Apache-2.0 y BSD-3-Clause | 1 |
| BSD-3-Clause | 1 |

La única excepción es `bolts-tasks` 1.4.0: su POM dice solo «BSD License» y se leyó el texto. Los `NOTICE` que traen `commons-codec`, `commons-io` y `jakarta.inject-api` van en los avisos; se buscaron en 82 de las bibliotecas, las que están en Maven Central. En las de Google (AndroidX y Material), Hermes, React Native y los módulos de Expo **no se han buscado**.

**C y C++ dentro de esas bibliotecas.** No tiene POM. Versiones tomadas del código de React Native 0.88.1 y Fresco 3.7.0:

| Componente | Licencia |
|---|---|
| Folly 2024.11.18.00 | Apache-2.0 |
| Boost 1.83.0 | BSL-1.0 |
| glog 0.3.5, double-conversion 1.1.6 | BSD-3-Clause |
| fmt 12.1.0, fast_float 8.0.0, nlohmann-json 3.11.2, Hermes | MIT |
| libjpeg-turbo 2.1.5.1 (versión vista en el `.so` del APK) | IJG, BSD-3-Clause y Zlib |
| libpng 1.6.37, libwebp 1.3.2, giflib 5.2.1 | libpng-2.0, BSD-3-Clause, MIT |
| zstd (dentro de zstd-kmp) | BSD-3-Clause. Versión sin comprobar |
| libc++ del NDK | Apache-2.0 con excepción LLVM |
| SQLite 3.53.3 (en `expo-sqlite`) | Dominio público |
| Public Suffix List (dentro de OkHttp) | MPL-2.0; se cita su origen |

Puede faltar alguna: ninguna herramienta lo ha sacado del binario.

### ML Kit
| Pregunta | Respuesta | De dónde sale |
|---|---|---|
| ¿Quién lo trae? | `expo-camera` 58.0.14, por defecto: `com.google.mlkit:barcode-scanning` 17.3.0, `play-services-code-scanner` 16.1.0, `play-services-mlkit-document-scanner` 16.0.0-beta1 y `camera-mlkit-vision` 1.6.0 | Su `build.gradle` |
| ¿Está en la v0.1.11? | No: esa versión no lleva cámara | APK descargado |
| ¿Bastaba con `barcodeScannerEnabled: false`? | **No.** Expo entrega el módulo ya compilado, con sus dependencias fijas, y la opción se ignora. El árbol de Gradle seguía trayendo ML Kit, Play Services, `datatransport` y piezas de Firebase | Árbol de Gradle, ejecución del 2026-12-22 |
| ¿Cómo se quita? | Compilando `expo-camera` desde su código (`buildFromSource` en `package.json`) con las dos opciones apagadas: la de códigos de barras y la de documentos | Árbol de Gradle del 2026-12-22 con ese cambio: ninguna biblioteca de ML Kit, Play Services, `datatransport` ni Firebase. El APK construido se mira aparte: el [E2E del 2026-12-22](https://github.com/Gabriel-Vallejo/forja/actions/runs/51070589966), sobre `96990ec`, pasó `comprobar-apk.sh` y los 4 flujos del emulador. Es un APK x86_64 de prueba, no el que se publica. El dex guarda referencias a ML Kit porque el código de `expo-camera` las nombra; no son la biblioteca. Y como la versión de release va ofuscada, los nombres de clase no bastan para descartarla: la prueba firme es el árbol. |
| ¿Qué enviaría? | Según [Google](https://developers.google.com/ml-kit/android-data-disclosure): datos del dispositivo y de la app, identificadores que no ligan a una persona, rendimiento, configuración, tamaños de entrada y salida y errores, cifrados en tránsito. Esa página no dice si la imagen sale del móvil | Documentación de Google |
| ¿Se ha visto enviar algo? | No lo he medido. Llevar la biblioteca no demuestra un envío; no llevarla lo evita | — |
| ¿Es libre? | No. Se rige por los [términos de ML Kit](https://developers.google.com/ml-kit/terms) | POM |

CI lo vigila por dos lados: el árbol de Gradle no puede tener ML Kit, Play Services, `datatransport` ni Firebase, y el APK construido no puede llevar sus clases ni los permisos que Forja no usa (`frontend/scripts/comprobar-apk.sh`).

## PC (Rust y Tauri)
Resueltas con `cargo metadata --locked`. Todo permisivo salvo cinco piezas MPL-2.0: `cssparser` 0.38.0, `cssparser-macros` 0.7.1, `dtoa-short` 0.3.5, `option-ext` 0.2.0 y `selectors` 0.41.0. MPL es copyleft por archivo: no afecta al código de Forja, pero al publicar el instalador hay que decir dónde está el código de esas piezas. `r-efi` ofrece MIT, Apache o LGPL: se elige MIT.

## Backend (Java)
Obtenidas con `license-maven-plugin`, sin las de test.

| Componente | Licencia | Nota |
|---|---|---|
| Spring Boot 4.0.10, Flyway 11.14.1, OR-Tools 9.15.6755, springdoc, bucket4j | Apache-2.0 | |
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

## Imágenes de la app

Las imágenes de `frontend/assets/originales/` (emblemas, anatomía, ejercicios, marca, comidas y suplementos), las 6 fotos que quedan en `frontend/assets/aportados/ejercicios/` y los iconos derivados de ellas las aportó Gabriel como generadas con IA. **Su licencia no está acreditada** y la licencia MIT del repositorio no las cubre. Recomendación: no dar por apta para la distribución pública definitiva ninguna sin derechos verificados (herramienta, fecha, términos de uso y quién los concede). El detalle, en la [`PROCEDENCIA.md` de los originales](../../frontend/assets/originales/PROCEDENCIA.md) y la [de los recortes](../../frontend/assets/aportados/PROCEDENCIA.md).

El repositorio es público, así que las imágenes ya son visibles en la rama del PR.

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
| SecLists | MIT | Obligatoria, puesta | En `backend/` y en la app. La cesión original de la lista de Burnett está **sin confirmar** |
| BOE (sustancias) | Texto legal, art. 13 LPI | Citar fuente y fecha | La lista de 2026 (BOE-A-2025-25042) se sustituye el 2027-01-01 por [BOE-A-2026-26479](https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-26479), que se carga en otro PR |
| AESAN (3 alertas) | Reutilización de información pública | Citar fuente y fecha | Aviso legal **sin confirmar** |
| Open Food Facts | ODbL (base) y DbCL (contenido) | Obligatoria | Aún no se usa. Al mezclar, la base derivada va también en ODbL: el [ADR 0005](../adr/0005-fuentes-de-datos.md) ya la separa |
| wger | CC BY-SA, por ejercicio | Autor y licencia por ejercicio | Aún no se usa |
| `mercaapi` | Sin licencia de datos conocida | | **No autorizada.** Apagada por defecto; puede chocar con el derecho sobre bases de datos (art. 133 LPI). Alternativa: precios que escribe la persona |

## Comprobarlo
```bash
cd scripts/licencias && npm ci && npm test
node licencias.mjs lock ../../frontend          # todo el package-lock.json está permitido
node licencias.mjs instalados ../../frontend    # el lock dice lo mismo que lo instalado
```
El workflow **Licencias** lo pasa en cada PR que toca la app y, además:
1. Mira qué paquetes acaban en el JavaScript de Android y que ninguno se aceptara «solo para compilar».
2. Le pide a Gradle las bibliotecas nativas de la versión de release y lee la licencia en su POM.
3. Vuelve a generar los avisos y falla si no coinciden con los del repo.

**Cómo decide.** Las expresiones las lee [`spdx-expression-parse`](https://github.com/jslicense/spdx-expression-parse.js), el analizador que usa npm. Con `OR` basta una licencia permitida; con `AND`, todas. Lo que no es SPDX válido, no declara licencia o no está en la lista **falla**: no se adivina. Un `WITH` o un `+` solo valen escritos enteros en la política.

**Si falla,** lee el texto de la licencia, apúntala aquí y añádela a [`politica.json`](../../scripts/licencias/politica.json). Las excepciones van por paquete exacto y con su motivo; no hay comodines.

**Lo que no cubre:**
- Java del servidor, Python, Rust e imágenes: se revisan a mano.
- C y C++ compilado dentro de las bibliotecas de Android: ningún POM lo dice. La lista está puesta a mano en `scripts/licencias/textos/otros/` y hay que revisarla al subir React Native o Fresco.
- Que el texto de un paquete sea de verdad el de la licencia que declara.

Para regenerar los avisos, usa la lista `modulos-android.json` del repo (o la que enseña el workflow al fallar, si ha cambiado) y:
```bash
cd frontend && npx expo export -p android --source-maps --output-dir /tmp/forja-export && cd ..
node scripts/licencias/licencias.mjs avisos frontend /tmp/forja-export/_expo/static/js/android/*.map \
  scripts/licencias/modulos-android.json docs/legal/avisos-terceros.txt frontend/src/datos/avisosTerceros.json
```
