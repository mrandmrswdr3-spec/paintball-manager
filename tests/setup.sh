#!/bin/bash
# Lay out the test folders. The suites expect these exact paths: the repo at /home/claude/paintball-manager,
# tests in /home/claude/game (opening switched off), and /home/claude/game_open (opening on, for opentest.js).
set -e
R=/home/claude/paintball-manager; [ -d $R ] || { echo "clone the repo to $R first"; exit 1; }
mkdir -p /home/claude/game /home/claude/game_open /home/claude/game3d
cp $R/tests/*.js $R/tests/runall.sh $R/tests/package.json /home/claude/game/; cp $R/tests/pictures/*.py /home/claude/game3d/
cp $R/*.js $R/index.html /home/claude/game/; cp $R/*.js $R/index.html $R/tests/opentest.js /home/claude/game_open/
sed -i 's/const OPENING = true;/const OPENING = false;/' /home/claude/game/game.js
[ -d /home/claude/game/node_modules/jsdom -a -d /home/claude/game/node_modules/ws ] || (cd /home/claude/game && npm install --silent)
[ -e /home/claude/game_open/node_modules ] || ln -s /home/claude/game/node_modules /home/claude/game_open/node_modules
chmod +x /home/claude/game/runall.sh; echo ready
