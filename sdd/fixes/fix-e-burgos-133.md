# FIX-e-burgos-133 — MCP externo que conoce el studio punta a punta

- **Tipo:** IMPROVEMENT · **Estado:** in-progress · **Fecha:** 2026-12-16

## Pedido

El dev quiere que cualquier cliente (Claude u otro) conectado al MCP de Video Maker conozca el studio
completo: implementación, modelos, formatos, cómo se hace una pieza y un video, cómo se conecta con las
redes. Se implementa y se prueba en local; publicar en npm queda para cuando el dev lo ordene.

## Cambios

1. `describe_studio`: herramienta y recurso MCP con `docs/studio/como-funciona-el-studio.md`.
2. `get_capabilities`: suma formatos de redes, modelos y precios de Gemini y reglas por modo.
3. Tomas generativas expuestas con cotización y sí al monto, igual que las fotos.
4. Skill de entrada y README del plugin y del paquete al día; paquete y plugin en 0.2.0.

## Hallazgos de la prueba local (2026-12-16)

- `get_project_overview` fallaba en todo video con un job `reframe` reciente, también en el productor interno: corregido.
- La cotización de tomas devolvía totales con error de coma flotante: ahora redondea.
- `generate_piece_photo` del MCP valida el sí contra el chat del studio, que un cliente externo no escribe: desde afuera no puede funcionar. Exponer `generate_generative_shot` tiene el mismo problema. Queda pendiente de la decisión del dev sobre cómo se aprueba un gasto desde un cliente externo.

## Prueba

Servidor `video-maker-dev` (alcance local) apuntando a `dist/packages/video-maker-mcp`. Nada publicado en npm.

## Aprobación de gastos desde un cliente externo (decisión del dev: «Cotización + sí citado»)

- Sin `--model` el MCP manda fotos y tomas con `approvedIn: external`; lanzado por el studio sigue en `chat`.
- Tomas externas: cotización del proyecto de la última hora, sí que afirme, dentro de lo cotizado y del tope diario.
- Fotos externas: sí que afirme, `approvedUsd` al menos el costo y el tope diario.
- `generate_generative_shot` queda expuesta solo para clientes externos (62 herramientas).
- La prueba contra el studio real quedó bloqueada por el clasificador de permisos; cubierta por tests unitarios.

## Prueba real de rechazos (2026-12-16, con OK del dev)

Cinco pedidos de gasto sin aprobación válida por el MCP local contra el studio: los cinco rechazados, gasto del día
US$ 0 antes y después. La prueba mostró que el MCP traducía los errores de Gemini a `STUDIO_UNAVAILABLE` (y
invalidaba la conexión): ahora `GEMINI_COST_NOT_CONFIRMED`, `GEMINI_BUDGET_EXCEEDED` y `GEMINI_NOT_CONFIGURED`
pasan tal cual. Un `approvedUsd` menor al costo ya no dice «pasa el tope diario»: responde `GEMINI_COST_NOT_CONFIRMED`.
