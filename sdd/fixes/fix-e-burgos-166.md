# FIX-e-burgos-166 — Fotos de piezas con Gemini: imágenes de referencia

## Problema

`generate_piece_photo` mandaba siempre la lista de referencias vacía, así que un producto real (la cajita Easy Pro) no podía salir igual al equipo. La capa de la API de Gemini ya admitía imágenes de entrada.

## Solución aplicada

La herramienta acepta `referenceImages` (hasta 4 rutas locales), las sube con la misma ruta que las láminas y manda sus nombres en `references`. La API valida que estén en el studio y las envía a Gemini junto al prompt; si falta una, corta antes de gastar.

### Archivos modificados

- _(pending: filled in by pnpm sdd:fix close)_
