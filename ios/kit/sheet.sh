#!/usr/bin/env bash
# bash ios/kit/sheet.sh <folder> <name> <name> ...: puts pictures from the simulator side by side into <folder>/sheet.png.
D="$1"; shift; I=(); F=""; n=0; for p in "$@"; do I+=(-i "$D/$p.png"); F+="[$n]scale=-2:1000,pad=iw+16:ih:0:0:white[p$n];"; n=$((n+1)); done
for ((i=0;i<n;i++)); do F+="[p$i]"; done; ffmpeg -y -loglevel error "${I[@]}" -filter_complex "${F}hstack=inputs=$n" -frames:v 1 "$D/sheet.png" && echo "$D/sheet.png"
