# FIX-e-burgos-128 — Menú de Proyectos y Productor

| Campo | Valor |
| --- | --- |
| **Tipo** | IMPROVEMENT |
| **Fecha** | 2026-12-15 |
| **Estado** | implemented |

## Problema
El submenú de producción del video colgaba de «Mis videos», que ya es el panel de proyectos. Los selectores nuevos eran selects nativos.

## Solución
- «Mis videos» se llama «Proyectos».
- Entrada «Productor» (`/producer`): con un video abierto muestra su submenú; sin video, un buscador para elegirlo.
- Componente `SearchSelect` sobre `InputSearcher`: marca de Redes y Planificador, red y método de una conexión, vínculo marca-conexión y marcas del proyecto.

## Verificación
Tests de web en verde salvo el de categorías de folder-page, que falla solo con la suite completa y pasa solo. Probado en vivo: buscador de Productor abre el video y el menú marca Productor.
