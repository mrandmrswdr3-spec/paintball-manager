// Taking over a player: engine rules.
global.window = global; require('./engine.js'); const PB = window.PB;
const ok = (c, m) => { if (!c) throw new Error('FAIL: ' + m); console.log('ok  ' + m); };
const st = () => [0, 1, 2].map(() => ({ spd: 50, acc: 50, sta: 50, tw: 50, com: 50 }));
let reloadTicks = 0, neg = 0, emptyShots = 0, reloads = 0, shotsNoAim = 0, hitTuckedFront = 0, tuckedTicks = 0, myShots = 0, wrongTarget = 0, seenTucked = 0;
for (let seed = 1; seed <= 400; seed++) {
  const rng = PB.rng(seed), X = PB.pointInit(st(), st(), ['rush', 'hold', 'flank'][seed % 3], ['hold', 'flank', 'rush'][seed % 3]), slot = seed % 3, me = X.ps[slot]; me.you = true; PB.youLoad(X, slot);
  const mode = seed % 2;      // 0: hide all point, 1: shoot the first man in sight, two ticks out, one in
  for (;;) {
    if (me.alive && (me.balls === 0 || me.reload > 0)) { me.out = 0; me.aim = null; if (me.reload > 0) reloadTicks++; }
    else if (me.alive && mode === 1 && !me.moving) {
      if (me.out && me.outT >= 2) { me.out = 0; me.aim = null; }
      else if (!me.out) for (let gi = 3; gi < 6; gi++) { if (!X.ps[gi].alive) continue; me.aim = gi; const s = PB.youSide(X, slot); if (s) { me.out = s; break; } me.aim = null; }
    }
    const b0 = me.balls, p0 = me.pods;
    const tucked = me.alive && !me.moving && !me.out, n0 = X.shots.length, o0 = X.outs.length, wasAim = me.aim;
    if (tucked) { tuckedTicks++; X.ps.forEach(g => { if (g.team === 1 && g.alive && !g.moving && g.y < me.y - 0.12 && PB.canSee(g, me, X.bk)) seenTucked++; }); }
    const paused = PB.pointRun(X, rng, () => true);
    if (me.balls < 0 || me.pods < 0) neg++; if (me.pods < p0) reloads++;
    X.shots.slice(n0).forEach(s => { if (s.from === slot) { myShots++; if (b0 === 0) emptyShots++; if (wasAim == null) shotsNoAim++; else if (s.to !== wasAim) wrongTarget++; } });
    if (tucked) X.outs.slice(o0).forEach(o => { if (o.who === slot && X.ps[o.by].y < me.y - 0.12 && !X.ps[o.by].moving) hitTuckedFront++; });
    if (!paused) break;
  }
  PB.pointEnd(X, rng);
}
ok(tuckedTicks > 2000, 'the test spent ' + tuckedTicks + ' ticks tucked in');
ok(seenTucked === 0, 'tucked in, no settled opponent up the field has a line on you');
ok(hitTuckedFront === 0, 'and none of them tagged you there');
ok(myShots > 300 && shotsNoAim === 0, 'you fired ' + myShots + ' shots, none without your order');
ok(wrongTarget === 0, 'every shot went at the man you picked');
ok(neg === 0 && emptyShots === 0, 'paint never goes below zero and an empty hopper fires nothing');
ok(reloads > 20 && reloadTicks >= reloads, reloads + ' reloads, each took time tucked in');
const run = () => { let h = ''; for (let i = 1; i <= 200; i++) { const r = PB.simulatePoint(st(), st(), 'hold', 'rush', PB.rng(i)); h += r.winner + ':' + r.shots.length + ','; } return h; };
ok(run() === run(), 'a point nobody takes over is the same point every time');
