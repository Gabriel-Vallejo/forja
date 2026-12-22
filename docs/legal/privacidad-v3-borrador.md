# Política de privacidad de Forja

Última actualización: 2026-12-22 · versión 3 (borrador sin aprobar: la asesoría aún no ha revisado los cambios posteriores al 2026-11-21)

Forja es una app de entrenamiento: elige ejercicios compatibles con las limitaciones que tú indicas. No es una herramienta sanitaria. Aquí tienes quién trata tus datos, cuáles, para qué y cómo borrarlos.

## Quién es el responsable
Gabriel Vallejo García (NIF 70921460V). Contacto: gabrivallejo@hotmail.com.

## Qué datos y para qué
| Datos | Para qué | Base jurídica |
|---|---|---|
| Correo y contraseña (guardada como hash Argon2id) | Tu cuenta: entrar, verificar el correo y recuperar la contraseña | Contrato (art. 6.1.b RGPD) |
| Año de nacimiento (la fecha completa solo se usa al registrarte) | Comprobar que tienes 18 años o más | Contrato (art. 6.1.b) |
| Dispositivos con sesión: nombre, plataforma y última actividad | Ver y cerrar tus sesiones abiertas | Contrato (art. 6.1.b) |
| Días, minutos por sesión y material | Armar tu plan | Contrato (art. 6.1.b) |
| Sexo (puedes poner que no lo indicas) | Comparar tu fuerza con la de gente de tu sexo y estimar tu % de grasa | Contrato (art. 6.1.b) |
| Experiencia y objetivo, solo si los pusiste antes de que la app dejara de pedirlos | Para nada: siguen guardados con tu cuenta y salen en «Descargar mis datos». Escribe al responsable si quieres cambiarlos o borrarlos | Contrato (art. 6.1.b), pendiente de que lo confirme la asesoría |
| Preferencias de músculos y ejercicios, y los planes que te genera Forja | Armar y enseñarte tu plan | Contrato (art. 6.1.b) |
| Qué consentimientos diste o retiraste, con su versión y su fecha | Demostrar que nos diste permiso | Obligación legal (arts. 6.1.c y 7.1) |
| Sesiones registradas: series, peso, repeticiones y esfuerzo | La progresión de tu plan, tu racha, tu rango y tus días hechos frente a los previstos. Esto último solo lo ves tú | Contrato (art. 6.1.b) |
| Limitaciones, dolor de las series y nivel de aviso (cifrados) | Elegir ejercicios compatibles y avisarte si algo duele | Consentimiento explícito (art. 9.2.a), aparte y retirable |
| Texto libre de «Cuéntame», **todavía no disponible**: lo que escribes sobre tus limitaciones (cifrado en una cola) | Proponerte limitaciones que tú confirmas. Lo lee un modelo que corre en un equipo del responsable | Consentimiento explícito de limitaciones (art. 9.2.a) |
| «Explícamelo»: las razones de un ejercicio de tu plan, que pueden mencionar limitaciones, movilidad o tramos de proporciones (cifradas en la cola) | Redactarlas en lenguaje corriente. Lo hace un modelo en un equipo del responsable | Los consentimientos de los datos que mencionen (art. 9.2.a) |
| Foto de cuerpo: se procesa en memoria en Azure y no se guarda | Sacar tus tramos de proporciones | Consentimiento explícito de fotos del cuerpo (art. 9.2.a), aparte y retirable |
| Proporciones en tramos, de la foto o a mano (cifradas) | Desempatar entre ejercicios | El mismo consentimiento de fotos del cuerpo |
| Foto de la etiqueta de un suplemento: se procesa en memoria en Azure y no se guarda | Buscar ingredientes en listas de riesgo | Consentimiento explícito de suplementos (art. 9.2.a) |
| Movilidad y medidas del cuerpo (cifradas) | Elegir variantes de ejercicios y estimar tu % de grasa | Consentimiento explícito (art. 9.2.a), aparte y retirable |
| Productos de tu cesta y sus precios | Calcular la cesta de proteína más barata | Contrato (art. 6.1.b) |
| Sexo, edad, altura, peso y actividad que escribes en «Dieta»: se usan para calcular y no se guardan | Estimar tu energía y tu proteína diarias | Contrato (art. 6.1.b), pendiente de que lo confirme la asesoría |
| Dirección IP, solo en la memoria del servidor y como mucho 1 hora; no se guarda en la base de datos | Limitar los intentos de entrar y frenar ataques a tu cuenta | Interés legítimo en la seguridad (art. 6.1.f) |

**En tu móvil.** La app guarda una copia de tus sesiones, de tu plan y del dolor de tus series para que puedas entrenar sin conexión. Esa copia no va cifrada por Forja: la protegen el bloqueo y el cifrado de tu móvil.
- Lo que ya se ha enviado se borra a los 7 días, la próxima vez que abras la app.
- Al cerrar sesión se borra lo que ya está enviado. Si te quedan entrenos sin enviar, la app te avisa y eliges: conservarlos en el móvil hasta que vuelvas a entrar con esa cuenta o desinstales la app, o borrarlos. En la v0.1.11 y anteriores se queda la copia entera.
- Si anotas dolor sin haber dado el consentimiento de limitaciones, no se guarda en el servidor y se borra del móvil en cuanto la app lo comprueba.
- Si retiras ese consentimiento, se borran el dolor y el plan guardados. En tus otros móviles, cuando vuelvan a tener conexión.
- Al borrar la cuenta se borra todo. En tus otros móviles, cuando tengan conexión y la sesión siga abierta; si no, desinstala la app.
- «Descargar mis datos» crea un archivo con todo, también lo de salud. La app borra su copia al salir o al exportar otra vez; donde lo guardes tú, cuídalo tú.

Forja no guarda fotos, no vende datos y no tiene publicidad ni analítica de terceros.

## Qué es obligatorio
Correo, contraseña y fecha de nacimiento, para tener cuenta. Días, minutos y material, para armar el plan. Sin ellos no hay cuenta o no hay plan. Todo lo demás es opcional: si no lo das, la app funciona sin esa parte.

El plan lo calculan unas reglas y un programa, sin que lo revise una persona. Puedes ver por qué sale cada ejercicio y ajustar el plan.

## Cuánto tiempo
Mientras tengas cuenta. Los datos de salud, hasta que retires su consentimiento: al retirarlo se borran. El plan que ya tenías sigue en tu cuenta hasta que generes otro, aunque se hiciera con tus limitaciones. El texto de «Cuéntame», las razones enviadas a «Explícamelo» y lo que devuelve el modelo caducan a las 24 horas y se borran en las 24 siguientes. Al borrar la cuenta se borra todo de la base de datos en uso; solo quedan, hasta que caducan, los hashes de los tokens de sesión, sin nada que te identifique.

**Copias de seguridad.** La base de datos tiene copias automáticas que se conservan 7 días. Lo que borres puede seguir en ellas hasta entonces; solo se usan para recuperar el servicio.

**Cuentas sin usar.** Hoy no se borran solas: si no quieres la tuya, bórrala desde tu perfil.

## Quién más los trata
Microsoft Ireland Operations Ltd. (Azure), como encargado, para el hosting, la base de datos y el correo de la app. La base de datos y los servidores están en la región España Central. El correo sale por Azure Communication Services con ubicación «Europe»: se guarda ahí, pero puede pasar por otros sitios al enviarse. Microsoft y sus subencargados pueden acceder desde fuera de la UE, por ejemplo para dar soporte. Esas transferencias se rigen por las cláusulas contractuales tipo de la Comisión Europea y, en EE. UU., también por el Marco de Privacidad de Datos. Puedes leerlas en el [anexo de protección de datos de Microsoft](https://www.microsoft.com/licensing/docs/view/Microsoft-Products-and-Services-Data-Protection-Addendum-DPA).

## Tus derechos
- **Acceso y portabilidad:** «Descargar mis datos», en tu perfil.
- **Rectificación:** cambia tus datos de entreno en la app; para el correo, escribe a gabrivallejo@hotmail.com.
- **Supresión:** «Borrar cuenta», en tu perfil.
- **Retirar un consentimiento:** en la pantalla de cada uno, sin que afecte a lo hecho antes (art. 7.3).
- **Oposición y limitación:** escribe a gabrivallejo@hotmail.com.

Si crees que no se respetan tus derechos, puedes reclamar ante la Agencia Española de Protección de Datos ([aepd.es](https://www.aepd.es)).
