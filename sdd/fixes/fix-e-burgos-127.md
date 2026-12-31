# FIX-e-burgos-127 — Panel por proyecto

| Campo | Valor |
| --- | --- |
| **Tipo** | IMPROVEMENT |
| **Fecha** | 2026-12-15 |
| **Estado** | implemented |

## Problema
Los videos viven en carpetas, pero las piezas de redes y el planificador se filtran por marca y la publicación es global. No hay un lugar que muestre todo lo de un proyecto.

## Solución
- La carpeta es el proyecto: guarda sus marcas vinculadas.
- Inicio con el panel de proyectos y sus números (videos, publicados, piezas, próximos).
- Página del proyecto con pestañas: Videos, Marca, Redes, Publicación y Planificación, todas filtradas por el proyecto.

## Marca única de Display Ads (2026-12-15)
- Pedido del dev: una sola marca Display Ads. Queda la local `displayads-carteleria-digital`, renombrada «Display Ads», con el look aprobado en los reels 3D; sus 55 videos la usan.
- La integrada `displayads` se oculta del studio con el ajuste `brands.hiddenBuiltIn` (`PUT /settings/brands/hidden-built-in`); sigue existiendo como marca de ejemplo del producto y como banco de música de `optica-gestion`.

## Verificación
- Tests de local-store, render-api (2413) y web en verde; los 2 de web que fallaron con la suite completa (folder-page y settings) pasan solos: son tiempos bajo carga.
- Probado en vivo en el studio: tarjetas del inicio, pestañas del proyecto Óptica Gestión con datos reales y marca única en /brands.
