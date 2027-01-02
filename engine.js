/* Paintball manager engine: pure game logic, no DOM. Loaded by index.html and testable in Node. */
(function (root) {
  'use strict';
  const PB = {};

  PB.rng = function (seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  };
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const ri = (rand, lo, hi) => lo + Math.floor(rand() * (hi - lo + 1));
  const pick = (rand, arr) => arr[Math.floor(rand() * arr.length)];
  PB.clamp = clamp;

  /* ---------- Field ---------- */
  // x: 0 (snake side) to 1 (dorito side). y: 1 = your start gate, 0 = their start gate.
  PB.LANES = [0.2, 0.5, 0.8];
  PB.SLOTS = ['F', 'M', 'B'];
  PB.SLOT_NAME = { F: 'Front', M: 'Mid', B: 'Back' };
  PB.LANE_OF = { F: 0, B: 1, M: 2 };
  PB.DEPTH = { start: 0.95, back: 0.85, mid: 0.70, front: 0.57, deep: 0.44 };
  PB.PLANS = {
    hold: { F: 'mid', M: 'back', B: 'back' },
    rush: { F: 'front', M: 'front', B: 'mid' },
    flank: { F: 'deep', M: 'mid', B: 'back' }
  };
  PB.PLAN_INFO = {
    rush: { name: 'Rush', blurb: 'Sprint to the 50 and shoot from close range.', beats: 'flank', loses: 'hold' },
    hold: { name: 'Hold', blurb: 'Stay back and lane the runners.', beats: 'rush', loses: 'flank' },
    flank: { name: 'Flank', blurb: 'Send your Front deep down the snake for side shots.', beats: 'hold', loses: 'rush' }
  };
  PB.MAX_TICKS = 55;
  // Team sizes. Each slot has a role and a lane across the field (0 = snake side, 1 = dorito side).
  PB.FORMATS = {
    3: { roles: ['F', 'M', 'B'], x: [0.2, 0.8, 0.5] },
    5: { roles: ['F', 'F', 'M', 'B', 'B'], x: [0.1, 0.9, 0.5, 0.3, 0.7] },
    // Big pick-up games, played in the 3D game only. k is how much wider the field is than a 5-player field: the
    // bunkers stay the same size, there are simply more lanes of them. Only one Front sits on the snake side.
    7: { roles: ['F', 'F', 'M', 'M', 'M', 'B', 'B'], x: [0.08, 0.92, 0.5, 0.22, 0.78, 0.36, 0.64], k: 1.3 },
    10: { roles: ['F', 'F', 'F', 'M', 'M', 'M', 'B', 'B', 'B', 'B'], x: [0.05, 0.95, 0.65, 0.45, 0.25, 0.85, 0.15, 0.35, 0.55, 0.75], k: 1.75 }
  };
  const fmtOf = n => (n === 5 || n === 7 || n === 10) ? PB.FORMATS[n] : PB.FORMATS[3];
  PB.fmtOf = fmtOf;
  PB.rolesFor = n => fmtOf(n).roles;

  /* ---------- Fields ----------
     Every tournament is played on its own field. A field changes the sim in five plain ways, the same for both teams:
       len   how long it is: longer shots, and a longer run to your bunker
       wid   how wide it is: the lanes sit closer together or further apart
       cover how many bunkers there are: more cover makes a player who has stopped harder to hit
       gaps  how big the gaps between bunkers are: bigger gaps make a runner easier to hit
       snake how long the snake is: a long snake hides the player going wide
     FIELD0 is the plain field (every number 1) and plays exactly as the game always did. */
  PB.FIELD0 = { name: 'Home turf', len: 1, wid: 1, cover: 1, gaps: 1, snake: 1, theme: 0, seed: 0, extra: [], wx: 'clear' };
  // Weather on the day, the same for both teams.
  //   rain  everyone runs slower and a runner is easier to hit
  //   wind  long shots drift
  //   hot   paint bursts in the marker (fewer clean shots) and legs go sooner
  //   cold  paint bounces instead of breaking and the feed runs slow (fewer hits all round)
  PB.WX = {
    clear: { name: 'Clear', tip: '' },
    rain: { name: 'Rain', tip: 'Rain and mud: everyone runs slower and runners are easier to hit. Speed matters more.' },
    wind: { name: 'Windy', tip: 'Wind: long shots drift, so the fight is won up close.' },
    hot: { name: 'Hot', tip: 'Heat: paint bursts in the marker and players tire sooner. Stamina matters more.' },
    cold: { name: 'Cold', tip: 'Cold: paint bounces instead of breaking and the feed runs slow. Fewer hits, longer points.' }
  };
  const FIELD_A = ['Rusty', 'Muddy', 'Dusty', 'Frozen', 'Sunny', 'Windy', 'Old', 'Twin', 'Red', 'Blue', 'Iron', 'Cedar', 'Gravel', 'Thunder', 'Copper', 'Shady'];
  const FIELD_B = ['Ridge', 'Hollow', 'Yard', 'Quarry', 'Flats', 'Depot', 'Creek', 'Pines', 'Arena', 'Barn', 'Mill', 'Junction', 'Point', 'Bowl', 'Meadow', 'Works'];
  PB.genField = function (rand, tier) {
    const r2 = (lo, hi) => Math.round((lo + rand() * (hi - lo)) * 100) / 100;
    const f = { name: pick(rand, FIELD_A) + ' ' + pick(rand, FIELD_B), len: r2(0.86, 1.0) + Math.round(Math.min(5, tier || 0) * 4) / 100 + (rand() < 0.3 ? 0.08 : 0),
      wid: r2(0.84, 1.14), cover: r2(0.8, 1.25), gaps: r2(0.8, 1.25), snake: r2(0.7, 1.4), theme: Math.floor(rand() * 5), seed: Math.floor(rand() * 1e9), extra: [] };
    f.len = Math.round(f.len * 100) / 100;
    const n = Math.round(2 + (f.cover - 0.8) / 0.45 * 6);            // extra bunkers to draw, per half
    for (let i = 0; i < n; i++) f.extra.push([r2(0.12, 0.88), r2(0.56, 0.9), Math.floor(rand() * 4)]);
    const w = rand(); f.wx = w < 0.45 ? 'clear' : w < 0.6 ? 'rain' : w < 0.75 ? 'wind' : w < 0.875 ? 'hot' : 'cold';
    return f;
  };
  // What a player would say about a field, in a few words.
  PB.fieldTraits = function (f) {
    f = f || PB.FIELD0; const t = [];
    t.push(f.len < 0.97 ? 'Small' : f.len < 1.09 ? 'Mid-size' : 'Big');
    if (f.wid >= 1.07) t.push('wide'); else if (f.wid <= 0.91) t.push('narrow');
    if (f.cover >= 1.1) t.push('packed with bunkers'); else if (f.cover <= 0.9) t.push('wide open');
    if (f.gaps >= 1.1) t.push('big gaps'); else if (f.gaps <= 0.9) t.push('tight gaps');
    if (f.snake >= 1.15) t.push('long snake'); else if (f.snake <= 0.85) t.push('short snake');
    return t;
  };
  PB.laneX = (lx, f) => clamp(0.5 + (lx - 0.5) * ((f && f.wid) || 1), 0.06, 0.94);

  /* ---------- Line of sight ----------
     Bunkers are solid, and they are the same shapes and sizes the match screen draws (the screen draws from this
     list). Nobody shoots through any bunker, including his own and the target's. A player who has stopped behind a
     bunker leans out of either side of it to shoot, and that is also where he can be hit: a shot is on only when
     there is a clear straight line from one of the shooter's spots (leaning left, leaning right, or standing) to
     one of the target's. A runner has only the spot he is standing on. */
  PB.LOS = { on: true, k: 1.5, patience: { rush: 1, flank: 2, hold: 3 }, step: 0.14, suppress: 0.5, edge: 0.016, own: 0.11 };
  // Half-width and half-height of each bunker kind, in bunker units: 0 wide brick, 1 can, 2 dorito, 3 box.
  const BK = [[1.3, 0.45], [0.85, 0.85], [1.0, 0.9], [0.8, 0.8]];
  // The field as the screen draws it: a bunker unit across and along (in field units), and how much longer than wide it is.
  // The shape paint leaves: an uneven middle, fingers thrown outward, and loose drops past them. Size is about 1 from middle
  // to the longest finger. drip adds a run down the wall. Same number, same splat. Used by the 3D game, the 2D match and the drills.
  PB.splatShape = (seed, drip) => {
    const r = PB.rng(seed * 7919 + 17), n = 56, arms = [], k = 7 + Math.floor(r() * 4), turn = r() * 6.28, out = [], drops = [];
    for (let i = 0; i < k; i++) arms.push({ a: turn + (i + (r() - 0.5) * 0.7) / k * Math.PI * 2, l: 0.14 + r() * r() * 0.5, w: 0.09 + r() * 0.08 });
    for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2; let d = 0.42 + 0.04 * Math.sin(a * 3 + turn);
      arms.forEach(m => { const q = Math.atan2(Math.sin(a - m.a), Math.cos(a - m.a)) / m.w; d += m.l * Math.exp(-q * q); }); out.push([Math.cos(a) * d, Math.sin(a) * d]); }
    arms.forEach(m => { if (r() < 0.75) { const d = 0.62 + m.l + r() * 0.2; drops.push([Math.cos(m.a) * d, Math.sin(m.a) * d, 0.035 + r() * 0.05]); } });
    if (drip) for (let i = 0; i < 2; i++) { const x = -0.2 + i * 0.32 + r() * 0.08, len = 0.6 + r() * 0.6; drops.push([x, -len, 0.075, 0.045, len]); }      // a run: end x, end y, its bead, half its width, its length
    return { out, drops };
  };
  PB.GEO = { ux: 0.0397, uy: 0.0291, asp: 1.365 };
  PB.PUSH = { on: true, after: 9, late: 0.6, gap: 5, beside: 0.11, near: 0.21, tag: 0.8, back: 0.42, rush: 0.68 };
  // The flank (the 3D game only). after: not before this far into a point. rest: the pause between runs (both in engine ticks).
  // hop: the longest single run. far: the furthest they will go for it. clear: how close to one of yours they will stand (field distances).
  // How long the player must keep to cover first, and the wait between tries, is the team's own skill number (X.rt.sk[team].flank).
  PB.FLANK = { after: 4, rest: 0.7, hop: 0.42, far: 1.1, clear: 0.12, eyes: 0.25, max: 1 };   // eyes: how much he minds each extra opponent who could shoot at a spot. max: more than this many and he will not go there
  /* Livelier computer players (the 3D game only: X.rt.mix, one entry per team. Without it nothing here runs, so the
     manager's own matches never see it). Each entry: { move: [a, b], talk } . move: how many engine ticks / rT he stays
     put before he thinks about another bunker. talk: how often (0 to 1) the team acts on a shout.
     bump: how often a player breaks to a different bunker than the plan's (wide: the same for an edge runner, the easy
     one to lane). near: how far from it. hop: the longest move. side: how near an edge counts as holding that side.
     fill: how long a side stands empty before someone shifts over to it, and bail: how often one you have got round beside
     runs for new cover instead of turning to fight; both go with talk, so better teams do it sooner and more. */
  PB.MIX = { bump: 0.5, wide: 0.65, near: 0.3, hop: 0.34, after: 2.5, eyes: 1, nerve: [0.65, 1.45], hold: 4, side: 0.34, fill: [0.3, 1.5], reach: 0.6, bail: 0.35, dive: 0.16 };
  const mixSpots = (X, p, x0, y0, reach) => { const kx = X.kx || 1, asp = X.asp || PB.GEO.asp, big = X.bk && X.bk.big, dir = p.team === 0 ? 1 : -1, out = [], FD = (ax, ay, bx, by) => Math.hypot((ax - bx) * kx, (ay - by) * asp);
    (big ? X.bk.posts[p.team] : X.bk || []).forEach(b => { const x = b.x, y = big ? b.y : clamp(b.y + dir * PB.OPEN_BEHIND, 0.03, 0.97), d = FD(x0, y0, x, y);
      if (d < 0.05 || d > reach || (p.team === 0 ? y < 0.5 : y > 0.5)) return;                                       // his own half: going past the 50 is the flank's job, or the push's
      if (X.bk.some(c => Math.abs(x - c.x) < c.hw + 0.006 && Math.abs(y - c.y) < c.hh + 0.006)) return;
      if (X.ps.some(o => o !== p && o.alive && o.team === p.team && (FD(o.x, o.y, x, y) < 0.06 || (o.moving && FD(o.tx, o.ty, x, y) < 0.06)))) return;
      out.push({ x, y, d }); }); return out; };
  // At the break: some players go somewhere else than last time, and everyone gets his own nerve for the point (how long he stays out and how long he hides).
  PB.mixInit = function (X, rand) {
    const M = PB.MIX; X.ps.forEach(p => { if (p.free || !X.rt.mix[p.team]) return;
      p.nerve = [M.nerve[0] + rand() * (M.nerve[1] - M.nerve[0]), M.nerve[0] + rand() * (M.nerve[1] - M.nerve[0])];
      if (rand() >= (p.wide ? M.wide : M.bump)) return;
      const s = mixSpots(X, p, p.tx, p.ty, M.near); if (!s.length) return; const q = s[Math.floor(rand() * s.length)];
      p.tx = q.x; p.ty = q.y; if (p.wide && q.x > 0.15 && q.x < 0.85) p.wide = false; });
  };
  const mixBusy = (X, p, i) => p.dug || p.job || p.fr || p.fret || p.carry != null || p.mark != null || (X.flank && X.flank[p.team].who === i) || (X.fl && X.fl.mode === 'ctf2' && p.role === 'B');
  const mixGo = (p, q) => { p.tx = q.x; p.ty = q.y; p.moving = true; p.settled = 0; p.mvAt = null; if (p.wide && q.x > 0.15 && q.x < 0.85) p.wide = false; };
  // Could that man see someone standing there, leaning or not?
  const mixSeen = (X, fr, s, team) => !!PB.canSee(fr, { x: s.x, y: s.y, team, moving: false }, X.bk);
  // A side with nobody left on it is a free run for the other team. Someone shifts over to hold it.
  const mixFill = (X, t, rT, rand, team, k) => { const M = PB.MIX, ps = X.ps, st = (X.fill || (X.fill = [[0, 0], [0, 0]]))[team], mates = ps.filter(p => p.alive && p.team === team);
    if (mates.length < 2 || mates.length === X.n) return;                 // everyone still in: the plan is the plan
    [0, 1].forEach(w => { const on = x => w ? x > 1 - M.side : x < M.side;
      if (mates.some(p => on(p.moving ? p.tx : p.x))) { st[w] = 0; return; }
      if (!st[w]) { st[w] = t + Math.round((M.fill[1] - (M.fill[1] - M.fill[0]) * k.talk) * (0.7 + rand() * 0.6) * rT); return; }
      if (t < st[w]) return; st[w] = t + Math.round(rT);
      const stays = p => mates.some(o => o !== p && (w ? (o.moving ? o.tx : o.x) < 1 - M.side : (o.moving ? o.tx : o.x) > M.side));   // not if it only opens another hole
      let best = null, bs = 9; mates.forEach(p => { const i = ps.indexOf(p); if (p.free || p.you || p.moving || mixBusy(X, p, i) || !stays(p)) return;
        mixSpots(X, p, p.x, p.y, M.reach).forEach(q => { if (!on(q.x)) return; const sc = q.d + rand() * 0.15; if (sc < bs) { bs = sc; best = [p, q, i]; } }); });
      if (best) { mixGo(best[0], best[1]); st[w] = 0; (X.talk = X.talk || []).push({ t, k: 'move', who: best[2], fill: 1 }); } }); };
  /* You have got round beside him. He is not hiding from you any more, so he stops ducking: he turns and shoots, or runs
     for cover that does work. s.bes counts the ticks with nothing at all between him and you. */
  const mixBeside = (X, t, rand, s, i, fr, k, react) => { const M = PB.MIX; if (s.moving || !fr) { s.bes = 0; return; }
    if (!clearLine(s.x, s.y, fr.x, fr.y, X.bk)) { s.bes = 0; return; } s.bes = (s.bes || 0) + 1; if (s.bes <= react) return;
    if (s.bes === react + 1 && !mixBusy(X, s, i) && rand() < M.bail * (0.4 + k.talk)) { let best = null, bd = 9; mixSpots(X, s, s.x, s.y, M.hop).forEach(q => { if (q.d < bd && !mixSeen(X, fr, q, s.team)) { bd = q.d; best = q; } });
      if (best) { mixGo(s, best); return; } }
    s.pkOut = true; s.pkEnd = t + 2; };
  // Paint going past a runner: he may dive behind the nearest thing that hides him rather than run on through your lane.
  PB.dive = function (X, who, rand) { const s = X.ps[who], k = X.rt && X.rt.mix && X.rt.mix[s.team], M = PB.MIX; if (!k || !s.alive || !s.moving || s.dove === s.tx || mixBusy(X, s, who)) return false;
    s.dove = s.tx; if (rand() > 0.25 + 0.6 * k.talk) return false; const fr = X.ps.find(p => p.free && p.alive && p.team !== s.team); let best = null, bd = 9;
    mixSpots(X, s, s.x, s.y, M.dive).forEach(q => { if (q.d < bd && (!fr || !clearLine(q.x, q.y, fr.x, fr.y, X.bk))) { bd = q.d; best = q; } });
    if (!best) return false; mixGo(s, best); s.dove = s.tx; return true; };
  // Moving about: now and then a settled player slips to another bunker near him, mostly forward, and his team covers the run.
  const mixTick = (X, t, rT, rand) => { const M = PB.MIX, ps = X.ps;
    for (let team = 0; team < 2; team++) { const k = X.rt.mix[team]; if (!k) continue; mixFill(X, t, rT, rand, team, k); if (t < M.after * rT) continue;
      ps.forEach((p, i) => { if (!p.alive || p.team !== team || p.free || p.you || p.moving) return;
        if (p.mvAt == null) p.mvAt = t + Math.round((k.move[0] + rand() * (k.move[1] - k.move[0])) * rT);
        if (t < p.mvAt || p.settled < 4) return;
        if (mixBusy(X, p, i)) return;
        if (ps.some(o => o !== p && o.alive && o.team === team && !o.free && o.moving)) { p.mvAt = t + 3; return; }     // one at a time
        p.mvAt = null;
        const eyes = s => { const d = { x: s.x, y: s.y, team, moving: false }; let n = 0; ps.forEach(o => { if (o.alive && o.team !== team && PB.canSee(o, d, X.bk)) n++; }); return n; };
        const fwd = s => (team === 0 ? p.y - s.y : s.y - p.y), list = mixSpots(X, p, p.x, p.y, M.hop).filter(s => eyes(s) <= M.eyes); if (!list.length) return;
        let tot = 0; list.forEach(s => { s.w = fwd(s) > 0.03 ? 3 : fwd(s) > -0.03 ? 2 : 0.7; tot += s.w; });
        let r = rand() * tot, q = list[0]; for (const s of list) { r -= s.w; if (r <= 0) { q = s; break; } }
        const up = fwd(q) > 0.03; mixGo(p, q);
        const cov = rand() < k.talk; if (cov) ps.forEach(o => { if (o !== p && o.alive && o.team === team && !o.free && !o.moving && !(o.pin > t)) { o.pkOut = true; o.pkEnd = t + M.hold; } });   // "cover me!"
        (X.talk = X.talk || []).push({ t, k: 'move', who: i, up, cov }); }); } };
  /* A field can also bring its own cover (the 3D game's maps do):
       kinds  [[half-width, half-depth], ...] in bunker units, in place of the four inflatable shapes
       rk, ck which of those kinds stand in the rows on each side, and which on the 50 (those are shared, so shallow)
       set    big pieces placed by hand: [x, y, kind, half-width, half-depth], mirrored to the other end
     Without kinds a field is laid out exactly as before. */
  PB.bunkers = function (F, n) {
    if (F && F.big) return bigBunkers(F);
    const plain = !F || F === PB.FIELD0 || !!F.home; F = F || PB.FIELD0;   // home: the home field with something added (the 3D game's weather), laid out as the home field
    const fm = fmtOf(n), kx = fm.k || 1, own = !!F.kinds;
    const LN = fm.x.slice().sort((a, b) => a - b), mid = (LN.length - 1) / 2, out = [];
    const mix = (a, b) => ((F.seed || 0) + a * 7 + b * 13) % 4, shape = li => li < mid ? (li % 2 ? 2 : 0) : ((LN.length - 1 - li) % 2 ? 0 : 2);
    const from = (a, b, list) => list[((F.seed || 0) + a * 7 + b * 13) % list.length];
    // One bunker unit in field units, matching how the screen sizes the field inside its canvas.
    const ux = PB.GEO.ux / (plain ? 1 : Math.max(0.74, Math.min(1, F.wid / 1.14))) / kx, uy = PB.GEO.uy / (plain ? 1 : Math.max(0.68, Math.min(1, F.len / 1.28)));
    let gap = 1; if (own) for (let i = 1; i < LN.length; i++) gap = Math.min(gap, PB.laneX(LN[i], F) - PB.laneX(LN[i - 1], F));   // nothing wider than its lane
    const add = own ? (x, y, kind, id) => out.push({ x, y, kind, id: id || '', hw: Math.min(F.kinds[kind][0] * ux, 0.4 * gap), hh: F.kinds[kind][1] * uy })
      : (x, y, kind, id) => out.push({ x, y, kind, id: id || '', hw: BK[kind][0] * ux, hh: BK[kind][1] * uy });
    ['back', 'mid'].forEach((k, di) => LN.forEach((lx, li) => { const x = PB.laneX(lx, F), y = PB.DEPTH[k] - 0.055, kind = plain ? (li === mid ? (di === 1 ? 3 : 1) : shape(li)) : own ? from(li, di, F.rk) : mix(li, di); add(x, y, kind, (di ? 'm' : 'b') + li); add(x, 1 - y, kind, (di ? 'M' : 'B') + li); }));
    LN.forEach((lx, li) => add(PB.laneX(lx, F), 0.5, plain ? (li === mid ? 3 : shape(li)) : own ? from(li, 2, F.ck) : mix(li, 2), 'c' + li));
    (F.extra || []).forEach((e, i) => { if (out.some(q => q.y >= 0.5 && Math.abs(q.x - e[0]) < 0.1 && Math.abs(q.y - e[1]) < 0.07)) return; add(e[0], e[1], e[2], 'x' + i); add(1 - e[0], 1 - e[1], e[2], 'X' + i); });
    (F.set || []).forEach((e, i) => { [[e[0], e[1], 's'], [1 - e[0], 1 - e[1], 'S']].forEach(v => out.push({ x: v[0], y: v[1], kind: e[2], id: v[2] + i, hw: e[3] * ux, hh: e[4] * uy, set: 1 })); });
    if (kx !== 1) out.kx = kx;
    return out;
  };

  /* ---------- Big maps (the 3D game, 5 a side and up) ----------
     PB.bigField(F, n) turns a map into a full-size one: about twice the ground or more, several rows deep, cover off the
     straight rows, walls that stand end-on, a few long angled shooting lanes, and none from one end to the other. F.plan is the map's own
     shape: its landmarks, [x, y, piece, end-on], given for one half and turned round for the other so both ends are the
     same. F.lay is which of the seeded layouts to use at each size: the best of 45 tried (open lanes, sight, stalls). piece is 'A' or 'B' (the map's two big pieces) or 'w' (a long wall). The rest is filled in round them from the
     map's seed, then every long open lane is found and blocked. 3 a side and the manager's own match never use any of this.
     A big field's len is its true length in home fields, and the engine keeps true distances on it (X.kx, X.asp). */
  PB.BIG = { size: { 5: [1.25, 1.24], 7: [1.55, 1.36], 10: [1.95, 1.48] }, lanes: { 5: 1, 7: 2, 10: 2 }, cell: 10.5, gap: 1.9, up: 31, across: 33, wall: [2.0, 0.5], fort: { half: 2.45, slit: 0.42, thick: 0.28, deep: 1.7 }, home: { 5: 28, 7: 13, 10: 5 } };   // metres: how far apart cover stands, the narrowest way through, the longest straight lane up the field and across it. lanes: how many pairs of shooting lanes
  PB.bigField = function (F, n) {
    const Z = PB.BIG.size[n]; if (!Z) return F; F = F || PB.FIELD0; const plain = F === PB.FIELD0 || !!F.home;
    const w = Z[0] * (plain ? 1 : clamp(1 + (F.wid - 1.05) * 0.7, 0.92, 1.08)), l = Z[1] * (plain ? 1 : clamp(1 + (F.len - 1.1) * 0.5, 0.94, 1.08));
    return Object.assign({}, F, { len: l, home: F.home, big: { w, l, lanes: PB.BIG.lanes[n], lay: plain ? PB.BIG.home[n] : F.lay && F.lay[n], n, bk: null } });
  };
  const inBox = (x, y, q, mx, my) => Math.abs(x - q.x) < q.hw + mx && Math.abs(y - q.y) < q.hh + my;
  function bigBunkers(F) {
    const G = F.big; if (G.bk) return G.bk;
    const C = PB.BIG, W = 28 * G.w, L = 28 * PB.GEO.asp * G.l, U = 28 * PB.GEO.ux, r = PB.rng(G.lay != null ? G.lay : (F.seed || 0) * 97 + Math.round(W * 10) + 5), out = [];   // U: one bunker unit in metres
    const kinds = F.kinds || BK, small = F.rk || [0, 1, 2, 3, 2, 1], sets = F.set || [], plan = F.plan || [[0.5, 0.5, 'w', 1], [0.28, 0.56, 'w', 0], [0.72, 0.6, 'w', 1], [0.12, 0.64, 'w', 1], [0.88, 0.7, 'w', 0], [0.5, 0.7, 'w', 0]];
    const size = (k, turn) => { let d; if (k === 'A' || k === 'B') { const e = sets[k === 'A' ? 0 : 1]; d = e ? [e[3], e[4], e[2]] : [2.6, 0.6, 0]; } else if (k === 'w') d = [Math.max(C.wall[0], kinds[0][0]), kinds[0][1], 0]; else d = [kinds[k][0], kinds[k][1], k];
      return { hx: (turn ? d[1] : d[0]) * U, hz: (turn ? d[0] : d[1]) * U, kind: d[2] }; };
    let join = false, ends = false; const lanes = [], bare = [], n0 = G.n;
    // Shooting lanes: long, on an angle, kept clear, and held from cover at each end. None runs from end line to end line.
    const inLaneOne = (a, o) => { const x = o.mx, z = o.mz, d = o; for (let k = 0; k <= 40; k++) { const t = k / 40; if (Math.hypot(Math.max(0, Math.abs(a[0] + (a[2] - a[0]) * t - x) - d.hx), Math.max(0, Math.abs(a[1] + (a[3] - a[1]) * t - z) - d.hz)) < 1.1) return true; } return false; }, inLane = (x, z, d) => lanes.some(a => inLaneOne(a, { mx: x, mz: z, hx: d.hx, hz: d.hz }));
    // Metres from here on, 0 to W and 0 to L. A piece fits if everything already down, and its own other half, leaves a way through.
    const clear = (x, z, d, g) => { if (!ends && inLane(x, z, d)) return false; if (bare.length && bare.some(b => Math.abs(x - b.x) < b.hx + d.hx && Math.abs(z - b.z) < b.hz + d.hz)) return false; if (x - d.hx < -0.2 || x + d.hx > W + 0.2 || z + d.hz > L * 0.905 || z - d.hz < L * 0.095) return false;
      const far = (ox, oz, oh, ov) => Math.max(Math.abs(x - ox) - oh - d.hx, Math.abs(z - oz) - ov - d.hz) >= g;
      const self = Math.hypot(x - W / 2, z - L / 2) < 0.05 || far(W - x, L - z, d.hx, d.hz); if (!self) return false; let n = 0;
      return out.every(q => far(q.mx, q.mz, q.hx, q.hz) || (join && ++n < 2 && !q.join && Math.max(Math.abs(x - q.mx) - q.hx - d.hx, Math.abs(z - q.mz) - q.hz - d.hz) > -0.3 && Math.max(Math.abs(x - q.mx) - q.hx - d.hx, Math.abs(z - q.mz) - q.hz - d.hz) < 0.08)); };   // join: it may butt up against one other piece, which makes a corner
    const put = (x, z, k, turn, g) => { const d = size(k, turn); if (typeof k === 'number') { const m = 0.88 + r() * 0.3; d.hx *= m; d.hz *= m; }   // no two quite the same size
      if (!clear(x, z, d, g == null ? C.gap : g)) return false;
      const one = (ox, oz, id) => out.push({ x: ox / W, y: oz / L, hw: d.hx / W, hh: d.hz / L, kind: d.kind, id, turn: turn ? 1 : 0, mx: ox, mz: oz, hx: d.hx, hz: d.hz, join });
      const i = out.length; one(x, z, 'g' + i); if (Math.hypot(x - W / 2, z - L / 2) >= 0.05) one(W - x, L - z, 'G' + i); return true; };
    const any = () => small[Math.floor(r() * small.length)];
    /* Strongholds: a walk-in position to hold from. Two thick front walls with a firing slit between them, a wall down each
       side, open at the back, and bare ground out in front that a rush has to cross. F.forts: { at: { 5: [[x, y], ...], ... },
       ground: metres kept bare in front, kinds: [front, side] }, for one half and turned round for the other. Maps without it are laid out exactly as before. */
    if (F.forts) (F.forts.at[n0] || []).forEach((e, fi) => { const t = C.fort, cx = e[0] * W, cz = e[1] * L;
      [1, -1].forEach(d => { const ox = d > 0 ? cx : W - cx, oz = d > 0 ? cz : L - cz;
        [[-1, 0], [1, 0], [-1, 1], [1, 1]].forEach(([sd, wing]) => { const hx = wing ? t.thick : (t.half - t.slit) / 2, hz = wing ? t.deep / 2 : t.thick, x = ox + sd * (wing ? t.half - t.thick : t.slit + hx), z = oz + d * (wing ? t.thick * 2 + hz : t.thick);
          out.push({ x: x / W, y: z / L, hw: hx / W, hh: hz / L, kind: F.forts.kinds[wing], id: (d > 0 ? 'f' : 'F') + fi + sd + wing, turn: 0, mx: x, mz: z, hx, hz, fort: 1, side: sd, end: d }); });
        (out.forts = out.forts || []).push({ x: ox / W, y: (oz + d * (t.deep + t.thick * 2) / 2) / L, hw: t.half / W, hh: (t.deep + t.thick * 2) / 2 / L, end: d > 0 ? 0 : 1 });
        const g = F.forts.ground; bare.push({ x: ox, z: oz - d * g / 2, hx: t.half - 0.2, hz: g / 2 }, { x: ox, z: oz + d * (t.deep + 1.4), hx: t.half, hz: 1.2 }); }); });
    // and a wall on the far side of it: the last cover before the dash, and the end of the view through the slit
    if (F.forts) (F.forts.at[n0] || []).forEach(e => { for (let t = 0; t < 24; t++) { const d = size('w', 0); if (put(clamp(e[0] * W + (r() - 0.5) * (0.5 + t * 0.06), d.hx, W - d.hx), e[1] * L - F.forts.ground - d.hz - 0.1 - t * 0.15, 'w', 0, t < 12 ? C.gap : 1.3)) break; } });
    for (let i = 0; i < G.lanes; i++) for (let t = 0; t < (F.forts ? 400 : 30); t++) {
      const sx = r() < 0.5 ? 1 : -1, x0 = W * (0.08 + 0.84 * (i + r()) / G.lanes), x1 = x0 + sx * (8 + r() * 11), z0 = L * (0.74 + r() * 0.1), z1 = L * (0.2 + r() * 0.12); if (x1 < 2.5 || x1 > W - 2.5 || x0 < 2.5 || x0 > W - 2.5) continue;
      const a = [x0, z0, x1, z1], b = [W - x0, L - z0, W - x1, L - z1], k = any(), q = any(), d = size(k, 0), e = size(q, 0); ends = true;
      const n = out.length, one = put(x0 - sx * (d.hx + 0.6), z0 - d.hz - 0.8, k, 0), two = one && put(x1 + sx * (e.hx + 0.6), z1 + e.hz + 0.8, q, 0); ends = false;
      if (!two || out.slice(0, n).some(o => inLaneOne(a, o))) { out.length = n; continue; }
      lanes.push(a, b); break; }
    plan.forEach(e => { for (let t = 0; t < 20; t++) { const a = t * 2.4, d = t * 0.35; if (put(e[0] === 0.5 && e[1] === 0.5 ? W / 2 : clamp(e[0] * W + Math.cos(a) * d, 0, W), e[0] === 0.5 && e[1] === 0.5 ? L / 2 : e[1] * L + Math.sin(a) * d, e[2], e[3])) break; } });
    // Cover, every other row shifted half a step, each piece nudged off its mark.
    const step = C.cell * (1 - ((F.cover || 1) - 1) * 0.35), nr = Math.max(3, Math.round(L * 0.4 / (step * 0.92))), nc = Math.round(W / step);
    for (let a = 0; a <= nr; a++) for (let b = 0; b <= nc; b++) {
      const x0 = (b + (a % 2 ? 0.5 : 0)) * W / nc, z0 = L / 2 + (a + 0.15) * L * 0.4 / nr, q = r(), k = q < 0.16 ? 'w' : q < 0.22 ? (r() < 0.5 ? 'A' : 'B') : any(), turn = r() < 0.45 ? 1 : 0;
      for (let t = 0; t < 7; t++) { const kk = t > 3 && typeof k === 'string' ? any() : k, d = size(kk, turn); if (put(clamp(x0 + (r() - 0.5) * 2.6, d.hx, W - d.hx), z0 + (r() - 0.5) * 2.4, kk, turn)) break; } }
    // Long open lanes: look along every line up the field and across it, and stand something in the middle of any that runs too far.
    const open = vert => { let best = 0, at = null; const S = vert ? W : L, T = vert ? L : W;
      for (let u = vert ? 0.3 : L * 0.14; u < (vert ? S : L * 0.86); u += 0.3) { const iv = []; out.forEach(q => { if (Math.abs(u - (vert ? q.mx : q.mz)) < (vert ? q.hx : q.hz)) iv.push(vert ? [q.mz - q.hz, q.mz + q.hz] : [q.mx - q.hx, q.mx + q.hx]); });
        iv.sort((a, b) => a[0] - b[0]); let c = 0; iv.concat([[T, T]]).forEach(i => { const len = (i[0] - c) / (vert ? C.up : C.across); if (len > best && !skip.has((vert ? 'v' : 'h') + Math.round(u * 10) + ':' + Math.round(c))) { best = len; at = { u, a: c, b: i[0], vert }; } c = Math.max(c, i[1]); }); }
      return best > 1 ? Object.assign(at, { best }) : null; };
    const skip = new Set();
    for (let t = 0; t < 400; t++) { const v = open(true), h = open(false), o = !v ? h : !h ? v : v.best >= h.best ? v : h; if (!o) break; let done = false;
      for (let g = C.gap; g >= 1.1 && !done; g -= 0.1) for (let e = (join = g < C.gap - 0.05, 0); e < 60 && !done; e++) { const along = (o.a + o.b) / 2 + (r() - 0.5) * (o.b - o.a) * Math.min(0.8, 0.1 + e / 50), off = (r() - 0.5) * 2.2, k = e < 8 ? 'w' : any(), turn = e < 8 ? (o.vert ? 0 : 1) : r() < 0.5 ? 1 : 0, d = size(k, turn);
        const x = o.vert ? clamp(o.u + off, d.hx - 0.15, W - d.hx + 0.15) : along, z = o.vert ? along : o.u + off; if (Math.abs(o.u - (o.vert ? x : z)) >= (o.vert ? d.hx : d.hz)) continue; done = put(x, z, k, turn, g); }
      join = false; if (!done) skip.add((o.vert ? 'v' : 'h') + Math.round(o.u * 10) + ':' + Math.round(o.a)); }
    // Nobody is shot standing in his start gate: any line from gate to gate gets something in the way.
    const shut = (x0, x1) => out.some(q => hitsBox(x0 * W, L * 0.95, x1 * W, L * 0.05, { x: q.mx, y: q.mz, hw: q.hx - 0.1, hh: q.hz - 0.1 }));
    for (let i = 0; i <= 20; i++) for (let j = 0; j <= 20; j++) { const x0 = 0.3 + i * 0.02, x1 = 0.3 + j * 0.02; if (shut(x0, x1)) continue;
      for (let t = 0, ok = false; t < 90 && !ok; t++) { const last = t > 60, u = last ? 0.065 + r() * 0.05 : 0.08 + r() * 0.84, k = t % 3 ? any() : 'w'; join = t > 30; ends = last; ok = put((x0 + (x1 - x0) * u) * W + (r() - 0.5), L * (0.95 - 0.9 * u), k, 0, t > 30 ? 1.1 : C.gap); } join = ends = false; }   // the last tries stand right in front of the gate, past the end of any shooting lane
    // Where a player can stand behind each piece, for each end: in the middle of a small one, at either end of a big one.
    const mx = 0.42 / W, my = 0.42 / L;
    out.posts = [1, -1].map(dir => { const P = []; out.forEach(q => { const y = q.y + dir * (q.hh + 0.75 / L); if (y < 0.03 || y > 0.97) return;
      (q.hx <= 1.9 ? [0] : [-(q.hx - 0.7), q.hx - 0.7]).forEach(o => { const x = q.x + o / W; if (x < 0.015 || x > 0.985 || out.some(c => inBox(x, y, c, mx, my))) return; P.push({ x, y, by: q }); }); }); return P; });
    // Set down by hand, not by ruler: small pieces stand a little crooked. Only for the eye, and never enough to matter to a shot.
    out.forEach((q, i) => { if (q.fort) return; const t = ((Math.sin(i * 12.9898 + W) * 43758.5453) % 1); q.tilt = t * Math.min(0.17, 0.15 / Math.max(q.hx, q.hz)); });
    out.lanes = lanes; out.kx = G.w; out.ky = G.l; out.big = 1; out.W = W; out.L = L;
    return (G.bk = out);
  }
  /* The way round: a run on a big map goes round the cover, not through it. Half-metre squares, the shortest way, then
     every corner that can be cut is cut. Returns the points to run to, the last one being where he was sent. */
  function bigRoute(B, ax, ay, bx, by) {
    const W = B.W, L = B.L, m = 0.45, pad = B.pad || (B.pad = B.map(q => ({ x: q.x, y: q.y, hw: q.hw + m / W, hh: q.hh + m / L })));
    const see = (x0, y0, x1, y1) => { for (let i = 0; i < pad.length; i++) if (hitsBox(x0, y0, x1, y1, pad[i])) return false; return true; };
    if (see(ax, ay, bx, by)) return [[bx, by]];
    const S = 0.5, nx = Math.ceil(W / S) + 1, ny = Math.ceil(L / S) + 1;
    if (!B.grid) { B.grid = new Uint8Array(nx * ny); pad.forEach(q => { for (let j = Math.max(0, Math.ceil((q.y - q.hh) * L / S)); j <= Math.min(ny - 1, Math.floor((q.y + q.hh) * L / S)); j++) for (let i = Math.max(0, Math.ceil((q.x - q.hw) * W / S)); i <= Math.min(nx - 1, Math.floor((q.x + q.hw) * W / S)); i++) B.grid[j * nx + i] = 1; }); }
    const near = (x, y) => { const i0 = Math.round(x * W / S), j0 = Math.round(y * L / S); let b = -1, bd = 1e9; for (let d = 0; d < 9 && b < 0; d++) for (let j = -d; j <= d; j++) for (let i = -d; i <= d; i++) { if (Math.max(Math.abs(i), Math.abs(j)) !== d) continue; const u = i0 + i, v = j0 + j; if (u < 0 || v < 0 || u >= nx || v >= ny || B.grid[v * nx + u]) continue; const e = Math.hypot(u * S - x * W, v * S - y * L); if (e < bd) { bd = e; b = v * nx + u; } } return b; };
    const s = near(ax, ay), g = near(bx, by); if (s < 0 || g < 0) return [[bx, by]];
    if (B.some(q => inBox(bx, by, q, 0, 0))) { bx = (g % nx) * S / W; by = ((g / nx) | 0) * S / L; }   // sent inside something solid: he stops beside it
    const gi = g % nx, gj = (g / nx) | 0, cost = new Float32Array(nx * ny).fill(1e9), from = new Int32Array(nx * ny).fill(-1), heap = [], est = k => Math.hypot(k % nx - gi, ((k / nx) | 0) - gj);
    const push = (k, f) => { let i = heap.length; heap.push([f, k]); while (i) { const q = (i - 1) >> 1; if (heap[q][0] <= heap[i][0]) break; const t = heap[q]; heap[q] = heap[i]; heap[i] = t; i = q; } };
    const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1][0] < heap[c][0]) c++; if (heap[i][0] <= heap[c][0]) break; const t = heap[c]; heap[c] = heap[i]; heap[i] = t; i = c; } } return top[1]; };
    cost[s] = 0; push(s, est(s)); const shut = new Uint8Array(nx * ny);
    while (heap.length) { const k = pop(); if (k === g) break; if (shut[k]) continue; shut[k] = 1; const i = k % nx, j = (k / nx) | 0;
      for (let v = -1; v <= 1; v++) for (let u = -1; u <= 1; u++) { if (!u && !v) continue; const a = i + u, b = j + v; if (a < 0 || b < 0 || a >= nx || b >= ny) continue; const q = b * nx + a; if (B.grid[q] || (u && v && (B.grid[j * nx + a] || B.grid[b * nx + i]))) continue;
        const c = cost[k] + (u && v ? 1.4142 : 1); if (c < cost[q]) { cost[q] = c; from[q] = k; push(q, c + est(q)); } } }
    if (from[g] < 0 && g !== s) return [[bx, by]];
    const pts = [[bx, by]]; for (let k = g; k >= 0; k = from[k]) pts.push([(k % nx) * S / W, ((k / nx) | 0) * S / L]); pts.reverse();
    const way = []; let x = ax, y = ay, i = 0; while (i < pts.length) { let j = pts.length - 1; while (j > i && !see(x, y, pts[j][0], pts[j][1])) j--; way.push(pts[j]); x = pts[j][0]; y = pts[j][1]; i = j + 1; }
    return way;
  }
  PB.route = bigRoute;
  // Places to stand behind cover, and how far behind a listed place he stands: every rule that sends a player to cover goes through these two.
  const stands = (B, dir) => B.big ? B.posts[dir > 0 ? 0 : 1] : B, behind = B => B.big ? 0 : PB.OPEN_BEHIND;
  // How big a field is next to the home field (1 by 1): the 3D game builds its field to this.
  PB.fieldSize = (F, n) => { if (F && F.big) return { w: F.big.w, l: F.big.l }; const plain = !F || F === PB.FIELD0 || !!F.home; return { w: (plain ? 1 : Math.max(0.74, Math.min(1, F.wid / 1.14))) * (fmtOf(n).k || 1), l: plain ? 1 : Math.max(0.68, Math.min(1, F.len / 1.28)) }; };
  // Does the straight line a-b pass through bunker q? (Segment against a box.)
  function hitsBox(ax, ay, bx, by, q) {
    let t0 = 0, t1 = 1; const dx = bx - ax, dy = by - ay;
    for (let k = 0; k < 2; k++) {
      const p = k ? ay : ax, d = k ? dy : dx, lo = (k ? q.y - q.hh : q.x - q.hw), hi = (k ? q.y + q.hh : q.x + q.hw);
      if (Math.abs(d) < 1e-9) { if (p <= lo || p >= hi) return false; continue; }
      let a = (lo - p) / d, b = (hi - p) / d; if (a > b) { const t = a; a = b; b = t; }
      if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 >= t1) return false;
    }
    return true;
  }
  const clearLine = (ax, ay, bx, by, B) => { for (let i = 0; i < B.length; i++) if (hitsBox(ax, ay, bx, by, B[i])) return false; return true; };
  // The spots a player shoots from and can be hit at: x offsets from where he stands.
  PB.spots = function (p, B) {
    if (p.moving || p.free) return [0];   // a runner, or a player moving freely in real time, is wherever he stands
    const own = ownBk(p, B);
    if (!own) return [0];
    const e = own.hw + PB.LOS.edge / (B.kx || 1);
    if (B.big && !p.you) {   // he leans only round an edge he is close to, and never into the next bunker or through the net
      const S = [own.x - e, own.x + e].filter(x => Math.abs(x - p.x) * B.W < 2.5 && x > -0.5 / B.W && x < 1 + 0.5 / B.W && !B.some(q => inBox(x, p.y, q, 0.1 / B.W, 0.1 / B.L))).map(x => x - p.x);
      return S.length ? S : [0]; }
    if (p.you) return [p.out ? own.x + p.out * e - p.x : own.x - p.x];   // a player you control leans one way, or is tucked in tight
    return [own.x - e - p.x, own.x + e - p.x];
  };
  function ownBk(p, B) {
    let own = null, best = PB.LOS.own;
    if (B.big) { best = 1.9; for (let i = 0; i < B.length; i++) { const q = B[i], f = p.team === 0 ? p.y - q.y : q.y - p.y; if (f <= 0 || Math.abs(p.x - q.x) > q.hw + 0.3 / B.W) continue; const d = (f - q.hh) * B.L; if (d < best) { best = d; own = q; } } return own; }
    for (let i = 0; i < B.length; i++) { const q = B[i], d = Math.hypot(q.x - p.x, q.y - p.y); if (d < best && (p.team === 0 ? q.y <= p.y : q.y >= p.y)) { best = d; own = q; } }
    return own;
  }
  // Tucked in, the player you control sits tight against the back of his bunker: only someone beside or behind it has a line.
  const tuckY = (g, B) => { if (!g.you || g.free || g.moving || g.out) return g.y; const own = ownBk(g, B); return own ? own.y + (g.team === 0 ? 1 : -1) * (own.hh + 0.004) : g.y; };
  // Returns null when there is no shot, else [shooter's x offset, target's x offset].
  PB.canSee = function (s, g, B) {
    const S = PB.spots(s, B), G = PB.spots(g, B), gy = g.you ? tuckY(g, B) : g.y;
    for (let i = 0; i < S.length; i++) for (let j = 0; j < G.length; j++) if (clearLine(s.x + S[i], s.y, g.x + G[j], gy, B)) return [S[i], G[j]];
    return null;
  };

  function makeSimPlayer(team, slot, st, plan, fmt, field) {
    const role = fmt.roles[slot];
    const lane = fmt.x[slot], lx = PB.laneX(lane, field);
    let dk = PB.PLANS[plan][role];
    if (dk === 'deep' && lane > 0.5) dk = 'mid';      // with two Fronts, only the snake-side one goes deep
    const wide = dk === 'deep';
    let tx = wide ? (lane < 0.5 ? 0.07 : 0.93) : lx;
    let ty = PB.DEPTH[dk];
    let y = PB.DEPTH.start;
    const x = 0.3 + lane * 0.4;
    if (team === 1) { y = 1 - y; ty = 1 - ty; }
    return { team, slot, role, lane, st, x, y, tx, ty, alive: true, moving: true, settled: 0, wide, plan };
  }

  // Every stat effect below is centred on 50, so a stat of 50 (or one that is switched off) changes nothing.
  const rel = v => ((v == null ? 50 : v) - 50) / 99;
  function hitChance(s, g, own, opp, C) {
    const F = C.field || PB.FIELD0, d = Math.abs(s.y - g.y) * F.len;
    // Accuracy: long shots lean on it hard, close shots much less.
    const mix = clamp(0.1 + 1.8 * d, 0.25, 1.3);
    let p = 0.0226 + 0.08 * clamp(50 + (s.st.acc - 50) * mix, 1, PB.TOP) / 99;
    p *= clamp(1.35 - 0.9 * d, 0.5, 1.3);
    const angle = !s.moving && Math.abs(s.x - g.x) > 0.15 && d < 0.3;
    const T = PB.TUNE, tw = C.tw, com = C.com;
    if (g.moving) {
      p *= g.wide ? (s.plan === 'rush' ? T.rushVsWide : T.wideRun * (1 + T.comFlank * rel(com[s.team]))) / F.snake : T.moving * F.gaps;   // a long snake hides the wide runner; big gaps expose everyone else
      p *= clamp(1 - T.dodge * rel(g.st.spd), 0.5, 1.5);          // Speed: a fast runner is harder to hit
      p *= 1 - T.cover * rel(tw[g.team]);                          // Teamwork: cover fire protects a moving teammate
    } else {
      p *= (angle ? (s.wide ? T.flankAngle : 0.95) : 0.4 * (1 + T.comSpot * rel(com[s.team]))) / F.cover;   // Communication: knowing where they sit. More bunkers, more cover
    }
    const wx = F.wx || 'clear';
    if (wx === 'rain' && g.moving) p *= 1 + 0.12 * (1 - (g.st.grip || 0));
    else if (wx === 'wind') p *= clamp(1 - 0.5 * d, 0.55, 1);
    else if (wx === 'hot') p *= s.st.air ? 1 - 0.07 * (1 - s.st.air) : 0.93;
    else if (wx === 'cold') p *= s.st.fog || s.st.warm ? 1 - 0.13 * (1 - (s.st.fog || 0)) * (1 - (s.st.warm || 0)) : 0.87;
    else if (wx === 'clear' && s.st.glare) p *= 1 + s.st.glare;
    if (wx === 'rain' && s.st.fog) p *= 1 + PB.MASK_RAIN * s.st.fog;
    if (s.moving) p *= (s.st.run || 0.3);
    else if (s.settled >= 2) p *= 1.15;
    if (s.plan === 'hold' && g.moving && !g.wide) p *= T.holdLane;
    if (s.plan === 'rush' && !s.moving && g.plan === 'hold') p *= T.rushVsHold;
    if (s.plan === 'rush' && g.plan === 'flank') p *= T.rushVsFlank;
    if (s.plan === 'flank' && g.plan === 'hold') p *= T.flankVsHold;
    if (own < opp) p *= 0.876 * (1 + T.shortHand * rel(tw[s.team]));   // Teamwork: a short-handed side holds together
    if (own === 1) p *= 1.05;
    if (C.hot[C.gi]) p *= 1 + T.focus * rel(tw[s.team]);              // Teamwork: two players on one target
    if (C.t > 8) p *= clamp(1 + Math.min(1, (C.t - 8) / 22) * T.wind * (wx === 'hot' ? (rel(s.st.sta) < 0 ? 1.6 - 0.6 * (s.st.air || 0) : 1.6) : 1) * PB.ROLE_TIRE[s.role] * rel(s.st.sta), 0.4, 1.6);   // Stamina: fresh legs late in a point. Cool gear spares tired legs; it never takes away what fit legs gain in the heat
    p *= (s.st.rof || 1);
    if (C.paint) p *= C.paint[s.team];                               // what is in the hopper: PB.PAINT. Not set means today's paint
    // Coach's calls. None of these flags exist unless a call was made, so an uncoached point is untouched.
    if (g.dug) p *= PB.CALL_TUNE.dug;
    if (s.dug) p *= PB.CALL_TUNE.dugAim;
    if (s.pushed && !s.moving) p *= PB.CALL_TUNE.pushAim;
    if (C.cov && C.cov[g.team] > 0 && !g.cover) p *= PB.CALL_TUNE.cover;
    if (s.cover) p *= PB.CALL_TUNE.coverAim;
    // The player you control. A snap shot (the first moment out) is hard to answer but less sure; staying out steadies the aim.
    if (g.you && !g.free && !g.moving && (g.outT || 0) <= 1) p *= PB.YOU.snapSafe;
    if (s.you && !s.moving) p *= (s.outT || 0) <= 1 ? PB.YOU.snapAim : PB.YOU.setAim;
    if (g.you && g.moving && s.cvd) p *= PB.YOU.cover;   // a teammate is putting paint on this shooter while you run
    return Math.min(p, 0.6);
  }
  PB.YOU = { snapSafe: 0.35, snapAim: 0.85, setAim: 1.25, hopper: 8, pods: 2, reload: 2, cover: 0.65, focus: 3 };
  PB.TUNE = { moving: 1.2, wideRun: 0.25, rushVsWide: 2.6, flankAngle: 3.0, holdLane: 1.17, rushVsHold: 1.25, rushVsFlank: 1.15, flankVsHold: 1.05,
    dodge: 1.8, wind: 1.8, cover: 0.6, shortHand: 0.5, focus: 0.7, comFlank: 1.2, comSpot: 0.5, comAim: 60 };
  // How hard a point is on each position (Front runs the most), and who carries each team skill.
  PB.ROLE_TIRE = { F: 1.4, M: 1.0, B: 0.6 };
  PB.TEAM_KEY = { tw: 'M', com: 'B' };   // Mid ties the team together; Back sees the field and calls it
  const teamSkill = (T, k, roles) => {
    if (T.some(x => x[k] == null)) return 50;
    const avg = a => a.reduce((s, v) => s + v, 0) / Math.max(1, a.length);
    return 0.5 * avg(T.filter((x, i) => roles[i] === PB.TEAM_KEY[k]).map(x => x[k])) + 0.5 * avg(T.filter((x, i) => roles[i] !== PB.TEAM_KEY[k]).map(x => x[k]));
  };


  /* ---------- Capture the flag ----------
     Two game modes besides the plain one. Neither exists unless a point is started with a mode, so a plain point is
     exactly as before.
       ctf2  Capture the flag. Each team has a flag at its own base. Take theirs and bring it home before they
             bring yours home. (Making a team wait for its own flag to come back was tried: one point in ten ended
             with both carriers standing at their bases until the clock ran out.)
       ctf1  Centre flag. One flag on the 50. Take it and hang it at THEIR base.
     Tagging every opponent still wins the point. A tagged carrier drops the flag where he stands. In ctf2 a dropped
     flag goes home when one of its own team touches it, or by itself after a while. When time runs out, a team
     holding a flag the other side wants wins the point.
     Computer players: one runner a team goes for the flag, bunker to bunker; a Rush team goes soonest. Everyone
     shoots the carrier first. In ctf2 the Backs stay home as guards. */
  PB.MODES = {
    ctf2: { name: 'Capture the flag', short: 'Two flags', line: 'Take their flag and bring it home.' },
    ctf1: { name: 'Center flag', short: 'Center flag', line: 'Grab the flag on the 50 and hang it at their base.' }
  };
  // r: how close counts as touching (field distance). base: how far up the field a base stands. back: ticks a dropped flag lies before it goes home.
  // after / late: when a team first sends a runner (ticks in ctf1, share of the clock in ctf2), by plan. go: share of the clock after which a carrier stops waiting.
  // hop: the longest single run between bunkers. rest: ticks behind cover between runs. w: how much more a carrier draws fire.
  PB.FLAG = { r: 0.05, base: 0.955, back: 10, after: { rush: 3, flank: 5, hold: 9 }, late: { rush: 0.04, flank: 0.09, hold: 0.15 }, go: 0.5, hop: 0.3, rest: 1, w: 6, eyes: 0.12, clock: 1.5 };   // eyes: how much a runner minds each opponent who could shoot at a spot. clock: ctf2 points run this much longer (it is a long way there and back)
  function flagInit(X, mode) {
    const hitB = (x, y) => X.bk.some(c => Math.abs(x - c.x) < c.hw + 0.028 && Math.abs(y - c.y) < c.hh + 0.022);
    // The nearest clear ground, looking sideways first so a flag on the 50 stays the same distance from both teams.
    const free = (x, y) => { for (const e of [0, 0.03, -0.03, 0.06, -0.06]) for (let k = 0; k <= 22; k++) for (const sg of k ? [1, -1] : [1]) { const d = sg * k * 0.02; if (!hitB(x + d, y + e)) return { x: x + d, y: y + e }; } return { x, y }; };
    const b0 = free(0.5, PB.FLAG.base), base = [b0, { x: 1 - b0.x, y: 1 - b0.y }];
    const mk = (q, team) => ({ x: q.x, y: q.y, hx: q.x, hy: q.y, team, by: -1, home: true, down: 0 });
    X.fl = { mode, base, f: mode === 'ctf2' ? [mk(base[0], 0), mk(base[1], 1)] : [mk(free(0.5, 0.5), -1)], run: [-1, -1], log: [] };
    if (mode === 'ctf2') X.ticks = Math.round(X.ticks * PB.FLAG.clock);
    X.frames[0].fl = X.fl.f.map(f => [f.x, f.y, f.by]);
  }
  function flagDrop(X, who) {
    const p = X.ps[who]; if (!X.fl || p.carry == null) return;
    const f = X.fl.f[p.carry]; f.by = -1; f.x = p.x; f.y = p.y; f.down = X.t; p.carry = null; X.fl.log.push({ t: X.t, k: 'drop', f: X.fl.f.indexOf(f), who });
  }
  function flagTick(X, t) {
    const FL = X.fl, ps = X.ps, kx = X.kx || 1, asp = X.asp || PB.GEO.asp, K = PB.FLAG, rT = X.rt ? X.rt.T : 1;
    const D = (ax, ay, bx, by) => Math.hypot((ax - bx) * kx, (ay - by) * asp);
    const count = tm => ps.filter(p => p.alive && p.team === tm).length;
    const log = (k, f, who) => FL.log.push({ t, k, f, who });
    const home = f => { f.x = f.hx; f.y = f.hy; f.home = true; f.by = -1; };
    // Who has it, who picks it up, who sends it home.
    FL.f.forEach((f, fi) => {
      if (f.by >= 0) { const p = ps[f.by]; f.x = p.x; f.y = p.y; return; }
      if (f.team >= 0 && !f.home && t - f.down >= K.back * rT) { home(f); log('back', fi, -1); return; }
      let best = -1, bd = K.r;
      ps.forEach((p, i) => { if (!p.alive || p.carry != null || (f.team === p.team && f.home)) return; const d = D(p.x, p.y, f.x, f.y); if (d < bd) { bd = d; best = i; } });
      if (best < 0) return;
      const p = ps[best];
      if (f.team === p.team) { home(f); log('back', fi, best); }
      else { f.by = best; f.home = false; f.x = p.x; f.y = p.y; p.carry = fi; p.fhid = 0; log('take', fi, best); }
    });
    // Hung: the point is over.
    for (let fi = 0; fi < FL.f.length; fi++) { const f = FL.f[fi]; if (f.by < 0) continue;
      const p = ps[f.by], goal = FL.base[FL.mode === 'ctf2' ? p.team : 1 - p.team];
      if (D(p.x, p.y, goal.x, goal.y) < K.r) { X.winner = p.team; X.reason = 'flag'; log('hang', fi, f.by); return; } }
    // The computer players.
    for (let team = 0; team < 2; team++) {
      const own = count(team), opp = count(1 - team); if (!own || !opp) continue;
      const sg = team === 0 ? 1 : -1, f = FL.f[FL.mode === 'ctf2' ? 1 - team : 0];
      const ai = p => p.alive && p.team === team && !p.you && !p.free && !p.dug;
      const go = (p, x, y) => { if (D(p.x, p.y, x, y) < 0.012) return; if (p.moving && Math.abs(p.tx - x) < 1e-6 && Math.abs(p.ty - y) < 1e-6) return;
        p.tx = x; p.ty = y; p.moving = true; p.settled = 0; p.mark = null; p.wide = false; };
      const spotOk = (p, x, y) => !X.bk.some(c => Math.abs(x - c.x) < c.hw + 0.006 && Math.abs(y - c.y) < c.hh + 0.006) && !ps.some(o => o.alive && o !== p && D(o.x, o.y, x, y) < 0.05);
      // Behind the nearest bunker that is not further up the field than he is.
      const hide = p => { let q = null, bd = 9; stands(X.bk, sg).forEach(b => { const x = b.x, y = clamp(b.y + sg * behind(X.bk), 0.03, 0.97); if ((y - p.y) * sg < -0.02 || !spotOk(p, x, y)) return; const d = D(p.x, p.y, x, y); if (d < bd) { bd = d; q = { x, y }; } });
        if (q) go(p, q.x, q.y); };
      // One run toward a place: straight there if it is close, else to the bunker within a run that gets him nearest.
      const hop = (p, gx, gy) => { const dg = D(p.x, p.y, gx, gy); if (dg <= K.hop) { go(p, gx, gy); return; }
        let q = null, bs = 99;
        stands(X.bk, sg).forEach(b => { const x = b.x, y = clamp(b.y + sg * behind(X.bk), 0.03, 0.97), r = D(p.x, p.y, x, y); if (r < 0.04 || r > K.hop || !spotOk(p, x, y)) return; const d = D(x, y, gx, gy); if (d > dg - 0.03) return; const sc = d + K.eyes * eyes(p, x, y); if (sc < bs) { bs = sc; q = { x, y }; } });
        if (q) go(p, q.x, q.y); else go(p, clamp(p.x + (gx - p.x) * K.hop / dg, 0.03, 0.97), clamp(p.y + (gy - p.y) * K.hop / dg, 0.03, 0.97)); };
      const eyes = (p, x, y) => { if (!PB.LOS.on) return 0; const d = { x, y, team, moving: false, alive: true }; let n = 0; ps.forEach(o => { if (o.alive && o.team !== team && PB.canSee(o, d, X.bk)) n++; }); return n; };
      const rested = p => !p.moving && p.settled >= K.rest * rT;
      const drop = () => { const r = FL.run[team]; if (r >= 0) ps[r].fr = false; FL.run[team] = -1; };
      if (f.by >= 0 && ps[f.by].team === team) {                      // one of ours has it
        drop(); const c = ps[f.by]; if (!ai(c)) continue;
        if (FL.mode === 'ctf2') go(c, FL.base[team].x, FL.base[team].y);   // run it home
        else if (own > opp || opp <= 1 || t > X.ticks * K.go) { if (rested(c) || c.fhid === 0) { c.fhid = 2; hop(c, FL.base[1 - team].x, FL.base[1 - team].y); } }   // work it up the field
        else if (!c.fhid && !c.moving) { c.fhid = 1; hide(c); }       // even numbers: sit on it behind cover
      } else if (f.by >= 0) {                                        // they have it: the runner gets back behind something
        const r = FL.run[team]; if (r >= 0 && ai(ps[r]) && !ps[r].moving) hide(ps[r]); drop();
      } else {                                                       // it is there for the taking
        let r = FL.run[team]; if (r >= 0 && !ai(ps[r])) { drop(); r = -1; }
        if (r < 0) {
          const plan = (ps.find(p => p.alive && p.team === team) || {}).plan || 'hold';
          const want = own > opp || (FL.mode === 'ctf1' ? t >= (plan === 'hold' && X.bk.forts ? PB.FORT.send : K.after[plan]) * rT : t > X.ticks * K.late[plan]);
          if (want) { let bd = 99; ps.forEach((p, i) => { if (!ai(p) || p.carry != null) return; const d = D(p.x, p.y, f.x, f.y) + (FL.mode === 'ctf2' && p.role === 'B' ? 0.6 : 0); if (d < bd) { bd = d; r = i; } });
            if (r >= 0) { FL.run[team] = r; ps[r].fr = true; ps[r].settled = Math.max(ps[r].settled, K.rest * rT); } }
        }
        if (r >= 0 && rested(ps[r])) hop(ps[r], f.x, f.y);
      }
      if (FL.mode === 'ctf2') {                                       // our own flag is lying out there: the nearest of us fetches it
        const mine = FL.f[team];
        if (mine.by < 0 && !mine.home) { let w = -1, bd = 0.45; ps.forEach((p, i) => { if (!ai(p) || p.carry != null || p.fr) return; const d = D(p.x, p.y, mine.x, mine.y); if (d < bd) { bd = d; w = i; } }); if (w >= 0) { go(ps[w], mine.x, mine.y); ps[w].fret = true; } }
        else ps.forEach(p => { if (p.fret && p.team === team) { p.fret = false; if (ai(p) && !p.moving) hide(p); } });
      }
    }
  }

  // A, B: arrays of 3 stat objects {spd, acc, sta} in slot order Front, Mid, Back.
  // A point is built in three steps so a coach can stop it and make a call: pointInit, pointRun (as many times as
  // needed), pointEnd. simulatePoint runs all three straight through and is unchanged for everyone who makes no call.
  PB.pointInit = function (A, B, planA, planB, field, mode) {
    const ps = [], n = A.length, fmt = fmtOf(n), F = field || PB.FIELD0;
    for (let i = 0; i < n; i++) ps.push(makeSimPlayer(0, i, A[i], planA, fmt, F));
    for (let i = 0; i < n; i++) ps.push(makeSimPlayer(1, i, B[i], planB, fmt, F));
    const X0 = { ps, n, F, bk: PB.bunkers(F, n), ticks: Math.round(PB.MAX_TICKS * F.len), t: 0, winner: -1, reason: 'elim', done: false,
      frames: [{ pos: ps.map(p => [p.x, p.y]), alive: ps.map(() => true) }], shots: [], outs: [],
      C: { t: 0, gi: 0, hot: {}, field: F, cov: [0, 0], tw: [teamSkill(A, 'tw', fmt.roles), teamSkill(B, 'tw', fmt.roles)], com: [teamSkill(A, 'com', fmt.roles), teamSkill(B, 'com', fmt.roles)] } };
    if (fmt.k) X0.kx = fmt.k;   // a wider field (7 and 10 a side): distances across it count for more
    if (F.big) { X0.kx = F.big.w; X0.ky = F.big.l; X0.asp = PB.GEO.asp * F.big.l;
      // Off the break each player runs to the free cover nearest the spot his plan wants, at his own end.
      [0, 1].forEach(tm => { const used = [], D = (a, x, y) => Math.hypot((a.x - x) * X0.kx, (a.y - y) * X0.asp); ps.forEach(p => { if (p.team !== tm) return; let q = null, bd = 9; if (p.plan === 'hold' && X0.bk.forts) p.ty = tm ? Math.min(p.ty, 1 - PB.FORT.line) : Math.max(p.ty, PB.FORT.line);   // his Fronts stay home and guard the sides
       
        X0.bk.posts[tm].forEach(b => { if ((tm === 0 ? b.y < 0.505 : b.y > 0.495) || used.some(u => D(u, b.x, b.y) < (X0.bk.forts && inFort(X0.bk, b) ? 0.06 : 0.11))) return; const d = D(b, p.tx, p.ty) - (p.plan === 'hold' && X0.bk.forts && inFort(X0.bk, b) ? PB.FORT.pull : 0); if (d < bd) { bd = d; q = b; } });
        if (q) { used.push(q); p.tx = q.x; p.ty = q.y; } }); }); }
    if (PB.MODES[mode]) flagInit(X0, mode);
    return X0;
  };
  // Runs ticks until the point is decided, time runs out, or stop(X) says to pause after a tick. Returns true when paused.
  // One tick of a run on a big map: along his way round the cover. step is in lengths of the home field.
  function runBig(X, p, step) {
    if (!p.way || p.wx !== p.tx || p.wy !== p.ty) { p.way = bigRoute(X.bk, p.x, p.y, p.tx, p.ty); p.wx = p.tx; p.wy = p.ty; }
    let left = step * PB.GEO.asp;
    while (left > 0 && p.way.length) { const q = p.way[0], dx = q[0] - p.x, dy = q[1] - p.y, d = Math.hypot(dx * X.kx, dy * X.asp); if (d <= left) { p.x = q[0]; p.y = q[1]; left -= d; p.way.shift(); } else { p.x += dx / d * left; p.y += dy / d * left; left = 0; } }
    if (!p.way.length) { p.moving = false; p.way = null; }
  }
  // Nobody in sight on a big map: up to the next cover. Backs hang back and Mids stay home until the point is well on, so one man out does not open the whole side.
  function bigUp(X, s, t, rand) {
    const sg = s.team === 0 ? 1 : -1, late = t > X.ticks * 0.3 ? 1 : 0, lim = (s.role === 'B' ? 0.66 : s.role === 'M' ? 0.57 : 0.5) - late * 0.13, up = y => sg > 0 ? y : 1 - y; let best = null, bs = 1e9;
    stands(X.bk, sg).forEach(b => { const dy = up(s.y) - up(b.y); if (dy < 0.03 || up(b.y) < lim) return; const r = Math.hypot((b.x - s.x) * X.kx, (b.y - s.y) * X.asp); if (r > 0.42) return;
      if (X.ps.some(o => o.alive && o !== s && Math.hypot(((o.moving ? o.tx : o.x) - b.x) * X.kx, ((o.moving ? o.ty : o.y) - b.y) * X.asp) < 0.1)) return;
      const sc = Math.abs(r - 0.24) + rand() * 0.12; if (sc < bs) { bs = sc; best = b; } });
    if (best) { s.tx = best.x; s.ty = best.y; s.moving = true; s.settled = 0; }
  }
  // Is he inside a stronghold? Only the maps that have them (F.forts) ever say yes.
  const inFort = (B, p) => { const T = B && B.forts; if (!T) return null; for (let i = 0; i < T.length; i++) { const f = T[i]; if (Math.abs(p.x - f.x) < f.hw && Math.abs(p.y - f.y) < f.hh + 0.6 / B.L) return f; } return null; };
  // In front of it, where the walls and the slit face. From beside or behind, a stronghold is no help at all: that is how a flank beats it.
  const ahead = (B, f, s) => (f.end ? s.y - f.y : f.y - s.y) * B.L > Math.abs(s.x - f.x) * B.W * 0.55;
  // A hold team sits tight. If the other side takes the centre flag he still has to carry it past the strongholds to hang it, so they wait for him; but he wins the clock, so by `hunt` of it somebody has to go and get him.
  const sits = (X, p) => !X.fl || (X.fl.mode === 'ctf1' && !(X.fl.f[0].by >= 0 && X.ps[X.fl.f[0].by].team !== p.team && X.t > X.ticks * PB.FORT.hunt));
  PB.inFort = inFort;
  /* What a stronghold is worth. safe: paint from out in front on a man inside. stay: the share of the clock a hold team sits
     tight. inside, runner: point blank at the front, the chance of the man inside, who heard you coming, and of the man who ran at him. */
  PB.FORT = { pull: 0.5, line: 0.77, stay: 0.6, lead: 2, sally: 0.8, hunt: 0.3, send: 24, carry: 1.6, safe: 0.22, lane: 2.1, inside: 0.8, runner: 0.25, behind: 0.72 };
  // pull: how hard a hold team makes for one. line: nobody on a hold team sets up further forward. lead, sally: they come out two up, or this late in the clock. lane: paint from the slit on a man running in the open. behind: a man who got round the back, point blank. Centre flag: send: when a hold team sends its runner. hunt: the share of the clock after which they go and get a man who sits on it. carry: paint on him from a stronghold
  PB.pointRun = function (X, rand, stop) {
    const ps = X.ps, C = X.C, F = X.F, shots = X.shots, outs = X.outs;
    const count = t => ps.filter(p => p.alive && p.team === t).length, LOS = PB.LOS.on && !!X.bk;
    /* Real-time mode (the 3D game). X.rt = { m, T }: a tick is a short slice of real time, so each tick moves a player
       1/m as far, and everything counted in ticks (hit chances, the wait before a push, patience) is stretched by T.
       A player marked free moves himself: the engine never moves him or fires for him, and paint aimed at him is not
       decided here; the shot is handed back with its chance (ch) for the 3D game to fly as a real paintball.
       One player on EACH side may be free (two people playing each other). X.rt.quiet = 1: everyone runs, nobody shoots.
       Without X.rt none of this runs and a point is exactly as before. */
    const RT = X.rt || null, rm = RT ? RT.m : 1, rT = RT ? RT.T : 1;
    const kx = X.kx || 1, asp = X.asp || PB.GEO.asp, rv = (RT && RT.v) || 1;   // kx: how much wider than a 5-player field. rv: the 3D game's running speed for this field
    while (X.t < X.ticks && X.winner < 0) {
      const t = ++X.t;
      for (const p of ps) {
        if (!p.alive) continue;
        if (p.free) { if (p.moving) p.settled = 0; else p.settled++; }
        else if (p.moving) {
          if (X.bk.big) { runBig(X, p, (0.032 + 0.036 * p.st.spd / 99) * (F.wx === 'rain' ? PB.mudPace(p.st.spd, p.st.grip) : 1) / rm); if (!p.moving) p.settled = 0; continue; }
          const dx = p.tx - p.x, dy = p.ty - p.y, dist = Math.hypot(dx * kx, dy);
          const mud = F.wx === 'rain' ? PB.mudPace(p.st.spd, p.st.grip) : 1;   // in the mud a slow player bogs down much more than a fast one
          const step = (0.032 + 0.036 * p.st.spd / 99) * mud / F.len / rm * rv;   // a longer field is a longer run
          if (dist <= step) { p.x = p.tx; p.y = p.ty; p.moving = false; }
          else { p.x += dx / dist * step; p.y += dy / dist * step; }
        } else p.settled++;
        if (p.you) p.outT = p.out && !p.moving ? (p.outT || 0) + 1 : 0;
        // Paint: an empty hopper is refilled from a pod, but only while he is tucked in, and it takes a moment.
        if (p.you && p.balls != null) {
          if (p.reload > 0) { if (!p.out && !p.moving && --p.reload === 0) p.balls = PB.YOU.hopper; }
          else if (p.balls === 0 && p.pods > 0 && !p.out && !p.moving) { p.pods--; p.reload = PB.YOU.reload; }
        }
      }
      if (X.horn) hornTick(X, t, rT, kx);
      if (X.fl) { flagTick(X, t); if (X.winner >= 0) { X.frames.push({ pos: ps.map(p => [p.x, p.y]), alive: ps.map(p => p.alive), fl: X.fl.f.map(f => [f.x, f.y, f.by]) }); break; } }
      // The push. A point has three beats: the breakout (everyone sprints to a bunker while the back men shoot lanes),
      // the standoff (snap shooting round the edges), and the push: once a side is up a body, or the clock is running
      // down, one player leaves his bunker and runs a man down, to shoot him point blank from beside his own bunker.
      // A runner whose man is out does not stand in the open: he ducks behind the nearest bunker.
      if (LOS && PB.PUSH.on) ps.forEach(p => { if (!p.alive || p.mark == null || ps[p.mark].alive || p.moving) return; p.mark = null;
        const sg = p.team === 0 ? 1 : -1; let q = null, bd = 9; stands(X.bk, sg).forEach(b => { const d = Math.hypot((b.x - p.x) * kx, (b.y - p.y) * asp); if (d < bd) { bd = d; q = b; } });
        if (q) { p.tx = q.x; p.ty = clamp(q.y + sg * behind(X.bk), 0.03, 0.97); p.moving = true; p.settled = 0; } });
      if (LOS && PB.PUSH.on) for (let team = 0; team < 2; team++) {
        const own = count(team), opp = count(1 - team); if (!own || !opp) continue;
        const late = t > X.ticks * PB.PUSH.late, up = own > opp;
        if (!(up || late) || t < PB.PUSH.after * rT) continue;
        if (X.bk.forts && own < opp + PB.FORT.lead && t < X.ticks * PB.FORT.sally && ps.some(p => p.alive && p.team === team && p.plan === 'hold' && sits(X, p))) continue;   // a hold team with a stronghold does not come out to chase one man: two up, or the clock nearly gone
        if (ps.some(p => p.alive && p.team === team && p.mark != null && ps[p.mark].alive)) continue;   // one runner at a time
        if (X.pushAt && X.pushAt[team] && t - X.pushAt[team] < PB.PUSH.gap * rT) continue;
        let best = null, bd = 9, mark = -1;
        ps.forEach(p => { if (!p.alive || p.team !== team || p.moving || p.dug || p.you || p.job || p.settled < 2 || p.fr || p.carry != null) return;
          ps.forEach((q, qi) => { if (!q.alive || q.team === team) return; const d = Math.hypot((q.x - p.x) * kx, (q.y - p.y) * asp); if (d < bd) { bd = d; best = p; mark = qi; } }); });
        if (!best) continue;
        const q = ps[mark], side = best.x <= q.x ? -1 : 1;
        best.mark = mark; best.tx = clamp(q.x + side * PB.PUSH.beside / kx, 0.04, 0.96); best.ty = q.y; best.moving = true; best.settled = 0; best.blind = 0;
        (X.pushAt = X.pushAt || [0, 0])[team] = t; (X.moves = X.moves || []).push({ t, who: ps.indexOf(best), on: mark });
      }
      // Real time only: a runner whose man has moved keeps after him.
      if (RT && LOS) ps.forEach(p => { if (!p.alive || p.mark == null || p.moving) return; const q = ps[p.mark]; if (!q.alive) return;
        if (Math.hypot((q.x - p.x) * kx, (q.y - p.y) * asp) > PB.PUSH.near * 0.8) { p.tx = clamp(q.x + (p.x <= q.x ? -1 : 1) * PB.PUSH.beside / kx, 0.04, 0.96); p.ty = q.y; p.moving = true; p.settled = 0; } });
      /* Real time only: the flank. When the player someone controls keeps to cover the other side cannot shoot into,
         one of them works round: bunker to bunker, a run at a time, to a spot that does have a line on him. Only teams
         whose skill says so (X.rt.sk[team].flank: how long he must keep to cover first, and the wait between tries), so easy levels never do it, and
         none of it runs in the manager's own matches. */
      if (RT && LOS && RT.sk) for (let team = 0; team < 2; team++) {
        const k = RT.sk[team]; if (!k || !k.flank) continue;
        const fr = ps.find(p => p.free && p.alive && p.team !== team); if (!fr) continue;
        const FL = PB.FLANK, st = (X.flank || (X.flank = [{ hid: 0, at: 0, who: -1 }, { hid: 0, at: 0, who: -1 }]))[team];
        // How long he has been working from cover: a tick nobody can see him adds one, a tick somebody can takes one off.
        // So a player who only pops out for quick snap shots is still flanked, and one standing in the open is just shot.
        const seen = ps.some(s => s.alive && s.team === team && !s.free && PB.canSee(s, fr, X.bk));
        // They go for where they last SAW him, not where he is: seen now, or at the break (everyone watches the break). Move while nobody can see you and the flank arrives at an empty bunker.
        if (seen || st.lx == null) { st.lx = fr.x; st.ly = fr.y; }
        const was = { x: st.lx, y: st.ly, team: fr.team, moving: false, alive: true };
        st.hid = seen ? Math.max(0, st.hid - 1) : Math.min(st.hid + 1, k.flank * rT * 2);
        let p = st.who >= 0 ? ps[st.who] : null;
        if (p && (!p.alive || p.mark != null || p.dug)) { p = null; st.who = -1; st.at = t; }       // tagged, or sent to do something else
        if (p) {
          if (p.moving) continue;                                                                    // on his way
          if (PB.canSee(p, fr, X.bk)) { st.who = -1; st.at = t; st.hid = 0; continue; }              // he has the line: job done
          if (PB.canSee(p, was, X.bk)) { st.who = -1; st.at = t; continue; }                         // he has the line on where the man was, and the man has gone: stop and look again later
          if (p.settled < FL.rest * rT) continue;                                                    // catching his breath between runs
        } else {
          if (st.hid < k.flank * rT || t < FL.after * rT || (st.at && t - st.at < k.flank * rT)) continue;   // a patient team (a big flank number) waits longer, and longer between tries
          if (ps.some(q => q.alive && q.team === team && !q.free && (q.moving || (q.mark != null && ps[q.mark].alive)))) continue;   // one mover at a time
        }
        const FD = (ax, ay, bx, by) => Math.hypot((ax - bx) * kx, (ay - by) * asp), dir = team === 0 ? 1 : -1;
        // Where this player could stand: his side of any bunker nobody is at (or running to), and not on top of one of them.
        const spots = q => { const out = []; stands(X.bk, dir).forEach(b => { const x = b.x, y = clamp(b.y + dir * behind(X.bk), 0.03, 0.97);
          if (X.bk.some(c => Math.abs(x - c.x) < c.hw + 0.006 && Math.abs(y - c.y) < c.hh + 0.006)) return;   // that spot is inside something solid (the next bunker along, or one against the back line)
          if (ps.some(o => o.alive && o !== q && (FD(o.x, o.y, x, y) < (o.team === team ? 0.05 : FL.clear) || (o.moving && o.team === team && FD(o.tx, o.ty, x, y) < 0.05)))) return;
          out.push({ x, y }); }); return out; };
        // How many of the other side, besides the man he is after, could shoot at someone standing there: a spot half their team covers is a bad one.
        const eyes = (s, him) => { const d = { x: s.x, y: s.y, team, moving: false }; let n = 0; ps.forEach(o => { if (o.alive && o.team !== team && (him || o !== fr) && PB.canSee(o, d, X.bk)) n++; }); return n; };
        let best = null, bs = 1e9;
        (p ? [p] : ps.filter(q => q.alive && q.team === team && !q.free && !q.you && !q.dug && !q.job && q.mark == null && q.settled >= 2 && !q.fr && q.carry == null)).forEach(q => spots(q).forEach(s => {
          const reach = FD(q.x, q.y, s.x, s.y); if (reach < 0.04 || reach > FL.far) return;         // he is there already, or it is the far end of the field
          if (!PB.canSee({ x: s.x, y: s.y, team, moving: false }, was, X.bk)) return;
          const n = eyes(s); if (n > FL.max) return;                                                // too many of them cover it: that is not a flank, it is a way to get shot
          const sc = reach + FD(was.x, was.y, s.x, s.y) * 0.5 + FL.eyes * n; if (sc < bs) { bs = sc; best = { q, s, reach }; } }));
        st.at = t;                                                                                   // looked, found or not: wait before the next look
        if (!best) { st.who = -1; continue; }
        let hop = best.s;
        if (best.reach > FL.hop) {                                                                   // too far for one run: the bunker within a run that gets him closest
          let h = null, hd = 1e9;
          spots(best.q).forEach(s => { const r = FD(best.q.x, best.q.y, s.x, s.y); if (r < 0.04 || r > FL.hop) return; const d = FD(s.x, s.y, best.s.x, best.s.y); if (d > best.reach - 0.05) return;   // every run has to get him nearer
            const sc = d + FL.eyes * eyes(s, true); if (sc < hd) { hd = sc; h = s; } });   // on the way round he keeps out of the man's own sight too
          if (!h) { st.who = -1; continue; }
          hop = h;
        }
        const q = best.q, first = st.who < 0; q.tx = hop.x; q.ty = hop.y; q.moving = true; q.settled = 0; st.who = ps.indexOf(q);
        (X.moves = X.moves || []).push({ t, who: st.who, on: ps.indexOf(fr), flank: 1, first, last: hop === best.s });
      }
      if (RT && RT.mix && LOS) mixTick(X, t, rT, rand);
      C.t = RT ? t / rT : t; C.hot = {};
      const order = ps.map((_, i) => i);
      for (let i = order.length - 1; i > 0; i--) {
        const j = Math.floor(rand() * (i + 1)); const tmp = order[i]; order[i] = order[j]; order[j] = tmp;
      }
      // The player someone has taken over (if any). While he runs, any opponent a teammate has a line on is being shot at: cover.
      const leads = [0, 1].map(tm => ps.find(p => p.you && p.alive && p.team === tm) || null);
      if (leads[0] || leads[1]) ps.forEach(e => { e.cvd = false; });
      for (const lead of leads) if (lead) { let any = false; ps.forEach(e => { if (!lead.moving || !e.alive || e.team === lead.team) return; e.cvd = ps.some(m => m.alive && m !== lead && m.team === lead.team && PB.canSee(m, e, X.bk)); any = any || e.cvd; });
        if (any && !lead.covTold) { lead.covTold = true; (X.notes = X.notes || []).push({ t, k: 'cover' }); } if (!lead.moving) lead.covTold = false; }
      /* Real-time skill (X.rt.sk = one entry per team: { react, out: [a, b], in: [a, b] }, all in ticks).
         A settled computer player snap-shoots: out for a moment, then tucked in for a moment, and he fires only while out.
         And nobody fires at a free-moving player the instant he appears: he has to stay in a shooter's sight for that
         shooter's reaction time first. s.sawF counts those ticks; s.sawO is which edge the shooter sees him from. */
      if (RT && RT.sk) {
        const frs = [1, 0].map(tm => ps.find(p => p.free && p.alive && p.team === tm) || null);   // the free player each side is up against
        ps.forEach(s => { if (!s.alive || s.free) return; const k = RT.sk[s.team], fr = frs[s.team];
          if (s.moving) { s.pkOut = true; s.pkEnd = null; }
          else if (s.pkEnd == null || t >= s.pkEnd) { s.pkOut = s.pkEnd == null ? true : !s.pkOut; const r = s.pkOut ? k.out : k.in; let w = r[0] + Math.floor(rand() * (r[1] - r[0] + 1));
            if (RT.mix && s.nerve) { const q = rand(); w = Math.max(1, Math.round(w * s.nerve[s.pkOut ? 0 : 1] * (q < 0.2 ? 0.35 : q > 0.88 ? 1.7 : 1))); }   // no steady beat: a quick double look, or a long wait
            s.pkEnd = t + w; }
          if (fr) { const sv = LOS ? PB.canSee(s, fr, X.bk) : [0, 0]; s.sawF = sv ? (s.sawF || 0) + 1 : 0; s.sawO = sv ? sv[0] : 0; }
          if (RT.mix && RT.mix[s.team] && LOS) mixBeside(X, t, rand, s, ps.indexOf(s), fr, RT.mix[s.team], k.react); });
        // A shout: the first of them to get a good look at the free player tells the rest, and for a few seconds they are quicker onto him.
        if (RT.mix) for (let tm = 0; tm < 2; tm++) { const k = RT.mix[tm], fr = frs[tm]; if (!k || !fr) continue; const T = X.told || (X.told = [0, 0]), A = X.askAt || (X.askAt = [0, 0]);
          const deep = tm === 1 ? fr.y < 0.48 : fr.y > 0.52;                                // he has crossed the 50: whoever sees him shouts, and the ones not pinned down come out to meet him
          if (deep && t >= T[tm] && t >= (X.pushed || (X.pushed = [0, 0]))[tm] && ps.some(s => s.alive && s.team === tm && !s.free && s.sawF > 0)) { X.pushed[tm] = t + Math.round(2 * rT);
            if (rand() < 0.25 + 0.75 * k.talk) { T[tm] = t + Math.round(2 * rT); ps.forEach(o => { if (o.alive && o.team === tm && !o.free && !o.moving && !(o.pin > t)) { o.pkOut = true; o.pkEnd = t + PB.MIX.hold; } }); (X.talk = X.talk || []).push({ t, k: 'push', who: ps.findIndex(s => s.alive && s.team === tm && s.sawF > 0) }); continue; } }
          if (t < T[tm] || t < A[tm] || count(tm) < 2) continue; const i = ps.findIndex(s => s.alive && s.team === tm && !s.free && s.sawF === RT.sk[tm].react + 1); if (i < 0) continue;
          A[tm] = t + Math.round(1.2 * rT); if (rand() < k.talk) { T[tm] = t + Math.round(1.5 * rT); (X.talk = X.talk || []).push({ t, k: 'see', who: i }); } }
      }
      for (const si of order) {
        const s = ps[si];
        if (!s.alive || (RT && RT.quiet)) continue;
        if (RT && RT.sk && !s.free && s.pkOut === false) continue;   // tucked in between snap shots
        if (s.you && (s.aim == null || (!s.out && !s.moving) || s.balls === 0)) continue;   // he shoots only when you say so, and never from tucked in
        const targets = [];
        let total = 0, blocked = -1;
        for (let gi = 0; gi < ps.length; gi++) {
          const g = ps[gi];
          if (!g.alive || g.team === s.team || (s.you && gi !== s.aim)) continue;
          const see = LOS ? PB.canSee(s, g, X.bk) : [0, 0];
          if (see && g.free && RT && RT.sk && (s.sawF || 0) <= (X.told && t < X.told[s.team] ? Math.max(1, RT.sk[s.team].react - 2) : RT.sk[s.team].react)) continue;   // he has seen him, but is not on him yet
          if (!see) { if (blocked < 0 || rand() < 0.5) blocked = gi; continue; }
          let w = 1;
          if (g.moving) w += 1.5;
          const lead = leads[s.team]; if (lead && lead !== s && lead.aim === gi && (lead.out || lead.moving)) w += PB.YOU.focus;   // teammates go after the man you are shooting at
          if (s.mark === gi) w += 4;                                   // the man he is running down
          if (X.horn && (g.job === 'defuse' || gi === X.horn.who)) w += PB.HORN.focus;   // Horn Run: the man on the box, or with it, comes first
          if (g.carry != null) w += PB.FLAG.w;                         // the man with the flag
          if (LOS && Math.hypot((s.x - g.x) * kx, (s.y - g.y) * asp) < PB.PUSH.near) w += 8;   // someone right on top of him comes first
          if (g.lane === s.lane) w += 1;
          if (!s.moving && Math.abs(s.x - g.x) > 0.15 && Math.abs(s.y - g.y) < 0.3) w += 1.5;
          w = Math.pow(w, clamp(1 + (C.com[s.team] - 50) / PB.TUNE.comAim, 0.4, 2));   // Communication: the right target gets picked more often
          targets.push([gi, w, see]); total += w;
        }
        if (!targets.length) {
          if (!LOS) break;
          // Nobody in sight. He may put paint on a bunker to keep heads down, and if it stays that way he moves up.
          if (blocked >= 0 && rand() < PB.LOS.suppress) { const sp = PB.spots(s, X.bk), tx = ps[blocked].x - s.x, o = sp.length > 1 ? (Math.abs(sp[0] - tx) < Math.abs(sp[1] - tx) ? sp[0] : sp[1]) : 0; shots.push(o ? { t, from: si, to: blocked, hit: false, blk: 1, o } : { t, from: si, to: blocked, hit: false, blk: 1 }); if (s.you && s.balls > 0) s.balls--; }
          if (s.plan === 'hold' && X.bk && X.bk.forts && !X.horn && t < X.ticks * PB.FORT.stay && sits(X, s)) continue;   // he has what he came for: let them cross the open ground
          if (!s.moving && !s.dug && !s.you && !s.job && !(X.fl && (s.fr || s.carry != null || (X.fl.mode === 'ctf2' && s.role === 'B')))) { s.blind = (s.blind || 0) + 1;
            if (X.bk && X.bk.big) { if (s.blind >= (PB.LOS.patience[s.plan] || 3) * rT) { bigUp(X, s, t, rand); s.blind = 0; } }
            else if (s.blind >= (PB.LOS.patience[s.plan] || 3) * rT) { const lim = s.team === 0 ? 0.5 - 0.07 : 0.5 + 0.07;
              const ny = s.team === 0 ? Math.max(lim, s.y - PB.LOS.step) : Math.min(lim, s.y + PB.LOS.step);
              if (Math.abs(ny - s.y) > 0.01) { s.ty = ny; s.tx = s.x; s.moving = true; s.settled = 0; } s.blind = 0; } }
          continue;
        }
        s.blind = 0;
        let r = rand() * total, gi = targets[0][0];
        let lean = targets[0][2];
        for (const [idx, w, sv] of targets) { r -= w; if (r <= 0) { gi = idx; lean = sv; break; } }
        const g = ps[gi];
        C.gi = s.team + ':' + gi;
        // Point blank. Nobody stands two steps apart trading paint: the man who ran him down almost always gets the tag,
        // and if the defender shoots first he has an even chance to catch the runner. It is over in a moment.
        const near = LOS && Math.hypot((s.x - g.x) * kx, (s.y - g.y) * asp) < PB.PUSH.near;
        const base = hitChance(s, g, count(s.team), count(g.team), C) * (LOS ? PB.LOS.k : 1) / rT * (kx > 1 ? clamp(1.5 - Math.abs(s.x - g.x) * kx * 0.75, 0.25, 1) : 1);   // on a wide field a shot right across it is a long one
        let pHit = near ? (s.mark === gi && !s.moving ? PB.PUSH.tag : Math.max(base, s.plan === 'rush' ? PB.PUSH.rush : PB.PUSH.back)) : Math.min(0.85, base);   // a rush team lives up close and wins more of these
        if (X.bk && X.bk.forts) { const a = inFort(X.bk, s), b = inFort(X.bk, g); if (b && a !== b) { if (ahead(X.bk, b, s)) pHit = near ? Math.min(pHit, PB.FORT.runner) : pHit * PB.FORT.safe; else if (near) pHit = Math.max(pHit, PB.FORT.behind); } else if (a && !b) pHit = near ? Math.max(pHit, PB.FORT.inside) : g.moving ? pHit * PB.FORT.lane : pHit; if (b !== a && g.carry != null && s.plan === 'hold') pHit = Math.min(0.85, pHit * PB.FORT.carry); }
        if (RT && near) pHit = 1 - Math.pow(1 - pHit, 1 / rm);
        if (X.horn && !near) pHit = Math.min(0.85, pHit * (g.job === 'defuse' ? PB.HORN.open : gi === X.horn.who ? PB.HORN.load : 1));   // Horn Run: the man on the box stands in the open, and the man with it has his hands full
        const hit = g.free ? false : rand() < pHit;
        C.hot[C.gi] = 1;
        shots.push(LOS && (lean[0] || lean[1]) ? { t, from: si, to: gi, hit, o: lean[0], p: lean[1] } : { t, from: si, to: gi, hit });
        if (g.free) shots[shots.length - 1].ch = pHit;
        if (s.you && s.balls > 0) s.balls--;
        if (hit) { g.alive = false; outs.push({ t, who: gi, by: si }); if (g.cover) C.cov[g.team]--; if (X.fl) flagDrop(X, gi); }
      }
      X.frames.push(X.fl ? { pos: ps.map(p => [p.x, p.y]), alive: ps.map(p => p.alive), fl: X.fl.f.map(f => f.by >= 0 ? [ps[f.by].x, ps[f.by].y, f.by] : [f.x, f.y, -1]) } : { pos: ps.map(p => [p.x, p.y]), alive: ps.map(p => p.alive) });
      const a = count(0), b = count(1);
      if (X.winner < 0 && (a === 0 || b === 0) && !hornHolds(X, a > 0 ? 0 : 1)) X.winner = a > 0 ? 0 : 1;
      else if (X.winner < 0 && stop && stop(X)) return true;
    }
    return false;
  };
  // Paint landing close makes a computer player duck back in for a while (real-time mode).
  PB.suppress = function (X, who, ticks) { const s = X.ps[who]; if (!s || !s.alive || s.free || s.moving) return false; s.pkOut = false; s.pkEnd = s.pin = X.t + ticks; return true; };
  // A person takes over a computer player in the middle of a point (the 3D game): he drops whatever the engine had him doing.
  PB.takeOver = function (X, who) {
    const p = X.ps[who]; if (!p || !p.alive) return false;
    if (X.flank) { const a = X.flank[p.team], b = X.flank[1 - p.team]; if (a.who === who) a.who = -1; b.hid = 0; b.lx = null; }
    if (X.fl && X.fl.run && X.fl.run[p.team] === who) X.fl.run[p.team] = -1;
    Object.assign(p, { you: true, free: true, moving: false, settled: 0, mark: null, job: null, fr: false, fret: false, dug: false });
    X.ps.forEach(o => { if (o.team !== p.team) o.sawF = 0; });   // nobody is on him yet
    return true;
  };
  // Someone outside the engine (the 3D game's paintballs) tagged a player.
  PB.tagOut = function (X, who, by) {
    const g = X.ps[who]; if (!g || !g.alive || X.winner >= 0) return false;
    g.alive = false; X.outs.push({ t: X.t, who, by }); if (g.cover) X.C.cov[g.team]--; if (X.fl) flagDrop(X, who);
    const a = X.ps.filter(p => p.alive && p.team === 0).length, b = X.ps.filter(p => p.alive && p.team === 1).length;
    if ((a === 0 || b === 0) && !hornHolds(X, a > 0 ? 0 : 1)) X.winner = a > 0 ? 0 : 1;
    return true;
  };
  PB.pointEnd = function (X, rand) {
    const ps = X.ps, count = t => ps.filter(p => p.alive && p.team === t).length;
    if (X.winner < 0) {
      X.reason = 'time';
      const a = count(0), b = count(1), has = t => !!X.fl && X.fl.f.some(f => f.by >= 0 && ps[f.by].team === t);
      if (X.horn) X.winner = X.horn.def;   // Horn Run: the clock is the defenders' friend
      else if (has(0) !== has(1)) { X.winner = has(0) ? 0 : 1; X.reason = 'held'; }
      else if (a !== b) X.winner = a > b ? 0 : 1;
      else {
        const pow = t => ps.filter(p => p.alive && p.team === t).reduce((s, p) => s + p.st.acc + p.st.sta, 0);
        X.winner = pow(0) + rand() * 60 >= pow(1) + rand() * 60 ? 0 : 1;
      }
    }
    X.done = true;
    const res = { winner: X.winner, reason: X.reason, frames: X.frames, shots: X.shots, outs: X.outs, moves: X.moves || [], left: [count(0), count(1)] };
    if (X.fl) { res.mode = X.fl.mode; res.flags = X.fl.log; res.base = X.fl.base; }
    return res;
  };

  /* ---------- Horn Run ----------
     A side game on any field. One team attacks: it carries the horn box to the target (a bunker in the defenders'
     half), and standing there sets it. Once set, the horn sounds when the fuse runs out unless a defender stands on the
     box long enough to shut it off. Attack wins by the horn or by tagging everyone out; defence wins by tagging everyone
     out before the box is set, by shutting it off, or on the clock. A tagged carrier drops the box where he stood and
     any teammate who walks over it takes it. Nobody presses anything: standing in the right place is the whole control.
     PB.hornInit(X, att) switches it on for one point; without it a point is exactly as before. Times are in the
     engine's own ticks and stretch in real time like everything else. */
  PB.HORN = { plant: 1.2, fuse: 6, defuse: 2.2, clock: 36, zone: 0.1, pick: 0.055, touch: 0.07, wait: 4, rest: 1.5, hop: 0.42, rush: 0.55, focus: 5, open: 5, load: 2, size: 5, toWin: 3,
    big: { fuse: 0.9, defuse: 1.25, at: 0.4 } };   // on the big maps: fuse and shut-off times, and how near the middle the target stands (attack wins about 44 in 100 there, 36 on the old ones)
  PB.hornInit = function (X, att) {
    att = att ? 1 : 0; const def = 1 - att, kx = X.kx || 1, asp = X.asp || PB.GEO.asp, dir = att === 0 ? 1 : -1, at = X.ky ? PB.HORN.big.at : 0.3, ty = def === 1 ? at : 1 - at;
    const FD = (ax, ay, bx, by) => Math.hypot((ax - bx) * kx, (ay - by) * asp);
    let b = null, bd = 0.3; (X.bk || []).forEach(q => { const d = FD(q.x, q.y, 0.5, ty); if (d < bd) { bd = d; b = q; } });
    const zone = b ? { x: b.x, y: b.y, r: Math.max(PB.HORN.zone, Math.hypot(b.hw * kx, b.hh * asp) + 0.075) } : { x: 0.5, y: ty, r: PB.HORN.zone };
    const spot = b ? { x: b.x, y: clamp(b.y + dir * (b.hh + 0.03), 0.03, 0.97) } : { x: zone.x, y: zone.y };
    let who = X.ps.findIndex(p => p.team === att && !p.you && !p.free && p.role === 'M'); if (who < 0) who = X.ps.findIndex(p => p.team === att && !p.you && !p.free);
    if (who < 0) who = X.ps.findIndex(p => p.team === att);
    X.ticks = Math.round(PB.HORN.clock * (X.ky || 1) * ((X.rt && X.rt.T) || 1));
    X.horn = { att, def, zone, spot, who, bx: X.ps[who].x, by: X.ps[who].y, plant: 0, armed: false, at: 0, defuse: 0, ev: [{ t: 0, k: 'pick', who }] };
    return X.horn;
  };
  // Once the box is set, tagging out the last attacker does not end the point: the defenders still have to shut it off.
  const hornHolds = (X, winner) => !!(X.horn && X.horn.armed && winner === X.horn.def);
  // How the point stands, for whoever draws it: 0 to 1 each.
  PB.hornState = function (X) {
    const h = X.horn; if (!h) return null; const rT = (X.rt && X.rt.T) || 1, H = PB.HORN;
    return { armed: h.armed, who: h.who, x: h.bx, y: h.by, plant: clamp(h.plant / Math.ceil(H.plant * rT), 0, 1), defuse: clamp(h.defuse / Math.ceil(H.defuse * (X.ky ? H.big.defuse : 1) * rT), 0, 1),
      fuse: h.armed ? clamp(1 - (X.t - h.at) / Math.ceil(H.fuse * (X.ky ? H.big.fuse : 1) * rT), 0, 1) : 1, clock: h.armed ? 0 : clamp(1 - X.t / X.ticks, 0, 1) };
  };
  function hornTick(X, t, rT, kx) {
    const h = X.horn, ps = X.ps, H = PB.HORN, asp = X.asp || PB.GEO.asp, FD = (ax, ay, bx, by) => Math.hypot((ax - bx) * kx, (ay - by) * asp);
    const go = (p, x, y) => { if (p.moving && p.gx === x && p.gy === y) return; p.gx = x; p.gy = y; p.tx = x; p.ty = y; p.moving = true; p.settled = 0; p.mark = null; };
    const nearest = (team, x, y) => { let q = null, bd = 9; ps.forEach(p => { if (!p.alive || p.team !== team || p.free || p.you || p.dug) return; const d = FD(p.x, p.y, x, y); if (d < bd) { bd = d; q = p; } }); return q; };
    ps.forEach(p => { p.job = null; });
    if (!h.armed) {
      let c = h.who >= 0 ? ps[h.who] : null;
      if (c && !c.alive) { h.bx = c.x; h.by = c.y; h.who = -1; h.plant = 0; h.ev.push({ t, k: 'drop', who: ps.indexOf(c) }); c = null; }
      if (!c) {   // on the ground: the first attacker to reach it takes it, and one computer attacker goes for it
        let bd = H.pick; ps.forEach((p, i) => { if (!p.alive || p.team !== h.att) return; const d = FD(p.x, p.y, h.bx, h.by); if (d < bd) { bd = d; h.who = i; } });
        if (h.who >= 0) { c = ps[h.who]; h.ev.push({ t, k: 'pick', who: h.who }); }
        else { const q = nearest(h.att, h.bx, h.by); if (q) { q.job = 'fetch'; go(q, h.bx, h.by); } }
      }
      if (c) {
        h.bx = c.x; h.by = c.y;
        const inZone = FD(c.x, c.y, h.zone.x, h.zone.y) <= h.zone.r;
        h.plant = inZone ? h.plant + 1 : Math.max(0, h.plant - 1);
        if (h.plant >= Math.ceil(H.plant * rT)) { h.armed = true; h.at = t; h.who = -1; X.ticks = Math.max(X.ticks, t + Math.ceil(H.fuse * (X.ky ? H.big.fuse : 1) * rT) + 2); h.ev.push({ t, k: 'set', who: ps.indexOf(c) }); return; }
        if (!c.free && !c.you) { c.job = 'carry';
          // Bunker to bunker up the field, a run at a time, then the last run to the target. Late on he just goes.
          if (!c.moving && !inZone && t >= H.wait * rT && (c.settled >= H.rest * rT || c.gx == null)) {
            const dir = h.att === 0 ? 1 : -1, left = FD(c.x, c.y, h.spot.x, h.spot.y); let best = null, bs = 1e9;
            if (left > H.hop && t < X.ticks * H.rush) stands(X.bk || [], dir).forEach(b => { const x = b.x, y = clamp(b.y + dir * behind(X.bk), 0.03, 0.97), r = FD(c.x, c.y, x, y), d = FD(x, y, h.spot.x, h.spot.y);
              if (r < 0.04 || r > H.hop || d > left - 0.05) return;
              if (X.bk.some(q => Math.abs(x - q.x) < q.hw + 0.006 && Math.abs(y - q.y) < q.hh + 0.006)) return;
              if (ps.some(o => o.alive && o !== c && FD(o.x, o.y, x, y) < (o.team === h.att ? 0.05 : 0.12))) return;
              let eyes = 0; const at = { x, y, team: h.att, moving: false }; ps.forEach(o => { if (o.alive && o.team === h.def && PB.canSee(o, at, X.bk)) eyes++; });
              const sc = d + 0.12 * eyes; if (sc < bs) { bs = sc; best = { x, y }; } });
            best = best || h.spot; go(c, best.x, best.y);
          }
        }
      }
    } else {
      if (t - h.at >= Math.ceil(H.fuse * (X.ky ? H.big.fuse : 1) * rT)) { X.winner = h.att; X.reason = 'horn'; h.ev.push({ t, k: 'horn' }); return; }
      const on = ps.some(p => p.alive && p.team === h.def && FD(p.x, p.y, h.bx, h.by) <= H.touch);
      h.defuse = on ? h.defuse + 1 : Math.max(0, h.defuse - 1);
      if (h.defuse >= Math.ceil(H.defuse * (X.ky ? H.big.defuse : 1) * rT)) { X.winner = h.def; X.reason = 'defuse'; h.ev.push({ t, k: 'off' }); return; }
      const q = nearest(h.def, h.bx, h.by); if (q) { q.job = 'defuse'; if (FD(q.x, q.y, h.bx, h.by) > H.touch * 0.5) go(q, h.bx, h.by); }
    }
  }
  // One whole point of Horn Run, start to finish (the manager's own kind of point; the 3D game drives it tick by tick instead).
  PB.hornPoint = function (A, B, planA, planB, rand, field, att) {
    const X = PB.pointInit(A, B, planA, planB, field); PB.hornInit(X, att);
    PB.pointRun(X, rand); const r = PB.pointEnd(X, rand); r.horn = X.horn; return r;
  };
  // A, B: arrays of 3 stat objects {spd, acc, sta} in slot order Front, Mid, Back.
  PB.simulatePoint = function (A, B, planA, planB, rand, field, paintA, mode) {
    const X = PB.pointInit(A, B, planA, planB, field, mode); if (paintA) X.C.paint = [paintA, 1];
    PB.pointRun(X, rand);
    return PB.pointEnd(X, rand);
  };
  // A coach's call in the middle of a point: one player, one order. Whether he hears it depends on the team's
  // Communication. push: break cover and run up the field. hold: dig in where he is. cover: lay down fire so
  // teammates are harder to hit.
  PB.CALL = { push: { name: 'Push', does: 'Runs up the field for a close shot. Exposed while he runs.' }, hold: { name: 'Hold', does: 'Digs in. Much harder to hit, but his own aim drops.' }, cover: { name: 'Cover', does: 'Lays down fire. Teammates are harder to hit; his own aim drops.' } };
  PB.CALL_TUNE = { push: 0.2, pushAim: 1.5, dug: 0.7, dugAim: 0.85, cover: 0.72, coverAim: 0.93 };
  PB.hearOdds = () => 1;   // a call is always heard: an order that is ignored half the time is not coaching
  PB.pointOrder = function (X, team, slot, kind, rand) {
    const p = X.ps[team * X.n + slot];
    if (!p || !p.alive || !PB.CALL[kind]) return { ok: false, dead: true };
    if (rand() >= PB.hearOdds(X.C.com[team])) return { ok: false };
    if (p.cover) { p.cover = false; X.C.cov[team]--; }
    p.dug = false; p.pushed = false;
    if (kind === 'push') { p.ty = clamp(p.ty + (team === 0 ? -1 : 1) * PB.CALL_TUNE.push, 0.05, 0.95); p.moving = true; p.settled = 0; p.pushed = true; }
    else if (kind === 'hold') { p.tx = p.x; p.ty = p.y; p.moving = false; p.dug = true; }
    else { p.cover = true; X.C.cov[team]++; }
    return { ok: true };
  };

  /* Paint. Three grades, bought by the case and used up ball by ball. Practice paint is free and never runs out, so a
     broke team can always play. hit = how often a shot counts in the sim; the rest is the 3D game: how far a ball
     wanders, how often one breaks in the marker (chop) and how often one hits and does not break (bounce). */
  PB.PAINT_CASE = 2000; PB.PAINT_BURST = 5;      // a computer player's shot is a short burst of this many balls
  PB.PAINT = {
    prac: { n: 'Practice', price: 0, hit: 0.86, wob: 1.35, chop: 0.05, bounce: 0.15, says: 'Flies wide, bounces, breaks in the marker' },
    std: { n: 'Standard', price: 120, hit: 0.98, wob: 1, chop: 0.01, bounce: 0.05, says: 'Flies true, bounces now and then' },
    trn: { n: 'Tournament', price: 240, hit: 1.08, wob: 0.85, chop: 0.003, bounce: 0.01, says: 'Flies straightest, nearly always breaks on a hit' }
  };

  // How hard the computer players shoot: one setting for the team. use = balls burned, hit = how often a shot counts.
  PB.FIRE = { save: { n: 'Save paint', use: 0.6, hit: 0.94 }, norm: { n: 'Normal', use: 1, hit: 1 }, spray: { n: 'Spray', use: 1.6, hit: 1.06 } };

  // First to 2 points.
  // opts.dropA / opts.dropB: stat points a team loses for every point already played (tired, low on paint, dirty
  // markers). A pit crew brings that down.
  PB.FATIGUE = 3;
  PB.simulateMatch = function (A, B, planA, planB, rand, opts) {
    const points = [];
    const score = [0, 0];
    const dA = (opts && opts.dropA) || 0, dB = (opts && opts.dropB) || 0;
    // Stamina decides how much of that a player actually feels, and the Front feels the most.
    const tire = (T, d, k) => d && k ? T.map((x, i) => { const f = d * k * PB.ROLE_TIRE[PB.rolesFor(T.length)[i]] * clamp(1 - 1.4 * rel(x.sta), 0.3, 1.7); return Object.assign({}, x, { spd: clamp(x.spd - f, 1, PB.TOP), acc: clamp(x.acc - f, 1, PB.TOP) }); }) : T;
    while (score[0] < 2 && score[1] < 2) {
      const k = points.length;
      const pt = PB.simulatePoint(tire(A, dA, k), tire(B, dB, k), planA, planB, rand, opts && opts.field, opts && opts.paintA, opts && opts.mode);
      points.push(pt); score[pt.winner]++;
    }
    return { points, score, won: score[0] > score[1] };
  };
  // One point of a match, the k-th (0 first), with the same tiring a full match applies. Lets a coach change the
  // plan between points.
  PB.simPointK = function (A, B, planA, planB, rand, opts, k) {
    const dA = (opts && opts.dropA) || 0, dB = (opts && opts.dropB) || 0;
    const tire = (T, d) => d && k ? T.map((x, i) => { const f = d * k * PB.ROLE_TIRE[PB.rolesFor(T.length)[i]] * clamp(1 - 1.4 * rel(x.sta), 0.3, 1.7); return Object.assign({}, x, { spd: clamp(x.spd - f, 1, PB.TOP), acc: clamp(x.acc - f, 1, PB.TOP) }); }) : T;
    return PB.simulatePoint(tire(A, dA), tire(B, dB), planA, planB, rand, opts && opts.field, opts && opts.paintA, opts && opts.mode);
  };
  // The same k-th point, but opened for a coach: returns the paused-able state instead of a finished point.
  PB.pointInitK = function (A, B, planA, planB, opts, k) {
    const dA = (opts && opts.dropA) || 0, dB = (opts && opts.dropB) || 0;
    const tire = (T, d) => d && k ? T.map((x, i) => { const f = d * k * PB.ROLE_TIRE[PB.rolesFor(T.length)[i]] * clamp(1 - 1.4 * rel(x.sta), 0.3, 1.7); return Object.assign({}, x, { spd: clamp(x.spd - f, 1, PB.TOP), acc: clamp(x.acc - f, 1, PB.TOP) }); }) : T;
    const X = PB.pointInit(tire(A, dA), tire(B, dB), planA, planB, opts && opts.field, opts && opts.mode);
    if (opts && opts.openA) PB.setOpens(X, 0, opts.openA);
    if (opts && opts.paintA) X.C.paint = [opts.paintA, 1];
    return X;
  };

  // The coach's opening spots: which bunker each player runs to off the break. ids are bunker ids on his own side
  // ('b0' back row, 'm1' middle row, 'c2' on the 50; the number is the lane, left to right). null keeps the plan's spot.
  PB.OPEN_BEHIND = 0.055;
  PB.setOpens = function (X, team, ids) {
    (ids || []).forEach((id, slot) => { if (!id) return; const q = X.bk.find(b => b.id === id), p = X.ps[team * X.n + slot]; if (!q || !p) return;
      p.tx = q.x; p.ty = team === 0 ? q.y + PB.OPEN_BEHIND : q.y - PB.OPEN_BEHIND; p.wide = false; p.open = id; });
  };
  /* Taking over a player. Mark him with p.you = true and he stops deciding for himself: he runs where youRun sends
     him, shoots only at p.aim, and only while leaning out (p.out = -1 left, 1 right; 0 is tucked in). */
  PB.youRun = function (X, i, q) { const p = X.ps[i]; if (!p || !p.alive || !q) return;
    // Moving up? The teammate behind you fills the bunker you leave. Returns who, or -1.
    const from = p.moving ? null : ownBk(p, X.bk), sg = p.team === 0 ? 1 : -1; let fill = -1;
    if (from && (q.y - from.y) * sg < -0.02) { let bd = 9; X.ps.forEach((m, mi) => { if (!m.alive || m === p || m.team !== p.team || m.moving || m.dug || m.settled < 2 || (m.y - from.y) * sg < 0.03) return; const d = Math.hypot(m.x - from.x, m.y - from.y); if (d < bd) { bd = d; fill = mi; } });
      if (fill >= 0) { const m = X.ps[fill]; m.tx = from.x; m.ty = clamp(from.y + sg * PB.OPEN_BEHIND, 0.03, 0.97); m.moving = true; m.settled = 0; } }
    p.tx = q.x; p.ty = clamp(q.y + (p.team === 0 ? 1 : -1) * PB.OPEN_BEHIND, 0.03, 0.97); p.moving = true; p.settled = 0; p.out = 0; return fill; };
  PB.youLoad = function (X, i) { const p = X.ps[i]; if (!p) return; p.balls = PB.YOU.hopper; p.pods = PB.YOU.pods; p.reload = 0; };
  // Swap in a fresh pod now. He has to tuck in to do it.
  PB.youReload = function (X, i) { const p = X.ps[i]; if (!p || !p.alive || p.moving || p.reload > 0 || !(p.pods > 0) || p.balls >= PB.YOU.hopper) return false; p.pods--; p.balls = 0; p.reload = PB.YOU.reload; p.out = 0; p.aim = null; return true; };
  // Which way he must lean to have a line on the man he is aiming at: -1, 1, or 0 for no shot from here.
  PB.youSide = function (X, i) {
    const p = X.ps[i], g = p && p.aim != null ? X.ps[p.aim] : null; if (!g || !g.alive || p.moving) return 0;
    const keep = p.out || 0; let res = 0;
    for (const s of (keep ? [keep, -keep] : (g.x < p.x ? [-1, 1] : [1, -1]))) { p.out = s; if (PB.canSee(p, g, X.bk)) { res = s; break; } }
    p.out = keep; return res;
  };
  // Rating gap to win chance, fitted to the match sim: +10 rating is about 68%, +20 about 83%.
  PB.ELO_DIV = 29;
  PB.ratingOdds = (ra, rb) => 1 / (1 + Math.pow(10, (rb - ra) / PB.ELO_DIV));
  PB.quickWin = function (ra, rb, rand) { return rand() < PB.ratingOdds(ra, rb); };

  // Your chance to win a match with each plan, given the scouted style (they follow it 65% of the time).
  PB.matchOdds = function (A, B, weights, rand, N, opts) {
    const plans = ['rush', 'hold', 'flank'], out = {};
    plans.forEach(pa => {
      let tot = 0;
      plans.forEach(pb => {
        let w = 0;
        for (let i = 0; i < N; i++) if (PB.simulateMatch(A, B, pa, pb, rand, opts).won) w++;
        tot += (w / N) * weights[pb];
      });
      out[pa] = tot;
    });
    return out;
  };
  // Chance each remaining team wins the title. ratings[0] is you; pFirst is your chance in the match about to be played.
  PB.titleOdds = function (ratings, pFirst, rand, N) {
    const wins = ratings.map(() => 0);
    for (let n = 0; n < N; n++) {
      let F = ratings.map((_, i) => i), first = true;
      while (F.length > 1) {
        const nx = [];
        for (let i = 0; i < F.length; i += 2) {
          const a = F[i], b = F[i + 1];
          const pa = first && i === 0 ? pFirst : PB.ratingOdds(ratings[a], ratings[b]);
          nx.push(rand() < pa ? a : b);
        }
        F = nx; first = false;
      }
      wins[F[0]]++;
    }
    return wins.map(w => w / N);
  };

  /* ---------- Players, teams, economy ---------- */
  const FIRST = ['Jax', 'Rook', 'Milo', 'Tess', 'Dash', 'Remy', 'Kit', 'Nova', 'Bo', 'Zeke', 'Lena', 'Cruz', 'Ivy', 'Finn', 'Skye', 'Otto', 'Juno', 'Wes', 'Pax', 'Ruby', 'Colt', 'Mae', 'Gus', 'Nell', 'Ty', 'Vee', 'Hank', 'Sol', 'Indy', 'Beck'];
  const LAST = ['Maddox', 'Flores', 'Okafor', 'Lindqvist', 'Tanaka', 'Brandt', 'Castillo', 'Hale', 'Novak', 'Reyes', 'Byrne', 'Sato', 'Dupree', 'Kowalski', 'Amari', 'Whitlock', 'Ferro', 'Zhang', 'Abara', 'Holt'];
  // Local sides, for tournaments. The teams that last are in PB.WORLD; a local side never borrows one of their names.
  const LOCALS = ['Creek Bed Crew', 'Hay Bale Heroes', 'Pallet Pirates', 'Rusty Hoppers', 'Ditch Diggers', 'Sunday Squad', 'Back Forty Bunch', 'Loose Gravel', 'Muddy Boots', 'Barn Burners', 'Orange Cone Club', 'Hillside Hooligans', 'Duct Tape Dynasty', 'Leaky Tanks', 'Picnic Table Posse', 'Tree Line Trouble'];

  PB.ovr = p => Math.round((p.spd + p.acc + p.sta) / 3);

  PB.genPlayer = function (rand, target, id) {
    const pref = pick(rand, PB.SLOTS);
    const s = () => clamp(target + ri(rand, -9, 9), 20, 97);
    const p = { id, name: pick(rand, FIRST) + ' ' + pick(rand, LAST), pref, spd: s(), acc: s(), sta: s(), str: s(), tw: s(), com: s(), job: PB.makeJob(Math.floor(rand() * PB.JOBS.length)), mood: 60, health: 100, rested: 0, wants: PB.assignWants ? PB.assignWants(rand) : [] };
    if (pref === 'F') p.spd = clamp(p.spd + 6, 20, 97);
    if (pref === 'M') { p.acc = clamp(p.acc + 3, 20, 97); p.sta = clamp(p.sta + 3, 20, 97); }
    if (pref === 'B') p.acc = clamp(p.acc + 6, 20, 97);
    return p;
  };

  // Team-wide gear.
  PB.GEAR = {
    cleats: { name: 'Cleats', stat: 'spd', levels: ['Old sneakers', 'Turf shoes', 'Field cleats', 'Speed cleats', 'Pro cleats'] },
    mask: { name: 'Masks', stat: 'sta', levels: ['Rental masks', 'Field masks', 'Light masks', 'Race masks', 'Feather masks'] }
  };
  PB.GEAR_COST = [200, 600, 1500, 4000];
  PB.GEAR_STEP = 4;
  /* Gear partners. Four companies (all invented) build gear with the team. One project at a time: it costs money and
     takes weeks, and every finished version is worth a little more. There is no top version. */
  PB.LABS = {
    kit: { name: 'Kitforge Teamwear', what: 'Uniform', tier: 0, gain: '+5% merchandise money' },
    shoe: { name: 'Turfhawk Footwear', what: 'Shoes', tier: 1, stat: 'spd', gain: '+1 Speed for everyone' },
    mask: { name: 'Clearcrest Masks', what: 'Masks', tier: 2, stat: 'sta', gain: '+1 Stamina for everyone' },
    mark: { name: 'Brasswing Airworks', what: 'Markers', tier: 3, stat: 'acc', gain: '+1 Accuracy for everyone' }
  };
  PB.LAB_ORDER = ['kit', 'shoe', 'mask', 'mark'];
  PB.labCost = lv => Math.round(1200 * Math.pow(1.5, lv) / 100) * 100;      // 1,200 · 1,800 · 2,700 · 4,100 · 6,100 · 9,100 ...
  PB.labWeeks = lv => Math.min(4, 1 + Math.floor(lv / 3));
  PB.LAB_MERCH = 0.05;
  // The gear specialist runs the labs (1/1/27): every level takes a little off the price, and from level 3 a project
  // of two weeks or more is done a week sooner.
  PB.labOff = tech => 0.04 * PB.eLv(tech);
  PB.labPay = (lv, tech) => Math.round(PB.labCost(lv) * (1 - PB.labOff(tech)) / 10) * 10;
  PB.labTime = (lv, tech) => Math.max(1, PB.labWeeks(lv) - (tech >= 3 ? 1 : 0));
  /* The Lab (1/1/27): research is paid by the week, not by the project. Every running project has a steady price a week
     (its price over its weeks). Spend the total of those and everything goes at the pace and price it always did.
     Each extra dollar buys less: twice the speed costs about three times as much a week. Going slow is cheaper. */
  PB.LAB_POW = 0.6;
  PB.labPace = (spend, steady) => spend > 0 && steady > 0 ? Math.pow(spend / steady, PB.LAB_POW) : 0;
  PB.LAB_STEPS = (() => { const o = [0, 250, 500, 750]; for (let k = 1000; k < 1e6; k *= 10) [1, 1.5, 2, 3, 4, 5, 6, 8].forEach(x => o.push(k * x)); return o.concat(1e6); })();
  /* The team shoe (12/30). One pair for the whole team, built from parts like a marker is.
       sole   weight: S.gear.cleats, the old shoe levels at the old prices and the old +4 Speed each
       grip   spikes: how much of the mud they take away in the rain (S.gear.grip)
       sup    support: how many leg injuries never happen (S.gear.sup)
     The last grip and support part is made by the partner only. Research then adds to whichever of the three he picks:
     Speed one point at a time, grip and support a slice of what is left, so neither ever reaches everything. */
  PB.SHOE = {
    sole: [{ n: 'Old rubber', oz: 17 }, { n: 'Turf sole', oz: 15 }, { n: 'Field sole', oz: 13 }, { n: 'Speed sole', oz: 11 }, { n: 'Feather sole', oz: 9 }],
    grip: [{ n: 'Worn flat', cost: 0, v: 0 }, { n: 'Rubber studs', cost: 300, v: 0.2 }, { n: 'Field spikes', cost: 1200, v: 0.4 }, { n: 'Mud claws', cost: 3000, v: 0.6, own: 1 }],
    sup: [{ n: 'Soft heel', cost: 0, v: 0 }, { n: 'Padded collar', cost: 300, v: 0.15 }, { n: 'Ankle straps', cost: 1200, v: 0.3 }, { n: 'Ankle cradle', cost: 3000, v: 0.45, own: 1 }]
  };
  PB.SHOE_RND = { grip: 0.08, sup: 0.08 };    // the slice of what is left that one version takes
  PB.SHOE_LACES = ['Flat', 'Round', 'Cord', 'Strap'];
  const shoeFx = (gear, k) => { const L = PB.SHOE[k], i = clamp((gear && gear[k]) | 0, 0, L.length - 1); return 1 - (1 - L[i].v) * Math.pow(1 - PB.SHOE_RND[k], PB.labLv(gear, k)); };
  PB.shoeGrip = gear => shoeFx(gear, 'grip');
  PB.shoeSup = gear => shoeFx(gear, 'sup');
  // How many versions a partner has finished. The shoe has three things to research, and each one counts.
  PB.LAB_PARTS = { kit: ['kit', 'jersey', 'pants', 'pads'], shoe: ['shoe', 'grip', 'sup'], mask: ['mask', 'glare', 'fog', 'air'] };
  PB.LAB_PARTS.mark = ['mark', 'scope'];
  PB.labVer = (gear, k) => (PB.LAB_PARTS[k] || [k]).reduce((a, f) => a + PB.labLv(gear, f), 0);
  /* The team mask (12/31), built like the shoe. Every mask is fully safe, so there is no protection part.
       weight  S.gear.mask, the old mask levels at the old prices and the old +4 Stamina each
       glare   lens: a little better aim on a clear day
       fog     anti-fog: gives back aim the cold takes, and a little aim in the rain
       air     airflow: gives back the aim and the legs the heat takes
     `top` is what research closes in on and never reaches; each version takes a slice of what is left. */
  PB.MASK = {
    weight: [{ n: 'Rental shell', oz: 34 }, { n: 'Field shell', oz: 30 }, { n: 'Light shell', oz: 26 }, { n: 'Race shell', oz: 22 }, { n: 'Feather shell', oz: 19 }],
    glare: [{ n: 'Plain lens', cost: 0, v: 0 }, { n: 'Tinted lens', cost: 300, v: 0.015 }, { n: 'Mirror lens', cost: 1200, v: 0.03 }, { n: 'Prism lens', cost: 3000, v: 0.045, own: 1 }],
    fog: [{ n: 'Single pane', cost: 0, v: 0 }, { n: 'Double pane', cost: 300, v: 0.25 }, { n: 'Coated pane', cost: 1200, v: 0.5 }, { n: 'Lens fan', cost: 3000, v: 0.7, own: 1 }],
    air: [{ n: 'Small vents', cost: 0, v: 0 }, { n: 'Cheek vents', cost: 300, v: 0.25 }, { n: 'Open jaw', cost: 1200, v: 0.5 }, { n: 'Ram intakes', cost: 3000, v: 0.7, own: 1 }]
  };
  PB.MASK_TOP = { glare: 0.07, fog: 1, air: 1 };
  PB.MASK_RND = 0.08;
  PB.MASK_RAIN = 0.04;     // all the fog gone is worth this much aim in the rain
  PB.MASK_STYLES = ['Visor', 'Bare', 'Ridge', 'Jaw'];
  PB.maskFx = (gear, k) => { const L = PB.MASK[k], i = clamp((gear && gear[k]) | 0, 0, L.length - 1), n = PB.labLv(gear, k); return n ? PB.MASK_TOP[k] - (PB.MASK_TOP[k] - L[i].v) * Math.pow(1 - PB.MASK_RND, n) : L[i].v; };
  /* The team uniform (12/31), built like the shoe and the mask.
       jersey  cloth: gives back part of what heat and cold take, on top of the mask
       pants   gives back part of what rain and mud take, on top of the spikes
       pads    how many upper-body injuries never happen (legs belong to the shoe)
     Two parts against the same weather multiply what is left, so together they still never reach everything. */
  PB.UNI = {
    jersey: [{ n: 'Cotton jersey', cost: 0, v: 0 }, { n: 'Mesh jersey', cost: 300, v: 0.15 }, { n: 'All-weather jersey', cost: 1200, v: 0.3 }, { n: 'Smart-cloth jersey', cost: 3000, v: 0.45, own: 1 }],
    pants: [{ n: 'Track pants', cost: 0, v: 0 }, { n: 'Padded pants', cost: 300, v: 0.15 }, { n: 'Rain pants', cost: 1200, v: 0.3 }, { n: 'Storm pants', cost: 3000, v: 0.45, own: 1 }],
    pads: [{ n: 'No padding', cost: 0, v: 0 }, { n: 'Elbow pads', cost: 300, v: 0.15 }, { n: 'Shoulder pads', cost: 1200, v: 0.3 }, { n: 'Full upper padding', cost: 3000, v: 0.45, own: 1 }]
  };
  PB.UNI_RND = 0.08;
  PB.KIT_CUTS = ['Crew', 'V-neck', 'Hood', 'Collar'];
  PB.uniFx = (gear, k) => { const L = PB.UNI[k], i = clamp((gear && gear[k]) | 0, 0, L.length - 1), n = PB.labLv(gear, k); return n ? 1 - (1 - L[i].v) * Math.pow(1 - PB.UNI_RND, n) : L[i].v; };
  const both = (a, b) => a && b ? 1 - (1 - a) * (1 - b) : a || b;
  // Mud: how much of his pace a runner keeps. Grip gives back part of what the mud took.
  PB.mudPace = (spd, grip) => { const m = 0.6 + 0.4 * spd / 99; return grip && m < 1 ? m + (1 - m) * grip : m; };
  PB.labLv = (gear, k) => (gear && gear.lab && gear.lab[k]) || 0;
  // Markers and parts belong to the team. A marker is a body plus four parts; every piece has a weight.
  PB.CATALOG = {
    body: [
      { id: 'm0', name: 'Rental Pump', price: 100, acc: 0, rof: 0, wt: 3.0 },
      { id: 'm1', name: 'Trailhead Mech', price: 350, acc: 2, rof: 6, wt: 3.2 },
      { id: 'm2', name: 'Volt E1', price: 900, acc: 3, rof: 14, wt: 2.6 },
      { id: 'm3', name: 'Wisp LT', price: 1600, acc: 2, rof: 10, wt: 1.9 },
      { id: 'm4', name: 'Anvil HX', price: 2200, acc: 6, rof: 18, wt: 3.4 },
      { id: 'm5', name: 'Meridian Pro', price: 5000, acc: 7, rof: 22, wt: 2.3 }
    ],
    barrel: [
      { id: 'b0', name: 'Stock barrel', price: 0, acc: 0, wt: 0.4 },
      { id: 'b1', name: 'Two-piece 12-inch', price: 150, acc: 4, wt: 0.4 },
      { id: 'b2', name: 'Long bore 16-inch', price: 400, acc: 8, wt: 0.7 },
      { id: 'b3', name: 'Carbon 14-inch', price: 900, acc: 8, wt: 0.3 },
      { id: 'b4', name: 'Pro bore kit', price: 2000, acc: 12, wt: 0.5 }
    ],
    feeder: [
      { id: 'f0', name: 'Gravity hopper', price: 0, run: 0, rof: 0, wt: 0.6 },
      { id: 'f1', name: 'Agitator hopper', price: 150, run: 0.12, rof: 0, wt: 0.9 },
      { id: 'f2', name: 'Force-feed loader', price: 500, run: 0.25, rof: 4, wt: 1.2 },
      { id: 'f3', name: 'Slim speed loader', price: 1200, run: 0.25, rof: 4, wt: 0.8 },
      { id: 'f4', name: 'Pro loader', price: 2400, run: 0.4, rof: 8, wt: 1.0 }
    ],
    trigger: [
      { id: 't0', name: 'Stock trigger', price: 0, rof: 0, wt: 0 },
      { id: 't1', name: 'Roller trigger', price: 150, rof: 5, wt: 0 },
      { id: 't2', name: 'Tuned switch trigger', price: 500, rof: 10, wt: 0 },
      { id: 't3', name: 'Pro mag trigger', price: 1400, rof: 16, wt: 0 }
    ],
    tank: [
      { id: 'k0', name: 'Steel tank', price: 0, sta: 0, wt: 2.6 },
      { id: 'k1', name: 'Aluminum tank', price: 150, sta: 0, wt: 2.0 },
      { id: 'k2', name: 'Carbon 68 tank', price: 600, sta: 4, wt: 1.9 },
      { id: 'k3', name: 'Carbon shorty tank', price: 700, sta: 0, wt: 1.2 },
      { id: 'k4', name: 'Pro ultralight 68 tank', price: 2000, sta: 5, wt: 1.3 }
    ],
    scope: [
      { id: 's0', name: 'No scope', price: 0, zoom: 1, wt: 0 },
      { id: 's1', name: 'Red dot', price: 150, zoom: 1.25, wt: 0.2 },
      { id: 's2', name: 'Short scope', price: 500, zoom: 1.5, wt: 0.4 },
      { id: 's3', name: 'Long scope', price: 1400, zoom: 2, wt: 0.7 }
    ]
  };
  PB.PART_SLOTS = ['barrel', 'feeder', 'trigger', 'tank'];
  /* The scope (Connor's ask, 1/1/27). Bought for each marker in the Gear room, improved for the whole team in the Lab.
     Shown padlocked and not for sale until a match can use it, so nobody pays for something that does nothing.
     To switch it on: build the zoom in arena.js from `scope` on each of your players in the match pack (1 is no scope),
     then set SCOPE_ON to true here. */
  PB.SCOPE_ON = false;
  PB.setScope = on => { PB.SCOPE_ON = !!on; PB.PART_SLOTS = ['barrel', 'feeder', 'trigger', 'tank'].concat(on ? ['scope'] : []); };
  PB.setScope(PB.SCOPE_ON);
  PB.scopeLab = lv => 1 + 0.5 * (1 - Math.pow(0.8, lv || 0));      // research stretches every scope, up to half again
  PB.scopeZoom = (id, lv) => Math.round((1 + (((PB.ITEM[id] || {}).zoom || 1) - 1) * PB.scopeLab(lv)) * 100) / 100;
  PB.scopeOf = (mk, gear) => PB.SCOPE_ON && mk ? PB.scopeZoom(mk.scope, PB.labLv(gear, 'scope')) : 1;
  PB.SLOT_LABEL = { body: 'Marker', barrel: 'Barrel', feeder: 'Feeder', trigger: 'Trigger', tank: 'Air tank', scope: 'Scope' };
  PB.STOCK = { barrel: 'b0', feeder: 'f0', trigger: 't0', tank: 'k0', scope: 's0' };
  PB.ITEM = {};
  Object.keys(PB.CATALOG).forEach(slot => PB.CATALOG[slot].forEach(it => { it.slot = slot; PB.ITEM[it.id] = it; }));
  PB.STOCK_WT = 6.6;          // rental pump with all stock parts
  PB.SPEED_PER_LB = 4;        // each pound lighter than stock is +4 Speed, each pound heavier is -4
  PB.MAX_MARKERS = 14;   // one for every player on a full roster of 12, and two spares
  // How well a marker holds its air when it is fired fast, from 0 (a rental body on a steel tank) to 1. The body does
  // most of it and the tank the rest. The 3D game uses it: a marker that cannot keep up sprays and drops its paint.
  const partNo = id => Math.max(0, parseInt(String(id || '').slice(1), 10) || 0);
  PB.airHold = mk => mk ? clamp(0.7 * partNo(mk.model) / 5 + 0.3 * partNo(mk.tank) / 4, 0, 1) : 0;
  PB.gunTier = mk => mk ? Math.min(5, partNo(mk.model)) : 0;
  PB.newMarker = (id, pid, model) => ({ id, pid: pid || 0, model: model || 'm0', barrel: 'b0', feeder: 'f0', trigger: 't0', tank: 'k0', scope: 's0' });
  PB.markerStats = function (m) {
    const out = { acc: 0, rof: 0, run: 0, sta: 0, wt: 0, spd: 0 };
    if (!m) { out.wt = PB.STOCK_WT; return out; }
    [m.model].concat(PB.PART_SLOTS.map(k => m[k])).forEach(id => {
      const it = PB.ITEM[id] || {};
      out.acc += it.acc || 0; out.rof += it.rof || 0; out.run += it.run || 0; out.sta += it.sta || 0; out.wt += it.wt || 0;
    });
    out.wt = Math.round(out.wt * 10) / 10;
    out.spd = Math.round((PB.STOCK_WT - out.wt) * PB.SPEED_PER_LB);
    return out;
  };
  PB.ROLE_BONUS = 4;
  PB.TOP = 150;
  /* Learning a spot (12/30): every match played somewhere new makes him more at home there. After LEARN matches it is his
     spot, worth the full bonus. An old spot is half remembered, so going back is quicker. */
  PB.LEARN = 8;
  PB.spotPlayed = (p, role) => role === p.pref ? PB.LEARN : Math.min(PB.LEARN, (p.sp && p.sp[role]) || 0);
  PB.spotBonus = (p, role) => role ? Math.round(PB.ROLE_BONUS * PB.spotPlayed(p, role) / PB.LEARN) : 0;
  PB.playSpot = function (p, role) {          // one match there. True when it has just become his spot
    if (!role || role === p.pref) return false;
    p.sp = p.sp || {}; p.sp[role] = PB.spotPlayed(p, role) + 1;
    if (p.sp[role] < PB.LEARN) return false;
    p.sp[p.pref] = PB.LEARN / 2; delete p.sp[role]; p.pref = role; return true;
  };
  /* What a spot asks for: Front runs on Speed, Mid on Stamina, Back on Accuracy. Measured against his own average, so it
     is about where he belongs, not how good he is. */
  PB.KEYSTAT = { F: 'spd', M: 'sta', B: 'acc' };
  PB.fitBonus = (p, role) => { const k = PB.KEYSTAT[role]; return k ? clamp(Math.round((p[k] - (p.spd + p.acc + p.sta) / 3) / 2.5), -5, 5) : 0; };
  PB.MAX_ROSTER = 12;   // ten for 10 v 10 and two subs (was 10 until 12/30)
  PB.FIVE_PRIZE = 1.5;        // a 5-player event pays and costs this much more than the 3-player one
  PB.SIZES = [3, 5, 7, 10];
  PB.sizePay = n => n === 10 ? 2.75 : n === 7 ? 2 : n === 5 ? PB.FIVE_PRIZE : 1;   // bigger events cost more to enter and pay more
  PB.oddsRuns = n => n === 10 ? 14 : n === 7 ? 30 : 120;                            // big teams take longer to play out, so fewer trial matches behind each win chance

  // A player tops out at 97, but gear, his spot and his mood go on top of that and past 100. That is the point of gear
  // (his call 12/30). This only stops a runaway number.
  // mk: the team marker this player is carrying, or nothing for a rental.
  // on: which later stats are unlocked for this team ({ str, tw, com }). A stat that is off is left out, which the
  // match engine reads as neutral.
  PB.effective = function (p, slotRole, gear, mk, tech, on) {
    const b = PB.spotBonus(p, slotRole) + PB.fitBonus(p, slotRole), m = PB.markerStats(mk);
    if (mk && tech) m.rof += 2 * PB.eLv(tech);   // the gear specialist keeps every marker tuned
    const c = PB.formDelta ? PB.formDelta(p) : 0;   // mood and health
    const hurt = k => p.inj && p.inj.k === k ? PB.INJ.pen : 0;   // a knock takes one stat down while it lasts
    on = on || {};
    if (on.str && m.spd < 0) m.spd = Math.round(m.spd * clamp(1 - 1.6 * rel(p.str), 0.2, 1.8));   // Strength: heavy gear slows a strong player less
    const out = {
      spd: clamp(p.spd + c - hurt('spd') + gear.cleats * PB.GEAR_STEP + PB.labLv(gear, 'shoe') + m.spd + b, 1, PB.TOP),
      acc: clamp(p.acc + c - hurt('acc') + PB.labLv(gear, 'mark') + m.acc + b, 1, PB.TOP),
      sta: clamp(p.sta + c - hurt('sta') + gear.mask * PB.GEAR_STEP + PB.labLv(gear, 'mask') + m.sta + b, 1, PB.TOP),
      rof: 1 + m.rof / 100, run: 0.3 + m.run, fp: m.rof / 6 + m.run / 0.15
    };
    ['spd', 'acc', 'sta'].forEach(k => { out[k] = Math.round(out[k]); });
    const grip = both(PB.shoeGrip(gear), PB.uniFx(gear, 'pants')), cloth = PB.uniFx(gear, 'jersey'); if (grip > 0) out.grip = grip;   // only counts in the rain
    ['glare', 'fog', 'air'].forEach(k => { const v = k === 'air' ? both(PB.maskFx(gear, k), cloth) : PB.maskFx(gear, k); if (v > 0) out[k] = v; });   // the mask, each in its own weather
    if (cloth > 0) out.warm = cloth;
    if (on.tw) out.tw = clamp(p.tw + b + c, 1, 99);
    if (on.com) out.com = clamp(p.com + b + c, 1, 99);
    return out;
  };
  // Health a day of training or work, or a match, takes out of a player. Stamina softens it.
  // A work day takes more out of a player the higher he has climbed: the doctor bankrolls the team but is rarely fresh on match day.
  PB.energyCost = (p, kind) => Math.min(-1, Math.round(PB.ENERGY[kind] * clamp(1 - 0.8 * rel(p.sta), 0.6, 1.4) * (kind === 'work' && p.job && PB.jobStrain ? PB.jobStrain(p.job) : 1)));

  // Day jobs: each player has a skill outside paintball, so a day of work pays differently.
  PB.JOBS = [['Dog walker', 0.6], ['Lawn mowing', 0.7], ['Grocery bagger', 0.8], ['Pizza delivery', 0.9], ['Lifeguard', 1.0], ['Barista', 1.0], ['Field referee', 1.1], ['Bike mechanic', 1.2], ['Carpenter helper', 1.4], ['Apprentice electrician', 1.6], ['Welder', 1.8], ['Web coder', 2.0]];
  PB.RAISE_EVERY = 5; PB.RAISE_STEP = 0.1; PB.MAX_RAISES = 5;
  // Careers. Every player is in a career field and can be promoted up its seven steps. The first two small raises
  // still come from steady work; every step up after that is paid for by the team. Changing field costs a fee,
  // drops him one step, and halves his pay while he learns the new job.
  PB.AUTO_RAISES = 2; PB.COURSE_WEEKS = 8; PB.CAREER_DIP = 5; PB.CAREER_DIP_PAY = 0.5;
  PB.FIELDS = {
    medicine: { name: 'Medicine', cost: 1.3, pay: [0.5, 0.81, 1.31, 2.12, 3.43, 5.56, 9.0], strain: 1.15, steps: ['Hospital volunteer', 'Nursing aide', 'EMT', 'Paramedic', 'Medical student', 'Resident', 'Doctor'] },
    law: { name: 'Law', cost: 1.3, pay: [0.5, 0.79, 1.26, 2.0, 3.17, 5.04, 8.0], strain: 1.15, steps: ['Mail clerk', 'Legal assistant', 'Paralegal', 'Law student', 'Junior associate', 'Attorney', 'Law partner'] },
    finance: { name: 'Finance', cost: 1.2, pay: [0.6, 0.9, 1.36, 2.05, 3.09, 4.65, 7.0], strain: 1.1, steps: ['Bank teller', 'Bookkeeper', 'Accountant', 'Financial analyst', 'Controller', 'Finance chief', 'Investor'] },
    tech: { name: 'Tech', cost: 1.1, pay: [0.7, 1.01, 1.47, 2.13, 3.09, 4.48, 6.5], strain: 1.0, steps: ['Help desk', 'Web coder', 'App developer', 'Senior developer', 'Tech lead', 'Engineering manager', 'Tech founder'] },
    trades: { name: 'Trades', cost: 0.9, pay: [0.8, 1.16, 1.69, 2.45, 3.56, 5.16, 7.5], strain: 1.05, steps: ['Carpenter helper', 'Apprentice electrician', 'Welder', 'Master electrician', 'Site foreman', 'Contractor', 'Construction owner'] },
    auto: { name: 'Mechanics', cost: 0.9, pay: [0.8, 1.07, 1.42, 1.9, 2.53, 3.37, 4.5], strain: 0.95, steps: ['Bike mechanic', 'Tire tech', 'Auto mechanic', 'Master mechanic', 'Shop foreman', 'Shop owner', 'Race team engineer'] },
    food: { name: 'Food', cost: 0.8, pay: [0.6, 0.82, 1.13, 1.55, 2.13, 2.92, 4.0], strain: 0.9, steps: ['Pizza delivery', 'Barista', 'Line cook', 'Sous chef', 'Head chef', 'Restaurant manager', 'Restaurant owner'] },
    business: { name: 'Business', cost: 1.0, pay: [0.6, 0.88, 1.29, 1.9, 2.78, 4.09, 6.0], strain: 1.0, steps: ['Grocery bagger', 'Cashier', 'Shift lead', 'Store manager', 'District manager', 'Regional director', 'Chief executive'] },
    sports: { name: 'Sports', cost: 0.9, pay: [0.6, 0.87, 1.26, 1.82, 2.63, 3.8, 5.5], strain: 0.9, steps: ['Dog walker', 'Lawn mowing', 'Lifeguard', 'Field referee', 'Coach', 'Athletic director', 'Sports agent'] },
    media: { name: 'Media', cost: 1.0, pay: [0.5, 0.73, 1.08, 1.58, 2.32, 3.41, 5.0], strain: 0.95, steps: ['Paper route', 'Photographer', 'Videographer', 'Streamer', 'Producer', 'Director', 'Studio owner'] }
  };
  // Each step up now pays a bit more than double the one before (it was about 1.6 times), so a career is worth the money put in.
  // The first step of every field is unchanged, and so are the starter jobs players arrive with. Tray 12/30: "work pays $500 after I invest a ton".
  PB.CAREER_TOP = 9.22; Object.keys(PB.FIELDS).forEach(k => { const F = PB.FIELDS[k], a = F.pay[0], top = F.pay[F.pay.length - 1] * PB.CAREER_TOP, n = F.pay.length - 1; F.pay = F.pay.map((v, i) => Math.round(a * Math.pow(top / a, i / n) * 100) / 100); });
  PB.PROMO_DAYS = 15;   // a promotion costs about this many working days of the raise it brings (it was 40)
  PB.FIELD_ORDER = ['medicine', 'law', 'finance', 'tech', 'business', 'media', 'trades', 'auto', 'sports', 'food'];
  // Which field and step a job is in. Jobs from before careers are found by their title.
  PB.fieldOf = job => {
    if (job && job.f && PB.FIELDS[job.f]) return { f: job.f, l: Math.max(0, Math.min(6, job.l | 0)) };
    for (const k of PB.FIELD_ORDER) { const i = PB.FIELDS[k].steps.indexOf(job && job.n); if (i >= 0) return { f: k, l: i }; }
    return { f: 'business', l: 0 };
  };
  // The next step up that actually pays more than he earns now.
  // Past the top job there is always one more: a star each time, 8% more pay, and a price that climbs 15% a star.
  PB.STAR_PAY = 0.08; PB.STAR_COST = 1.15;
  PB.promo = p => {
    const at = PB.fieldOf(p.job), F = PB.FIELDS[at.f], last = F.pay.length - 1;
    for (let l = at.l + 1; l <= last; l++) if (F.pay[l] > p.job.m + 1e-9) return { f: at.f, l, n: F.steps[l], m: F.pay[l], x: 0 };
    const x = (p.job.x | 0) + 1;
    return { f: at.f, l: last, n: F.steps[last] + ' ' + '★'.repeat(Math.min(x, 5)) + (x > 5 ? ' ' + x : ''), m: Math.round(Math.max(p.job.m, F.pay[last]) * (1 + PB.STAR_PAY) * 1000) / 1000, x };
  };
  PB.promoCost = (p, tierIdx) => { const n = PB.promo(p); return n ? Math.max(40, Math.round(PB.PROMO_DAYS * (n.m - p.job.m) * PB.JOB_BASE * PB.FIELDS[n.f].cost * Math.pow(PB.STAR_COST, n.x || 0) / 10) * 10) : 0; };
  // Moving to another field: one step lower than where he is now.
  PB.switchTo = (p, f) => { const at = PB.fieldOf(p.job), F = PB.FIELDS[f]; if (!F || f === at.f) return null; const l = Math.max(0, at.l - 1); return { f, l, n: F.steps[l], m: F.pay[l], x: 0 }; };
  PB.switchCost = (p, tierIdx) => Math.max(40, Math.round(20 * PB.JOB_BASE / 10) * 10);
  // How hard a day at this job is: 1 for a starter job, up to about 2.9 for a doctor. Extra training past the top adds none.
  PB.jobStrain = job => { const at = PB.fieldOf(job), F = PB.FIELDS[at.f]; return Math.round((1 + 0.25 * at.l) * (F.strain || 1) * 100) / 100; };
  PB.topPay = (p, tierIdx) => { const F = PB.FIELDS[PB.fieldOf(p.job).f]; return Math.round(PB.JOB_BASE * Math.max(p.job.m, F.pay[F.pay.length - 1]) * (1 + PB.RAISE_STEP * Math.max(p.job.r || 0, PB.AUTO_RAISES))); };
  PB.makeJob = i => { const j = PB.JOBS[((i % PB.JOBS.length) + PB.JOBS.length) % PB.JOBS.length]; return { n: j[0], m: j[1], r: 0, d: 0 }; };
  /* A job pays the same whatever league the team is in (Tray, 12/28: "a doctor's a doctor"). The tier argument is kept so
     callers need not change; it no longer matters. Prizes, sponsors and the gate are what grow on the way up. Career
     prices follow the job, so they are flat too. So are staff wages since 1/1/27 (PB.staffRate). */
  PB.JOB_BASE = 16;
  PB.payFor = (p, tierIdx) => Math.round(PB.JOB_BASE * (p.job ? p.job.m * (1 + PB.RAISE_STEP * p.job.r) * (p.job.dip > 0 ? PB.CAREER_DIP_PAY : 1) : 1));
  PB.rating = stats => Math.round(stats.reduce((s, p) => s + (p.spd + p.acc + p.sta) / 3 + (p.fp || 0) * 1.5 + ((p.tw == null ? 0 : p.tw - 50) + (p.com == null ? 0 : p.com - 50)) * 0.12, 0) / stats.length);

  PB.recruitCost = p => Math.round(Math.pow(PB.ovr(p) / 10, 3.2) * 3.5 * (0.8 + 0.2 * (p.job ? p.job.m : 1)) * (p.age > 28 ? Math.max(0.5, 1 - PB.AGE.price * (p.age - 28)) : 1) / 10) * 10;   // fewer seasons left, so he costs less
  // Prep week: a day of work pays this much; a day of training has this chance of +1.
  PB.workPay = tierIdx => Math.round(PB.TIERS[Math.min(tierIdx, PB.TIERS.length - 1)].prize * 0.04);
  // Training gets harder as a stat climbs. A coach lifts every chance; a home field lifts the floor for high stats.
  /* Innate limits (built 12/28, held): every player has his own hidden ceiling for Speed, Accuracy and Stamina.
     It shows on the Team page as 66/70 once staff open (12/30). Training pays less and less as he nears it, and never quite stops. Good staff lift it a little:
     the trainer lifts Speed and Stamina, the coach lifts Accuracy, up to 10% and never more. On a recruit you only get the scout's guess. */
  PB.POT = { lift: 0.10, step: 0.8, near: 12, floor: 0.05, lo: 58, hi: 99, room: 3 };
  PB.POT_STAFF = { spd: 'trainer', sta: 'trainer', acc: 'coach' };
  // u: a number from 0 to 1 that belongs to this player and stat. Most people sit in the middle; a few are gifted.
  // potFrom was the first rule (12/28). limitsFor, below, replaced it 12/30.
  PB.potFrom = (u, now) => Math.round(Math.min(PB.POT.hi, Math.max((now || 0) + PB.POT.room, PB.POT.lo + (PB.POT.hi - PB.POT.lo) * Math.pow(u, 0.8))));
  /* Real limits (12/30, his call): each player has one star skill, and the other two top out well short of it. now: how
     good he is already, because a World Cup recruit is a better athlete all round than a backyard one. */
  PB.starOf = p => { const own = PB.KEYSTAT[p.pref]; return ['spd', 'acc', 'sta'].sort((a, b) => p[b] - p[a] || (b === own) - (a === own))[0]; };
  PB.limitsFor = function (p, u) {            // u(stat): a number from 0 to 1 that belongs to this player and stat
    const star = PB.starOf(p), lo = 58 + Math.max(0, PB.ovr(p) - 70) * 0.4, out = {};
    ['spd', 'acc', 'sta'].forEach(k => { const x = Math.pow(u(k), 0.8); out[k] = Math.round(k === star ? Math.max(p[k], 78 + 21 * x) : lo + (92 - lo) * x); });
    return out;
  };
  PB.potLift = lv => PB.POT.lift * (1 - Math.pow(PB.POT.step, Math.max(0, lv || 0)));          // 2%, 3.6%, 4.9%, 5.9% ... toward 10%
  PB.potCeil = (p, k, staff) => !p.pot ? PB.POT.hi : p.pot[k] * (1 + PB.potLift((staff || {})[PB.POT_STAFF[k]])) + ((p.up && p.up[k]) || 0) - ((p.fade && p.fade[k]) || 0);
  /* Ages (his call 12/31). A season is a year. Learns fast through 27, prime to 30, fades from 31, harder from 36, and
     retires the season he turns 40. What fades comes off his limit too, so it cannot all be trained back. Legs go before
     the eye: Speed and Stamina first, Accuracy only late. own: the oldest anyone already on a team starts; hi: the oldest free agent. */
  PB.AGE = { lo: 18, own: 23, hi: 34, learn: 1.2, fast: 27, fade: 31, hard: 36, out: 40, save: 0.12, max: 0.6, price: 0.05, hurt: 0.04 };
  PB.ageTrain = a => a != null && a <= PB.AGE.fast ? PB.AGE.learn : 1;
  PB.ageFade = a => a >= PB.AGE.hard ? { spd: 2, acc: 1, sta: 2 } : a >= PB.AGE.fade ? { spd: 1, acc: 0, sta: 1 } : { spd: 0, acc: 0, sta: 0 };
  /* The trainer's season plan: one program for each player he has a spot for. Weeks for the next point on a limit: fewer
     with a better trainer, two more for each point already gained, so it slows and never stops. */
  PB.PLAN = { train: 1.25, rehab: 0.5, young: 0.45, full: 10, top: 0.9 };
  PB.planNeed = (got, trainer) => Math.max(4, Math.round(8 - PB.eLv(trainer))) + 2 * (got || 0);
  PB.planSave = (base, weeks) => Math.min(PB.PLAN.top, base + PB.PLAN.young * Math.min(1, (weeks || 0) / PB.PLAN.full));
  PB.ageSave = (trainer, gym) => Math.min(PB.AGE.max, PB.AGE.save * (PB.eLv(trainer || 0) + (gym || 0)));       // the chance a good trainer and a gym save each point
  /* Contracts (12/31). Nobody is owned: a player signs for 1 to 5 seasons and takes a cut of every prize. All numbers are here.
     base and slope: what an average player on your team asks, and how much more each point of skill above the others adds. kd: how much his tag
     ratio adds, the biggest part (his call 12/31: "that is what matters"). bench: the part of his cut he gets for an event he sits out. great: how
     far over his position's normal ratio pays the tag bonus written in his contract. std: the bonus in an ordinary deal. cap: the most the
     whole squad may share. fee: what it costs to release him early, a part of his signing price for each season left. */
  PB.CT = { years: 5, step: 0.5, cap: 60, tries: 3, base: 3, slope: 0.1, kd: 2.2, lo: 1, hi: 8, bench: 0.5, great: 1.5, bonus: [0, 1, 2, 3], std: 1, ego: [1, 1.25, 1.5], fee: 0.2, newCamp: 1.5, newSpot: 3, perks: ['staff', 'home', 'win', 'fans', 'gear'] };
  /* Tag ratio against a player's own position: a Front runs at the guns and is tagged more than a Back. KD is what an average
     player gets, measured in the match sim (12/31). kdRel is 1 for average; few matches pull it toward 1, so one lucky day is not a star. */
  PB.KD = { F: 0.92, M: 0.88, B: 1.1 };
  PB.kdRel = p => { const c = p.car || {}, a = PB.KD[p.pref] || 1; return ((c.tags || 0) + 10 * a) / ((c.outs || 0) + 10) / a; };
  PB.tagGoal = pref => Math.round((PB.KD[pref] || 1) * PB.CT.great * 10) / 10;
  PB.tagHit = (p, tags, outs) => tags > 0 && tags / Math.max(1, outs) >= PB.tagGoal(p.pref) - 1e-9;
  // How often he expects to earn it: about 3 events in 10 for an average player, more for a good one. A big ego counts on it more.
  PB.tagOdds = (p, ego) => Math.max(0.1, Math.min(0.7, 0.3 * Math.pow(PB.kdRel(p), 1.3) * (ego === 2 ? 1.3 : 1)));
  /* What a free agent did before you met him: matches at this level, played out with the same chances the match sim gives, so a
     better player usually has the better ratio and a short record can fool you. level: the strength he played against. */
  PB.pastOf = function (rand, p, level) {
    const yrs = Math.max(1, Math.min(8, (p.age || 20) - 17)), m = 6 + Math.round(yrs * (3 + rand() * 6)), d = PB.ovr(p) - level, k = Math.exp(0.025 * d), a = Math.sqrt(PB.KD[p.pref] || 1);
    let tags = 0, outs = 0, w = 0, pts = 0; const odds = Math.min(0.75, Math.max(0.25, 0.5 + 0.006 * d));
    for (let i = 0; i < m; i++) { const won = rand() < odds, n = rand() < 0.5 ? 2 : 3; if (won) w++; pts += n; for (let j = 0; j < n; j++) { if (rand() < Math.min(0.88, 0.72 / a / Math.sqrt(k))) outs++; [0.5, 0.17].forEach(q => { if (rand() < Math.min(0.9, q * a * Math.sqrt(k) * 1.07)) tags++; }); } }
    return { m, w, pts, tags, outs, surv: pts - outs, t: Math.round(m / 4), tw: 0 };
  };
  PB.egoOf = u => u < 0.6 ? 0 : u < 0.85 ? 1 : 2;
  PB.loyalOf = u => u < 0.3 ? 2 : u < 0.75 ? 1 : 0;
  PB.fameOf = (p, div) => Math.min(1.5, PB.fame(p.car || {}, div || 0, p.soc) / 1500);      // the same fame the rankings show, 0 to 1.5
  // Young and still climbing: cheap now, dear for a long deal. Older: the other way round, he wants the years.
  PB.CT_YEARS = a => a <= 25 ? [0.9, 0.95, 1.05, 1.2, 1.35] : a <= 30 ? [1.05, 1, 1, 1, 1.05] : [1.1, 1, 0.93, 0.88, 0.85];
  PB.ctMax = a => Math.max(1, Math.min(PB.CT.years, PB.AGE.out - a));
  /* The cut a player has in mind, in percent of every prize. c: rating (the average on your team), ego, loyal, win (0 to 1),
     mood (null when nobody reads moods), perks (0 to 1, how well the team does at what he cares about), yrs, promise
     (0 none, 1 a promise, 2 the promise he wants), mine (already on the team), sour (told he could not leave, or lied to). */
  PB.ctNeed = function (p, c) {
    const C = PB.CT, age = p.age == null ? 24 : p.age;
    let v = Math.max(C.lo, Math.min(C.hi, C.base + (PB.ovr(p) - c.rating) * C.slope + C.kd * Math.log2(PB.kdRel(p)))) + 0.7 * PB.fameOf(p, c.div);
    v *= C.ego[c.ego || 0] * PB.CT_YEARS(age)[c.yrs - 1] * (1.12 - 0.24 * c.win) * (1.1 - 0.3 * c.perks);
    if (age <= 23) v *= 0.85; else if (age > 30) v *= Math.max(0.5, 1 - 0.07 * (age - 30));
    if (c.mine && c.loyal === 2) v *= 0.85;
    if (c.mood != null) v *= c.mood >= 75 ? 0.92 : c.mood < 40 ? 1.3 : 1;
    if (c.sour) v *= 1.15;
    v *= c.promise === 2 ? 0.8 : c.promise ? 0.93 : 1;
    return Math.max(C.step, v - (c.bonus || 0) * PB.tagOdds(p, c.ego));      // a bonus he believes he will earn takes the place of some of his cut
  };
  // The offer he is sure to take, rounded up to a step. Below it he may still say yes: luck is his own number, 0 to 1.
  PB.ctSure = need => Math.ceil(need * 1.02 / PB.CT.step - 1e-9) * PB.CT.step;
  PB.ctFace = (cut, need) => cut >= need * 1.02 - 1e-9 ? 2 : cut >= need * 0.85 ? 1 : 0;
  PB.ctTakes = (cut, need, luck) => cut >= need * (0.88 + 0.14 * luck) - 1e-9;
  PB.ageStage = a => a <= PB.AGE.fast ? 'Learns fast' : a < PB.AGE.fade ? 'In his prime' : a >= PB.AGE.out - 1 ? 'Last season' : 'Fading';
  PB.potK = (p, k, staff) => !p.pot ? 1 : Math.max(PB.POT.floor, Math.min(1, (PB.potCeil(p, k, staff) - p[k]) / PB.POT.near));
  // The scout's guess: a range that holds the true number, tighter with a better scout. u2 places the range around it.
  PB.potGuess = (p, k, scoutLv, u2) => { if (!p.pot || !(scoutLv > 0)) return null; const w = Math.max(4, Math.round(28 - 7 * PB.eLv(scoutLv))), lo = Math.round(p.pot[k] - w * u2), a = Math.max(p[k], Math.min(PB.POT.hi - w, lo)); return [a, Math.max(a + w, p.pot[k])]; };
  PB.trainChance = function (v, coach, field) {
    if (v >= 97) return 0;
    const f = field || 0, easy = 50 + 5 * f;
    const base = v < easy ? 1 : Math.max(0.25 + 0.15 * f, 1 - (v - easy) / 45);
    return Math.min(1, base * (1 + 0.2 * PB.eLv(coach)));
  };

  // Support staff, hired for the whole team.
  PB.STAFF_COST = [400, 1500, 5000];
  PB.SCOUT_ACC = [0, 0.55, 0.75, 0.92];
  // Staff can be hired once this tournament has been won (0 = Backyard Brawl). Each hired level draws a weekly wage;
  // a staff member who cannot be paid sits out that week.
  PB.STAFF_TIER = 3;
  PB.STAFF_WAGE = [1, 2.5, 5];     // weekly wage per level, in days of one player's work pay at the top tournament open
  /* Staff are people: a name and a level that never stops climbing. Levels 1 to 3 are worth what they always were; past
     that each level is worth a little less than the one before, so there is always something to gain and never a top. */
  PB.eLv = lv => !(lv > 0) ? 0 : lv <= 3 ? lv : 3 + 3 * (1 - Math.pow(0.85, lv - 3));       // 1, 2, 3, 3.45, 3.83, 4.16 ... toward 6
  PB.scoutAcc = lv => !(lv > 0) ? 0 : lv <= 3 ? PB.SCOUT_ACC[lv] : Math.min(0.99, 0.92 + 0.07 * (1 - Math.pow(0.8, lv - 3)));
  /* Wages follow how good he is, never the league (his call 1/1/27: "the league shouldn't have anything to do with the staff wages").
     STAFF_DAY is the money one unit of STAFF_WAGE is worth. An ordinary deal then pays about 0.7 of it, a third less than a Regional team paid before. */
  PB.STAFF_DAY = 240;
  PB.staffRate = lv => lv > 0 ? Math.round(PB.STAFF_DAY * PB.staffWage(lv) / 10) * 10 : 0;
  PB.staffPay = lv => Math.round(PB.staffRate(lv) * 0.7 / 10) * 10;      // the flat wage where there are no contracts: the home field, and teams below the State League
  PB.staffWage = lv => !(lv > 0) ? 0 : lv <= 3 ? PB.STAFF_WAGE[lv - 1] : 5 + 2 * (lv - 3);
  PB.staffCost = (k, lv) => { const c = (PB.STAFF[k] && PB.STAFF[k].cost) || PB.STAFF_COST; return lv < c.length ? c[lv] : Math.round(c[c.length - 1] * Math.pow(2.5, lv - c.length + 1) / 100) * 100; };   // to go from lv to lv + 1
  /* Staff contracts (1/1/27). Shares of the going rate (PB.staffWage at your level): an ordinary deal is 0.55 a week plus 0.3 in a
     good week, where the flat wage used to be 1. league: a bonus is worth more in a bigger league. off: how many look for work in the off-season. fee: weeks of pay for each season left. */
  PB.SC = { league: [1, 1, 1, 1.25, 1.5, 2], years: 4, stdYears: 2, total: 0.7, bonus: [0, 0.3, 0.6], std: 0.3, step: 0.05, tries: 3, off: 14, fee: 3 };
  // record: the part of his weeks he earned his bonus (null when new). A good one counts on his bonus more, and costs more.
  PB.scNeed = (rate, c) => { const o = c.record == null ? 0.5 : Math.max(0.2, Math.min(0.9, c.record)), climb = c.lv <= 2 ? [0.95, 1, 1.07, 1.14] : [1.03, 1, 0.98, 0.96];
    return rate * Math.max(0.2, PB.SC.total * climb[Math.max(1, Math.min(4, c.yrs)) - 1] * (1.08 - 0.16 * c.win) * (0.88 + 0.24 * o) * (c.loyal ? 0.9 : 1) - c.bonus * o); };
  PB.scSure = (need, rate) => { const s = Math.max(10, Math.round(rate * PB.SC.step / 10) * 10); return Math.ceil(need * 1.02 / s - 1e-9) * s; };
  PB.scFace = (w, need) => w >= need * 1.02 - 1e-9 ? 2 : w >= need * 0.85 ? 1 : 0;
  PB.scTakes = (w, need, luck) => w >= need * (0.88 + 0.14 * luck) - 1e-9;
  PB.staffTitle = (k, lv) => { const L = PB.STAFF[k].levels; return !(lv > 0) ? '' : lv <= L.length ? L[lv - 1] : L[L.length - 1] + ' ' + '★'.repeat(Math.min(5, lv - L.length)) + (lv - L.length > 5 ? '+' + (lv - L.length - 5) : ''); };
  PB.staffXpNeed = lv => 10 + 4 * lv;                                                         // paid weeks on the job before he gets better by himself
  PB.techSell = (lv, disc) => Math.min(0.5 + 0.1 * PB.eLv(lv), (1 - 0.08 * PB.eLv(lv)) * (1 - (disc || 0)) * 0.9);   // never more than nine tenths of what it costs to buy back
  const r1 = v => Math.round(v * 10) / 10, pc = v => Math.round(v * 100);
  PB.STAFF = {
    coach: { name: 'Coach', levels: ['Volunteer parent', 'Former division player', 'Former pro'], blurb: 'Runs practice so training days pay off more often.',
      now: lv => { const e = PB.eLv(lv); return `Training works ${Math.round(20 * e)}% more often, and players are ${Math.round(10 * e)} points likelier to improve after a match.`; },
      fx: lv => { const e = PB.eLv(lv); return [{ l: 'Training', v: '+' + Math.round(20 * e) + '%', f: e / 6 }, { l: 'Match growth', v: '+' + Math.round(10 * e) + '%', f: e / 6 }]; } },
    tech: { name: 'Gear specialist', levels: ['Field tech', 'Certified airsmith', 'Factory tech'], blurb: 'Runs the Gear room: tells you what to buy, finds deals, and leads the research.',
      now: lv => { const e = PB.eLv(lv); return `Markers and parts cost ${Math.round(8 * e)}% less, and selling one gets back ${pc(PB.techSell(lv) / (1 - 0.08 * e))}% of what it costs. Every marker shoots ${r1(2 * e)}% faster. Research costs ${Math.round(100 * PB.labOff(lv))}% less. ${lv < 2 ? 'In the Gear room he picks shop parts.' : lv < 3 ? 'He picks gear for the weather at your next event.' : 'He picks gear for the weather, and the research worth doing.'}`; },
      fx: lv => { const e = PB.eLv(lv); return [{ l: 'Prices', v: '−' + Math.round(8 * e) + '%', f: e / 6 }, { l: 'Fire rate', v: '+' + r1(2 * e) + '%', f: e / 6 }, { l: 'Research', v: '−' + Math.round(100 * PB.labOff(lv)) + '%', f: e / 6 }]; } },
    scout: { name: 'Scout', levels: ['Friend with a camera', 'Tape scout', 'Pro scout'], blurb: 'Reads how far a recruit can go, and calls the other team\'s plan before each match.',
      now: lv => `Calls the other team's plan before each match and is right about ${pc(PB.scoutAcc(lv))}% of the time. Finds ${Math.min(3, lv)} more free agent${lv > 1 ? 's' : ''}${lv > 3 ? ', each rated ' + PB.scoutBonus(lv) + ' higher' : ''}.`,
      fx: lv => [{ l: 'Recruit limits', v: 'within ' + Math.max(4, Math.round(28 - 7 * PB.eLv(lv))), f: PB.eLv(lv) / 6 }, { l: 'Plan calls', v: pc(PB.scoutAcc(lv)) + '%', f: PB.scoutAcc(lv) }, { l: 'Free agents', v: '+' + Math.min(3, lv) + (lv > 3 ? ', +' + PB.scoutBonus(lv) + ' rating' : ''), f: PB.eLv(lv) / 6 }] },
    pit: { name: 'Pit crew', levels: ['Friends and family', 'Trained pit crew', 'Pro pit crew'], blurb: 'Refills pods and air, wipes hits and fixes markers between points.',
      now: lv => { const e = PB.eLv(lv); return lv > 3 ? `Your team gains ${r1(e - 3)} on every stat for each point already played: fresh paint, full air and clean markers every time.` : lv === 3 ? 'Your team loses nothing between points. Late points are played as fresh as the first.' : `Your team loses ${PB.FATIGUE - lv} off every stat for each point already played, instead of ${PB.FATIGUE}.`; },
      fx: lv => { const e = PB.eLv(lv); return [{ l: 'Between points', v: e > 3 ? '+' + r1(e - 3) : e === 3 ? '0' : '−' + (PB.FATIGUE - e), f: e / 6 }]; } },
    mgr: { name: 'Team manager', levels: ['Team parent', 'Part-time manager', 'Full-time general manager'], blurb: 'Signs sponsors, negotiates entry fees, and looks after the players: hiring one turns on player mood.',
      now: lv => `Lets you sign ${Math.min(PB.SPONSORS.length, lv)} sponsor${lv > 1 ? 's' : ''} and takes ${Math.round(10 * PB.eLv(lv))}% off every entry fee.`,
      fx: lv => [{ l: 'Sponsors', v: String(Math.min(PB.SPONSORS.length, lv)), f: Math.min(PB.SPONSORS.length, lv) / PB.SPONSORS.length }, { l: 'Entry fees', v: '−' + Math.round(10 * PB.eLv(lv)) + '%', f: PB.eLv(lv) / 6 }] },
    trainer: { name: 'Athletic trainer', levels: ['First-aid volunteer', 'Certified trainer', 'Sports physio'], blurb: 'Tapes ankles, treats knocks and gets hurt players back sooner.',
      now: lv => `Injuries are ${pc(PB.careRisk(lv))}% less likely, and each week a hurt player has a ${pc(PB.careHeal(lv))}% chance to heal a week faster.`,
      fx: lv => [{ l: 'Injury risk', v: '−' + pc(PB.careRisk(lv)) + '%', f: PB.eLv(lv) / 6 }, { l: 'Faster healing', v: pc(PB.careHeal(lv)) + '%', f: PB.eLv(lv) / 6 }] },
    field: { name: 'Home field', cost: [1000, 4000, 12000], levels: ['Rented practice time', 'Leased home field', 'Your own turf field'], blurb: 'A place to practice. Makes training keep working when stats get high.',
      now: lv => `Training always works up to ${50 + 5 * lv}, and never below ${25 + 15 * lv}%.` }
  };
  PB.careRisk = lv => 0.1 * PB.eLv(lv); PB.careHeal = lv => 0.15 * PB.eLv(lv);
  PB.scoutBonus = lv => lv > 3 ? Math.round((PB.eLv(lv) - 3) * 2) : 0;
  // Staff looking for work this week: a few people, each with a seat he fills and a level. Better divisions draw better people.
  PB.genStaffMarket = function (rand, tierIdx, n) {
    const seats = PB.STAFF_ORDER.filter(k => k !== 'field'), top = Math.max(1, Math.min(9, tierIdx - 1)), out = [];
    for (let i = seats.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)), t = seats[i]; seats[i] = seats[j]; seats[j] = t; }      // a different seat each, while there are seats left
    for (let i = 0; i < (n || 4); i++) out.push({ id: 1 + Math.floor(rand() * 1e9), k: seats[i % seats.length], n: FIRST[Math.floor(rand() * FIRST.length)] + ' ' + LAST[Math.floor(rand() * LAST.length)], lv: 1 + Math.floor(Math.pow(rand(), 1.6) * top) });
    return out;
  };
  PB.staffName = rand => FIRST[Math.floor(rand() * FIRST.length)] + ' ' + LAST[Math.floor(rand() * LAST.length)];
  // What it costs to sign someone at that level: less than training your own person up to it.
  PB.staffFee = (k, lv) => { let t = 0; for (let i = 0; i < lv; i++) t += PB.staffCost(k, i); return Math.round(t * 0.7 / 10) * 10; };
  PB.priceFor = (it, tech, disc) => Math.round(it.price * (1 - 0.08 * PB.eLv(tech)) * (1 - (disc || 0)) / 10) * 10;
  PB.STAFF_ORDER = ['coach', 'tech', 'scout', 'pit', 'mgr', 'trainer', 'field'];
  // Sponsors: win a tournament to qualify, then your manager can sign the deal. Paid once a week.
  PB.SPONSORS = [
    { id: 's0', name: 'Slicewagon Pizza', tier: 0, pay: 60 },
    { id: 's1', name: 'Ridgeline Sports', tier: 1, pay: 160 },
    { id: 's2', name: 'Splatline Paint Co.', tier: 2, pay: 450 },
    { id: 's3', name: 'Ironbark Markers', tier: 3, disc: 0.15 },
    { id: 's4', name: 'Thunderpop Energy', tier: 4, pay: 2200 },
    { id: 's5', name: 'Summit Tour', tier: 5, pay: 5500 }
  ];
  PB.sellFor = (it, tech, disc) => Math.round(it.price * PB.techSell(tech, disc));   // was 80% at level 3 against a 76% price: a money loop. Now always under the price.
  // How likely each plan is, from the team's usual style and (if there is one) the scout's call for this match.
  PB.planWeights = function (style, report, q) {
    const plans = ['rush', 'hold', 'flank'], w = {};
    let tot = 0;
    plans.forEach(p => { let v = p === style ? 0.65 + 0.35 / 3 : 0.35 / 3; if (report && q) v *= p === report ? q : (1 - q) / 2; w[p] = v; tot += v; });
    plans.forEach(p => { w[p] /= tot; });
    return w;
  };
  PB.scoutReport = function (rand, plan, q) {
    if (!q) return null;
    if (rand() < q) return plan;
    const others = ['rush', 'hold', 'flank'].filter(p => p !== plan);
    return others[Math.floor(rand() * 2)];
  };
  PB.PREP_DAYS = 5;
  PB.trainCost = v => Math.round((30 + v * v / 8) / 10) * 10;
  PB.TRAIN_STEP = 2;

  PB.TIERS = [
    { name: 'Backyard Brawl', size: 4, fee: 0, prize: 400, rating: 38 },
    { name: 'County Open', size: 4, fee: 100, prize: 1000, rating: 51 },
    { name: 'State Cup', size: 8, fee: 300, prize: 2600, rating: 64 },
    { name: 'Regional Major', size: 8, fee: 800, prize: 6500, rating: 76 },
    { name: 'National Championship', size: 8, fee: 2000, prize: 15000, rating: 86 },
    { name: 'World Cup', size: 8, fee: 5000, prize: 35000, rating: 94 }
  ];
  // Seasons: every World Cup title starts a new season. Each season the whole field is a little better and the money is bigger.
  PB.TIERS0 = PB.TIERS.map(t => Object.assign({}, t));
  PB.SEASON_RATING = 1.5; PB.SEASON_RATING_MAX = 6; PB.SEASON_MONEY = 0.2; PB.SEASON_MONEY_MAX = 3;
  PB.setSeason = function (n) {
    n = Math.max(1, n | 0);
    const bump = Math.min(PB.SEASON_RATING_MAX, Math.round(PB.SEASON_RATING * (n - 1))), mult = Math.min(PB.SEASON_MONEY_MAX, 1 + PB.SEASON_MONEY * (n - 1));
    PB.TIERS.forEach((t, i) => { const b = PB.TIERS0[i]; t.rating = Math.min(98, b.rating + bump); t.prize = Math.round(b.prize * mult / 50) * 50; t.fee = Math.round(b.fee * mult / 10) * 10; });
    PB.season = n;
  };
  PB.RUNNER_UP = 0.35;
  PB.MATCH_BONUS = 0.15;
  PB.roundName = function (size, round) {
    const left = size / Math.pow(2, round);
    return left === 2 ? 'Final' : left === 4 ? 'Semifinal' : 'Quarterfinal';
  };

  PB.genOpponents = function (rand, tier, n, size) {
    const names = LOCALS.slice();
    const out = [];
    const lv = Math.max(0, PB.TIERS.indexOf(tier) >= 0 ? PB.TIERS.indexOf(tier) : PB.TIERS.findIndex(t => t.name === tier.name)); // tougher fields carry better markers. A copy of a tier (a hosted event with its own size) is found by name.
    // World teams of this strength turn up as themselves. The rest of the field is local sides, which are nobody in particular.
    const real = PB.WORLD.filter(t => t.div === lv && Math.abs(PB.TIERS0[lv].rating + [-3, -1, 1, 3][t.i % 4] - tier.rating) <= 4);
    while (out.length < n && real.length) out.push(PB.worldTeam(real.splice(Math.floor(rand() * real.length), 1)[0].i, size));
    for (let i = out.length; i < n; i++) {
      const name = names.splice(Math.floor(rand() * names.length), 1)[0];
      const target = tier.rating + ri(rand, -3, 3);
      const players = PB.rolesFor(size).map(r => {
        const p = PB.genPlayer(rand, target, 0); p.pref = r;
        return { name: p.name, spd: p.spd, acc: p.acc, sta: p.sta, rof: 1 + 0.09 * lv, run: 0.3 + 0.08 * lv, fp: 2 * lv };
      });
      const drop = PB.FATIGUE - Math.min(3, Math.ceil(lv * 0.6));   // better fields bring better pit crews
      out.push({ name, style: pick(rand, ['rush', 'hold', 'flank']), players, rating: PB.rating(players), drop });
    }
    for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)), t = out[i]; out[i] = out[j]; out[j] = t; }
    return out;
  };
  // Opponents follow their style 65% of the time.
  PB.oppPlan = function (rand, style) {
    return rand() < 0.65 ? style : pick(rand, ['rush', 'hold', 'flank']);
  };

  PB.genMarket = function (rand, tierIdx, nextId, extra) {
    const base = PB.TIERS[Math.min(tierIdx, PB.TIERS.length - 1)].rating;
    const out = [];
    for (let i = 0; i < 3 + Math.min(3, extra || 0); i++) out.push(PB.genPlayer(rand, base + ri(rand, -4, 8) + PB.scoutBonus(extra || 0), nextId + i));
    out.forEach(p => { p.wants = PB.assignWants(rand, ['improve', 'improve'].concat(tierIdx >= 2 ? ['lux'] : [])); });   // a scout finds up to three more, and past level 3 better ones
    return out;
  };


  /* ---------- What players want, mood and health ---------- */
  // Every player has two or three things he plays for besides money. Meeting them lifts his mood each week;
  // ignoring them drags it down. Health is energy: training, work and matches use it, rest days restore it.
  PB.WANT_KEYS = ['play', 'pos', 'win', 'gear', 'train', 'stage', 'rest'];
  // Two more that only recruits bring (12/30): one wants to get better and learns faster for it, one wants to fly first class.
  PB.IMPROVE = { days: 2, k: 1.25 };
  PB.WANT_NAME = { play: 'Playing time', pos: 'His position', win: 'Winning', gear: 'Good gear', train: 'Serious practice', stage: 'The big stage', rest: 'Time off', improve: 'Getting better', lux: 'First class travel' };
  PB.GEAR_WANT = [100, 400, 1200, 2500, 5000, 9000];      // marker value a gear-minded player expects, by top tournament open
  PB.ENERGY = { train: -6, work: -4, rest: 30, match: -5 };
  PB.MOOD_STEP = { met: 4, unmet: -8, champion: 5, settle: 0.2 };   // settle: each week mood drifts a fifth of the way back toward 60
  PB.WEEKEND_REST = 15;                                             // health everyone gets back between weeks
  const cash = n => '$' + Math.round(n).toLocaleString('en-US');
  PB.assignWants = function (rand, extra) {
    const pool = PB.WANT_KEYS.concat(extra || []), out = [], n = rand() < 0.5 ? 2 : 3;
    while (out.length < n && pool.length) {
      const k = pool.splice(Math.floor(rand() * pool.length), 1)[0];
      if (out.includes(k)) continue;                 // 'improve' is in the hat twice, so hungry players are not rare
      if ((k === 'play' && out.includes('pos')) || (k === 'pos' && out.includes('play'))) continue;   // too alike to pair
      out.push(k);
    }
    return out;
  };
  PB.markerValue = m => m ? PB.ITEM[m.model].price + PB.PART_SLOTS.reduce((s, k) => s + PB.ITEM[m[k]].price, 0) : 0;
  PB.wantStatus = function (S, p, k) {
    const sl = S.lineup.indexOf(p.id), top = Math.min(S.unlocked, PB.TIERS.length - 1);
    // Playing time is about matches he actually played, in any size of event: this week or last (p.pw is the week, p.pr the spot).
    const played = p.pw != null && (S.week || 1) - p.pw <= 1, role = sl >= 0 ? PB.SLOTS[sl] : played ? p.pr : null;
    if (k === 'play') return sl >= 0 ? { ok: true, note: 'In the lineup.' } : played ? { ok: true, note: 'Played ' + ((S.week || 1) === p.pw ? 'this week.' : 'last week.') } : { ok: false, note: 'On the bench. He wants to play.' };
    if (k === 'pos') return role === p.pref ? { ok: true, note: 'Playing ' + PB.SLOT_NAME[p.pref] + ', his best spot.' }
      : { ok: false, note: 'Best at ' + PB.SLOT_NAME[p.pref] + ', but ' + (role ? 'playing ' + PB.SLOT_NAME[role] : 'on the bench') + '.' };
    if (k === 'win') {
      const f = (S.form || []).slice(-5), w = f.reduce((a, b) => a + b, 0);
      if (f.length < 2) return { ok: true, note: 'Too early to judge.' };
      return w * 2 >= f.length ? { ok: true, note: 'Won ' + w + ' of the last ' + f.length + ' matches.' } : { ok: false, note: 'Won only ' + w + ' of the last ' + f.length + '. He wants to win at least half.' };
    }
    if (k === 'gear') {
      const v = PB.markerValue(S.markers.find(m => m.pid === p.id)), need = PB.GEAR_WANT[top];
      return v >= need ? { ok: true, note: 'Carries a marker worth ' + cash(v) + '.' } : { ok: false, note: 'Wants a marker worth ' + cash(need) + ' or more. His is worth ' + cash(v) + '.' };
    }
    if (k === 'train') {
      const have = S.staff.coach + S.staff.field, need = 1 + Math.floor(top / 2);
      return have >= need ? { ok: true, note: 'Coach and home field are good enough for now.' } : { ok: false, note: 'Wants better practice: coach and home field levels adding up to ' + need + '. Now ' + have + '.' };
    }
    if (k === 'stage') {
      if (S.lastTier == null) return { ok: true, note: 'No tournament played yet.' };
      return S.lastTier >= top ? { ok: true, note: 'Last tournament was the biggest one open to you.' } : { ok: false, note: 'Wants the ' + PB.TIERS[top].name + ', not smaller events.' };
    }
    if (k === 'improve') {
      if (['spd', 'acc', 'sta'].every(q => p[q] >= 97 || (p.pot && p[q] >= PB.potCeil(p, q, S.staff)))) return { ok: true, note: 'He is as good as he can get, and proud of it.' };
      const n = p.trn || 0; return { ok: n >= PB.IMPROVE.days, note: 'Trained ' + n + ' of the ' + PB.IMPROVE.days + ' days he wants each week.' };
    }
    if (k === 'lux') { const t = S.trip; if (!t || t.wk !== (S.week || 1)) return { ok: true, note: 'No trip this week.' };
      return t.first ? { ok: true, note: 'Flew first class this week.' } : { ok: false, note: 'Flew economy this week. He wants first class.' }; }
    const r = p.rested || 0;
    return r > 0 ? { ok: true, note: 'Had ' + r + ' rest day' + (r > 1 ? 's' : '') + ' this week.' } : { ok: false, note: 'No rest day yet this week.' };
  };
  PB.moodLevel = m => m >= 75 ? { name: 'Fired up', d: 2, train: 1.1, cls: 'good' } : m >= 40 ? { name: 'Steady', d: 0, train: 1, cls: 'ok' } : m >= 25 ? { name: 'Unhappy', d: -2, train: 0.85, cls: 'bad' } : { name: 'Wants out', d: -4, train: 0.85, cls: 'bad' };
  PB.healthLevel = h => h >= 60 ? { name: 'Fresh', d: 0, cls: 'good' } : h >= 40 ? { name: 'Tired', d: -2, cls: 'ok' } : h >= 20 ? { name: 'Worn down', d: -5, cls: 'bad' } : { name: 'Exhausted', d: -9, cls: 'bad' };
  // Points added to (or taken off) every stat in a match because of mood and health.
  PB.formDelta = p => (p.mood == null ? 0 : PB.moodLevel(p.mood).d) + (p.health == null ? 0 : PB.healthLevel(p.health).d);
  /* Injuries. A knock picked up in a match: one stat is down while it lasts and it heals a week at a time. Tired players
     get hurt far more often, so rest is what prevents them. A hurt player can still play; it may get worse. */
  PB.INJURIES = [
    { n: 'Twisted ankle', k: 'spd', w: [1, 2] }, { n: 'Pulled hamstring', k: 'spd', w: [2, 3] }, { n: 'Tweaked knee', k: 'spd', w: [2, 4] },
    { n: 'Sore shoulder', k: 'acc', w: [1, 2] }, { n: 'Sprained wrist', k: 'acc', w: [1, 3] }, { n: 'Jammed finger', k: 'acc', w: [1, 1] },
    { n: 'Bruised ribs', k: 'sta', w: [1, 2] }, { n: 'Sore back', k: 'sta', w: [1, 3] }
  ];
  PB.INJ = { base: 0.012, tired: 0.10, pen: 15, worse: 0.3, max: 6, restDays: 2 };
  PB.injuryRisk = (p, care) => (PB.INJ.base + PB.INJ.tired * Math.pow(1 - clamp(p.health == null ? 100 : p.health, 0, 100) / 100, 2)) * (1 - PB.careRisk(care || 0)) * (p.age > 30 ? 1 + PB.AGE.hurt * (p.age - 30) : 1);
  PB.injure = function (rand) { const d = PB.INJURIES[Math.floor(rand() * PB.INJURIES.length)]; return { n: d.n, k: d.k, w: d.w[0] + Math.floor(rand() * (d.w[1] - d.w[0] + 1)), f: 1 }; };   // f: fresh, picked up this week
  // One week of healing: a week comes off, and a second one when he rested enough days. The week it happened in does not
  // count: a one-week knock picked up on Saturday keeps him out of next week's match, not zero matches.
  PB.healWeek = function (p, care, rand) {
    if (!p.inj) return false;
    if (p.inj.f) { delete p.inj.f; p.inj.r = 0; return false; }
    p.inj.w -= 1 + ((p.inj.r || 0) >= PB.INJ.restDays ? 1 : 0) + (care && rand && rand() < PB.careHeal(care) ? 1 : 0); p.inj.r = 0;   // the trainer can take a week off too
    if (p.inj.w <= 0) { delete p.inj; return true; }
    return false;
  };
  PB.moodTrain = p => p.mood == null ? 1 : PB.moodLevel(p.mood).train;
  // End of week: every want is checked once and mood moves. Returns what changed, for the locker-room report.
  /* Free will (1/1/27, his rule: rare, "a major discrepancy"). p.sw counts the weeks of a season and how often each want was missed.
     He is fed up when one of his two main wants was missed nearly every week of a long season and his mood is on the floor. */
  PB.FED = { weeks: 8, miss: 0.85, mood: 35 };
  PB.wantWeek = S => S.players.forEach(p => { const w = p.sw || (p.sw = { n: 0, x: {} }); w.n++; (p.wants || []).forEach(k => { if (!PB.wantStatus(S, p, k).ok) w.x[k] = (w.x[k] || 0) + 1; }); });
  PB.fedUp = (p, early) => { const w = p.sw; if (!w || w.n < (early || PB.FED.weeks) || !(p.mood < PB.FED.mood)) return ''; return (p.wants || []).slice(0, 2).find(k => (w.x[k] || 0) >= w.n * PB.FED.miss) || ''; };
  PB.weekMood = function (S, champion) {
    return S.players.map(p => {
      let d = champion ? PB.MOOD_STEP.champion : 0;
      const unmet = [];
      (p.wants || []).forEach(k => { const ok = PB.wantStatus(S, p, k).ok; d += ok ? PB.MOOD_STEP.met : PB.MOOD_STEP.unmet; if (!ok) unmet.push(PB.WANT_NAME[k]); });
      const was = p.mood == null ? 60 : p.mood;
      d += Math.round((60 - was) * PB.MOOD_STEP.settle);
      p.mood = clamp(was + d, 0, 100);
      p.health = Math.min(100, (p.health == null ? 100 : p.health) + PB.WEEKEND_REST);
      p.rested = 0; p.trn = 0;
      return { n: p.name, d, mood: p.mood, unmet };
    });
  };

  PB.newGame = function (rand, name, color) {
    const players = PB.SLOTS.map((r, i) => {
      const p = PB.genPlayer(rand, 40, i + 1); p.pref = r;
      p.spd = clamp(p.spd, 32, 50); p.acc = clamp(p.acc, 32, 50); p.sta = clamp(p.sta, 32, 50);
      return p;
    });
    return {
      v: 1, name, color, cash: 300, players, lineup: players.map(p => p.id),
      gear: { cleats: 0, mask: 0 }, unlocked: 0, trophies: PB.TIERS.map(() => 0),
      wins: 0, losses: 0, plan: 'hold', market: PB.genMarket(rand, 0, 10), nextId: 20, tour: null, last: null, day: 1, jobs: {}, dayLog: null,
      markers: players.map((p, i) => PB.newMarker(i + 1, p.id)), nextMk: 4, bag: {},
      staff: { coach: 0, tech: 0, scout: 0, pit: 0, mgr: 0, trainer: 0, field: 0 }, sponsors: [], weekPay: 0, week: 1, form: [], lastTier: null, moodLog: null, jobBack: {},
      gid: Math.floor(rand() * 1e9).toString(36) + Date.now().toString(36), t: 0
    };
  };

  /* ---- Hosting your own tournament. Everything a host decides, and what each choice costs and brings. Money is sized
     by the tournament level the teams come from (P = that level's prize, F = its entry fee). ---- */
  PB.HOST = {
    size: [{ n: '4 teams', v: 4, draw: 1 }, { n: '8 teams', v: 8, draw: 1.3 }],
    inv: [{ n: 'Local clubs', d: -1, draw: 0.7, pays: 1, app: 0 }, { n: 'League teams', d: 0, draw: 1, pays: 1, app: 0 }, { n: 'Big names', d: 1, draw: 1.5, pays: 0, app: 0.12 }],   // big names do not pay to enter: you pay them to come
    purse: [{ n: 'Small', k: 0.3, draw: 0.85 }, { n: 'Standard', k: 0.6, draw: 1 }, { n: 'Big', k: 1, draw: 1.25 }],
    refs: [{ n: 'Volunteers', k: 0, q: 0 }, { n: 'Certified refs', k: 0.06, q: 1 }, { n: 'Pro crew', k: 0.15, q: 2 }],
    prep: [{ n: 'As it is', k: 0, q: 0 }, { n: 'Fresh lines and nets', k: 0.05, q: 1 }, { n: 'Full dress', k: 0.12, q: 2 }],
    tix: [{ n: 'Free', p: 0, dem: 1 }, { n: '$5', p: 5, dem: 0.75 }, { n: '$10', p: 10, dem: 0.5 }],
    seats: [60, 250, 800, 2500]                          // room for a crowd by seating level; level 0 is standing room along the netting
  };
  PB.hostSeats = l => { const s = PB.HOST.seats, n = Math.max(0, l | 0); return n < s.length ? s[n] : s[3] + 1000 * (n - 3); };   // no top level: 1,000 more seats each
  PB.HOST_KEYS = ['size', 'inv', 'purse', 'refs', 'prep', 'tix'];
  PB.hostPick = c => { const o = {}; PB.HOST_KEYS.forEach(k => { const v = c && c[k]; o[k] = PB.HOST[k][v] ? v : (k === 'size' ? 0 : 1); }); return o; };
  // The plan for an event: what it costs now, the crowd it should draw and what comes in. o: { tier, fans, stands, conc, head }.
  PB.hostPlan = function (c, o) {
    c = PB.hostPick(c);
    const H = PB.HOST, size = H.size[c.size], inv = H.inv[c.inv], purse = H.purse[c.purse], refs = H.refs[c.refs], prep = H.prep[c.prep], tix = H.tix[c.tix];
    const base = clamp(o.tier | 0, 0, PB.TIERS.length - 1), tier = clamp(base + inv.d, 0, PB.TIERS.length - 1), T = PB.TIERS[base], r10 = v => Math.round(v / 10) * 10;
    const stars = 1 + refs.q + prep.q, seats = PB.hostSeats(o.stands);
    const want = ((o.fans || 0) * 0.25 + 40 * (base + 1)) * size.draw * inv.draw * purse.draw * (0.7 + 0.1 * stars) * tix.dem;
    const crowd = Math.round(Math.min(seats, want)), others = size.v - 1;
    const out = { tier, size: size.v, stars, seats, want: Math.round(want), crowd,
      cost: r10(T.prize * (refs.k + prep.k)) + r10(T.prize * inv.app) * others,           // paid when you announce it
      purse: r10(T.prize * purse.k),                                                       // paid out at the end, unless your own team wins it
      entry: r10(T.fee * inv.pays) * others, gate: crowd * tix.p, food: Math.max(0, Math.round(crowd * (o.head == null ? 1.5 * (o.conc | 0) : o.head))),   // head: what one person spends on his own menu, less the cost of the food
     
      fans: Math.round(crowd * 0.15 * stars / 3) };
    out.take = out.entry + out.gate + out.food;
    return out;
  };

  /* ---- How the team looks. Drawing helpers shared by the manager and the 3D game. They touch nothing but the canvas
     context they are handed. Every pattern, shoe and number here is our own drawing: no real brand's marks. ---- */
  PB.KIT_PATS = [
    { k: 'solid', n: 'Solid', lv: 0 }, { k: 'sash', n: 'Sash', lv: 0 }, { k: 'halves', n: 'Halves', lv: 0 },
    { k: 'stripes', n: 'Stripes', lv: 1 }, { k: 'hoops', n: 'Hoops', lv: 1 },
    { k: 'chevron', n: 'Chevron', lv: 2 }, { k: 'splat', n: 'Splat', lv: 2 }, { k: 'fade', n: 'Fade', lv: 3 }
  ];
  PB.KIT_COLORS = ['#ffffff', '#14171a', '#e7c14b', '#e2265b', '#2f7fe0', '#1f9d62', '#f08a24', '#7b4fd6', '#9aa3ab', '#12b5b0'];
  PB.LENS = [{ n: 'Smoke', c: '#3a4656' }, { n: 'Amber', c: '#e0932b' }, { n: 'Blue', c: '#3f8fe0' }, { n: 'Green', c: '#39b36b' }, { n: 'Rose', c: '#e06a8a' }];
  PB.SHOE_STYLES = ['Low', 'Mid', 'High', 'Trail'];
  const hexRGB = h => { const m = /^#?([0-9a-f]{6})$/i.exec(String(h || '')); const n = m ? parseInt(m[1], 16) : 0x888888; return [n >> 16 & 255, n >> 8 & 255, n & 255]; };
  PB.isLight = h => { const c = hexRGB(h); return c[0] * 0.299 + c[1] * 0.587 + c[2] * 0.114 > 150; };
  PB.ink = h => PB.isLight(h) ? '#14171a' : '#ffffff';
  // The look a save carries, with every gap filled in. Works for a save from before uniforms existed.
  PB.kitOf = function (S) {
    const k = (S && S.kit) || {}, c1 = (S && S.color) || '#e2265b', sh = k.shoe || {}, ma = k.mask || {};
    return { pat: PB.KIT_PATS.some(p => p.k === k.pat) ? k.pat : 'solid', c1, c2: /^#[0-9a-f]{6}$/i.test(k.c2 || '') ? k.c2 : (PB.isLight(c1) ? '#14171a' : '#ffffff'), seed: 7,
      name: String(k.name || '').slice(0, 18), st: PB.KIT_CUTS[k.st] ? k.st : 0, c3: /^#[0-9a-f]{6}$/i.test(k.c3 || '') ? k.c3 : '#2b3036',      // c3: the pants
      lens: PB.LENS[k.lens] ? k.lens : 0, shell: k.shell ? 1 : 0,
      mask: { name: String(ma.name || '').slice(0, 18), st: PB.MASK_STYLES[ma.st] ? ma.st : 0, c1: /^#[0-9a-f]{6}$/i.test(ma.c1 || '') ? ma.c1 : k.shell ? c1 : '#14171a', c2: /^#[0-9a-f]{6}$/i.test(ma.c2 || '') ? ma.c2 : k.shell ? '#14171a' : c1 },
      shoe: { name: String(sh.name || '').slice(0, 18), st: PB.SHOE_STYLES[sh.st] ? sh.st : 0, c1: /^#[0-9a-f]{6}$/i.test(sh.c1 || '') ? sh.c1 : '#14171a', c2: /^#[0-9a-f]{6}$/i.test(sh.c2 || '') ? sh.c2 : c1,
        lace: PB.SHOE_LACES[sh.lace] ? sh.lace : 0, c3: /^#[0-9a-f]{6}$/i.test(sh.c3 || '') ? sh.c3 : '#ffffff' } };
  };
  // A made-up kit for a team that has none of its own: the same name always gets the same one.
  PB.kitFor = function (name, color) {
    let h = 0; String(name || '').split('').forEach(ch => { h = (h * 31 + ch.charCodeAt(0)) >>> 0; });
    const pats = ['solid', 'sash', 'halves', 'stripes', 'hoops', 'chevron'], c2 = PB.isLight(color) ? ['#14171a', '#2f7fe0', '#e2265b'][h % 3] : ['#ffffff', '#e7c14b', '#9aa3ab'][h % 3];
    return { pat: pats[(h >>> 3) % pats.length], c1: color, c2, seed: 1 + h % 97, lens: h % PB.LENS.length, shell: 0, shoe: { name: '', st: 0, c1: '#14171a', c2: color } };
  };
  // Paint the cloth: the pattern inside one rectangle. back: the same pattern as seen from behind.
  PB.kitFill = function (ctx, x, y, w, h, kit, back) {
    const pat = kit.pat;
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
    ctx.fillStyle = kit.c1; ctx.fillRect(x, y, w, h); ctx.fillStyle = kit.c2;
    if (pat === 'sash') { const bw = w * 0.3; ctx.beginPath(); if (!back) { ctx.moveTo(x - bw * 0.3, y); ctx.lineTo(x + bw * 0.7, y); ctx.lineTo(x + w + bw * 0.3, y + h); ctx.lineTo(x + w - bw * 0.7, y + h); } else { ctx.moveTo(x + w + bw * 0.3, y); ctx.lineTo(x + w - bw * 0.7, y); ctx.lineTo(x - bw * 0.3, y + h); ctx.lineTo(x + bw * 0.7, y + h); } ctx.closePath(); ctx.fill(); }
    else if (pat === 'halves') ctx.fillRect(back ? x : x + w / 2, y, w / 2, h);
    else if (pat === 'stripes') { const n = 4, sw = w / (n * 2 + 1); for (let i = 0; i < n; i++) ctx.fillRect(x + sw * (1 + i * 2), y, sw, h); }
    else if (pat === 'hoops') { const n = 3, sh = h / (n * 2 + 1); for (let i = 0; i < n; i++) ctx.fillRect(x, y + sh * (1 + i * 2), w, sh); }
    else if (pat === 'chevron') { const t = h * 0.15, y0 = y + h * 0.16; ctx.beginPath(); ctx.moveTo(x, y0); ctx.lineTo(x + w / 2, y0 + h * 0.26); ctx.lineTo(x + w, y0); ctx.lineTo(x + w, y0 + t); ctx.lineTo(x + w / 2, y0 + h * 0.26 + t); ctx.lineTo(x, y0 + t); ctx.closePath(); ctx.fill(); }
    else if (pat === 'splat') { const r = PB.rng((kit.seed || 7) + (back ? 50 : 0)); for (let i = 0; i < 8; i++) { const cx = x + r() * w, cy = y + r() * h, rr = (0.05 + r() * 0.08) * w; ctx.beginPath(); ctx.arc(cx, cy, rr, 0, 7); ctx.fill(); for (let j = 0; j < 5; j++) { const a = r() * 6.28, d = rr * (1.1 + r() * 0.9); ctx.beginPath(); ctx.arc(cx + Math.cos(a) * d, cy + Math.sin(a) * d, rr * (0.15 + r() * 0.25), 0, 7); ctx.fill(); } } }
    else if (pat === 'fade') { const g = ctx.createLinearGradient(0, y, 0, y + h); g.addColorStop(0.15, kit.c1); g.addColorStop(1, kit.c2); ctx.fillStyle = g; ctx.fillRect(x, y, w, h); }
    ctx.restore();
  };
  // Block letters with an outline, so a number or a name reads on any pattern. Shrinks to fit maxW.
  PB.kitText = function (ctx, text, cx, cy, size, maxW, kit) {
    const ink = PB.ink(kit.c1), edge = ink === '#ffffff' ? '#14171a' : '#ffffff';
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
    const font = s => { ctx.font = '900 ' + s + 'px Impact, "Arial Black", "Helvetica Neue", Arial, sans-serif'; };
    font(size); const w = ctx.measureText(text).width; if (maxW && w > maxW) { size *= maxW / w; font(size); }
    ctx.lineWidth = Math.max(1.5, size * 0.16); ctx.strokeStyle = edge; ctx.strokeText(text, cx, cy); ctx.fillStyle = ink; ctx.fillText(text, cx, cy); ctx.restore();
  };
  // A jersey laid flat, front or back, on a canvas W by H. o: { back, num, name, chest }.
  PB.jerseyDraw = function (ctx, W, H, kit, o) {
    o = o || {}; const X = v => v * W, Y = v => v * H;
    const body = () => { ctx.beginPath(); ctx.moveTo(X(0.37), Y(0.05)); ctx.quadraticCurveTo(X(0.5), Y(o.back ? 0.09 : 0.15), X(0.63), Y(0.05));
      ctx.lineTo(X(0.8), Y(0.1)); ctx.lineTo(X(0.985), Y(0.53)); ctx.lineTo(X(0.86), Y(0.6)); ctx.lineTo(X(0.765), Y(0.37));
      ctx.lineTo(X(0.765), Y(0.955)); ctx.lineTo(X(0.235), Y(0.955)); ctx.lineTo(X(0.235), Y(0.37));
      ctx.lineTo(X(0.14), Y(0.6)); ctx.lineTo(X(0.015), Y(0.53)); ctx.lineTo(X(0.2), Y(0.1)); ctx.closePath(); };
    ctx.clearRect(0, 0, W, H); ctx.lineJoin = 'round';
    ctx.save(); body(); ctx.clip();
    ctx.fillStyle = kit.c1; ctx.fillRect(0, 0, W, H);
    PB.kitFill(ctx, X(0.235), 0, X(0.53), H, kit, o.back);
    ctx.fillStyle = kit.c2;                                             // cuffs and hem
    [[0.985, 0.53, 0.86, 0.6, 0.838, 0.548, 0.962, 0.478], [0.015, 0.53, 0.14, 0.6, 0.162, 0.548, 0.038, 0.478]].forEach(q => { ctx.beginPath(); ctx.moveTo(X(q[0]), Y(q[1])); ctx.lineTo(X(q[2]), Y(q[3])); ctx.lineTo(X(q[4]), Y(q[5])); ctx.lineTo(X(q[6]), Y(q[7])); ctx.closePath(); ctx.fill(); });
    ctx.fillRect(X(0.235), Y(0.915), X(0.53), Y(0.04));
    ctx.strokeStyle = 'rgba(0,0,0,.28)'; ctx.lineWidth = Math.max(1, W * 0.008);                 // the seams where the sleeves join
    [[0.235, 0.37, 0.3, 0.1], [0.765, 0.37, 0.7, 0.1]].forEach(q => { ctx.beginPath(); ctx.moveTo(X(q[0]), Y(q[1])); ctx.lineTo(X(q[2]), Y(q[3])); ctx.stroke(); });
    ctx.restore();
    ctx.strokeStyle = kit.c2; ctx.lineWidth = Math.max(2, W * 0.035); ctx.beginPath(); ctx.moveTo(X(0.37), Y(0.05)); ctx.quadraticCurveTo(X(0.5), Y(o.back ? 0.09 : 0.15), X(0.63), Y(0.05)); ctx.stroke();   // collar
    body(); ctx.lineWidth = Math.max(1.5, W * 0.016); ctx.strokeStyle = '#14171a'; ctx.stroke();
    if (o.back) { if (o.name) PB.kitText(ctx, String(o.name).toUpperCase(), X(0.5), Y(0.24), H * 0.085, X(0.42), kit); if (o.num != null) PB.kitText(ctx, String(o.num), X(0.5), Y(0.56), H * 0.36, X(0.44), kit); }
    else { if (o.chest) PB.kitText(ctx, String(o.chest).toUpperCase(), X(0.5), Y(0.34), H * 0.1, X(0.44), kit); if (o.num != null) PB.kitText(ctx, String(o.num), X(0.5), Y(0.58), H * 0.2, X(0.3), kit); }
  };
  // A shoe from the side, on a canvas W by H. Four cuts; the colours are the upper and the trim.
  PB.shoeDraw = function (ctx, W, H, shoe) {
    const st = shoe.st | 0, X = v => v * W, Y = v => v * H, top = [0.5, 0.42, 0.2, 0.46][st], sole = st === 3 ? 0.13 : 0.08;
    ctx.clearRect(0, 0, W, H); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    const base = 0.86 - sole;                                          // where the upper meets the sole
    if (st !== 3) { ctx.fillStyle = '#14171a'; [0.2, 0.34, 0.5, 0.66, 0.8].forEach(x => { ctx.beginPath(); ctx.moveTo(X(x - 0.03), Y(0.86)); ctx.lineTo(X(x + 0.03), Y(0.86)); ctx.lineTo(X(x + 0.015), Y(0.95)); ctx.lineTo(X(x - 0.015), Y(0.95)); ctx.closePath(); ctx.fill(); }); }
    ctx.fillStyle = st === 3 ? '#f1ede4' : '#23282d'; ctx.strokeStyle = '#14171a'; ctx.lineWidth = Math.max(1.5, W * 0.012);
    ctx.beginPath(); ctx.moveTo(X(0.08), Y(base)); ctx.lineTo(X(0.9), Y(base)); ctx.quadraticCurveTo(X(0.97), Y(base + sole * 0.5), X(0.9), Y(0.86)); ctx.lineTo(X(0.1), Y(0.86)); ctx.quadraticCurveTo(X(0.05), Y(base + sole * 0.5), X(0.08), Y(base)); ctx.closePath(); ctx.fill(); ctx.stroke();
    if (st === 3) { ctx.strokeStyle = '#14171a'; for (let i = 0; i < 9; i++) { ctx.beginPath(); ctx.moveTo(X(0.14 + i * 0.085), Y(0.86)); ctx.lineTo(X(0.17 + i * 0.085), Y(0.9)); ctx.stroke(); } }
    const upper = () => { ctx.beginPath(); ctx.moveTo(X(0.08), Y(base)); ctx.quadraticCurveTo(X(0.05), Y(top + 0.1), X(0.12), Y(top)); ctx.lineTo(X(0.34), Y(top)); ctx.quadraticCurveTo(X(0.4), Y(top + 0.14), X(0.52), Y(base - 0.3 + (st === 2 ? 0.08 : 0))); ctx.quadraticCurveTo(X(0.8), Y(base - 0.22), X(0.93), Y(base - 0.04)); ctx.lineTo(X(0.9), Y(base)); ctx.closePath(); };
    ctx.fillStyle = shoe.c1; upper(); ctx.fill();
    ctx.save(); upper(); ctx.clip(); ctx.fillStyle = shoe.c2;
    ctx.beginPath(); ctx.moveTo(X(0.72), Y(base)); ctx.quadraticCurveTo(X(0.78), Y(base - 0.2), X(0.99), Y(base - 0.16)); ctx.lineTo(X(0.99), Y(base)); ctx.closePath(); ctx.fill();   // toe cap
    ctx.beginPath(); ctx.moveTo(X(0.0), Y(base)); ctx.lineTo(X(0.0), Y(top - 0.05)); ctx.lineTo(X(0.17), Y(top - 0.05)); ctx.quadraticCurveTo(X(0.2), Y(base - 0.1), X(0.24), Y(base)); ctx.closePath(); ctx.fill();   // heel
    ctx.beginPath(); ctx.arc(X(0.42), Y(base - 0.13), W * 0.045, 0, 7); ctx.fill(); [[0.36, -0.2, 0.014], [0.49, -0.2, 0.012], [0.47, -0.05, 0.016]].forEach(d => { ctx.beginPath(); ctx.arc(X(d[0]), Y(base + d[1]), W * d[2], 0, 7); ctx.fill(); });   // our own mark: a paint splat
    ctx.restore();
    ctx.strokeStyle = '#14171a'; upper(); ctx.stroke();
    ctx.strokeStyle = shoe.c3 || PB.ink(shoe.c1); ctx.lineWidth = Math.max(1.5, W * 0.014);                // laces
    for (let i = 0; i < 4; i++) { const t = i / 3, lx = 0.4 + t * 0.2, ly = top + 0.16 + t * (base - 0.27 - top - 0.16 + 0.1); ctx.beginPath(); ctx.moveTo(X(lx - 0.035), Y(ly + 0.03)); ctx.lineTo(X(lx + 0.035), Y(ly - 0.03)); ctx.stroke(); }
  };

  /* ---------- The world ----------
     24 computer teams, four in each division, seven players each. They never change: same teams, players, skills and ages,
     season after season (his ruling, 12/31). Only what they have done is added up, in the save (S.world.st).
     A row: name, colour, style, titles, players. A player: name, age, Speed, Accuracy, Stamina, then his past: matches, wins,
     points, tags, times tagged out, titles. In order Front, Front, Mid, Mid, Mid, Back, Back. wid = team x 7 + place. */
  PB.WORLD_DATA = [
    ["Zip Tie Crew", '#8b9196', 'hold', 0, [['Mina Osei', 32, 40, 31, 32, 120, 56, 298, 201, 222, 0], ['Ansel Delacroix', 30, 45, 27, 31, 104, 49, 255, 149, 214, 0], ['Arlo Mbeki', 33, 42, 38, 45, 43, 25, 100, 71, 69, 0], ['Ansel Wexler', 26, 34, 44, 46, 24, 5, 59, 46, 47, 0], ['Kaya Ashdown', 24, 32, 25, 27, 19, 6, 48, 26, 40, 0], ['Vera Yamamoto', 28, 30, 47, 23, 88, 39, 216, 162, 151, 0], ['Birdie Ueda', 21, 35, 42, 29, 32, 15, 77, 76, 51, 0]]],
    ["Pod Rippers", '#a16207', 'flank', 1, [['Faye Northcutt', 32, 49, 35, 23, 120, 63, 297, 240, 226, 1], ['Faye Galloway', 26, 39, 43, 39, 72, 44, 179, 98, 141, 1], ['Yuri Brightwater', 30, 35, 39, 42, 35, 17, 85, 43, 65, 1], ['Silas Fairbanks', 30, 41, 35, 37, 34, 19, 86, 62, 71, 1], ['Fitz Eastman', 29, 26, 40, 46, 32, 18, 81, 63, 62, 1], ['Greta Ashdown', 27, 39, 46, 25, 80, 48, 199, 179, 127, 1], ['Dov Ackerby', 30, 35, 39, 33, 104, 55, 259, 214, 181, 1]]],
    ["Mud Hornets", '#0f766e', 'flank', 2, [['Lars Radcliff', 23, 44, 34, 45, 48, 23, 117, 99, 85, 1], ['Silas Jankovic', 28, 45, 41, 28, 88, 44, 220, 118, 171, 2], ['Wyatt Fairbanks', 26, 39, 41, 45, 24, 10, 57, 35, 40, 2], ['Vera Fairbanks', 28, 43, 32, 44, 29, 14, 74, 41, 59, 2], ['Desmond Ashdown', 25, 41, 31, 43, 21, 12, 53, 28, 45, 1], ['Yuri Fairbanks', 27, 28, 55, 29, 80, 41, 200, 153, 139, 2], ['Faye Corrigan', 30, 33, 47, 26, 104, 51, 258, 248, 170, 2]]],
    ["Porch Light Raiders", '#b91c1c', 'flank', 3, [['Ike Radcliff', 28, 46, 32, 41, 88, 43, 215, 191, 152, 3], ['Mina Cavanagh', 19, 43, 45, 43, 16, 6, 37, 28, 25, 1], ['Kaya Eastman', 23, 34, 49, 42, 16, 8, 39, 25, 28, 2], ['Jasper Thackeray', 21, 34, 39, 48, 10, 6, 23, 13, 19, 1], ['Gio Mbeki', 23, 34, 35, 43, 16, 8, 39, 19, 34, 2], ['Gio Eastman', 33, 34, 47, 31, 128, 64, 313, 256, 217, 3], ['Uri Quintero', 22, 32, 56, 45, 40, 22, 95, 94, 63, 1]]],
    ["Chrono Kids", '#7c3aed', 'flank', 2, [['Ansel Vandermeer', 28, 52, 48, 47, 88, 36, 215, 194, 164, 2], ['Fitz Thackeray', 32, 49, 44, 47, 120, 47, 291, 132, 238, 2], ['Silas Northcutt', 28, 51, 46, 52, 30, 13, 71, 44, 55, 2], ['Bram Saldana', 24, 52, 40, 56, 18, 6, 47, 18, 38, 1], ['Bram Espinal', 26, 40, 61, 46, 24, 11, 58, 40, 44, 2], ['Elio Northcutt', 28, 38, 54, 42, 88, 36, 215, 156, 155, 2], ['Silas Corrigan', 31, 48, 58, 43, 112, 44, 270, 223, 197, 2]]],
    ["Splat Pack", '#1d6fd1', 'flank', 3, [['Hattie Mbeki', 31, 53, 43, 39, 112, 50, 271, 183, 212, 3], ['Cleo Pemberton', 30, 58, 51, 48, 104, 45, 253, 161, 191, 3], ['Cass Yamamoto', 30, 44, 50, 64, 35, 16, 85, 40, 64, 3], ['Gio Zielinski', 27, 42, 48, 63, 26, 14, 64, 34, 50, 3], ['Cass Fairbanks', 27, 49, 52, 46, 27, 11, 66, 31, 53, 3], ['Kaya Cavanagh', 34, 52, 50, 56, 136, 60, 331, 256, 236, 3], ['Jory Lockhart', 30, 49, 58, 38, 104, 45, 253, 213, 181, 3]]],
    ["Squeegee Sharks", '#c2410c', 'hold', 4, [['Zola Espinal', 19, 64, 51, 46, 16, 7, 41, 24, 28, 1], ['Lars Brightwater', 31, 54, 47, 52, 112, 63, 276, 176, 201, 4], ['Rhea Thackeray', 25, 63, 49, 52, 22, 11, 56, 47, 36, 3], ['Kaya Bellweather', 24, 58, 50, 46, 18, 11, 48, 33, 30, 2], ['Fitz Wexler', 25, 46, 58, 49, 21, 10, 50, 31, 38, 3], ['Rhea Ashdown', 29, 55, 62, 42, 96, 53, 237, 223, 151, 4], ['Vera Corrigan', 27, 38, 60, 47, 80, 44, 198, 155, 130, 3]]],
    ["Ridge Runners", '#4d7c0f', 'rush', 5, [['Faye Yamamoto', 29, 57, 54, 58, 96, 57, 238, 174, 164, 5], ['Bram Iversen', 26, 63, 44, 45, 72, 42, 177, 128, 120, 4], ['Lars Dunmore', 26, 51, 49, 65, 24, 14, 59, 40, 40, 4], ['Dov Bellweather', 30, 50, 49, 62, 34, 20, 86, 66, 58, 5], ['Tova Cavanagh', 25, 49, 48, 54, 21, 11, 51, 39, 38, 3], ['Esme Kessler', 26, 48, 58, 56, 72, 42, 177, 128, 128, 4], ['Desmond Wexler', 22, 46, 64, 61, 40, 25, 96, 81, 66, 2]]],
    ["Gravel Gators", '#8b9196', 'hold', 4, [['Perry Vandermeer', 30, 68, 56, 49, 104, 46, 252, 139, 195, 4], ['Oona Cavanagh', 27, 68, 51, 59, 80, 36, 190, 87, 162, 3], ['Vera Zielinski', 32, 57, 70, 58, 40, 13, 92, 73, 69, 4], ['Perry Dunmore', 30, 58, 62, 65, 34, 17, 87, 79, 60, 4], ['Faye Saldana', 28, 69, 58, 57, 29, 15, 70, 51, 53, 4], ['Zola Yamamoto', 31, 49, 65, 64, 112, 49, 268, 211, 197, 4], ['Cleo Yamamoto', 30, 53, 71, 65, 104, 46, 252, 211, 187, 4]]],
    ["Tarp City", '#a16207', 'hold', 5, [['Rhea Osei', 25, 78, 54, 61, 64, 36, 157, 114, 109, 3], ['Cass Radcliff', 32, 71, 59, 53, 120, 70, 298, 194, 207, 5], ['Lars Thackeray', 26, 61, 73, 61, 24, 11, 63, 57, 39, 4], ['Bram Fairbanks', 28, 50, 68, 65, 29, 17, 70, 48, 48, 5], ['Elio Thackeray', 33, 57, 59, 63, 43, 28, 107, 108, 60, 5], ['Wyatt Quintero', 28, 54, 66, 67, 88, 48, 216, 120, 161, 5], ['Inez Iversen', 30, 58, 79, 68, 104, 60, 260, 274, 163, 5]]],
    ["Neon Possums", '#0f766e', 'rush', 6, [['Wyatt Yamamoto', 31, 70, 58, 62, 112, 55, 273, 192, 200, 6], ['Esme Wexler', 30, 65, 72, 61, 104, 52, 253, 157, 197, 6], ['Cass Lockhart', 25, 67, 68, 75, 22, 14, 55, 40, 41, 4], ['Birdie Kessler', 34, 64, 67, 64, 45, 23, 107, 68, 85, 6], ['Tova Yamamoto', 26, 65, 64, 59, 24, 10, 56, 35, 46, 5], ['Silas Bellweather', 32, 54, 82, 53, 120, 59, 294, 218, 215, 6], ['Ike Northcutt', 25, 64, 82, 53, 64, 31, 153, 148, 106, 4]]],
    ["Kneepad Kings", '#b91c1c', 'rush', 7, [['Uri Ackerby', 28, 69, 75, 62, 88, 44, 219, 146, 159, 6], ['Esme Espinal', 28, 73, 66, 62, 88, 44, 219, 141, 157, 6], ['Ike Ueda', 27, 55, 75, 72, 27, 17, 68, 58, 46, 6], ['Fitz Cavanagh', 33, 63, 64, 73, 42, 18, 106, 71, 84, 7], ['Faye Zielinski', 27, 58, 64, 76, 27, 12, 67, 42, 51, 6], ['Esme Delacroix', 27, 63, 65, 68, 80, 41, 199, 154, 134, 6], ['Faye Ashdown', 27, 57, 75, 62, 80, 41, 199, 163, 136, 6]]],
    ["Lane Wreckers", '#7c3aed', 'rush', 6, [['Zola Quintero', 27, 80, 84, 70, 80, 41, 203, 165, 139, 5], ['Xena Zielinski', 33, 83, 71, 74, 128, 67, 317, 222, 233, 6], ['Esme Corrigan', 30, 73, 78, 69, 35, 17, 88, 55, 70, 6], ['Jasper Lockhart', 35, 76, 67, 76, 48, 26, 116, 85, 84, 6], ['Xena Corrigan', 26, 66, 70, 72, 24, 13, 67, 38, 52, 5], ['Perry Corrigan', 29, 73, 78, 73, 96, 49, 241, 185, 165, 6], ['Cass Ashdown', 31, 62, 73, 64, 112, 57, 281, 192, 198, 6]]],
    ["Hopper Heads", '#1d6fd1', 'rush', 7, [['Esme Saldana', 28, 78, 74, 65, 88, 49, 217, 159, 153, 6], ['Hattie Galloway', 28, 92, 68, 68, 88, 49, 217, 140, 158, 6], ['Nico Yamamoto', 29, 82, 71, 83, 32, 18, 79, 43, 58, 7], ['Silas Osei', 30, 67, 75, 78, 34, 17, 84, 40, 66, 7], ['Xena Bellweather', 33, 63, 73, 80, 43, 21, 108, 59, 78, 7], ['Birdie Osei', 26, 77, 90, 75, 72, 41, 179, 144, 120, 5], ['Desmond Yamamoto', 22, 61, 92, 68, 40, 24, 100, 105, 62, 3]]],
    ["Barrel Sock Bandits", '#c2410c', 'rush', 8, [['Inez Espinal', 31, 85, 69, 78, 112, 59, 275, 220, 189, 8], ['Bram Vandermeer', 27, 90, 82, 63, 80, 41, 198, 127, 143, 7], ['Yuri Quintero', 31, 86, 74, 71, 38, 18, 93, 62, 60, 8], ['Desmond Kessler', 32, 84, 75, 72, 40, 22, 96, 68, 74, 8], ['Ike Thackeray', 28, 81, 70, 71, 29, 15, 74, 39, 57, 7], ['Kaya Galloway', 25, 77, 80, 74, 64, 31, 160, 144, 112, 5], ['Hollis Saldana', 32, 78, 79, 79, 120, 64, 295, 232, 201, 8]]],
    ["Static Foxes", '#4d7c0f', 'flank', 9, [['Hollis Lockhart', 30, 86, 84, 75, 104, 45, 257, 175, 192, 9], ['Gio Radcliff', 32, 89, 84, 76, 120, 55, 296, 184, 214, 9], ['Wyatt Zielinski', 26, 74, 88, 88, 24, 11, 61, 40, 42, 7], ['Perry Zielinski', 28, 72, 88, 76, 29, 11, 66, 36, 49, 8], ['Nico Eastman', 19, 86, 68, 75, 5, 3, 15, 9, 12, 2], ['Jory Saldana', 22, 74, 81, 72, 40, 19, 100, 67, 65, 4], ['Inez Corrigan', 24, 68, 91, 72, 56, 25, 139, 137, 88, 5]]],
    ["Fifty Dogs", '#8b9196', 'flank', 8, [['Perry Ueda', 35, 81, 90, 89, 144, 60, 353, 292, 248, 8], ['Zola Corrigan', 27, 93, 85, 83, 80, 32, 199, 103, 156, 7], ['Cleo Cavanagh', 36, 85, 88, 89, 48, 21, 120, 92, 86, 8], ['Arlo Corrigan', 27, 80, 89, 85, 26, 10, 66, 38, 49, 7], ['Xena Ashdown', 30, 76, 89, 84, 35, 16, 83, 41, 61, 8], ['Elio Ueda', 35, 71, 82, 75, 144, 60, 353, 180, 271, 8], ['Oona Fairbanks', 29, 78, 88, 70, 96, 38, 237, 201, 170, 8]]],
    ["Snake Charmers", '#a16207', 'flank', 9, [['Faye Dunmore', 34, 87, 74, 70, 136, 68, 340, 294, 216, 9], ['Faye Hoshino', 33, 79, 94, 83, 128, 63, 319, 175, 241, 9], ['Greta Delacroix', 28, 83, 93, 87, 30, 16, 75, 43, 52, 8], ['Silas Thackeray', 32, 79, 92, 90, 40, 17, 100, 55, 72, 9], ['Hollis Dunmore', 27, 83, 85, 78, 27, 16, 66, 39, 45, 8], ['Jory Hoshino', 23, 84, 97, 85, 48, 24, 122, 89, 83, 5], ['Jory Vandermeer', 27, 82, 88, 89, 80, 41, 197, 155, 131, 8]]],
    ["Paint Vipers", '#0f766e', 'hold', 10, [['Esme Ueda', 30, 84, 81, 83, 104, 49, 256, 183, 167, 10], ['Bram Ueda', 22, 97, 93, 87, 40, 23, 101, 75, 71, 4], ['Nico Zielinski', 22, 93, 90, 94, 14, 8, 36, 21, 23, 4], ['Hollis Brightwater', 26, 83, 88, 97, 24, 14, 61, 53, 42, 8], ['Arlo Delacroix', 31, 89, 76, 88, 37, 16, 89, 61, 61, 10], ['Lars Fairbanks', 27, 79, 89, 82, 80, 39, 201, 140, 154, 8], ['Jasper Quintero', 30, 82, 90, 80, 104, 49, 256, 198, 176, 10]]],
    ["Iron Sandbags", '#b91c1c', 'flank', 11, [['Yuri Saldana', 28, 86, 89, 83, 88, 54, 217, 188, 141, 10], ['Nico Bellweather', 24, 97, 91, 76, 56, 31, 137, 81, 102, 6], ['Silas Kessler', 34, 90, 89, 97, 46, 28, 115, 71, 81, 11], ['Jasper Cavanagh', 32, 94, 95, 86, 40, 26, 101, 70, 69, 11], ['Cass Wexler', 35, 77, 91, 87, 48, 29, 116, 77, 80, 11], ['Cleo Osei', 34, 79, 97, 85, 136, 84, 337, 220, 231, 11], ['Nico Ashdown', 30, 90, 97, 87, 104, 63, 257, 221, 172, 11]]],
    ["Back Line Bruisers", '#7c3aed', 'hold', 10, [['Ansel Ackerby', 33, 94, 88, 93, 128, 59, 317, 211, 227, 10], ['Zola Pemberton', 27, 89, 87, 87, 80, 35, 197, 122, 152, 8], ['Nico Mbeki', 25, 86, 96, 97, 22, 10, 53, 41, 36, 7], ['Xena Ueda', 36, 94, 95, 89, 48, 21, 120, 85, 93, 10], ['Cleo Bellweather', 25, 81, 96, 91, 21, 9, 50, 25, 35, 7], ['Silas Delacroix', 34, 92, 97, 85, 136, 63, 337, 249, 249, 10], ['Faye Eastman', 26, 86, 97, 85, 72, 30, 176, 166, 122, 8]]],
    ["Wedge Dust", '#1d6fd1', 'flank', 11, [['Gio Thackeray', 29, 96, 96, 91, 96, 48, 249, 235, 163, 11], ['Jory Northcutt', 30, 91, 96, 92, 104, 53, 270, 149, 193, 11], ['Cleo Dunmore', 21, 94, 96, 97, 11, 7, 30, 24, 20, 4], ['Arlo Lockhart', 26, 85, 89, 97, 24, 14, 61, 32, 46, 8], ['Kaya Delacroix', 28, 94, 87, 89, 29, 11, 75, 43, 56, 10], ['Greta Quintero', 31, 92, 97, 95, 112, 56, 290, 200, 207, 11], ['Cass Cavanagh', 33, 90, 97, 95, 128, 65, 330, 256, 231, 11]]],
    ["Bunker Badgers", '#c2410c', 'hold', 12, [['Inez Galloway', 24, 97, 97, 94, 56, 29, 136, 82, 95, 7], ['Oona Saldana', 29, 93, 97, 94, 96, 52, 239, 145, 180, 12], ['Quill Mbeki', 28, 89, 97, 97, 30, 15, 73, 56, 51, 11], ['Rhea Cavanagh', 28, 90, 97, 96, 29, 16, 74, 55, 54, 11], ['Quill Zielinski', 31, 95, 89, 97, 37, 23, 91, 55, 65, 12], ['Wyatt Eastman', 32, 93, 97, 96, 120, 61, 296, 219, 213, 12], ['Silas Wexler', 31, 91, 97, 95, 112, 60, 275, 200, 196, 12]]],
    ["Crown Bunker Club", '#4d7c0f', 'flank', 13, [['Dov Osei', 22, 97, 97, 97, 40, 21, 100, 84, 62, 5], ['Quill Lockhart', 32, 97, 97, 90, 120, 63, 302, 180, 227, 13], ['Oona Pemberton', 31, 97, 97, 97, 38, 19, 94, 66, 67, 13], ['Perry Thackeray', 29, 97, 97, 97, 32, 12, 80, 47, 67, 13], ['Elio Iversen', 27, 97, 97, 97, 27, 17, 69, 57, 40, 11], ['Bram Bellweather', 29, 96, 97, 97, 96, 48, 242, 165, 176, 13], ['Jory Eastman', 23, 96, 97, 97, 48, 27, 121, 85, 83, 7]]]
  ];

  PB.WORLD = PB.WORLD_DATA.map((t, i) => ({ i, name: t[0], color: t[1], style: t[2], titles: t[3], div: i >> 2, players: t[4].map((p, k) => ({
    wid: i * 7 + k, team: i, name: p[0], pref: PB.rolesFor(7)[k], age: p[1], spd: p[2], acc: p[3], sta: p[4], car: { m: p[5], w: p[6], pts: p[7], tags: p[8], outs: p[9], tw: p[10] } })) }));
  PB.worldPlayer = wid => { const t = PB.WORLD[Math.floor(wid / 7)]; return t ? t.players[wid % 7] : null; };
  // A world team ready to play, n a side. mid: which of the three Mids starts when there is room for one. A 10 a side needs three more club mates, the same ones every time.
  PB.worldTeam = function (i, n, mid) {
    const t = PB.WORLD[i], lv = t.div, M = 2 + (mid || 0) % 3, gear = { rof: 1 + 0.09 * lv, run: 0.3 + 0.08 * lv, fp: 2 * lv };
    const at = n === 3 ? [0, M, 5] : n === 5 ? [0, 1, M, 5, 6] : n === 10 ? [0, 1, -1, 2, 3, 4, 5, 6, -5, -6] : [0, 1, 2, 3, 4, 5, 6], rnd = PB.rng(7919 * (i + 1)), j = () => Math.round((rnd() - 0.5) * 6);
    const players = at.map(k => { const p = t.players[Math.abs(k)], o = { name: p.name, spd: p.spd, acc: p.acc, sta: p.sta };
      if (k < 0) { o.name = PB.staffName(rnd); ['spd', 'acc', 'sta'].forEach(s => { o[s] = clamp(o[s] + j(), 20, 97); }); } else o.wid = p.wid;
      return Object.assign(o, gear); });
    return { name: t.name, style: t.style, players, rating: PB.rating(players), drop: PB.FATIGUE - Math.min(3, Math.ceil(lv * 0.6)), world: i };
  };
  // Fame is earned: tags, wins and titles, worth more in a higher division, plus what his followers add.
  PB.FAME = { win: 2, title: 20, div: [1, 1.3, 1.7, 2.2, 3, 4] };
  PB.fame = (c, div, soc) => Math.round(((c.tags || 0) + PB.FAME.win * (c.w || 0) + PB.FAME.title * (c.tw || 0)) * PB.FAME.div[clamp(div | 0, 0, 5)] + Math.sqrt(soc || 0));

  root.PB = PB;
  if (typeof module !== 'undefined' && module.exports) module.exports = PB;
})(typeof window !== 'undefined' ? window : globalThis);
