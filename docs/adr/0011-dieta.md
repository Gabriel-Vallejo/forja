# 0011. Dieta: objetivos sin guardar datos y cesta con envases enteros

- **Estado:** propuesta (la redactó Claude el 2026-12-22; falta que Gabriel la revise)
- **Fecha:** 2026-12-22

## Contexto
El PRD pide para la v0.3 objetivos de energía y macros (Mifflin-St Jeor) y la cesta semanal más barata que cumpla proteína, tope de carbohidratos, kilocalorías en rango y máximo de raciones por producto (RF-33 a RF-36). Dos cosas no estaban decididas:

- El consentimiento de medidas de salud (v3) dice que altura y peso sirven para elegir ejercicios y estimar el % de grasa. No dice nada de la dieta, y usarlos para otra finalidad pide un texto nuevo revisado por la asesoría (art. 9 del RGPD).
- Qué significa «ración» en la cesta y qué pasa cuando no se puede cumplir todo.

## Decisión
1. **Objetivos sin estado.** `POST /api/v1/dieta/objetivos` recibe sexo, edad (18 o más), altura, peso y actividad, responde y no guarda ni registra nada. Sin consentimiento nuevo y sin migración.
2. **Fórmulas.** Gasto diario por las ecuaciones de NASEM 2023 (ver la enmienda; el reposo sigue siendo Mifflin-St Jeor). Proteína de 1,6 g/kg, ajustable hasta 2,2 (Morton 2018). Con sexo `no_indica`, la media de las dos constantes de Mifflin (propuesta propia).
3. **Cesta en CP-SAT con envases enteros** (`POST /api/v1/dieta/cesta/optimizar`): minimiza el coste y, a igual coste, el número de envases. El máximo es de envases por producto y semana. Los límites son por día y se cumplen sumados en la semana.
4. **Las kilocalorías mínimas son opcionales.** Una cesta de proteína no es toda la dieta: obligar a un mínimo por defecto haría comprar comida que no hace falta.
5. **Si no se puede,** no se relaja nada: se dice hasta cuánta proteína se llega con esos productos y topes.

El cálculo de RF-33 «recalculado cuando la tendencia del peso semanal no cuadra» necesita guardar el peso y queda fuera hasta que haya consentimiento.

## Alternativas
| Opción | A favor | En contra |
|---|---|---|
| Leer las medidas ya guardadas | No pedir el dato dos veces | Cambia la finalidad del consentimiento de salud |
| GLOP con fracciones de envase | Más rápido | «Compra 2,37 bandejas» no se puede comprar |
| Relajar el tope de carbohidratos si no cabe | Siempre sale una cesta | Se salta un límite que puso la persona |

## Consecuencias
- **Gana:** la dieta funciona sin tocar consentimientos ni esquema, y el cálculo se puede probar solo.
- **Cuesta:** la app tiene que pedir o recordar en el móvil altura y peso, y los productos viajan en cada petición hasta que exista el catálogo guardado.

## Enmienda (2026-12-22): gasto diario por NASEM 2023
Gabriel aprobó corregir el cálculo (INV-10); el resto de este ADR sigue en propuesta. Mifflin-St Jeor por 1,2 quedaba de media entre 430 y 550 kcal por debajo de NASEM 2023 en una rejilla de perfiles sintéticos. Ahora `kcalDiarias` sale de las ecuaciones de gasto total de NASEM 2023 (tabla 5-5, transcritas en `docs/investigacion/experimentos/energia.py`) y la respuesta añade `kcalMinimas` y `kcalMaximas` (±1 error típico: 339 kcal en hombres, 246 en mujeres, su media sin ese dato). Se siguen aceptando cinco niveles de actividad; «sedentaria» y «ligera» caen en «inactivo» y la app solo ofrece el primero. Las ecuaciones son para 19 años o más y la API admite 18.
- En tallas muy bajas una categoría de actividad puede dar menos que la anterior (hombre de 18 años, 120 cm y 36 kg): cada una da como mínimo lo de las de abajo.
