# FIX-e-burgos-099 — Colores de marca separados

| Campo | Valor |
| --- | --- |
| **Tipo** | IMPROVEMENT |
| **Fecha** | 2026-12-14 |
| **Estado** | implemented |

## Problema
El botón del CTA y la barra de progreso usaban `--mg-accent-grad`, y los recuadros y palabras clave usaban `--mg-accent-2`. Una marca no podía tener la barra en su color y el resaltado en otro (Display Ads: barra celeste y amarillo solo en recuadros).

## Solución
- Paleta de marca con `highlight`, `cta`, `progress` y `danger` opcionales → `--mg-highlight`, `--mg-highlight-text`, `--mg-cta`, `--mg-progress`, `--mg-bad`. También se pueden fijar a mano en `tokens`.
- El CSS lee cada token con caída al anterior, así las marcas sin estos colores no cambian.
- `accentColor: brand | highlight` en los títulos del storyboard (escenas con título, brand-reveal, cta, ui-walkthrough).
