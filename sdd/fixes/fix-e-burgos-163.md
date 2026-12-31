# FIX-e-burgos-163 — Montaje de footage: logo del proyecto, marca conservada, música de la marca automática y reemplazo de tomas

## Problema

Produciendo la tanda 1 de tutoriales de Óptica (2026-12-19) hubo que resolver a mano, con scripts sueltos, cinco
huecos del montaje de footage:

1. El montaje elegía siempre el logo de la marca, aunque el proyecto tuviera uno propio (en Óptica, el de la marca
   tiene texto claro y no se ve sobre la UI clara).
2. `patch_timeline` rechazaba un logo subido al proyecto si el timeline no lo listaba (`LOGO_ASSET_NOT_FOUND`).
3. Rehacer el montaje volvía a poner el logo de la marca y la marca de agua que se habían quitado.
4. Sin música en `raw/audio`, el montaje no ponía ninguna, aunque la marca tuviera banco propio o heredado.
5. `upload_asset` no dejaba reemplazar una toma: había que mover la vieja a mano fuera de `raw/`.

## Solución

- `resolve-montage-inputs`: el logo propio del proyecto gana al `brand-<id>`.
- `preserve-brand-decisions`: revive el logo elegido a mano si sigue en el catálogo y respeta la marca de agua
  quitada cuando ese logo ya estaba disponible.
- `patch_timeline`: suma al timeline el logo ya subido que se referencia.
- `provision-montage-music`: si no hay música, copia el tema publicable del banco de la marca usado hace más
  tiempo y deja el crédito. Saltea la música local, que no es publicable.
- Subida de assets con `?replace=true` (`upload_asset` con `replace`): la toma vieja va a `work/replaced/` y sale
  del catálogo.
- Guías del plugin: logo, música y tomas nuevas en la skill principal, checklist de revisión de tutoriales
  grabados, y datos demo y selectores en la guía de grabación.

## Solución aplicada

### Archivos modificados

- `apps/render-api/src/http/handlers/assets-handler.spec.ts`
- `apps/render-api/src/http/handlers/assets-handler.ts`
- `apps/render-api/src/http/handlers/music-handler.spec.ts`
- `apps/render-api/src/http/handlers/music-handler.ts`
- `apps/render-api/src/http/render-api-runtime.ts`
- `apps/render-api/src/jobs/render-job-queue.ts`
- `apps/render-api/src/music/copy-brand-bank-track.ts`
- `apps/render-api/src/music/provision-montage-music.ts`
- `docs/studio/como-funciona-el-studio.md`
- `libs/auto-montage/src/auto-montage.spec.ts`
- `libs/auto-montage/src/auto-montage.ts`
- `libs/auto-montage/src/montage/preserve-brand-decisions.spec.ts`
- `libs/auto-montage/src/montage/preserve-brand-decisions.ts`
- `libs/auto-montage/src/montage/resolve-montage-inputs.ts`
- `libs/producer-tools/src/client/studio-api-client.ts`
- `libs/producer-tools/src/external/external-tool-definitions.ts`
- `libs/producer-tools/src/external/external-tool-registrations.ts`
- `libs/producer-tools/src/external/studio-guide.generated.ts`
- `libs/producer-tools/src/handlers/studio-tool-handlers.spec.ts`
- `libs/producer-tools/src/handlers/studio-tool-handlers.ts`
- `plugins/video-maker/skills/video-maker-screen-capture/SKILL.md`
- `plugins/video-maker/skills/video-maker-screen-capture/references/recording-guide.md`
- `plugins/video-maker/skills/video-maker/SKILL.md`
- `plugins/video-maker/skills/video-maker/references/studio-guide.md`
