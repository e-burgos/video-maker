# FIX-e-burgos-110 — Escenas planas de red de locales y título en franja

| Campo | Valor |
| --- | --- |
| **Tipo** | IMPROVEMENT |
| **Fecha** | 2026-12-14 |
| **Estado** | implemented |

## Problema
El Reel 2 de Display Ads (cadenas y franquicias) de la prueba de concepto usa escenas que el motor no sabía animar: muro de pantallas desactualizadas, chat de grupo con contador, panel de campaña con clic, monitoreo de pantallas y mapa de locales. Armado con las escenas existentes no se parecía y abusaba del 3D.

## Solución
Cinco animaciones planas nuevas (screen-wall, group-chat, campaign-publish, screen-monitor, store-map) con textos (`labels`) y elementos (`items`) por storyboard, y el estilo de título `banner` (título sobre franja de resaltado, acento sobre franja blanca), que el estudio nunca elige solo.

## Archivos
- libs/motion-graphics/src/storyboard/motion-storyboard.schema.ts
- libs/motion-graphics/src/scenes/scene-html.ts, animations.ts, store-network-animations.ts
- libs/motion-graphics/assets/runtime/motion-runtime.js, scenes.css
