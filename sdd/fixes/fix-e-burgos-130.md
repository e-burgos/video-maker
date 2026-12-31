# FIX-e-burgos-130 — Video y láminas en el modal de la planificación

| Campo | Valor |
| --- | --- |
| **Tipo** | IMPROVEMENT |
| **Fecha** | 2026-12-15 |
| **Estado** | implemented |

## Solución
- `GET /social/schedule`: las entradas de YouTube traen `file` y las piezas traen `files`.
- El modal reproduce el video (`planner-entry-video`) o muestra las láminas en fila (`planner-entry-slides`), cada una abre en grande.

## Verificación
Tests del planificador y de social en render-api en verde; probado en vivo con el reel de fichas.
