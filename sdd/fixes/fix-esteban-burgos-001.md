# FIX-esteban-burgos-001 — La mezcla falla en videos con más de 94 puntos de volumen

## Problema

ffmpeg rechaza la curva de volumen de la música cuando suma más de 94 términos; el render termina con MEDIA_COMMAND_FAILED en la mezcla.

## Solución aplicada

La curva se arma sumando un término por tramo. ffmpeg admite hasta 100 niveles y una suma larga usa uno por término, así
que fallaba con más de 94 puntos. Ahora los términos se agrupan de a 40 entre paréntesis. Con 40 o menos, el texto no cambia.

Probado con 300 puntos en ffmpeg real. Apareció en `iagestion-combos-y-cajas`, con 95 puntos.

### Archivos modificados

- `libs/media-local/src/mix/serialize-gain-automation-curve.ts`
- `libs/media-local/src/mix/serialize-gain-automation-curve.spec.ts`
