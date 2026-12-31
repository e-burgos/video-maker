# FIX-e-burgos-172 — Build y pruebas en rojo antes de subir a main: tipos de la API, resumen de approve_production y pruebas viejas

## Problema

El primer `pnpm ci:local` desde los commits locales de diciembre dio rojo. El studio corre la API desde el código, sin
compilar los tipos, y por eso nadie lo había visto:

- `social-images.ts` pedía un `Readable` y el pedido HTTP entrega un `AsyncIterable`: no compilaba.
- `producer-stream-events.ts` no contemplaba `approve_production`: no compilaba y el chat quedaba sin texto para ese paso.
- La prueba de formatos de la línea de comandos esperaba cuatro formatos y hoy hay siete.
- La prueba real de piezas de redes fallaba donde no está instalado el navegador de Remotion, como en GitHub.

- Dos pruebas de la web fallaban con la máquina cargada: una reabría el buscador de categorías antes de que terminara de
  cerrarse (100 ms) y otra simulaba un estado del studio sin la lista de programas.

## Solución aplicada

- El cuerpo de la imagen se declara `AsyncIterable<Uint8Array>`, que es lo que el almacenamiento necesita.
- `approve_production` tiene su resumen y su prueba.
- La prueba de formatos nombra los siete.
- La prueba real se saltea si no hay navegador, igual que la de vista previa de marcas.
- La prueba de categorías espera el cierre de la lista y la otra trae el estado completo.

### Archivos modificados

- `apps/render-api/src/producer/producer-stream-events.spec.ts`
- `apps/render-api/src/producer/producer-stream-events.ts`
- `apps/render-api/src/social/social-images.ts`
- `apps/render-api/src/social/social-piece.real.spec.ts`
- `tools/render-cli/src/args/parse-cli-args.spec.ts`
