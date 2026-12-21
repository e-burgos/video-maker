# FIX-e-burgos-164 — Fundir la marca iagestion-webs en iagestion

| Campo | Valor |
| --- | --- |
| **Tipo** | IMPROVEMENT |
| **Fecha** | 2026-12-21 |
| **Estado** | implemented |

## Problema
La línea «IA Gestión Webs» pasó a llamarse «IA Gestión» (eslogan «Tu negocio, conectado.», bajada «La IA prepara, vos decidís»), con rutas sin `/webs` y violeta como color propio.

## Solución
- `brands/iagestion/brand.json`: tagline, url, paleta violeta (`#A78BFA` / `#7C3AED`), footer de YouTube sin «Webs», tags de la marca webs y bloque `social` (planLabel «IA Gestión», utm content `iagestion`, objetivos semanales).
- `brands/iagestion-webs/brand.json`: alias con el mismo contenido visible; sólo conserva su `id` (y su logo/isotipo). El esquema no tiene campo de alias, por eso se repite el contenido.
- Logos (`iag-logo`, `iag-webs-logo`, `logo`, `logo-dark`, `og-logo`, `og-logo-light`) reemplazados por los SVG finales con la bajada «TU NEGOCIO, CONECTADO»; `logo.svg`/`og-logo-light.svg` con texto oscuro, el resto con texto claro. De paso salen los `logo*.svg` viejos, que eran de Display Ads y de Óptica Gestión.
- Preview de `iagestion-webs` borrada: se regenera sola al abrir la marca.

## Archivos
`brands/` está en `.gitignore` (biblioteca local del dev): los cambios no viajan en el commit. Este commit sólo registra el fix. Se registró primero como FIX-e-burgos-163 en la rama `claude/marca-iagestion-unica-1b9491`; se renumeró al integrarlo en main porque ese id ya era de otro fix.
