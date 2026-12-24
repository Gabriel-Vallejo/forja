# Recursos aportados

**Licencia: sin acreditar.** Ninguna imagen de esta carpeta está cubierta por la licencia MIT del repositorio, y de ninguna consta por escrito un permiso de redistribución. No se consideran aptas para la distribución pública definitiva hasta que se verifiquen sus derechos.

| Carpeta | Qué es | Procedencia declarada | Lo que falta acreditar |
|---|---|---|---|
| `emblemas/` (33) | Los 25 emblemas de rango, más 8 versiones grandes, recortados del catálogo y sin fondo | Aportado por Gabriel, generado con ChatGPT | Licencia |
| `ejercicios/` (5) | Fotos de ejercicio recortadas de la referencia «Hoy y Mi plan» | Aportado por Gabriel, generado con ChatGPT | Licencia |
| `musculos/` (19) | Figuras en gris por vista y una capa por músculo, recortadas de la lámina «Guía de entrenamiento» (solo las figuras). Retocado el hueco junto al brazo en la vista de espalda | Aportado por Gabriel, generado con IA; según su mensaje, sin licencia de terceros | Herramienta, fecha y licencia |

Se usan desde `src/recursos.ts`.

## Qué hay que sustituir

Las 57 son recortes provisionales, no originales. No se amplían ni se retocan para hacerlos pasar por originales.

| Recurso | Dónde se usa | Qué necesita el original |
|---|---|---|
| 33 emblemas (`emblemas/`) | Perfil, Progreso, Rangos, detalle de rango, ficha de ejercicio | 25 PNG con transparencia, 512×512 (con ese tamaño sobran las 8 versiones grandes) |
| 5 fotos (`ejercicios/`) | Biblioteca, listas de ejercicios, Crear rutina, Plantillas | 1080×1080 (para listas bastan 240×240), nombradas con el identificador del catálogo |
| 19 figuras y capas (`musculos/`) | Hoy, ficha, Crear rutina, Plantillas, Biblioteca, Volumen | 1056 px de ancho, transparentes; base y capas del mismo archivo y lienzo |
| Icono de Forja (hoy, el de la plantilla de Expo, en `assets/`) | App, web y PC | 1024×1024, con primer plano, fondo y monocromo para Android |
| Ilustración de la técnica (hoy, un dibujo de palo en `src/componentes/DibujoPatron.tsx`) | Ficha de ejercicio | Una por patrón de movimiento, en dos posiciones, 1056 px de ancho |

Dos defectos vienen de los recortes y solo se arreglan con los originales de las figuras: en `torso-frente.png` el pelo acaba en una línea recta por arriba (el recorte lo cortó, no hay píxeles que recuperar) y en `torso-espalda.png` queda un borde irregular mínimo junto al brazo izquierdo.
