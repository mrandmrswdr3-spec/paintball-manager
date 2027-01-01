// The big maps (the 3D game, 5 a side and up): size, no shooting lane from end to end, both ends the same, cover you can reach, and every mode plays to an end.
global.window = global; require('./engine.js'); const PB = window.PB, fs = require('fs');
const ok = (c, m) => { if (!c) throw new Error('FAIL: ' + m); console.log('ok  ' + m); };
const src = fs.readFileSync('arena.js', 'utf8'), a = src.indexOf('const MAPS = ['), MAPS = eval(src.slice(a + 13, src.indexOf('\n];', a) + 2));
const st = v => ({ spd: v, acc: v, sta: v, tw: 50, com: 50 });
const through = (ax, ay, bx, by, B) => { for (let k = 1; k < 200; k++) { const t = k / 200, x = ax + (bx - ax) * t, y = ay + (by - ay) * t; if (B.some(q => Math.abs(x - q.x) < q.hw - 1e-6 && Math.abs(y - q.y) < q.hh - 1e-6)) return true; } return false; };
ok(PB.bigField(MAPS[1].field, 3) === MAPS[1].field, '3 a side keeps the maps it had');
let small = [], lane = [], noShot = [], uneven = 0, same = 0, sealed = 0, inside = 0, start = 0; const noFort = [];
MAPS.forEach(m => [5, 7, 10].forEach(n => {
  const F = PB.bigField(m.field, n), B = PB.bunkers(F, n), s = PB.fieldSize(F, n), o = PB.fieldSize(n > 5 && m.field.wid > 1 ? Object.assign({}, m.field, { wid: 1 }) : m.field, n), W = 28 * s.w, L = 28 * PB.GEO.asp * s.l, tag = m.id + ' ' + n;
  if (s.w * s.l < 1.5 * o.w * o.l) small.push(tag);
  for (let x = 0.3; x < W; x += 0.25) { let c = 0; B.filter(q => Math.abs(x / W - q.x) < q.hw).sort((p, q) => p.y - p.hh - q.y + q.hh).concat([{ y: 1, hh: 0 }]).forEach(q => { if ((q.y - q.hh - c) * L > 36) lane.push(tag); c = Math.max(c, q.y + q.hh); }); }
  // the shooting lanes: every map has them, 24 m or more, and both ends have cover with a clear shot at each other
  const far = B.posts[0].reduce((c, p) => c + B.posts[1].filter(q => p.y > 0.6 && q.y < 0.4 && Math.hypot((p.x - q.x) * W, (p.y - q.y) * L) > 24 && PB.canSee({ x: p.x, y: p.y, team: 0 }, { x: q.x, y: q.y, team: 1 }, B)).length, 0); if (B.forts ? far < (n === 5 ? 8 : 16) : B.lanes.length < (n === 5 ? 2 : 4) || far < 4)   /* a map with strongholds has less room for cleared lanes, so it has to show more long shots from cover instead */ noShot.push(tag + ':' + far);
  if (B.forts) { if (B.forts.length !== 2 * m.field.forts.at[n].length || B.forts.some(f => B.posts[f.end].filter(p => PB.inFort(B, p) === f).length < 2)) noFort.push(tag); }
  B.forEach(q => { if (!B.some(p => Math.abs(p.x + q.x - 1) < 1e-6 && Math.abs(p.y + q.y - 1) < 1e-6 && Math.abs(p.hw - q.hw) < 1e-9)) uneven++; });
  if (JSON.stringify(B) !== JSON.stringify(PB.bunkers(PB.bigField(m.field, n), n))) same++;
  B.posts.forEach((P, tm) => P.forEach(p => { if (B.some(q => Math.abs(p.x - q.x) < q.hw && Math.abs(p.y - q.y) < q.hh)) inside++; let x = 0.5, y = tm ? 0.05 : 0.95; for (const w of PB.route(B, x, y, p.x, p.y)) { if (through(x, y, w[0], w[1], B)) { sealed++; break; } x = w[0]; y = w[1]; } }));
  for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) if (!through(0.3 + i * 0.08, 0.95, 0.3 + j * 0.08, 0.05, B)) start++;
}));
ok(!small.length, 'every map has at least half as much ground again at 5, 7 and 10 a side ' + small);
ok(!lane.length, 'no open lane up the field is longer than 36 m, on fields 45 to 62 m long ' + [...new Set(lane)]);
ok(!noShot.length, 'every map has long shooting lanes held from cover ' + noShot);
ok(!uneven, 'both ends are the same'); ok(!same, 'a map is the same every time it is built');
ok(!inside && !sealed, 'every spot behind cover is clear and can be reached (' + inside + ', ' + sealed + ')');
ok(!noFort.length, 'every stronghold has room for two to shoot from ' + noFort);
ok(!start, 'nobody can shoot from one start gate to the other (' + start + ')');
const SK = { react: 2, out: [4, 7], in: [3, 5], flank: 3 }, ran = {}; let late = 0, pts = 0, cut = 0;
MAPS.forEach((m, mi) => [[5], [7], [10], [5, 'ctf1'], [5, 'ctf2'], [5, 'horn']].forEach(([n, mode]) => { for (let k = 0; k < 2; k++) {
  const A = Array.from({ length: n }, () => st(60)), F = PB.bigField(m.field, n), r = PB.rng(mi * 50 + k + 1), X = PB.pointInit(A, A, ['rush', 'hold', 'flank'][k], ['hold', 'flank', 'rush'][(k + mi) % 3], F, mode);
  X.rt = { m: 2, T: 14, v: 1, sk: [SK, SK] }; X.ticks = Math.round(X.ticks * 14); if (mode === 'horn') PB.hornInit(X, k); let g = 0;
  while (X.winner < 0 && X.t < X.ticks && g++ < 9000) { PB.pointRun(X, r, () => true); if (X.t % 5 === 0) X.ps.forEach(p => { if (p.alive && X.bk.some(q => Math.abs(p.x - q.x) < q.hw - 1e-4 && Math.abs(p.y - q.y) < q.hh - 1e-4)) cut++; }); X.shots.length = 0; if (X.frames.length > 4) X.frames.length = 1; }
  PB.pointEnd(X, r); pts++; if (X.reason === 'time' || X.reason === 'held') late++; const key = (mode || n) + ''; (ran[key] = ran[key] || {})[X.reason] = (ran[key][X.reason] || 0) + 1; } }));
console.log(JSON.stringify(ran));
ok(pts === 156, pts + ' points played on every map, size and mode'); ok(late < pts * 0.15, 'few run out of time (' + late + ')');
ok(cut === 0, 'nobody ever runs through a bunker (' + cut + ')');
