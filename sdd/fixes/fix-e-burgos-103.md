# FIX-e-burgos-103 — Modelo del productor por marca

| Campo | Valor |
| --- | --- |
| **Tipo** | IMPROVEMENT |
| **Fecha** | 2026-12-14 |
| **Estado** | implemented |

## Problema
`PRODUCER_MODEL` era global: una marca que necesita Opus para respetar sus reglas obligaba a cambiar el `.env` de todo el studio.

## Solución
- `producerModel` opcional en el manifiesto de marca (por ejemplo `opus`).
- Orden de resolución del turno: modelo pedido en el turno > marca del proyecto > sesión retomada > `PRODUCER_MODEL`. Un valor que el studio no ofrece se ignora.
- El default del entorno no cambia (sonnet por costo; el `.env` del dev ya fija opus).
