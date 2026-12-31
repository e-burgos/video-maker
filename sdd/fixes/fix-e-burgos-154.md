# FIX-e-burgos-154 — Video 3D Webs: objetos que muestran webs reales (sitio, vitrina y dispositivos) con capturas que se deslizan

## Problema

El dev pidió que los videos de IA Gestión Webs muestren el producto terminado: nuestras webs reales (las de las ópticas, Feel Wine), cómo se deslizan y cómo quedan. El mundo 3D solo tenía pantallas dibujadas.

## Solución aplicada

`world3d-sitios.js` suma tres objetos de mostrador que muestran capturas de página completa subidas como imágenes del proyecto. La página baja con gestos de dedo animados.
- `sitio`: un celular grande con el nombre del cliente.
- `vitrina`: 2 a 4 celulares que pasan al frente uno por uno.
- `dispositivos`: la misma web en notebook, tablet y celular.

`world3d.js` precarga las capturas antes de dibujar (`siteLoad.ready` entra en `ready`) y se las pasa a los builders con `siteImage`. El pipeline ya copiaba toda clave `image` del storyboard a la carpeta de render.

También suma schema con test, regla del storyboard automático, skill y referencias. Se verificó en `media/zz-lab-webs-3d` con capturas de opticagestion.com.ar.

### Archivos modificados

- `libs/motion-graphics/assets/runtime/world3d-sitios.js`
- `libs/motion-graphics/assets/runtime/world3d.js`
- `libs/motion-graphics/src/auto/build-auto-storyboard-request.ts`
- `libs/motion-graphics/src/storyboard/world3d.schema.spec.ts`
- `libs/motion-graphics/src/storyboard/world3d.schema.ts`
- `plugins/video-maker/skills/video-maker-3d/SKILL.md`
- `plugins/video-maker/skills/video-maker/references/motion-storyboard.md`
- `plugins/video-maker/skills/video-maker/references/schemas/motion-storyboard.schema.json`
