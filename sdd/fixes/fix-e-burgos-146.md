# FIX-e-burgos-146 — Ritmo semanal: meta de reels y videos dentro del total de la marca

## Problema

Ritmo semanal: meta de reels y videos dentro del total de la marca

El ritmo semanal solo contaba el total de piezas por red; Esteban Burgos pide 10 por semana con 2 reels o
videos dentro de ese total, y la exportación al plan de ventas pisaba con «Guion listo» el estado que el
artefacto tenía para reels que el studio todavía no vinculó.

## Solución aplicada

- `weeklyTargets[].videos` en el brand.json: cuántas de las piezas del total son reels o videos. El ritmo
  devuelve `videosTarget` y `videosCount` (items con video y publicaciones de YouTube) y la meta se cumple
  solo con las dos condiciones; Facebook la hereda por `crossPost`.
- La barra de ritmo muestra «· 1/2 reels o videos» y el aviso de lo que falta.
- La exportación manda `est` solo cuando el studio tiene evidencia (en producción en adelante).


### Archivos modificados

- `.claude-plugin/marketplace.json`
- `apps/render-api/src/brands/brand-social.ts`
- `apps/render-api/src/http/handlers/social-briefs-handler.spec.ts`
- `apps/render-api/src/social/social-brief-export.ts`
- `apps/render-api/src/social/social-briefs.spec.ts`
- `apps/render-api/src/social/social-rhythm.ts`
- `apps/web/src/api/__fixtures__/social.ts`
- `apps/web/src/api/brand-types.ts`
- `apps/web/src/api/parse-social-briefs.spec.ts`
- `apps/web/src/api/parse-social-briefs.ts`
- `apps/web/src/api/social-briefs-view.spec.ts`
- `apps/web/src/api/social-types.ts`
- `apps/web/src/components/social/planner-rhythm-bar.tsx`
- `apps/web/src/i18n/messages-en.ts`
- `apps/web/src/i18n/messages-es.ts`
- `apps/web/src/pages/social-page.spec.tsx`
- `apps/web/src/pages/social-planner-plan.spec.tsx`
- `libs/motion-graphics/src/brand/brand-manifest.ts`
- `libs/producer-tools/npm/package.json`
- `plugins/video-maker/.claude-plugin/plugin.json`
- `plugins/video-maker/skills/video-maker-social/SKILL.md`
- `plugins/video-maker/skills/video-maker/references/brand.md`
- `plugins/video-maker/skills/video-maker/references/schemas/brand.schema.json`
