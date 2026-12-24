# 0012. Plan manual, plantillas y ajustes de la app en el servidor

- **Estado:** propuesta (la redactó Claude el 2026-12-24 durante la misión autónoma; falta que Gabriel la revise)
- **Fecha:** 2026-12-24

## Contexto
Las pantallas nuevas piden armar un plan a mano, partir de una plantilla y guardar ajustes (unidades, tema, descanso, avisos). El solver sigue siendo quien genera rutinas; esto no lo sustituye.

## Decisión
1. **El plan manual es una versión de plan más**, con estado `manual` (V19). Se valida en el servidor: solo ejercicios revisados y compatibles con las limitaciones declaradas (422 si no). Material, volumen y duración solo avisan.
2. **Los ajustes automáticos no tocan un plan manual** (409): lo que la persona armó no se reescribe solo.
3. **Las plantillas viven en código**, no en base de datos. Cada hueco lleva sus ejercicios por orden de preferencia y solo sale la plantilla que se puede llenar entera. Se guardan con `POST /planes/manual`. Reparto y series son heurísticas de entrenadores.
4. **Ajustes de la app en tablas propias** (V18), incluidos en la exportación y en el borrado de cuenta.

5. **Las notas de la generación se guardan cifradas** (V20, `plan_version.notas`): avisos, lo que no cabe y los cambios por limitaciones. No se recalculan porque la petición original no se guarda. Se borran al editar o borrar una limitación y al retirar el consentimiento, y salen en la exportación.

## Consecuencias
- Sin material solo de peso corporal no hay plantillas: no hay sentadilla ni zancada revisadas sin material.
- Cambiar una plantilla exige publicar el backend.

## Aplazado
El **historial de tests de movilidad** no se guarda: hoy solo está el último tramo de cada test. Guardar la serie amplía un dato tratado como de salud (ADR 0004) y pide revisar el texto del consentimiento antes.
