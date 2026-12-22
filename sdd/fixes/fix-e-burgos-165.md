# FIX-e-burgos-165 — Versión de escritorio 0.6.0: Video 3D, redes, Gemini y montaje de footage

## Problema

La última versión publicada era la 0.5.1 (2026-11-16). La 0.5.2 se armó el 2026-12-14 pero nunca se subió, y desde entonces entraron los FIX-e-burgos-106 a 164: modo Video 3D, piezas y planificador de redes, Gemini, mezcla en tres canales y el montaje de footage del FIX-163. Quien instala la app no los tenía.

## Solución aplicada

Versión 0.6.0 con la sección del CHANGELOG que absorbe la 0.5.2 (nunca publicada) y suma lo nuevo. `pnpm desktop:release` en dry-run armó el dmg (265,9 MiB LZMA, sha256 44aa0006…90d1); se probó la app empaquetada con datos aparte (todas las entradas del menú cargan, Acerca de dice 0.6.0, sin errores de consola) y se subieron los dos dmg y `latest.json` a R2 con wrangler. Wrangler 4 pide Node ≥ 22.19: se usó el Node 24 de nvm. La descarga pública devuelve el mismo sha256.

### Archivos modificados

- `apps/desktop/CHANGELOG.md`
- `apps/desktop/package.json`
