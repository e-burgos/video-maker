# FIX-e-burgos-106 — Motion graphics en 3D

| Campo | Valor |
| --- | --- |
| **Tipo** | IMPROVEMENT |
| **Fecha** | 2026-12-14 |
| **Estado** | implemented |

## Problema
El motor de motion graphics es plano: ninguna escena tiene profundidad, cámara, transiciones 3D ni objetos con volumen. Lo único 3D eran tres animaciones puntuales.

## Solución
Tres capas, activas en todo video salvo `depth: false`:
1. Escenario y cámara: cada escena va en un escenario con perspectiva; el texto y el visual quedan en planos distintos y la cámara (`camera`: orbit, dolly o still; el studio elige si se omite) se mueve con suavidad.
2. Entradas, títulos y salidas 3D: las entradas giran desde la profundidad, hay estilos de título 3D y salidas `fold`, `push-back` y `tumble`.
3. Visual `object3d`: Three.js dibuja una tarjeta, caja, teléfono, pantalla o moneda con la imagen dada, sincronizado cuadro a cuadro con el evento `hf-seek` de Hyperframes.

## Verificación
Render real 9:16 y 16:9 con la marca optica-gestion: cámara orbit en todas las escenas, títulos `depth-chars` y `flip-words`, salida `push-back`, y los cinco objetos (tarjeta con `reveal`, teléfono, moneda con el logo, monitor) con luces, reflejos y sombra. Three.js (MIT, r18x del registro de Hyperframes) se carga solo si el storyboard usa `object3d` y dibuja cada cuadro con el evento `hf-seek`; mide la caja aunque la escena esté oculta.
