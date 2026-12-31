# Reglas propias de este repo

> Las carga `CLAUDE.md` (y `AGENTS.md` pide leerlas). Valen por encima de lo genérico del kit.

## Cambios de la plataforma: siempre IMPROVEMENT, en local y en tiempo real

El dev es el único que trabaja este proyecto y lo usa siempre en local; lo publica solo para amigos.

- **Todo cambio del studio** (apps, libs, MCP, plugin, skills) se hace como **fix registrado**: `IMPROVEMENT`
  para lo nuevo y `BUGFIX` para lo roto. Nunca se abre una spec ni un ciclo.
  1. `pnpm sdd:fix - "<título>" --type IMPROVEMENT --severity <nivel> --author e-burgos`
  2. Código sin comentarios, con su test.
  3. Commit local.
  4. `pnpm sdd:fix close <id> --commit <sha> …`
  5. Fragmento de contexto en `sdd/context/<tipo>/<módulo>/updates/` y entrada del journal si hubo
     lección real.
- **Se prueba en el momento** sobre el studio local (`pnpm studio`) y el video en curso; el dev revisa
  en vivo. La API corre desde el código sin recarga: un cambio en `apps/render-api` o `libs/media-local`
  pide reiniciar el studio (antes verificar que no haya renders corriendo). `libs/composition-remotion`
  entra sola en el próximo render.
- **Toda prueba va con la marca Café Aroma** (`cafe-aroma`) en la carpeta **Pruebas** (`demos`), nunca con una marca
  real. Ni la marca ni la carpeta se borran, aunque la carpeta esté vacía.
- **Commits solo locales:** sin push ni PR hasta que el dev lo ordene.

## Plugin y MCP siempre al día con el studio

Claude Code usa el plugin `video-maker@video-maker` instalado **desde este repo** (marketplace local, también
en el `.claude/settings.local.json` de cada proyecto que lo declara), y su MCP corre el **build local** (`VIDEO_MAKER_MCP_PACKAGE` apunta a `dist/packages/video-maker-mcp`). Cuando
un cambio del studio suma, cambia o quita algo que una sesión necesita saber o usar, en el **mismo fix**:

- Actualizar las skills, guías y referencias en `plugins/video-maker/skills/` (las referencias generadas se
  regeneran con su script y `pnpm nx test plugin-references` tiene que dar verde).
- Correr **`pnpm plugin:sync`**: reconstruye el MCP, sube el parche de la versión (paquete del MCP, plugin y
  marketplace a la vez) y corre `claude plugin update` en el scope user y en cada proyecto que tiene el plugin
  (display-ads, opticagestion, next-cv…). Claude Code guarda una copia del plugin y solo la renueva cuando
  cambia la versión: sin este paso ninguna sesión ve el cambio.
- Después, reiniciar las sesiones abiertas o reconectar el MCP (`/mcp`).
- **Lo aprendido produciendo videos** (criterio de prompts, composición, sonido, cierres) va a las skills del
  plugin, no solo a la memoria de una sesión: una sesión nueva arranca leyendo las skills.
- **Lo aprendido desarrollando el studio** va a `sdd/memory/` y al contexto del módulo.

## Imágenes y tomas con IA: Google Flow primero

- Mientras la cuenta de Flow tenga puntos, toda imagen o toma de video con IA se genera ahí (desde el Chrome del
  dev), no con una API paga (`generate_piece_photo`, `generate_generative_shot`).
- Las imágenes cuestan 0 puntos y el video, 3 puntos por segundo: antes de una tanda de video, mirar el saldo.
- Si los puntos no alcanzan, frenar y avisar: el dev cambia de cuenta. Nunca comprar puntos ni cambiar de cuenta por él.

## Espacio del artefacto del plan de ventas

- El artefacto tiene un tope de 1.074 MB y 5.000 archivos. Después de cada carga se mide (`list_assets` → `usage`) y se
  le informa el número al dev; al llegar a la mitad, se frena y se avisa.
- La página sí puede reproducir videos de YouTube (solo con `www.youtube-nocookie.com/embed/<id>`), Vimeo, Loom y Google
  Drive (`drive.google.com/file/d/<id>/preview`), dentro de un marco. Probado el 2026-12-30. No ocupan espacio.
- Instagram y las imágenes sueltas de otros sitios quedan bloqueadas: la portada va en el artefacto y la red, como enlace.
- Un video privado o programado de YouTube no se ve hasta que sale; uno privado de Drive pide permitir cookies.
- **Regla general para toda marca con plan en un artefacto** (también las que se sumen, como Esteban Burgos): el detalle está en
  `plugins/video-maker/skills/video-maker-social/references/plan-in-artifact.md`.
- **Todo lo planificado va comprimido al artefacto** (decisión del dev, 2026-12-31): es solo una vista previa. Los videos van
  como copia liviana de 1 a 3 MB (540 px de ancho, H.264 con crf 29, audio de 64 kb/s) con su portada; las imágenes, optimizadas.
  YouTube queda para publicar. Objetivo: 150 MB por mes entre todas las marcas; máximo, 250 MB.
- **Limpieza por antigüedad:** pasado un trimestre, al empezar cada mes se borran los archivos del mes más viejo (a principios de
  abril, los de diciembre). Siempre con la lista a la vista y el sí del dev, porque no se deshace.
- **Borrado bloqueado en el plan de ventas** (probado el 2026-12-31): `delete_asset` lo rechaza porque no puede confirmar que nadie
  más tenga acceso al artefacto, que tiene invitados. Quedaron 5 copias viejas de reels (29,5 MB). Antes de la limpieza de abril,
  volver a probar; si sigue igual, avisar al dev. Mientras tanto, no subir copias de más: 139,8 MB y 264 archivos ese día.
- **La ficha no se borra: quedan los enlaces.** Antes de borrar los archivos de una pieza se comprueba que tenga el enlace de lo
  publicado: `pub` (y las demás redes en `nota`) para carruseles, posts y reels, e `y` (id de YouTube) en el adjunto de video. En su
  lugar queda un adjunto con el enlace (`u`) y la portada (`p`). La ficha muestra «Ver publicación» con cada red. Las historias no
  tienen enlace: duran 24 horas. Por eso, al publicar una pieza se carga su enlace en el mismo momento.
