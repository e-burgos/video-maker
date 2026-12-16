# FIX-e-burgos-134 — Las tarjetas de texto entran completas en formato vertical

## Problema

En 9:16 los lower-third y chapter-title usaban un ancho pensado para 16:9 y cortaban el texto en una línea con puntos suspensivos; ahora en vertical son más anchos y parten la frase en hasta dos líneas.

## Solución aplicada

### Archivos modificados

- `libs/composition-remotion/src/components/text-overlays/lower-third-overlay.tsx`
- `libs/composition-remotion/src/helpers/text-overlay-layout.spec.ts`
- `libs/composition-remotion/src/helpers/text-overlay-layout.ts`
