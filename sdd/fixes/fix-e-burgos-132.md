# FIX-e-burgos-132 — Gemini: imágenes y video generativo

| Campo | Valor |
| --- | --- |
| **Tipo** | IMPROVEMENT |
| **Fecha** | 2026-12-15 |
| **Estado** | implemented |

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

## Ronda de pruebas en loop (cierre)

Una sesión aparte probó todo en el studio real y devolvió los bugs en tandas; cada tanda se arregló en commits locales y se volvió a probar hasta quedar limpia. Gasto real en Gemini: USD 0,1716, con OK del dev en el chat de la sesión de prueba.

- Planificación: el modal del día solo ofrece cuentas de la marca de la pieza; el API rechaza una cuenta o una marca ajenas (la marca de un video sale de su proyecto o carpeta). Lugares oficiales por red, estados de YouTube traducidos, videos con fecha y duración.
- Versiones para redes: una versión nunca pasa a ser el video principal (vista previa de motion, Entregas, revisión y YouTube usan el principal); las versiones se listan aparte con su descarga.
- Tomas generativas desde el chat: `quote_generative_shots` cotiza y guarda la cotización; `generate_generative_shot` exige que la cita sea el último mensaje del usuario, casi completa, posterior a la cotización, que diga sí y no pida solo cotizar, sin pasar lo cotizado. Rechazo con `GEMINI_COST_NOT_CONFIRMED` (409).
- Fotos de piezas: con el motor de imágenes en «api», `generate_piece_photo` cobra por la clave, respeta el tope y exige el sí con el monto mostrado antes; el generador propio de agy y sus subagentes quedan bloqueados en ese modo. Cada turno de una sesión de agy retomada lleva las reglas vigentes.
- Chat del productor: chips sin duplicar, registro del turno sin repetir la respuesta, nombre del modelo, recarga de la conversación aunque el sondeo se corte, bienvenida de primer video en motion y 3D, «Motion 3D» en la propuesta.

Decisiones abiertas del dev:
- «Primer mes gratis» en Display Ads: el prompt de piezas prohíbe pruebas gratis en todas las marcas.
- Mostrar en la propuesta el costo de la voz (créditos de ElevenLabs).
- `approvedIn: "studio"` (clic en el panel de tomas) no pide mensaje del chat; el API solo escucha en 127.0.0.1.

