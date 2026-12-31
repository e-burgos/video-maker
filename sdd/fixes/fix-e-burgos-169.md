# FIX-e-burgos-169 — Tope diario de la cola de YouTube hasta 500

## Problema

Con el canal @ia.gestion verificado, la cola seguía frenada por el máximo propio de 100 subidas en 24 horas corridas.

## Solución aplicada

El tope configurable llega a 500, en la API y en la página Publicación. El freno real queda en YouTube y Google: si cortan,
la cola reintenta cada hora sin perder el orden.

### Archivos modificados

- `apps/render-api/src/http/handlers/publish-queue-handler.spec.ts`
- `apps/render-api/src/youtube/publish-queue-settings.ts`
- `apps/web/src/components/publish/publish-queue-limit-form.tsx`
- `apps/web/src/pages/publish-queue-page.spec.tsx`
- `docs/studio/como-funciona-el-studio.md`
- `plugins/video-maker/skills/video-maker/references/studio-guide.md`
