# FIX-e-burgos-108 — Borrar un video sin carpeta en disco

| Campo | Valor |
| --- | --- |
| **Tipo** | BUGFIX |
| **Fecha** | 2026-12-14 |
| **Estado** | implemented |

## Problema
Si la carpeta de un video desaparecía de `media/` pero el proyecto seguía en la base, `DELETE /projects/:slug` respondía PROJECT_NOT_FOUND y la ubicación (por ejemplo, archivado) quedaba para siempre en la organización.

## Solución
Ese caso borra el registro y su ubicación y responde `deleted: true`. Verificado en vivo con el proyecto huérfano `motion`.
