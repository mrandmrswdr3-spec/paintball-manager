#!/bin/sh
# Stamp a new version on every script so phones always load the latest build, then commit and push.
V=$(date +%s)
sed -i -E "s#<script src=\"(engine|advice|storage|cloud|game)\.js(\?v=[0-9]+)?\"#<script src=\"\1.js?v=$V\"#" index.html
git add -A && git commit -q -m "${1:-Update}" && git push origin main
