# FIX-e-burgos-168 — El grabador adelanta la voz: las marcas del guion se redondean para abajo

## Problema

mmss escribe la marca de cada frase con Math.floor, así la voz arranca hasta 0,9 s antes que su escena en todos los tutoriales grabados.

## Solución aplicada

`mmss` redondea para arriba (`Math.ceil`) antes de separar minutos y segundos: la frase nunca arranca antes que
su escena y 59,2 s se escribe `1:00`. Test nuevo en `tools/plugin-references/src/recorder-marks.spec.ts`.

Commit `97f2a182`. Los tutoriales grabados desde entonces ya usaron este redondeo.

### Archivos modificados

- `plugins/video-maker/skills/video-maker-screen-capture/scripts/record.mjs`
- `tools/plugin-references/src/recorder-marks.spec.ts`
