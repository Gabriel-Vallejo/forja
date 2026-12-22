# Revisión del PR 7, diciembre de 2026

Segunda ronda, 2026-12-22. Vuelve a comprobar la auditoría anterior contra el código, el APK y las fuentes oficiales.

> **No es asesoría legal ni dice que Forja cumpla la ley.** Los documentos de esta carpeta son borradores: escritos, no aprobados. «Probado en el código» no significa «cumplimiento confirmado».

## Recomendación
**No publicar todavía la política v3.** El texto cuadra con el código de esta rama, pero:
1. No lo ha visto una asesoría, y la EIPD deja riesgos en «muy alto».
2. Faltan datos que solo están en el portal de Azure: región real, copias, registros y contrato.
3. Fusionar el PR la publica al momento, porque la app enlaza el archivo de `main`. Quien use la v0.1.11 leería cosas que solo hace el próximo APK.

El código no depende de esas respuestas: va aparte, en el [PR 9](https://github.com/Gabriel-Vallejo/forja/pull/9), y se puede fusionar antes. Aquí solo quedan los documentos.

## Qué conclusiones anteriores no se sostenían
| Antes | Ahora |
|---|---|
| `barcodeScannerEnabled: false` quita ML Kit | **Falso.** Expo entrega `expo-camera` ya compilado y la opción se ignora. Lo enseñó el árbol de Gradle |
| La política decía que experiencia y objetivo arman el plan | **Falso.** Se guardan y nadie los usa |
| Retirar limitaciones borra lo del móvil | A medias: quedaba el plan guardado, con el motivo de cada cambio |
| Sin consentimiento no se trata el dolor | El servidor lo descartaba, pero el móvil lo guardaba y lo enviaba |
| La EIPD no ve riesgo residual alto si se cierran unos puntos | No, con la escala de la AEPD: un daño irreversible sobre datos de salud sale «muy alto» aunque sea improbable |
| Las transferencias van por el Marco UE-EE. UU. | El contrato de Microsoft se apoya primero en cláusulas tipo |
| Azure for Students prohíbe dar servicio a terceros | La página de la oferta lo dice de las descargas de software. El contrato sigue sin leer |
| No hay GPL ni AGPL en lo que se distribuye | Comprobado en npm y en Java y Kotlin de Android. El C y C++ está a mano |

## Qué se ha corregido
| Hallazgo | Evidencia | Cambio | Prueba |
|---|---|---|---|
| El dolor se enviaba sin permiso | `FilaSerie` no mira el consentimiento | Se borra antes de sincronizar si el servidor dice que no lo hay. Si no se puede comprobar, el entreno que lleva dolor espera en el móvil y los demás se envían | `registro/`, tests de sincronización |
| El plan quedaba al retirar limitaciones | `olvidarLimitaciones` | Borra también el plan guardado | `limitaciones/consultas.test.ts` |
| Cerrar sesión dejaba la copia entera | `sesion.tsx` | Borra lo enviado y el plan. Si hay entrenos sin enviar, avisa y deja conservarlos o borrarlos | `sesion/`, `registro/` |
| Lo borrado seguía en el archivo de SQLite | Sin `secure_delete` y con diario WAL | Se pone a cero y se vacía el diario | Con SQLite real; al quitar cada línea, falla un test |
| Fotos en caché tras un cierre a medias | Carpetas de la cámara y del selector | Se borran al arrancar | `proporciones/` |
| ML Kit en la compilación | Árbol de Gradle | `expo-camera` se compila desde el código | Árbol de Gradle y APK en CI |
| Permisos sin uso | APK v0.1.11 | Bloqueados | `comprobar-apk.sh` en el E2E |
| Comprobador de licencias casero | Analizaba SPDX a mano | Parser mantenido, política aparte y excepciones por paquete exacto | 16 tests: válidas, inválidas, ambiguas y maliciosas |
| Bibliotecas nativas sin inventario | — | Lista versionada que saca Gradle | Workflow «Licencias» |
| Avisos que no viajaban con la app | APK v0.1.11 | Pantalla «Avisos de terceros» | `avisosTerceros.test.tsx` |

Los avisos de dolor y las reglas que mandan parar **no se han tocado**.

## Qué no se ha podido comprobar
- **Azure:** no he entrado. Todo sale de los scripts y de la documentación de Microsoft.
- **El portátil del modelo:** ni su cifrado ni lo que guarda Ollama en ese equipo.
- **Un móvil real:** las pruebas son automáticas, en Node y en el emulador.
- **El tráfico de red del APK:** no lo he medido.
- **Restaurar una copia de seguridad:** no se ha ensayado.
- **Huecos antiguos** en la base de datos de quien actualice desde una versión anterior, y restos en la memoria flash.
- **Licencias del C y C++ compilado,** una a una sobre el binario.

## Riesgos residuales
| Riesgo | Tipo |
|---|---|
| La v0.1.11 ya trata limitaciones y dolor sin una EIPD aprobada | Confirmado |
| La lista antidopaje de 2026 deja de valer el 1-1-2027 | Confirmado; se arregla en el PR 6 |
| Los avisos de dolor podrían hacer de Forja un producto sanitario | Interpretación; decide una asesoría |
| Una copia restaurada devuelve cuentas y datos borrados | Confirmado; propuesta en la [matriz](matriz-tratamientos.md#copias-de-seguridad-del-servidor) |
| Dieta sin consentimiento para altura y peso | Interpretación; no publicarla así |
| Borrar sin bloquear antes (LOPDGDD, art. 32) | Asesoría |

El resto, con su ID, en la [auditoría](auditoria-legal.md).

## Tareas de Gabriel
**1. Decisiones personales**
- [x] El código va aparte de la política: PR 9 (2026-12-22).
- [ ] Decidir si este PR pasa a revisión.
- [x] Lo no enviado al cerrar sesión: avisar y dejar elegir entre conservar o borrar (2026-12-22). En el PR 9.
- [ ] Experiencia y objetivo: recomiendo dejar de pedirlos hasta que se usen.
- [ ] Plazos de borrado de cuentas sin verificar, inactivas y dispositivos.
- [ ] Correo del proyecto, y si el NIF sigue publicado.
- [ ] Pedir consentimiento en Dieta. Recomiendo que sí.
- [ ] Repetir los borrados al restaurar una copia; cifrar la base local.

**2. Acciones en Google, Azure y GitHub**
- [ ] Mirar en Azure la región, las copias, las redes y los registros.
- [ ] Encontrar el contrato de la suscripción.
- [ ] Verificación de desarrollador de Android.
- [ ] Doble factor en las tres cuentas; cifrado y bloqueo del portátil.

**3. Consulta jurídica**
- [ ] Protección de datos: las preguntas de la [auditoría](auditoria-legal.md#preguntas-para-la-asesoría), empezando por la EIPD y la consulta previa.
- [ ] Producto sanitario: las de [su documento](producto-sanitario.md#preguntas).

**4. Revisión sanitaria**
- [ ] Un médico o fisioterapeuta lee los avisos y contesta a las cinco preguntas.

**5. Prueba en un móvil real**
- [ ] Salir con entrenos sin enviar, retirar el permiso y borrar la cuenta desde otro dispositivo, cerrar la app a mitad de una foto, descargar los datos y mirar los permisos.

## Fuentes oficiales
Consultadas el 2026-12-22.

| Fuente | Publicación | Vigor o aplicación |
|---|---|---|
| [RGPD](https://publications.europa.eu/resource/celex/32016R0679) | 4-5-2016 | Aplicable desde el 25-5-2018 |
| [LOPDGDD](https://www.boe.es/buscar/act.php?id=BOE-A-2018-16673) | 6-12-2018 | En vigor desde el 7-12-2018; consolidado a 27-12-2025 |
| [LSSI](https://www.boe.es/buscar/act.php?id=BOE-A-2002-13758) | 12-7-2002 | Art. 10 en su redacción de 11-5-2014 |
| [RDL 1/2007](https://www.boe.es/buscar/act.php?id=BOE-A-2007-20555) | 30-11-2007 | Consolidado a 25-11-2026 |
| [Directiva 2019/770](https://publications.europa.eu/resource/celex/32019L0770) | 22-5-2019 | Desde el 1-1-2022 |
| [Sentencia C-21/23](https://publications.europa.eu/resource/celex/62023CJ0021) | 4-10-2024 | — |
| [Reglamento (UE) 2017/745](https://publications.europa.eu/resource/celex/02017R0745-20260719) | 5-5-2017 | Aplicable desde el 26-5-2021; consolidado a 19-7-2026 |
| [MDCG 2019-11 rev. 1](https://health.ec.europa.eu/document/download/b45335c5-1679-4c71-a91c-fc7a4d37f12b_en) | Junio de 2025 | Orientación, no obliga |
| [Reglamento (UE) 2024/1689](https://publications.europa.eu/resource/celex/02024R1689-20260727) | 2024 | Art. 50 desde el 2-8-2026; consolidado a 27-7-2026 |
| [Reglamento (UE) 2026/1744](https://publications.europa.eu/resource/celex/32026R1744) | 24-7-2026 | En vigor desde el 27-7-2026 |
| [Guía de ciberresiliencia C/2026/6013](https://eur-lex.europa.eu/eli/C/2026/6013) | 2026 | Orientación |
| [Lista de sustancias de 2027](https://www.boe.es/diario_boe/txt.php?id=BOE-A-2026-26479) | 18-12-2026 | Desde el 1-1-2027 |
| [Guía de riesgo y EIPD de la AEPD](https://www.aepd.es/guias/gestion-riesgo-y-evaluacion-impacto-en-tratamientos-datos-personales.pdf) y [lista del art. 35.4](https://www.aepd.es/documento/listas-dpia-es-35-4.pdf) | Junio de 2021; la lista no lleva fecha | Orientación |
| [Lista de licencias SPDX](https://github.com/spdx/license-list-data) | — | La que trae `spdx-license-ids` en el lock del comprobador |

**Leídas en una copia que puede ir por detrás:** Directrices [2/2019](https://www.edpb.europa.eu/sites/default/files/files/file1/edpb_guidelines-art_6-1-b-adopted_after_public_consultation_en.pdf) y [05/2020](https://www.edpb.europa.eu/system/files/documents/files/file1/edpb_guidelines_202005_consent_en.pdf) del CEPD, páginas de Microsoft y de la AEMPS, y [preguntas de la LSSI](https://lssi.digital.gob.es/lssi/la-ley/preguntas-frecuentes).

**No disponibles:** la web de la AMA (`wada-ama.org`) y el repositorio Maven de Google desde este entorno; los POM de Google los leyó la ejecución de GitHub. No he podido ver el estado del recurso C-703/25 P en la web del Tribunal.
