# FIX-e-burgos-115 — Animaciones de gastronomía

| Campo | Valor |
| --- | --- |
| **Tipo** | IMPROVEMENT |
| **Fecha** | 2026-12-14 |
| **Estado** | implemented |

## Problema
El Reel 3 (cafeterías) necesita mostrar la pizarra, la carta que cambia sola por horario, la programación desde el celular y la promo armada por la IA; el motor no lo anima.

## Solución
Cuatro animaciones nuevas (chalk-menu, menu-board, day-schedule, ai-menu-promo) con objetos en 3D (tele con pie, pizarra, celular), texto plano y sonido por evento. Los ítems suman `rows` para las líneas de la carta.
