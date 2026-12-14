# FIX-e-burgos-109 — El reproductor de la tabla se cerraba solo

| Campo | Valor |
| --- | --- |
| **Tipo** | BUGFIX |
| **Fecha** | 2026-12-14 |
| **Estado** | implemented |

## Problema
La página de carpeta recarga videos y organización cada 20 s y al volver al foco. Las columnas del DataTable se recreaban con cada recarga (dependían del array de carpetas), la tabla rearmaba las filas y se desmontaban el reproductor y los modales abiertos desde la fila: el video se cortaba a la mitad.

## Solución
Las columnas dependen solo de idioma y vista; carpetas y recarga llegan a la celda de acciones por contexto. Reproducido en vivo (corte a los 17 s) y verificado después (más de 50 s sin corte, con dos recargas). Spec de regresión en folder-page.spec.tsx que falla sin el arreglo.
