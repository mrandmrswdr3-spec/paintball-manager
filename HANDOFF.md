# Handoff: paintball team manager

Read this first, then work. It lets a new Claude chat pick up all the coding. This file is public: put no names, emails or keys in it.
For live PvP, also read `HANDOFF-PVP.md`. `BUILD_QUEUE.md` is the full history (190 KB): search it, do not read it whole. `VERSIONS.md` lists every release.

## What it is
A phone and computer game: run a tournament paintball team, and play its matches yourself in first-person 3D. Plain HTML and JavaScript, no build step, no framework. Free, played by the owner, his son and a few families. Direction: fun first, and it quietly teaches how money works. A store release may come later.
- Live: https://mrandmrswdr3-spec.github.io/paintball-manager/ (GitHub Pages, branch `main`). Version at handoff: 183.
- Sign-in and saves: Supabase, Google or username and password. The key in `cloud.js` is the public one, meant to be there.

## Files
| File | What it does |
|---|---|
| `engine.js` | `PB`: all rules and numbers. Players, jobs, prizes, gear, staff, fields, the match itself |
| `game.js` | Every manager screen and button. `S` is the saved team, `ui` is what is open, `render()` redraws. Buttons use `data-act` and one big switch |
| `arena.html`, `arena.js` | The 3D match (three.js in `vendor/`) |
| `paint3d.js`, `warehouse3d.js`, `west3d.js`, `army3d.js`, `ruin3d.js`, `timber3d.js`, `yard3d.js`, `air3d.js` | How every 3D map looks; the last three hold several maps each. `paint3d.js` is the shared painting tools. A new one: give back `skins`, `building`, `ready`, `line`, `tick`, add it to `HD` in `arena.js` and its file name to nametest and privtest |
| `figure3d.js` | The players in the 3D match: body, kit, joints and poses. Looks only; where they can be hit is in `arena.js`. The Team page's player pictures are taken from it too (`fig3Shoot` in `game.js`) |
| `kit3d.js`, `marker3d.js`, `shoe3d.js`, `stadium.js` | 3D uniforms, markers, the shoe, the complex |
| `pvp.html`, `pvp.js`, `net.js` | Play a friend, step 1. Read `PVP.md` |
| `field3d.js` | The field behind the players on the Team page, by Home turf and seating level |
| `rooms.js` | The rooms inside the complex: lockers, gym, office, trophies |
| `practice.js` | Training drills |
| `advice.js` | What the staff suggest |
| `storage.js`, `cloud.js` | Saves on the device and the server |
| `img/` | Pictures for HQ and the coach's office, rendered in Blender for this game |
| `index.html` | Page and all manager CSS |

Useful places in `game.js`: `viewHQ`, `callsCard` (the day's choices on HQ), `viewOffice` (coach's office), `paperNote` and `paperCard` (The Sunday Splat), `viewFin`, `viewTeam`, `viewPlayer`, `viewStaff`, `viewBooks`, `viewSponsors`, `viewShop`, `viewLab`, `viewEvents`, `viewComplex`; `LADDER` (what unlocks when), `TSTEPS` (step tournaments), `migrate` (old saves), `paintHot` (the gold dot), `NEWS` (newest first).

## Working with the owner
- He is the idea person; you are the developer. Be honest, push back, and say so when an idea would make the game clunky.
- Give him two options when you need a decision, with your pick. Do not ask again once he has answered.
- Never state a guess as fact. Say what you tested and what you did not.
- He watches usage. Do what he asked, then stop. Keep replies short.
- **Nothing goes to `main` until he says so in that chat: not a small fix, not even notes.** Build and test on a branch, show him, then ask. A yes covers that one push only, and a yes he gave another chat does not count. Also ask before anything big, before database changes, and before new accounts.

## Design rules he has set
- **Few words.** One plain line on a card, more behind a tap or a "?". Pictures over words.
- **Everything is visible from day one**, greyed with a padlock that says what opens it.
- **One unlock at a time**, from winning tournaments. A slow trickle, no gaps. Nothing pops between rounds.
- **The gold dot** shows only when there is something worth doing. Never on skipping a day.
- **"The do is the plan."** On Team, tap what each player does, then Run the day; picks carry over. Training is a day, an event is its days, match on Saturday.
- **Every stat easy to see** on the Team page without opening a card: today over his own limit (66/70) with a bar. At the limit the box turns gold, with no word on it (not "full", not "max").
- **HQ is the command centre: the hub, not the spokes.** Every way to spend the day is there, each saying how many days it uses, and choosing plays the day. One coach card. The staff's ideas are in his office. The Sunday Splat stays. Staff bring news and decisions as small cards under the coach. No trophies, no Play online bar and no Skip to Saturday bar on HQ. League and World are two boards, with a CPU teams switch. No Next unlock card.
- **Work is the day job, not the core income.** Prizes, sponsors and the gate are what grow. A job pays the same in every league.
- Never say "max". Mood is always on screen and green until it starts to count.
- **Real limits.** One star skill a player, the other two lower. Camp and drills stop at a limit. Gear goes on top, past 100: that is the point of gear. Players are matched to spots, and learn a new one by playing it.
- Matches need real line of sight. Players stay behind bunkers.
- Computer version uses the whole screen with its own layout. Phone version is upright; the 3D match should play sideways.
- Look: "Poster ink" (bold ink outlines, cream, gold).
- Late game only, not at the start: ages, contracts, free will, taxes, gear research.

## Legal and safety rules
- Nothing copied from real brands, games, films, people or logos. Inspiration pictures are for the general idea only.
- No chat, no location, no contacts, no ad tracking. Usage counting only after a yes, with two equal buttons.
- The link goes to parents. Under-13s and children playing each other online are open questions for a lawyer.
- Never type or ask for passwords or secret keys. The owner does sign-ins himself.
- Do not open the game in the owner's own browser: it can overwrite his saved team.

## Making a change
1. Clone to `/home/claude/paintball-manager`. The tests expect that path.
2. Branch from an up-to-date `main`. If a save's shape changes, handle old saves in `migrate`.
3. Run `tests/setup.sh`, then only the suites that touch your change: `cd /home/claude/game && node bookstest.js`. Re-run `tests/setup.sh` after every edit; it copies the game over.
4. Before a release run everything once: `/home/claude/game/runall.sh` (63 suites, about 7 minutes; `los5.js` needs `git show babd7ab^:engine.js > /tmp/engine.prelos.js` from a full clone) and `cd /home/claude/game_open && node opentest.js` (new teams).
5. For anything you can see, take a screenshot and look at it. `tests/pictures/` has scripts: `roster.py` and `ph1.py` (phone), `wide1.py` (computer), `splat.py` and `next3d.py` (3D).
6. Add a line to `NEWS` in `game.js` (what players see) and a short note to `BUILD_QUEUE.md`.
7. **Ask him first, every time.** Once he says yes: `git pull` on `main` (another chat may have pushed), merge your branch, then `./release.sh "What changed"`. It numbers the version, commits and pushes. Pages takes a minute or two: check the `build` number on the live page.

Roll back by releasing the earlier commit again. A roll-back does not undo a changed save.

## Decided 12/30
- **Staff (not built):** you recruit better people. Nobody is trained into a new title: a volunteer parent stays one. Still to work out: courses today do change the title, and State level in season one only offers level 1 people.
- **State League (built, 128):** winning the County Open gets you in at the end of that week, as well as a top-two finish. The old season stops and a State one starts.
- **Travel (built, 128):** State Cup and up. Economy is 5% of the top prize and changes nothing. First class is three times that and is exactly one rest day for everyone. No travel for league matches, challenges or hosting.
- **Paint (built, 128):** opens with the Gateway Open win; before that, play and cost are unchanged. It is stock in the Gear room, bought by the case and used up by shots, never a charge per tournament. Practice paint is free and unlimited so a broke team can play. Standard bounces now and then. Optional rebuy. Numbers are in `PB.PAINT`.
- **How hard computer players shoot (built, 128):** one team setting, not one per player: Save paint, Normal, Spray. On the Paint page. Numbers in `PB.FIRE`.
- **Other charges** (training, upkeep, medical, merchandise stock) come later, not all at once.

## The Lab (1/1/27)
- His call: everything research and development lives on one page with its own tab, and one chat owns it: look, economics, and keeping it all there. `viewLab` in `game.js`. The Gear room is only a shop; partners sign in the Lab. The Budget page is gone.
- Look (1/2/27, his words: like SpaceX or Tesla, the most impressive page in the game): black, white, thin lines, big numbers; gold only means being researched. `lab3d.js` is the 3D hall, `lab3Mount` in `game.js` runs it. The gear is a hologram above the cut and solid below it, and the cut is the progress. All five lab panels are on the page, four hidden. Pictures: `tests/pictures/lab2.py`.
- One amount a week (`S.rd`) pays for every running lab. `S.gear.projs[piece] = { f, d, off }`: what it works on, how much of the next version is done, stopped. Steady spend is the old price at the old pace; `PB.labPace` gives each extra dollar less. Wages are paid first.
- **Scopes (Connor's ask): shop, Lab and match are joined, live since 180.** Branches `scope`, `lab` and `scope-shop` are finished; start from main. See the end of BUILD_QUEUE.md. Each of your players in the match pack carries `scope` from `PB.scopeOf`. Scope research is its own lab (`gear.projs.scope`), opened by signing Farwick Optics (`gear.deal.scope`) on the Sponsors page from the National League: no slot, no pay.
- Marketing and training budgets were talked about and dropped for now: adverts stay under Sponsors.

## Agreed next: living rivals, then contracts
- His decisions are in `BUILD_QUEUE.md`, "Living rivals, recruiting and contracts". Living rivals is built first; signing players from computer teams waits for it.
- The 24 computer teams are `PB.WORLD` in `engine.js` (149). Recruit tab: `viewRecruit`, `viewTop`.

## Open: waiting on the owner
- **Sign-in** still drops from the Home Screen icon. Waiting on his picture of Account, "Sign-in details".

## Not checked by a person
- Livelier 3D computer players (147): whether they feel jumpy on the big maps, and his lane-then-charge move at 3 v 3. Notes in `BUILD_QUEUE.md`.
- A whole career at the complex prices from version 134 (all 15 levels cost about four times what they did), and the endless levels past 3 from version 148.
- Play a friend (136) on two real phones.
- Career pay from version 122 (five top doctors earn about $50,000 a week) and whether staff wages now sink a top-league team.
- Phone turned sideways: a blind fix in 119. The 3D match may still not turn.
- 3D speed on a real phone in 10 v 10 with splats.

## Queued ideas, not ordered
Player figures that look better on the Team page; team calendar; 18-week season with more teams; 32-team World Cup, best of three; depreciation and liabilities in the books; sponsor tiers and naming rights; more staff seats (medical, accountant, groundskeeper); grass or turf; trophy room by season, locker room, coach's office, gym; loans; development squad; ages, contracts and free will; invite codes (on hold).

## Big maps (released 12/31, 145)
The 3D game at 5 a side and up plays on big maps: `PB.bigField`, `PB.BIG` in `engine.js`; `plan` and `lay` on each map in `arena.js`. 3 v 3, Sim it and 2D Coach use the old fields. Not checked by a person: how it plays, difficulty by level, 10 v 10 speed on a phone.

## Game modes (released 12/31)
- **Flag games** (`PB.MODES`, `PB.FLAG`): Center flag and Capture the flag. In Sim it, Coach it, 3D and 3D practice. Tri-County Classic, Border Clash and Coast Invitational play them (`mode` on `TSTEPS`).
- **Horn Run** (`PB.HORN`), his bomb squad: 3D practice only, always 5 v 5. No tournament and no PvP yet.
- **Protect the President**: PvP only (`pvp.html`), 3 v 3. No tournament and no practice against the computer yet.
- **Agreed next, not built:** a PvP set-up screen with a drop-down each for map, team count (adds 1 v 1), mode, weather and best of 3, 5 or 7. Defaults: the home field, 3 v 3, Team Death Match, sunny. Computer players always fill the empty spots. 1 v 1 is greyed out for Protect the President. More tournaments should play a mode.
