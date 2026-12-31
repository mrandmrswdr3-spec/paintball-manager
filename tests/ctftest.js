// Flag games: Capture the flag (ctf2) and Center flag (ctf1). Engine only.
const PB = require('./engine.js');
let bad = 0; const ok = (c, m) => { if (!c) { bad++; console.log('FAIL ' + m); } else console.log('ok  ' + m); };
const team = (n, r) => Array.from({ length: n }, () => ({ spd: r, acc: r, sta: r, tw: 50, com: 50 }));
const plans = ['rush', 'hold', 'flank'];

// A plain point knows nothing about flags, and is the same point every time.
{ const a = PB.simulatePoint(team(3, 60), team(3, 60), 'rush', 'hold', PB.rng(7)), b = PB.simulatePoint(team(3, 60), team(3, 60), 'rush', 'hold', PB.rng(7), undefined, undefined, 'nonsense');
  ok(!a.mode && !a.flags && !a.frames[0].fl, 'a plain point has no flag'); ok(JSON.stringify(a) === JSON.stringify(b), 'an unknown mode is the plain game'); }

for (const mode of ['ctf2', 'ctf1']) for (const n of [3, 5]) {
  let N = 0, flag = 0, held = 0, wrong = 0, noFrame = 0, takes = 0, same = 0;
  for (let s = 0; s < 400; s++) {
    const X = PB.pointInit(team(n, 60), team(n, 60), plans[s % 3], plans[(s / 3 | 0) % 3], s % 4 ? undefined : PB.genField(PB.rng(s), 2), mode), r = PB.rng(s + 11);
    PB.pointRun(X, r); const res = PB.pointEnd(X, r); N++;
    if (res.frames.some(f => !f.fl || f.fl.length !== (mode === 'ctf2' ? 2 : 1))) noFrame++;
    const log = res.flags, carry = {};
    log.forEach(e => {   // every event has to follow from the one before it
      if (e.k === 'take') { if (carry[e.f] != null) wrong++; if (mode === 'ctf2' && X.ps[e.who].team === e.f) wrong++; carry[e.f] = e.who; takes++; }
      else if (e.k === 'drop') { if (carry[e.f] !== e.who || X.ps[e.who].alive) wrong++; carry[e.f] = null; }
      else if (e.k === 'back') { if (carry[e.f] != null || mode !== 'ctf2') wrong++; }
      else if (e.k === 'hang') { if (carry[e.f] !== e.who || res.reason !== 'flag' || res.winner !== X.ps[e.who].team) wrong++;
        const p = X.ps[e.who], goal = res.base[mode === 'ctf2' ? p.team : 1 - p.team]; if (Math.hypot(p.x - goal.x, (p.y - goal.y) * PB.GEO.asp) > PB.FLAG.r + 1e-9) wrong++; } });
    if (res.reason === 'flag') { flag++; if (!log.some(e => e.k === 'hang')) wrong++; }
    if (res.reason === 'held') held++;
    const again = PB.simulatePoint(team(n, 60), team(n, 60), plans[s % 3], plans[(s / 3 | 0) % 3], PB.rng(s + 11), s % 4 ? undefined : PB.genField(PB.rng(s), 2), undefined, mode);
    if (again.winner === res.winner && again.frames.length === res.frames.length) same++;
  }
  ok(wrong === 0 && noFrame === 0, `${mode} ${n} v ${n}: every flag event follows the rules (${takes} takes in ${N} points)`);
  ok(flag > N * 0.03, `${mode} ${n} v ${n}: some points are won with the flag (${Math.round(flag / N * 100)}%)`);
  ok(same === N, `${mode} ${n} v ${n}: same dice, same point`);
}

// The flag stands clear of every bunker, on every field size.
{ let inside = 0; for (const mode of ['ctf2', 'ctf1']) for (const n of [3, 5, 7, 10]) for (let s = 0; s < 40; s++) { const X = PB.pointInit(team(n, 50), team(n, 50), 'hold', 'hold', s ? PB.genField(PB.rng(s), 3) : undefined, mode);
    X.fl.f.forEach(f => { if (X.bk.some(c => Math.abs(f.x - c.x) < c.hw + 0.01 && Math.abs(f.y - c.y) < c.hh + 0.01)) inside++; }); }
  ok(inside === 0, 'no flag starts inside a bunker'); }

// A player someone controls (the 3D game): walking onto the flag takes it, walking it to the right base wins, being tagged drops it.
for (const mode of ['ctf2', 'ctf1']) {
  const X = PB.pointInit(team(3, 50), team(3, 50), 'hold', 'hold', undefined, mode); X.rt = { m: 2, T: 14, v: 1, sk: [{ aim: 1, react: 3, out: [5, 8], in: [4, 6], supp: 6 }, { aim: 0.6, react: 5, out: [6, 10], in: [5, 8], supp: 9, duck: 99 }] }; X.ticks *= 14;
  const me = X.ps[1], r = PB.rng(3); me.you = true; me.free = true;
  const f = X.fl.f[mode === 'ctf2' ? 1 : 0], goal = X.fl.base[mode === 'ctf2' ? 0 : 1];
  X.ps.forEach(p => { if (p.team === 1) p.st = { spd: 1, acc: 1, sta: 1 }; });
  me.x = f.x; me.y = f.y; PB.pointRun(X, r, () => true);
  ok(f.by === 1 && me.carry != null, mode + ': the player you control takes the flag by standing on it');
  const Y = JSON.parse(JSON.stringify(X)); // tagged while carrying
  { const y = Y; y.fl.f.forEach(q => { }); PB.tagOut(y, 1, 4); const g = y.fl.f[mode === 'ctf2' ? 1 : 0]; ok(g.by === -1 && y.fl.log.some(e => e.k === 'drop'), mode + ': tagged, he drops it where he stood'); }
  me.x = goal.x; me.y = goal.y; PB.pointRun(X, r, () => true);
  ok(X.winner === 0 && X.reason === 'flag', mode + ': carrying it to the base wins the point');
}

// Time: a team holding the flag wins on the clock.
{ const X = PB.pointInit(team(3, 50), team(3, 50), 'hold', 'hold', undefined, 'ctf1'); X.fl.f[0].by = 4; X.ps[4].carry = 0; X.ps[3].alive = false; X.t = X.ticks; const res = PB.pointEnd(X, PB.rng(1));
  ok(res.winner === 1 && res.reason === 'held', 'when time runs out, the team holding the flag wins, even a player down'); }
console.log(bad ? bad + ' FAILED' : 'ok  flag games');
process.exit(bad ? 1 : 0);
