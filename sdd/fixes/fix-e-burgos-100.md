# FIX-e-burgos-100 — Aviso de studio desactualizado

| Campo | Valor |
| --- | --- |
| **Tipo** | IMPROVEMENT |
| **Fecha** | 2026-12-14 |
| **Estado** | implemented |

## Problema
`get_capabilities` ya listaba las animaciones de cada versión, pero un agente externo con un MCP más nuevo que la app instalada recién se enteraba de la diferencia al validar el storyboard.

## Solución
`studio_status` compara el catálogo que trae el MCP (`@video-maker/motion-graphics/catalog`) con el que reporta el studio y devuelve `outdated: { missingAnimations, missingSceneKinds, hint }`, o `null` si están al día.
