# FIX-e-burgos-107 — Mis videos como tabla

| Campo | Valor |
| --- | --- |
| **Tipo** | IMPROVEMENT |
| **Fecha** | 2026-12-14 |
| **Estado** | implemented |

## Problema
«Mis videos» muestra carpetas y categorías como acordeones con tarjetas grandes: con más de cien videos no se encuentra nada y para ver un video hay que entrar al proyecto.

## Solución
- Inicio: DataTable de carpetas (carpeta, categorías, videos, última actualización, menú) más la fila «Sin carpeta»; la búsqueda de videos muestra la tabla de videos coincidentes.
- `/folders/:id`: DataTable de los videos de la carpeta con chips de categoría, archivados, y acciones Reproducir (modal con el render terminado), Abrir y el menú de siempre.
