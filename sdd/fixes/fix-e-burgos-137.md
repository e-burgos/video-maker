# FIX-e-burgos-137 — Comando plugin:sync que reconstruye el MCP, sube la versión y actualiza el plugin en todas sus instalaciones

## Problema

Claude Code copia el plugin y solo lo renueva cuando cambia la versión: un cambio de skills sin subir el número no llega a ninguna sesión. pnpm plugin:sync reconstruye el MCP, sube el parche en plugin.json y marketplace.json y corre claude plugin update en el scope user y en cada proyecto que lo tiene instalado.

## Solución aplicada

### Archivos modificados

- `sdd/dual-harness/project.md`
- `.claude-plugin/marketplace.json`
- `libs/producer-tools/npm/package.json`
- `package.json`
- `plugins/video-maker/.claude-plugin/plugin.json`
- `tools/plugin-references/project.json`
- `tools/plugin-references/src/sync-local-plugin.spec.ts`
- `tools/plugin-references/src/sync-local-plugin.ts`
