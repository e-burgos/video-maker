# FIX-e-burgos-156 — La vitrina 3D encuadra según la cantidad de celulares

## Problema

En el reel «Nuestras webs» la vitrina 3D usaba un mismo encuadre para 2, 3 o 4 celulares: con dos se veían chicos y lejos. Además, cada celular quedaba al final de la página después de su turno, en el pie o en una zona en blanco.

## Solución aplicada

`buildVitrina` ahora calcula el encuadre según la cantidad de celulares (`0.22 + n × 0.14`) y los celulares son un poco más altos. Al terminar su turno, cada celular vuelve a la portada, salvo el último. Se verificó en el render del reel (39,7 s).

## Solución aplicada

### Archivos modificados

- `libs/motion-graphics/assets/runtime/world3d-sitios.js`
