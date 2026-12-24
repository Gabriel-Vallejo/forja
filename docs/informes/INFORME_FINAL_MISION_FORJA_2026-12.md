# Informe final de la misión de desarrollo de Forja (23 y 24 de diciembre de 2026)

Cierre a 2026-12-24, sobre `main` `5b7d27d`. Lo montaron varios hilos de trabajo; cada dato dice de dónde sale cuando no se comprobó contra el repositorio. «Probado» significa pruebas automáticas salvo que se diga otra cosa: **nada de esto se ha probado con personas ni en un móvil real**.

## A. Resumen ejecutivo

**Estado inicial.** `main` en `d646bab` (línea base del generador) y producción en `9872632` (v0.1.12). El generador casi no programaba core, repetía familias en el mismo día y no respetaba todas las zonas con limitaciones. La app no tenía biblioteca, historial, marcas, plan manual, plantillas ni tema claro, y el catálogo salía con nombres en inglés.

**Estado final.** 41 PR fusionados (del 36 al 78, sin el 54 ni el 60, que se cerraron). Generador revisado, app rediseñada en sus cuatro pestañas, servidor para las pantallas nuevas y catálogo en español. Producción en `435b8a3` con migraciones hasta V21 (dato del hilo que desplegó). APK 0.1.14 (`versionCode` 15) del commit `5b7d27d` en una release privada. La última release pública sigue siendo la v0.1.12.

**Resultado general.** Los criterios del generador y de la app se cumplen en gran parte, con tres huecos claros: la duración solo se avisa, la separación torso y pierna es parcial y falta toda la prueba en móvil y en el gimnasio. Forja IA y Dieta siguen ocultas a propósito, así que la app tiene cuatro pestañas y no cinco.

## B. Investigación científica y técnica

Documentos: [auditoría integral del generador](../investigacion/auditoria-integral-generador-2026.md) (fuentes con DOI, nivel y cuánto se leyó, sección 3) y el resto de [`docs/investigacion/`](../investigacion/).

| Conclusión | Decisión técnica |
|---|---|
| Con el volumen igualado, cuerpo entero y partida no se distinguen (Ramos-Campo 2024) | No se presenta ninguna partida como ciencia; el reparto por días es una preferencia blanda |
| El core faltaba por cómo puntuaba el modelo, no por falta de sitio | Se quitó el castigo a músculos sin meta y se puso un tope de 4 series premiadas de core |
| Meter descansos y series de aproximación reales en el modelo dispara las series bajo mínimo (de 174 a 396) | La duración se estima y se avisa; no se recorta volumen para «cumplir» |
| Una serie de compuesto para un músculo secundario no tiene un valor medido | Se mantiene 0,5 como convención |
| El rango compara un levantamiento con competidores, no mide un músculo | La app dejó de presentarlo como percentil global o por músculo |

Las cifras vienen en su mayoría de resúmenes, no de la lectura completa de los artículos. Las reglas por palancas siguen siendo heurísticas de entrenadores.

## C. Generador de rutinas

**Arquitectura** (sin cambios): reglas deterministas filtran el catálogo y un modelo CP-SAT elige y reparte series ([ADR 0002](../adr/0002-solver-cp-sat.md), [ADR 0007](../adr/0007-motor-de-seleccion-de-ejercicios.md)). Ningún LLM interviene. No se cambió de solver.

| Tema | Cambio |
|---|---|
| Sustituciones | Conservan la función muscular; las incompatibles medidas bajaron a 0 en el corte del gimnasio (43 en la línea base) |
| Familias | Penalización de familia repetida en el mismo día; límite propio para el peso muerto |
| Core | Sin castigo por objetivo 0; máximo 4 series premiadas salvo que se enfoque |
| Cobertura y volumen | Volumen directo e indirecto contado aparte; lo que no cabe se avisa |
| Presupuesto del solver | Medido; no se subió el límite de tiempo (con cuatro veces más solo se pasaba de 7 a 10 óptimos) |
| Sesiones | Con 4 días o más, preferencia por separar torso y pierna |
| Duración | Aviso en el plan cuando la estimación realista pasa de los minutos pedidos |
| Variedad | «Más variedad» cambia accesorios y conserva básicos |
| Enfoque | Un músculo enfocado nunca pierde series; si no gana ninguna, la nota lo dice; las dos búsquedas van en paralelo |
| Limitaciones | Zonas añadidas al catálogo (hombro por encima de la cabeza, codo, muñeca, rodilla, cadera), solo hacia más restricción |
| Explicaciones | «Por qué» también explica los básicos conservados |
| Comprobación | `ValidadorPlanRealTest` revisa las reglas duras sin usar el solver; `eval/generador` falla ante cualquier cambio de la matriz |

## D. Comparación cuantitativa

30 configuraciones sin limitaciones, planes simulados (sección 14 de la auditoría).

| Métrica | Línea base `d646bab` | Final `12ff5ba` |
|---|---|---|
| Óptimos demostrados | 7 | 6 |
| Series bajo mínimo | 174 | 174 |
| Músculos bajo mínimo | 55 | 53 |
| Frecuencias incumplidas | 50 | 43 |
| Básicos ausentes | 18 | 17 |
| Series de core (planes que lo tienen) | 4 (2) | 74 (20) |
| Familias repetidas en el día | 24 | 1 |
| Ejercicios fuera de su día (4 días o más) | 220 de 399 | 148 de 380 |
| Series totales | 2.188 | 2.250 |
| Planes que se pasan más de 10 minutos | 21 | 21 |
| Tiempo medio por plan | sin dato comparable | 3,6 s (6,1 s con enfoque) |

Lo que empeora y por qué:
- **Un óptimo demostrado menos:** el modelo tiene más términos y el mismo límite de búsqueda.
- **Con el hombro en «evitar»** faltan de 3,5 a 5 series más en el gimnasio y de 9 a 10 en casa: ahora se retiran ejercicios que antes se colaban. En 4 planes de casa algún día queda con menos de 3 ejercicios y se avisa.
- **La cobertura** no mejora en total: los músculos bajo mínimo se quedan casi igual porque el volumen pedido no cabe en el tiempo.
- **Enfocar en producción** (1 CPU) sigue en unos 7,4 s de media (dato del hilo del generador); la mejora medida de 6,1 a 4,5 s fue en una máquina de 4 núcleos.

El commit desplegado, `435b8a3`, da los mismos planes que la medición de `12ff5ba` (dato del hilo del generador). La matriz final de 496 planes no encontró infracciones (PR 74).

## E. Frontend

Rediseño según las referencias con Crimson Ink (PR 61) y funciones añadidas en los PR 38, 43, 45, 48, 50, 52, 53, 55, 69, 72 y 76. Detalle de navegación y uso sin conexión en [`app.md`](../app.md). Las pantallas viven en `frontend/src/pantallas/` y los componentes compartidos en `frontend/src/componentes/` (`Tarjeta`, `TarjetaSesion`, `Segmentado`, `Chips`, `Boton`, `EstadoVacio`, `ConConsulta`, `FiguraCuerpo`, `Truchi`, entre otros).

| Pestaña | Antes | Ahora | Estados y servidor | Pendiente |
|---|---|---|---|---|
| Hoy | Semana y empezar | Cabecera con fecha, sesión con duración estimada, racha de lunes a domingo, próximo objetivo y accesos | Sin plan, sin conexión y envíos pendientes; plan y sesiones | Prueba en móvil |
| Sesión | Lista de ejercicios | Un ejercicio cada vez, «última vez», RIR, «Hecho» fijo, descanso en anillo, pausar y salir | Registro sin conexión ([ADR 0008](../adr/0008-sincronizacion-sin-conexion.md)) | El descanso no sobrevive a cerrar la app |
| Entreno | Mi plan | Mi plan, biblioteca, crear rutina con vista previa, plantillas, desde cero y entreno libre; ficha con «Por qué», «Cómo se hace» e «Historial» | `/planes/*`, `/catalogo/*`; necesitan red | Sin ilustraciones; la respuesta del plan no dice músculos por día |
| Progreso | Rangos y calculadora | Además marcas con línea de 1RM estimado, historial, volumen y escala | `/sesiones`, marcas | Sin historial de tests de movilidad |
| Perfil | Datos y filas de ejemplo | Datos, ajustes del plan, limitaciones, movilidad, ajustes de la app y privacidad; fuera los ejemplos | `/perfil/*` | Recordatorios fuera |

**Errores corregidos:** un cambio de red reiniciaba la sesión y empezaba otra vacía (PR 52); «Descartar entreno» libre enviaba la sesión al historial (PR 76); el teclado tapaba campos; el historial enseñaba primero las sesiones antiguas; el 1RM con una repetición salía un 3,3 % por encima.

**Pruebas:** 797 pruebas de Jest en 87 suites, `tsc` y ESLint en CI; recorridos de Maestro en emulador (E2E en verde). «Entreno libre» falló una vez al volver a Hoy sin causa encontrada; después pasó 8 de 8 (dato del hilo de la app). Sigue abierto.

## F. Configuración

| Ajuste | Pantalla | Persistencia |
|---|---|---|
| Objetivo y experiencia | Ya no se piden (ningún cálculo los usaba) | Lo guardado se conserva y se exporta |
| Días, minutos y material | Ajustes del plan y crear rutina | Servidor (perfil de entreno) |
| Limitaciones | Perfil, con consentimiento aparte | Servidor, cifradas |
| Movilidad | Perfil | Servidor |
| Tema (oscuro, claro, como el móvil) y unidades | Ajustes de la app | Servidor; sin red al abrir sale oscuro y en kg |
| Descanso entre series | Ajustes de la app | Servidor |
| Avisos y días preferidos | **No hay pantalla**: la librería mete Firebase, que la política de licencias rechaza | El servidor ya tiene el campo |
| Privacidad y exportación | Perfil → Privacidad | Descarga y borrado totales |
| Dispositivos | Perfil | Servidor |

## G. Sistema visual

- `frontend/src/theme.ts` es el único sitio con colores, tamaños y tipografías; [`design-system.md`](../design-system.md) documenta tokens y componentes.
- Temas oscuro (por defecto), claro y «como el móvil»; `theme.test.ts` comprueba el contraste de los textos.
- Kanji de acento 鍛 (marca y «Mi plan») y 炎 (racha); Truchi solo en pantallas vacías.
- Adaptado a 320 px, teclado sobre los campos y letra grande (revisado en capturas web).
- Accesibilidad: rol o etiqueta en botones y campos, revisado en código. **TalkBack, letra grande real y zonas táctiles en un móvil, sin probar.**

## H. Backend e infraestructura

- **API nueva:** ajustes de la app, biblioteca y sustitutos, vista previa del plan, plan manual, duración por día, volumen hecho, plantillas, fecha de registro de limitaciones, notas del plan actual, nombre original e instrucciones en el catálogo. Contrato en [`openapi.json`](../api/openapi.json).
- **Migraciones:** V18 `ajustes_app`, V19 estado `manual`, V20 `plan_version.notas` (cifrada) y V21 `ejercicio.instrucciones_es`. Solo añaden. La semilla del catálogo es repetible.
- **Catálogo:** 877 ejercicios con nombre en español (traducción propia, sin revisar por un entrenador) e instrucciones propias en los 66 planificables. No se usan textos ni imágenes de free-exercise-db: hay indicios de que los textos proceden de terceros y el proyecto del que deriva reconoce no tener derechos sobre las imágenes.
- **Privacidad:** las notas del plan van cifradas, se exportan y se borran al editar limitaciones o retirar el permiso. «Cuéntame» y «Explícamelo» siguen apagadas y Dieta oculta.
- **Seguridad:** rutas nuevas bajo sesión, límites de peticiones, filtros de limitaciones en el servidor y Spring Boot 4.0.10 por CVE-2026-59414. Revisión de código, no de Azure: red, copias y alertas quedan sin comprobar.
- **Despliegue** (hilo del portátil): `435b8a3` el 2026-12-24 a las 12:29Z, Flyway de V19 a V21, salud `UP`, sin errores en los logs. Volver a `1f91d90` arranca en local sobre V21, pero recarga el catálogo antiguo, con el fallo del hombro.

## I. Tests

CI de `main` en `5b7d27d`, en verde (CI, Seguridad y Licencias):

| Área | Pruebas | Cobertura |
|---|---|---|
| Backend (MySQL con Testcontainers) | 3.411, 0 fallos | el umbral de JaCoCo pasa |
| Frontend | 797 | ver informe de Jest |
| Catálogo | 81 | 98,6 % |
| `vision-service` | en verde | 98,0 % |

E2E en verde en `435b8a3`; sobre `5b7d27d` no se lanzó (su código es el del PR 78, que sí lo pasó). No ejecutado: pruebas en móvil, TalkBack, carga, y el APK entregado en emulador. La verificación completa del backend no cabe en el tiempo del entorno de trabajo en local; vale la del CI.

## J. Android

- APK 0.1.14 (`versionCode` 15), firmado, del commit `5b7d27d`, en una release privada (dato del hilo del portátil). Se instala encima de la 0.1.13.
- Habla con el backend desplegado. Permite «instalar apps de origen desconocido».
- **Ese binario no se ha probado en emulador ni en un móvil.**
- Después de instalar hay que **generar el plan de nuevo**: el guardado puede tener ejercicios de antes del arreglo del hombro.
- No se publicó en ninguna tienda ni como release pública.

## K. GitHub

41 PR fusionados en `main` (163 commits desde el inicio de la misión), todos con CI en verde. Cerrados sin fusionar: PR 54 (avisos, por Firebase) y PR 60. No quedan PR abiertos en el repositorio de la app antes de este informe. Estado final de `main`: en verde.

## L. Documentación

- Nuevos: este informe, [`app.md`](../app.md), [ADR 0012](../adr/0012-plan-manual-plantillas-y-ajustes.md), auditoría del generador y sus datos.
- Actualizados: README, CHANGELOG, [`arquitectura.md`](../arquitectura.md), `database/README.md`, `eval/generador/DATASET.md` y el vault privado.

## M. Pendientes

**Bugs y dudas abiertas**
- Fallo intermitente de «Entreno libre» al volver a Hoy, sin reproducir.

**Funcionalidad incompleta**
- La separación de torso y pierna es parcial: solo 12 de 84 días con 4 días o más salen puros.
- La duración no cambia, solo se avisa: 21 de 30 planes se pasan más de 10 minutos.
- La cifra «sin enfocar» no coincide en 27 de 108 casos (ya no se enseña).
- Sin recordatorios, sin ilustraciones ni fotos de ejercicios, sin instrucciones fuera de los 66 planificables.
- Plantillas solo con peso corporal: no hay sentadilla ni zancada revisadas sin material.

**Deuda técnica:** familias pesadas distintas del peso muerto limitadas solo por ejercicio; los días no llevan etiqueta torso o pierna en la API; calentamiento y descansos largos son solo informativos.

**Riesgos:** zonas del catálogo puestas con criterio propio, sin revisión profesional; nombres e instrucciones sin revisar por un entrenador; volver de versión en producción recupera el catálogo antiguo.

**Depende de Gabriel:** prueba en el gimnasio, envíos a la asesoría y al profesional sanitario, y decidir si se publica una release.

## N. Evaluación honesta

- **Terminado:** servidor de las pantallas, catálogo en español, cambios del generador, rediseño y flujos principales, despliegue y APK.
- **Probado con pruebas automáticas:** reglas del generador, API, migraciones, privacidad y componentes de la app; recorridos en emulador sobre el código.
- **Solo inspeccionado:** seguridad, accesibilidad y parte de las fuentes científicas (resúmenes).
- **Sin verificar:** el APK entregado en cualquier dispositivo, Azure por dentro, y que los planes sean adecuados para una persona concreta.

**Para probar en el gimnasio**
1. Instala el APK encima de la versión anterior y vuelve a generar el plan.
2. Haz una sesión entera con el móvil en modo avión a ratos; comprueba que las series llegan al historial.
3. Pausa, sal de la app, vuelve y continúa.
4. Cronometra la sesión y compárala con la duración estimada.
5. Mira que ningún ejercicio choque con lo que declaraste como limitación; si alguno choca, apúntalo y no lo hagas.
6. Prueba un entreno libre y descártalo: no debe aparecer en el historial.
7. Di qué nombre o instrucción te suena raro.
