# FIX-e-burgos-149 — Mundo 3D de IA Gestión Webs: sets calle, mostrador, taller y escenario móvil y objetos de pedido

## Problema

Los reels 3D de IA Gestión Webs no tenían mundo propio. Usaban sets de otras marcas (cafetería, tienda genérica) y capturas planas. El dev aprobó el mundo «La vidriera que nunca cierra» (moodboard en `media/iagestion-webs-identidad/`) y pidió sets, ambiente y objetos 3D propios, como los de Óptica.

## Solución aplicada

- `world3d-webs.js`:
  - cuatro sets: `webs-calle`, `webs-mostrador`, `webs-taller` y `webs-escenario`;
  - cuatro objetos de mostrador: `burbujas`, `carrito`, `pedido` y `paquetes`;
  - colores azul noche, violeta y ámbar de la marca.
- Registro en `world3d.js`, `world3d.schema.ts` (con test) y la regla del storyboard automático.
- Skill `video-maker-3d` y referencias regeneradas.
- Laboratorio local `media/zz-lab-webs-3d` (config `lab-webs-3d`) para revisar los sets sin reiniciar el studio.

### Archivos modificados

- `libs/motion-graphics/assets/runtime/world3d-webs.js`
- `libs/motion-graphics/assets/runtime/world3d.js`
- `libs/motion-graphics/src/auto/build-auto-storyboard-request.ts`
- `libs/motion-graphics/src/storyboard/world3d.schema.spec.ts`
- `libs/motion-graphics/src/storyboard/world3d.schema.ts`
- `plugins/video-maker/skills/video-maker-3d/SKILL.md`
- `plugins/video-maker/skills/video-maker/references/motion-storyboard.md`
- `plugins/video-maker/skills/video-maker/references/schemas/motion-storyboard.schema.json`
