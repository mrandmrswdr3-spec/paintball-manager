// Strongholds (Army, Woods, Old West at 5 a side): holding has to be the better plan there, and the other maps must not change.
global.window = global; require('./engine.js'); const PB = window.PB, fs = require('fs');
const ok = (c, m) => { if (!c) throw new Error('FAIL: ' + m); console.log('ok  ' + m); };
const src = fs.readFileSync('arena.js', 'utf8'), a = src.indexOf('const MAPS = ['), MAPS = eval(src.slice(a + 13, src.indexOf('\n];', a) + 2));
const st = () => ({ spd: 60, acc: 60, sta: 60, tw: 50, com: 50 }), SK = { react: 2, out: [4, 7], in: [3, 5], flank: 3 };
let last = null; const play = (F, pa, pb, seed) => { const A = Array.from({ length: 5 }, st), r = PB.rng(seed), X = PB.pointInit(A, A, pa, pb, F, 'ctf1'); X.rt = { m: 2, T: 14, v: 1, sk: [SK, SK] }; X.ticks = Math.round(X.ticks * 14); let g = 0; while (X.winner < 0 && X.t < X.ticks && g++ < 9000) { PB.pointRun(X, r, () => true); X.shots.length = 0; if (X.frames.length > 4) X.frames.length = 1; } PB.pointEnd(X, r); last = X; return X.winner; };
const HOLD = ['army', 'woods', 'west']; ok(MAPS.filter(m => m.field.forts).map(m => m.id).sort().join() === HOLD.slice().sort().join(), 'three maps have strongholds: ' + HOLD.join(', '));
HOLD.forEach(id => { const F = PB.bigField(MAPS.find(m => m.id === id).field, 5); let w = 0; const n = 200; for (let k = 0; k < n; k++) { const s = k % 2; if (play(F, s ? 'rush' : 'hold', s ? 'hold' : 'rush', 77000 + k * 131) === s) w++; } ok(w / n >= 0.5, id + ': a hold beats a rush (' + Math.round(100 * w / n) + ' in 100)'); });
const B = PB.bunkers(PB.bigField(MAPS.find(m => m.id === 'army').field, 5), 5), f = B.forts.find(q => q.end === 0), at = (x, y, team) => ({ x: f.x + x / B.W, y: f.y + y / B.L, team, moving: false });
ok(PB.inFort(B, at(0, 0, 0)) && !PB.inFort(B, at(0, -4, 0)), 'inside is inside');
ok(PB.canSee(Object.assign(at(0, 0.6, 0), { free: true }), Object.assign(at(0, -7, 1), { moving: true }), B), 'there is a clear shot out of the slit across the open ground');
ok(!PB.canSee(Object.assign(at(-1.6, 0.6, 0), { free: true }), Object.assign(at(-1.6, -7, 1), { moving: true }), B), 'and none through the wall');
HOLD.forEach(id => { const F = PB.bigField(MAPS.find(m => m.id === id).field, 5); let t = 0, late = 0; const n = 60; for (let k = 0; k < n; k++) { play(F, 'hold', 'hold', 31000 + k * 97); t += last.t * 0.19; if (last.reason === 'time' || last.reason === 'held') late++; }
  ok(t / n < 120 && late / n < 0.15, id + ': two teams that both hold do not wait each other out (' + Math.round(t / n) + ' seconds a point, ' + late + ' of ' + n + ' on the clock)'); });
