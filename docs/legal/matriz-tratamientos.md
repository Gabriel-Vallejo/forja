# Matriz de tratamientos

> **Borrador interno**, pendiente de asesoría. Sale de leer el código el 2026-12-22 (rama del [PR 9](https://github.com/Gabriel-Vallejo/forja/pull/9)). Los plazos de copias y registros se comprobaron en la cuenta de Azure; el resto de lo que se dice de Azure sale de los scripts.

**Certeza:** *alta* si lo he comprobado en el código o en la norma; *media* si es una interpretación razonable; *baja* si depende de una asesoría o de algo que no he podido ver.

**Criterio con los datos de salud.** Ni todo dato de fitness es de salud, ni se descarta por ser de fitness. El Tribunal de Justicia dice que «basta con que puedan revelar, mediante un ejercicio intelectual de relación o deducción, información sobre el estado de salud» ([C-21/23](https://publications.europa.eu/resource/celex/62023CJ0021), apartado 83). Cada fila lo mira con ese criterio.

## Qué se trata y dónde queda

| # | Dato | Para qué se usa de verdad | Dónde queda y cuánto | Evidencia |
|---|---|---|---|---|
| T1 | Correo, hash Argon2id de la contraseña, año de nacimiento | Entrar, verificar, recuperar la cuenta, comprobar los 18 años. La fecha completa solo se usa al registrarse | Servidor, en claro salvo el hash. Mientras haya cuenta. **Sin purga de cuentas sin verificar ni inactivas** | `V2__cuenta.sql`, `ReglasCuenta`, `ServicioRegistro` |
| T2 | Dispositivos (nombre, plataforma, última actividad) y tokens (solo su hash) | Ver y cerrar sesiones | Servidor, con la cuenta. **Los revocados no se purgan.** Token en el móvil, en SecureStore | `V2__cuenta.sql`, `ServicioDispositivos` |
| T3 | Sexo (`hombre`, `mujer`, `no_indica`) | Comparar tu fuerza y fórmula de grasa. **No entra en el plan** | Servidor, en claro. Con la cuenta | `DatosPerfil`, `EstandaresControlador`, `GrasaNavy` |
| T3b | Experiencia y objetivo | **Nada.** El código nuevo ya no los pide ni los enseña (PR 20); la app publicada, la v0.1.11, sí | Servidor, en claro, lo que se guardó antes. Con la cuenta; salen en la exportación | `PerfilDatosRepositorio` |
| T4 | Días, minutos, material, preferencias de músculos y ejercicios | Armar el plan | Servidor, en claro. Con la cuenta | `AjustesEntreno`, `V6`, `V9` |
| T5 | Planes, y sesiones con peso, repeticiones y esfuerzo | Seguir el plan, progresión, racha, rango y días hechos frente a previstos, que se calculan en el móvil y solo ve la persona | Servidor, en claro, con la cuenta. Móvil: copia SQLite; lo confirmado se purga a los 7 días al abrir la app con la sesión iniciada | `V4__plan_y_sesiones.sql`, `registro/almacenSqlite.ts` |
| T6 | Limitación funcional y zona | Retirar o limitar ejercicios | Servidor, cifrada. Hasta retirar el consentimiento. En el móvil, solo en memoria | `V3`, tabla `restriccion` |
| T7 | Dolor de cada serie (0-10) | Avisar y proponer bajar carga | Servidor, cifrado y solo con consentimiento. Móvil: en la copia de la sesión, sin cifrar por Forja | `registro/almacenSqlite.ts`, `Cifrador` |
| T8 | Nivel de aviso por señales de alarma y su fecha | Bloquear el plan | Servidor, cifrado. **Las respuestas no se guardan** | `ServicioBloqueo`, `V5` |
| T9 | Texto de «Cuéntame» (oculta y desactivada, PR 6) | Con las preguntas de alarma contestadas antes con botones, un modelo local propone limitaciones y la persona las confirma | Cola cifrada: caduca a las 24 h y se purga en las 24 siguientes. Pasa por el portátil del responsable | `ProgramadorTrabajos`, `V15`, ADR 0010 |
| T10 | Razones de «Explícamelo» (pueden nombrar limitaciones, movilidad o proporciones) | Redactarlas en lenguaje corriente | Igual que T9 | `Cargas`, `ResultadoExplicacion` |
| T11 | Foto de cuerpo | Sacar tramos de proporciones | En memoria, no se guarda. En el móvil, la caché se borra al acabar y, si la app se cerró a medias, al volver a abrirla | `proporciones/foto.ts`, `vision-service/` |
| T12 | Tramos de proporciones | Desempatar entre ejercicios. En el código nuevo, el de fémur y torso ya no se usa ni se guarda (PR 19); los antiguos se conservan | Servidor, cifrados. Hasta retirar | `ServicioProporciones`, `V15` |
| T13 | Altura, peso, cuello, cintura, cadera | Estimar el % de grasa y situar la fuerza | Servidor, cifrados. Hasta retirar | `ServicioMedidas`, `GrasaNavy` |
| T14 | Tramos de los tests de movilidad | Elegir variantes | Servidor, cifrados desde la migración V16. Hasta retirar | `V16__cifrar_tramos_movilidad` |
| T15 | Foto y texto de la etiqueta de un suplemento | Buscar ingredientes en listas de riesgo | En memoria; no se guardan ni la foto ni el resultado | `ServicioEscaneo` |
| T16 | Productos y precios de la cesta | Calcular la cesta | Servidor, en claro, con la cuenta | `V17__dieta_productos.sql` |
| T17 | Sexo, edad, altura, peso y actividad en «Dieta» | Estimar energía y proteína | No se guardan | `CalculoObjetivos`, ADR 0011 |
| T18 | Dirección IP | Limitar intentos de entrar | Memoria del servidor, 1 h como mucho. Los registros de Azure duran 30 días; una búsqueda por patrones no encontró IP públicas de usuarios, y eso no descarta otros datos | `LimitadorIntentos`, `FallosLogin` |
| T19 | Consentimientos: tipo, versión, fecha en que se da y se retira | Demostrar el permiso | Servidor, en claro. Se borra con la cuenta | `V3`, tabla `consentimiento` |
| T20 | «Descargar mis datos» (JSON con todo lo anterior) | Acceso y portabilidad | Caché del móvil hasta exportar otra vez, salir o borrar la cuenta. Donde lo guarde la persona, ya no lo controla Forja | `privacidad/archivo.native.ts`, `ServicioExportacion` |

Fotos, «Cuéntame», «Explícamelo», dieta y escáner están en el código, pero no en la app publicada (v0.1.11).

## Con qué base

| # | ¿Personal? ¿De salud? | Base del art. 6 | Excepción del art. 9 | Cómo se da y se retira | ¿Obligatorio? | Certeza | Pregunta para la asesoría |
|---|---|---|---|---|---|---|---|
| T1 | Personal | 6.1.b: sin cuenta no hay servicio | No | Al registrarse; se retira borrando la cuenta | Sí | Alta | ¿Qué plazo para cuentas sin verificar e inactivas? |
| T2 | Personal | 6.1.b; la seguridad también podría ir por 6.1.f | No | «Cerrar sesión» en cada dispositivo | Sí | Alta | — |
| T3 | Personal; no es salud por sí solo | 6.1.b, para quien use la comparación de fuerza | No | Se cambia en el perfil | No: vale «no indica» | Media | ¿Contrato o consentimiento, siendo opcional? |
| T3b | Personal | 6.1.b **no se sostiene bien**: un dato que no se usa no es necesario (art. 5.1.c; Directrices 2/2019 del CEPD, §30-33) | No | En el código nuevo ya no se cambian en la app: por correo | No | Alta en el uso, media en la base | Lo guardado no tiene finalidad: conservarlo o borrarlo es decisión pendiente de Gabriel y de la asesoría (L-27) |
| T4 | Personal | 6.1.b | No, salvo que alguien use «evitar» para contar una lesión | Se cambian en ajustes | Días, minutos y material sí; preferencias no | Media | ¿Excluir un músculo puede revelar salud? |
| T5 | Personal. Peso y repeticiones no son salud por sí solos. **Un plan hecho con limitaciones puede dejar deducirlas** | 6.1.b | Dudosa: el plan que deriva de T6 | Con la cuenta. **Al retirar T6, el plan viejo sigue en el servidor** hasta generar otro | Sí para seguir el plan | Media | ¿Hay que borrar o regenerar el plan al retirar limitaciones? |
| T6 | Salud | 6.1.a | 9.2.a | Pantalla aparte y «Acepto». Se retira en la misma pantalla y borra | No | Alta | ¿Vale el texto v3 y el v4 propuesto? |
| T7 | Salud | 6.1.a | 9.2.a, el mismo de T6 | El mismo | No | Alta | — |
| T8 | Salud | 6.1.a | 9.2.a, el mismo de T6 | El mismo. Sin consentimiento el aviso sale igual y no se guarda | No | Alta | Ver [producto sanitario](producto-sanitario.md) |
| T9 | Salud | 6.1.a | 9.2.a, el mismo de T6 | El mismo | No | Media | ¿Hace falta un consentimiento propio por ser otra finalidad? |
| T10 | Puede ser salud | 6.1.a | 9.2.a, el de cada dato que mencione | Cada uno | No | Media | La misma |
| T11 | Personal; puede revelar salud. No es biometría: no identifica a nadie (art. 4.14) | 6.1.a | 9.2.a, por prudencia | Pantalla aparte. Hay vía manual | No | Alta | ¿Se comparte el criterio sobre la biometría? |
| T12 | Dudoso; se trata como salud | 6.1.a | 9.2.a, por prudencia | El de T11 | No | Media | — |
| T13 | Peso, altura y % de grasa pueden revelar salud | 6.1.a | 9.2.a | Pantalla aparte; retirarlo borra | No | Media | — |
| T14 | Puede revelar salud | 6.1.a | 9.2.a, el de T13 | El de T13 | No | Media | — |
| T15 | Lo que toma alguien puede revelar salud; es el caso más cercano a C-21/23 | 6.1.a | 9.2.a | Pantalla aparte | No | Media | — |
| T16 | Personal; la dieta rara vez revela salud | 6.1.b | No | Se borra cada producto | No | Media | ¿Y una cesta que evita un alérgeno? |
| T17 | **Los mismos datos que T13, sin consentimiento** | 6.1.b hoy | **Ninguna.** El art. 9 no admite el contrato como excepción (Directrices 2/2019, §21) | No se pide | Sí para calcular | Baja | **¿Hace falta 9.2.a aunque no se guarden?** Lo prudente es que sí (L-05) |
| T18 | Personal | 6.1.f: frenar ataques. Memoria y 1 h lo hacen proporcionado | No | Oposición por correo | Sí | Media | ¿Hay que escribir la ponderación? |
| T19 | Personal; dice que hubo datos de salud, no cuáles | 6.1.c con 7.1 mientras dura el tratamiento | No | Se borra con la cuenta | Sí | Media | Ver abajo |
| T20 | Todo lo anterior | 6.1.c con 15 y 20 | La de cada dato | La pide la persona | No | Alta | — |

**Qué va en cada sitio.** La [política v3, en borrador](privacidad-v3-borrador.md), cuenta todas las filas. La pantalla de consentimiento cuenta solo las suyas: qué, para qué, cuánto, quién y cómo retirarlo. Los cambios que faltan en las pantallas están en la [revisión de los consentimientos](revision-consentimiento.md).

## La prueba del consentimiento
Se guardan cuatro cosas: tipo, versión del texto, cuándo se dio y cuándo se retiró. Nunca el contenido.

| Momento | Prueba | Contenido de salud |
|---|---|---|
| Se da | Fila nueva | Se empieza a guardar |
| Se retira | La fila queda, con la fecha | Se borra en la misma transacción |
| Se borra la cuenta | **Se borra también** | Se borra |

- **Lo que falta para que la prueba valga:** el texto exacto de cada versión solo está en el historial de git. Conviene archivar cada versión en un documento con su fecha.
- **Después de borrar la cuenta.** El CEPD dice que la prueba se guarda solo lo estrictamente necesario para una obligación legal o para reclamaciones ([Directrices 05/2020](https://www.edpb.europa.eu/system/files/documents/files/file1/edpb_guidelines_202005_consent_en.pdf), §107; arts. 17.3.b y e).
- **Propuesta, sin implementar:** conservar un seudónimo, el tipo, la versión y las dos fechas, separado de la base de datos principal, sin correo ni contenido, y borrarlo al prescribir las posibles reclamaciones. El plazo lo fija la asesoría. Un seudónimo que nadie pueda ligar a la persona no prueba nada, así que hay que decidir cómo se liga: por ejemplo, un HMAC del correo con una clave aparte.

## Copias en los dispositivos
| Situación | Qué pasa | Estado |
|---|---|---|
| Cerrar sesión | Se borran el plan, lo ya enviado y la exportación. Si hay entrenos sin enviar, la app avisa y la persona elige: **conservarlos**, con su dolor, hasta que esa cuenta vuelva a entrar, o **borrarlos** | Corregido en el PR 9. Decidido por Gabriel el 2026-12-22 |
| Cambiar de cuenta | Cada fila lleva su usuario; una cuenta no ve lo de otra | Comprobado con tests |
| Retirar limitaciones en este móvil | Se borran el dolor y el plan guardado | Corregido en el PR 9: el plan seguía |
| Retirarlo en otro dispositivo | Al volver a tener conexión se borra el dolor antes de enviar nada | Corregido en el PR 9 |
| Borrar la cuenta aquí | Se borra todo lo local | Comprobado |
| Borrarla en otro dispositivo | Al renovar la sesión, el servidor contesta 410 y se borra todo. Si la sesión ya había caducado, no llega ese aviso y lo pendiente queda hasta desinstalar | Límite conocido |
| Sin conexión | No se entera de nada hasta reconectar | Límite inevitable |
| Restos en el archivo | SQLite pone a cero lo borrado y vacía su diario | Corregido en el PR 9. No limpia huecos de versiones anteriores ni la memoria flash |
| Fotos en caché | Se borran al terminar; las que deje un cierre a medias, al abrir la app | Corregido en el PR 9 |
| Copia de Android | Las reglas del APK solo copian preferencias y excluyen las claves. La base local no entra | Comprobado en el APK v0.1.11 |
| Cifrado | Depende del móvil. Forja no cifra la base local | Propuesta: SQLCipher. Añade una clave que, si se pierde, deja sin leer lo pendiente |
| PC y web | No hay almacén local | Comprobado |
| Capturas y exportaciones | Fuera del control de Forja | — |

## Copias de seguridad del servidor
- **Comprobado en la cuenta el 2026-12-22:** copias automáticas de Azure Database for MySQL, 7 días, sin copia en otra región.
- **Qué contienen:** la base de datos entera. Lo cifrado por columna sigue cifrado; correo, sexo, planes y sesiones van en claro para Forja.
- **Si se restaura una copia, vuelven** las cuentas borradas y los datos de salud retirados en ese tiempo. Nada lo evita hoy.
- **Propuesta, sin implementar:** una lista fuera de la base de datos con el identificador interno de cada cuenta borrada, y de cada consentimiento retirado, durante 8 días. Al restaurar, se repiten esos borrados antes de abrir el servicio. Hay que elegir dónde se guarda, porque puede tener coste.
- **Mientras tanto, a mano:** no restaurar nunca directamente a producción sin cruzar antes los borrados de los últimos 7 días.
