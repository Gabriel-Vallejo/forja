# Imágenes originales de Forja

Aportadas por Gabriel el 2026-12-24 en `Forja_Recursos_Graficos_v1.zip`, creadas por ChatGPT a petición suya
(generación de imágenes y dibujo vectorial).

**Licencia: pendiente de decisión del titular.** La licencia MIT del repositorio no cubre estas imágenes.

| Carpeta o archivo | Qué es | Cambios respecto a lo entregado |
|---|---|---|
| `emblemas/` | 25 emblemas de rango, 512 × 512 | Alfa limpiada (bordes y huecos en diamante I, titanio II y III) y WebP. Los 8 «grandes» no se copian: repetían el grado III |
| `anatomia/frente.webp`, `espalda.webp` | La figura gris, 1056 × 2112 | Huecos de la entrepierna rellenos y borde limpiado. Las zonas musculares son trazados de Forja (`src/componentes/cuerpoTrazados.ts`), no las capas entregadas, que no seguían el dibujo |
| `ejercicios/` | 5 ilustraciones (no son fotos), con el identificador del catálogo | Sin el marco dibujado, 720 × 720 |
| `marca/yunque.webp` | Ilustración de la portada | Sin el filete del borde |
| `marca/retrato.webp` | Retrato ilustrado de fantasía | Recortado a la cara, 512 × 512 |
| `comidas/`, `suplementos/` | Platos y envases genéricos, solo en la vista de pruebas | 384 × 384 |

Los iconos de la app (`assets/*.png`, `src-tauri/icons/`) salen del emblema Forjado sobre fondo oscuro; el
monocromo y los tamaños diminutos, de un yunque plano dibujado para Forja. El icono entregado (llama sobre brasero)
no se usa: el yunque no se reconocía.
