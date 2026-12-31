# FIX-e-burgos-102 — Publicación en YouTube multicanal, con el canal según la marca del video

| Campo | Valor |
| --- | --- |
| **Tipo** | IMPROVEMENT |
| **Fecha** | 2026-12-14 |
| **Estado** | implemented |

## Problema
El studio publicaba en un solo canal de YouTube. Las marcas de IA Gestión y Óptica Gestión (`iagestion`, `iagestion-webs`, `iagestion-contable`, `optica-gestion`) tienen que publicar en @ia.gestion, que es de otra cuenta de Google. Las de Display Ads (`displayads*`) publican en @display-ads.

## Solución
- **Registro de canales:**
  - Los canales viven en settings: `youtube.channels` (`id`, `title`, `handle`, `thumbnailUrl`, `connectedAt`) y `youtube.defaultChannelId`.
  - Cada canal guarda su propio refresh token en `youtube-oauth-refresh-token:<channelId>`.
  - El cliente OAuth de Google es uno solo para todos.
  - El OAuth usa `prompt=select_account consent` y agrega el canal al volver.
  - Si un canal devuelve `invalid_grant`, se olvida solo ese canal.
- **Migración transparente:**
  - El canal único que ya estaba pasa a ser el primero del registro y el canal por defecto.
  - Se copia su token al secreto por canal y se completa su handle.
  - Las publicaciones y los ítems de cola viejos quedan con ese `channel_id`.
  - Las claves viejas no se borran, porque la app instalada 0.5.1 comparte la base y el llavero.
- **Canal destino:** se resuelve en este orden.
  1. El canal elegido en el pedido.
  2. El canal elegido para el video (`youtube.projectChannels`).
  3. El canal de la marca: campo nuevo `publish.youtube.channel` del manifiesto, un id `UC…` o un handle `@…`.
  4. El canal por defecto, solo si hay un único canal conectado.

  Si hay varios canales y no se puede decidir, falla con `YOUTUBE_CHANNEL_NOT_RESOLVED`. Si la marca apunta a un canal sin conectar, falla con `YOUTUBE_CHANNEL_NOT_CONNECTED`.
- **Base y cola:**
  - La migración 10 agrega `channel_id` a `publish_queue` y a `publications`.
  - La cola aplica la pausa y el límite diario de cada canal (`youtube.queue.channels`). Si un canal no tiene los suyos, usa los globales.
  - La lista general es una por canal (`youtube.generalPlaylists`).
  - Las listas y la subida usan el token del canal destino.
- **API:**
  - Endpoints nuevos: `GET /integrations/youtube/channels`, `DELETE /integrations/youtube/channels/:channelId`, `PUT /integrations/youtube/channels/:channelId/default` y `GET|PUT /projects/:slug/publish/youtube/channel`.
  - Publicar, la cola y las publicaciones devuelven el canal y aceptan `channelId`.
- **MCP:**
  - `list_publications` muestra el canal y acepta el filtro `channel`.
  - `draft_publication` muestra el canal destino, o el motivo por el que no se puede decidir.
  - `queue_publication` acepta `channel` y sigue pidiendo el «sí» citado del usuario.
- **Skill `video-maker`:** sección nueva «Publishing on YouTube».
- **Web:**
  - Configuración › YouTube lista los canales con «Conectar otro canal», «Usar por defecto» y «Desconectar».
  - El diálogo de publicar trae un selector de canal: arranca en el canal resuelto y muestra el error cuando no se puede decidir.
  - La cola y las publicaciones muestran el canal de cada ítem.
