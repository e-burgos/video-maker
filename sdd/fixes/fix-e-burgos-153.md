# FIX-e-burgos-153 — Video 3D Webs: el chat de pago y el checkout quedan bajo el título porque la cámara mira la base del objeto

## Problema

En los reels 3D de Webs, el chat de pago (`chat-pago`) quedaba debajo del título de la escena y no se leía. La cámara de los objetos de mostrador apunta a la base del objeto, y los objetos altos (el chat apilado, el celular de pago) suben hasta la franja del título.

## Solución aplicada

`opticaPropPose` suma al foco la altura `lift` que declara cada objeto. Los objetos de Webs la declaran:
- `chat-pago`: 0,22
- `pago`: 0,17
- `editor-web`: 0,12
- `checkout`: 0,08

`chat-pago` también se aleja un poco y `pago` cambia de encuadre. Se verificó en el laboratorio y en los dos reels renderizados.

### Archivos modificados

- `libs/motion-graphics/assets/runtime/world3d-optica.js`
- `libs/motion-graphics/assets/runtime/world3d-webs.js`
