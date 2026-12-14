# FIX-e-burgos-098 — Animaciones de tele vieja y conexión HDMI en 3D

| Campo | Valor |
| --- | --- |
| **Tipo** | IMPROVEMENT |
| **Fecha** | 2026-12-12 |
| **Estado** | implemented |

## Problema
El catálogo de animaciones no tiene cómo mostrar una pantalla vieja que vuelve a usarse ni un reproductor que se enchufa al HDMI. El reel de comercios de Display Ads lo resolvía con fotos recortadas y el dev lo rechazó.

## Solución
- `old-screen`: tele o monitor apagado con polvo que cae; con el cue la pantalla se prende (línea que se abre) y muestra una promo.
- `hdmi-plug`: parte trasera de la pantalla en perspectiva con el puerto HDMI marcado en rojo (recuadro y flecha); la ficha entra en el puerto y la pantalla gira en 3D hasta mostrar el frente encendido.
- Animaciones nuevas del runtime: `plug`, `flip`, `power-on`, `dust`.

## Archivos
- `libs/motion-graphics/src/storyboard/motion-storyboard.schema.ts`
- `libs/motion-graphics/src/scenes/animations.ts` y su spec
- `libs/motion-graphics/assets/runtime/motion-runtime.js` y `scenes.css`

## Ampliación (2026-12-14)
- `ai-design`: el pedido a la IA se escribe y la pieza se pinta por capas en una pantalla en perspectiva.
- `labels` (kicker, headline, detail, offText, prompt, sticker) y `motif` (imagen para `ai-design`) en el visual `animation` del storyboard. Lo omitido conserva la promo del helado.
- Fondos de la promo, lienzo y halo con los tokens de la marca, para que sirvan a IA Gestión y a cualquier otra marca.
