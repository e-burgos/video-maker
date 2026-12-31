# FIX-e-burgos-118 — Aprobar la propuesta desde el chat

| Campo | Valor |
| --- | --- |
| **Tipo** | IMPROVEMENT |
| **Fecha** | 2026-12-14 |
| **Estado** | implemented |

## Problema
El render completo exigía aprobar la propuesta en el studio aunque el usuario ya la hubiera aprobado en el chat.

## Solución
Herramienta MCP `approve_production` {conceptId, userConfirmation}: aprueba el concepto citando el mensaje del usuario, igual que `queue_publication`.
