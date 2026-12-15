# FIX-e-burgos-126 — Piezas para redes y planificador por marca

| Campo | Valor |
| --- | --- |
| **Tipo** | IMPROVEMENT |
| **Fecha** | 2026-12-15 |
| **Estado** | implemented |

## Problema
Las piezas para Instagram, Facebook y LinkedIn se diseñan fuera de Video Maker, en cada repo, y no hay un calendario por marca. Varias marcas comparten las mismas cuentas de redes.

## Solución
- Conexiones de redes compartibles entre marcas; cada marca elige su conexión por red.
- Piezas con formato por red (feed, carrusel, historia, imagen y documento de LinkedIn), armadas en HTML y renderizadas a PNG/JPG/PDF con Chromium; estados borrador → para revisar → aprobada.
- Planificador por marca: agenda de piezas, con la cola de YouTube de la marca a la vista.
- Herramientas MCP para crear, ajustar, renderizar, aprobar, agendar y entregar a Chrome.
- Instagram y Facebook se programan en Meta Business Suite y LinkedIn con su reloj nativo, vía Claude in Chrome; nunca se publica sin orden del dev.

## Archivos
- `libs/local-store`: migración v11 y repositorios `social-*`.
- `apps/render-api/src/social/*`, `deps/html-capture.ts`, rutas y errores `SOCIAL_*`.
- `libs/producer-tools/src/external/social-tool-*.ts` (14 herramientas MCP).
- `apps/web`: páginas `social-page`, `social-planner-page` y `components/social/*`.
- `plugins/video-maker/skills/video-maker-social/` (recetas de Business Suite y LinkedIn).

## Verificación
Tests de cada capa en verde y prueba manual del flujo completo en un studio aparte con datos de prueba; nada publicado.

## Segunda tanda (2026-12-15)
- Lámina `image`: un diseño terminado se sube tal cual (`PUT /social/images/:name`, rechaza vacíos y extensiones que no son imagen) y se muestra a sangre completa, sin pie de marca.
- Conexiones reales cargadas: IA Gestión (IG, FB, LinkedIn 145501869) para iagestion, iagestion-webs, iagestion-contable y optica-gestion (sin IG); Display Ads (IG, FB, LinkedIn 145321985) para displayads y displayads-carteleria-digital.
- @optica.gestion no está en ningún portfolio de Business Suite: el dev tiene que sumarla para programarla.
- Migradas las 3 piezas pendientes de Óptica («Qué guardar de cada receta», «Tu web sigue atendiendo», «Un día en tu óptica»), en revisión.
