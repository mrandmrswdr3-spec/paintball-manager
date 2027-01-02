# Build queue

Ideas waiting their turn. The login and server save come first.

## Now
- Login and server save: username login confirmed. Google button is on but Google has the app in Testing mode (test list only) until the Branding page is finished and the app is published.

## Queued (from his son and Tray, Dec 26)
1. ~~Bug: coach recommends training a maxed stat.~~ Fixed Dec 26: the weekly plan skips maxed stats and drops the training plans when nothing is left to train.
2. ~~Staff recommendations need choices.~~ Done Dec 26: coach, gear specialist, scout and team manager each bring two or three choices, not all good.
3. **Different fields per tournament.** Random size, shape, obstacles and gaps between obstacles, so each field looks and plays differently. A bigger field is simply bigger.
4. **Weather at tournaments.** Rain and mud slow players, wind hurts accuracy, and heat or cold can burst paintballs or change the feed speed.
5. **Auto equip.** A button on the player's gear tab that equips the best gear currently unused ("Equip best unused").

## Order set by Tray, Dec 26 (evening)
1. ~~Leaderboard.~~ Built Dec 26: one line per signed-in account (team name, record, titles, rating), on HQ. Needs a live check with two real accounts.
2. **Challenge a friend (sim).** Your team plays a copy of his team, simulated, so he does not need to be online.
3. **Live PvP mode.** Both players calling plays at the same time. Later, bigger build.
Then: different fields, weather, auto equip (above).

Fixed Dec 26: a hired staff member who missed a wage now shows as "Sitting out" in the staff meeting with a button to pay the missed wage, instead of "nobody is in the seat".

Done Dec 26: weekly money card is now a Profit and loss statement (revenue, expenses, net profit), itemized by player, sponsor, staff member and purchase.

**Order to confirm with Tray:** he said leaderboard, challenge (sim), then PvP; and separately auto equip, then fields, then weather. Which group goes first is open.

Done Dec 26: **Auto equip** ("Equip best unused" on the player's gear card: best spare marker for his position, then spare parts from the bag; nothing bought).

## Current order (Tray, Dec 26 late)
1. Different fields per tournament
2. Weather
3. **Fans and merchandise** (a new income stream; "he needs money")
4. **Own a field and host tournaments**, then let the player lay out his own field (builds on the fields work)
5. Challenge a friend (sim), then live PvP

Done Dec 26: **Different fields per tournament.** Every tournament gets a new field each week (size, width, bunker count, gap size, snake length, turf). The field changes the match sim and the win chances on each plan, is named on the Tournaments list and the pre-match card, and is drawn to shape in the match. The field is one small data record, which is what a build-your-own-field screen would edit later.

## Current order
1. Weather
2. Fans and merchandise
3. Own a field and host tournaments, then build-your-own-field (sandbox)
4. Challenge a friend (sim), then live PvP

Done Dec 26: Account screen behind the person icon in the header (sign-in, saving, save codes, team color, lesson, start over); sign out now takes two taps; 12 CPU teams on the leaderboard, tagged CPU.

Done Dec 26: **Weather** (clear, rain, wind, hot, cold) on every tournament field: changes the sim, shown with the field, drawn over the match. Auto equip button now always sits in the same spot (greyed out when nothing to equip). Staff only take a line in the meeting when there is something to do or a real warning; the "empty chairs" line is gone.

## Current order
1. Fans and merchandise
2. Own a field and host tournaments, then build-your-own-field
3. **Staff as people** (Tray, Dec 26): every staff member is a person with his own stats, and can be swapped out like a player, so you can see what each is good at
4. Challenge a friend (sim), then live PvP

Done Dec 26: **Gear room rebuilt as a maintenance bay** (dark screen, rack of markers across the top, the marker drawn from its actual parts, one row of part types, bolt-on sound; sound switch on the Account screen). Every tournament team (Dorito Dust included) is on the leaderboard as a CPU team.

## Direction set by Tray (Dec 26, late). He asked to be kept honest: push back on anything that makes the game clunky.
- **Seasons / life after the World Cup.** The game must not stall. Win the World Cup, a new season starts, the field gets tougher, and each title defended unlocks the next thing. A second season should be a shorter run at the top levels, not all the tournaments again.
- **Staff as people is a World Cup unlock**, not an early-game feature: each staff member a person with stats, swappable. More staff seats unlock with repeat titles.
- **Hosting your own tournaments** is on the same ladder: start by hosting Backyard events and work up the ranks. You do not start by hosting a World Cup.
- **Player contracts and a transfer market between real players** (idea from Tray and his son). Guardrails discussed: a buyout price on every contract with the money going to the team that loses the player; only teams at the same tournament level can deal; starters are protected, only the bench is available. Not designed in detail yet.
- Open risk: nobody has played the first twenty minutes from a fresh team since tonight's features went in. Tray is starting a new team to check.

## Current order
1. Fans and merchandise
2. Seasons (life after the World Cup), with staff-as-people and hosting as its unlocks
3. Own a field and host tournaments (Backyard first), then build-your-own-field
4. Challenge a friend (sim), then transfer market, then live PvP

## Coaching during the match (Tray, Dec 26: "so it's not just a complete sim"). Agreed earlier, not built yet.
1. Change the plan between points
2. Paused calls during a point (it has to pause; a limited number, growing with the coach and upgrades)
3. Your own plays, set before a match
Claude's view: this ranks highest of everything in the queue, because it is what turns watching a match into playing one.

Done Dec 26: **Fans and merchandise.** Wins and titles bring fans, losses cost a few. Three merchandise steps (table, online store, team shop) turn fans into weekly income, shown on Team > Fans and as a Merchandise line on the profit and loss statement.

Dec 26: bolt-on sound rebuilt to play as a media clip (the first version was silent on the phone, likely the silent switch); Test button on the Account screen. Not yet confirmed on a phone.

Added to queue: **team slots under one account** (one login, several teams).
Stopped mid-start, nothing changed: **change the plan between points** (Tray picked this as next).
his son has hit the ceiling (everything maxed), so **seasons** is the next priority after that.

Done Dec 26: **Change the plan between points.** Matches play one point at a time. After each point the match waits: it shows what both teams played and lets the player keep or change the plan. The score is kept with the tournament, so reloading mid-match cannot replay a lost point. Opponents mostly stick with their plan (70%) but can switch. Skip to result plays the rest out on the current plan.

## Next
1. Calls during a point (paused, limited, growing with the coach)
2. Seasons after the World Cup (his son has hit the ceiling), with staff-as-people and hosting as unlocks
3. Own a field and host, Backyard first
4. Team slots under one account
5. Challenge a friend, transfer market, live PvP


## Done 12/26: team slots
- Three team slots per player. Slot 1 is the original save, so existing teams did not move.
- Account screen lists the teams with Play / New team. Each slot has its own phone save, server row and leaderboard row.
- Server: `slot` column added to `saves` and `board`, primary key is now (user_id, slot).
- Not yet: deleting or renaming a team in a slot; more than three slots.

## Done 12/26 (late)
- Team slots: rename and delete for the team in play (two taps to delete; delete also removes the leaderboard line; server delete policy added on `board`).
- Match buttons: both again. **Sim it** runs the whole match on one plan. **Coach it** stops after each point.
- Run day: the button stays under the thumb (page above it changed height after day 1).

## Asked 12/26, in this order
1. Seasons after the World Cup, a trophy per season and a trophy case.
2. Complex and hosting (the tycoon half): own a field, then gym, pro shop, bleachers, each visible and earning; host events starting at Backyard.
3. See the team: each player gets a face and body, shown on a field with their gear and loadout, drag and drop to place them.

## Done 12/26: seasons and the trophy case
- Winning the World Cup ends the season, puts that season's cup in the trophy case (HQ), and starts the next season.
- Each season: every event's field is stronger (+1.5 rating a season, capped at +6) and fees and prizes are 20% bigger (capped at 3x). `PB.setSeason`.
- Old saves: each World Cup already won counts as a finished season.
- Achievements: Back to back (2 cups), Dynasty (3 cups).
- Not yet: unlocks per title (staff as people, more staff seats, hosting). Difficulty rise is gentle and untuned.

## Order agreed on the call 12/26
1. Calls during a point: one pause at the moment that matters, tap a player, push / hold / cover. One call a point at first; coach earns more; communication decides whether players obey.
2. Complex and hosting (the tycoon half).
3. See the team: face and body per player, gear shown on him, drag onto front / mid / back to set the lineup.

## Pacing ruling 12/26 (Tray)
- "Real clock on both. We've got to slow down the progression so he doesn't run through the game in 3 hours."
- Which two things "both" covers is NOT confirmed (the question was asked on the call). Working reading: in the complex, building time and income both run on real time, not game weeks. Confirm before building.

## Done 12/26: the complex, first version
- New Complex tab. Five buildings, three levels each: Home turf (fans every week), Seating (wins bring more fans), Concessions (weekly money per fan), Gym (energy back each prep day), Pro shop (merchandise pays more).
- Opens after the first tournament title. Field first; nothing outgrows the field. One crew, one job at a time.
- Build time is on the real clock (2 min up to 12 h) and keeps running with the game closed. Income runs with the game week (Tray: "income needs to run with game seasons, or games played").
- Not yet: hosting events; skip button; folding the old Home field upgrade and the merch stand into the complex. Costs and times are a first guess. Changing the phone's clock finishes a build.

## Design rulings 12/26 (Tray), not built
- Research and development: a new tab under Sponsors. A marker sponsor opens research on every marker part. Tracks: weight, rate of fire, accuracy, reliability, air efficiency, gentle on paint. Real-clock timers.
- Things breaking and players getting injured do not exist yet; reliability needs that first.
- Owner's page: who signed up, who played today, who came back, and time played. Time played is not recorded yet.
- See the team: faces, bodies, gear shown, drag onto front / mid / back.
- Calls during a point: one pause at the key moment; push / hold / cover.
- My advice, given on the call: finish the queue, then freeze features and put 5 to 10 kids on a fresh team; watch next-day and one-week return.

## Done 12/26: calls during a point
- Coach it only. The point stops once at the first tag (or when everyone is set) for a time out: pick a player, then Push, Hold or Cover, or No call.
- A second time out per point once the coach is level 2 or better. Communication decides whether the player hears it (50% to 97%).
- The point's dice, the opponent's plan and each call are saved before they play, so a reload replays the same point and cannot take a call back.
- Engine: `pointInit / pointRun / pointEnd / pointOrder`. Uncoached points are bit-for-bit the same as before (400/400 matches).
- Measured, equal teams, call always heard: the right call is worth about 3 to 5 points of win chance; pushing the front man at even numbers costs about 5. First-guess tuning.
- Not yet: opponents never make calls; nothing on the field shows who is dug in or covering; pre-match odds ignore calls.

## Done 12/26: time played and the owner's page
- The game counts seconds while it is on screen, signed in, with a team loaded, and reports about once a minute (`log_play`, capped at 180 s a report). Days are Central time.
- Owner's page (Account screen, or the new-team screen if the owner has no team): accounts, played today, played this week, total time, came back next day, still playing a week later, and a card per player with teams.
- Server: tables `owners` and `play` (no direct access), functions `log_play` and `owner_report` (returns null unless the caller is in `owners`). Owner = the owner's own Google account.
- Time played only exists from this release on.

## Queued 12/26: training mini-games (Tray: "Optional buttons")
- Optional button on a training day. Skip it and training works as now. Play it and a good score earns a bonus.
- Accuracy first: a ten-second target range, tap the targets. Speed (a dodge run) and Stamina (keep pace) to follow.
- Must stay optional so it does not become a chore.
- Top-down take-over of one player is the reachable hands-on mode; a first-person shooter is a separate game.
- Onboarding: "Meet your team" is one full page now (done). Strength, Teamwork and Communication stay hidden until unlocked (Tray).

## Done 12/26 (evening): the ladder, name filter, click-through
- Ladder: 8 rungs on HQ ("Next unlock", See all), with an Unlocked pop-up at each one. Start: basics. First win: time outs. Backyard: fans + complex. County: new fields. State Cup: weather, 5-player, level 2 buildings. Regional: staff and sponsors. National: level 3 buildings. World Cup: seasons.
- Teams that already won a title keep what it opens, with no pop-ups.
- Team name filter at team creation, rename and on the leaderboard line. Client-side only.
- "Before you play" click-through on first open per device: what is kept, Agree, or play without play-time counting. The choice and its time are written into the save (`S.ok`). Toggle and the text are on the Account screen.
- Onboarding: Meet your team is one page; free-player cards show raises left and top pay.

## Asked 12/26 (evening), not built
- Drop-off tracking (Tray: yes): which screen a new player quits on, which tabs get opened. No location, contacts or ad IDs (Tray: none of that).
- Suggestions box in the game, with a screenshot attached.
- Owner's side: a queue to rank suggestions and send feedback back to the player.
- Notifications ("your build is done"): a browser page on iPhone cannot send these unless the game is added to the Home Screen and a push service is set up. Belongs with the App Store version. Not built; no consent button for it yet.
- Training mini-games (optional buttons), gear research, breakdowns and injuries, see the team, hosting, staff as people, own plays, build-your-own-field, challenge a friend, transfer market, live PvP.
- Before testers: one fresh team played start to finish; server-side name check; publish Google sign-in or use usernames.

## Done 12/26 (night): usage counting, suggestion box, the cautious click-through
- Click-through v2 (everyone is asked again): an honest "please help us make the game better", two equal buttons (Yes, count it / No thanks), parent line for under 13, username sign-in pointed out as needing no email. No counting and no device id unless the answer is yes.
- Usage (only with a yes): which screens are opened and how far a new player got, sent with the play-time report. Signed out it uses a random device id with no name. Optional `?from=tag` on the link is recorded once.
- Owner's page: "Where players stop" (11 steps), "Screens opened", and the suggestion queue with status (Planned / Built / Not now), priority up/down and a short reply.
- Suggestion box on the Account screen for signed-in players, with an optional picture shrunk in the browser. The player sees his own suggestions with status and reply.
- Server: table `usage` + `log_use` (callable signed out) + `owner_usage`; table `ideas` (insert/select own) + `owner_ideas` + `owner_idea_set`.
- Tray's rulings: keep it as legal as possible, Claude's judgment; link goes to parents; no chat in the game (kids have their own).
- Still open: written privacy policy; a lawyer's look at under-13 rules before it goes past families he knows; server-side name check; anyone can call `log_use` signed out, so junk rows are possible.

## Done 12/26 (night): What's new and the version list
- What's new card on HQ after an update: lists only what the player has not seen (`NEWS` in game.js, newest first, numbered). New teams skip it. Reopen from the Account screen.
- Each release: add a `NEWS` line when players should hear about it.
- `VERSIONS.md` lists every release with a number, Central time and what changed; `release.sh` adds the line and the version number shows at the bottom of the Account screen.
- Rollback = revert that commit. It does not undo server table changes or saves.

## Done 12/26 (night): Home Screen app
- The game can be added to the Home Screen: its own icon, opens full screen, one copy. Manifest, icons and Apple tags added; how-to card on the Account screen; What's new line 10.
- Not a store app. No offline mode. On iPhone the Home Screen copy has its own storage, so the player signs in once there.
- Unverified: Google sign-in from inside the Home Screen copy on iPhone. Username sign-in does not leave the app.
- This is also the first step toward notifications on iPhone, which only work for a Home Screen app.

## Done 12/26 (late night): sign-in fixes, result on the field, bigger roster
- Sign-in renewal bug fixed: two tabs, or two requests at once, could each try to renew the sign-in with the same one-use token, and the loser wiped the sign-in. Now one renewal at a time, tabs pick up each other's renewal, and tabs stay in step. `authtest.js` reproduces it on the old code.
- Google sign-in from the Home Screen app: the app makes a one-time secret, the browser window that Google opens encrypts the finished sign-in with it and leaves it on the server for up to 3 minutes, the app collects it. Server: table `handoff`, functions `handoff_put` / `handoff_take`. Supabase redirect URL `…/paintball-manager/**` added. NOT yet tried on a real iPhone.
- Match result (Sim it and Coach it) now sits on the field with Continue, no scrolling.
- Roster limit 8 -> 10.

## Asked 12/26 (late night), not built
- his son: day jobs should be upgradable by investing in the person (pay for a course, change careers, invest in skills) instead of raises just for working. "Spend money to make money."

## Done 12/26 (late night): careers (his son's idea, built the way Tray agreed)
- The first 2 raises still come from working (5 days each). After that pay only grows by investing.
- Course: next raise, up to 5 per job. Costs about ten working weeks of the extra pay.
- New career: two jobs up the list, keeps his raises, half pay for his first 5 working days. Costs about ten working weeks of the pay difference.
- On the player's page. Its own ladder rung: 5 wins (or any title). Booked under Player careers in the profit and loss.
- Players who already had more than 2 raises keep them.
- Numbers are a first guess.

## Done 12/26 (late night): careers rebuilt as fields (Tray), and the squad on the field
- Ten career fields, seven steps each (six promotions): Medicine (to Doctor), Law (to Law partner), Finance, Tech, Business, Media, Trades, Mechanics, Sports, Food.
- On a player's page: his field and the seven steps, Promote (pays for itself in about 8 to 13 working weeks depending on the field), and Choose a different career (a fee, one step lower, half pay for 5 working days).
- The old one-button "course" and "next job up the chain" are gone. The first two small raises still come from working.
- Existing jobs are placed in a field by their title; nobody's pay dropped.
- Squad on the field (Team tab): players drawn in their spots with their markers; tap two to swap.
- Later (Tray): dress players, change looks, rename; drag and drop; 5-player lineup on the field.

## Done 12/26 (late night): Team screen reworked (Tray)
- Team > Players is now: the squad on a field with bunkers, the bench under it, then Recruits. The Recruits tab and the duplicate player-card lists are gone (tabs are Players, Staff, Fans).
- Tap a player and a bar stays at the bottom of the screen: Open card, Cancel, or tap another to swap. No scrolling to find it.
- Each player shows his rating and "In position" or "Best: <spot>"; bench players show their best spot.
- Careers: past the top job, extra training (a star each time, 8% more pay, 40% dearer each star), so it never caps out.
- Tray: the recruiting area will hold staff recruits too, later.

## Done 12/26 (late night): career trade-off and pay spread (Tray + his son)
- Ruling: the trade-off for a high-paying career is energy. A work day costs more energy the higher the job (starter jobs 4-5, top jobs 9-12; doctor and lawyer 12). Training and match days cost the same for everyone. Extra-training stars add pay but no more strain.
- Top pay spread out so no two fields top out the same: Doctor highest, then Lawyer, Construction owner, Finance, Tech, Business, Sports, Media, Mechanics, Food.
- Old saves pick up the new pay for the step each player is on.
- First-guess numbers; needs play to tune. Watch that the doctor is still worth fielding on match day.

## Done 12/26 (late night): field character and marker assigning (Tray)
- Squad field: your end painted in team colour with the team name on the turf, their end dark, bunkers in mixed colours, paint splats, netting down the sides.
- Giving a marker: the list opens right under the Reassign button, starters first (Front, Mid, Back) then bench, each with a position tag, and a swap names the marker coming back ("swap for Anvil HX #1").
- Open: Tray does not like the markers listed across the top of the gear room. Not changed yet; he has not said what he wants instead.

## Done 12/26 (late night): marker carousel (Tray)
- Gear room: the strip of markers across the top is gone. One marker card at a time; swipe the card left or right, or use the arrows or dots. The last stop (+) is buying a new marker. Header shows the marker name, who carries it, his position, and "2 of 5".

## Done 12/26 (late night): home field grows with the complex (Tray's pick)
- Team screen field follows the Home turf level: Backyard (patchy grass, pallets, barrels, tires, spray-paint lines, wood fence) -> Practice field (mown, chalk lines, yellow inflatables) -> Tournament field (team-colour end with team name, mixed bunkers) -> Showcase field (centre star, banners, lights).
- Seating level adds bleachers and a bigger crowd down both sides.
- A line under the field names the level and points to the Complex.
- Not yet: concessions, gym and pro shop do not show on this field; match-day field is unchanged.

## Done 12/26 (late night): Careers page (Tray: "very clunky to go find it")
- Team tabs are now Players, Careers, Staff, Fans. Careers lists every player with job, field, pay a day and energy a day, sorted by pay, with Promote on the row and "Other careers" opening the full card. Team total per work day at the top.
- The career card is still on each player's own card too.

## Done 12/26 (late night): player card trimmed (Tray walked the card)
- Health (and the mood bar) moved into the top card; the separate Health card is gone. Mood card keeps only what he plays for.
- Position buttons removed from the card; one line says where he plays. Lineup changes happen on the field.
- Career on the card is one line with a Careers button that opens the Careers page on that player.
- Pick a marker list no longer runs wider than the screen (my CSS from the marker-assign change caused it).
- "Upgrade this marker in the Gear room" lands on that player's marker, not the first one.
- Tray likes the Carrying section as is.

## Done 12/26 (late night): paint no longer flies through bunkers (Tray)
- Match field drawing only: a miss stops and splats on the first bunker in its way; a hit is drawn as a ball lobbed over the top with a shadow under it.
- The match maths is unchanged: cover is still odds, not walls. Real line-of-sight (who can actually see whom) would be an engine change; queued as an idea, not built.

## Done 12/26 (late night): real line of sight (Tray: "I was really hoping for line of sight")
- Engine: bunkers are solid (PB.bunkers, PB.canSee, PB.LOS). A player only shoots someone he has a clear line to; he can lean out of his own bunker; the target's own bunker is still the cover odds. With nobody in sight he may put paint on a bunker, and after a few ticks (rush 2, flank 3, hold 5) he moves up one step, never past his side of the 50.
- Clear shots hit 25% more often (LOS.k) so points last about as long as before.
- Measured, old vs new, even teams: plan matrix within a few points (rush/hold/flank still beat each other the same way), average point 25.4 -> 27.8 ticks, time-outs 7.6% -> 7.4%, stat value unchanged, 5-player and random fields fine. About 48% of shooter/target pairs are out of sight at any moment.
- Fixed a bug found on the way: the Push call sent your player backwards, away from the 50. It now sends him forward.
- Not re-tuned: the coach's calls. In one test spot (Front, hold v hold) no call helped; calls need a balance pass now that push goes the right way.
- Rollback: /tmp backups engine.prelos.js and game.prelos.js, or VERSIONS.md.

## Done 12/26 (late night): line of sight, second pass (Tray: "I still think people are shooting through walls") + fitting sound
- He was right. v48 let a shot pass through the shooter's own bunker and the target's own bunker, and treated every bunker as a small circle while the screen draws wide bricks.
- Now: bunkers in the engine are the exact shapes and sizes the screen draws (the screen draws from PB.bunkers). No shot at a player passes through any bunker. A stopped player shoots from, and is hit at, the left or right edge of his own bunker; a runner only where he stands. Paint thrown at someone out of sight splats on a bunker.
- New test lostest.js: 34,000 shots over 360 points (3 and 5 players, plain and random fields), checked independently: zero through a bunker.
- Balance (even teams): rush/hold/flank still beat each other but closer (hold beats rush 58-38, flank beats hold 55-41, rush beats flank 55-44; before it was about 57-38, 61-37, 59-39). Average point 25.0 ticks (was 25.4), time-outs 5.3% on the plain field, about 12% in 5-player and 16% on random fields (was 10-11%). +10 on every stat wins 62% (was 66%).
- Clear shots hit 50% more often (LOS.k 1.5); a player with nobody in sight moves up after 1 (rush), 2 (flank) or 3 (hold) ticks.
- Fitting sound: the rising beeps are gone. One metal clank and a small latch click.
- Still to do: balance pass on the coach's calls; more time-outs on random fields than before.

## Done 12/26 (late night): builders at the complex (Tray: "it wasn't intuitive to me")
- A Builders card under the site: one row per builder with a hard hat, what he is building, a progress bar and time left, or "free · Ready". Header shows "1 of 2 free".
- You start with 1 builder. Hire a 2nd for $6,000 and a 3rd for $30,000 (first-guess prices); each builder is one job at a time, so more builders means building several things at once.
- Old saves with a build in progress carry on.

## DIRECTION CHANGE 12/26 (late night) — Tray: "paintball has become secondary to everything else... I got to go play paintball so I can upgrade my stuff again." "It doesn't feel realistic. Just the paintball part." Both how it plays and how it looks.
- Ruling: PARK THE TYCOON SIDE. No new buildings, careers or shop features until the match is the part he would play for its own sake. Next sessions go into the match alone.
- Target shape of a point: breakout (sprint to bunkers, back men shoot lanes) -> standoff (snap shooting from the edges) -> push (someone runs a man down), and it has to look the part.

## Done 12/26 (late night): first pass at the match rebuild
- Players are people seen from above (shoulders in team colour, masked head, marker held out), not dots. They face their target, lean out of the bunker to shoot, legs move when they run, hands up and greyed when out. Paint is a short stream of three balls.
- The push (PB.PUSH): once a side is up a body, or past 60% of the clock, its nearest free player runs to the side of an opponent's bunker and shoots him point blank (3x). One runner per side at a time. "PUSH!" shows over him.
- Measured (even teams): 96% of points have a push, about 1.9 per point; the runner tags his man 27% of the time and is shot on the way 35%. +10 on every stat wins 65% (back up from 62). Time-outs 5% plain, about 9% in 5-player and on random fields (better than before line of sight). Rush/hold/flank still beat each other.
- Match queue, not built: a real breakout (back men laning the runners is still only odds); snap-shooting duels with players ducking in and out; opponents making calls; the player choosing who pushes and when; a balance pass on coach's calls; sound in the match; a closer camera.
- Parked from tonight: Players tab vs recruits question, concessions/gym/pro shop on the home field.
- Fitting sound lowered again (Tray: too sharp and high; wants a low clank): 185 Hz steel bar, dull thud on the strike, most energy under 600 Hz.

## Done 12/26 (late night): coach sets the break; calls always heard (Tray: "People aren't listening... it doesn't feel like my odds are improving by me coaching." "I'd like to tell people which bunker to run to." "And set the opening positions.")
- Coach it now opens on a set-up screen before every point, including the first: pick a player, tap a bunker on your side (yellow rings), he runs there off the break. Two players on one bunker trade. A plan button (Rush/Hold/Flank) clears the spots back to that plan. Spots are remembered (S.opens) until changed. Sim it ignores them and plays the plan.
- Calls are always heard (PB.hearOdds = 1). Measured with every call heard, even teams: the right call is worth about +4 to +7 points of win chance when even, +7 when a body up (push the Mid, or cover with the Front), +10 when a body down (hold the Mid). Wrong calls cost up to 4.
- HONEST RESULT, NOT DONE: choosing bunkers cannot beat the stock plans yet. Best openings found by search win 49% vs 51% for plain Hold; bad ones (everyone on the 50) win 25%. So today the set-up screen is control without an edge. Coaching beats Sim only through the calls.
- Next for the match, in order: (1) make the break matter: show where they set up last point and make position a real counter (lanes that catch runners, crossfire on a bunker, a spot that sees their favourite bunker); (2) mid-point "go to that bunker" call; (3) bigger field (Tray: "the field just feels small"), 30 seconds for a coached point; (4) opponents that adjust.
- Careers page now says why two players in the same job differ: each row shows his Stamina (drives energy lost at work) and his raises from steady work (drive pay). Tray's case: 1,277 vs 1,179 is 3 raises vs 2 (1.3/1.2). Old saves can hold up to 5 raises; new ones stop at 2.

## Done 12/26 (late night): bigger field (Tray picked this before "position as a counter")
- The match field is about a quarter taller on screen (10:13.4, was 10:10.6) and the players and bunkers are about a fifth smaller, so there is more open ground between cover. Engine geometry (PB.GEO) matches the drawing.
- A coached point plays about three times slower (520 ms a tick, was 170), roughly 12 to 25 seconds a point; Speed x2 and x4 still work. Sim it playback is unchanged.
- Tried adding four more bunkers to the plain field: it broke rush/hold/flank (rush started beating hold), so they are NOT in. More bunkers need the plans re-tuned first.
- Measured after the change, even teams: hold beats rush 58-41, flank beats hold 60-42, rush beats flank 53-44; average point 24 ticks, time-outs 4%; +10 on every stat wins 65%. Calls with the new field: Hold is now the strongest call (+8 to +13 when even, +10 when a body down); Push only helps the Back when a body up.
- Still open: position as a real counter; mid-point "go to that bunker"; Vision stat (mask) and folding smarts into Communication; more bunkers with re-tuned plans.
- Star training price climb cut from 40% to 15% a star (Tray: 'my career training got stupid expensive'). Pay per star still +8%.
- Playback smoothed (Tray: 'feels jumpy' at speed 1): Sim playback 320 ms a tick (was 170), coached 680 (was 520); players turn smoothly instead of snapping to face a target; legs move slower; the lean eases over the whole tick.
- HQ week-plan cards overflowed the screen once daily pay reached five figures (Tray's photo: +$52,581 pushed Split off the edge). Cards now share the width evenly, the number shrinks to fit, and amounts over $10,000 show as $52.6k.

## Done 12/26 (late night): no more standing toe to toe (Tray: "there's never going to be 15 shots where people are standing in front of each other dancing. People are going to stay behind bunkers.")
- Cause found by measuring: an average point had 4.2 ticks with two opponents within a bunker's width of each other, trading paint at normal odds (two men either side of the same bunker, or a runner parked beside his mark).
- Now a close fight is over at once: the man who ran someone down tags him 80% of the time; anyone else that close hits 42% a shot (68% for a Rush team), and a player picks whoever is on top of him first. Down to 0.7 ticks a point.
- A runner whose man is out ducks behind the nearest bunker, he does not stand in the open.
- Balance after: hold beats rush 53-44, flank beats hold 53-45, rush beats flank 53-43 (margins smaller than before); average point 21.6 ticks, time-outs under 2%; +10 on every stat wins 61% (was 65) because close fights lean on dice. To fix next: make the close fight depend on Speed and Accuracy.
- Still not realistic: every player fires every tick. Real players snap-shoot (pop out, a few balls, tuck in). Queue: shoot in bursts with pauses, tucked players cannot be hit.
- Gear room: the Sell button only showed for a marker nobody carried, and after a sale the view jumped back to the first marker (usually carried), so it looked like selling had stopped working (Tray). Now every marker has Sell (a carried one says who drops to a rental) and after a sale the carousel stays on the next marker. New test selltest.js.
- Rack held 8 markers but the roster holds 10 players (Tray: 'more people than rack slots'). Rack is now 12: one each and two spares.
- Team screen field now shows the 5-player lineup too (Tray: 'I've got a 5-person team but my lineup card only has a spot for 3'). A 3-player / 5-player switch sits above the field once the roster has five; it follows the tournament in progress; tap-tap swaps work on whichever lineup is showing. The old 5-player list card is gone.

## Done 12/27 (overnight, Tray asleep): full sweep. Reading taken: "running efficiently" = speed, size, errors and layout on every screen; "give the entire UI an update" = a consistency and fit pass, NOT a new look (he has said he likes the gear room and the builders; a restyle needs his say).
- Sweep tool (/home/claude/game/sweep.py): loads a late-game save (10 players, $1.7m, long names, stars, two builders) and visits 18 screens at 390 and 320 wide, checking for anything off screen, clipped text, sideways scrolling, slow draws and errors.
- Results: no errors on any screen; every screen draws in 25-85 ms; download is about 100 KB compressed; the save holds only the current week's ledger so it does not grow; server saves are batched (one write at most every 1.2 s).
- Fixed: the bench scrolled sideways once it held more than four players; it now wraps into rows of four. The page can no longer slide sideways.
- Not changed: colours, type, layout of any screen.
- Could not verify: how big a save gets after a full season (the automated play-through stalled on week 1).

## Started 12/27 (overnight): first-person version (Tray: "start working on the first person shooter version"; "PvE, you're the coach; PvP, you're in the game taking the spot of one of the players")
- Ruling recorded: two modes. Coach mode is the manager game. "In the game" puts you in one player's spot.
- Built: fps.html, a stand-alone first-person prototype of ONE moment of paintball: you behind one bunker, three opponents behind theirs. Hold LEAN (left or right) to lean out, tap where to shoot, let go to tuck in. Tucked you cannot be hit; leaned out you can. Paint takes time to fly both ways. 40 balls. Win by tagging all three; lose if paint lands while you are out. Keeps a win streak on the device.
- It reads the team colour, the Front's name and his Accuracy from the manager save (read only) and writes nothing to it. Linked from Account > Prototype.
- Tested by script on a phone-size screen: starts, tucked shots do nothing, leaning and shooting tags an opponent, getting hit ends the point, no errors. NOT played by a person.
- Honest scope: this is not yet a shooter you move around in. No running between bunkers, no teammates, no other real players, no 3D engine. "PvP" as real people against each other needs live networking, which is a separate, larger job.
- Next steps if he likes the feel: (1) move bunker to bunker by tapping one; (2) teammates and the match engine's positions, so a coached point can be played from one player's eyes; (3) only then, real players.

## 12/27 morning: Tray's answers and new direction
- First-person version: next step is MOVING BUNKER TO BUNKER (not teammates yet).
- UI: he wants a NEW LOOK: mock up two or three screens for him to pick from before touching the game.
- "The real gap is still the season; there should be some set schedule with win rate then the grand tournaments should be invite only."
- "The game is very monotonous atm; we need paths that are not just click the same 20 buttons every week."
- "Having the same people is safe but stalls the game. People age out, decide to quit, get recruited somewhere else." (NOT BUILT YET: roster churn at season end.)
- His picks (asked, 2 options each): League schedule; top three tournaments invite-only; weeks that differ.

## Done 12/27: the season (v1)
- A team joins a league once it has won the Backyard Brawl (existing teams join on their next load, in the division matching their level). Before that the game is unchanged.
- A season is 12 weeks on a set calendar: L L Camp L L Sponsor L L Tryouts L L Finals. Eight league matches against the same four rivals, each twice. One match a week, 3- or 5-player, free to enter; a win pays 20% of the division's top prize, a loss 5%.
- League table ranked by WIN RATE (then wins). The other rivals play each other each league week.
- Divisions are the six old levels (Backyard, County, State, Regional, National, World). Top two go up a division. No relegation yet. League prize money for 1st, 2nd, 3rd.
- Grand tournaments (Regional Major, National Championship, World Cup) are INVITE ONLY: finish top two and you are invited to the one above your division, in finals week. Winning it makes promotion certain. Backyard Brawl, County Open and State Cup stay open on any week that is not a league match.
- Weeks that differ: Training camp (every player +1 to one stat, +2 with a gym, or a full rest), Sponsor day (fans or cash), Tryouts (sign one of three for free). Each is one choice that uses the whole week; a normal work/train week is always allowed instead. Non-league weeks can end without a tournament.
- Screens: season header, 12-week strip with W/L, this week's card, the table, on the Tournaments tab; HQ shows what this week is and the special-week choice; season review banner on HQ.
- New test lgtest.js plays a full season through the screens. Six older suites run on the pre-season rules through a test-only storage key (paintball-manager-classic); nothing in the game sets it.
- First-guess numbers: league pay, camp gains, sponsor day amounts, rival strength (division level -3 to +3).
- Known gaps: no relegation; rivals do not change during a season; a World-division team never sees the Regional Major or Nationals again; league opponents do not use the field/weather variety beyond the weekly field; prep days are still the same five buttons on league weeks.
- NEXT (waiting on his say-so): roster churn at season end (ages, retirements, players quitting, rivals recruiting your players).

## Done 12/27: impact wrench sound; screen sliding sideways (Tray: "can we just use a wrench like a tire change?"; "his son ... can not see his money. It is like the screen keeps recentering and the money auto drags off the screen")
- Fitting sound is now an impact wrench: a motor buzz with about 30 hammer knocks a second, one long burst and one short one. Checked by measurement only (0.6 s, 12 knocks, silent gap between bursts), not by ear.
- Sliding screen: NOT reproduced here. Likely cause found and removed: the game used the browser's scrollIntoView to bring a highlighted button into view, which also moves the whole page (sideways or up) whenever anything pokes past the edge, and the yellow pointer dot on a full-width button poked 7 px past the right edge. Changes: pointer dot moved inside the button; the game now scrolls only its own list, up and down; the page itself is pinned (fixed app frame, no page scrolling) and snaps back if it ever moves; the list cannot scroll sideways.
- Check: forcing a sideways shove on every tab leaves the money box in place (it did on the old version in my test too, which is why this is "likely", not "proven"). Sweep now reports no screen wider than the phone.
- Tests: every older suite now runs on the pre-season rules (the test-only key), because suites that play several weeks could randomly win the Backyard Brawl, join the league and then fail for unrelated reasons (seen in moodtest and careertest). lgtest covers the league. tourtest.js is a stale suite for the old tutorial and is not part of the set.

## Done 12/27: take over a player in the 2D match (Tray: "I love the ability to control a game now! Is it possible even in 2d to control a player?" then picked it over roster churn)
- In Coach it, the set-up screen now has two buttons: Coach point N, and Play as <the picked player>.
- Playing: tap a bunker = run there (exposed while running). Tap an opponent = lean out and shoot him (only if there is a line; opponents he has a line on are ringed). Tap his own bunker or the Tuck in button = tuck in. Teammates and opponents run on the normal engine.
- Rules (engine, all behind p.you so ordinary points are byte-for-byte unchanged): tucked in, he sits tight to the back of his bunker and no settled opponent up the field has a line; he never shoots unless told; he never joins the automatic push or moves up on his own. Snap shot: the first tick out he is 65% harder to hit and his aim is 15% down; from the second tick his aim is +25% and he is fully exposed (PB.YOU, first guesses).
- The point runs one tick at a time at 520 ms a tick while you play; no time-outs for calls in a point you play. Speed button is off while you are alive. If you are tagged the point plays on without you. Skip hands him back to the engine.
- Reload in the middle of a played point restarts that point from the horn with the same dice (your taps are not saved). Known and accepted for now.
- Measured (youbench.js, 1,500 even points, scripted players, not people): hiding all point drops the team to 19-26% wins; "stay out and shoot the nearest man in sight" gives 47% (Front), 51% (Mid), 54% (Back); snap in-and-out gives 43-49%. So control is worth about what the engine player was worth; a person choosing moments could beat it. Not tested by a person.
- Tests: youtest.js (engine rules), youtest.py and you2.py (browser: run, shoot, tuck, tagged, reload, skip). Full set passes; ladtest has a small random failure rate that predates this (it needs a 95-rated team to win its first knockout match).
- Not built: ammo; teammates reacting to you; playing in a Sim match; a mid-run change of mind costs nothing.

## Done 12/27: new look applied (Tray picked C, Poster ink, from the three mockups)
- One block of style rules at the end of the stylesheet: cream paper, 3px ink outlines on cards and plan buttons, 2px on smaller blocks, Bungee for buttons, section labels and tabs. No layout or markup changed, so rolling back is deleting that block (or going back to version 67).
- Sweep at 390 and 320 wide: no screen wider than the phone, no clipped text, no errors. Looked at HQ, Team, Gear, Events, Careers, Complex, player card, Staff.
- Not restyled on purpose: the gear room (dark, he likes it) and the match field.
- Mockup canvas: https://claude.ai/artifact/PjEk3Pp9gu1XFjE4bD6Sem
- NEXT (his call): roster churn at season end. Match queue still open: position as a real counter, mid-point "go to that bunker" call, balance pass on calls.

## Done 12/27: lesson, paint and teammates that react (Tray: "I love controlling but can we get an ingame tutorial" + picked "ammo, and teammates who react to what you do")
- LESSON: the first time you play a player, once he is behind his bunker the point pauses and a yellow card above the field walks four steps: tap a ringed opponent, tuck in, run to a bunker, done. The point stands still until each tap. Skip on the card; "Show the lesson" under the field brings it back. Seen-flag is on the phone (paintball-manager-youtut), not in the save. If you are tagged mid-lesson it shows again next point.
- PAINT: 8 bursts in the hopper, 2 pods (24 bursts a point). One burst per tick of shooting. Empty hopper reloads by itself when tucked in (2 ticks); Reload button swaps a pod early. Dots under YOU show the hopper. PB.YOU.hopper/pods/reload, first guesses (6 was tried and was too tight).
- TEAMMATES: (1) cover: while you run, any opponent a teammate has a line on shoots at you 35% worse; (2) focus: teammates favour the man you are shooting at; (3) fill: when you move up, the settled teammate behind you takes the bunker you left (not one told to hold). All only when someone is taken over; ordinary points unchanged (checked same-dice).
- Measured, scripted not human, 1,200 even points: engine alone 50%; taken-over with paint 44-50% depending on position and habit; with no paint limit it was 49-54%. So paint costs a few points and a careless player is slightly worse than the computer.
- Tests: youtest.js (now with paint), tuttest.py (lesson steps in a browser). Not tested: reload button by a person, lesson on a short phone (card pushes the field down; it sticks to the top when scrolling).
- Not built: gear changing hopper size; teammates calling out; playing during a Sim.

## Done 12/27: team practice v1 (Tray: weekly team training by a quick game or a wheel; "his son loves the old Guitar Hero-style games"; picked pop-out targets + bunker-call memory; cap rises with division, "never say max")
- HQ card, once a week, not during a tournament: three drills or Spin. New file practice.js (drills and wheel, no save access); game.js turns the score into points.
- Drills, 20 s each: Snap shots (tap opponents popping out of bunkers, own players cost double) -> ACC. Coach's call (repeat a string of 3, 4, 5, 6 bunkers) -> SPD. Rhythm run (three lanes, tap on the line, hold the long ones) -> STA.
- WHY Coach's call trains Speed, not Communication: Communication and Teamwork are still hidden stats the match does not use (the game never switches them on). Move the drill to Communication when that stat goes live.
- Points: play 65 (worst) to 110 (perfect); wheel slices 35 to 80, average 54. Coach staff adds 10% a level. Every player on the roster gets the points toward his next +1 in that stat (kept in p.xp).
- Next point costs 30 x 1.05^(stat-30), and four times that once the stat is at the division's line (62, 68, 74, 80, 86, 92). No "max" is ever shown; 99 is still the engine's ceiling.
- His ruling: the wheel SHOULD feel like less; the game has no clock so skipping only slows you down.
- Quit (the X) gives nothing and leaves practice available, so a bad run can be abandoned and retried. Known; tighten if it gets abused.
- NOT DONE, on purpose: the per-player train buttons in prep week are still there, so there are two ways to train. Remove them once practice has been played and feels right (his call).
- Tests: practest.py plays all three drills and the wheel in a browser (reads the lit bunkers off the canvas for Coach's call). Full set passes. Not played by a person; no sound.

## Done 12/27: Snap shots too hard (Tray played it: "hard on the tap and shoot... Early was easy; then on a track pad became impossible")
- Cause: by the end each head showed for 0.63 s with a new one every 0.46 s. Fine for a thumb, impossible for a trackpad.
- Now: heads stay 1.35 s easing to 1.0 s, a new one every 1.0 s easing to 0.74 s, tap area 25% bigger. Played with a mouse or trackpad (detected from the first tap) everything gets 60% more time.
- Rhythm run now also takes keys on a computer: A S D (or arrow keys, or 1 2 3), hold for the long ones.
- Tray also noted "I still have the ability to run a day": the per-player day buttons are still there next to team practice. NOT changed; waiting on his pick (trim to work/rest only, or drop days altogether).

## Done 12/27: 3D first-person game, v1 (Tray: "we need to build the 3d pvp game variant. I want a 1st person shooter. Or 3rd person, whichever is easier atm." Controls he asked for on a computer: "AWSD moves. Space bar fires track pad looks.")
- Went FIRST PERSON (no own character model, no chase camera). "PvP" read the way he defined it earlier: you are in the game as one of your players. Teammates and opponents are the computer. Real people against each other online is NOT built: it needs live networking and his no-chat ruling applied; a separate, bigger step.
- New page arena.html + arena.js (ES module) + vendor/three.module.min.js (three.js r160, MIT, licence file beside it). Linked from HQ (one slim row), Account, and the what's-new card (news items can now carry a Play link). Old fps.html is still in the repo but no longer linked.
- Reads the manager save (team name, colour, mute, plan, lineup names and effective stats). Writes NOTHING.
- Field: 28 m x 38 m, built from PB.bunkers(FIELD0, 3): the same 15 bunkers and footprints the engine uses for line of sight. Brick/box = boxes, can = cylinder, dorito = steep four-sided wedge; all 2.0-2.4 m tall so cover is side to side (no crouching yet). Snake on the left is low scenery (solid here, unknown to the engine). Netting and start gates.
- ENGINE real-time mode (engine.js, X.rt = { m: 2, T: 14 }, tick = 0.19 s): each tick moves 1/m as far; hit chances, push timing and patience stretched by T; a runner keeps chasing a mark that moved. A player marked free (p.you + p.free) is never moved or fired by the engine, and paint aimed at him comes back as a shot with its chance (ch). PB.tagOut(X, who, by) for tags made outside the engine. All of it is inert without X.rt: checked same-dice against the old engine for ordinary and taken-over points.
- 3D layer: computer players drawn between ticks, lean out to the bunker edge when they shoot, swerve round bunkers when running. Every engine shot is a real flying paintball (42 m/s, slight drop). Computer-vs-computer hits are the engine's call. Paint at YOU is physical: it hits you only if it reaches your body, so a bunker really protects. A ball "finds you" with the engine's chance x4 standing still, x0.7 moving; the rest go over, short, wide, or trail behind a runner.
- You: 4.3-6.7 m/s by Speed; 8 balls a second, 60 m/s, spread by Accuracy, 200 balls a point, no reload yet. First to 2 points. Out = overhead view and the rest plays at 4x.
- Controls: phone = left thumb stick, right thumb look, FIRE button (dragging on it also looks), and AIM-TO-FIRE (pointing at an opponent with a clear line fires by itself; touch only). Computer = A W S D, trackpad or mouse looks without a click (pointer captured on first key or click), Space or click fires.
- Measured with scripted players (not people): hiding all point, points last about 40-55 s and you are run down at the end; standing still in the open at the 50 you are out about 5 s after the horn; strafing in the open about 17 s; charging straight down a lane about 3 s; running to your bunker on the break is safe. A scripted player who steps out in bursts and aims well wins 10-12 of 14 points with about 1.9 tags a point, so a good player is stronger than the computer right now.
- Tests in /home/claude/game3d: a1.py (loads, screenshots), a2.py (scripted policies, needs __arena.advance), a3.py (keys, touch stick/look/fire, aim-to-fire, point and match flow). Chrome needs --use-angle=swiftshader and a local http server (modules do not load from file://).
- NOT done / known: no crouch, no reload, no radar, no names over heads; opponents stand still while leaning (easy targets); opponents' stats mirror yours; plain home field only; 3-player only; no link to tournaments or the save (nothing earned); portrait works but sideways is far better; not played by a person on a phone or a Mac.

## Done 12/27: training camp and HQ (Tray: "Training camp needs to be worth more than a 1... It needs to be something to look forward to." / "HQ does not need a team Rating that goes on the Team page")
- Camp: every player +4 in the picked stat and +1 in the other two (+5 with a gym), no health cost. Was +1 (+2 gym) and -10 health.
- HQ: team rating / record / lineup card removed. Rating and record are in the header; the Team page shows the lineup and its rating.

## OPEN DECISION 12/27: the week (Tray: "So everyone works every week; then we decide what is trained additionally? The clicks for everyone are a pain." then "is that the right call? We had a decision to make improve or work or rest.. You had to manage the money, training moral.. We are taking that out.")
- My answer to him: keep the decision, cut the taps. One choice a week for the whole team (Earn: full pay, practice normal / Train: little or no pay, practice about double / Rest: little pay, health and morale back, practice less). Per-player buttons become an optional override on the player card. Day-by-day running goes. NOT BUILT; waiting on his go. Both ways of training currently count and stack.

## Done 12/27: sponsor week and sponsors (Tray: "I see sponsor week but what do you do? I do not even see sponsors anymore." / "Players and staff do not go on the home page.")
- Cause 1: the special-week choice (camp, sponsor day, tryouts) only showed on day 1; run one day first and it vanished for the week ("You ran a normal week instead"). Now it stays at the top of HQ all week until picked, and picking it NO LONGER uses up the week: it is a bonus on top of a normal week.
- Cause 2: sponsors were under Team > "Fans". The tab is now "Sponsors" (sponsors first, fans card below). Sponsors still need a team manager (Staff), which unlocks after the first staff tournament.
- HQ: the team rating / lineup / "Players and staff" card was already removed in v72. Still on HQ: the Staff meeting card and the per-player day buttons in prep week; those go with the open decision about the week.
- lgtest updated for the new special-week rule.

## Done 12/27: 3D game, first feedback (Tray: "really good 1st pass. The shooting is real!" / "The cursor does not go away and moves at a different speed than the crosshairs." / "The aim at short range is low and right. I just watch the balls to see where to adjust. Even at long range the accuracy is very good.. Maybe to good")
- Cursor: the pointer was not being captured where he played, so he saw it drift while the view turned. Now it is asked for on the Play-as tap, every click and every key; the cursor is hidden while playing either way; and if the browser will not capture it, holding the (hidden) pointer at the left or right edge keeps the view turning. In test Chrome the capture succeeds on start. WHY it failed for him is not known (browser not confirmed; an in-app or embedded browser can refuse capture).
- Aim: the marker sits right of and below the eye and every ball used to be thrown at a point 45 m out, so close shots landed about 19 cm right and 16 cm low. Now each ball is thrown at whatever the crosshair is on (first bunker, opponent or ground along the line; never nearer than 3 m). Measured at 2.6, 3.6 and 4.6 m: within 5 cm.
- Accuracy at range: scatter about doubled (Accuracy 50: 0.66 m side to side at 37 m, was about 0.3), his paint flies at 55 m/s (was 60) and drops more (0.9 m low at 37 m, was about 0.6). Better Accuracy still tightens it; running still widens it 1.6x.
- Open decision on the week: he asked for pros and cons; my recommendation sent: four plan cards on HQ (Earn / Train / Split / Rest) and one Run the week button, low-health players rest automatically, per-player buttons move to the player card, same five-day maths underneath. Waiting on his go.

## Done 12/27: 3D game, the view turning by itself (Tray: "At time the Horison just gets lost it is like i am trying to look around but i am not giving it the input" then "i think i figured it out when you are not touching the mouse pad it turns")
- Cause, confirmed by his own test: the v74 fallback for a pointer the browser would not capture. With the hidden pointer resting near the left or right edge, or outside the window, the view kept turning with no input. REMOVED: nothing turns the view by itself now.
- In its place: a "CLICK TO AIM" note whenever the pointer is not captured (one click captures it; Esc releases it), and the arrow keys (or Q and E) turn the view as a keyboard fallback. A W S D still move.
- Also: up-down look is limited to about 34 degrees so the horizon is always on screen, and is 25% gentler than side to side; freak jumps from the browser (over 220 px in one event, and the first two events after capture) are ignored; two-finger trackpad scroll, pinch and swipe-back are blocked during play.
- Being tagged is now obvious: a splash of their colour, and an "OUT · WATCHING" banner that stays up while you watch from above (the crosshair hides). Before, the OUT text went after 1.6 s and the camera then flew overhead with no explanation.
- STILL UNKNOWN: why his browser does not capture the pointer (which browser, or whether he opened it inside another app). The click-to-aim note will show if it is not captured.

## Done 12/27: 3D game, a real fight and enemy skill levels (Tray: "make it a real fight. We need a way to scale the enemy skill")
- SIX LEVELS, named after the divisions: Backyard, County, State, Regional, National, World. Picked on the first screen (buttons 1-6); kept on the device under its own key (paintball-arena-level); starts at your team's own division. After a win the end screen offers "Next: <level>".
- A level sets: the opponents' stats (that division's rating: 38, 51, 64, 76, 86, 94) and five fight settings in arena.js SKILL: aim (how sure paint aimed at you is: x0.6 to x7), react (how long you can be in sight before they open up: about 1.0 s down to 0.2 s), out/in (snap-shooting rhythm), supp (how long close paint keeps them down), duck (how long you can hold the crosshair on one who is watching you before he ducks: never at Backyard, 0.45 s at World).
- Opponents now: snap shoot (lean out, fire, tuck in; engine real-time skill, X.rt.sk); show about half a body when leaning; lean out and LOOK at you before they fire (your window); duck when your paint lands close or flies past (you can pin one down, he then gets one clear look before he can be pinned again); duck if you hold the crosshair on them; weave when running, and a runner is a smaller target.
- Your paint: scatter up again (Accuracy 50: about 0.021 of a radian) and it wanders more past 15 m (twice as wild at 40 m).
- Measured with a scripted player meant to be like a decent person (runs to his bunker, 0.4 s to react, rough aim, steps out for 1.6 s at a time), 18 points a level: County wins 16 of 18 and is tagged in 3; Regional wins 13 and is tagged in 7; World wins 6 and is tagged in 12. Before this change the same sort of player won about 13 of 14 at every level. Not played by a person: the levels are a first calibration.
- Engine: PB.suppress(X, who, ticks); snap/react only run when X.rt.sk is set. Manager matches checked same-dice: unchanged.
- Tests: a2.py takes level, reactS, outFor, cycle; a6.py checks the level picker, stats and the Next button.
- Still not built: crouch, reload, radar, flanking moves by opponents, your teammates getting better with level, playing this as the real match in a tournament.

## Done 12/27: real matches in 3D (Tray: "can i play 1st person in the actual game progression?" then "build it")
- Any 3-player match (tournament or league) has a third button under Sim it and Coach it: "Play it in 3D · first person". Not shown for 5-player matches or the first practice match.
- How it works: the manager writes a hand-off (key paintball-arena-match: match id, both teams' names and stats as the manager computes them, your plan, their style and plan, the score so far, tiredness, the coach's opening spots) and opens arena.html?m=1. The 3D page plays the points against that real opponent (first to 2, carrying on from the score so far), and after every point writes a result (key paintball-arena-result: who won each point and who tagged whom). It still never touches the save. Back in the manager, arenaReturn() (called from render) checks the match id and books the points through the same bookMatch as any match: win or loss, prize, bracket or league table, fans, health, player records, growth.
- Their level in 3D comes from their rating (nearest division), so no picker in a real match. Their stats are their real stats; tiredness per point is the manager's; your teammates run to the opening spots you set in Coach it.
- Leaving part-way (the X): the points played are kept, the manager shows Continue the match with the score, and you can sim, coach or go back into 3D. Those points still count on player records when the match is finished.
- A finished result that never made it back (tab closed) is picked up the next time the manager opens.
- HIS RULING: a good player beating teams above his rating, and so moving through the game faster, is WANTED: "I am hoping for this player skill advancing the game faster is what makes people think they need to play and come back faster."
- Tests: m1.py plays a tournament through the 3D page in a browser: win 2-0, leave after one point and return, lose 1-2. All booked correctly. Full manager set passes.
- Known limits: the 3D page plays the home-field layout whatever the event's field or weather; with the pointer captured on a computer, press Esc before clicking the X.

## BUILD QUEUE additions 12/27 (Tray asked for both to be queued)
- 3D: 5-PLAYER matches (engine supports five; the 3D page builds PB.bunkers(F, 3) and three-a-side figures only; needs the 5-lane field, ten figures, and the Play it in 3D button opened to 5-player events).
- 3D: MORE MAPS (build the 3D field from the event's own field instead of always the home field: length, width, bunker mix, snake, extra bunkers; then weather: rain, wind, heat, cold).
- Already queued for 3D: crouch, reload, radar, opponents that flank, teammates that improve with level.

## Done 12/27: 3D game, the pointer and the crosshair (Tray: "we have to figure out the mouse cursor locking to the cross hairs.")
Two faults of ours found by test in Chrome, both fixed:
- Being tagged let go of the pointer. From then on it came back only on a click or one of a short list of keys. Now only the end of the match lets go; each new point asks again; any key, click or button asks.
- Mouse buttons were listened for on the touch overlay only. While the pointer is captured its events go to the canvas, so letting go of the button never arrived and the marker fired until empty. Now handled for the whole page.
Added:
- Fallback where a browser will not capture: a two-finger swipe looks around (no screen edge). The note under the crosshair then says so; inside a frame it says to open the game in its own tab.
- One grey line on the first screen: browser · own tab or inside a frame · aim capture ready or not. For Tray to read out if it still fails.
Checked (p1–p4.py, a3, a5, a6, m1): capture on start, kept when tagged, back on any key after a release, firing stops on button up, held key makes 5 requests a second not 40, two-finger look works and nothing turns with no input, phones unaffected, real matches still book.
NOT KNOWN: which browser Tray plays in and whether it grants the capture. Only Chrome on the test machine was tested; the Esc key could not be tested there.

## Done 12/27: promotion prices cut 20% (Tray, on a $58,140 Resident to Doctor promotion at Regional: "It is like the cost keep raising." Offered 40% or leave it; his ruling: "cut every promotion price 20%")
- COURSE_WEEKS 10 to 8. Every promotion and every extra-training star is 20% cheaper. Changing field keeps its own fee.
- Resident to Doctor is now: Backyard 2,860 / County 7,160 / State 18,600 / Regional 46,510 / National 107,330 / World 250,430.
- Why the price rises (unchanged, told to Tray): prices and pay both scale with the division, and each step costs about 1.6 times the one before.
- Full manager set passes (28 suites).

## Done 12/27 (first three maps; three more queued): 3D maps and team sizes (Tray: "Build out more 3d maps. Warehouse / Woods / Paintball course with abandoned vehicles and planes. get 5v5 up and going and 7v7 and 10v 10"; then "do not copywrite or get us in legal trouble but use these maps for imspriration" with pictures; then "army map with tanks like WWW2 style. Apocalypse map. Old west town")
- Calls made and told to Tray: 5v5 works in real matches and practice; 7v7 and 10v10 are 3D practice only (no manager format, guests fill the team). Pictures are ideas only: no layouts, names, logos or art copied; no film or game titles as map names; tanks carry no real insignia.
- This release: Warehouse, Woods, Boneyard (vehicles and planes) + 3, 5, 7, 10 a side. NEXT RELEASE (queued, told to Tray): Army with tanks, Apocalypse, Old West town.
- Engine done and checked (game3d/same.js): formats 7 and 10 (PB.FORMATS, PB.fmtOf, k = how much wider the field is), map-defined cover (field.kinds, rk, ck, set), PB.fieldSize, wide-field distances (X.kx), 3D run speed (X.rt.v). 1,600 same-seed 3- and 5-player points identical to the engine before.

## Done 12/27: Staff locked for ever in a high division (Tray: "what do i hae to do to get the regional invite?" then "well that is a problem as i am well in the game and have not unlocked staff")
- Cause (ours, from the seasons build): Staff and sponsors needed a Regional Major WIN, the Regional Major became invite only, and the invite went only to the tournament ABOVE your division. A team placed in the Regional League or higher could never be invited to it. Same dead end for the Nationals and level 3 buildings.
- Fixed: Staff and sponsors open on reaching the Regional League (or winning the Regional Major). Level 3 buildings open on reaching the National League (or winning the Nationals). Top two are now invited to the LOWEST grand tournament they have never won, up to the one above their division, so every trophy can be reached.
- New test divtest.js. Full manager set passes (29 suites). Released together with the engine changes for the 3D build (checked identical for 3 and 5 a side).
- 3D built (arena.js): MAPS (field + look + skins), SKIN (cover objects from plain shapes), buildField(map, field, n) rebuilds the scene; setup(map, n) sets the field, figures, names and buttons; roster(n) keeps each of your players in his own position and fills the rest with guests as good as your average. First screen has two rows of chips: map and size (practice only), remembered on the device.
- Maps: Home (unchanged), Warehouse (pallets, pillars, crates, racks, two containers, walls and roof), Woods (trees, boulders, log piles, plank forts, cable spools, a fallen tree, a cabin, fog), Boneyard (stacked cars, drums, truck cabs, helicopter hulls, concrete blocks, tyre stacks, a light plane, a bus; a big wreck and a tower outside the fence).
- Sizes: 3, 5, 7, 10. Field widths at home: 28, 28, 36, 49 m. Opponents and teammates run at the same speed in metres on every map (measured 4.4 to 4.7 m/s fastest).
- Real matches: 5-player matches can now be played in 3D (button on every match). A real match in 3D now uses the event's OWN FIELD layout, in clear weather (weather in 3D still to do).
- Checked: every size on every map plays a point to the end with no errors (a7.py); 5-player tournament match through 3D booked (m2.py: win 2-1, round advanced, records); team built from a real save at every size (a9.py); phone first screen scrolls and the score bar fits 10 a side (a8.py); older 3D checks and the manager set pass.
- Known: once in a while a player on the engine's side stops a step inside the edge of a wide piece of cover (seen 1 player in 2 of 16 runs). 10 a side on the Boneyard draws about 1,000 objects: not tried on a phone. Levels were tuned on Home 3 v 3 only. No person has played any of this yet.

## BUILD QUEUE additions 12/27 (Tray asked; told they come in the next release)
- 3D map: Army, WW2 style, with tanks (plain tanks, no real insignia).
- 3D map: Apocalypse (ruined buildings; no film or game names).
- 3D map: Old West town.
- Ideas from his pictures to use across maps: pipes and culverts, big silos, tents, towers, an X-shaped centre piece, a long snake.
- 3D: weather; 7 and 10 a side in the manager would need new formats and bigger rosters (not asked for).

## Done 12/27 late: two fixes (version 82)
- OUR BUG in version 81: five loops in arena.js still ran over figures 3 to 5 as "the opponents" (your paint hitting them, suppression, aim-to-fire, aim distance, ducking). In 5, 7 and 10 a side most opponents could not be tagged and teammates could. All five now run N to 2N. New check a10.py: at 3, 5, 7 and 10 a side the first and last opponent are tagged by you and a teammate is not. LESSON: after changing team size, search for every literal index, and test the human SHOOTING at every size, not only standing.
- Regional invite (Tray: "We still have a problem i am not invited to the Regional Major. I do not see how. i have won all the tournaments prior multiple times."): the rule is top two in the league, invite in week 12. Could not see his save (the Chrome profile reachable through the extension holds a new team). Built: the locked grand-tournament card now says what gets you in, your place and record, and the week invites go out; in finals week outside the top two it says so; an invite stored under the old rule (the tournament above your division) is put right to the lowest one never won. divtest.js extended.
- OFFERED, not built: a second way in (for example winning the State Cup that season).

## OVERNIGHT 12/27 to 12/28 (Tray: "SO i am going to bed I need you to just run for a bit. what is the build que so we can give you a list to work on")
Order sent to him; work top to bottom unless he sends another: (1) version 82 fixes; (2) the marker: realistic first-person model + air pressure (Tray: "In the 1st-person mode, the gun has to look more realistic. In real life.. When you rapid-fire, the low level gun loses air pressure, which impacts accuracy."); (3) maps: Army with tanks, Apocalypse, Old West town; (4) opponent levels checked on new maps and big teams; (5) 3D reload and crouch if time.
NOT to build without his yes: the one-choice week; a second way into a grand tournament; roster churn; the word cut; 7 and 10 a side in the manager.
Rules while he is away: test before every release; one release per finished piece; write each piece up here as it lands.

## THE LIST, 12/27 late night (Tray, typed before bed: "Build do not stop" and "you good to build for hours or until credits run out?"). Work it IN THIS ORDER. Release each finished piece after its tests pass. Write each piece up here as it lands. His words are quoted.
1. DONE (v82). "Two fixes": tagging at 5, 7 and 10 a side; the Regional Major card says how to get in.
2. DONE (v83). "The marker. A realistic look in first-person model. Secondly, air pressure: rapid fire on a low-level marker loses pressure, so paint scatters and drops. A better body and tank hold it."
3. DONE (v84), first pass. "Three more maps: Army with tanks, Apocalypse, Old West town." + "All maps have to look realistic. Take time to really get it right"
   - HONEST LIMIT to tell him: everything is drawn from shapes and code-made textures; it can look good and solid, not like a console shooter. Beyond that needs licensed 3D models (his decision, legal check).
4. DONE (v85): checked, no change needed. "Opponent levels checked on the new maps and big teams, and adjusted."
5. DONE (v86, v87). "We really need to improve the complex. It looks cheap atm. Make that something the player can take pride in. It is home turf."
   - "The stadium needs to be impressive"
   - "The field needs to have the sponsor logos." / "Choose from tuff or grass" (turf or grass)
   - "The concession stands need menu options and pricing. A chef you can hire."
6. DONE (v88). "We need a way to attract fans." : "Player social media" / "Paid advertising" / "Fan events that take player time"
7. DONE (v89 to v92). "Manager:"
   - DONE (v89). "Player injuries"
   - DONE (v90). "Gear research based on sponsors": "Shoe sponsor that lets you create shoes" / "Maks Sponsor" (mask) / "Maker sponsor" (marker) / "Uniform sponsor" - "This is next we have to look good"
   - DONE (v91). "Staff recruits look like the player side" - "These can not cap out either and all of them have to improve something or give a benefit."
   - DONE (v92). "Hosting tournaments": "Hire the referee" / "Prep the field" / "Set the tournament structure." / "Invite teams" / "Anything a normal event host would do."
Then, unnumbered (he moved these from "waiting on your yes" into the list, so they are approved):
- DONE (v93). "A second way into a grand tournament, such as winning the State Cup that season."
- DONE first pass (v94). "Cutting words across the whole game." - "Animate it? Pop-up cards only when you need the info from the screen you need it" - "Then for things you win, do a pop-up celebration/congratulations."
- DONE (v95). "A real P/L and Balance sheet you can see from the HQ tab" - "Allows for budgeting and spending."
- DONE (v96). "7 and 10 a side in the manager itself." - "Needed to keep the entire team happy. by letting them play."
- "3D: weather, radar, opponents that flank." DONE (radar and flanking v97, weather v98)
- "Legal: written privacy policy and a lawyer's look" Policy DONE (v99). The lawyer's look is Tray's to book: a brief for the lawyer is written (not in this repo).
STILL NOT APPROVED (do not build): the one-choice week (four plan cards, one Run the week button); roster churn at season end.
Sounding-board notes to keep giving him: this is many sessions of work; every new system gets one screen and few decisions; no real brands, people, logos or film/game names anywhere (sponsors are the game's own invented ones).

## Done 12/27 late: the marker and air (version 83) (Tray: "In the 1st-person mode, the gun has to look more realistic. In real life.. When you rapid-fire, the low level gun loses air pressure, which impacts accuracy.")
- First-person marker rebuilt from shapes (arena.js buildGun(tier)): body with rail and back cap, barrel with tip and ring, feed neck, egg loader with lid, regulator, trigger frame, grip, guard, trigger, air tank, two gloved hands and sleeves. A better body (the manager's m0 to m5) wears more team colour. It bobs on the run, lags a little when you turn, and the muzzle lifts on each shot.
- Air: every ball takes pressure, the regulator puts it back. PB.airHold(marker) = 0.7 x body tier + 0.3 x tank tier, 0 to 1. Per ball: minus (0.098 - 0.068 x hold); recovery (1.2 + 1.8 x hold) per second toward full. Low air: balls leave slower (speed x (0.7 + 0.3 air)), so they drop, and wander more (x (1 + 2.2 (1 - air)^1.5)). The shot sounds lower. Gauge "AIR" next to the paint count (white, gold under 0.7, red under 0.45). One-time note "LOW AIR - Fire in short bursts".
- Measured (g1.py): rental on steel, trigger held: air sags to about 0.5, balls 54 to 47 m/s, scatter about 1.5 times; in bursts air stays 0.84 or more. Middle marker held: about 0.8. Best marker held: 0.93.
- The manager hands air and tier to the 3D game in a real match (pack.mine[].air, .gun). Practice reads them from the save; guests get the team average; no save means a cheap marker (0.2).
- Only your own marker has air. Computer players are unchanged. Not seen by a person yet.

## Done 12/28 early: three more maps and a real look for all seven (version 84) (Tray: "Three more maps: Army with tanks, Apocalypse, Old West town." / "All maps have to look realistic. Take time to really get it right")
- New maps (arena.js MAPS, SKIN): Army (light tanks with tracks and road wheels, sandbag walls, ammo crates, fuel drums, tents, pillboxes; a big tank and a canvas truck in the corners; outside: more tanks, a truck, a watch tower, tents, a hut, barbed wire; no insignia anywhere). Apocalypse (broken brick walls, rubble heaps, burnt vans, fire barrels, broken columns, skips; a burnt bus and a fallen building in the corners; outside: a ruined street of tall buildings, bent lamp posts, smoke, a dusk sky). Old West (covered wagons, barrel stacks, hay, outhouses, plank walls, red rocks; a general store and a jail in the corners; outside: SALOON, HOTEL, BANK, LIVERY, BARBER, SHERIFF down both sides, a water tower, cactus, mesas).
- Realism pass on every map: surfaces drawn in code (tex(): speckle, grass, boards, corrugated sheet, brick, sandbags, bark, straw, cracks, windows, cloth, tank track) tinted per object and repeated by size in metres; real shadows from a sun (worked out once per field, since nothing in it moves) plus a soft round shadow under every player; a graded sky with clouds; painted signs; black outline lines removed.
- Speed: weld() joins each field's static parts into one mesh per surface (about 1,000 objects down to a few dozen). Detail level 2/1/0 (shadows and sharp, no shadows, softer picture) steps down by itself if the game draws under 24 frames a second for two seconds while you play; remembered on the device; "Detail: full/medium/low" on the first screen changes it by hand.
- Checked: all 28 map and size pairs play a point with no errors; tagging at every size; real 3- and 5-player matches still book; team from a save; phone first screen and score bar; pictures of all seven looked at.
- HONEST LIMITS: all of it is shapes and code-drawn textures, so it looks solid and clean, not like a console game. The test machine has no graphics chip, so real speed on his Mac and on a phone is not known; the automatic detail level is the safety net. No person has played any of it. Levels are still tuned on Home 3 v 3 only (item 4 next).

## Done 12/28 early: opponent levels on the new maps and big teams (version 85) (Tray: "Opponent levels checked on the new maps and big teams, and adjusted.")
- Computer-only fairness (a12.py, 160 points a cell, equal teams, all 7 maps x 3/5/7/10 a side): the first team wins 41% to 58% (chance spread around 50%), points last 40 s at 3 a side up to about 85 s at 10 a side, almost none run out of time. No map favours an end.
- A scripted decent player (a11.py: runs to his bunker, leans out, 0.4 s to react, rough aim, fires in bursts; 8 points a cell; Home, Warehouse, Woods, Old West at 3, 5, 10 a side) with the no-save team of 50s: against level 2 the team wins 5 to 6 of 8 nearly everywhere; level 4: 2 to 4 of 8; level 6: 0 to 2 of 8. The order by level holds on every map and size. At 10 a side one player matters less, so the result follows the two teams' stats.
- Decision: NO retune. Nothing measured is out of line. Small samples (8 points a cell), and no person has played it.
- FOUND AND FIXED on the way: sounds were queued even when the device had sound held back (no tap yet, or the tab in the background); queued sounds never finish and pile up, and the test browser ran out of memory. Now nothing is queued until sound is running, sound is woken by the first tap, click or key, and at most about 20 sounds play at once.

## Done 12/28 early: the complex, part 1 of 2 (version 86) (Tray: "We really need to improve the complex. It looks cheap atm. Make that something the player can take pride in. It is home turf." / "The stadium needs to be impressive" / "The field needs to have the sponsor logos." / "Choose from tuff or grass")
- New file stadium.js: buildComplex() builds your complex in 3D from the levels in the save: seating (bleachers, a roofed grandstand, a full stadium on four sides) with a crowd sized by your fans, floodlight towers, a scoreboard with your team name, sponsor boards down both sides, your initials at midfield and sponsor names painted on the grass, team benches, a camera tower, food stands, the pro shop, the gym, a car park that fills with fans, and scaffolding with a crane on anything being built. Sponsor names are the game's own invented sponsors.
- New file kit3d.js: the textures and shape builders, moved out of arena.js so the 3D game and the complex share them.
- The 3D game: your complex now stands round the Home field (practice, and real matches on the home field). Other maps are unchanged.
- The manager: the Complex page shows the same model live, turning slowly; drag to turn it. The 3D code is fetched only when that page opens; a device that cannot draw it keeps the old flat picture (the jsdom tests run on that path).
- Surface: Grass or Turf buttons on the field card (S.cx.surface). Look only, no cost, no effect on play: grass has mowing stripes, turf is even and brighter. Shows in the manager and in the 3D game.
- release.sh now also stamps the version on the kit3d.js and stadium.js imports.
- Checked: Complex page at levels 1, 2, 3 draws in 3D with no errors (c1.py), pictures looked at; Home plays at 3, 5, 7, 10 a side with the stadium; older 3D checks and the manager suites that touch the complex pass.
- NEXT (part 2): "The concession stands need menu options and pricing. A chef you can hire."

## Done 12/28 early: the complex, part 2 of 2: food (version 87) (Tray: "The concession stands need menu options and pricing. A chef you can hire.")
- Menu: 2, 3 or 4 dishes by concession level. Ten dishes (hot dog, soda, nachos, pizza slice, popcorn, lemonade, ice cream; burger and wings from level 2; BBQ plate at level 3). Tap a dish to swap it; never two of the same.
- Prices: Low, Fair or High on each dish (x0.75, x1, x1.3). The starter menu at Fair with no chef earns exactly what the stand used to ($0.15 / $0.30 / $0.50 a fan a week), so nobody's income changed. High sells 60% as many (plus 7% for each chef level, up to as many as Fair). Low sells 35% more for less money and brings fans: each Low dish adds 0.4% of your fans a week.
- Chef: hired and trained on the concession card (S.cx.chef). Sells more of everything: +8%, +14%, +20%... toward +40%, never capped. Costs 1,500 x 1.8 per level (1,500 / 2,700 / 4,900 / 8,700 ...). Names: line cook, grill cook, sous chef, head chef, executive chef, then stars.
- Saved as S.cx.menu = [{k, p}] and S.cx.chef. New test foodtest.js. Manager suites pass.
- Not built: a separate price for every level of fan, wages for the chef, food shown in the 3D stadium.

## Done 12/28 early: three ways to win fans (version 88) (Tray: "We need a way to attract fans. 1. Player social media 2. Paid advertising 3. Fan events that take player time")
All three are on the Fans card (Team, Sponsors tab). Two are set once and then run by themselves, so the week did not get more buttons; the third is a real choice each week.
- Adverts (S.ads 0..3): No adverts, Flyers, Radio spot, Billboard. A standing weekly order charged when the week closes, booked as Advertising in the P/L. Base 150 / 600 / 2,000 for +6 / +20 / +55 fans; cost x(1 + 0.6 per tier unlocked), fans x(1 + 0.5 per tier). If the cash is not there the order is cancelled instead of putting the team in debt.
- Faces of the team (S.faces, up to 3 players; p.soc is his followers): they post every week by themselves. Fans a week each = (1.5 + 0.02 x career tags + 0.04 x square root of followers) x tier factor; followers grow 12 for each fan won, so a face keeps getting better and never caps. 8% of weeks a clip takes off (x4), 8% it falls flat (x0.2). Costs him 3 energy a week. The card shows last week's result (S.fanLog). First build was a "post of the week" button; changed before release because a free click every week is exactly the kind of chore Tray asked us to stop adding.
- Fan event (one a week, S.fanEvWk): the whole team gives up a prep day (no work, no training that day; 2 energy each). Meet and greet: free. Kids clinic: costs money, more fans, mood +4 when mood is on. Open practice: needs seating, bigger with a bigger stand. The day shows on HQ as a one-line day result.
- Size check at Regional level: a league win there is 16 to 32 fans; flyers +15 a week, radio +50, billboard +138 for $5,600; three veteran faces about +60; a meet and greet about +40.
- New test fantest.js. All 37 manager suites pass (runall.sh in the test folder; hqtest2.js and tourtest.js are old and have failed at boot since the privacy screen, on every version).
- Not built: sponsors paying for appearances, players asking for more money as they get famous (that is roster churn by another name, which Tray has not approved).

## Done 12/28 early: player injuries (version 89) (Tray, under "Manager:": "Player injuries")
- When: rolled for each starter after every match that counts (Sim, coached, or played in 3D; all go through bookMatch). Only once the team is in the league, so a first-week team never meets one.
- Odds a match: 1.2% fresh, 3.7% at half energy, 11.2% at zero (PB.injuryRisk). So rest is what prevents injuries. The player card shows his risk.
- What: eight mild knocks (twisted ankle, pulled hamstring, tweaked knee, sore shoulder, sprained wrist, jammed finger, bruised ribs, sore back), 1 to 4 weeks. One stat is down 15 while it lasts (PB.INJ.pen), counted inside PB.effective so ratings, odds and the 3D game all see it.
- Healing: one week off each week; two Rest days in a week take off one more. The week it happened in does not count (found in testing: otherwise a one-week knock healed before it ever mattered). "Fit again: name" shows on HQ.
- He can still play. That is the decision: bench him, or play him hurt at a 30% chance it gets a week worse (never past 6 weeks).
- Where it shows: the match result and last-match card, the squad list chip, and one line on his player card.
- Measured: a manager who never rests anyone (energy near zero) gets 2 to 2.5 injuries a season and has a starter hurt about 12% of the time. A rested team gets about one every two seasons.
- Saved on the player as p.inj = { n, k, w, r, f }. New test injtest.js (dice forced). All 38 manager suites pass; a real 3D match books fine.
- Not built yet: an athletic trainer who lowers the odds and speeds healing. That belongs with the staff rework (same list, "Staff recruits look like the player side"); the hook is there (injCare reads S.staff.trainer).

## Done 12/28: uniforms, numbers and gear partners (version 90) (Tray: "Gear research based on sponsors: Shoe sponsor that lets you create shoes / Maks Sponsor / Maker sponsor / Uniform sponsor - This is next we have to look good")
Looking good came first, as he asked.
- Uniform designer (Gear room, Team gear page): eight patterns (Solid, Sash, Halves free; Stripes, Hoops with uniform v1; Chevron, Splat with v2; Fade with v3), ten second colours, front and back drawn live with the team name, a number and a player's name. Saved as S.kit = { pat, c2, lens, shell, shoe }.
- Numbers: every player has his own (p.num, 1 to 99, nobody shares). Tap the #number on his card to change it; a teammate who wears it swaps.
- 3D players rebuilt: arms, gloves, shoes with soles, knee pads, mask with visor and lens, air tank, pod pack, and a jersey painted with your pattern, team name, his number and his name on the back. Opponents get a made-up kit that is always the same for the same team name. Each player is one mesh with one small painted sheet (was seven meshes), so it costs no more to draw: same frames a second as before on every map in the test browser.
- Create a shoe: once the shoe partner opens, name it, pick one of four cuts and two colours. Your players wear its colours in 3D. Masks: five lens tints, black or team-colour shell.
- Gear partners (all invented names): Kitforge Teamwear (uniform, opens with the Backyard Brawl win), Turfhawk Footwear (shoes, State League or County Open win), Clearcrest Masks (Regional), Brasswing Airworks (markers, National). One project at a time; it costs money (1,200 x 1.5 per version) and takes 1 to 4 weeks; each finished version adds +5% merchandise (uniform), +1 Speed (shoes), +1 Stamina (masks) or +1 Accuracy (markers) for everyone. There is no last version. Counted inside PB.effective (S.gear.lab), so ratings, odds and the 3D game all see it. Booked as Gear partners in the P/L. HQ says when a version is ready.
- Gear room now has two pages, Markers and Team gear, so a team with no marker of its own can still reach the uniform (before, cleats and masks hid behind a marker tab).
- 2D matches: your players' shoulders are trimmed in the second colour.
- Legal care: every pattern, number style and shoe is our own drawing. The shoe mark is a paint splat; no stripes, swooshes or other real brands' marks. A web search found no gear company using the four partner names; a first choice for the mask partner sat too close to a registered night-vision brand and was changed. A proper trademark check on all invented names belongs with the "Legal" item.
- Tests: kittest.js (new), all 39 manager suites, every map at every team size in 3D (28 points, no errors), tagging at every size, a real 3D match booked, no memory growth over 24 rebuilds.
- Not built: uniforms shown on the 2D player card art, a marker paint job, away kits.

## Done 12/28: staff are people (version 91) (Tray: "Staff recruits look like the player side. These can not cap out either and all of them have to improve something or give a benefit.")
- Each seat (coach, gear specialist, scout, pit crew, team manager, and a new athletic trainer) holds a person: a name and a level (S.crew[k] = { n, lv, xp }). S.hired and S.staff still carry the level, so every older formula kept working. The home field stays a place with three steps.
- Staff recruits: four people look for work every week, each for a different seat, drawn like the player recruits (name, big level, role, bars for what he does, Sign). Signing one takes the seat from whoever holds it. Fee is 70% of what the courses to that level would cost, so a good recruit is a bargain worth checking for. Better leagues and later seasons draw higher levels.
- No top level. Two ways up: a course (400, 1,500, 5,000, then x2.5 each: 12,500, 31,300 ...) or paid weeks on the job (10 + 4 x level weeks, by himself). Wage grows with level. Titles go on with stars.
- What a level is worth (PB.eLv): 1, 2, 3 exactly as before, then 3.45, 3.83, 4.16 ... always more, never reaching 6. So nobody caps and nobody breaks the game.
- Every seat does something at every level: coach (training odds, growth after matches, practice points), gear specialist (prices, sell-back, fire rate), scout (plan calls toward 99%, up to three more free agents and past level 3 better ones), pit crew (less lost between points; past level 3 the team gains a little each point), team manager (one sponsor per level up to all six, entry fees toward 60% off), athletic trainer (injury odds down 10% a level-worth, and a chance each week to heal a week faster).
- Let go: two taps. Letting the manager go, or signing a weaker one, drops the sponsors he could not keep.
- FIXED, found while here: a money loop. A level 3 gear specialist bought parts at 76% of list (65% with the marker sponsor) and sold them back at 80%. Sell-back is now never more than nine tenths of today's price. Checked across every item, level and discount.
- HQ shows who moved up. Old saves: anyone already hired gets a name and keeps his level; recruits show straight away.
- Tests: crewtest.js (new), stafftest and injtest updated, all 40 manager suites pass.
- MY MISTAKE, caught by the tests before release: rewriting the staff screen cut out the weekly money card function (pnlCard) that sat between two functions. Put back from the backup; a check now compares the list of functions before and after big edits.
- Not built: staff with more than one skill, staff asking for raises or leaving (that is churn, not approved), names on the staff meeting card.

## Done 12/28: host your own tournament (version 92) (Tray: "Hosting tournaments: Hire the referee / Prep the field / Set the tournament structure. / Invite teams / Anything a normal event host would do.")
- Where and when: a card at the top of the Tournaments page. Needs a field at your complex. Once a season, on any weekend that is not a league match (camp, sponsor or tryout weeks, or finals week if you were not invited). Before the league: every 8 weeks.
- Six choices, each one tap, with the price on the button: Teams (4 or 8), Invite (local clubs, league teams, big names: one level down, same, one level up; big names are paid to come instead of paying entry), Purse (small, standard, big), Referees (volunteers, certified, pro crew), Field (as it is, fresh lines and nets, full dress), Tickets (free, $5, $10).
- Three numbers sum it up before you commit: the crowd (and whether the seats are full), what you pay now, what comes in. Stars (1 to 5) come from referees and field.
- The crowd wants to be: (a quarter of your fans + 40 per league level) x teams x who is invited x purse x stars x ticket price. Your seating caps it: 60 standing, then 250, 800, 2,500 by seating level. So the complex is what makes hosting pay.
- Money: costs and the purse are paid when you announce it. When it ends, entry fees, tickets and food come in (food needs a food stand). If your own team wins, the purse comes back. Example at Regional with a grandstand, 3,000 fans, standard choices, 8 teams: a full 800, $12,000 in, $720 + $3,900 out.
- Your team plays in it, on your home field (in 3D that is your own stadium). It is a normal bracket; winning it gives the usual fans but no trophy for the case and opens no door, so it cannot be used to skip the ladder. S.hosted and S.hostWins count them.
- A host's report on the result screen: crowd, fans, each line of money, what the event made.
- All of it is on the books under Hosting. Rules live in PB.HOST and PB.hostPlan (engine), so the numbers are tested without the screen.
- Tests: hosttest.js (new), all 41 manager suites pass.
- Not built: picking invited teams one by one, a name you type for the event, weather on the day, a trophy of your own design. Worth asking Tray which of those he misses.

## Done 12/28: the wild card (version 93) (Tray: "A second way into a grand tournament, such as winning the State Cup that season.")
- Win the State Cup (the biggest open tournament) during a league season and you hold a wild card: in finals week you are invited to your grand tournament wherever you finish in the table. S.lg.wild, cleared with each new season.
- Only where grand tournaments exist for you (State League and up). The invite is the same one the top two get: the lowest grand tournament you have never won.
- Said in four places, one line each: the State Cup card ("Wild card: win it this season and you are invited to the Regional Major"), the locked grand tournament card ("Two ways in: ..."), the result screen when you win it, and the finals week card.
- Tests: wildtest.js (new), divtest updated for the new wording, all 42 manager suites pass.
- This also answers Tray's own case from 12/27 ("i am not invited to the Regional Major... i have won all the tournaments prior multiple times"): winning the State Cup now gets him in.

## Done 12/28: fewer words, info pop-ups and celebrations (version 94) (Tray: "Cutting words across the whole game." / "Animate it? Pop-up cards only when you need the info from the screen you need it" / "Then for things you win, do a pop-up celebration/congratulations.")
- A "?" beside the heading on 14 screens and cards (free agents, careers, staff, sponsors, fans, faces of the team, player card, uniform, gear partners, complex, food, the league, tournaments, hosting). Tap it and a small card pops up with three short lines on how it works; Got it closes it. The explanation is there when asked for and off the screen otherwise.
- The paragraphs those cards replaced are gone from the screens. Explaining words counted on a mid-game save, before and after: Players 67 to 27, Careers 119 to 46, Staff 190 to 114, Sponsors and fans 127 to 73, Player card 159 to 81, Team gear 103 to 55, Complex 137 to 63, Tournaments 150 to 113. In total 1,094 to about 615, down 44%.
- A word budget is now a test: every main screen has a ceiling on explaining words, so new features cannot quietly turn the game back into a page of text.
- Celebrations: winning any tournament, a promotion, winning your league, and earning the wild card each get a pop-up over the screen with a trophy, what you won, and falling confetti in your team's colours. Achievements and unlocks keep their gold bar, which now slides in.
- Animation is kept to those moments (pop-in, confetti, the trophy bobbing) and switches off for anyone whose device asks for reduced motion.
- Also fixed: one opponent team, "Dorito Dust", leaned on a real snack brand (it is paintball slang for a triangle bunker, but the word is a trademark). Renamed Wedge Dust in new games and in saved ones. Marker model names (Trailhead Mech, Volt E1, Featherlite, Anvil HX, Apex Pro) are generic words but should be on the lawyer's list with the sponsor and partner names.
- Tests: poptest.js (new: budgets, every "?" opens, a title and a promotion are celebrated), six suites updated for shorter wording, all 43 manager suites pass.
- Still wordy, on purpose for now: the first-week lesson, the staff meeting card, and the match screen's "more" section. HQ was already short (about 40 explaining words).

## Done 12/28: the books (version 95) (Tray: "A real P/L and Balance sheet you can see from the HQ tab" / "Allows for budgeting and spending.")
- HQ has one new slim card: "Safe to spend this week $X" and a Books button. Safe to spend = cash less the wages due next payday, the advert order and (before the league) the next entry fee. Shown from week 2.
- Books opens three pages in the HQ tab.
- Profit and loss, in three columns: this week so far, last week, and the season to date (S.books.ytd, added to as each week closes, starts again each season). Revenue by line (day jobs, prize money, sponsors, merchandise, food stands, hosting, achievements) and expenses by line (staff wages, entry fees, player signings, player careers, hiring and courses, advertising, hosting), then Profit.
- Capital spending is kept out of profit: markers and parts, team gear, buildings, partner versions and merchandise setup are listed under "Bought to keep · on the balance sheet", then "Change in cash". The older weekly card still shows everything as money out, which is the cash view.
- Balance sheet, as of now, each line saying how it is valued: cash; markers and parts at what they would sell for today; team gear, complex (buildings, builders, chef, merchandise setup) and partner versions at cost; a purse set aside while you host. Owed: wages due next payday and the advert order. Then team net worth.
- Budget: six lines (gear, complex, staff, players, adverts, partners). Plus and minus set a weekly limit; a bar shows spent against it, green then red with the amount over. It warns when the budgets add up to more than is safe to spend. It never blocks a purchase: a budget that stops a kid mid-tap would be the clunk Tray warned about.
- A "?" explains the three pages in three lines.
- Tests: bookstest.js (new: totals match the booked lines, capital purchases stay out of profit, net worth adds up, budget over and under, the season column fills after a week), all 44 manager suites pass.
- Honest limits, for the CFO: no depreciation (gear is at resale, buildings at cost); wages are booked the week they are paid, with the next payday shown as owed; players and staff are not carried as assets. Say the word and any of those can be done properly.

## Done 12/28: 7 v 7 and 10 v 10 in the manager (version 96) (Tray: "7 and 10 a side in the manager itself." / "Needed to keep the entire team happy. by letting them play.")
- Team size is picked once at the top of the Tournaments page: 3 v 3, 5 v 5, 7 v 7, 10 v 10. A locked size says what it needs (that many players; the State Cup, as 5 v 5 always did). Every entry button below follows it: tournaments, the league match, hosting. So each card went from two buttons to one.
- Bigger sizes cost more to enter and pay more: x1, x1.5, x2, x2.75 (PB.sizePay).
- Lineups for 7 and 10 build themselves from the 5 plus the best fit for each open spot, then stay as arranged (S.lineup7, S.lineup10). The squad field shows 3, 5, 7 or 10 and swaps work the same at every size.
- Opponents bring that many players. A league rival keeps five on file; in a bigger match the rest are his club mates, the same ones every time.
- Matches: Sim it with the 2D replay (20 figures at 10 v 10) or Play it in 3D (the 3D game now takes real 7 and 10 a side matches). Coaching in 2D stays 3 and 5 a side: its bunker-by-bunker controls were not built for 10 lanes, and Tray's rule is not to ship clunk. Say if it is missed.
- THE POINT OF IT, playing time: a player's "Playing time" used to mean being one of the three starters, so even 5 v 5 players sat unhappy. Now it means he actually played a match this week or last, at any size (p.pw, p.pr). "His position" counts from the spot he played. One 10 v 10 a fortnight keeps the whole roster content.
- Win chances for big teams use fewer trial matches (30 at 7 a side, 14 at 10) because each one takes longer to play out; the number is a little rougher but the screen opens in a second or two instead of twenty.
- FIXED, mine from version 92: teams at a hosted event came with rental-level markers because their level was looked up from a copy. Now found by name.
- Tests: bigtest.js (new), fivetest and ladtest updated for the size picker, all 45 manager suites pass; a real 10 v 10 match from the manager through the 3D game and back books correctly (m10.py), and a real 3 v 3 still does.

## Done 12/28: opponents that flank, and a radar (version 97) (Tray: "3D: weather, radar, opponents that flank." Two of the three; weather is its own release)
- THE FLANK. Until now a 3D opponent ran to his bunker and stayed there unless his team was up a body or the clock was running down. Now, from State level up, when you keep to cover they cannot shoot into, one of them works round: bunker to bunker, a run at a time with a breath between, to a spot with a line on you. Backyard and County never do it.
  - What sets it off is time in cover, not hiding: a tick nobody can see you adds one, a tick somebody can takes one off. So popping out for snap shots does not stop it; standing in the open does (they just shoot you).
  - Patience by level (SKILL[level].flank in arena.js, in units of about 2.7 seconds): State 5, Regional 4, National 3, World 2. That is both how long you must be in cover first and the wait between tries. Never in the first 10 seconds of a point.
  - He is not suicidal. He will not take a spot two or more of your team can shoot at, prefers the one fewest can, and on the way round keeps out of your own sight where he can. In big games that means flanks come later, once the field has opened up.
  - All of it is in engine.js behind the real-time switch (PB.FLANK, inside pointRun), so the manager's own matches are untouched: all 45 manager suites pass unchanged.
- THE RADAR. Top right: the field from above, your end at the bottom. Your team always shows (pink dots), you are the white arrow with your field of view, bunkers are grey. An opponent (blue) shows only while someone on your team can see him, or for a second after he fires; then his dot fades. A ring round a dot is a man on the run. When your teammates are tagged you lose their eyes; when you are out you see everyone. On a narrow phone held upright it sits under the score.
- THE CALLOUT. The first time anyone on your team sees a runner coming (a flank, or the old run-him-down push), a blue tag under the score says RUNNER LEFT, RIGHT or MIDDLE with a short two-tone shout. At most one every four seconds.
- What it does to difficulty, measured with the scripted player who peeks and shoots (600 points a level, three maps, 3 and 5 a side, the same test on version 96). Points he wins: County 69% before, 68% now (they do not flank: unchanged, as it should be). State 64% to 60%. Regional 41% to 46%. National 43% to 37%. World 24% to 22%. How often he is tagged: State 39% to 45%, Regional 62% to 59%, National 61% to 70%, World 82% to 88%. So the ladder is steeper than it was (Regional and National used to play the same) and the top is no easier. Points are shorter. Against a player who just hides, they now get him 80 to 98% of the time (was 63 to 88%). A real player will notice a flanker later than the script does, so expect it to feel harder than these numbers.
- FIXED, mine from versions 79 and 84 (the themed maps): on Warehouse, Woods, Army and others, at some team sizes, a wreck or a stack of crates sat exactly where the engine puts a player behind the next bunker along. He stood inside it for the whole point: you could not see or tag him. Found while testing the flank (4 to 10 cases in every 10 points on the worst map and size). Now anyone sent to a spot inside something solid stands behind that thing instead (clearSpot in arena.js); zero cases in the same test.
- Tests: fl5.js (engine: how often they flank, how soon, how often it works, every size), fl3d.py (the real 3D page: flanks happen at the top level and not at the bottom, the radar draws, callouts show), bk2.py (nobody inside a solid), a7.py at the top level on all 28 map and size pairs with no errors, a10.py tagging at every size, m1.py and m10.py real matches through the manager, fps.py same frames a second as version 96, mem.py no growth. Pictures of the radar at computer and phone sizes looked at.
- Honest limits: the radar is fixed (your end at the bottom), it does not turn with you. Teammates do not flank. Nobody has played this with hands yet.

## Done 12/28: weather in 3D (version 98) (Tray: "3D: weather, radar, opponents that flank." The third of the three)
- Until now a real match played in 3D was always in clear weather, whatever the event's field said. Now the 3D game plays the event's weather, and in practice there is a weather row on the first screen: Clear, Rain, Windy, Hot, Cold (remembered). The Warehouse has a roof, so no weather there and no row.
- The match engine already knew what each kind does to the other players (PB.WX: mud, drift, burst paint, bounces), and it now gets the weather in 3D too. What was missing was the look, and what it does to YOU:
  - Rain: you run slower by the engine's own mud rule (a 50 Speed player at 80%; slow legs suffer most). Grey sky, less light, nearer fog, darker ground, rain.
  - Windy: your paint drifts down wind, one way all match: about 8 cm at 10 metres, 33 cm at 20, 75 cm at 30. So long shots need aiming off and close ones do not. Dust blows across; the radar has an arrow for which way.
  - Hot: about one ball in sixteen bursts in the marker and never leaves it; a long run saps your legs to 75% (slower with good Stamina) and two or three seconds standing brings them back. Hard bright light, no cloud.
  - Cold: the feed runs slow (a fifth fewer balls a second) and about one hit in seven bounces off without breaking ("BOUNCED, he stays in"). Pale sky, frosted ground, snow.
- The count before each point names it in a line under the number (RAIN · MUD SLOWS EVERYONE, and so on), so there is nothing to read up on.
- Fair? The scripted player who peeks and shoots, 240 points a cell, County / Regional / World: clear 58 / 44 / 22% of points won; rain 53 / 38 / 22; wind 61 / 39 / 22; hot 53 / 46 / 25; cold 62 / 42 / 30. All inside the test's own noise (about 6 points either way): weather changes how a point plays, not who wins it.
- Engine, one line: the home field with weather added is still laid out as the home field (a field marked home). Without it the home field came out a fifth smaller in the rain. Found by the every-map run, fixed before release. No manager field carries that mark, and all 45 manager suites pass.
- Tests: wx3d.py (each effect measured in the real 3D page: mud ratio, drift at 10, 20 and 30 m, burst rate, tired legs and recovery, feed rate, bounce rate, no weather indoors, the engine has the same weather, the pick is remembered), wxm.py (a real match handed over with rain, cold, wind and clear fields: the event's weather is played, not the practice pick, and the result is written for the manager), a7.py on all 28 map and size pairs in each of the four kinds with no errors, fpsw.py (rain, dust and snow cost no frames), memw.py (40 changes of weather and map, nothing grows), the flank, radar and real-match checks again. Pictures of all four looked at on three maps.
- Honest limits: no rain or wind sound. Opponents' paint does not visibly drift (the engine has already made their long shots miss more in wind). Puddles, wet bunkers and footprints are not drawn. Snow in the Old West looks odd but it is your pick. Nobody has played it with hands yet.

## Done 12/28: the written privacy policy (version 99) (Tray: "Legal: written privacy policy and a lawyer's look")
- privacy.html: one plain page in the game's own look. The short version; who runs it; what is kept on the device; what is kept on the server (accounts, saves, the leaderboard line, suggestions, the counts, the sign-in hand-off); the device number and what it is and is not used for; what it is all used for; who can see what (players, the owner, GitHub, Supabase, Google); children; your choices; how long; how it is protected. No code on the page and nothing loaded from anywhere else.
- Linked where the choice is made: under the summary on the "Before you play" screen, and on the Account screen under Privacy. A What's new line asks parents to read it.
- Every line was checked against the code, and privtest.js now holds the policy to it: three team slots, no cookies anywhere, the only outside address in the code is the database, suggestions cut at 600 letters and send exactly what is listed, the leaderboard line holds exactly what is listed, nothing is counted without a yes, turning counting off removes the device number, deleting a team removes its save and leaderboard line, no code asks for location or contacts. If the code changes, that test fails until the policy is changed with it.
- What the page says honestly that is not ideal: there is no "delete my account" button (it says ask the owner); nothing is cleared out by itself; a lawyer has not reviewed this version.
- NOT done, because they are Tray's to decide or to do:
  - The owner is not named and no address, phone or email is given. The children's privacy rule asks for those on the notice. Claude did not publish Tray's details without being told to. Until then the contact is the Suggestion box or "the person who shared the game with you".
  - A delete-my-account button needs a small database function added in Supabase (his sign-in).
  - A rule for how long records are kept, and something that clears old ones.
  - The lawyer's look itself. A brief for the lawyer is written and sent to Tray: what is collected, which rules may apply (children under 13 first), what is and is not in place, the list of made-up names to clear, and the questions to ask. It is not in this repository because the repository is public.
- Tests: privtest.js (new, 35 checks), all manager suites pass; pictures of the page and the link at phone width looked at; the link opens the page and Back returns to the game.

## Done 12/28: six names that matched real brands, retired (version 100) (Tray: "Keep me as legal as possible." / "Nothing real or copied in the game")
- Found while drawing up the names list for the lawyer. Web searches showed:
  - "Bunker Kings" (an opponent team): Bunkerkings is a real maker of paintball gear. Now the Bunker Badgers.
  - "Featherlite" (a marker): the name of a real line of paintball clothing from that same maker. Now the Wisp LT.
  - "Apex Pro" (the top marker): Apex is a real paintball barrel. Now the Meridian Pro.
  - "Squeegee Squad" (an opponent team): a real window-cleaning chain. Now the Squeegee Sharks.
  - "Corner Slice Pizza" and "Voltage Energy" (sponsors): close to a real pizzeria and a real soft-drink flavour as far as Claude knows (these two were not searched). Now Slicewagon Pizza and Thunderpop Energy.
- These are MINE: I made those names up in earlier versions without checking them. A quick search found nothing in paintball called Meridian or Wisp, and nothing at all for the other four new names. That is a quick look, not a trademark clearance: the whole list goes to the lawyer.
- Only names changed. Markers and sponsors are stored by number, so what a team owns and who sponsors it are untouched. Opponent names inside a saved team (the league table, the current tournament, the last result) are renamed when the save loads. A player who named his OWN team one of these keeps it: that is his choice, not the game's.
- NOT changed, flagged for the lawyer instead: the top tournament is called the World Cup, which is also what the real national league calls its biggest event. The phrase is used by several paintball events and every other sport, and it is the goal of the whole game, so Claude left it for a lawyer's view and Tray's call.
- Tests: nametest.js (new, 23 checks: the old names are nowhere in the code except the one line that renames old saves; new games draw the new teams; a save that met the old names is renamed on load and nothing else in it changes), all manager suites, a real match through the 3D game.

## THE LIST, 12/27 late night: FINISHED 12/28 05:32 Central (versions 82 to 100)
Every item Tray listed is released. Nothing on it is left to build. No further overnight check-ins are scheduled.
- Waiting on Tray (not Claude's to do):
  - Play it. Nothing from version 78 on has been played by a person: the pointer fix, the maps, the big team sizes, the marker and air, the stadium, food, fans, injuries, uniforms, staff, hosting, the books, flanking, the radar, weather.
  - Legal: book a lawyer and hand over the brief; decide what contact details go on the privacy policy; decide who may play until then.
  - A delete-my-account function and a rule for clearing old records need his database sign-in.
  - The "World Cup" name: keep or change (the real national league's biggest event has the same name).
  - Still unanswered from before: which browser he plays the 3D game in; whether Staff opened after reload; his son's sliding money screen; the wrench sound; Google sign-in from the Home Screen copy.
- Asked about but NOT approved, so not built: the one-choice week; players ageing out, quitting, asking for raises or being recruited away.
- Ideas left in the 3D queue, none of them asked for on the list: reload and crouch; teammates who get better with level and who flank; rain and wind sound; a radar that turns with you; a server-side check on team names.


## Done 12/28: the profit and loss statement, the proper way (version 101) (Tray: "On the p/l give me revenue, cogs, expenses and net profit")
- The P/L page in the books now runs: Revenue, Total revenue; Cost of goods sold, Total COGS; Gross profit; Expenses, Total expenses; Net profit. Under that, as before: what was bought to keep (on the balance sheet), gear sold, and the change in cash. Three columns as before: this week, last week, the season.
- What counts as cost of goods sold: what it cost to earn a line of revenue.
  - Food (the ingredients behind food stand sales).
  - Entry fees (the cost of going after prize money).
  - Hosting costs (referees, field prep and visiting teams, against ticket and hosting income).
- What counts as expenses: what it costs to run the team whether or not anything is earned. Staff wages, player signings, player careers, hiring and upgrades, advertising.
- Food stands used to book one number: what the stand cleared. They now book their sales as revenue and what the food cost as cost of goods sold. The bank still gets the same money as before (checked: a level 1 stand with 1,000 fans still clears $150 a week, now shown as $190 of sales less $40 of food).
- The card on HQ for last week shows the same four numbers (Revenue, COGS, Expenses, Net profit) and its open statement has a Cost of goods sold section. It used to count gear and buildings bought that week as expenses, so its profit did not match the books. Now it does: things bought to keep are listed under the profit, not in it.
- Known and left alone:
  - Merchandise has no cost in the game's model: the number booked is what the shop clears. It sits in revenue with nothing in cost of goods sold. A cost model for merchandise is a question for Tray.
  - Day jobs and sponsors have no direct cost, so they carry straight to gross profit.
  - The season column for a season already under way mixes the two ways of booking food: weeks played before this version hold what the stand cleared, weeks after hold sales and food cost. Gross profit and net profit for the season are right either way. Season revenue and season COGS are both low by the same amount (the food cost of the earlier weeks). It clears itself when the next season starts.
  - Still no depreciation.
- Tests: bookstest.js rewritten for the new rows (order of the sections, totals against the booked lines, gross profit, net profit, change in cash, food sales and food cost, the HQ card agreeing with the books); all manager suites; pictures of the page and the HQ card at phone widths looked at.
- Two tests of mine were weak and are fixed: wildtest.js gave its team 15 tries to win the State Cup and hosttest.js gave its team 12 tries to win its own event. Each tripped once by chance in this release's two full runs. Measured, that test team (99 Speed, Accuracy and Stamina, rental markers) wins the State Cup about one try in five: 18 of 90 on this code, 14 of 75 on version 96. Same rate on both, so the tests were at fault, not the change. Both now allow 60 tries. Nothing in the game changed for that.
- Noted, not acted on: that same measurement says a team with 99 Speed, Accuracy and Stamina and rental markers, simmed on the default plan, wins the State Cup about one time in five. That is the test's team, not a real save. Worth a look when match balance is next on the table.

## QUEUE, from Tray's play-test call 12/28 (he played four weeks, 10 a side, in the 3D game). Nothing here is built yet.

### Asked for: a farm system (Tray: "I'd love different levels of teams... like a single A, double A, triple A type team to where I can keep feeding the funnel of players")
- Why, in his words: his team is now a professional team, so a new recruit cannot play for it, and he does not want to use a bench spot on one. With hosting, injuries and people leaving, he needs a way to refill the roster.
- The shape he said yes to on the call ("That's right"):
  - Start with ONE development squad, about six players. They train and play on their own. Each week he sees who is improving.
  - Double A and Triple A come later, as unlocks, as he climbs divisions.
  - Scouting then matters: he signs a player for who he will be in two seasons.
- Added by him: players move between squads BOTH ways, call up and send down. His example: a first-team player who is unhappy about playing time can be sent down to get real matches there.
- For the developer, to settle with Tray before building:
  - Players ageing out, quitting or being recruited away is still NOT built and was never approved. He spoke of "people aging out" as if it is coming. A funnel only earns its place if people leave, so ask him whether that is now a yes.
  - Keep it to one screen. Three full squads is thirty-odd names on a phone.
  - Does playing for the development squad meet the Playing time want? His example assumes yes.

### Found: the 10 a side back line can be rolled up (Tray: "they were always on hold... I charged to the back line, took out the whole team because they were standing in the line")
- He was on one of the first three opponent levels (he started easy: it was his first time taking the whole team in, to lift their mood).
- What the code does today (checked 12/28):
  - At 10 a side a team is 3 front, 3 middle, 4 back. On a Hold plan the middles and backs all stay on the back row: 7 of 10 in one line.
  - A team whose style is Hold picks Hold about 3 times in 4, and repeats its last plan 7 times in 10. So against that team nearly every point is a Hold.
  - Nothing tells the back row to shift, fall back or cover the edge when their edge player goes down. They only shoot what they can see from where they are, and at the easy levels they are slow and wide.
  - Opponents flank only from the third level up, and only one at a time.
- NOT started. Fix to propose: spread a Hold over two rows at 7 and 10 a side; when an edge player is tagged, the two nearest turn to cover that side; make plans vary more within a match.

### Found: resting a player does not visibly lift mood (Tray: "I sat Ruby out for a full week when she said she wanted rest. And mood barely increased... it never even incrementally increased")
- The rule today (engine, PB.MOOD_STEP): each week a want that is met is +4, a want that is not met is -8, and mood drifts a fifth of the way back toward 60.
  - One want met and one not: mood settles at about 40 and stays there. From 38 or 40 it does not move at all.
  - One met and two not: it sinks toward 0.
  - So giving a player the one thing he asked for is cancelled twice over by anything else he lacks. The player never sees that sum.
- Also: Time off is met by a Rest DAY, not by being left out of the lineup. One rest day in the week is enough. Being on the bench is not rest.
- Tray's save cannot be read from here, so which of the two happened to Ruby is not known.
- NOT started. Fix to propose: show the week's mood sum on the player card (what added, what took away); make meeting a want worth as much as missing one costs; give a small bump the day the want is met.

### Found: "a marker worth $9,000" reads like one item that does not exist (Tray: "I'm not even sure that it exists in the game")
- It does exist, as a built marker: the body plus its four parts. Best body $5,000, best barrel $2,000, best loader $2,400, best trigger $1,400, best tank $2,000: $12,800 in all. Example that clears $9,000: Meridian Pro + Pro bore kit + Pro loader = $9,400.
- $9,000 is what a gear-minded player expects once the World Cup is open (PB.GEAR_WANT, by top tournament open: $100, $400, $1,200, $2,500, $5,000, $9,000).
- NOT started. Fix to propose: say "body plus parts" on the card and show a build that would do it. Worth asking Tray whether $9,000 for every gear-minded player is too steep.

### Found: he did not see the gear research (Tray: "Did the R&D get in? I didn't see that")
- It is in since version 90, named Gear partners: Uniform, Shoes, Masks, Markers. One project at a time, from $1,200, one to four weeks, and each version is better than the last. Create-a-shoe is on the same page.
- Where it is: Gear tab, then the Team gear page, at the bottom under the uniform and the team gear. It is not in the sponsors area, which is where he looked for it, and it is not called R&D.
- It opens by progress (trophies and division), not by which sponsors he has signed.
- NOT started. Fix to propose: call it what he calls it, and put a way in next to the sponsors.

## Built 12/28, NOT released (waits for Tray's word; would be version 102): sign-in that sticks (Tray: "The loging stability is also still a thing.. I have 3 accounts now. I rarely can get back into my account and google logs out.")
- One fault found in my own renewal code, and shown in a test before it was fixed:
  - A sign-in is renewed about once an hour with a one-time token. The server (Supabase's published rules, read 12/28) forgives the same token for ten seconds and forgives the one just before the newest. A token older than that ends the sign-in for EVERY window that holds it.
  - A game tab left asleep in the background kept the token it had when it went to sleep. If another tab of the game renewed twice meanwhile and had gone quiet, the old tab renewed with its own stale token when it woke. Result: signed out in every tab of that browser.
  - Proof: authtest2.js plays that story against a stand-in server that follows those rules. Against the live code (version 100) it fails at "a tab that slept through two renewals does not end the sign-in for every window". Against the fix it passes.
  - NOT proven: that this is what has been signing Tray out. It needs two tabs of the game in one browser. It has not been tried against the real server either (that takes a throwaway account, which needs his yes).
- The fix (cloud.js):
  - Always renew with the newest token the browser has stored, never the one the page remembers.
  - Every page catches up with what is stored when it is shown again (and before every request).
  - A failed renewal looks once more at what is stored and tries that before giving up.
  - No connection never signs anyone out (already true; now tested).
  - The save link belongs to ONE account. If the account changes under an open page (another tab signs in as someone else), that page stops saving instead of writing its team into the other account. Mid-match it stays on the device until the next start.
- What the player now sees (game.js):
  - The Account screen says WHICH account: name, the Google address, and a Google or Username tag. Two Google accounts can carry the same name, and before this the screen showed only the name.
  - If the server ends the sign-in, HQ shows a Signed out card naming the account, and the Account screen says how to get back into that same account. Before this the game just went quiet and showed the back-up card.
  - Account screen, Sign-in details (closed until tapped): the account, Home Screen app or browser tab, which browser, where the team is saving, and a short diary (signed in, renewed, signed out and why). No token, no password. If it happens again, a picture of this card says what happened.
- Tests: authtest2.js (20 checks: the stale tab, waking up, a lost answer, no connection, a sign-in the server ended, a sign-out in another tab, an account change under an open page, what is written down), signintest.js (17 checks, the screens), authtest.js unchanged and passing, all manager suites.
- Not touched, and still not verified on a real phone: Google sign-in from the Home Screen icon (the hand-off between the app and the browser window). No part of the Google flow changed.

## QUEUE from the same message: three accounts
- Found in the code: signing in to an account that has no team copies the team on the device into it (that was the design for a first sign-in). With several accounts that makes forks: each account holds a copy of the team as it was on the day it was signed in to. Signing in to an older one later looks like lost progress.
- Not known: what Tray's three accounts are (a username and two Google addresses is a guess), and which holds the newest team.
- To propose: tie a team to the account it belongs to and ask before copying it into a second account; a way to pick the one account to keep and move the best team into it (the save code already does this by hand).

## QUEUE: the manager on a computer (Tray: "When you pull it up on a computer it takes only 1/4 of the screen")
- Why: the manager is one column, 480 pixels wide, on every screen (index.html, #app). On a 1920-wide monitor that is a quarter. There is no computer layout at all. The 3D game already fills the screen.
- Two ways, put to Tray 12/28:
  1. Bigger on a computer: on a wide screen show the same layout about 40% larger. About half an hour with pictures. Nothing to keep in step afterwards. (Recommended first.)
  2. A real computer layout: tabs down the left, two columns of cards, a side panel. Several hours, and every screen from then on is built and checked twice.

## Correction to the mood note above (12/28)
- The Staff meeting card on HQ, when open, already lists last week's mood change for each player and what was missing ("Last week in the locker room"). So the game does not hide it completely. It is not on the player card, it is only there once staff are unlocked and the card is open, and it shows the net change, not the plus 4 and minus 8 behind it.

## Built 12/28, NOT released (would be version 103): fewer words, mood as a face, help buttons off (Tray: "I do not need to know earned by person", "Can we make mood a character face instead of words?", "give people a way to turn that off in the profile", "we have to cut down on words")
- Day results: one total ("Earned $X"), then only what changed, grouped by kind (stat gains, raises, rested, no gain yet). No line per player.
- What's new: the three newest, titles only, and a See all button. It used to list every update with its paragraph (46 of them on Tray's screen).
- Mood is a drawn face in four colours (grin, smile, frown, scowl) on the day rows, the warning chip, the wants line and the player card. The word stays as the picture's label for screen readers.
- Account screen: Help buttons on or off. Off hides every ? button.
- Tests: all 49 manager suites; ladtest.js updated for the shorter What's new card. Pictures at phone size looked at.
- Seen in Tray's screenshot, not fixed: two players on one team with the same full name (two Beck Lindqvists). The name picker does not check the roster.

## First pass built 12/28, NOT released, NOT finished: the manager on the whole computer screen (Tray: "How do we get the computer version to use the entire screen?")
- At 1000 pixels wide and up, the page uses the full width and cards sit in columns (index.html, one media query). Phones are untouched.
- Looked at 1440 x 900: HQ and Complex are good enough to judge. Team is not: the squad field stretches too wide and a card overlaps it. Gear, Events, Account and the match screen have not been gone through.
- Still to do before it could ship: a pass on every screen at computer size, and the rows are ragged where cards differ in height.

## QUEUE: the tutorial (Tray 12/28: "Only tell people what they need to know when they are on the screen. Have you added the new tutorial for the new sections? Do we need a full tutorial section in the user profile?")
- Today: a four-step first-week lesson, and six one-time tips (day results, Team, Gear room, Staff, Mood, Events). Sixteen ? buttons.
- NOT covered by a first-visit tip: Complex, hosting, the books and budget, careers, the league, gear partners, fans and adverts, injuries, 7 and 10 a side, the 3D game, practice. Those have a ? button only.
- "Show the first-week lesson again" exists on the Account screen, during prep week only. There is no How to play section.
- The lesson and tips pass their tests (tut2test.js, obtest.js). No person has walked a new team through them since version 78.
- To propose: one short first-visit tip for each new screen, and a How to play list on the Account screen that replays any of them.

## Built 12/28 afternoon, NOT released (fourth local piece): Tray's list after lunch
- Computer layout, finished as far as: HQ (prep-week players in columns), Team, Gear, Events, Complex, Account all looked at 1440 x 900 and usable. Fixed the Team overlap (rows were collapsing under tall blocks). NOT looked at: the 2D match screen and the coach screen at computer size. Known rough edge: a screen with one card (a tournament's pre-match card) sits at the left, not the middle.
- New sections: HQ shows a "New for you" card naming up to three things that have opened and not been visited, each with a See it button. Each has one short tip the first time it is opened: Complex, Careers, Sponsors and fans, Gear partners, The books, The league. Not yet covered: hosting, injuries, 7 and 10 a side, the 3D game, practice.
- Names: no two players on a team, in the recruit list or at tryouts share a name. A saved team that has a clash gets the later player renamed on load, look kept.
- Player card: "Change name and look": name (filtered, must be unique), skin, hair colour, cut. The look is stored, so a rename no longer changes his face. NOT carried into the 3D game yet: 3D figures do not use these looks.
- League banner of words removed (Tray: "The entire 'You are in National League' words need to go away. Each league has a look"). The header now carries the league: County bronze edge, State silver, Regional gold, National navy and gold, World black with a moving gold edge, plus the league's name before the rating. The explanation stays behind the ? on the Events page.
- Tests: nametest2.js, newtiptest.js, lgtest.js updated; all 51 manager suites pass.
- Later 12/28: the two gaps closed. A screen with one card or none (the pre-match card) is one centred column. The 2D match and the coach screen fit the height of a computer screen, field and buttons together, so a point can be followed without scrolling (looked at 1440 x 900). The field is tall and narrow by design, so at that size it is about 450 pixels wide with space either side.

## Released 12/28 on Tray's word ("Release it."): versions 101 (P/L), 102 (sign-in), 103 (computer layout, mood faces, fewer words, new-section tips, unique names, name and look, league looks). All 51 suites passed on the code before release.

## QUEUE FOR A CONVERSATION, not a build (Tray 12/28: "That is a fundamental change to the game que it for a conversation")
- His idea: a recruit is a known person. Each comes with innate traits that are judged, and some cannot be trained away ("Some people are just slow... Some people just have bad eyes"). How well they are judged gets better as the staff gets better.
- His own question: "Is that good or bad???"
- To bring to that talk: today every stat can be trained without limit (he asked for no caps, "we can just never say max"). Innate ceilings reverse that for some stats. It ties to the farm system and to scouting.

## QUEUE: Coach it at 7 and 10 a side (Tray 12/28: "what happened to the coach it?")
- Today the "Coach it or play it" button is only offered at 3 and 5 a side (game.js, fmtN() <= 5). At 7 and 10 a side the choices are Sim it or Play it in 3D. That was how 7 and 10 a side shipped in version 96; the 2D coach screen was never built for those sizes.

## 12/28: the computer layout of version 103 is withdrawn (version 104) (Tray: "I do not like it. It is too much white space... just spread them out over a screen... not intuitive, it doesn't flow")
- He is right: it was the phone cards spread over a wide screen, not a design. On a computer the game is back to the centred phone column.
- His pick for what comes next: a TRUE computer layout (menu down the left, a dashboard that fills the screen), designed screen by screen. Mock-ups first, for him and his son to choose from, before anything is built.
- Everything else in version 103 stays (mood faces, fewer words, tips, names, league looks).

## 12/28 evening, agreed with Tray by voice: innate limits for players. To be BUILT BUT NOT RELEASED until he says ("build it, but don't implement it")
- His words: "we're currently treating people like robots and they all have the same potential"; "I don't think in real life you ever know the number"; "it gets the game closer to real life".
- The shape he agreed to in that talk:
  - Each player has his own ceiling for each stat, different for everyone.
  - The true number is never shown. As a player nears his limit, training pays less and less.
  - The scout gives a guess, as a range. A better scout gives a tighter range.
  - One signal so it does not look broken: the coach says he thinks a player has topped out on a stat.
  - Not in the early game: first recruits are much alike; it starts to show once a scout is hired.
  - No new screen, button or meter.
- Still to settle: what happens to players already on saved teams (they have no ceilings today).

## v105: computer layout released (12/28 evening, on Tray's "Implement it")
- At 1000 px and wider: menu down the left (team, league, tabs, cash, Account), pages in columns. Phone layout untouched. Matches, the first-week lesson and sign-up keep the phone column.
- How: `deskOn` set in render(); `deskHQ()` arranges the same HQ cards; Team, Events, Complex, Gear split into two columns; other pages are a 640 px centred column. CSS under `body.desk` in index.html.
- Locked boxes (padlock + "Opens: ...") are on computer HQ only so far: Staff meeting, The books, Fans and the complex. Not on phones, not on other pages.
- Checked: 51 of 51 suites; pictures of every tab at 1440 wide and a new team at 1280; a week run and a league match entered in the computer layout with no page errors.
- Not done: Account, player card, books and pre-match pages are a narrow centred column on a computer. The mock-up's Starting five card on HQ was left out (his earlier ruling: players do not go on the home page).
- The `wip` branch (held innate limits + notes) is behind main and needs rebasing before its next use. Branch `desk` is merged.

## Ladder: Tray's notes on the chart (12/28 night, typed, then talked through). Nothing built.
His order and rulings:
- Day 1: 3-player events. First win: Training. Second win: Gear room, with a free low-level marker. Third win: Events. (Open question: day one already has events, so what does "Events" at the third win mean? Asked.)
- Loans come early ("by season 14 you do not need them").
- Injuries come with age. Learning a new position comes earlier. Mood comes earlier. Development squad earlier. Contracts earlier. Taxes earlier.
- New fields are not an unlock: they exist from the start and come with tournaments. Weather is random from the start, nothing to pick; he did not like choosing it at the match.
- Staff "might be a little late". Sponsors just happen with tournament wins and recognition. Gear partners open with sponsors and are tied to them, high-level sponsors only.
- Player limits open with staff and the recruiter (scout).
- Hosting (all sizes) comes after the complex and is unlocked by building the field.
- Books and budget are there from day one and grow as revenue streams and expenses are added.
- Free will arrives with contracts; its effect shows 1 to 3 seasons later.
- Taxes: maybe triggered by net worth over $1 million, with an "IRS radar / audit" pop-up.
- He asked "What are timeouts?": the name is not clear to him. Rename.
Agreed after pushback:
- A season is a year: everyone ages one year when the season ends. Seasons may grow by a few tournament weeks.
- Ages: fade in the early thirties, retire in the late thirties, good fitness and medical staff buy a few more years (his 45 to 50 was too long).
- Mood in two stages: always seen; early on a bad mood lowers the player's skill; later, once free will is in (a couple of seasons on), an unhappy player can leave.
Still open: taxes as an audit pop-up or a plain slice of profit each season; the "Events at third win" question; free or fair-priced helper recruit.
- Taxes (Tray, 12/28 night): not a trap. Net worth is the trigger (his figure: over $1 million). Proposed to him, not yet agreed: once triggered, tax is a share of each season's profit, with a notice a season ahead.
- Settled (12/28 night): "Events at the third win" means tournaments open at the third win; before that he plays single matches only. Opening order: day one single 3-player matches; win 1 Training; win 2 Gear room + a free low-level marker; win 3 tournaments.
- Loans: his question was whether loans come with taxes or earlier. Proposed: earlier, at the first trophy, small limit that grows. He has not said yes to that.
- Loans (Tray, 12/28 night, by voice): early. They appear the first time he wants something he cannot afford (a marker, a recruit): "the broke kid thing". Interest is cheap at first; the more he borrows and the fewer assets he has, the higher the rate. A strong balance sheet with no cash borrows cheaply. Ties the balance sheet into play.
- Unlock pop-ups (Tray): when something opens it should feel like a prize, a full pop-up ("Congratulations, here is something new"), not only the yellow dot. A "you have been invited to the tournament" pop-up at the third win. Today an unlock is only a gold strip (toast 'L:<rung>') plus the New for you card. Not built.
- Opening guard to consider: the first unlocks sit on wins, so either soft first opponents or count matches played.
- Settled (Tray, 12/28 night): the helper recruit after three losses at one tournament is FREE. "If somebody gets there, it needs to be free. There's no reason you should lose that many matches." Loans stay a separate thing. His remark also reads as: three losses in a row is a sign the game is too hard at that point, so check the difficulty there too.
- Starter loan idea (said to him, not yet agreed): a new team owns nothing, so a small capped loan at a friendly rate first; past that the rate follows the balance sheet.
- Settled (Tray, 12/28 night): the unlock pop-up is built with the new ladder, not before it.

## Tray playing v105 on a computer (12/28 night, by voice)
- HQ shows every player and mood, but he has to open them one by one to see their marker.
- Team page: no mood and no marker shown. Every figure is drawn holding the same marker though the markers differ. "The photo needs to match the marker." A player with no marker should be drawn without one.
- Gear room: assigning and upgrading is too many steps. Ten on the rack, one at a time in the carousel. "There just needs to be an easier way."
- Proposed to him (not built): a gear table on computers, one row per player with marker and four parts, assign and upgrade in place; Team figures show mood face and marker name and are drawn with their own marker.
- Correction from Tray (same call): KEEP the gear room as it is. He likes the dark room and the carousel with the big marker picture, and can now see by flipping which markers are not upgraded. The need is "an easier way to assign and see who has what, not an easier way to upgrade". The gear table idea is dropped.
- Tray (same call): two big lists of every player, one on HQ (the week's plan, a row per player) and one on Team. "What do I use the team tab for? Just to set the roster. This feels like a little huh." Proposed to him, not agreed: players live on Team only (lineup, mood, marker, this week's job); HQ keeps the plan choice and the Run button. Note: that HQ is close to the one-choice week he has NOT approved; the difference is per-player jobs stay, on Team.
- Tray's rulings on the tabs (same call): Team is where players are handled. HQ is the tab you operate from and make the plan (he liked that). HQ has too many things to click each week. Team practice is small and off to the side though it is an integral part: make it prominent. The "New · 3D · In the game" card comes off HQ: that belongs to Events. (He was mid-list when this was noted.)
- More from the same play-test: the staff meeting is "probably the best thing" and is hidden at the bottom of HQ: move it up. "This week's tryouts" (the week's theme card) at the top is okay. He really likes the look of the Complex. Food prices: more than Low / Fair / High: "Give me a slider. Let people figure out the price on their own."
- Staff page (same play-test): he cannot tell the staff positions easily. He sees names; the role is a small coloured tag. "The green word needs to be a big line at the top so you understand the different positions." Make the role the headline of each staff card and the person's name the small line.
- He asked for a mock-up before the build. Design updated in place (HQ, Team, Gear, Complex): https://claude.ai/artifact/BHyGeUZyye9YrbEfpyG1tH
- Staff page wording (Tray): he does not understand "Course" and the number, and does not like the word. Settled: the button says "Train" with the price on it; the number reads "Level N".
- Staff skills idea (Tray, same call): staff should have different training options, like players. Example: the gear specialist only has Prices and Fire rate; nothing for reliability or accuracy. "Send him to different courses to learn the different trainings." Proposed shape, not agreed: each staff member has 3 or 4 skills; pressing Train asks which one to raise. Not checked: whether the engine has anything like marker reliability today.

## QUEUED, to talk through before building: staff skills (Tray, 12/28 night: "Add it to the build queue. Should maybe talk about later.")
- Each staff member has 3 or 4 skills; Train asks which one to raise; one skill at a time per person.
- Open: the skill list per role; whether marker reliability (jams) exists in a match or needs adding; where it sits on the ladder (with staff).
- Tray on the second mock-up (12/28 night): drop the "Next unlock" card from HQ (redundant). Trophy case: make it a real display, "impressive with lights and the glass", every tournament's trophies, and he thinks it belongs to the Complex. The plan as drawn (one plan on HQ, single players changed on Team) he does NOT like: "It's all or none." Proposed, not agreed: plan buttons on HQ with a compact strip of job chips, one per player, right under them; Team keeps the people view (lineup, mood, marker) without the job control.
- Tray on the Team mock-up: he does not like it without the player pictures. "I like the player photos, I want to get away from the words. I want to get to images." Direction for every screen: pictures first (the drawn player, his marker, a mood face, an icon for the job), words only as small labels. The Team list of words is dropped; use picture cards. Next mock-ups should be real screenshots from a held build, since the drawings cannot show the game's own figures.
- Tray on the gear picture: "I don't like the cheap looking gun. I need this to look like a true paintball marker. Like a metal. I need it to look real." (Said looking at the mock-up, whose marker was a placeholder drawing; the wish stands for the game.) Options put to him: a 3D marker on a turntable in the gear room with metal materials, or a richer flat drawing with metal shading. No real brands or photos either way.
- Tray: once the week flow is built, release it so he can click through it; then he decides whether it stays or is rolled back.
- Tray: 'When we release it, everything': the release includes the week flow, the held innate limits (10%) and the 3D marker.
- Events page (Tray, playing v105): "It's a mess." "I don't know what to do, and everything's grayed out or unclickable." Cause to confirm with him: prep days left, so every entry button is disabled ("Finish prep week first"). Fix proposed: a banner at the top of Events while prep days remain, with a button that runs them there. He wants to talk the Events page through.

## Events page: Tray's walk-through (12/28 night, by voice). Not built. Needs one confirming pass before building: it changes how a week works.
- What he saw: "Finish prep week first" on everything because the HQ days were not run. The team size row (3, 5, 7, 10) at the top "is just kind of odd, and I don't know why you would click it". The season card shows but nothing can be done. Backyard Brawl sits apart at the top and the other tournaments at the bottom; "can't really tell what order they go in".
- League table: belongs on HQ ("put season rankings on that HQ tab"), not Events.
- Hosting: he likes the projected crowd, but wants a RANGE, not exact numbers ("nobody really knows what happens... this is the projection").
- Rule: the season is its own thing and is capped by weeks. Tournaments are available whenever they are open to you, not capped by the week. You can always host a tournament.
- Days as the budget (he agreed with this on the call: "Everything costs days. You can enter a tournament, you can rest, you can work, you can train. But there's only so many days in the week." "Build that in however the tournament workflow works the best."): entering a tournament costs days; hosting one takes 3 or 4 days "because you got to prep for it".
- Open before building: how many days a week has, what each thing costs, whether the league match is a fixed day, and what happens to the 5-day prep week and the Run buttons.
- Settled (Tray): tournaments open at three WINS (not three matches played).
- Events rework, agreed shape ("Love it"): the season is the main thing, a strip of the twelve weeks with the record and what is coming (camp, sponsor week, tryouts, finals); tournaments are side trips under it, in ladder order; team size is chosen at the door when entering ("which division"), not in a row at the top. Mock-up redrawn in the design. He wants to see what is built before deciding more.
- Settled (Tray): split the State Cup step. Proposed split, for his yes: State Cup opens staff (coach, gear specialist, manager); the next tournament opens the scout and with him each player's limits; mood counting for more comes a step later still.
- Agreed (Tray: 'I like it'): staff opens at the State Cup; the scout and the player limits open at the next trophy.

## v106 released (12/28 night, on Tray's word: "release the held copy... everything")
- In it: HQ in the order of the week (staff meeting first with Not now on each idea; players who are fine folded under "Everyone else is fine"; 3D card off HQ; ladder card moved to the bottom); the gear room marker as a 3D model on a turntable (marker3d.js, drag to spin, parts change it, flat drawing kept as fallback); innate limits at 10% (was held on wip).
- Checked: 51 suites pass in the full run plus poptest after its word-budget fix (4 of 4 reruns); pottest added to runall (52 suites). Pictures at 1440 wide and at phone size; no page errors.
- Not in it: players off HQ onto Team, who-has-what panel, price slider, trophy room, staff headlines and "Train", Events rework and days-as-budget, new ladder and unlock pop-ups, loans, stuck-kid helper.
- Roll back: version 105 is the last one before this.
- Branches: week (merged), desk (merged), gear3d (one notes commit, unused), wip (old; its held commit is now released).

## Decisions from the 12/28 night call, after v106 was built (none of these is built)
- Wording: "a side" goes; say "5 v 5" everywhere (Tray: yes).
- Ladder size: thirteen tournaments (the State Cup split adds one). Each gets its own map: "Build more maps."
- Maps today (7): Home, Warehouse, Woods, Boneyard, Army (tanks), Apocalypse, Old West town. New (6), fields getting richer on the way up: (1) tires and IBC totes, a cheap early field; (2) cheap inflatables; (3) top-quality tournament inflatables for the World Cup; (4) pipe field; (5) wooden fort; (6) indoor arena under floodlights. Our own shapes only: no real maker's bunker designs or logos.
- Capture the flag as the format for some tournaments: on the queue, do NOT build yet. It is an engine job (computer players must learn to go for and guard a flag, in 2D and 3D).
- Owner's page: the screen counts mean nothing as totals. He wants, per person: how long they play, how many times they come back, and the pages they opened; and a funnel (started, played a match, finished week one, came back next day). "Do it." Goes with: the privacy policy and the Before-you-play screen saying so, and people already playing being asked again. May need a change in the Supabase database, which needs his sign-in. Under-13s is still the lawyer's question.
- First outside data: one lunch guest (Adam) played 6 minutes over one day, 2–0 in week one. The other shows no play time.
- Live PvP against another live player: Tray's "next thing that's going to make this the best". Idea only; nothing decided or started.
- Live PvP, staged (Tray: "Implement step one now"). Step one: challenge another player's team; the computer runs his side. Checked 12/28: the server's leaderboard table holds only name, colour, record, titles, tier, rating and week for each team: no players, no gear. So "his real squad" needs a database change (a squad column, written on save) and results need a table; both need Tray's Supabase sign-in. Without a database change, a challenge can use the other team's name, colours and rating only. Step two: both players live in 3D; needs a relay (Supabase Realtime could carry it), friends only by invite code, no chat; several sessions of work.
- PvP step one, looked at for building (12/28 late): every match today is a "tour" that ends the week when it finishes (the league match is a two-team tour). A challenge match bolted on now would use up the week. It fits cleanly into the Events rework, where things cost days: a challenge would cost one day. Recommended to Tray: build it with the Events rework, not before. Not started.
- Settled (Tray, 12/28 late): the week's plan lives on HQ. The five-day strip ("your week, 5 days, 2 free") and "Run to Friday and play" go on HQ. Events becomes the season (with week results like W 3–1) and the tournament ladder; picking a tournament, hosting or a challenge there drops it into a day on the HQ strip. He likes: the five-day budget, a challenge costing one day, the season card with results, and Run to Friday "so you don't get stuck". Still to answer: is the Events picture a yes to build; what comes after.
- Tray: with the plan on HQ, the player has to know a tournament is an option that week. "Now you've got Earn, Train, Tournament, Host a tournament. That plan of the week becomes its own workflow... because some of these events take more than one day." Proposed week planner (not agreed): the five-day strip is the planner; tap a free day to pick what goes there (work, train, rest, a tournament, host, a challenge); multi-day events fill joined days; the league match day is fixed; one-tap presets fill the free days; a row of "this week you could" chips and the staff meeting both surface open tournaments.
- Tray: 'Build it so I can see it' (the week planner on HQ, Events as season plus ordered tournaments, days as the budget). Branch: days.
- Agreed (Tray): prizes tied to the days an event eats: winning pays two to three times what those days of work would have; losing pays less than working.
- Agreed (Tray: 'we got to do that'): a job pays the same whatever league the team is in; prizes, sponsors and the gate are what grow. Today job pay climbs with the division (PB.payFor(p, tier)). A balance change: to be done as its own piece with the numbers shown, not inside the week planner build.
- Agreed (Tray): invite codes, one per family, so the game is exclusive: 'We need to go on and build that in.' Needs a table and a check on the server (he pastes the SQL); the link alone stays open until then. Parent gate on the live PvP door from day one; test only with families whose parent said yes directly.
- Tray 12/28 late: World Cup field goes to 32 teams. Rounds are best of 3 (he read it as 'two-loss elimination'): confirm what the bracket does today before changing. Not built.
- 12/28 late: invite tables and functions are IN the database (invites, invite_uses; rpc invite_check(c) anon+signed-in, invite_ok(), invite_claim(c) signed-in). Run by Claude in Tray's Chrome at his ask; check query returned empty_check=false, invite_rows=0. No codes made yet. Game side not built.
- Tray 12/28 late: HOLD the invite codes ('Let's hold off on the codes at the moment'). Tables stay in the database, unused. Sign-in gets fixed first. If codes come back: put the code inside the family's link so nobody types it, and a card on the Owner's page to make and switch off codes.
- Tray 12/28 late, "The do is the plan": NO planning step. The days of the week run along the top of every page; training, working, entering an event each spend days; the league match waits at the end. v108 has the day bar on every page and HQ chips that enter directly. STILL TO BUILD (his words, 12/28): the Team page "has become a nothing page... you'd never have a reason to go there after you set your roster", so Team becomes where a day is done: train/work/rest from there, a whole-team day with the odd player set differently (he said "I like it"); the coach's recommendation must show there, for that player; free agents move down to smaller tabs at the bottom and "potentially doesn't need to be six of them"; a better scout gives more accurate data on a recruit. HQ becomes the dashboard (staff cards, money, league table, Run to Friday). The prep card on HQ goes when Team takes over the day.
- Tray 12/28 late: no day bar on Gear ("you don't spend a day in gear"): out in v109.
- Team rework as talked through and liked ("I like it"): three big picture buttons Train / Work / Rest, each the whole team's day; tap one player to set him differently; Train is the practice drills (Shots, Calls, Rhythm), play one and the day is spent, so the two ways to train become one; a small coach badge on a player's picture with two words ("Rest him", "Train speed", "Near his limit"), tap it and it does it; the coach's team pick glows on one of the three buttons; own players get the prime spot; free agents a slim row of three at the bottom (face, rating, best spot); a better scout finds a fourth and fifth AND narrows the ranges on a recruit.
- Tray 12/28 late: day bar only on Team and Events (not Gear, not Complex): v109. He then asked why show the week at all: "just put today is Monday", unless the calendar shows what is COMING (Saturday's tryouts, an invite). Wants a team calendar "so I can see what's coming up", the World Cup wild card to sit on it ("where the hell it went, I got no clue"), and MORE special invites, even ones that are not for progression ("it was really nice... I got invited to something"). Not built. Note: Events already has a 12-week season strip (Camp, Sponsor, Tryouts, Final); the invite only shows in finals week.
- Tray 12/28 late: (1) He pictured ONE card: "Today is Monday", then work the days; a full week only earns its place if special events sit on it. Agreed shape: "Monday, week 7" plus a "coming up" line only when something is out there (league match, invite, tryouts). (2) Season longer than 12 weeks: "Let's go 18" = eight teams in a league, home and away (14 league matches + camp, sponsor, tryouts, finals). He is NOT sure he likes home-and-away being a whole tournament each week; open. (3) More special invites, even non-progression ones. (4) "I've got 6 tournaments sitting over here that I can't play": three are invite-only; the 13-tournament ladder is agreed but not built. (5) Entered an event by tapping and had no way back: v110 adds "Back out" before the first match (fee back, days kept).
- ORDER HE SET: "Do the team page, and then I will leave you building the ladder and the maps tonight."
- v111 (12/28 late): Team is where the day is spent. Today card (day name, Train/Work/Rest, coach's pick glows, drills under Train, faces with the coach's word, one-day pin per player), free agents as slim rows that open. HQ: a "Today is ..." card pointing to Team and Events, Run to Friday; the old per-player card is folded under "Set every player by hand" (kept so week one's lesson and the old flow still work; to be removed once he is happy). Day bar now only on Events. KNOWN GAPS: faces are mood faces, not the player figures; week one still uses the old HQ card; "coming up" line shows only Saturday; free agents still up to six with a top scout.

## Held on branch `night` (12/28 overnight). NOT live. Live is v111.
- SIX NEW 3D MAPS, built and playing (pictures taken of each, a practice point started on each, no page errors): Tire Yard (tyres and caged water totes), Rec Ball (cheap, faded inflatables), Pipe Works, Timber Fort, The Arena (indoor, neon inflatables under lights), World Stage (two-colour inflatables with a gold band, stands, floodlights). All our own shapes. They are in the 3D practice map list.
- LADDER, FIRST STEP: seven step tournaments between the six majors, so Events lists thirteen in order: Backyard Brawl, Town Showdown, County Open, Tri-County Classic, State Cup, Gateway Open, Border Clash, Regional Major, Coast Invitational, National Championship, Continental Cup, Champions Series, World Cup. "Gateway Open" is a placeholder name for the thirteenth (the State Cup split).
  - Each step has a fixed team size (3, 5, 5, 5, 7, 10, 10), its own strength, fee and prize, and its own map. It is played on free days (1 or 2). Winning it shows an "Unlocked" pop-up for the next one.
  - The County Open now waits for the Town Showdown, and the State Cup for the Tri-County Classic. The invite-only majors are NOT gated by steps yet (the league still decides those).
  - A team that already holds later trophies loses nothing.
  - A tournament's map carries into 3D: play the Town Showdown in 3D and you are in the Tire Yard. Majors got maps too (County: Rec Ball, State: Woods, Regional: Army, National: Old West, World Cup: World Stage). The 2D match still draws its usual field.
  - Tests: 54 suites pass (new: steptest).
- NOT DONE of the ladder he agreed: the opening (single matches, win 1 Training, win 2 Gear room + free marker, win 3 tournaments); moving what each win unlocks onto the thirteen (careers at Town Showdown, complex at Tri-County, and so on): today the old unlocks still sit on the six majors and on win counts; the full-screen prize pop-up with the padlock; the tournament invite pop-up; the free helper after three losses; steps do not yet feed the league or the wild card; 32-team World Cup; best of three; loans, taxes, ages, contracts. Step prizes use the same days rule as v107 and read high on a rich team until job pay is flattened.
- Also on `night`: division buttons wrap on a narrow computer window instead of squeezing.

## Queue from the 12/28 late call (Tray talking through the game while the build ran). NOTHING here is built.
THE BOOKS
- Books by line of business: each line shows what it brought in, what it cost, what it made (day jobs, prize money, sponsors, merchandise, food, hosting), so he can see "what's making money and what's losing money by decision". He likes This week / Last week / Season.
- His read of today's lines: day jobs 100% profit; sponsors "almost like free money"; merchandise needs a cost of goods ("we should have to buy the merch"); food stand cost is sitting in expenses; hosting and hosting costs belong together; staff wages: he suggested against day jobs; counter-proposal said to him: wages are the cost of competing (against prize money, or overhead). Not settled.
- "I made $157,000 in prizes and spent 621K in staff wages. Something is severely upside down there." Balance problem to fix with the prize/job-pay rework.
- Advertising: show ROI, cost per fan against what a fan spends ("Love it").
- "I feel like I am light on expenses and cost of goods sold": training costs no money today and should. Proposed: paint as the cost of training and of tournaments.
- Checked in the code 12/28: money goes out today only for markers and parts, complex, team gear, staff wages, player careers, hosting, hiring and upgrades, entry fees, advertising, player signings, merchandise set-up (one-off), gear partners, food cost. So FREE today: training, paint, merchandise stock, travel, field upkeep, medical.
- Depreciation: markers wear out (life by games, seasons or paint through them) and must be replaced; the wear shows on the P&L and the value drops on the balance sheet; straight line only ("We're not doing the other cost seg"). The complex depreciates too, slower. Depreciation writes off against the tax bill. New marker models every season or two.
- Balance sheet: the complex line-itemed building by building, and priced like real money ("if you think we can build that complex for $176,000, you've lost your mind"); liabilities are missing entirely (tax owed, debt once loans exist); stock on hand (paint, merch). "Hiring and upgrades... almost need to sit on the balance sheet as goodwill": his idea; said to him that goodwill only appears when buying another team. Player contracts: what was paid goes on the balance sheet and is spread over the contract; a home-grown player sits at zero; squad value shown on Team as its own number (he said "Okay").
- Budget: today it only tracks and buys nothing. He chose "budgets that work": each line a standing weekly amount that buys something (adverts buy fans, training buys growth, research keeps gear partners going), with ROI on each line.
- Complexity check he asked for: keep the surface simple (faces, bars, green and red); a kid must be able to play a season without opening the books.
HQ (he said hold further HQ changes until he sees what is built)
- Week P&L on HQ slightly bigger and stacked like a statement: revenue, cost of goods, expenses, net profit at the bottom; tap for the books.
- Trophy card off HQ; the lit glass trophy case at the Complex showing each trophy earned.
- Leaderboard not hidden: top five, then his own rank if outside it, expandable.
- What's new off HQ: build notes shown once, the first time he opens the game after an update; full list on Account.
- Team practice card off HQ (Train on Team is the practice now).
TEAM PAGE (v111 play-test): Rest and Work move one day; setting one player does not spend the day (as designed). He had to ask what a blank badge means: show a tick for "he's fine". "Just train, no drills" was confusing: make it a clear pair (play a drill for more, skip for less). One unexplained jump to Friday, not reproduced. Then: "I don't know that I do like what we're doing with the team page... tell me when the team page is in its final version."
SPONSORS: six is light. Tier them (local, regional, national, all invented), with places to sit: jersey, sleeve, field banners, stadium naming rights at the top.
STAFF: cards all the same size. New seats: medical as one seat that grows (physical therapist, then sports medicine doctor; surgery is a bill, not a seat; trainer stays strength and conditioning); accountant, opens with taxes; marketing (more fans per ad dollar); groundskeeper; development coach, opens with the development squad; later an agent. Assistant coaches, one per position (front, mid, back): "Build it, but it's got to be held for late game when people start retiring"; a retiring player gets first offer on the seat for his old spot.
COMPLEX: grass to turf is too cheap; turf should be a large, costly upgrade.
MAPS: "The maps that I'm seeing look great. They also look small for 10 players." For 10 v 10: more width and more bunkers, not the same map stretched.
CREDITS: he is watching his weekly usage ("I'm at 25% for the week"); do not run heavy work without his say.
- v112 live 12/28 late on Tray's word ('Push it live'): six maps and the thirteen tournaments. Roll-back 111.
- v113 (12/28 late, on his word "we got to build it so I can see what it is"): HQ clear-out. Off HQ: the week card, team practice, the trophy card (now at the bottom of the Complex page, still the plain card: the lit glass case is not built). Week P&L stacked: revenue, cost of goods, expenses, net. Leaderboard shows the top five and his own rank, "All" opens the rest. What's new is a one-time sheet over HQ with Got it. Still on HQ: Today card, staff meeting, league table, money, books, achievements, the folded "Set every player by hand".
- HIS RULINGS 12/28 late: build the spine (opening + unlocks moved onto the thirteen) and go live as built: "make it live... if we need to restart our games, we'll restart our games". Then the books piece ("books seem cheap and easy").
- v114 (12/28 late): League table is now "Season standings", Leaderboard is "World rankings"; the Next unlock card hides once everything is open; staff cards one size; "Safe to spend this week" dropped, Books opens from the week P&L; cash moved under the team name on a computer; Train/Work/Rest buttons smaller.
- TEAM PAGE, his verdict on v111-113 (12/28 late): LOVES the Train / Work / Rest buttons, the pictures, and what each says ("Work says how much you're earning... Rest says plus 30 health"); they were too big, lots of white space. DOES NOT LIKE the row of player cards under them: "They look cheap"; he likes the information (name, mood, near limit, rest him) but not the look. The per-player picker is too wide: "you're making me scroll all the way across the screen to pick rest". "Your free agents are taking up more room than the players." He likes the LOOK of "Set every player by hand" ("a little big"). Unsettled whether it comes off HQ. Needs a redesign of the player row, not a tweak.
- He sent inspiration photos on the call (locker room, coach's office, gym, a trophy room by season): the pictures did NOT reach this chat, only his words about them. Ask him to attach them here.
- HELD COPY for the spine: he agreed ("You can do a held copy").

## Held on branch `spine` (12/28 overnight). NOT live. Live is v114.
- THE OPENING, for teams started from now on only (S.open): single 3 v 3 matches on Events ("Play a match", "0 of 3 wins"); win 1 opens Training (the SPD/ACC/STA buttons are locked with a padlock until then); win 2 opens the Gear room with one free marker on the rack; win 3 opens tournaments with a "You are invited!" pop-up. A single match pays $150 and gives no trophy. The first-week lesson says training is locked until the first win. Teams already playing are untouched.
- UNLOCKS MOVED: careers now open with the Town Showdown (was 5 wins); staff and sponsors with the State Cup (was the Regional League); level 3 buildings with the Champions Series (was the National League). Once a team has a thing open it stays open (S.lad), so nobody loses anything.
- Every ladder unlock now shows a full pop-up ("Unlocked", what it is, what it gives) as well as the gold strip.
- Tests: opentest (new, runs with the opening on) passes 10 of 10. The older suites run with the opening switched off because they start mid-game by hand: one full run gave 52 of 54, the two failures were tests that expected the old career and staff rules and were updated and re-passed alone. A FINAL FULL RUN WAS INTERRUPTED and has not been done. First-run pictures at phone size looked right (HQ with locked training, Events with the single match).
- NOT in it: fans and the complex are still at the Backyard Brawl (the chart moves fans to the County Open and the complex to Tri-County); level 2 buildings still at the State Cup; the free helper after three losses; steps do not gate the invite majors; new fields and weather from day one; loans, taxes, ages, contracts.

## From the 12/28 late call, after v113 (nothing here is built unless marked)
- PRIZES ARE BROKEN ON A RICH TEAM (live since v107): he saw $496,000 for a 3 v 3 Backyard Brawl, $823,000 at 10 v 10, about $1.2M to $1.6M for the steps, against a week costing $134,000. Cause: the "two and a half times the days of work it replaces" rule, with job pay that climbs with the division. He agreed: "It's broken." Fix agreed in talk: flat job pay, and prizes set by the tournament's level, not by what the players earn. NOT FIXED.
- TEAM PAGE DIRECTION: the field becomes the control: players standing on it with their own marker, mood face and the coach's words; tap a player for a small ring (speed, accuracy, stamina, rest), no scrolling; bench along the sideline with the same flags; Train/Work/Rest a slim strip above; free agents one thin row. A standing focus per player that sticks (his stamina-first plan). When a stat stops paying, the player lights up and one tap moves him on; the word "max" goes. A tired or injured player is flagged so he is not hunted for (auto rest or red flag: not chosen; he usually rests day 4 or 5). HIS RULING: "Keep it, move it to the team page, and then build the players. That way I can look and feel both, and we'll decide to keep one or the other": the by-hand card moves to Team with slimmer rows AND the tap-on-the-field way is built beside it.
- PLAYER CARD: change name and look at the top; see the player on it; "a baseball card of the player": front his picture with marker, name, number, position; back his numbers; border grows with him (rookie plain, veteran foil, legend gold); a retired player's card hangs in the trophy room.
- 3D: between rounds the button says "Back to manager": it should say "Next match" (the end-of-tournament wording is fine). Opponents seem to know where he is after he tags the one who spotted him: they should look at where he WAS, not track him after he moves (check what the code does first).
- He likes the new week: "I'm actually playing paintball now... 2 major tournaments a week, rest on Friday and play the league on the Saturday."
- Monetizing and "why are games not better" were talk only; nothing decided.
- Inspiration photo from Tray (12/28 late), 'Player locker room': a pro team's locker room. IDEAS ONLY, nothing copied, no real team's name, logo or colours. What to take from it: a row of wooden lockers, one per player, each with a name plate above, his jersey with his number hanging in it, his mask on a shelf, a chair in front; the team's own name large on the wall; screens above. Fits the Team page: each player's locker shows his jersey, his own marker and his mask, in OUR team's colours and name. Not built. The other three he mentioned (coach's office, gym, trophy room by season) have not arrived in the chat.
- All four inspiration photos have now arrived (12/28 late). Tray: "I know copy rights just get the general idea of what I am looking for as inspiration." IDEAS ONLY: no real team's or school's name, logo, colours or photos go in the game. What each gives us, in our own shapes:
  - Player locker room: one wooden locker per player with a name plate, his numbered jersey, his mask on a shelf, a chair in front; our team name large on the wall. For the Team page / a locker room at the Complex.
  - Coach's office: a room high up with a wall of glass looking down on the team's own field, a big screen showing last match's numbers, a few chairs. For the staff meeting / coach's advice: the coach talks to you from a room that overlooks your field.
  - Gym: a big floor of lifting racks in rows in the team colour, mats with the team's own mark, players working in pairs, seen from above. For the gym at the Complex and for Train: the bigger the gym level, the more racks.
  - Trophy room, tournaments won by season: wood-panelled wall of lit glass cases, ONE CASE PER SEASON with the year above it, the season's record and its trophies inside, a single prize piece on a pedestal in the middle, polished floor. For the trophy case at the Complex: a case per season, with that season's record and every tournament won that season, and the best trophy on the pedestal. Retired players' cards can hang here too.
  Not built.
- Final full run on the held spine (12/28 late): 54 of 54 older suites pass with the opening off, and opentest passes with it on. Held on Tray's word ('You can do a held copy'). Not live.
- Checked 12/28 late (Tray: 'they just know where I'm at'): in 3D, shooting needs line of sight (PB.canSee), but the flank run (engine.js ~line 310, PB.FLANK) is sent at wherever the human is actually hiding once he has kept to cover long enough: it does not use a last-seen spot. So at higher levels they do come to where he IS. Change wanted: flank toward where he was last seen. 'Tie-dye' does not appear anywhere in the game's files; source unknown.
- v115 live 12/29 on Tray's 'Yes' to putting the spine live: the opening for new teams, unlock moves, unlock pop-ups. Roll-back 114 (a roll-back does not undo a save already changed). Prize problem still unfixed.

## 12/29 morning. HIS STANDING ORDER: "Run all six, and each one as it passes its test" = each piece goes LIVE when its tests pass, no stopping to ask.
ORDER: 1 pay and prizes (flat job pay; prizes set by the tournament). 2 Team page (by-hand card moved over, tap-on-the-field beside it, rest flags, mood). 3 rest of the spine (free helper; fans and complex moved up the ladder). 4 the books (things that should cost money; profit by line of business). 5 small fixes (5 v 5, Next match, the flank, staff cards). 6 the baseball card. Left off on purpose: sign-in (needs his picture), ages/contracts/free will.
RULES HE SET 12/29:
- "The rule that rules them all": all features are VISIBLE from day one, just greyed out, unclickable, or not counting yet. Mood: "You see the mood, it's just always green. Until it starts mattering."
- Early game must be "a slow trickle and not gaps": he came out of early matches with two or three things unlocking at once ("bam, bam, bam"). One thing at a time, less reading, less clicking. He leaves the exact order to me.
- Research on gear (he could upgrade cleats but not research them): research is a late-game addition.
- Pare the words on cards: "Make it dummy proof. Stamina is how much you can do before you rest." One plain line; more detail only if they tap (speed: harder to hit, gets there faster; maybe later a higher injury risk).
- He likes: hitting Train and everybody just trains ("pretty nice... easy for early game"). Still "not real happy with the player page".
- v116 (12/29), piece 1 of 6: JOBS PAY THE SAME IN EVERY LEAGUE (PB.JOB_BASE 16: dog walker about $10 a day, welder $27, a doctor at the top $216). Career promotion and switch prices follow the job, so they are flat too. Staff wages stay on the tournament's money scale. PRIZES are the tournament's own (the "days of work" rule is gone): 3 v 3 / 10 v 10: Backyard $400 / $1,100, County $1,000 / $2,750, State $2,600 / $7,150, Regional $6,500 / $17,875, National $15,000 / $41,250, World $35,000 / $96,250; steps as in their table. Careers open with the FIRST trophy (Backyard Brawl), his ruling 12/29. The meet-your-team card lost its paragraph. The opening shows one pop-up per win, one short line; the ladder's other unlocks go back to the gold strip (v115 had stacked pop-ups). Tests 54 of 54 plus opentest.
  WATCH: at the top, staff wages (level 5: $12,600 a week each in the World League) now have to be paid from prizes, sponsors and the gate, not from jobs. Not play-tested. His own team keeps its cash but its work income drops to a few thousand a week.
- Landscape on a phone (12/29): the training mini-games (the rhythm game) distort when the phone is turned; the 2D match does not rotate. Goes with the small fixes.
- v117 (12/29), piece 2 of 6: THE TEAM PAGE RUNS THE DAY. Tap a player on the field: the bar under the field sets his day (Team / Train / Work / Rest, today only) and what he trains whenever the team trains (Coach picks / Speed / Accuracy / Stamina, kept until changed: S.focus). Every player on the field carries a badge: tick = fine, 😴 = needs rest (health under 60), plaster = hurt, star = all three stats full, or today's own job. The day card lists only who needs him (tap the chip to pick that player) or "Everyone is fine". The chip-per-player row is gone. "Set every player by hand" moved from HQ to the Team page, slim rows, its own Run button. BOTH are live so he can pick one. HQ's Today card shows who needs rest and has Skip today / Skip to Friday. Mood face shows from day one, green, and a pop-up says "Mood counts now" the day the team manager is hired. Drill words: "Play a drill for a bonus, or skip it". Free agents: three on show, the rest folded. The word "max" is now "full". Tests 54 of 54 plus opentest.
  NOT DONE in this piece: the redesign of the player figures he called cheap-looking (they are the same figures with a badge); a calendar of what is coming up.
- v118 (12/29), piece 3 of 6: THE REST OF THE SPINE. For a team on the new start (S.open) only; a team already playing keeps every door it has: TEAM GEAR (shoes, masks, uniform) opens with the Town Showdown; FANS AND MERCHANDISE with the County Open (no fans are counted before that); THE COMPLEX with the Tri-County Classic; RESEARCH (gear partners) two tournaments later than before: uniform at the State Cup, shoes Regional, masks National, markers World. PADLOCKS: fans, team gear, the complex and research each sit in their place as a greyed box with a padlock and "Opens: win the ...". ONE ANNOUNCEMENT AT A TIME: a second unlock earned on the same win waits in a queue (S.ladQ) for the next win or week; the feature itself is open at once. FREE HELPER: lose three times running at the same event (single matches count) and a player rated about 6 above the field offers to join, free, once per event; he waits at the top of Free agents until signed. "Careers" no longer shows under New for you before careers are open. Fix: a new team was being given 8 fans a win on reload by an old catch-up rule. Tests 54 of 54; opentest 19 checks.
  NOT DONE: features that are simply absent before they open (staff meeting, weather, 5 v 5) are not all drawn greyed from day one: only fans, team gear, the complex, research, careers, training and tournaments have padlocks. Difficulty at the points where kids get stuck was not looked at. Level 2 buildings are still at the State Cup.
- v119 (12/29), piece 5 of 6 (small fixes, done ahead of the books): 3D: after a win with another round to play the button says NEXT MATCH and goes straight into the next round in 3D (a pop-up waiting in the manager stops the chain so he reads it); a loss or the final still says Back to the manager. THE FLANK goes to where they last SAW the free player (seen now, or at the break), not to where he is: move unseen and it arrives at the wrong bunker (new engine test flanktest.js, 120 real-time points). WORDS: the meet-your-team card and the first lesson say "Speed: he gets there first. Accuracy: his shots hit. Stamina: how much he can do before he rests." and SPD / ACC / STA on any of his own player cards is a tap for two or three more lines. "10 a side" in an old news line is "10 v 10". PHONE TURNED SIDEWAYS: the drills, the 3D game, the 2D match, the complex and the marker now measure the screen again 0.15 and 0.5 seconds after a turn (a phone reports its old size for a moment), and the drills lost a minimum size that squashed the picture on a short screen. NOT REPRODUCED here: a desktop browser at phone size re-fits correctly, so this is a blind fix that needs his phone. Screens that will not rotate: not looked into. Tests 55 of 55 (flanktest added); opentest 19.
- v120 (12/29), piece 6 of 6: THE BASEBALL CARD. A player opens as a card: his picture in team colours, team name, rating, and a border that grows with his own stats: Rookie (under 55, plain), Pro (55, grey 5px), Star (70, gold 7px), Legend (85, heavy gold). "Name and look" is a button on the card and opens right under it (it was at the bottom by Release). Tests 55 of 55; opentest 19; pictures at phone size and 1440.
  NOT DONE: retired cards in the trophy room (nothing retires yet: it comes with ages and contracts); the card is the front only, the career stats card under it is unchanged.
- STILL TO DO of the six: piece 4, THE BOOKS. Held for his word on prices, because flat pay (v116) already cut income and new charges on top could sink a team. Safe half (profit by line of business, cost per fan, depreciation shown) can go without a call; the new charges (paint, training, travel, upkeep, medical, merch stock) need a price list.
- v121 (12/29), piece 4 of 6, FIRST HALF ONLY: THE BOOKS BY LINE OF BUSINESS. New page in the books, "By business": Tournaments (prizes less entry fees), Day jobs (less career promotions), Sponsors, Merchandise (less adverts), Food stands (less food), Hosting (less hosting costs), Achievements and other; then "Shared by the whole team" (staff wages, signings, hiring and upgrades) and the net. This week / last week / season. It names the best line and any line losing money, and says when the shared costs are bigger than everything the businesses made. The net ties to the HQ card (tested). Adverts show the cost of a fan; the fans card says what a fan is worth a week and how long flyers take to pay back. Tests 55 of 55; opentest 19.
  HELD, needs his prices: the new charges (paint, training, travel, field upkeep, medical, merchandise stock). Also not built: depreciation on markers and the complex, liabilities, budgets that buy something. Reason for holding: v116 cut job income to a few thousand a week and prizes to the tournament's own money, and staff wages still scale with the league. Charges on top of that, with no play-test, could sink his own team.
- v122 (12/30), from his play-test notes:
  CAREERS PAY. "We have made work pay so little it is not worth it... Work pays $500 after I invest a ton of money." Each career step now pays a bit more than double the last (was about 1.6 times); the first step and the starter jobs are unchanged, so the early game is the same. Medicine a day: 8, 19, 44, 103, 242, 566, 1,328 and 1,992 with all five raises (his own figure, "$2,000 a day"). Trades top 1,660, Sports 1,217, Food 885. A promotion costs about 15 working days of the raise it brings (was 40): volunteer to doctor is $25,720 in all. Players already promoted move to the same step of the new ladder (save flag payV 2). NOT play-tested; five top doctors working five days is about $50,000 a week.
  TEAM PAGE: a table of every player under the field: mood face, name, spot, Speed, Accuracy, Stamina, Health, flag. Tap a row to pick him. ("I cannot easily see the players or their skill levels... now I have to click into the player card.")
  ADVERTS: the bigger the buy, the cheaper each fan: Flyers $150 for 6, Radio $600 for 30, Billboard $2,000 for 125, TV spot $6,000 for 500, Streaming deal $15,000 for 1,500 (before the fan rules scale them). He wrote "sponsors"; read as fans and adverts.
  3D: any player can be played at 7 v 7 and 10 v 10 (the picker offered three). You stop at the net, fence or tape you can see, 1.3 to 1.6 m outside the painted lines, not at the line itself: that was the "clear wall" behind the pipe pile on the back line; it was the same on every map. The match engine still places you inside the lines.
  He likes the mood change table.
  OPEN, his call: STAFF. "I can train them, and they get better, but they do not become something new. We talked about how this would work like team recruiting." Facts: a staff market exists (Staff page, "looking for work", 4 a week) but at State level in season one every candidate is level 1 (top = league - 1), so nobody better than a beginner can be recruited; and a course changes the person's title (Volunteer parent to Former division player to Former pro). Asked him which way: a person is who he is and better people are recruited, or keep one person who trains up.
  OPEN: promotion to the State League only at the end of a 12-week season (asked 12/29, no answer yet).
- v123 (12/30): PAINT SPLATS, his ask ("a splat effect instead of just a circle. Reduce the size of the paintballs."). One shape maker, PB.splatShape(seed, drip), used by the 3D game, the 2D match and the drills. 3D: flat splats laid on the drawn surface of the bunker (not its solid box), some run down walls, loose drops fly off a hit; when you are tagged your mask is splattered in their colour for 1.8 s (was a round tint). Balls: 3D 0.055 to 0.032, 2D 1.25 to 0.75 (about 40% smaller). Splats clear when the map changes. NOT checked: speed on a real phone.
- v124 (12/30): THE GOLD DOT never points at Skip today, Skip to Friday or Run day ("that should never happen. If there is nothing to recommend it should just not have yellow dot"). On HQ on a prep day it marks a player who needs rest, or the next match for a new team still in its first three wins; otherwise nothing. The HQ tab's own dot follows the same rule. Tests in tests/opentest.js. HANDOFF.md written for a separate live PvP chat on branch pvp.
- v125 (12/30): TEAM PAGE, ONE CONTROL. He picked mock-up 1 of 3. One row a player: Work / Speed / Acc / Stam / Rest, tap to pick, then Run. Picks carry over; rest lasts a day. Everyone row: Coach, Train, Work, Rest fill the picks, nothing runs until Run. The coach's choice has a gold outline, bench included. Gone: by-hand list, one-day pins, "When he trains". Drills are under Run. Stats show today/limit (66/70) and a bar, his call over the hidden limit; before staff open there are no limits, so only the number. Recruits still show only the scout's range.
- v126 (12/30): REAL LIMITS, his call ("just rip the Band-Aid"). He saw most of his team at 97 in everything. Causes: teams trained before limits existed were let off, top recruits averaged 95, camp and drills ignored limits (drills could reach 99), and top gear put every stat of every player at 99 in a match, so nothing about a player mattered there.
  - One star skill each (PB.limitsFor, PB.starOf); the other two top out lower. Older teams change once on first open (realLimits, S.lim); what they were is kept in S.preLim. Recruits, tryouts and the free helper get the same (limitPlayer). Teams that reach staff later lose nothing.
  - Gear goes past 100 (his rule: "That is the point of gear"). A player tops out at 97; gear, spot and mood add on top in full (PB.TOP 150 only stops a runaway number). The old 99 ceiling in matches is gone, in the 3D game too. Rivals not touched.
  - Spots: Front = Speed, Mid = Stamina, Back = Accuracy (PB.fitBonus, up to 5 either way). Eight matches at a new spot make it his main one (PB.playSpot, p.sp); the old one stays half learned.
  - Scouts: a recruit shows today / a range for his limit and a line from the scout. Level 1 wide and small talk, level 2 names the skill, level 3 up narrow, with the weak skill and the best spot. No scout: "?".
  - Checked by simulation (1,500 matches a line at 3 v 3, 400 at 5 v 5), all-97 team with top gear at the World Cup: 3 v 3 56% before, 65% after; 5 v 5 about 57% before, 73% after. Easier at the top, because gear now counts. Rivals have no stat gear of their own: he chose to leave them alone for now and see how it feels.
- v127 (12/30): the Team list is grouped by MAIN SPOT (his words: "It should never say bench.. It should show their primary spot"). Starters first with a star; "at Mid 3/8" while learning, "try Mid" when his skill fits another spot better. The player card says "Main: Front".

## 12/30: State League door, travel, paint in stock (v128)
- State League: County Open win, applied in lgAdvance (also for teams that had already won it). Week 12 wraps the season first.
- Travel: tripMajor / tripStep / payTrip / undoTrip. S.travel is 'first' or economy; short of money falls back to economy.
- Paint: PB.PAINT, S.paint = { std, trn, use, keep }. Opens with two free cases of standard. Even teams, 8,100 matches a grade: no paint rule 51.0% wins, practice 42.0, standard 48.8, tournament 53.7.
- Use: a 3 v 3 sim match is about 380 balls at five balls a shot (10 v 10 about 1,800). In 3D a teammate's shot is one ball and yours count one by one: a scripted point with the trigger held used 431.
- Prices $120 and $240 a case are first guesses. Tests: painttest.js; pictures: paint1.py. los5.js fails without /tmp/engine.prelos.js, an old file that is not in the repo.
- How hard they shoot (PB.FIRE, S.paint.fire): burns 0.6 / 1 / 1.6 times the paint. On standard, even teams: Save 45.1% wins, Normal 48.8, Spray 52.3. In 3D it changes team-mates only, and the balls drawn are the same; it moves their hits and the paint count.

- v129 (12/30): DRILLS WITH NO END. All three run until three misses and get harder each level; a cleared level wins a miss back in Snap shots and Rhythm run. Worth 40 to start, 65 after level 1, then +10 a level (+14 in Coach's call), no top; the coach's bonus is on top. The X keeps the points once a run has started. Snap shots: real players, a lady with a baby to leave alone, 9 to 15 bunkers on a computer. Coach's call: redrawn, your player runs the route. Long holds no longer pick text (needs a check on a real iPhone). Bot: `tests/pictures/drillbot.py`.

- HQ AS THE COMMAND CENTRE (12/30, built on branch hq-command): his vision: "It is the command center... the hub, not the spokes. It consolidates the decisions." `callsCard` on HQ: Set the day (rest the tired ones, or set everyone, without leaving HQ), the coach's office (`viewOffice`, one idea at a time, also open on game day), the weekly fan event. A call shows only while it is waiting; adverts and faces stay off it. Fans and the week's change (`S.fanD`, `S.fan0`) sit beside the cash on every page. The books are a Finance tab. League and World share one card; World has a CPU teams switch. One save warning, worded for phone or computer. Next unlock card removed; achievements are in the computer sidebar and on Account. A ribbon says when a newer version is out. Pictures are in `img/`, rendered in Blender.
- STILL TO BUILD, agreed with him: trophy room at the top of HQ (a rendered wood case, each trophy its own rendered picture, placed when won; small banner, tap for the full room); The Sunday Splat (front page on the last tournament; needs the last result saved); the office in three versions (garage, clubhouse, pro) swapped as he climbs.
- HQ, his second round (12/30): CHOOSING IS DOING. "Run Wednesday" is gone from HQ: a tap on Coach (his advice), Train (the last stat picked for each player, `S.focus`), Work or Rest plays the day (`dayGo`). Tired players he rested stay resting. Mixed picks made on Team play with My picks. Training mini-games start from HQ (`day-mini`, one bonus a week as before). The three fan events are buttons on the card. No day strip. Skip says Skip to Saturday and what is on. Sign-in note is in the computer sidebar in gold (bottom of HQ on a phone). Cost of goods is always on the Money card. Week one still uses the old lesson page.
- HQ told apart (12/30, "make it clear of the options you have to spend the day"): First = free (staff meeting, rest the tired). Spend the day = pick one (Team day, Fan event, Play an event), each tagged with the days it uses.
- HQ, third round (12/30): ONE COACH (`.coachcard`: his plan for the day with Follow his plan, and Walk in for the ideas; no second Coach button). Play an event lists the three biggest prizes he can enter. THE SUNDAY SPLAT is built (`paperNote` writes `S.paper` when an event ends, `paperCard` draws it): real rounds, scores and the star with the most tags. New for you is a gold bar at the very top. On a phone Fan event and Play an event fold to photo bars. Fonts added: Playfair Display, Old Standard (OFL).
- PREVIEW: one playable preview of the branch, made-up teams, kept at one link and updated in place. Do not make more mock-ups.
- HQ tightened (12/30, "too much dead prime space"): yesterday's result is a small panel beside the coach (his plan by name on a fresh week), sponsor money sits by the title, the locked staff bar is slim.


## 12/30: free agents (v132 when released)
- FREE AGENTS: the whole list is new every day (first built as one a day; his answer: "You would not know you had the perfect recruit without the scout"). A free helper stays. With a full roster, "Pick who makes room" releases one and signs the other in one go.
- ROSTER 12 (was 10), his ask: ten for 10 v 10 and two subs. Marker rack 14.
- WHAT A RECRUIT WANTS, from the scout: one thing at level 1, two at level 2, all of it at level 3 with a verdict (easy or hard to keep happy). Two new wants, recruits only: improve (train 2 days a week; learns 25% faster, PB.IMPROVE) and lux (first class on weeks you travel). His words: "We want players that want to improve. Not players that want 1st-class travel and rest each week." The coach now trains or rests a player who asked for it.
- Snap shots after his first play (12/31): a hit is the drawn shape itself (PROBE in practice.js), not a box, with 5 px of give for a finger and 2 for a mouse, and never through a bunker. Strict 3 lives: the life won back at each level hid the ones lost to getaways, so it is gone here (Rhythm run keeps it). Check: tests/pictures/snaphit.py.

## 12/30 late: the team shoe (branch `shoes`, released after v132)
- His ask: uniform, shoes and masks should act like the marker page; off the shelf first, then a partner, then research, then sold to fans under a player's name. Settled: ONE set for the whole team, built one at a time. Shoes are first; mask and uniform follow the same pattern.
- Page: Gear room, Team gear, Shoes. `viewShoe` in game.js, `shoe3d.js` for the model (same turntable as the marker). Numbers in `PB.SHOE`, `PB.SHOE_RND`.
- Sole IS the old cleats level (`S.gear.cleats`): same prices, same +4 Speed. New: `S.gear.grip` (mud), `S.gear.sup` (leg injuries), `S.gear.deal.shoe` (signed), `S.gear.sig.shoe` (whose name), `lab.grip` and `lab.sup`, `proj.f` (what is being researched). The third spikes and support parts are partner only.
- Sales: 10% of merchandise, +1% a version (to 10), up to +15% for the player's followers. Needs one finished version and a merch table.
- Partner timing (his pick): new teams get the uniform partner at the Tri-County Classic (was the State Cup) and the shoe offer at the State Cup (was the Regional Major). Older teams unchanged. The Regional Major now opens nothing new: the mask partner (Nationals today) could move there when masks are built.
- Planned next. Mask: lens (glare), anti-fog (cold, rain), airflow (heat), weight (Stamina); no protection level, every mask is safe. Uniform: jersey (heat, cold), pants (rain), padding (injuries).
- Prices and percentages are first guesses. Test: shoetest.js; pictures: shoe1.py.

- Branch complex-v2 (12/30 night, released after the shoe): THE COMPLEX REBUILT. His words: "I love the 3d picture! Other then that this is cheap and clunky."
  - Page: the picture with five doors under it (Grounds, Lockers, Gym, Office, Trophies), one tile a building, ONE card for the one picked, builders on one line. Tapping a tile turns the picture to that building.
  - rooms.js (new): locker room (a locker, jersey, number and mask for each player), gym (2, 6 or 15 racks by level), coach's office (needs the grandstand; the glass looks on the real field model), trophy room (a lit case per league season with its record; the best title on a stand). All shapes and words drawn here.
  - S.tlog = { season: { title id: count } } is written from now on. Titles won before it share a case called "Earlier": the game never noted which season they were from.
  - Food: a slider for each dish, 25 cent steps. Crowd = fans x 8, 10, 13 or 16% by seating. Odds that one person buys fall as the price goes up (foodOdds; each dish has its own hidden turning point). The page shows the odds, what a dish costs, and last week's result, never the best price. Old Low/Fair/High prices carry over as dollars.
  - Costs, all 15 levels: 361,000 before, 1,539,500 now. Level 1 is close to before, level 2 about double, level 3 about five times. Builders 10,000 and 60,000. Turf 60,000 once, +10 fans a week. A team keeps what it built, valued at what it paid (S.cx.old); a team already on turf keeps it.
  - NOT checked: a whole career played at the new prices; the rooms on a real phone.

- HORN RUN (12/30), branch mode-horn-run (pushed 12/31), NOT merged to main, NOT released, waiting on his go. His ask: "Bomb Squad (Demolition)... carry a prop bomb to a target zone and hold it there until it detonates, while defenders try to stop them or defuse it. Build for PVP and PVE." Agreed first: computer opponents only for now (PvP has no shots or score yet), a horn box instead of a bomb (name offered, he did not object), no new button.
  Rules in engine.js (PB.HORN, PB.hornInit(X, att), PB.hornState, PB.hornPoint; hornTick runs inside PB.pointRun only when X.horn is set, so every other point is untouched). The target is the bunker nearest the middle of the defenders' half. Stand in the ring with the box about 3 s to set it; then a 16 s fuse; a defender standing on the box about 6 s shuts it off. Attack wins by the horn or tagging everyone out; defence by tagging everyone out before it is set, shutting it off, or the 96 s clock. Once set, tagging out the last attacker does not end the point. A tagged carrier drops it; any attacker within 1.5 m takes it; one computer attacker goes for it. The computer carrier goes bunker to bunker and is easier to hit (load), the man on a set box much easier (open).
  3D (arena.js, arena.html): Match / Horn Run chips on the first screen (or arena.html?horn=1), always 5 v 5, sides swap each point, first to 3, any map. Gold ring and beam on the target, red box with a beam when it is on the ground, a bar under the score, ring and box on the radar. Pays nothing, writes nothing to the save, no card in the manager yet.
  Tested: tests/horntest.js (rules, 520 points both ways round) and tests/pictures/horn.py (three whole matches each on a wide and a phone-sideways screen, no page errors). Computer v computer the attack wins about 42% in real time. NOT play-tested by a person: the timings, whether carrying feels fair at each level, and a real phone.
  WORKS: the whole mode against the computer, attacking and defending, on every map, phone and computer layouts; picking up a dropped box yourself; setting it and shutting it off by standing there; the ordinary match is unchanged when the switch is on Match.
  NOT FINISHED: no PvP (the pvp branch has no shots or score yet; the rules are in engine.js ready for it). No card in the manager and no NEWS line. Computer teammates do not escort the carrier or guard the ring on purpose: they play their usual point around it. Only one computer defender goes to a set box. Timings are a first guess. Standing in the ring on the easiest level got the tester tagged within about two seconds, so setting it yourself may be too hard.
  TESTED: horntest.js, flanktest.js, youtest.js, m5.js, smoke.js, test.js, fivetest.js, lostest.js pass; tests/pictures/horn.py plays three matches on each screen size with no page errors. los5.js fails for a missing file (/tmp/engine.prelos.js), not checked against main. NOT run: the full 55 suites and opentest.js. Do that before any release. Nobody has played it by hand.



## Built 12/30, NOT released (branch `mode-capture-the-flag`; Tray: "do not post it until I say so"): flag games
- Two modes besides the plain game, both in the engine (`PB.MODES`, `PB.FLAG`, `flagInit / flagTick / flagDrop`), so Sim it, Coach it and 3D all play them. A plain point is bit-for-bit as before (600/600 matches against the old engine).
  - **Center flag** (`ctf1`): one flag on the 50; take it and hang it at THEIR base.
  - **Capture the flag** (`ctf2`): a flag at each base; take theirs and bring it home. Points run 1.5x longer.
- Tagging everyone out still wins. A tagged carrier drops the flag. In ctf2 a dropped flag goes home when its own team touches it, or after 10 ticks. On time, a team holding the flag wins.
- Computer players: one runner a team, bunker to bunker, choosing cover few opponents can see; everyone shoots the carrier first; in ctf2 the Backs stay home.
- Tray's rulings: build both; a fixed few tournaments. Set on `TSTEPS` as `mode`: Tri-County Classic = Center flag, Border Clash and Coast Invitational = Capture the flag. The mode comes from the tournament, so the save did not change (no `migrate`).
- Changed from what Tray wrote: he said you win ctf2 "while keeping yours safe". Built first as "only counts while your flag is home": one point in ten ended with both carriers waiting at their bases. Now the first team to bring a flag home wins.
- 3D: flags and base rings on the field, a line under the score that says what to do, flags on the radar, and a Classic / Center flag / Capture the flag row on the practice screen. PvP (branch `pvp`) can pass the same `mode` to `PB.pointInit` once it has shots and scoring; nothing was changed on that branch.
- Measured, even teams: about 10% of points end on the flag in both modes at 3 v 3 and 5 v 5 (23% in 7 v 7 Center flag); the rest by elimination. +10 on every stat wins 65% (ctf2) and 59% (ctf1); plain is 65%.
- NOT tuned: Rush is weak against Hold in Center flag (31% at 3 v 3; plain 44%). In 7 v 7 ctf2 the same plan against itself favours your side 63-37.
- NOT checked: the Coach it screen by eye (the script's screenshot was blank on `main` too); a person playing it; a real phone. A player you have taken over (in Coach it, or you in 3D) is never sent for the flag by the computer: he gets it only if you take him there.
- Tests: new `ctftest.js` (in `runall.sh`). `los5.js` fails on a fresh machine because it needs `/tmp/engine.prelos.js`; that was so before this change.
- NOT built: the PvP screen where players pick the mode (live PvP has no shots or scoring yet). A NEWS line (v 77) is written but the version number in `index.html` / `arena.html` was not bumped, because nothing was released.
- Tested 12/30: `ctftest` plus `flanktest youtest m5 lostest calltest steptest smoke test fivetest plantest tut2test`, all passing. The full `runall.sh` was not run. By eye, by script: Sim it at 5 v 5 in both modes on a phone-size screen; 3D practice at 3 v 3 in both modes (take the flag, carry it to the base, win the point; a computer carrier).


## Protect the President (live PvP mode). Branch `mode-president`, Dec 30. Not released, not on `main`.
Built on top of the `pvp` branch (step 1: two people on one field). Details in `HANDOFF-PVP.md`.

**Works**
- A "Protect the President" button on `pvp.html`, behind the parent check. The friend's device is told the mode; his link does not change.
- 3 v 3. One person is the President, fully armed, with two computer bodyguards. The other person leads the ambush with two computer players.
- President wins the point by reaching the gold zone at the far end, or when the ambush is wiped out. Ambush wins by tagging him, or when time runs out (about 2:25). Roles swap every point; first to two.
- Live paint between two devices (new): each person's shots, computer players' shots, tags, who is out and the score agree on both. The first device has the last word.
- Gold beam and ring for the zone, gold star over the President, zone and President ringed on the radar, role and clock at the top.

**Not finished**
- Bodyguards and ambushers play ordinary paintball. They do not escort the President or guard the zone on purpose (engine work).
- The friend's paint does not make the first device's computer players duck.
- A dropped connection mid-point: the computer does not take over.
- 3 v 3 only. No link from the manager, nothing pays or counts.
- PvP stays closed to the public until the lawyer answers the under-13 question.

**Tested**
- `tests/pvptest.js`: two copies of the real match, in one browser and over a stand-in connection. Shooting, a tag on the President, the zone win, the swap, first to two, both devices agreeing, no errors, nothing written. Passed several runs. The older step 1 checks still pass.
- `flanktest.js`, `youtest.js`, `m5.js` pass. `los5.js` fails with and without this change (it needs `/tmp/engine.prelos.js`, which `setup.sh` does not make).
- Screenshots of both views in Chrome on one computer (`tests/pictures/vip.py`).
- **Not tested:** two real people on two real phones over the real connection. The full 55 suites were not run.

## Player ages (12/31 evening, released in 140)
- His rulings: learns fast through 27; retires at 40; nobody already on a team is older than 23 (they are 18 to 23). Earlier rulings kept: a season is a year, fade from the early thirties, staff slow it.
- `PB.AGE` in engine.js holds every number. Training x1.2 through 27. From 31: -1 Speed and -1 Stamina a season; from 36: -2, -2 and -1 Accuracy. The limit falls with it, so it cannot all be trained back. A trainer and the gym save each point 12% of the time per level, 60% at most.
- Free agents 18 to 34 (my call, so that fading is ever seen); from 29 they cost 5% less a year. Injury risk +4% a year past 30.
- Ages are worked out from the player's id (no dice) the first time he is seen, then kept on him. Birthdays and retirements: `birthdays()` at the end of `lgWrap`. A warning comes at 39. If a retirement would leave too few, a 19-year-old steps up free. Retired cards (`S.retired`, last 20) hang in the trophy room.
- NOT in it: rivals do not age; no contracts, quitting or poaching; teams not yet in a league do not age.
- Tests: `tests/agetest.js`. Pictures: `tests/pictures/ages.py`.
- THE TROPHY ROOM (12/31, branch trophy-room): thirteen trophies, one per tournament (`CUPS`, `img/cups/`), three cases (`CASES`, `img/case-*.jpg`): garage shelf, oak case from the State Cup, champions' case from the National Championship with a middle spot for the World Cup. A lit shelf sits beside "Today is..." on HQ (`hqShelf`), so it takes no height on a computer. A tap opens the room (`viewTrophies`). A new title sets `S.newCup` and it drops in once, back at HQ (`newCupCard`). ONE ROOM: the HQ shelf and the Trophies door at the Complex open the same room, with All and each season (`caseFrame`, `caseBelow`; seasons come from `S.tlog`), and retired players' cards under it. ONE OFFICE: the Office door shows the same picture and ideas as HQ (`viewOffice`), and opens with the State Cup. The 3D trophy room and office in rooms.js are no longer shown. Pictures were made in Blender; the scripts are not in the repo.

## More world rankings (12/31, released in 141)
- He asked for a leaderboard for each mini-game high score, win ratio and team strength. World on HQ now ranks by Titles, Win %, Strength or Games (Shots, Calls, Rhythm). REPLACED the same night: he did not want to click through each, so it is one table, a team a row and a score a column (`COLS` in `boardCard`); a heading sorts.
- Win % needs 10 matches to be ranked. CPU teams are not on the mini-game lists: no made-up scores. A mini-game score is 100 a level, so the coach's bonus does not change it. Bests are in `S.best`; runs before this were never kept.
- Mini-game scores need a database change that has NOT been run. Until then a player sees only his own best. To run in Supabase, after his yes:
  `alter table public.board add column g_tg int check (g_tg between 0 and 20000), add column g_call int check (g_call between 0 and 20000), add column g_beat int check (g_beat between 0 and 20000);`
- Scores come from the player's device, like the rest of the line, so a determined cheater could fake one.
- Tests: `tests/boardtest.js`. Pictures: `tests/pictures/board.py`. Not tested: the real server, two real accounts.

## One team list, ages beside names (12/31 evening, released in 143)
- His words: "Age has to display next to the name on the team list" and "it is frustrating that the look of the team list changes when a training or recruiting day comes up."
- The Team page had two lists: the work/train/rest grid Monday to Friday, and a different table on Saturdays, at tournaments and in week 1. Now there is one grid, always in the same place; with no day to spend its buttons are greyed and it is read only. `rosterTable` is gone. Picture check: `tests/pictures/teamlist.py`.

## Bigger maps (12/31 evening, released in 145)
- His ask: "We need to enlarge each map. They are too small for 5v5 and up. Players are easy to find and can be killed down the lanes if one person on an end dies. They need to be more complex."
- 3D only, 5 a side and up, practice and real matches. 3 v 3, the manager's Sim and 2D Coach are untouched (1,200 same-seed points identical to the old engine).
- `PB.bigField` and `PB.BIG` in engine.js. Each map has `plan` (its landmarks) and `lay` (the best of 45 seeded layouts per size) in `MAPS`. A tournament field with no map of its own gets a big home layout from its own seed.
- Size: 5 v 5 about 36 x 48 m (was 27 x 34), 7 v 7 about 44 x 53 (was 32 x 34), 10 v 10 about 56 x 58 (was 43 x 34). Straight lanes up the field stop at about 31 m; before, every map had one open from end to end.
- His second note: "you need the variation almost lost in the map. There still needs to be some shooting lanes it is not CQB." So: fewer pieces, sizes vary, small ones stand a little crooked (looks only), and 2 (5 a side) or 4 (7 and 10) long angled shooting lanes a map, each held from cover at both ends (`PB.BIG.lanes`).
- Computer players run round cover (`PB.route`), and Backs and Mids hang back until the point is well on.
- Points between computer players: about 66 s at 5, 88 at 7, 115 at 10 (was 54, 65, 84).
- Horn Run retuned for the big maps (`PB.HORN.big`): attack wins 44 in 100 (36 before). Fuse a little shorter, shut-off a quarter longer, target nearer the middle.
- Tests: `tests/bigmaptest.js`.
- Not checked by a person: how it plays, difficulty by level, and speed on a real phone at 10 v 10.

## 12/31: a tab and a lab for every piece of gear (released in 146)
- His ask: research per piece of gear, not one for the team; "Team gear" goes away and each piece gets a tab next to Markers. The Gear room is now Markers, Uniform, Shoes, Masks, Paint (`ui.baySeg` is '', kit, shoe, mask, paint).
- `S.gear.proj` became `S.gear.projs[piece] = { f, w }`; `S.labDone` is now a list. A running project carries over when an old save loads. The shoe still does one project at a time (sole, spikes or support). The marker partner's research sits under the parts on the Markers tab.
- The books category "Team gear" is renamed "Uniform, shoes, masks" and old saves are converted.
- STILL TO DO, his words: "the gear still needs to be upgraded; it is just the standard team gear." Uniform and Masks still have the old pages. Mask first, then uniform, built like the shoe (plan under 12/30 late).
- Tests: labtest.js; pictures: gear5.py.

## Livelier computer players in 3D (12/31 evening, released in 147)
- His ask: CPU players are a little easy and very predictable. More movement, more communication, slightly harder in 3D, same strength in Sim. His own winning move: lane the edge runners at the break, charge the empty side, shoot down the lanes.
- Why they were predictable: each plan sent everyone to the same bunkers, so a map had exactly three openings. They then mostly stayed put, and kept ducking even with him standing beside them.
- Now (`PB.MIX` in engine.js, `MIX` by level in arena.js, only when `X.rt.mix` is set; off in PvP): about half break to another bunker (two in three edge runners), runners may dive out of a lane, settled players change bunkers one at a time, no steady snap-shot beat, someone fills a side left empty, one you get beside turns and shoots or runs, a shout makes the rest quicker onto you, and they are surer of you past the 50 (`DEEP`). Aim at you is up 25% at every level (`SHARP`).
- Callouts reuse the one tag: GOT ONE, X IS OUT, X: COVER ME, MOVING LEFT, THEY SEE YOU, THEY SEE YOU COMING. At most one every three seconds, runners first.
- Measured with scripted players: `tests/pictures/hard3d.py` (styles 0, 1, 2). Sim: 3,000 same-dice points identical (`node livelytest.js <old engine.js>`).
- On 145's big maps, 5 v 5, 90 points a level: the scripted player wins 45% (was 51%) with lane-and-charge and 35% (was 42%) peeking. At 3 v 3 and the old small 5 v 5, his charge move at State won 85% of the time it got going (was 90%), and he was tagged doing it 34% (was 19%). On the big maps the charge almost never got going in the test, so it is not measured there.
- Full `runall.sh` (65) and `opentest` pass. Not played by a person. If they feel jumpy on big maps, raise `move` in `MIX` (arena.js).

## The complex: no top level, attendance, food opinions (released 12/31 night, in 148)
- His words: "Nothing ever needs to max out. Attendance needs to be known for home events. We need to know how to sell and price food. What is good and bad? fan sentiment to the menu. If i train the chef and no additional people buy at the same price what does it get you?"
  - Buildings have no top level. Past 3: +35% cost and an hour more each (a day at most). Field +10 fans, seating +1,000 seats, food +1 dish (10 in all) and 5% faster lines, gym +1 energy, shop +15%. Helpers: lvNum, cxCost, cxMin, cxName, PB.hostSeats. Builders go to 5, one for each building. The 3D stands add rows up to level 9; the other buildings look the same past 3.
  - Attendance: on the Seats card, this week, last week and the last five hosted events (S.cx.gate, written from now on).
  - Fan opinion: price against foodWorth gives Bargain, Good deal, Fair, Pricey, Rip-off. Fair holds the best money for all ten dishes at chef 0 to 30 (checked). Under 0.85 brings fans, over 1.35 loses them.
  - Chef: he was right. Each level was worth less than the last and soon changed nothing on the page, while the cost grew 80% a level. Now each level makes food worth 6% more to fans, for ever, cost grows 40% a level, and the page says what the next level gets him.
  - Hosted events: the stands earn by his own menu and prices, not a flat number.
  - Still has a top: merchandise (Team shop is the last of four).

## Realistic shooting and the crosshair (12/31, released in 150)
- His words: "realistic shooting and accuracy." / "I have noticed the crosshairs are not perfect... Normally the paint is below the crosshairs."
- Why paint was low: the crosshair was centred, but drop was never allowed for. Full air, Accuracy 50: 6 cm low at 10 m, 28 at 20, 64 at 30, 1 m at 37. Low air (0.3) made it 48 cm at 20 m. Meant as drop, but too much close in.
- Bug fixed: aiming over a far player's head to allow for the drop made the scatter about 1.5 times wider (1.3 m to 2.0 m at 37 m).
- Now (`BALL` and `sag` in arena.js): 85 m/s, air drag, real gravity, sighted in to 20 m. Paint is on the crosshair to 20 m, 14 cm low at 25, 36 at 30, 0.9 m at 37. Balls bend a little at range. Scatter is tighter standing still, wider running, and settles in about a third of a second after you stop. The crosshair opens with it.
- Computer players' paint is unchanged (42 m/s, still rolled by the engine). His decision 12/31: leave it, so there is time to see it coming and dodge. Sim it and 2D Coach unchanged.
- Measured: `tests/pictures/aimcheck.py` (where paint lands), `hard3d.py` style 0, 120 points a level, old to new: the scripted player wins 41% to 45% overall, tags up about 17%. Passed: pvptest, bigmaptest, painttest, livelytest, horntest, ctftest, smoke. Full runall, opentest and pvptest pass on top of 149. Not played by a person or on a real phone.
## Top players, the fixed world and the Recruit tab (12/31, released in 149)
- His rulings: the whole world, 150 or more players; computer teams stay the same season to season. Contracts are being built in another chat.
- `PB.WORLD` in engine.js: 24 teams, four a division, seven players each (168), with fixed names, skills and ages. Nobody on them ages, trains or moves. The data was made once by `tests/makeworld.js`; do not run it again.
- Your four league rivals are always your division's four. They no longer get stronger each season (they used to gain up to 6). Tournament fields still do: world teams of that strength come as themselves, and local sides (`LOCALS`) fill the rest.
- A season under way keeps its table, but its four rivals are swapped for the real four (`migrate`).
- Stats: `S.world.st[wid]` = [matches, wins, points, tags, outs], on top of the past in `PB.WORLD`. Read them with `worldCar(p)`. Other divisions' league matches run in the real match sim each league week (`worldWeek`), so the save grows by about 3 KB.
- Fame: `PB.fame(career, division, followers)`: tags + 2 a win + 20 a title, times the division, plus followers. Numbers in `PB.FAME`.
- The Recruit tab on Team (`viewRecruit`, `ui.recTab`): Free agents and Top players (`viewTop`). HQ rankings card links to Top players. Free agents are no longer under the lineup. Ranked inside a spot only.
- **For contracts:** `PB.worldPlayer(wid)` is the player. The padlock line in `viewTop` (`end`) is where an offer button goes. Nothing yet handles a signed player leaving his computer team: `PB.worldTeam` always fields the full seven.
- The World rankings CPU list now uses these 24 teams and their real ratings.
- Tests: `tests/toptest.js`. Pictures: `tests/pictures/top.py`.

### Living rivals, recruiting and contracts: his decisions (12/31 evening, NOT built)
These replace "computer teams never change" above. The 24 team names stay; what is inside them moves.
- **Growth:** computer players get better by playing. Each team has gear, staff and a complex. Winning brings better players and money, but no huge imbalance: most teams must never be broke and awful.
- **Balance:** every team gets a shared base amount each season, with a bonus for winning. The worst teams get first pick of the new young players. No wage limit.
- **Aging:** computer players age, fade and retire by the same rules as yours (`PB.AGE`). A rookie takes the place.
- **Divisions:** each season one computer team goes up and one goes down. Four computer teams to a division, always.
- **Scouting:** a simple team card with stars for gear, staff and complex. A better scout shows more.
- **Recruiting (built, this branch):** a tab inside Team, holding Top players, free agents and later contract offers. Free agents move there from the Players page.
- **Signing a player under contract elsewhere:** pay his team a buyout, and he must agree (pay, winning, his spot).
- **A computer team that loses a player** gets a fill-in, a little weaker. It keeps its name and the rest of its players.
- **Poaching:** computer teams can go after your player only when his contract is ending. You are warned and can match the offer.
- Still open: how many seasons a contract runs, what a buyout costs, when signing from rivals unlocks.

## Paint clipping the edge of your own bunker (12/31, released in 153)
- His words: "when i am close to a edge the cross hairs look like they are aiming down range but the pait hits the bunker like the paint stats from the butt of the gun not the tip of the barrel."
- He was right. The ball started 0.6 m ahead of the eye; the barrel tip you see is at 0.82. It also starts right of and below the eye, so leaning out of the left side the bunker caught it. And many bunkers have a solid box bigger than the drawing.
- Measured with `tests/pictures/edgecheck.py`: degrees of view where the crosshair is clear but paint hits that bunker. Home field, left side, 6.5 to 0. Worst map 14.5 to 0. Worst left on any map 1.5 (apocalypse).
- Now (`wallAt`, `muzzle` in arena.js): the ball starts at the barrel tip, or nearer the eye line when the tip's path is blocked and the eye's is not. Your paint, the crosshair's range and phone auto-fire go by what is drawn. Computer players unchanged.
- hard3d style 0, 120 points a level: 45% to 46% wins overall, no real change. Passed: pvptest, bigmaptest, painttest, livelytest, horntest, ctftest. Full runall and opentest pass on top of 151; the 3D suites again on top of 152. Not played by a person.
## 12/31: the team mask (released in 151)
- Built like the shoe, one mask for the whole team. Shoes and masks now share one set of page code in game.js: `WORN` says what differs, `viewWear(q)` draws the page, and the actions are `shoe-*` and `mask-*` (the piece is the first word). Do the uniform the same way.
- `mask3d.js` is the model; it turns side to side (`userData.sway`) so the face stays in view.
- Rules in `PB.MASK` and `PB.maskFx`. Weight IS the old mask level (`S.gear.mask`, same prices, +4 Stamina each). New: `S.gear.glare` (aim on clear days), `fog` (cold, and a little in rain), `air` (heat). No protection part: every mask is fully safe.
- Even 3 v 3 teams, 9,000 simulated matches a step, stock to partner part: lens on a clear day 51.7 to 55.5% wins, anti-fog in cold 49.8 to 55.7, in rain 52.2 to 53.9, airflow in heat 51.7 to 53.0.
- In 3D play the owner's own player gets airflow (legs tire slower in heat). Lens and anti-fog help computer team-mates only; he does his own aiming.
- The mask partner moved to the Regional Major for new teams (was the Nationals). Older teams unchanged. A team that had mask versions counts as signed.
- Tests: masktest.js; pictures: mask1.py. Next: the uniform (jersey: heat and cold; pants: rain; padding: injuries; numbers sold to fans).

## The gym grows, and the trainer runs it (12/31 late, released in 155)
- His words: "So the Athletic trainer should own the gym. what can he do in there? The look need to get better as it levels up."
- The room changes at every level (`GYM_ADDS` in game.js, drawn in rooms.js): 1 bare shed, 2 brick and mats, 3 full hall, 4 treatment corner, 5 sprint lane, 6 mirrors and lights, 7 balcony of bikes, 8 ice baths, 9 windows, 10 gold, then a banner a level up to 17. The building outside gets wider too.
- The trainer stands in the gym beside his name; the gym card shows who runs it and what he does today. No game numbers changed.
- SEASON PLAN (his pick, B: "a program for each player ... Season focus? He sets the plan unless a player is injured? this is how a player can increase the skill cap slightly?"). S.prog = [{ id, k: spd | sta | age, me }]: gym level + 1 spots. The trainer fills them each season; anything he changes (me) stays. Speed or Stamina: trains 25% better and, after enough weeks (p.pgw), his limit goes up 1 for good (p.up, added in PB.potCeil); each point takes two weeks longer than the last, and 97 is still the top. Stay young (30 and over): better odds of keeping each point at his birthday, by weeks on it (p.yng). Hurt players take the first spots by themselves for rehab: a 50% chance of a week less. Accuracy stays the coach's. Tests: plantest.js.
  - Balance checked (12/31, `node planbalance.js 80 24 60`, 80 careers each way, 4,800 Sim it matches a number, pro gear): average skill up 2 to 3 points from season 12, holding level to season 24; wins up about 1 to 2 in 100 at National and World. Early on (season 3) skill is half a point lower: the coach keeps training the raised skill when others have more room. Not checked: 3D matches, and opponents getting better after each World Cup.
- Pictures: `tests/pictures/gym.py phone 3`.

## Maps made more realistic, one at a time (12/31 late, his ask: "making the maps look more realistic. One at a time just clean them up and increase the quality")
- 1. Warehouse: released in 152. New file `warehouse3d.js`. Looks only: layout, sizes and heights come from the engine as before.
- Triangles at 5 a side 14k to 30k, 10 a side 24k to 55k (Tire Yard was already 46k and 73k). Not tried on a real phone.
- 2. Old West: released in 154. `west3d.js`. Triangles at 5 a side 31k to 63k, 10 a side 55k to 101k: the heaviest map now, so watch it on a phone.
- 3. Army: released in 156. `army3d.js`. Triangles at 5 a side 22k to 63k, 10 a side 36k to 103k.
- Left: the other 10.

## Play online button on HQ (12/31)
- His call: open, no padlock; he says only adult friends are playing. Everyone with the game sees it. The grown-up check on `pvp.html` stays.
- `onlineCard` in game.js, a link to `pvp.html`, above the day card. Hidden in the opening and the first-week lesson. `pvp.html` has a Back to HQ link.

## 12/31: the team uniform (released in 158)
- Third piece on the shared page (`WORN.kit`, actions `kit-*`, model `uni3d.js`, rules `PB.UNI` and `PB.uniFx`). Its own look sits at the top of `S.kit` (name, st, pat, c2, c3), where it always has; `wornKit(q)` and `wearSet` hide that.
- New: `S.gear.jersey` (heat and cold, on top of the mask), `pants` (rain, on top of the spikes), `pads` (upper-body injuries; legs belong to the shoe). `lab.kit` is still the design research (+5% merchandise and patterns) and is started on the Look tab.
- The jersey shown carries the number and name of the player it is sold under. Front and Back buttons turn it (`kit-turn`).
- Heat bug fixed (was live in 151): cooling gear shrank the bonus fit teams get in heat. Now it only spares tired legs.
- Even 3 v 3 teams, 9,000 matches, stock to partner part: jersey in heat 51.7 to 53.0, in cold 49.8 to 52.9, pants in rain 52.2 to 55.3. Every weather part together in rain: 61.2.
- Tests: unitest.js; pictures: uni1.py.
- His next ask (12/31 22:49): the gear specialist should OWN the gear room. The room gets better as he does, and he makes recommendations. Aim: staff are used, not passive in the background.

## 1/1/27: the gear specialist runs the Gear room (released in 158 with the uniform)
- His pick: better advice and faster research. `gearBoss(tab)` in game.js draws him at the top of every gear tab with one pick and a button (`#bossgo`) that does it. No specialist: "Nobody is running this room" and a Hire button. Nothing shows before staff opens.
- Level 1 picks shop parts. Level 2 weighs the weather at the next event (league night, or the top open tournament). Level 3 adds partner parts and research.
- A pick is the most wins for the money that still leaves the next entry fee. `WINS` holds what each thing was worth in simulated 3 v 3 matches; change it if the match rules change.
- Research: 4% less for each effective level (`PB.labOff`; 12% at level 3, closing in on 24%), and from level 3 a project of two weeks or more is a week sooner (`PB.labTime`).
- `PB.markerPick(S)` in advice.js is his best marker idea. The HQ staff meeting is unchanged.
- Idea if he likes it: the coach and scout run their own rooms the same way (the trainer already runs the gym).
- Tests: bosstest.js; pictures: boss1.py.

## Smaller paintballs up close (1/1, released in 160)
- His words: "should the balls be smaller?" He picked: half size at the barrel, today's size by about 30 feet.
- `ballSize` in arena.js. Your own paint only; paint coming at you is the same, so dodging is unchanged. Looks only: hits never depend on it. Balls are drawn 2.5 inches wide, about 4 times life size, because a screen shrinks everything.
- Full runall, opentest and pvptest pass on 158; the 3D suites, opentest and pvptest again on 159.
- Also 1/1: he chose NOT to release branch `steady-aim` (he had been aiming too high). Friendly fire was offered two ways (paint stops on teammates but they stay in, or they are out); he has not picked. Nothing built.
- 4. Apocalypse: released in 159. `ruin3d.js`. Triangles at 5 a side 18k to 44k, 10 a side 29k to 64k: lighter than the Old West and Army on purpose.
  - He loved the smoke and asked for fire (1/1). `fires()` in `paint3d.js`: moving flames, sparks, glow and smoke, one draw for the lot, any map can use it through `tick`. Looks only, no burns. On the field, flames sit on top of cover, above head height.
- 5. The other nine, in one go (1/1, "can you do all the maps now? add effects"): `timber3d.js` (Woods, Timber Fort), `yard3d.js` (Boneyard, Tire Yard, Pipe Works), `air3d.js` (Home, Rec Ball, The Arena, World Stage). All 13 are done, released in 163.
  - Looks only: footprints, heights and what stops a ball are as before. Home's cover keeps the same solid shapes (`AI.cover`), which live PvP uses.
  - Effects are all kinds in `fires()` in `paint3d.js`, one draw a map. Warehouse, Old West and Army got theirs too. Flags, crowds, the windmill and the blimp are `alive` and moved by `tick`.
  - Thousands of triangles at 5 a side / 10 a side: Home 22/37, Woods 38/72, Boneyard 41/76, Tire Yard 56/100, Rec Ball 31/52, Pipe Works 43/60, Fort 63/103, Arena 30/53, World Stage 26/45.
  - Never timed on a real phone. If one stutters: Fort, Tire Yard, Old West and Army are the heaviest.
  - Not redone: the stands, shop and gym at your own complex (`stadium.js`).

## Who is on, and Play live from the game (1/1, his ask: a green dot in the rankings, and to start it "in game from one of the 2 spots")
- `live.js` (new): a switch, "Show I'm on", off to start, per device and account, behind the grown-up check. Only teams with it on are seen, and only they see others. Dot in Challenge a team and in World rankings.
- Ask, then Play or Not now. On a yes both open `arena.html?pvp=1&lobby=1` with a fresh private code: Protect the President, 3 v 3. Leave goes back to the game. Costs no day, pays nothing.
- Supabase Realtime presence on one public channel, `lobby`. No table, nothing stored, no database change. What is sent: leaderboard key (account id and slot), never a name.
- Known limits: anyone who signs up and turns it on can be seen and can ask (not a friends list). The channel is public, so who is asking is taken on trust. Closing that needs a database rule: ask him first.
- Not checked: the real Supabase server with presence, and two real phones.
- Tests: livetest.js (stand-in server). Pictures: live2.py.

## Next for maps: build your own home field (his rules, 1/1/27; not started)
- Maps chat builds the field and its editor. He will have the way in put on the team page by that chat.
- Pick a theme. Cover pieces as icons down the side; drag them on. A line across the middle: whatever goes on one side must go on the other, in the same third of the field (front, middle, back) but not the same spot.
- Against the computer a home edge is fine; against real people swap ends each point. Always refuse a field where someone is walled in or the two start gates see each other.

## 1/1/27: strongholds, so a hold wins on some maps (released in 176)
- His words: "You can't just rush every map and win", "World War II style bunker", "at least 3 maps have a higher probability of winning with a hold".
- Army (bunker), Woods (log fort), Old West (saloon), 5 a side and up. Two at each end: two front walls with a firing slit, side walls, open back, 11 m of bare ground in front, a wall beyond it. `forts` on the map in `arena.js`, sizes `PB.BIG.fort`, art `arBunk`, `tbHold`, `wsHold`.
- Cover alone did not do it. Hold teams left cover to chase and were tagged in the open. `PB.FORT` in engine.js: a hold team goes to the strongholds and stays until two up or late; hard to hit from the front; no help from beside or behind. Only where the map has `forts`: the other ten maps and 3 a side are the same to the last digit.
- Centre flag, always on there in the 3D game (`modeNow` in arena.js). He asked what two holds do: on Army nobody was tagged for over two minutes and 61 in 100 ran out the clock. The team holding the flag wins the clock, so somebody has to come out. He turned down closing smoke ("not sure it's real paintball").
- Equal computer teams at 5 v 5, a hold's wins in 100 against the other plans: Army 39 to 75, Woods 40 to 68, Old West 41 to 73. Against a rush alone: about 63 to 72, 57, 66. At 7 v 7: 67, 73, 67. At 10 v 10 (few points, so rough) rush and hold are about level.
- Two holds now: 110 to 116 seconds a point, none on the clock. Other points 63 to 73 seconds.
- Still weak: a flank beats a hold only about 1 in 5.
- Layouts are sensitive: check hold against rush over 400 points or more before trusting a number.
- Not checked: a person playing it. 3 v 3 on these maps has no strongholds (small fields).
- Tests: holdtest.js, bigmaptest.js. Picture scripts kept out of the repo.

## 1/1/27: lighter 3D, same look (released in 168)
- His words: "make the game as easy to load as possible", and "we can not lose the great look we have".
- Fixed pictures of all 13 maps, old against new, match dot for dot (players and effects hidden).
- A slow device now gets a slightly softer picture in steps (`pace` in arena.js) and keeps its shadows. Pretend older phone: 37 to 53 frames a second. A step that does not help is taken back (phones held at 30). Shadows go only below 24.
- A map's pictures leave memory when you change map: before, six maps in a row held 116 on the graphics chip and it kept growing.
- Players near you are drawn finer and far ones coarser (`nearFigs`). Weld shares points and drops faces flat on the ground. Ground and sky are painted last.
- All 3D files are asked for at once (arena.html). No waiting on the graphics error report unless the page has `?check=1`: test scripts that look for shader errors need it.
- Tried and dropped: cutting the field into sections to skip what is behind you (7% fewer triangles, half as many draws again). Nothing on any map stands out as the slow part.
- Not checked: a real phone.

## 1/1/27: players look more realistic in the 3D match (released in 162)
- His ask: "can you make the players look more realistic?" New file `figure3d.js` replaces the box figures in `arena.js`. Looks only: hit size, speed and the engine are unchanged.
- One jointed mesh a player. Poses: aiming, running (legs follow his real speed), leaning, marker up when out.
- Three levels: about 7,900, 3,900 and 2,900 triangles. 10 a side uses the lightest, 5 a side on a phone the middle one; when the game lowers its own detail the players drop too.
- Skin, hair and the marker each player owns are not shown in 3D yet. Team page figures are unchanged. Speed not tried on a real phone.
- Pictures: players.py.

## Stuck on "Waiting for your friend" (1/1, his report with a picture)
- He and his friend both came in by the link (`s=b`), so nobody ran the field. Now one of two joiners takes over by himself (`sameSide` in pvp.js), and a spare first device steps down.
- `pvp.html` says it in two steps: send the link, then go to the field. It also proved the real server lets the game connect.

## Players: online or offline, one Challenge button (1/1, his words: "I do not want a link... This has to be built into the game")
- `playCard` in game.js: every real team on the leaderboard. Online: Challenge plays them live in 3D. Offline: Challenge plays their CPU team, 1 day, as before. Opened by Play online on HQ (tab `play`) and shown at the foot of Events.
- Nothing in the game points at `pvp.html` any more. The page still works for an old link.
- Go online is still a choice with the grown-up check, once per device and account. Until you go online nobody is marked either way.
- A live match cannot be a tournament or pay anything yet.

## Your own record (1/1, released in 165)
- His ask: track the person, whoever on the team he plays as, so a human's record can be compared in PvP.
- HQ rankings card has a You tab (`youCard`). `S.you.c` is 3D against the computer, `S.you.p` is live against a person. Watched and simulated points never count; neither does 3D practice. Each team has its own.
- 3D results now say who you were (`me` on each point). Live points wait in `paintball-you-pvp` until the manager reads them (`youTake`), marked with the team slot.
- It starts at zero: results before this never said who was played by hand.
- Not on the leaderboard: that needs a database change and his yes.
- Tests: recordtest.js, and the President part of pvptest.js.

## 1/1/27: the Team page uses the 3D match players (branch team-real-players, not released)
- His ask: "we now have a new look for the player in game. This page needs to use the updated graphics."
- `figure()` in game.js gives a picture of the figure3d.js player in the team's uniform, name and number; the marker's metal follows how good his marker is. `fig3Shoot` takes one picture a frame and keeps it until something he wears changes, then the 3D is put away. Used on the field, the bench, the player card and the retired wall.
- No 3D on the device: the old drawing (`figDrawn`). The old drawing also stays where he picks skin and hair, because a mask hides both.
- THE FIELD TOO ("upgrade the entire look"): `field3d.js` builds one 3D scene for the Team page and `fldShoot` photographs it: backyard (pallets, drums, tyres, a spool, a fence), practice field (marked grass, yellow inflatables), tournament field (turf, team colours, the name painted on, boards), showcase (crest, banners). Seating adds the crowd. Every player has cover beside him; `SPOTS` in game.js is where their feet go and field3d.js reads the same numbers. Players on it are shot from the field's own camera with a shadow. Pictures are kept until size, level, colours or name change.
- "In position" is no longer written under a player; only "Learning 3/8" is. 7 and 10 a side get a taller field. `fldArt` is the old drawing, for a device with no 3D.
- Not checked on a real phone: how long the first picture takes. Pictures: teamfigs.py.
## Drills: tricks, sound, streaks (1/1, branch `drill-punch`, not released)
- Snap shots: L2 they come up far from the last one (bring your aim back), L3 a fake peek out of the wrong side, L4 two at once, L5 on they back up (smaller, to 64%). Rhythm run: 1 row, 2 at L2, 3 at L4, 4 at L6, with a pause as a row comes in; from L3 black ones cost a life if tapped; the hit window closes up with the pace. All: sound (`snd`, follows S.mute), buzz (Android only), streak count (not worth points).
- Rankings are ON: the board columns g_tg, g_call, g_beat are in the database (checked 1/1), despite the older note above.
- OPEN with him: rewards for a best and a world record; Coach's call turned into "spot them" (who was behind which bunker).
- Bots: drillbot.py, snaphit.py, drillnew.py.

## Stuck on the first screen, and signing out everywhere (1/1, his report, released in 169)
- A new player could not get past "Before you play". Reproduced: if the browser blocks storage (private window, blocked cookies, some in-app browsers), both buttons redrew the same screen. Now the answer is held for the visit and the screen says the team will not be kept. NOT confirmed that this was that phone's cause.
- Sign out used Supabase's default, which ends the account's sign-in on every device. Now `scope=local`.
- Server check 1/1: all seven sign-ins since 12/26 were still alive, and no Home Screen hand-off calls in the 24 hours of logs that were readable.
- Tests: blockedtest.js (new), authtest2.js.

## Your stats on the wall, and KDR in World (1/1, released in 170)
- He saw the first version (a You tab with its own switches) and said it was clunky: too much shown, too many taps. His idea: put your stats on the wall of the trophy room. That cleans up HQ and gives the room a reason.
- HQ rankings are League and World again. World has five columns: Titles, Win %, Rating, KDR, Mini-games (Shots, Calls and Rhythm added up). A tap on a name opens one line of detail; yours has "See your wall".
- `youWall`: four brass frames above the trophy case, all at once, no switches. The HQ shelf shows your KDR.
- KDR is the person's, all his teams added up. Sorted by KDR the table is real people only, one line each. 10 points played to be ranked.
- `youRow` sends ten numbers to `board.you`; `peopleRows` checks what comes back. Impossible records are thrown away. A believable fake cannot be caught: the numbers come from the player's own device.
- Database: `alter table public.board add column if not exists you jsonb check (you is null or (jsonb_typeof(you) = 'array' and jsonb_array_length(you) = 10 and octet_length(you::text) < 200));`
- The mini-game score columns (`g_tg`, `g_call`, `g_beat`) were added to the server on 1/1.
- Tests: ranktest.js.
## Crowns, prizes, Monday reset, Call it out (1/1, branch `drill-crowns`)
- CALL IT OUT replaces Coach's call (key stays `call`, trains Speed): they peek for 3 s down to 0.9, 2 to 5 of them, two rounds a level; L3 the lady; L4 on they run to new bunkers. THE FIELD GROWS (his call: "Small to get you hooked. Bigger when you're getting good"): 9 bunkers, 12 from L5, 15 from L8, with up to 7 players; rows going back on a phone, columns on a computer. His idea ("remember which bunker they are behind").
- SCORES: `S.mini` is this real week's (Monday midnight Central, 06:00 UTC), `S.pb` the best ever, old `S.best` no longer read. No database change: only board lines updated since Monday are asked for, and the first save of a week wipes that team's old scores.
- PRIZES: personal best pays a part for each new level (L1-3 tier 1, L4-6 tier 2, L7-9 tier 3, L10 tier 4). First in the world (score 300 or more) is a crown, a title, one part a week a drill (tier 3 or 4), and +3 on that skill for the whole team in the team's own matches while held. Not in live 3D matches. NOT done, on purpose: a maxed player (breaks real limits), money.
- WHAT +3 IS WORTH (tests/boostodds.js, even teams): one crown 52 to 53% for a new team; at the top accuracy 52%, speed 51%, stamina nothing that can be measured. All three: 56% new, 53% top.
- Scores come from the player's own device, so a cheater could take a crown.
- TO DO when live, he said yes: clear g_tg, g_call, g_beat for all teams once.

## Online stays on (1/1, after the first real match between two people, a Mac and an iPhone: it worked)
- Going online is remembered for every account on the device, until somebody taps Go offline. Another tab on top no longer takes you offline. On the 3D field you show as In a match.
- His next ask: more than 3 v 3 President: death match, a flag, a bomb, and how many live people. Limits, Supabase free plan (checked 1/1/27): 100 messages a second for the whole project, 200 connections. Today's match costs 10 x people x people a second, so 3 live people is the most. Pro allows 2,500 a second. The field itself stops at 10 v 10.
- His report from that match: "he was behind a bunker, and I saw him fully out". Supabase's log shows the iPhone reconnecting mid-match. A player whose line goes quiet was drawn standing where he was last heard, and could be tagged there. Now after 0.6 s he is hidden, paint goes through him, and the screen says he is lagging. What is left is ordinary delay: about 0.15 s plus the ping.

## More live games (1/1, his pick: "more games with 2 live people"; the bomb comes after)
- Death match, Capture the flag (`ctf2`) and President, 3, 5, 7 or 10 a side, two live people and CPU players for the rest. Picked in the Challenge box (`choose` in live.js), last pick kept on the device. The address says `&game=dm&n=5`; the friend's device is told both in the first message.
- The first device runs the flags with the engine's own rules and sends where they are and the last six flag events. First to two. Dead even when time runs out: a draw, nobody scores.
- Always the home field and clear weather. 13 maps could be offered next, but the iPhone's drop is not explained yet.
- Next: the bomb. Horn Run (`X.horn`) already has a box that is carried, set and shut off; it needs the same syncing as the flags.
- Tests: `ONLY=games node pvptest.js`, one of them with `G=ctf7`.

## Play first, sign in later (1/1)
- His words: "you click the app and man, you start playing the game"; then "sim first, 1, 2, then prompt them into a 3v3 first person shooter... mini games to increase stats between matches... minimal on the reading, just the fun parts"; and his order: match 1 with nothing to pick, color, match 2, name, match 3, match 4, sign in.
- The steps (`S.ob`, `S.obn` in game.js): match 1 watched, Snap shots (Accuracy), color, match 2 watched, Rhythm run (Stamina), name, match 3 in 3D, match 4 in 3D, save. `obDone` adds a free fourth player and opens HQ with no tour. Skip on a reload or after a loss still leads to the old pick and tour.
- Match 1 starts by itself only on a device that never had the game (`fresh`, no consent record) and nobody is signed in or signing in. Anyone else without a team sees `viewSetup`: Play, or I already have a team.
- Matches 1 and 2 are practice. 3 and 4 are real wins 1 and 2, so Training and the Gear room open right after; one more win opens tournaments. Single matches on Events now go straight to 3D, with Watch it instead.
- Easy on purpose: `EASY` in arena.js (`MATCH.easy` 0, 1, 2), only for the first three real matches. novice.py, a clumsy beginner: 57% of ordinary Backyard matches before; 92%, 82% and 91% on the three now (60 points each, so give or take).
- No play to pick in the first four. Plans are met on Events.
- Counting (option A: built as suggested, and he released it that way): asked on the save screen after match 4, two equal buttons, off until a yes. Privacy link under match 1 and on the save screen.
- A browser that cannot save: told right after match 1 (`nokeep`), and matches 3 and 4 are watched, because the 3D page is handed the match through storage.
- Signing in with a trial team when the account already has one: the team with more matches stays, the other is kept as a backup (`mergeCloud`).
- Later off the save screen: asked again five wins on (`stepCard1`). Play online is padlocked until sign-in. Grown-up check once per team (`S.live`).
- Tests name their team with `window.__team` and do not auto-start. starttest.js, blockedtest.js, privtest.js; pictures start2.py (the whole path).

## One takeover a point in 3D (1/1, released as 175)
- His call: tagged out, you take over a teammate, once a point; after that you spectate. Unlimited was ruled out as unbalanced.
- As built: 5 seconds out (`BACK_IN`; 2.2 in version 175, he asked for at least 5), then you pick from the teammates still in (`pickOpen`; 175 gave you the nearest). The pick is after the wait so he cannot pick a man who is then tagged. One man left: you get him without a pick. The point plays on while you choose, full hopper, his own marker and speed. While waiting you see only what your team can see. Next point starts as your own pick. All 3D modes; not in PvP. `pickOpen`, `takeOver` in arena.js, `PB.takeOver` in engine.js.
- Your own record counts both lives (`me2`, `from` in the result).
- hard3d.py, 120 points a level, average win over six levels: careful player 47% before, 44% after; rusher 54% before, 57% after. Within chance. Scripted players, not people.
- Tests: pictures/second.py, recordtest.js.

## Done 1/1/27: the Lab
- His ask: the Budget page did nothing, so it goes. Research was spread over the gear tabs ("15 places to go"); it "almost deserves its own page", with everything he can research and develop. Diminishing returns on the spend.
- New Lab tab: four labs (uniform, shoes, masks, markers), padlocked until each partner is won; sign there; tap what a lab works on, tap again to stop; one weekly dial with the curve drawn. Labs carry on to the next version until stopped.
- Economics: progress a week = (spend / steady) ^ 0.6, where steady is the sum of each project's old price over its old weeks. So steady spend costs and takes what it did before. Twice the speed costs about 1.6 times as much a version; half the speed about 0.6 times. Money is shared between the running labs. Overflow goes into the next version.
- Old saves: a project already paid for finishes at the next week's end, free. The weekly amount starts at $0. `S.budget` is dropped.
- The specialist gives shop picks in the Gear room and research picks in the Lab.
- Not play-tested by a person: whether the weekly amounts feel right over a season.

## Scope, the shop and research half (1/1/27, Connor's ask)
- Gear room: a fifth part on every marker. Red dot 1.25x $150, short scope 1.5x $500, long scope 2x $1,400. Each weighs something, so it costs a little Speed.
- Lab: scopes are their own lab. His call: it is unlocked by signing a scope company on the Sponsors page. It stretches every scope the team owns, by up to half again and less each time.
- Both show a padlocked "Scope, soon" until the gameplay side builds the zoom and calls `PB.setScope(true)` by default (`PB.SCOPE_ON` in engine.js). Nobody can pay for something that does nothing.

## HQ, his walk-through (1/1, branch hq-staff)
- From your staff (`staffNews`, `staffDesk`): replaces the yellow tags and New for you. One small card a person, a tap opens his choice. The coach keeps his own card.
- Trophy shelf off HQ. Trophy room is a side bar button (`.tro`, computer) and a button under League (phone).
- Play online is now Play a live person, inside Play an event. Skip to Saturday moved to Team, under Run the day.
- The season review is the front page of The Sunday Splat until the next event. Star, this Saturday and short team news run down the side, big numbers along the foot, and the photo takes whatever height is left so no column ends in a hole (his note, 1/1). Facts from the save only.
- Money is one slim bar. League and World are two boards. Your own World row always comes from your team, so a new team shows at once.

- v178 (1/1/27): on a phone the Work box on the Team list is wider than the other four (his note from his phone: the pay ran out of it, with white space beside the names). Wider on a computer too. `fitNum` makes the pay shrink to fit the box however big it gets (his ask: "no matter what the numbers are, the numbers always shrink to the box"). Pictures: teampay.py.
- v179 (1/1/27, by voice): a skill at its limit is a gold box on the Team list, colour only ("I don't want it to say maxed"), `isMax`. Free agents start open and remember the ones he shuts (`ui.shut`). Careers are in name order and open as a drop-down inside the row, on the player's own card too; `stayPut` keeps the tapped card where it was. The scout's lines are `SAY` in game.js: each part drawn on its own, every line true of the player (limits, age, wants, spot).
- NEXT, his words: staff, sponsors and careers pages are "rough looking": mock-ups first. OPEN: "the players themselves might need more variety and depth" (ask: a story only, or real traits that change play).

## A scope, and auto-fire on a computer (branch `scope`, released in 180 with the scopes)
- His words (by voice, 1/1/27): "Connor really wanted a scope on the paintball gun... Maybe put auto fire on computer too." He is on a laptop trackpad, so Q as well as right-click (as in Combat Arms). He said yes to: right-click or Q, a phone button, running drops it, auto-fire switch off to start.
- arena.js `scope`, `lens`, `ticks`: 2x zoom, dark outside the circle, looking slows to match. A tap toggles it, holding it lets go when you do. A step under 0.3 s does not drop it, a run does. Ticks mark the real drop at 100 and 120 ft. It never changes accuracy. Works in live matches too.
- Q and E used to turn you. Q is the scope now and E does nothing; the arrows still turn.
- Auto-fire: 3D menu, computers only, remembered on the device, never in a live match. Not measured: how much easier it makes a match.
- Talked about, NOT built: Shift to sprint, C to crouch.
- Passed: `tests/pictures/scope.py` (real keys, mouse, touch), pvptest, bigmaptest, painttest, livelytest, horntest, ctftest, flanktest. Full runall not run. Not played by a person or on a real phone.

## Scopes joined up (1/1/27 evening, released in 180; he said yes to this and to auto-fire as a switch that starts off)
- His words (by voice): "a way to equip the scope and upgrade the scope", "quality's better", "infrared version", "5 or 6 crosshair options", "lighter, smaller", then "rushers might just want a red dot, while people in the back might want a 4x zoom... customize the zoom to the person". This replaces the notes above about one 2x scope and about research stretching the zoom.
- Shop (marker part `scope`): red dot 1.25x $150, 2x $500, 4x $1,400, Thermal 2x $3,500. First guesses. Zoom is for spotting, so the Accuracy on them is 1 or 2.
- Lab (`gear.lab.scope`): `PB.scopeQ`, closing in on 1. Up to 40% lighter, wider and clearer view, quicker to raise, less flash. Never more zoom.
- Match: `glass()` in arena.js reads `mine[slot].scope` ({ z, lift, hot, q } or 0). No scope: no button, and Q says so. Live matches and the 3D page on its own use `PB.LIVE_SCOPE` (2x for everybody, no thermal).
- Thermal (`thermal`): their team orange, yours teal, the field dark. Cover still hides people.
- Flash: clear or hot days outdoors, up to 25% more of their paint finds you while you look through 2x or more. Not for the red dot, a roof, or live matches.
- Crosshairs: `PB.RETICLES`, six, free, one for the team (`S.reticle`). The first, Clean, is the look he asked the `scope` chat for, and the default. Two dashes with no writing mark the drop at 100 and 150 ft.
- Jump into a teammate and you get the scope on his marker (`glass()` after each marker swap; `tests/pictures/scopetake.py`).
- Releasing this also releases auto-fire on computers.
- Tests: labtest.js; pictures: scope.py (controls), scopes2.py (each scope in a match, and the shop).

## Weekly MVPs, streaks and rivals (1/1/27, his idea)
- Every tournament names an MVP each week: the best player in its final (`PB.mvpOf`: 10 a tag, 5 a point won, 15 for last one standing in a won point). His own comes from the final as played; the ones he skips play a final in the match sim. Regional and up only in finals week. League matches name one too, at a quarter of the pay. Not for challenges, single matches or hosted events, so it cannot be farmed.
- An MVP gives fans, followers and fame by size of event (`PB.MVP`), 25% more for each week in a row, up to double. Computer players earn the same fame.
- Rival: lose twice to a world team with the same player best on the field. The paper previews the league rematch; it draws extra fans, double for a win, and a win settles it. Dropped after 12 weeks without meeting. Local sides cannot be rivals.
- His call: no trophy for it. It is a line on the player card.
- In the paper: the rival story, then three MVPs with the rest behind a tap. Save: `S.mvp`, `S.riv`, `S.world.mvp`, and `mvp`, `mf`, `mv` in a player's `car`. All optional, so old saves need nothing.
- First-guess numbers, not play-tested by a person. Test: `mvptest.js`.
- MINI-GAMES A FIFTH SHORTER (1/1 night, his ask: "harder, faster"): fewer tags or notes to a level (Snap shots 7 and 6 in turn, Rhythm run 11) and shorter waits in Call it out (first look 2.5 s). A given level is as hard as it was, so old scores still compare. His son's Rhythm run 2436 is real: he is a top Magic Tiles player, so leave Rhythm run's difficulty alone.
- ONE LIFE in Snap shots and Call it out (his words: by round 50 or 60 "between all my lives" he was done with it); Rhythm run keeps 3. Smaller field on wide screens in both (trackpad on iPad and laptop): Snap shots 9 to 12 bunkers, no longer 15.

## One Gear room (1/1/27 late, by voice)
- His words: "I love the way markers lay out. Wish the marker image was a little bigger. But when I hit uniforms, it completely changes... can markers, uniform, shoes, and mask all feel and function like markers?" Paint may stay a little different.
- `frame()` in viewBay puts every tab in the same two columns. `viewWear` returns { top, side, end }. The arrows go from player to player (`wearers`, `ui.wearer`): still one set for the whole team. Parts show what changes as chips (`wearDelta`). Picture about a fifth bigger. Picture check: `tests/pictures/gearsame.py`.
- The Gear room shows a bench player's main position, never "Bench" (182).

## The Sunday Splat is the whole week (1/1/27, his ask)
- "The paper should be the highlights of the entire game for that week." `inPaper(kind, headline, line)` in game.js logs a line in `S.wkNews`; the paper prints this week's and last week's, six on a computer and five on a phone, ranked by `PAPER_RANK`. Wired: retirements, signings, tryouts, sponsors, gear partners, camp, sponsor day, hosting, fan events, staff hired or moved up, players let go, buildings, and the Lab (`S.labDone`). ANY CHAT that adds something worth reporting: call `inPaper`, and add the kind to `PAPER_RANK`.
- MVP: when one of his players is a tournament's MVP (`S.mvp`), the side column and the middle of the photo are his. Otherwise it is the Star of the Event, the most tags (`S.paper.star`).
- The photo is his own team (`shotTake`): lifting the trophy they won, fists up after a win, heads down after a loss. New still poses in figure3d.js (`arms`: lift, cheer, cheerL, down, hips), with no marker. Matches never ask for them. No 3D on the device: the old set picture.

## A recommendation is done where it is made (1/1/27, his bug)
- He tapped Enter the World Cup on the scout's card and nothing happened: the scout never asked if it could be entered. `enterWhy(i, n)` is now the one answer, used by `enter` and by the scout (`PB.canEnter`). New acts in `doAct`: `sign`, `rest`, `staffup`. If a tap changes nothing, the card says why (`ui.deskNote`). ANY NEW ADVICE: only offer what can be done today, and do it from the card.
- "It expands and contracts with what's actually there": no card for a staff member with nothing to decide, no Staff meeting card beside the staff cards, no fan event card once it is done. Saturday is one Play card across. Tests: desktest.js.

## The complex, rebuilt (1/1/27 night, by voice; released in 187)
- His words: the upgrade cards "feel janky ... 1990 computer graphics"; the locker room shoes "look like bricks", show the new gear, make it bigger with a player lounge and a TV "running film from the last game. Or a game", "a spotlight on each player's jersey"; the gym should use "the real players" and they should move; the trophy room: a 3D room to look round, no seasons, "do away with the trophy case card", and the wall itself is the display for his stats and the team's ("don't make it a TV"); the office suggested the World Cup and the button did nothing.
- Cards: pictures of the building now and next, taken from the same 3D models one at a time while idle (`shotTake`), one button.
- Locker room (`rooms.js`): gear pictures come from the Gear room's own models (`gearShots`, one every few frames, its own WebGL context that is closed after). Tap a locker or a name to walk up to it.
- Film: `paintball-manager-film` on the device only, never in the save. A watched or simmed match hands over its frames (`filmSave`); a 3D match records the last point itself (`filmTick` in arena.js, 4 a second, about 4 to 20 KB).
- Gym: figure3d.js has two more body shapes, 'rack' and 'down' (no marker, no mask, bare head). The match shape is untouched. One figure per player; the hurt lie on the trainer's table from level 4.
- Trophy room: the same 3D room from HQ and the Complex. No WebGL: the old flat wall and shelves.
- Scout: fixed in 186 by another chat; scouttest.js checks it week by week. Pictures: `rooms.py phone 3`.
- NOT checked: a real phone. The locker room and the gym draw the most.
