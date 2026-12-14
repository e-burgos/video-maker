#!/bin/bash
set -euo pipefail
[ "$#" -ge 3 ] || { echo "usage: contact-sheet.sh <source.mp4> <out-dir> <second> [second ...]" >&2; exit 2; }
src="$1"; out="$2"; shift 2
mkdir -p "$out"
for t in "$@"; do
  ffmpeg -loglevel error -y -ss "$t" -i "$src" -frames:v 1 "$out/t$(printf %03d "$t").png"
done
ffmpeg -loglevel error -y -pattern_type glob -i "$out/t*.png" -vf "scale=640:360,tile=3x3:padding=6" -frames:v 1 "$out/sheet.jpg"
ls "$out"
