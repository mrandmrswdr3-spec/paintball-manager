// Livelier computer players (3D only). Sim it must not change by a hair; in 3D the openings vary and an empty side gets filled.
const fs = require('fs'), vm = require('vm');
const ok = (c, m) => { if (!c) throw new Error('FAIL: ' + m); console.log('ok  ' + m); };
const load = f => { const w = {}; w.window = w; vm.runInNewContext(fs.readFileSync(f, 'utf8'), Object.assign(w, { Math, console })); return w.PB; };
const PB = load('./engine.js'), st = v => [0, 1, 2, 3, 4].map(() => ({ spd: v, acc: v, sta: v, tw: v, com: v }));
// Same dice, old engine and new: only when the old one is given (node livelytest.js old-engine.js).
if (process.argv[2]) { const OLD = load(process.argv[2]), P = ['rush', 'hold', 'flank']; let n = 0, same = 0;
  for (let i = 0; i < 3000; i++) { const k = [3, 5][i % 2], run = E => JSON.stringify(E.simulatePoint(st(40 + i % 40).slice(0, k), st(60).slice(0, k), P[i % 3], P[(i / 3 | 0) % 3], E.rng(i + 1), null, null, [null, 'ctf1', 'ctf2'][i % 3])); n++; if (run(OLD) === run(PB)) same++; }
  ok(same === n, 'Sim it: ' + same + ' of ' + n + ' points identical to the old engine, shot for shot'); }
const SK = { react: 2, out: [4, 7], in: [3, 5] }, mk = seed => { const r = PB.rng(seed), X = PB.pointInit(st(60), st(60), 'hold', 'hold'); X.rt = { m: 2, T: 14, v: 1, sk: [SK, SK], mix: [{ move: [2, 5], talk: 0.6 }, { move: [2, 5], talk: 0.6 }] }; X.ticks *= 14; X.ps[2].you = X.ps[2].free = true; PB.mixInit(X, r); return [X, r]; };
{ const s = new Set(); for (let i = 1; i <= 60; i++) { const [X] = mk(i); s.add(X.ps.slice(5).map(p => p.tx.toFixed(2) + p.ty.toFixed(2)).join()); } ok(s.size > 30, s.size + ' different openings in 60 points'); }
{ let filled = 0, n = 0, bad = 0; for (let i = 1; i <= 60; i++) { const [X, r] = mk(i); X.rt.quiet = 1; for (let t = 0; t < 60; t++) PB.pointRun(X, r, () => true);
    X.ps.slice(5).forEach(p => { if (p.x < 0.34) p.alive = false; }); if (X.ps.slice(5).filter(p => p.alive).length < 2) continue; n++; let yes = false;
    for (let t = 0; t < 110; t++) { PB.pointRun(X, r, () => true); if (X.ps.slice(5).some(p => p.alive && p.x < 0.34)) yes = true; X.ps.forEach(p => { if (!(p.x >= 0 && p.x <= 1 && p.y >= 0 && p.y <= 1)) bad++; }); } if (yes) filled++; }
  ok(filled > n * 0.6, 'a side with nobody left is filled in ' + filled + ' of ' + n); ok(!bad, 'nobody leaves the field'); }
