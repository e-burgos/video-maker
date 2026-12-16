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
- **Commits solo locales:** sin push ni PR hasta que el dev lo ordene.

## Plugin y MCP siempre al día con el studio

Claude Code usa el plugin `video-maker@video-maker` instalado **desde este repo** (marketplace local), y su
MCP corre el **build local** (`VIDEO_MAKER_MCP_PACKAGE` apunta a `dist/packages/video-maker-mcp`). Cuando
un cambio del studio suma, cambia o quita algo que una sesión necesita saber o usar, en el **mismo fix**:

- **Herramientas MCP** (`libs/producer-tools`): `pnpm nx run producer-tools:pack-mcp`.
- **Skills, guías y referencias** (`plugins/video-maker/skills/`): actualizar el texto. Las referencias
  generadas se regeneran con su script y `pnpm nx test plugin-references` tiene que dar verde.
- Después, `claude plugin update video-maker@video-maker` y reconectar el MCP (`/mcp`) para que la sesión
  tome la versión nueva.
- **Lo aprendido produciendo videos** (criterio de prompts, composición, sonido, cierres) va a las skills del
  plugin, no solo a la memoria de una sesión: una sesión nueva arranca leyendo las skills.
- **Lo aprendido desarrollando el studio** va a `sdd/memory/` y al contexto del módulo.
