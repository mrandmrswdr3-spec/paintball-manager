#!/bin/sh
# Stamp a new version on every script so phones always load the latest build, add a line to the version list,
# then commit and push. Every release is one commit, so any earlier version can be brought back.
V=$(date +%s)
N=$(( $(grep -c '^| [0-9]' VERSIONS.md 2>/dev/null || echo 0) + 1 ))
sed -i -E "s#<script src=\"(engine|advice|storage|cloud|practice|game)\.js(\?v=[0-9]+)?\"#<script src=\"\1.js?v=$V\"#" index.html
sed -i -E "s#(<meta name=\"build\" content=\")[^\"]*#\1$N#" index.html
sed -i -E "s#src=\"(engine|arena)\.js(\?v=[0-9]+)?\"#src=\"\1.js?v=$V\"#" arena.html
sed -i -E "s#(kit3d|warehouse3d|west3d|army3d|ruin3d|paint3d|stadium|marker3d|shoe3d|mask3d|rooms|pvp|net)\.js\?v=[0-9]+#\1.js?v=$V#g" arena.js game.js pvp.js pvp.html warehouse3d.js west3d.js army3d.js ruin3d.js
printf '| %s | %s | %s |\n' "$N" "$(TZ=America/Chicago date '+%b %d %H:%M')" "${1:-Update}" >> VERSIONS.md
git add -A && git commit -q -m "v$N: ${1:-Update}" && git push origin main
