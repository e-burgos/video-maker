# FIX-e-burgos-101 — Cada video nace en una carpeta y una categoría

| Campo | Valor |
| --- | --- |
| **Tipo** | IMPROVEMENT |
| **Fecha** | 2026-12-14 |
| **Estado** | implemented |

## Problema
La organización carpeta → categoría existía en la API y en la web, pero crear un video no pedía ubicación: ni `POST /projects`, ni `create_project` del MCP, ni la skill. Quedaban unos 24 de 120 videos sueltos en «sin categoría».

## Solución
- API: `POST /projects` y `PUT /projects/:slug/placement` aceptan `folder` y `category` por id o nombre (se crean si faltan, sin distinguir mayúsculas ni tildes). `GET /projects` devuelve `folder` y `category` de cada video.
- MCP: `create_project` exige `folder` y `category`; nuevas `list_folders` y `place_project`.
- Skill `video-maker`: la ubicación se decide y se aprueba antes de crear el proyecto.
- Web: el formulario de nuevo video pide carpeta y categoría.
