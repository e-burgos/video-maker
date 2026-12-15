# FIX-e-burgos-131 — Productor de piezas

| Campo | Valor |
| --- | --- |
| **Tipo** | IMPROVEMENT |
| **Fecha** | 2026-12-15 |
| **Estado** | implemented |

## Pedido
Productor de piezas equivalente al de video, con todos los formatos de las redes en uso.

## Etapa 1 — catálogo
- Redes nuevas: WhatsApp, Google Business, YouTube (con sus métodos de conexión).
- 14 formatos nuevos (21 en total): perfiles, portadas, banners, estado de WhatsApp, publicación y portada de Google Business, miniatura, banner y comunidad de YouTube, portada de reel. Cada formato trae `purpose` y `safeSidePx` para las zonas seguras laterales.

## Etapa 2 — productor conversacional
- `GET/POST /folders/:folderId/piece-producer[/messages]`, turnos y cancelación; conversación en `media/social/producer/<folderId>.json`.
- Corre con el CLI de Claude y el MCP del studio en modo externo (sin video), con las herramientas de redes.
- Prompt con el proyecto, sus marcas, el catálogo de formatos y las reglas (dolor primero, cero precios, zonas seguras, aprobación explícita, nunca publicar).
- Pantalla «Productor de piezas» (`/pieces`) en el menú: buscador de proyecto, chat con sugerencias de arranque y las piezas del proyecto al lado.

## Verificación
render-api 2413+5, producer-tools 493, web 1995 (el de categorías de folder-page falla solo con la suite completa). Prueba real en el studio: el productor llamó a list_social_formats y respondió bien.
