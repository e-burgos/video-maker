# FIX-e-burgos-151 — Mundo 3D de Webs: objetos de pago online, pago por WhatsApp, checkout y editor de la web

## Problema

El dev pidió que el mundo de Webs muestre la tienda online por dentro: cómo se compra y se paga en digital, el pago por WhatsApp, lo fácil que es cobrar con la plataforma y la edición de la web dentro de ella. Los objetos de FIX-e-burgos-149 contaban el dolor y el pedido, pero no el pago ni el editor.

## Solución aplicada

Cuatro objetos nuevos de mostrador en `world3d-webs.js`, con su schema y su test:
- `pago`: checkout online con tarjeta, QR o transferencia, que termina en «Pago aprobado».
- `chat-pago`: el pedido con link de pago dentro de WhatsApp, respondido «Pagado».
- `checkout`: Carrito, Pago y Envío, que se encienden en fila.
- `editor-web`: un bloque arrastrado a la página, el cambio de color y «Publicar» → «Publicada».

Se actualizaron la regla del storyboard automático, la skill `video-maker-3d` y las referencias.

### Archivos modificados

- `libs/motion-graphics/assets/runtime/world3d-webs.js`
- `libs/motion-graphics/src/auto/build-auto-storyboard-request.ts`
- `libs/motion-graphics/src/storyboard/world3d.schema.spec.ts`
- `libs/motion-graphics/src/storyboard/world3d.schema.ts`
- `plugins/video-maker/skills/video-maker-3d/SKILL.md`
- `plugins/video-maker/skills/video-maker/references/motion-storyboard.md`
- `plugins/video-maker/skills/video-maker/references/schemas/motion-storyboard.schema.json`
