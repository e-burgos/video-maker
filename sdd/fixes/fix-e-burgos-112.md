# FIX-e-burgos-112 — Objetos en 3D para las escenas de red de locales

| Campo | Valor |
| --- | --- |
| **Tipo** | IMPROVEMENT |
| **Fecha** | 2026-12-14 |
| **Estado** | implemented |

## Problema
Las escenas de red de locales (FIX-e-burgos-110/111) eran planas: la notebook, el muro de pantallas, el celular y el mapa no tenían volumen.

## Solución
Los objetos pasan a 3D con CSS (perspectiva, espesor y giros que se asientan casi de frente para que el texto se lea): notebook que se abre, pared de monitores, celular con cuerpo y mapa inclinado con pines de pie y central con volumen. Títulos, listas y transiciones siguen planos.

## Archivos
- libs/motion-graphics/src/scenes/store-network-animations.ts
- libs/motion-graphics/assets/runtime/motion-runtime.js, scenes.css
