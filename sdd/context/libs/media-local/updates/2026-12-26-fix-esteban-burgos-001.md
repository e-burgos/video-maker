# FIX-esteban-burgos-001 — curva de volumen con muchos puntos

- Estado: la mezcla admite cualquier cantidad de puntos de volumen; antes fallaba con más de 94.
- Estructura: `serialize-gain-automation-curve.ts` agrupa los términos de a 40 entre paréntesis (`sumWithinFfmpegDepth`). Con 40 o menos el texto del filtro no cambia.
- Dependencias: límite de ffmpeg de 100 niveles por expresión.
- Qué sigue: nada pendiente.
