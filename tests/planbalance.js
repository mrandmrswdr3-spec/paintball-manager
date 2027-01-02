/* Does the trainer's season plan upset the balance? Not a pass or fail: it prints numbers. Usage: node planbalance.js [careers] [seasons] [matches a career]
   Plays the same kind of career with and without the plan, by the game's own rules for training, limits, ages and camp, then
   plays the five starters against the computer teams of each big tournament. Everything else (trainer, gym, gear) is equal. */
const fs = require('fs'), vm = require('vm'); const w = {}; w.window = w; vm.runInNewContext(fs.readFileSync('engine.js', 'utf8'), Object.assign(w, { Math, console })); const PB = w.PB;
const N = +process.argv[2] || 60, YEARS = +process.argv[3] || 12, M = +process.argv[4] || 16, KS = ['spd', 'acc', 'sta'], ROLE = ['F', 'F', 'M', 'B', 'B'];
// how the club grows: trainer, coach and gym level by season
const CLUB = { normal: y => ({ trainer: Math.min(8, 1 + Math.floor(y * 0.7)), coach: Math.min(8, 1 + Math.floor(y * 0.7)), gym: Math.min(7, 1 + Math.floor(y * 0.6)) }), rich: () => ({ trainer: 12, coach: 12, gym: 11 }) };
function career(seed, plan, club, snap) {
  const r = PB.rng(seed); let id = 1; const mk = (ov, age, role) => { const p = PB.genPlayer(r, ov, id++); p.pref = role; p.age = age; p.health = 90; p.mood = 60; p.pot = PB.limitsFor(p, () => r()); KS.forEach(k => { p[k] = Math.min(97, p[k], p.pot[k]); }); p.fade = { spd: 0, acc: 0, sta: 0 }; p.up = {}; p.pgw = {}; p.yng = 0; return p; };
  let T = ROLE.concat(['F', 'M', 'B']).map(q => mk(48, 18 + Math.floor(r() * 6), q)); const out = [];
  for (let y = 0; y < YEARS; y++) { const C = CLUB[club](y), staff = { trainer: C.trainer, coach: C.coach }, cap = (p, k) => Math.min(97, PB.potCeil(p, k, staff));
    for (let wk = 1; wk <= 12; wk++) {
      let L = []; if (plan) { const pick = p => p.age >= 30 ? 'age' : (k => cap(p, k) < 97 ? k : 'sta')(p.pref === 'F' ? 'spd' : p.pref === 'M' ? 'sta' : cap(p, 'spd') - p.spd < cap(p, 'sta') - p.sta ? 'spd' : 'sta'); L = T.slice(0, C.gym + 1).map(p => [p, pick(p)]); }
      if (wk === 3) T.forEach(p => KS.forEach(k => { p[k] = Math.max(p[k], Math.min(97, Math.round(cap(p, k)), p[k] + (k === PB.KEYSTAT[p.pref] ? 5 : 1))); }));
      T.forEach(p => { for (let d = 0; d < 3; d++) { const key = PB.KEYSTAT[p.pref], open = KS.filter(k => p[k] < cap(p, k)).sort((a, b) => p[a] - p[b]), k = open.includes(key) ? key : open[0]; if (!k) break;      // at his limits: he goes to work, as the game's own advice says
        const has = L.some(x => x[0] === p && x[1] === k); if (r() < Math.min(1, (has ? PB.PLAN.train : 1) * PB.ageTrain(p.age) * PB.trainChance(p[k], C.coach, 2) * PB.potK(p, k, staff))) p[k] = Math.min(97, p[k] + 1); } });
      L.forEach(([p, k]) => { if (k === 'age') { p.yng++; return; } p.pgw[k] = (p.pgw[k] || 0) + 1; if (p.pgw[k] >= PB.planNeed(p.up[k], C.trainer)) { p.pgw[k] = 0; p.up[k] = (p.up[k] || 0) + 1; } });
    }
    if (snap.includes(y + 1)) out.push(JSON.parse(JSON.stringify(T.slice(0, 5))).map((p, i) => Object.assign(p, { capA: KS.reduce((a, k) => a + cap(p, k), 0) / 3 })));
    const save = PB.ageSave(C.trainer, C.gym);
    T = T.map(p => { p.age++; const f = PB.ageFade(p.age), s = PB.planSave(save, p.yng); KS.forEach(k => { for (let i = 0; i < f[k]; i++) if (r() >= s) { p.fade[k]++; p[k] = Math.max(25, p[k] - 1); } }); p.yng = 0; return p.age >= PB.AGE.out ? mk(Math.max(48, PB.ovr(p) - 12), 19, p.pref) : p; });
  }
  return out;
}
const ONLY = process.argv[5];
const snap = [3, 6, 12, 24].filter(y => y <= YEARS), gear = { cleats: 4, mask: 4, lab: { shoe: 4, mask: 4, mark: 4 } }, MK = { model: 'm5', barrel: 'b4', feeder: 'f4', trigger: 't3', tank: 'k4' };
const avg = a => a.reduce((x, y) => x + y, 0) / a.length;
(ONLY ? [ONLY] : ['normal', 'rich']).forEach(club => { console.log('\n== ' + club + ' club, ' + N + ' careers each way');
  const A = [], B = []; for (let i = 0; i < N; i++) { A.push(career(1000 + i, false, club, snap)); B.push(career(1000 + i, true, club, snap)); }
  snap.forEach((y, j) => { const sum = X => X.map(c => c[j]), all = X => [].concat(...sum(X)), ov = X => avg(all(X).map(p => PB.ovr(p))), cp = X => avg(all(X).map(p => p.capA)), up = avg(all(B).map(p => (p.up.spd || 0) + (p.up.sta || 0)));
    const wins = (X, tier, M) => { let n = 0; sum(X).forEach((T, i) => { for (let m = 0; m < M; m++) { const r = PB.rng(77000 + i * 100 + m), o = PB.genOpponents(r, PB.TIERS[tier], 1, 5)[0], a = T.map((p, q) => PB.effective(p, ROLE[q], gear, MK, 2)); if (PB.simulateMatch(a, o.players, 'hold', PB.oppPlan(r, o.style), r, { dropA: 0, dropB: o.drop }).won) n++; } }); return Math.round(1000 * n / (N * M)) / 10; };
    console.log('season ' + y + ': skill ' + ov(A).toFixed(1) + ' > ' + ov(B).toFixed(1) + ' | limit ' + cp(A).toFixed(1) + ' > ' + cp(B).toFixed(1) + ' | points gained on limits ' + up.toFixed(1) + ' | wins ' + [4, 5].map(t => PB.TIERS[t].name.split(' ')[0] + ' ' + wins(A, t, M) + ' > ' + wins(B, t, M)).join(', ')); }); });
