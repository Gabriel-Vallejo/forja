# Imágenes originales de Forja

Aportadas por Gabriel el 2026-12-24 en `Forja_Recursos_Graficos_v1.zip`, creadas por ChatGPT a petición suya
(generación de imágenes y dibujo vectorial).

**Licencia: CC BY 4.0**, atribución «Gabriel Vallejo / Forja» (ver [`ASSETS_LICENSE.md`](../../../ASSETS_LICENSE.md) y
[`MANIFIESTO.csv`](../MANIFIESTO.csv)). La licencia MIT del repositorio no cubre estas imágenes.

La ilustración de remo con barra es posterior al paquete: la aportó Gabriel el 2026-12-24, generada para Forja.

| Carpeta o archivo | Qué es | Cambios respecto a lo entregado |
|---|---|---|
| `emblemas/` | 25 emblemas de rango, 512 × 512 | Alfa limpiada (bordes, huecos y muescas de plata I, acero I, titanio II y diamante I) y WebP. Los 8 «grandes» no se copian: repetían el grado III |
| `anatomia/frente.webp`, `espalda.webp` | La figura anatómica en gris, render 3D, 1056 × 2112. Sale de `02_Anatomia_y_Mapa` del paquete `Forja_Referencias_Generadas_por_ChatGPT` | Fondo quitado, desaturada, torso y piernas unidos y entrepierna y bajo glúteo retocados. Las zonas musculares son trazados de Forja (`src/componentes/cuerpoTrazados.ts`) |
| `anatomia/*-relieve.webp` | Sombras y brillos que se pintan sobre el músculo coloreado | Derivadas de la figura |
| `ejercicios/` | 5 ilustraciones (no son fotos), con el identificador del catálogo | Sin el marco dibujado, 720 × 720; el remo, recortado en cuadrado |
| `marca/yunque.webp` | Ilustración de la portada | Sin el filete del borde |
| `marca/retrato.webp` | Retrato ilustrado de fantasía | Recortado a la cara, 512 × 512 |
| `comidas/`, `suplementos/` | Platos y envases genéricos, solo en la vista de pruebas | 384 × 384 |

Los iconos de la app (`assets/*.png`, `src-tauri/icons/`) salen del emblema Forjado sobre fondo oscuro; el
monocromo y los tamaños diminutos, de un yunque plano dibujado para Forja. El icono entregado (llama sobre brasero)
no se usa: el yunque no se reconocía.
