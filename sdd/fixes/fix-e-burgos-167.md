# FIX-e-burgos-167 — Motion: tema claro y opciones de presentación desde el storyboard

## Problema

Motion: tema claro y opciones de presentación desde el storyboard

## Solución aplicada

El storyboard acepta `look`: tema claro, capturas grandes, apertura centrada, escenas que se empujan, cierre que queda en
pantalla y logo chico automático. Suma `backdrop`, `note` y `swaps`. Sin `look`, el video sale como siempre. Usado en los
30 motion de líneas y paquetes.

### Archivos modificados

- `libs/motion-graphics/assets/runtime/look.css`
- `libs/motion-graphics/assets/runtime/motion-runtime.js`
- `libs/motion-graphics/src/brand/light-theme.spec.ts`
- `libs/motion-graphics/src/brand/light-theme.ts`
- `libs/motion-graphics/src/compose/compose-storyboard.ts`
- `libs/motion-graphics/src/compose/storyboard-look.spec.ts`
- `libs/motion-graphics/src/compose/storyboard-look.ts`
- `libs/motion-graphics/src/pipeline/compose-from-storyboard.spec.ts`
- `libs/motion-graphics/src/pipeline/compose-from-storyboard.ts`
- `libs/motion-graphics/src/pipeline/project-files.ts`
- `libs/motion-graphics/src/scenes/product-backdrop.spec.ts`
- `libs/motion-graphics/src/scenes/render-scene.ts`
- `libs/motion-graphics/src/scenes/scene-html.ts`
- `libs/motion-graphics/src/scenes/ui-walkthrough-html.ts`
- `libs/motion-graphics/src/storyboard/look.schema.ts`
- `libs/motion-graphics/src/storyboard/motion-storyboard.schema.ts`
- `libs/motion-graphics/src/template/compose-template.spec.ts`
- `libs/motion-graphics/src/template/compose-template.ts`
- `plugins/video-maker/skills/video-maker/references/motion-storyboard.md`
- `plugins/video-maker/skills/video-maker/references/schemas/motion-storyboard.schema.json`
