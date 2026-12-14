# FIX-e-burgos-104 — Revisión de reels en la skill genérica

| Campo | Valor |
| --- | --- |
| **Tipo** | IMPROVEMENT |
| **Fecha** | 2026-12-14 |
| **Estado** | implemented |

## Problema
Las reglas para reels con pantallas reales (capturas desde grabaciones, tapar datos, escenas, cues, checklist) y sus scripts vivían en la skill privada de Display Ads; otras marcas no las tenían.

## Solución
`video-maker-motion-brief` suma `references/reel-review.md` y los scripts `contact-sheet.sh` y `redact-zone.sh`; la SKILL los enlaza en el paso de render y revisión. Lo de marca (colores, contactos, precios) queda en la skill de cada marca. Un título sin `accent` es válido en todas las escenas (el esquema ya lo permitía; queda documentado).
