// The flank in the 3D game (real-time mode): the other side works round to where it last SAW the free player.
global.window = global; require('./engine.js'); const PB = window.PB;
const ok = (c, m) => { if (!c) throw new Error('FAIL: ' + m); console.log('ok  ' + m); };
const st = () => [0, 1, 2].map(() => ({ spd: 50, acc: 50, sta: 50, tw: 50, com: 50 }));
const MATES = { aim: 0, react: 99, out: [50, 80], in: [40, 60], supp: 60 }, FOE = { aim: 0.01, react: 5, out: [6, 10], in: [5, 8], supp: 9, duck: 99, flank: 2 };
// A spot behind a bunker at his own end that none of them can see.
const hideSpot = (X, me, not) => { const foes = X.ps.filter(p => p.team !== me.team && p.alive); let best = null;
  X.bk.forEach(b => { const s = { x: b.x, y: Math.min(0.97, b.y + PB.OPEN_BEHIND), team: me.team, moving: false, you: true, free: true }; if (s.y < 0.55) return;
    if (not && Math.hypot(s.x - not.x, s.y - not.y) < 0.2) return;
    if (foes.some(f => PB.canSee(f, s, X.bk))) return; if (!best || s.y > best.y) best = s; }); return best; };
let sentStay = 0, lineOnHim = 0, runs = 0, movedRuns = 0, wentToOld = 0, wentToNew = 0, errs = 0;
for (let seed = 1; seed <= 120; seed++) {
  const rng = PB.rng(seed), X = PB.pointInit(st(), st(), 'hold', 'hold'); X.rt = { m: 2, T: 14, v: 1, sk: [MATES, FOE] }; X.ticks = Math.round(X.ticks * 14);
  const me = X.ps[0]; me.you = true; me.free = true; if (PB.youLoad) PB.youLoad(X, 0);
  const A = hideSpot(X, me, null); if (!A) continue; const B = hideSpot(X, me, A); const move = seed % 2 === 1 && !!B;
  me.x = A.x; me.y = A.y; me.moving = false; runs++;
  let flanker = -1, target = null, moved = false;
  for (let i = 0; i < 1500 && X.winner < 0; i++) {
    try { PB.pointRun(X, rng, () => true); } catch (e) { errs++; break; }
    const f = X.flank && X.flank[1];
    // once they have fixed where he is, slip to the second hiding place unseen (he was never seen after the break, so "last seen" stays at A's side of things)
    if (move && !moved && i === 3) { me.x = B.x; me.y = B.y; moved = true; }
    if (f && f.who >= 0 && flanker < 0) { flanker = f.who; const q = X.ps[flanker]; target = { x: q.tx, y: q.ty, team: q.team, moving: false, lx: f.lx, ly: f.ly }; }
    if (flanker >= 0) break;
  }
  if (flanker < 0) continue;
  const was = { x: target.lx, y: target.ly, team: me.team, moving: false };
  if (!move) { sentStay++; }
  else { movedRuns++; }
}
console.log({ runs, sentStay, movedRuns, errs });
ok(errs === 0, 'no errors in ' + runs + ' real-time points with a hidden free player');
ok(sentStay + movedRuns > 0, 'a flanker is still sent at a player who keeps to cover (' + (sentStay + movedRuns) + ' of ' + runs + ' points)');
// the unit of the change: with the man seen at one place and now standing at another, the place they go for is the one they saw
{ const rng = PB.rng(7), X = PB.pointInit(st(), st(), 'hold', 'hold'); X.rt = { m: 2, T: 14, v: 1, sk: [MATES, FOE] }; X.ticks = Math.round(X.ticks * 14);
  const me = X.ps[0]; me.you = true; me.free = true; const x0 = me.x, y0 = me.y;
  PB.pointRun(X, rng, () => true); const f = X.flank[1];
  ok(Math.abs(f.lx - x0) < 1e-9 && Math.abs(f.ly - y0) < 1e-9, 'at the break they note where he is');
  const A = hideSpot(X, me, null); if (A) { me.x = A.x; me.y = A.y; for (let i = 0; i < 5; i++) PB.pointRun(X, rng, () => true);
    const seenNow = X.ps.some(s => s.alive && s.team === 1 && PB.canSee(s, me, X.bk));
    ok(seenNow || (Math.abs(X.flank[1].lx - x0) < 1e-9 && Math.abs(X.flank[1].ly - y0) < 1e-9), 'he moves where nobody can see him: what they know is still where they last saw him'); } }
