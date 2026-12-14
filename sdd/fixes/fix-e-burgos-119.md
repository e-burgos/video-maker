# FIX-e-burgos-119 — Prueba de concepto 3D

| Campo | Valor |
| --- | --- |
| **Tipo** | IMPROVEMENT |
| **Fecha** | 2026-12-14 |
| **Estado** | implemented |

## Objetivo
Medir la potencia del 3D real (three.js + HyperFrames) antes de sumarlo al motor.

## Alcance
Escena aparte en media/poc-3d-cafeteria (no versionada): café, tele con la carta que cambia sola, clientes con volumen, celular con la programación. Medir tiempo de render, peso y determinismo.

## Resultado
Render de 15 s en 112 s (45 s de espera evitable), 11 MB, sin errores. Escena en media/poc-3d-cafeteria/index.html y poc.js. El plan de incorporación quedó en el punto 9 del plan de generalización.
