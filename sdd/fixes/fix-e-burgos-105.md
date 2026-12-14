# FIX-e-burgos-105 — Firma y tags de YouTube desde la marca

| Campo | Valor |
| --- | --- |
| **Tipo** | IMPROVEMENT |
| **Fecha** | 2026-12-14 |
| **Estado** | implemented |

## Problema
El borrador de YouTube solo tomaba de la marca la URL; la firma, los links de cada línea y los tags fijos había que escribirlos en cada publicación.

## Solución
`publish.youtube.descriptionFooter` se agrega una vez al final de la descripción (antes de los créditos de música) y `publish.youtube.tags` va primero en los tags del borrador, sin duplicados. Pendiente: categoría por marca y miniatura generada con los tokens de la marca.
