# La app: navegación, sistema visual, ajustes y uso sin conexión

Complementa a [`design-system.md`](design-system.md) (tokens y componentes) y a [`arquitectura.md`](arquitectura.md).

## Navegación

Pestañas: **Hoy**, **Entreno** (Mi plan), **Progreso** y **Perfil**. Forja IA sigue oculta.

| Desde | Se llega a |
|---|---|
| Hoy | Sesión del día, racha, plantillas, crear rutina, desde cero y entreno libre |
| Entreno | Crear rutina, biblioteca y ficha de cada ejercicio del plan |
| Crear rutina | Vista previa (no guarda hasta «Aplicar plan»), plantillas y desde cero |
| Progreso | Calculadora, marcas, historial, volumen, escala y racha |
| Perfil | Datos, ajustes del plan, limitaciones, movilidad, proporciones, escáner, ajustes de la app y privacidad |

Las rutas están en `frontend/app/` y solo eligen pantalla; las pantallas, en `frontend/src/pantallas/`.
Todo lo de `app/(dentro)` pide sesión.

## Sistema visual

- `frontend/src/theme.ts` es el único sitio con colores, tamaños y tipografías. Truchi lleva sus colores de marca (`MARCA_TRUCHI`).
- Tres temas: oscuro (por defecto), claro y «como el móvil». El contraste de los textos se comprueba en `theme.test.ts`.
- Kanji de acento: 鍛 en la marca y en «Mi plan», 炎 en la racha.
- Truchi (`componentes/EstadoVacio.tsx`) sale en los vacíos: sin plan, sin historial, sin marcas y búsqueda sin resultados. Nunca en errores.

## Ajustes

Perfil → Ajustes de la app: descanso entre series, tema y unidad de peso. Se guardan en el servidor (`/api/v1/perfil/ajustes-app`).
Los pesos se guardan y se envían siempre en kg; la libra solo cambia lo que se ve y lo que se teclea. La calculadora y los rangos siguen en kg.

Los recordatorios no están: la librería de avisos mete Firebase y servicios de Google, que la política de licencias no admite.

La ficha de cada ejercicio tiene «Por qué», «Cómo se hace» (pasos redactados por Forja, sin revisar por un entrenador, en los ejercicios que entran en planes) e «Historial» (tus últimas sesiones enviadas). En la sesión, «Guardar serie» va fijo abajo.

## Sin conexión

- Las series se guardan en el móvil al momento y se envían solas al volver la red (ADR 0008).
- Cada plan que carga se guarda; sin red se entrena con él y la pantalla lo dice. La sesión no se reinicia al cambiar la red.
- «Pausar y salir» deja la sesión abierta; «Continuar sesión» la recupera.
- Los ajustes no se guardan en el móvil: si se abre la app sin red, sale en oscuro y en kg hasta que se lean.
- Biblioteca, historial, progreso y crear rutina necesitan red.

## Comprobaciones

`npm test`, `npx tsc --noEmit` y `npx eslint .` en `frontend/`. Los recorridos de Maestro están en `frontend/.maestro/` y se lanzan con `scripts/verificar.sh --e2e`.
