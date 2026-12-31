#!/bin/bash
set -euo pipefail
[ "$#" -ge 5 ] || { echo "usage: redact-zone.sh <image.png> <x> <y> <w> <h> [sampleX sampleY]" >&2; exit 2; }
img="$1"; x="$2"; y="$3"; w="$4"; h="$5"
sx="${6:-$((x>20 ? x-20 : x+w+20))}"; sy="${7:-$((y+h/2))}"
[ -f "${img%.png}.orig.png" ] || cp "$img" "${img%.png}.orig.png"
color=$(ffmpeg -loglevel error -i "${img%.png}.orig.png" -vf "crop=1:1:${sx}:${sy}" -f rawvideo -pix_fmt rgb24 - | xxd -p)
ffmpeg -loglevel error -y -i "${img%.png}.orig.png" -vf "drawbox=x=${x}:y=${y}:w=${w}:h=${h}:color=0x${color}@1:t=fill" "$img"
echo "redacted $img with #$color"
