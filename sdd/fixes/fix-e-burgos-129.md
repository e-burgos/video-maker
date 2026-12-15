# FIX-e-burgos-129 — Agenda y cuentas de redes en Configuración

| Campo | Valor |
| --- | --- |
| **Tipo** | IMPROVEMENT |
| **Fecha** | 2026-12-15 |
| **Estado** | implemented |

## Problema
Salida repetía lo que ya da cada proyecto (piezas, calendario) y las cuentas de redes quedaban escondidas en el planificador.

## Solución
- Salida tiene una sola entrada, **Agenda** (`/agenda`): pestañas Calendario (todos los proyectos, buscador de proyecto, filtro «Todas las marcas») y Cola de YouTube.
- Cuentas de redes en **Configuración → Redes sociales**; el planificador ya no tiene pestaña de conexiones.
- `/publish-queue` → `/agenda?tab=youtube`, `/social/planner` → `/agenda`, `/social` → Proyectos.
- El buscador muestra la selección como placeholder, así escribir arranca una búsqueda nueva.
- Datos: se desvinculó la marca integrada oculta `displayads` de las cuentas de Display Ads.

## Verificación
Suite web en verde salvo el de categorías de folder-page (falla solo con la suite completa). Probado en vivo: Agenda con todos los proyectos y filtrada por Óptica Gestión, Cola de YouTube y Configuración → Redes sociales.
