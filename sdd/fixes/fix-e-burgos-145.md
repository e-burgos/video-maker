# FIX-e-burgos-145 — Redes alineadas con el plan de ventas: briefs, reglas por marca, publicación cruzada, ritmo semanal y casting

## Problema

La planificación de redes de Display Ads, IA Gestión (Webs, Contable) y Óptica Gestión se definió en el
artefacto del plan de ventas (colección `piezas`, ritmo semanal, «Marcas y reglas», casting de reels), pero
el studio no tenía dónde guardar el brief de una pieza, no conocía las reglas de cada marca, no avisaba del
ritmo semanal ni de lo que salía en Instagram sin su par en Facebook, y no había forma de traer las piezas
del artefacto ni de devolverle el estado.

## Solución aplicada

- Tabla `social_briefs` (migración 16) con la ficha de planificación y su estado calculado
  (Idea → Guion listo → En producción → Aprobada → Programada → Publicada) a partir de la pieza o el video
  vinculado y de la agenda; «le toca a» calculado.
- Bloque `social` del brand.json ampliado: planLabel, eslogan, WhatsApp, reglas (nunca decir, no prometer,
  notas), reels, UTM, publicación cruzada, metas semanales y publishFrom. Avisos en las piezas que usan
  frases prohibidas.
- Publicación cruzada: agendar en la red de origen crea el par en la red destino; el calendario marca el
  faltante.
- `GET /social/rhythm`: programadas contra meta por marca y red, con Facebook heredando la meta de
  Instagram y YouTube contando también publicaciones y cola.
- Importar y exportar briefs contra los registros del artefacto (`/social/briefs/import|export`) y las
  herramientas MCP `list/create/update_social_brief`, `import/export_social_briefs`, `get_social_rhythm`.
- Web: barra de ritmo, pestañas Sin fecha y Reels (casting), modal del brief (Brief · Guion · Seguimiento),
  aviso «Falta en Facebook» y panel «Reglas de la marca».
- Skill `video-maker-social` actualizada y plugin 0.2.8.

## Solución aplicada

### Archivos modificados

- `.claude-plugin/marketplace.json`
- `apps/render-api/src/__fixtures__/fake-render-api-dependencies.ts`
- `apps/render-api/src/brands/brand-fonts.spec.ts`
- `apps/render-api/src/brands/brand-library.ts`
- `apps/render-api/src/brands/brand-social.ts`
- `apps/render-api/src/deps/node-render-api-dependencies.ts`
- `apps/render-api/src/deps/render-api-dependencies.ts`
- `apps/render-api/src/errors/http-status-for.spec.ts`
- `apps/render-api/src/errors/http-status-for.ts`
- `apps/render-api/src/errors/render-api-error.ts`
- `apps/render-api/src/errors/to-error-payload.ts`
- `apps/render-api/src/http/handle-request.ts`
- `apps/render-api/src/http/handlers/brands-handler.spec.ts`
- `apps/render-api/src/http/handlers/social-briefs-handler.spec.ts`
- `apps/render-api/src/http/handlers/social-handler.ts`
- `apps/render-api/src/http/handlers/youtube-publish-handler.ts`
- `apps/render-api/src/http/routes.ts`
- `apps/render-api/src/social/publishable-videos.ts`
- `apps/render-api/src/social/social-brief-export.ts`
- `apps/render-api/src/social/social-brief-import.ts`
- `apps/render-api/src/social/social-briefs-service.ts`
- `apps/render-api/src/social/social-briefs.spec.ts`
- `apps/render-api/src/social/social-piece-content.ts`
- `apps/render-api/src/social/social-pieces-service.ts`
- `apps/render-api/src/social/social-rhythm.ts`
- `apps/render-api/src/social/social-schedule-service.ts`
- `apps/render-api/src/social/social-services.spec.ts`
- `apps/web/src/api/__fixtures__/social.ts`
- `apps/web/src/api/brand-rules-view.ts`
- `apps/web/src/api/brand-types.ts`
- `apps/web/src/api/parse-social-briefs.spec.ts`
- `apps/web/src/api/parse-social-briefs.ts`
- `apps/web/src/api/parse-social.ts`
- `apps/web/src/api/producer-event-i18n.ts`
- `apps/web/src/api/render-api-client-social.spec.ts`
- `apps/web/src/api/render-api-client.ts`
- `apps/web/src/api/social-brief-draft.spec.ts`
- `apps/web/src/api/social-brief-draft.ts`
- `apps/web/src/api/social-briefs-view.spec.ts`
- `apps/web/src/api/social-briefs-view.ts`
- `apps/web/src/api/social-types.ts`
- `apps/web/src/api/social-view.ts`
- `apps/web/src/components/social/brand-rules-panel.tsx`
- `apps/web/src/components/social/brief-attachments.tsx`
- `apps/web/src/components/social/brief-badges.tsx`
- `apps/web/src/components/social/brief-fields.tsx`
- `apps/web/src/components/social/brief-follow-up.tsx`
- `apps/web/src/components/social/brief-labels.ts`
- `apps/web/src/components/social/brief-modal.tsx`
- `apps/web/src/components/social/planner-brief-list.tsx`
- `apps/web/src/components/social/planner-entry-chip.tsx`
- `apps/web/src/components/social/planner-reels-board.tsx`
- `apps/web/src/components/social/planner-rhythm-bar.tsx`
- `apps/web/src/components/social/planner-tabs.tsx`
- `apps/web/src/hooks/use-planner-plan.ts`
- `apps/web/src/i18n/messages-en.ts`
- `apps/web/src/i18n/messages-es.ts`
- `apps/web/src/pages/social-page.spec.tsx`
- `apps/web/src/pages/social-page.tsx`
- `apps/web/src/pages/social-planner-page.tsx`
- `apps/web/src/pages/social-planner-plan.spec.tsx`
- `libs/local-store/src/database/migrations.ts`
- `libs/local-store/src/index.ts`
- `libs/local-store/src/repositories/social-briefs-repository.ts`
- `libs/local-store/src/repositories/social-repositories.spec.ts`
- `libs/local-store/src/schema/studio-schema.ts`
- `libs/motion-graphics/src/brand/brand-manifest.ts`
- `libs/producer-tools/npm/package.json`
- `libs/producer-tools/src/external/social-tool-definitions.ts`
- `libs/producer-tools/src/external/social-tool-handlers.spec.ts`
- `libs/producer-tools/src/external/social-tool-handlers.ts`
- `plugins/video-maker/.claude-plugin/plugin.json`
- `plugins/video-maker/skills/video-maker-social/SKILL.md`
- `plugins/video-maker/skills/video-maker/references/brand.md`
- `plugins/video-maker/skills/video-maker/references/schemas/brand.schema.json`
