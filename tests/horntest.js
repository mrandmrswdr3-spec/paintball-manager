// Horn Run: engine rules.
global.window = global; require('./engine.js'); const PB = window.PB;
const ok = (c, m) => { if (!c) throw new Error('FAIL: ' + m); console.log('ok  ' + m); };
const st = v => [0, 1, 2, 3, 4].map(() => ({ spd: v || 50, acc: v || 50, sta: v || 50, tw: 50, com: 50 }));
const plans = ['rush', 'hold', 'flank'];
// 1. Untouched: an ordinary point is the same with the mode in the file.
const r0 = PB.simulatePoint(st(), st(), 'hold', 'rush', PB.rng(7)); ok(['elim', 'time'].indexOf(r0.reason) >= 0 && !r0.horn, 'an ordinary point has no horn in it');
// 2. Whole points, both ways round, plain and real time.
for (const rt of [0, 1]) {
  const why = { horn: 0, defuse: 0, elim: 0, time: 0 }, wins = [0, 0]; let bad = 0, set = 0, drops = 0, picks = 0, n = 0, late = 0;
  for (let seed = 1; seed <= (rt ? 120 : 400); seed++) {
    const att = seed % 2, rng = PB.rng(seed), X = PB.pointInit(st(), st(), plans[seed % 3], plans[(seed >> 1) % 3]);
    if (rt) X.rt = { m: 2, T: 14, v: 1, sk: [{ react: 2, out: [5, 9], in: [3, 6] }, { react: 2, out: [5, 9], in: [3, 6] }] };
    const h = PB.hornInit(X, att); PB.pointRun(X, rng); const r = PB.pointEnd(X, rng); n++;
    why[r.reason]++; wins[r.winner === att ? 0 : 1]++;
    const cnt = t => X.ps.filter(p => p.alive && p.team === t).length;
    if (r.reason === 'horn' && (r.winner !== att || !h.armed)) bad++;
    if (r.reason === 'defuse' && (r.winner !== h.def || !h.armed)) bad++;
    if (r.reason === 'time' && (r.winner !== h.def || h.armed)) bad++;
    if (r.reason === 'elim' && (cnt(r.winner) === 0 || cnt(1 - r.winner) > 0)) bad++;
    if (r.reason === 'elim' && h.armed && r.winner === h.def) bad++;          // set box: tagging the attackers out is not enough
    if (h.armed) { set++; if (FDz(X, h) > h.zone.r + 0.02) bad++; }
    h.ev.forEach(e => { if (e.k === 'drop') drops++; if (e.k === 'pick' && e.t > 0) picks++; });
    if (X.t > PB.HORN.clock * (rt ? 14 : 1) + Math.ceil(PB.HORN.fuse * (rt ? 14 : 1)) + 2) late++;
  }
  const tag = rt ? 'real time: ' : 'plain: ';
  ok(bad === 0, tag + 'every one of ' + n + ' points ended by its own rule');
  ok(late === 0, tag + 'no point outlasts the clock plus the fuse');
  ok(set > n * 0.15, tag + 'the box was set in ' + set + ' points');
  ok((rt || why.horn > 0) && why.defuse > 0 && why.elim > 0, tag + 'ends: horn ' + why.horn + ', shut off ' + why.defuse + ', tagged out ' + why.elim + ', clock ' + why.time);
  ok(drops > 0 && picks > 0, tag + 'a tagged carrier dropped it ' + drops + ' times and a teammate took it ' + picks + ' times');
  ok(wins[0] > n * 0.25 && wins[0] < n * 0.75, tag + 'attack won ' + wins[0] + ' of ' + n);
}
function FDz(X, h) { return Math.hypot((h.bx - h.zone.x) * (X.kx || 1), (h.by - h.zone.y) * PB.GEO.asp); }
// 3. You carry it: a free player standing in the target sets it, and a free defender standing on it shuts it off.
{
  const X = PB.pointInit(st(), st(), 'hold', 'hold'); X.rt = { m: 2, T: 14, v: 1, sk: [{ react: 99, out: [5, 9], in: [3, 6] }, { react: 99, out: [5, 9], in: [3, 6] }] };
  const me = X.ps[2]; me.you = true; me.free = true; const h = PB.hornInit(X, 0); ok(h.who !== 2 && X.ps[h.who].team === 0, 'a computer teammate starts with the box, not you');
  X.ps[h.who].alive = false; me.x = X.ps[h.who].x; me.y = X.ps[h.who].y; const rng = PB.rng(3);
  PB.pointRun(X, rng, () => true); ok(h.who === 2, 'he is tagged, you walk over the box, you have it');
  me.x = h.zone.x; me.y = h.zone.y + h.zone.r * 0.5 / PB.GEO.asp; let k = 0; while (!h.armed && k++ < 40 && X.winner < 0) PB.pointRun(X, rng, () => true);
  ok(h.armed && k >= 15 && k <= 18, 'standing in the target sets it in about three seconds (' + k + ' ticks)');
  ok(PB.hornState(X).fuse > 0.9, 'the fuse starts full');
}
{
  const X = PB.pointInit(st(), st(), 'hold', 'hold'); X.rt = { m: 2, T: 14, v: 1, sk: [{ react: 99, out: [5, 9], in: [3, 6] }, { react: 99, out: [5, 9], in: [3, 6] }] };
  const me = X.ps[2]; me.you = true; me.free = true; const h = PB.hornInit(X, 1), rng = PB.rng(5);
  h.armed = true; h.at = 0; h.who = -1; h.bx = 0.5; h.by = 0.6; X.ps.forEach(p => { if (p.team === 1) p.alive = false; }); X.ps[9].alive = true; X.ps[9].x = 0.1; X.ps[9].y = 0.05; X.ps[9].free = true;
  me.x = 0.5; me.y = 0.6; let k = 0; while (X.winner < 0 && k++ < 60) PB.pointRun(X, rng, () => true);
  ok(X.winner === 0 && X.reason === 'defuse' && k >= 30 && k <= 33, 'standing on a set box shuts it off in about six seconds (' + k + ' ticks)');
}
{
  const X = PB.pointInit(st(), st(), 'hold', 'hold'), h = PB.hornInit(X, 0); h.armed = true; h.at = 0; h.who = -1;
  for (let i = 0; i < 5; i++) PB.tagOut(X, i, 5);
  ok(X.winner < 0, 'box set, every attacker tagged: the point goes on until it is shut off or sounds');
}
console.log('horn: all passed');
