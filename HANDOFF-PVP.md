# Handoff: live PvP

Read `HANDOFF.md` first (how the project works, the rules, the tests), then this. This file is public: put no names, emails or keys in it.

## The game in five lines
- Paintball team manager plus a first-person 3D match. Plain HTML and JavaScript, no build step, hosted on GitHub Pages: https://mrandmrswdr3-spec.github.io/paintball-manager/
- `engine.js` (`PB`): the rules. `game.js`: every manager screen. `arena.html` + `arena.js`: the 3D match (three.js). `cloud.js`: sign-in and saves (Supabase). `practice.js`: drills.
- The manager writes a match to `localStorage['paintball-arena-match']`, opens `arena.html?m=1`, and reads back `paintball-arena-result`.
- Played mostly on a phone, by the owner and his son. Live version at handoff: 124.
- Works today in 3D: 3, 5, 7 and 10 a side, 13 maps, computer teammates and opponents at six levels.

## Two chats, one repo
- **PvP chat:** work on branch `pvp`. Prefer new files (`net.js`, `pvp.html`) over editing `game.js`. Keep changes to `arena.js` and `engine.js` small and switched off unless a PvP match is on.
- **Main chat:** owns `main` and everything about the manager.
- Pull before you start. **Only release from an up-to-date `main`** and only when the owner says so: `./release.sh "message"` numbers the version, commits and pushes. Rolling back means releasing an earlier commit again.

**Released 12/31 on the owner's word, friends only. Start new work from `main`, not the old `pvp` or `mode-president` branches. `PVP.md` has the first step's details.**

## What is built
- **Step 1:** two people on one field, 3 v 3, seeing each other move (`pvp.html` > "Just run around"). No paint.
- **Protect the President** (`pvp.html` > button of that name; address gets `vip=1`). One person is the President, fully armed, with two computer bodyguards. He wins the point by reaching the gold zone at the far end or when the ambush is wiped out. The other person leads the ambush and wins by tagging him or when time runs out (about 2:25). They swap every point; first to two.
- How paint works: a ball is judged on the screen of whoever fired it; a computer player's ball at a person is judged on that person's screen. The first device has the last word and sends both the list of who is out. Engine shots, each person's own balls and the friend's "I saw a hit" all ride in the ten-a-second message, repeated for 0.45 s in case one is lost.
- Hooks in `arena.js` are one line each and do nothing without `pvp=1`: `PVP.hit`, `PVP.shot`, `PVP.done`, `PVP.fired`, `PVP.radar`, `PVP.armed`, `netBall`.

## Not built, and known weak spots
- No manager link, no "Play a friend" card, nothing pays or counts. The address is `pvp.html`.
- Bodyguards and ambushers play ordinary paintball. They do not escort the President or guard the zone on purpose: that is engine work.
- The friend's paint does not make the first device's computer players duck.
- A dropped connection mid-point: the computer does not take over (step 3 below).
- Never played by two real people on two real phones. Only the automated two-device test and one-computer screenshots.

## What the owner has decided
- Live PvP against another real person is wanted. Every player on both sides who is not a person is run by the computer.
- **No typed chat.** Six ready-made lines only (`quick.js`, 12/31). No location, contacts or ad tracking.
- Friends only. No matching with strangers.
- **A parent gate stands on the PvP door from day one.** Test only with families where the parent has said yes directly.
- Invite codes are **on hold**. The tables and functions exist in Supabase but nothing uses them (`invites`, `invite_uses`, `invite_check`, `invite_ok`, `invite_claim`). Ask before using them.
- Every feature is visible from day one, greyed out with a padlock until it opens.
- Few words. One plain line on a card, more behind a tap.
- Nothing copied from real brands, games, people or logos.
- Under-13s, and kids playing each other online, are open questions for his lawyer. Do not open PvP to the public before that is answered.

## Suggested build (a proposal; the owner has not approved it)
1. **Two browsers, one field.** 3 v 3, one person a side, on a private link. Goal: see each other move. No score, no manager link.
2. **Real points.** Shots, tags, first to two.
3. **Lost connection.** The computer takes over a player who drops; rejoin within a few seconds.
4. **Wire it in.** Parent gate, a "Play a friend" card in Events, result shown on both sides. Does it pay or count? Ask him.

How it could work:
- **One side hosts.** `engine.js` uses random numbers and one free player per match, so two phones running it separately would drift apart. The host's device runs the match; the guest sends where he is, where he looks and his shots, and draws what the host sends back. Weakness: the host could cheat. Acceptable among friends, not in public.
- **Supabase Realtime** broadcast could carry it (the project is already there). Check its current message limits and price before building; that has not been checked.
- Aim for 10 to 15 updates a second and smooth between them. Judge hits on the shooter's screen, then have the host confirm.
- Engine work needed: `free` is one player today (`G.slot`, always team 0). It must become one per side. Entry points: `PB.pointInit`, `PB.pointRun` (real-time when `X.rt` is set), `PB.tagOut`, `PB.pointEnd`. In `arena.js`: `advance`, `tick`, `human`, `balls`, `fireBall`, `youOut`. The guest needs his view turned round, because team 0 always starts at the near end.

## Tests
- Clone to `/home/claude/paintball-manager`, run `tests/setup.sh`, then `/home/claude/game/runall.sh` (55 suites, about 6 minutes) and `node opentest.js` in `/home/claude/game_open`. Re-run `tests/setup.sh` after every code change; it copies the game over.
- **To save usage:** while building PvP run only `pvptest.js` (`ONLY=vip` for just the President game), `flanktest.js`, `youtest.js` and `m5.js`. `los5.js` needs `/tmp/engine.prelos.js`, which `setup.sh` does not make: it fails on a fresh machine. Run all 55 once, before a release.
- `tests/pictures/*.py` take screenshots with Chrome and Playwright. `next3d.py` and `splat.py` show how to drive the 3D match.
- For PvP, open two browser pages in one script and check both agree on the score.

## Safety
- Never type or ask for passwords or secret keys. The Supabase key in `cloud.js` is the public one, meant to be there. The owner does sign-ins himself. Ask before any database change or new account.
- Do not open the game in the owner's own browser: it can overwrite his saved team.

## Open on the main side (not for the PvP chat)
- Staff: recruit better people, or train one person all the way up?
- Promotion to the State League only at season's end, or also by winning the County Open?
- New charges in the books (paint, training, travel, upkeep, medical, merchandise stock): waiting on prices.
- Sign-in still drops on the Home Screen icon. Waiting on a picture of Account, "Sign-in details". **PvP needs steady sign-in or a private link that does not depend on it.**
