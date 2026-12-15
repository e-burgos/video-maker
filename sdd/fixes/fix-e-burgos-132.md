# FIX-e-burgos-132 — Gemini: imágenes y video generativo

| Campo | Valor |
| --- | --- |
| **Tipo** | IMPROVEMENT |
| **Fecha** | 2026-12-15 |
| **Estado** | in-progress |

## Pedido
Gemini como motor aparte: imágenes para piezas (Nano Banana) y «video generativo» (Omni Flash), con API key, suscripción (consola oficial agy) e importación de Flow, todo desde Configuración.

## Etapa 2 — Gemini como motor del Productor de piezas

- El selector del chat ofrece dos caminos: modelos de Claude y modelos de Gemini (Neon medium/high, Carbon high, Hydrogen high), leídos de `agy models`.
- Un modelo `gemini-*` manda el turno a `agy acp` (Agent Client Protocol) con el MCP `studio`; la sesión de Gemini se guarda aparte (`geminiSession`) y se retoma con `session/load`.
- Permisos: solo herramientas MCP del studio (según el catálogo de agy en `~/.gemini/antigravity-cli/mcp/studio`), lecturas dentro de esa carpeta y el generador de imágenes; comandos, ediciones y otros MCP se rechazan.
- El prompt en Gemini suma la guía de imágenes realistas: generar la foto y usarla como lámina de imagen con su ruta.
- El selector del chat pasa al `Select` de tucu-ui, agrupado por motor; el chat recuerda el modelo de la última respuesta.
- Probado en vivo: turno con gemini-4-neon-medium que llamó a list_social_formats y respondió (≈25 s).
