# Cómo funciona Video Maker Studio

Estado al 2026-12-16 (rama `fix-e-burgos-098-animaciones-hdmi`, kit SDD 0.25.0). Relevado en el código; cada
afirmación sale de un archivo del repo. Vocabulario: en la API un **project** es un video; en la UI un
**proyecto** es una **folder** (carpeta con categorías y marcas).

## 1. Qué es y cómo corre

Un estudio local que produce videos y piezas para redes con IA, y planifica su publicación.

| Pieza | Qué es |
| --- | --- |
| `apps/render-api` | Servicio HTTP local con todo el motor: proyectos, jobs, montaje, voz, productores, Gemini, redes, YouTube. Sin prefijo `/api`. |
| `apps/web` | Studio en React 19 + Vite + tucu-ui. Habla con la API por el proxy `/api`. |
| `apps/desktop` | App Electron (dmg arm64 sin firma) que empaqueta web, API, MCP, Remotion y binarios. Se distribuye en video.estebanburgos.com.ar. |
| `apps/motion-editor` | Editor visual de timelines animados (`pnpm motion-editor`). |
| `apps/docs-site` | Web pública estática (Cloudflare Pages). |
| `libs/timeline-core` | Contratos Zod: timeline, EDL, storyboard, voz, formatos y zonas seguras. |
| `libs/media-local` | ffmpeg, ffprobe, whisper-cli, TTS y mezcla de audio. |
| `libs/composition-remotion` | Composición y render Remotion de un timeline. |
| `libs/auto-montage` | Ingesta, palabras clave, B-roll y montaje automático. |
| `libs/motion-graphics` | Motor de escenas animadas y 3D, kits de marca y su manifiesto (`brand.json`). |
| `libs/local-store` | SQLite con drizzle: proyectos, carpetas, jobs, publicaciones, redes, settings. |
| `libs/studio-capabilities` | Descripción del catálogo del motor (`GET /capabilities`). |
| `libs/producer-tools` | Herramientas de los productores y el servidor MCP (interno y externo). |
| `tools/render-cli`, `tools/motion-studio` | CLIs headless. |
| `tools/plugin-references` | Genera las referencias del plugin desde los schemas. |
| `plugins/video-maker` | Plugin de Claude Code con skills y el MCP externo. |

**Arranque local:** `pnpm studio` (`scripts/start-studio.mjs`) levanta la API en `127.0.0.1:4399` y la web en
el `WEB_PORT` del `.env` (4200 en esta máquina; sin `.env` el script usa 4207), y espera `/health`.
`studio:api`, `studio:web` y `studio:stop` hacen cada parte. La app de escritorio y `pnpm studio` usan la misma
base: nunca correr las dos a la vez.

**Datos:**
- Videos: `media/<slug>/` con `raw/{aroll,broll,images,audio,voice,logo,reference}`, `work/` y `out/`.
- Base: `media/.studio/studio.db` (SQLite). Settings en la tabla `settings`.
- Secretos: Keychain de macOS, servicio «Video Maker» (`openrouter`, `elevenlabs`, `gemini-api-key`).
- Marcas del usuario: `brands/<id>/brand.json` (fuera de git); las integradas en
  `libs/motion-graphics/assets/brands`, que se pueden ocultar.
- Chats de piezas: `media/social/producer/<folderId>.json`. Piezas renderizadas: `media/social/<pieceId>/`.
- Acceso: token opcional `RENDER_API_ACCESS_TOKEN` (cookie `vm_session`, header `x-studio-token`). La API
  escribe `~/.video-maker/studio.dev.json` (o `studio.desktop.json`) para que el MCP externo la encuentre.

**Páginas del studio:** `/` carpetas y videos · `/folders/:id` una carpeta · `/producer` elegir video ·
`/projects/:slug` workspace y chat del productor (más `library`, `storyboard`, `voice`, `preview`, `motion`) ·
`/pieces` productor de piezas · `/agenda` calendario de redes y cola de YouTube · `/brands` y `/brands/:id` ·
`/settings` (productor, voz, Gemini, YouTube, redes, agentes, apariencia) · `/learn` · `/about`.

## 2. Modelos y motores

| Uso | Motor | Modelos | Dónde se configura |
| --- | --- | --- | --- |
| Chat del productor de videos | CLI de Claude con la suscripción (`claude-cli`) u OpenRouter con AI SDK (`openrouter`) | Claude: `sonnet`, `fable`, `opus`, `haiku` (default del `.env`: `opus`). OpenRouter: recomendados `deepseek/deepseek-v4.1-flash` (barato) y `anthropic/claude-haiku-4.5`, más el catálogo en vivo | Configuración › Productor (`producer.engine`, `producer.model.*`). Gemini **no** es motor de este chat. |
| Generación de storyboards (motion/3D) | El mismo motor efectivo, en un pedido único | Alias del productor | Igual que arriba |
| Chat del productor de piezas | Claude CLI o Gemini por la consola `agy` (ACP) con la suscripción de Google | Claude: los alias de arriba. Gemini: los que lista `agy models` (hoy Gemini 4 Neon High y Medium) | Selector del chat de `/pieces` |
| Fotos para piezas | API de Gemini (`imageEngine: api`) o generador nativo de `agy` con la suscripción (`subscription`) | `gemini-nano-banana-3` (default), `gemini-3-pro-image`, `gemini-3.1-flash-lite-image` | Configuración › Gemini |
| Tomas de video generativas | Solo API de Gemini (la suscripción de `agy` no trae herramienta de video) | `gemini-omni-1.2-flash`, clips de 3 a 15 s, 9:16 o 16:9 | Configuración › Gemini |
| Voz | Local: sherpa-onnx con voces `vits-piper` (p. ej. `es_AR-daniela-high`). Paga: ElevenLabs `eleven_v4` | Malena es la voz ElevenLabs por defecto | Configuración › Voz |
| Transcripción | whisper.cpp local (`ggml-large-v3-turbo-q5_0`) | — | `.env` (`WHISPER_MODEL_PATH`) |
| Música y media libre | Openverse y Wikimedia Commons (música); Commons y NASA (imágenes y video); banco por marca | — | — |
| Render | Remotion 4 con Chrome headless, HyperFrames, ffmpeg | — | — |

**Precios de Gemini por API** (`apps/render-api/src/gemini/gemini-catalog.ts`): fotos 1K a US$ 0,0336 y 2K a US$ 0,0504 (Nano
Banana 3 y Lite) o US$ 0,134 (Pro); video a US$ 0,023/s en 360p, 0,07/s en 720p y 0,104/s en 1080p. Tope
diario configurable (default US$ 5) en `gemini.config`; lo gastado del día en `gemini.spend` (solo el día, sin
historial). El saldo real de la clave solo se ve en Google AI Studio.
Una foto puede llevar hasta 4 imágenes de referencia (`referenceImages` en `generate_piece_photo`), por ejemplo
las fotos reales del producto que tiene que salir igual.

## 3. Cómo se hace un video

### Modos de proyecto (`libs/local-store/src/schema/project-mode.ts`)

| Modo | Material | Pipeline | Salida |
| --- | --- | --- | --- |
| `footage` | Grabaciones propias (A-roll, B-roll, voz, logo); referencia de ritmo opcional en `raw/reference/` | Timeline: voz → montaje → render | mp4 en `out/` |
| `motion` | Imágenes y kit de marca (marca obligatoria) | Brief → storyboard → video, con escenas del catálogo | Video animado |
| `3d` | Igual que motion; escenas `world3d`, `brand-reveal` y `cta` con three.js | Igual que motion | Video 3D |
| `generative` | Tomas realistas generadas con Gemini, que caen en `raw/broll/gemini-*.mp4` | Timeline, como footage | mp4 en `out/` |

En `footage`, el montaje (`libs/auto-montage`) decide así:

- **Logo:** usa el logo subido al proyecto (cualquiera de `raw/logo` que no sea `brand-<id>`) antes que el de la marca.
- **Lo editado a mano se conserva** al rehacer el montaje: logo, marca de agua quitada, entrada y cierre.
- **Música:** si `raw/audio` está vacío, copia el tema del banco de la marca (o del que hereda con `musicFrom`) usado hace más tiempo, sin tomar música local no publicable, y registra el crédito (`apps/render-api/src/music/provision-montage-music.ts`).
- **`patch_timeline`:** acepta cualquier logo ya subido al proyecto.
- **Tomas nuevas:** `upload_asset` con `replace: true` reemplaza una toma y deja la vieja en `work/replaced/`.

### El chat del productor (`apps/render-api/src/producer/run-producer-turn.ts`)

Cada turno reserva el turno, guarda el mensaje, arma el contexto (material, guion, modo, marca) y el prompt de
`libs/producer-tools/src/prompt/build-producer-prompt.ts`, y lanza Claude CLI (sin shell, solo el MCP `studio`)
u OpenRouter. El prompt fija seis pasos: inventario, propuesta, acuerdo, producción, verificación y entrega.

**Las 35 herramientas del productor** (`libs/producer-tools/src/contract/tool-names.ts`):
- Lectura: `get_project_overview`, `probe_media`, `extract_frames`, `view_images`, `list_voices`,
  `read_project_text`, `get_reference_brief`.
- Archivos: `write_project_text`, `copy_asset`.
- Jobs: `start_job`, `wait_for_job`, `cancel_job` (kinds: `voice`, `montage`, `render`, `photo-aroll`,
  `reference`, `motion` con fase `storyboard`, `video` o `all`).
- Timeline: `get_timeline`, `put_timeline`, `patch_timeline`.
- Material libre: `search_free_music`, `import_music`, `search_free_media`, `import_media`.
- Motion: `get_motion_brands`, `read_motion_brief`, `write_motion_brief`, `read_motion_storyboard`,
  `write_motion_storyboard`; voz: `set_voice_direction`.
- Revisión y propuesta: `review_material`, `propose_production`, `approve_production`, `get_render_review`,
  `record_visual_review`.
- YouTube: `draft_publication`, `list_publications`, `queue_publication`.
- Generativo: `quote_generative_shots`, `generate_generative_shot`.

**Compuertas:**
- `propose_production` exige haber mirado todo el material (`review_material`); guarda 2 o 3 conceptos y el
  studio calcula tiempo y costo.
- Un render completo (no muestra) falla con `PROPOSAL_NOT_APPROVED` hasta que el usuario aprueba un concepto en
  la tarjeta o en el chat (`approve_production` con su sí citado). La compuerta vive en la herramienta
  `start_job` del productor.
- Después de cada render completo corre solo un job `review` (loudness, margen voz/música, hallazgos); el
  productor tiene que mirar todos los cuadros y registrar `record_visual_review`.

**Motion y 3D:** brief (`write_motion_brief`: marca, título, formato 16:9 o 9:16, objetivo, audiencia, guion,
música, imágenes con caption) → `start_job motion/storyboard` (6 a 12 escenas) → el usuario aprueba el
storyboard → `motion/video` (voz, plan, composición, render). Los ajustes se hacen editando el storyboard y
corriendo solo `video`, que re-locuta solo las escenas cambiadas.

**Recetas de footage:** tutorial 16:9 (voz Daniela, preset `educational`, subtítulos `subtle-lower`), tutorial
vertical (`shorts-9x16`) y aviso de producto (guion de 4 a 8 líneas, fotos a A-roll con `photo-aroll`,
`bold-impact`).

**Formatos de video** (`libs/timeline-core/src/format/format.ts`): `reels-9x16`, `tiktok-9x16`, `shorts-9x16`,
`story-9x16` (1080×1920; story con más margen), `youtube-16x9` (1920×1080), `linkedin-1x1` (1080×1080) y
`linkedin-4x5` (1080×1350), todos a 30 fps.

### Modo generativo, paso a paso

1. El productor escribe el guion y lo parte en tomas de 3 a 15 s, sin texto ni logos dentro de la imagen.
2. `quote_generative_shots` cotiza todas (de 1 a 20) sin gastar: precio por toma, total, gastado hoy, tope y
   saldo del día. Sugiere 720p.
3. El usuario tiene que decir sí **al monto**. El servidor rechaza con `GEMINI_COST_NOT_CONFIRMED` si no hay
   cotización, si el sí es anterior a ella, si no se cita el mensaje entero, si el mensaje no afirma o solo pide
   cotizar, o si lo pedido supera lo cotizado. `GEMINI_BUDGET_EXCEEDED` si pasa el tope del día.
4. `generate_generative_shot` genera de a una y dice cuánto gastó. Desde el panel del studio el botón muestra el
   costo y aprueba sin cita. Desde un cliente externo (Claude Desktop, otra sesión de Claude Code) el MCP marca el
   pedido como `approvedIn: external`: el servidor no puede leer ese chat, así que exige una cotización del proyecto
   de la última hora, un sí que afirme (no un pedido de cotizar) y que lo pedido no pase lo cotizado ni el tope.
5. Revisa cada toma con `extract_frames` y pregunta antes de pagar para rehacer.
6. Arma el video como footage: voz, timeline, marca, render y revisión.

### Publicación de videos

YouTube es la única red con publicación automática. `draft_publication` arma título, descripción y tags sin
publicar; `queue_publication` encola con el sí del usuario citado. La cola arranca pausada, corre cada 60 s,
respeta un límite diario por canal (default 10, máximo 500; si YouTube o Google cortan antes, reintenta cada hora) y nunca publica muestras. El canal sale de la marca
(`publish.youtube.channel`) o del proyecto. Canales hoy: @display-ads y @ia.gestion.

## 4. Cómo se hace una pieza para redes

### Formatos (`apps/render-api/src/social/social-formats.ts`)

Posts: `instagram-feed` (1080×1350), `instagram-carousel` (2 a 10 láminas), `instagram-story` (1080×1920, sin
caption), `facebook-feed`, `facebook-carousel`, `facebook-story`, `linkedin-image` (1200×1200, ≤300 KB) y
`linkedin-document` (2 a 20 páginas, PDF). Identidad: perfiles, portadas, banners, `instagram-reel-cover`,
`whatsapp-status`, `whatsapp-profile`, `google-business-post`, `google-business-cover`, `youtube-thumbnail`,
`youtube-banner` y `youtube-community`. Cada formato fija láminas, largo del caption y cantidad de hashtags.

### El chat de piezas (`apps/render-api/src/piece-producer/*`, página `/pieces`)

- Se elige el modelo en el chat: si empieza con `gemini-` corre Gemini por `agy`; si no, Claude CLI. Las dos
  sesiones se guardan aparte; al cambiar de modelo, el nuevo recibe los turnos que respondió el otro desde su
  marca `caughtUpAt`.
- Flujo del prompt (`build-piece-producer-prompt.ts`): entender el pedido → proponer en el chat (formato, hook,
  texto por lámina, caption, hashtags) y esperar el OK → `create_social_piece` + `render_social_piece` y mirar
  cada imagen → pedir aprobación (`approve_social_piece` con el sí citado) → agendar solo si se pide.
- Reglas: arrancar por el dolor del público, una idea por lámina, la última es el llamado a la acción, zonas
  seguras, cero precios, cero pruebas gratis y cero montos de descuento. Excepción por marca: `social.closingOffer`
  (Display Ads: «Primer mes gratis») y `social.closingContact` (Display Ads: «WhatsApp 11 3802-5216 ·
  displayads.com.ar»), solo en la lámina final y al final del caption.
- Con Gemini, cada turno retomado repite las reglas y las marcas (`pieceTurnReminder`).
- Fotos: por API la foto se cotiza (`US$ 0,034`) y necesita el sí al monto; con suscripción usa la cuota del plan.
  Las fotos nunca llevan texto: el texto va en los campos de la lámina.

### Render y estados

- Cada lámina es HTML (`template` con layouts cover/statement/list/cta, `html` libre o `image` con texto
  superpuesto) capturado con Chrome headless; detecta texto desbordado y comprime a JPG hasta el peso del
  formato. LinkedIn documento sale como PDF.
- Estados de una pieza: `draft` → `in-review` (renderizada) → `approved`. Editarla quita la aprobación.

## 5. Conexión con las redes

- **No hay publicación automática en Instagram, Facebook, LinkedIn, WhatsApp ni Google Business.** El studio
  no guarda contraseñas ni tokens de esas redes.
- **Conexiones** (`social-connections-service.ts`): una por cuenta, con método `business-suite` (Instagram y
  Facebook), `linkedin-page` o `linkedin-profile`, `whatsapp-business`, `google-business-profile` o
  `youtube-channel`. Se vinculan a las marcas con `link_brand_social`.
- **Agenda** (`/agenda`): cada ítem (pieza o video) pasa por `planned` → `scheduled` → `published` o
  `cancelled`. El **handoff** entrega URL de la red, cuenta, fecha en hora de Buenos Aires, caption con hashtags,
  primer comentario y archivos. La carga la hace el usuario o un agente con Claude in Chrome (skill
  `video-maker-social`), nunca con «Publicar ahora». Después: `confirm_social_scheduled` y, ya publicado, el
  estado `published` con la URL.
- **YouTube** sí publica por OAuth (ver sección 3).
- Metricool y Ayrshare no están integrados en el código.

## 6. El MCP externo y el plugin

- Servidor: `libs/producer-tools/src/mcp/main.ts`, paquete npm `@e-burgos/video-maker-mcp` (bin
  `video-maker-mcp`). Encuentra el studio por `--api-url`, `VIDEO_MAKER_API_URL` o el archivo de descubrimiento.
- En el repo expone 62 herramientas: 14 propias (`describe_studio`, `studio_status`, `get_capabilities`,
  proyectos, carpetas, subidas, marcas), 15 de redes, 32 del productor y `generate_generative_shot` con la
  aprobación externa. Quedan afuera `queue_publication` y `draft_publication`. Recurso:
  `video-maker://studio-guide`.
- Gastos desde afuera: fotos y tomas viajan con `approvedIn: external` solo cuando el MCP no lo lanzó el studio
  (sin `--model`); el productor de piezas del studio sigue validando contra su chat.
- Plugin: skills `video-maker`, `video-maker-brand`, `video-maker-motion-brief`, `video-maker-3d`,
  `video-maker-screen-capture`, `video-maker-raw-material` y `video-maker-social`.
- Versión del repo: 0.2.0. El paquete publicado en npm sigue en 0.1.0 hasta que el dev lo publique.
