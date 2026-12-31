const PB = require('./engine.js');
const rand = PB.rng(42);
const T = n => [0, 1, 2].map(() => ({ spd: n, acc: n, nrv: n }));
const plans = ['rush', 'hold', 'flank'];
function rate(A, B, pa, pb, N = 3000) {
  let w = 0, ticks = 0, time = 0, pts = 0;
  for (let i = 0; i < N; i++) {
    const m = PB.simulateMatch(A, B, pa, pb, rand);
    if (m.won) w++;
    for (const p of m.points) { ticks += p.frames.length; pts++; if (p.reason === 'time') time++; }
  }
  return { win: (w / N * 100).toFixed(0), avgTicks: (ticks / pts).toFixed(0), timePct: (time / pts * 100).toFixed(0) };
}
console.log('Plan matrix, equal 60s (row = you, col = them): match win %');
for (const a of plans) console.log(a.padEnd(6), plans.map(b => { const r = rate(T(60), T(60), a, b); return `${b}:${r.win}% t${r.avgTicks} to${r.timePct}`; }).join('  '));
console.log('Rating edge (hold v hold):');
for (const d of [-20, -10, -5, 5, 10, 20]) console.log(d, rate(T(60 + d), T(60), 'hold', 'hold').win);
console.log('Low and high ends:', rate(T(35), T(35), 'rush', 'hold'), rate(T(92), T(92), 'rush', 'hold'));
