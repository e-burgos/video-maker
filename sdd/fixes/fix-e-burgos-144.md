# FIX-e-burgos-144 — Piezas de redes muestran Programada con fecha y red; título del video en Próximas publicaciones

## Problema

En la solapa Redes de un proyecto, las piezas ya cargadas en Meta y LinkedIn seguían diciendo «Aprobada»: la etiqueta mostraba solo el estado de la pieza y no miraba la agenda. Solo el reel decía «Programado», porque su tarjeta sí lee la agenda. En «Próximas publicaciones» del resumen, el reel aparecía con su slug en vez del título.

## Causa

`SocialPieceStatusBadge` recibía únicamente `piece.status`, aunque la pieza ya traía `schedule` desde la API. El resumen de carpeta armaba el título de los ítems de video con `item.videoSlug`.

## Solución aplicada

### Archivos modificados

- `apps/render-api/src/http/handlers/folder-overview-handler.ts`
- `apps/render-api/src/http/handlers/folders-handler.spec.ts`
- `apps/web/src/api/format-updated-at.spec.ts`
- `apps/web/src/api/format-updated-at.ts`
- `apps/web/src/api/render-api-types.ts`
- `apps/web/src/components/project/project-overview.tsx`
- `apps/web/src/components/social/social-piece-card.tsx`
- `apps/web/src/components/social/social-piece-status.tsx`
- `apps/web/src/components/social/social-piece-viewer.tsx`
- `apps/web/src/i18n/messages-en.ts`
- `apps/web/src/i18n/messages-es.ts`
- `apps/web/src/pages/folder-page.spec.tsx`
- `apps/web/src/pages/social-page.spec.tsx`
