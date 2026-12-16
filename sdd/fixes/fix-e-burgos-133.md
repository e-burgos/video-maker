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
