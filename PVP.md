# Live PvP: where it stands

## Challenge a friend (branch `challenge`, built 12/31, NOT released: waits for his two-phone test)
- Events page: "Challenge a friend" opens `pvp.html`. After the parent check: Map, Team count (1, 3, 5, 7, 10), Mode, Weather, Length (best of 3, 5, 7). It starts on home field, 3 v 3, Team Death Match, sunny, best of 3, and remembers the last picks on the device.
- The settings are in the first device's address (`map n g wx bo`) and go to the friend with every message (`d.g`); the friend's device refuses anything not on its lists. Wind is sent too, so it blows the same way on both.
- Modes that work live: Team Death Match and Protect the President. Center flag, Capture the flag and Horn Run are shown greyed out until built for PvP. President is greyed out at 1 v 1.
- Time runs out in Team Death Match: more players left wins; level, nobody scores and the point is played again.
- Practice only. Ranked would need sign-in, a table and protection against cheating: today the first device decides the score.
- Agreed next (he said yes to all three, 12/31): step 2, a friends list by private code that both accept (database change: show him before turning it on; needs sign-in to stay put first); step 3, an online light between friends and a Challenge that pops up on the friend's screen. Only accepted friends see each other, parent check before adding, light can be turned off, no chat.
- Look at it: `tests/pictures/challenge.py`.
- **TABLED by him, 12/31 evening. Do not release or build on it until he brings it back.** He wants to challenge friends inside the game, not by sending a link or code each time. Two ways were put to him, not decided: (1) pair once with a short code kept on each device, no sign-in and no database change; (2) friends by username, which needs steady sign-in and a database change. Everything on this branch is finished and tested except on two real phones.

Released in 136 at his word (12/31: friends only). NOT linked from the game: the address is `pvp.html`. This file is public: no names, emails or secret keys.

## Step 1, built: two people on one field, 3 v 3, seeing each other move
- `pvp.html` is the door: a parent check, then a private link to send, or a Join button for whoever opens the link.
- `arena.html?pvp=1&s=a#CODE` is the one who made the link; `s=b` is the friend. Going there without the parent check sends you back to the door.
- `pvp.js` is the match, `net.js` carries the messages. `arena.js` has small hooks, all off unless the address says `pvp=1`.
- `engine.js`: one free player per side now; `X.rt.quiet` means everyone runs and nobody shoots. Ordinary points play exactly as before (1,000 compared with v124).
- No shooting, no score, no names, no chat: only positions and directions are sent. It does not read or write a saved team.
- The first device runs the four computer players and sends where everyone stands ten times a second. The friend stands at the far end of the same field and looks back up it (`SIDE` in `arena.js`). When time runs out both go back to the start.

## Try it on one computer, away from the live game
    git clone -b pvp https://github.com/mrandmrswdr3-spec/paintball-manager paintball-pvp
    cd paintball-pvp && python3 -m http.server 8000
Open `http://localhost:8000/pvp.html?via=local`, copy the link into a second window, and keep both windows in view (a hidden window stops). `via=local` needs no internet; leave it off to go through Supabase.

## Tests
- `node tests/pvptest.js` (about 20 seconds): runs two copies of the real match code against each other, once as two windows of one browser and once through a stand-in for Supabase. Drawing is stubbed out.
- `los5.js` needs the engine from before v48: `git show babd7ab^:engine.js > /tmp/engine.prelos.js` (a full clone, not a shallow one).

## Not checked yet
- Touch controls on a real phone. The parent check, the link and the field were looked at in two Chrome windows (`tests/pictures/pvp2.py`): both connect and see each other.
- The real Supabase project: whether public channels are allowed there (the default is yes) and the delay between two phones.

## Supabase Realtime (their pages, read 12/30/2026)
A message counts once sent and once received. Free plan: 2 million a month, 100 a second, 200 connections. One match at full speed is about 40 a second: about 14 hours a month, two matches at once. Pro: 5 million a month, then $2.50 a million.

## Before the public can use it
The lawyer's answer on under-13s. The parent check is a sum for now; how strict it should be is the owner's call. `privacy.html` says since 136 that positions pass through the server during a match.

## Next: step 2
Shots, tags, first to two. The friend sends his shots; the first device confirms the hit. Hooks to extend: `got`, `send` and `point` in `pvp.js`; `!PVP_ON` in `human()` holds the trigger off.
