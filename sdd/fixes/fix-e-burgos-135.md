# FIX-e-burgos-135 — El sonido de los clips de video no silenciados entra en la mezcla

## Problema

El mezclador de ffmpeg solo sumaba voz, música y efectos: un clip de video con muted false sonaba mudo en el render. Ahora los clips de aroll y broll con muted false y audio propio entran al amix en su tiempo, corridos por el bumper de entrada.

## Solución aplicada

### Archivos modificados

- `libs/media-local/src/mix/build-audio-mix-graph.spec.ts`
- `libs/media-local/src/mix/build-audio-mix-graph.ts`
