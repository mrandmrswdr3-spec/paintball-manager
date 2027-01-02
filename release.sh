#!/bin/sh
# Stamp a new version on every script so phones always load the latest build, add a line to the version list,
# then commit and push. Every release is one commit, so any earlier version can be brought back.
V=$(date +%s)
N=$(( $(grep -c '^| [0-9]' VERSIONS.md 2>/dev/null || echo 0) + 1 ))
sed -i -E "s#<script src=\"(engine|advice|storage|cloud|practice|live|game)\.js(\?v=[0-9]+)?\"#<script src=\"\1.js?v=$V\"#" index.html
sed -i -E "s#(<meta name=\"build\" content=\")[^\"]*#\1$N#" index.html
sed -i -E "s#src=\"(engine|arena)\.js(\?v=[0-9]+)?\"#src=\"\1.js?v=$V\"#" arena.html
# every 3D file by its ending, so a new one needs no change here
sed -i -E "s#([a-z]+3d|arena|stadium|rooms|pvp|net)\.js\?v=[0-9]+#\1.js?v=$V#g" *.js pvp.html arena.html
printf '| %s | %s | %s |\n' "$N" "$(TZ=America/Chicago date '+%b %d %H:%M')" "${1:-Update}" >> VERSIONS.md
git add -A && git commit -q -m "v$N: ${1:-Update}" && git push origin main
