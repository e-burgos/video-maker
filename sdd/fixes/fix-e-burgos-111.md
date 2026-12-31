# FIX-e-burgos-111 — Animaciones, títulos, transiciones y sonidos de las escenas de red de locales

| Campo | Valor |
| --- | --- |
| **Tipo** | IMPROVEMENT |
| **Fecha** | 2026-12-14 |
| **Estado** | implemented |

## Problema
Las escenas de FIX-e-burgos-110 reproducían la prueba de concepto del Reel 2 sin superarla: entradas simples, sin sonido propio, títulos que solo se barrían y cortes de escena sin entrada.

## Solución
Animaciones con más vida (encendido de pantallas, sello, escritura y tildes en el chat, progreso al publicar y pantallas que se actualizan, contador y permisos en el monitoreo, onda desde la central en el mapa), título en franja con golpe y palabras, salidas whip y zoom-through con entrada espejo, y sonidos de evento sincronizados con las animaciones.

## Archivos
- libs/motion-graphics/src/scenes/store-network-animations.ts
- libs/motion-graphics/src/compose/compose-storyboard.ts
- libs/motion-graphics/src/storyboard/motion-storyboard.schema.ts
- libs/motion-graphics/assets/runtime/motion-runtime.js, scenes.css
