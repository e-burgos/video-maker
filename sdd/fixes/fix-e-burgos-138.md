# FIX-e-burgos-138 — Mezcla en tres canales: niveles de voz, música y videos, con videos normalizados a -24 LUFS

## Problema

Mezcla en tres canales: niveles de voz, música y videos, con videos normalizados a -24 LUFS

## Solución aplicada

### Archivos modificados

- `apps/render-api/src/__fixtures__/fake-render-api-dependencies.ts`
- `apps/render-api/src/deps/node-render-api-dependencies.ts`
- `apps/render-api/src/deps/render-api-dependencies.ts`
- `apps/render-api/src/http/handlers/montage-handler.spec.ts`
- `apps/render-api/src/http/handlers/montage-handler.ts`
- `apps/render-api/src/review/footage-level-plans.ts`
- `apps/render-api/src/timeline/measure-timeline-video-sound.ts`
- `apps/web/src/api/render-api-types.ts`
- `apps/web/src/api/timeline-edit/channel-levels.spec.ts`
- `apps/web/src/api/timeline-edit/channel-levels.ts`
- `apps/web/src/api/timeline-edit/timeline-edit-state.ts`
- `apps/web/src/components/channel-levels-editor.spec.tsx`
- `apps/web/src/components/channel-levels-editor.tsx`
- `apps/web/src/components/preview/preview-settings-panel.spec.tsx`
- `apps/web/src/components/preview/preview-settings-panel.tsx`
- `apps/web/src/components/preview/preview-settings-summary.ts`
- `apps/web/src/components/timeline-save-bar.tsx`
- `apps/web/src/i18n/messages-en.ts`
- `apps/web/src/i18n/messages-es.ts`
- `libs/composition-remotion/src/components/aroll-series.tsx`
- `libs/composition-remotion/src/components/audio-track.spec.tsx`
- `libs/composition-remotion/src/components/audio-track.tsx`
- `libs/composition-remotion/src/components/broll-track.tsx`
- `libs/composition-remotion/src/components/timeline-video.tsx`
- `libs/composition-remotion/src/helpers/sequence-props.spec.ts`
- `libs/composition-remotion/src/helpers/timeline-to-sequence-props.ts`
- `libs/media-local/src/ffmpeg/mix-timeline-audio.ts`
- `libs/media-local/src/index.ts`
- `libs/media-local/src/mix/build-audio-mix-graph.spec.ts`
- `libs/media-local/src/mix/build-audio-mix-graph.ts`
- `libs/media-local/src/mix/build-level-filters.ts`
- `libs/media-local/src/mix/build-music-bed-chain.ts`
- `libs/media-local/src/mix/build-video-sound-chain.spec.ts`
- `libs/media-local/src/mix/build-video-sound-chain.ts`
- `libs/media-local/src/mix/build-voice-chain.spec.ts`
- `libs/media-local/src/mix/build-voice-chain.ts`
- `libs/producer-tools/src/contract/tool-schemas.ts`
- `libs/producer-tools/src/prompt/build-producer-prompt.ts`
- `libs/timeline-core/schemas/audio-mix-plan.schema.json`
- `libs/timeline-core/src/audio/channel-levels.spec.ts`
- `libs/timeline-core/src/audio/channel-levels.ts`
- `libs/timeline-core/src/audio/video-sound-normalization.spec.ts`
- `libs/timeline-core/src/audio/video-sound-normalization.ts`
- `libs/timeline-core/src/index.ts`
- `libs/timeline-core/src/schemas/audio-mix-plan.schema.ts`
- `libs/timeline-core/src/schemas/schemas.spec.ts`
- `plugins/video-maker/skills/video-maker/guides/generative-reel.md`
- `plugins/video-maker/skills/video-maker/references/timeline.md`
- `.claude-plugin/marketplace.json`
- `libs/producer-tools/npm/package.json`
- `plugins/video-maker/.claude-plugin/plugin.json`
- `apps/web/src/api/timeline-edit/aroll-layout.spec.ts`
- `apps/web/src/api/timeline-edit/aroll-layout.ts`
