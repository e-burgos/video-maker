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

## Etapa 3 — Video generativo y selectores de tucu-ui

- Modo de proyecto nuevo `generative` («Video generativo»): sigue el camino del material crudo (tomas → montaje del studio), con la marca aplicada como en `footage` (`usesFootagePipeline`).
- Tomas con Gemini Omni por API: `POST /projects/:slug/generative-shots` valida el pedido, exige el monto aprobado (`approvedUsd`) igual o mayor al estimado, respeta el tope diario, registra el gasto y guarda la toma en `raw/broll`. La suscripción (`agy`) no genera video; las tomas de Flow se suben como B-roll.
- Panel «Tomas generativas» en la página del proyecto generativo: descripción, formato, resolución, duración, costo a la vista y gasto del día.
- Los 36 `<select>` nativos de la web pasan al `Select` de tucu-ui (helpers de test en `src/test-support/select.ts`).
- Chat con Gemini: la narración entre herramientas llega en bloques (sin texto duplicado), el selector muestra el modelo del turno en curso y el pie del chat ya no se aprieta.

## Revisión: subagentes de agy y permisos

- En el turno real del carrusel de Óptica Gestión, los subagentes (`image-generator`) solo usaron `generate_image`, `read_file` y `send_message`.
- Prueba controlada: Gemini lanzó un subagente `self` y le pidió `touch` de un archivo. Lanzar el subagente no pide permiso, pero su `run_command` llegó al cliente ACP como pedido de permiso (`kind: execute`), se rechazó y el archivo no se creó. Los subagentes pasan por la misma política; el caso quedó como test.
