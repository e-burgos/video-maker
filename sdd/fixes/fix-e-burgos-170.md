# FIX-e-burgos-170 — Sin tope diario propio en la cola de YouTube

## Problema

La cola de publicación deja de tener un límite diario propio: publica todo lo pendiente y solo frena si YouTube rechaza la subida.

## Solución aplicada

### Archivos modificados

- `apps/docs-site/src/content/app-tour.mjs`
- `apps/render-api/src/http/handlers/publish-queue-handler.spec.ts`
- `apps/render-api/src/http/handlers/publish-queue-handler.ts`
- `apps/render-api/src/http/handlers/youtube-channels-handler.spec.ts`
- `apps/render-api/src/youtube/publish-queue-scheduler.spec.ts`
- `apps/render-api/src/youtube/publish-queue-scheduler.ts`
- `apps/render-api/src/youtube/publish-queue-settings.ts`
- `apps/web/src/api/__fixtures__/publish-queue.ts`
- `apps/web/src/api/parse-publish-queue.spec.ts`
- `apps/web/src/api/parse-publish-queue.ts`
- `apps/web/src/api/publish-queue-types.ts`
- `apps/web/src/api/social-video-view.spec.ts`
- `apps/web/src/components/publish/publish-queue-limit-form.tsx`
- `apps/web/src/components/publish/publish-queue-list.tsx`
- `apps/web/src/components/publish/publish-queue-stats.tsx`
- `apps/web/src/i18n/messages-en.ts`
- `apps/web/src/i18n/messages-es.ts`
- `apps/web/src/pages/publish-queue-page.spec.tsx`
- `apps/web/src/pages/publish-queue-page.tsx`
- `apps/web/src/pages/social-page.spec.tsx`
- `docs/studio/como-funciona-el-studio.md`
- `libs/producer-tools/src/client/http-render-api-client.spec.ts`
- `libs/producer-tools/src/client/render-api-client.ts`
- `libs/producer-tools/src/contract/tool-schemas.ts`
- `libs/producer-tools/src/external/studio-guide.generated.ts`
- `libs/producer-tools/src/handlers/studio-tool-handlers.spec.ts`
- `libs/producer-tools/src/handlers/studio-tool-handlers.ts`
- `libs/producer-tools/src/prompt/build-producer-prompt.ts`
- `plugins/video-maker/skills/video-maker/references/studio-guide.md`
