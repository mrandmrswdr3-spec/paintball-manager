/* In the game, 3D. You are one of your three players, in first person. Your two teammates and the three opponents
   are run by the same match engine as the manager game (engine.js), in its real-time mode; this file draws the
   field, moves you, and flies every paintball. It reads the manager's save for your team's colour, names and
   stats, and writes nothing to it. The 3D drawing is three.js (MIT licence, vendor/three-LICENSE.txt). */
import * as THREE from './vendor/three.module.min.js';

const PB = window.PB, $ = s => document.querySelector(s);
const W0 = 28, L0 = W0 * PB.GEO.asp;                    // the home field in metres: the same shape the manager draws
let W = W0, L = L0, N = 3;                              // this game's field and players a side: set by setup()
const EYE = 1.6, R_BODY = 0.36, H_BODY = 1.8;
const RT = { m: 2, T: 14 }, TICK = 0.19;                // engine real-time mode: about five engine ticks a second
const GRAV = 3, MY_GRAV = 4.5, MY_SPEED = 55, AI_SPEED = 42, RATE = 8, HOPPER = 200;
const TUCK = 0.32;                                       // how much of a leaning player stays behind the edge of his bunker, in metres
const STILL = 4, MOVING = 0.7;                          // how much easier you are to hit than the engine's bunkered player: standing in the open, and on the run
/* Opponent levels, named after the manager's divisions. Each level sets the three opponents' stats (the division's
   rating) and how they fight: how sure their paint is when it is aimed at you (aim), how long you can be in their
   sight before they open up (react), how long they stay out and tucked in when snap shooting (out, in), how long
   paint landing close keeps their head down (supp), and how many seconds you can hold your crosshair on one who is
   watching you before he ducks (duck). Ticks are engine ticks, about five a second. */
const LEVELS = ['Backyard', 'County', 'State', 'Regional', 'National', 'World'];
const SKILL = [
  { aim: 0.6, react: 5, out: [6, 10], in: [5, 8], supp: 9, duck: 99 },
  { aim: 1.3, react: 4, out: [6, 9], in: [4, 7], supp: 8, duck: 1.2 },
  { aim: 2.2, react: 3, out: [5, 8], in: [4, 6], supp: 7, duck: 0.9 },
  { aim: 3.5, react: 2, out: [4, 7], in: [3, 5], supp: 5, duck: 0.7 },
  { aim: 5.0, react: 2, out: [4, 6], in: [3, 5], supp: 4, duck: 0.55 },
  { aim: 7.0, react: 1, out: [3, 5], in: [2, 4], supp: 3, duck: 0.45 }];
const MATES = { aim: 1, react: 3, out: [5, 8], in: [4, 6], supp: 6 };   // your two teammates snap shoot too
const wx = x => (x - 0.5) * W, wz = y => (y - 0.5) * L, fx = x => x / W + 0.5, fy = z => z / L + 0.5;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);

/* ---- Your team, from the manager's save on this device (read only) ---- */
let SAVE = null;
const team = { name: 'Your team', color: '#e0245e', them: '#1b7fd4', plan: 'hold', mute: false, level: 0,
  pl: ['Front', 'Mid', 'Back'].map(n => ({ n, st: { spd: 50, acc: 50, sta: 50 } })) };
try {
  const slot = localStorage.getItem('paintball-manager-slot') || '1', key = 'paintball-manager-v1' + (slot === '1' ? '' : '-s' + slot);
  const S = JSON.parse(localStorage.getItem(key) || 'null');
  if (S && S.players && S.lineup) {
    team.level = clamp((S.lg ? S.lg.div : S.unlocked) | 0, 0, 5);   // start against your own division
    team.name = S.name || team.name; team.color = S.color || team.color; team.mute = !!S.mute; if (PB.PLANS[S.plan]) team.plan = S.plan;
    if (String(team.color).toLowerCase() === '#1b7fd4') team.them = '#e8590c';
    SAVE = S;
  }
} catch (e) { /* no save: an even team of 50s */ }
// The n players you take into a practice game: your lineup, then your best others, then guests as good as your average.
function roster(n) {
  const roles = PB.rolesFor(n), S = SAVE, ids = roles.map(() => null);
  if (S) {   // each of your players keeps the position he plays for you; the best of the rest fill what is left
    const src = n >= 5 && Array.isArray(S.lineup5) ? S.lineup5.map((id, i) => [id, PB.FORMATS[5].roles[i]]) : S.lineup.map((id, i) => [id, PB.SLOTS[i]]);
    const pool = src.filter(v => S.players.some(p => p.id === v[0]));
    S.players.slice().sort((a, b) => PB.ovr(b) - PB.ovr(a)).forEach(p => { if (!pool.some(v => v[0] === p.id)) pool.push([p.id, p.pref || '']); });
    roles.forEach((r, i) => { const k = pool.findIndex(v => v[1] === r); if (k >= 0) ids[i] = pool.splice(k, 1)[0][0]; });
    roles.forEach((r, i) => { if (ids[i] == null && pool.length) ids[i] = pool.shift()[0]; });
  }
  let gi = 0; const out = ids.map((id, i) => {
    const p = id == null ? null : S.players.find(q => q.id === id); if (!p) return null;
    let st = { spd: p.spd || 50, acc: p.acc || 50, sta: p.sta || 50 }; const mk = (S.markers || []).find(m => m.pid === p.id) || null;
    try { const e = PB.effective(p, roles[i], S.gear || { cleats: 0, mask: 0 }, mk, (S.staff && S.staff.tech) || 0); if (e && e.spd > 0) st = e; } catch (e) { /* plain stats */ }
    return { n: String(p.name || '').split(' ')[0] || PB.SLOT_NAME[roles[i]], st, air: PB.airHold(mk), gun: PB.gunTier(mk) };
  });
  const real = out.filter(Boolean), avg = k => real.length ? Math.round(real.reduce((t, p) => t + (p.st[k] || 50), 0) / real.length) : 50, base = { spd: avg('spd'), acc: avg('acc'), sta: avg('sta') };
  const air = real.length ? real.reduce((t, p) => t + p.air, 0) / real.length : 0.2, gun = real.length ? Math.round(real.reduce((t, p) => t + p.gun, 0) / real.length) : 1;
  return out.map((p, i) => p || { n: S ? 'Guest ' + (++gi) : PB.SLOT_NAME[roles[i]], st: base, air, gun });
}
/* ---- A real match, handed over by the manager (arena.html?m=1). It says who is playing and the score so far; this
   page plays the points and writes back only a result, which the manager books. Without it, this is the practice game. ---- */
const A_MATCH = 'paintball-arena-match', A_RESULT = 'paintball-arena-result';
let MATCH = null, RES = null;
try {
  if (/[?&]m=1/.test(window.location.search)) {
    const p = JSON.parse(localStorage.getItem(A_MATCH) || 'null');
    if (p && p.v === 1 && p.mid && Array.isArray(p.mine) && (p.mine.length === 3 || p.mine.length === 5) && p.opp && Array.isArray(p.opp.players) && p.opp.players.length === p.mine.length) MATCH = p;
  }
} catch (e) { /* no match: practice */ }
if (MATCH) {
  team.name = MATCH.team || team.name; team.color = MATCH.color || team.color; team.them = MATCH.them || team.them; team.mute = !!MATCH.mute; if (PB.PLANS[MATCH.plan]) team.plan = MATCH.plan;
  team.pl = MATCH.mine.map((p, i) => ({ n: String(p.n || 'Player ' + (i + 1)), st: p.st, air: typeof p.air === 'number' ? clamp(p.air, 0, 1) : 0.3, gun: clamp(p.gun | 0, 0, 5) }));
  const T0 = PB.TIERS0 || PB.TIERS; let b = 0; T0.forEach((t, i) => { if (Math.abs(t.rating - MATCH.opp.rating) < Math.abs(T0[b].rating - MATCH.opp.rating)) b = i; }); team.level = b;   // they fight like the division their rating belongs to
  try { const r = JSON.parse(localStorage.getItem(A_RESULT) || 'null'); if (r && r.mid === MATCH.mid && Array.isArray(r.points)) RES = r; } catch (e) { /* start fresh */ }
  if (!RES) RES = { v: 1, mid: MATCH.mid, points: [], sa: MATCH.sa | 0, sb: MATCH.sb | 0, done: false };
}
const saveRes = () => { try { localStorage.setItem(A_RESULT, JSON.stringify(RES)); } catch (e) { /* the manager will see what was saved last */ } };
document.documentElement.style.setProperty('--you', team.color);
document.documentElement.style.setProperty('--them', team.them);

/* ---- The scene ---- */
const canvas = $('#gl');
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' }); }
catch (e) { $('#menu .box').innerHTML = '<h1>No 3D here</h1><div>This device or browser cannot draw 3D.</div><a class="btn" href="index.html">‹ Manager</a>'; throw e; }
renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
const scene = new THREE.Scene(); scene.background = new THREE.Color(0x9fd0f2); scene.fog = new THREE.Fog(0x9fd0f2, 55, 140);
const camera = new THREE.PerspectiveCamera(72, 1, 0.08, 300); camera.rotation.order = 'YXZ'; scene.add(camera);
const hemi = new THREE.HemisphereLight(0xffffff, 0x54714f, 2.1); scene.add(hemi);
const sun = new THREE.DirectionalLight(0xfff4dc, 2.3); sun.position.set(-12, 30, 14); scene.add(sun);
function fit() { const w = window.innerWidth, h = window.innerHeight; renderer.setSize(w, h, false); camera.aspect = w / h; camera.fov = w >= h ? 72 : 96; camera.updateProjectionMatrix(); }
fit(); window.addEventListener('resize', fit);

const lam = c => new THREE.MeshLambertMaterial({ color: c });
const M = { white: new THREE.MeshBasicMaterial({ color: 0xffffff }), dark: lam(0x1d2126), pants: lam(0x2b3036), mask: lam(0x14171a), lens: lam(0x3a4656),
  bunk: [lam(0xf2b705), lam(0xf6c62a), lam(0xe9a900), lam(0xf2b705)], edge: new THREE.LineBasicMaterial({ color: 0x14171a }),
  net: new THREE.MeshBasicMaterial({ color: 0x14171a, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false }),
  ball: [new THREE.MeshBasicMaterial({ color: team.color }), new THREE.MeshBasicMaterial({ color: team.them })],
  splat: [lam(team.color), lam(team.them)] };
const GEO = { legs: new THREE.BoxGeometry(0.36, 0.84, 0.26), torso: new THREE.BoxGeometry(0.5, 0.64, 0.3), head: new THREE.SphereGeometry(0.16, 12, 10),
  visor: new THREE.BoxGeometry(0.27, 0.11, 0.08), gun: new THREE.BoxGeometry(0.07, 0.1, 0.72), hop: new THREE.SphereGeometry(0.09, 10, 8),
  ball: new THREE.SphereGeometry(0.055, 8, 6), splat: new THREE.SphereGeometry(0.09, 12, 8) };

const COL = [];   // everything solid: { x, z, hx, hz, h, kind: 'box' | 'cyl' | 'pyr', top }
/* ---- Maps. A map is a field for the match engine (so cover is real for both teams and for line of sight) plus a
   look. kinds are footprints in bunker units and skins says what stands on each; the last two skins are the big
   pieces in the corners. Everything is built here from plain shapes: nothing is downloaded or copied. ---- */
const MAPS = [
  { id: 'home', name: 'Home', look: 'turf', field: PB.FIELD0 },
  { id: 'warehouse', name: 'Warehouse', look: 'warehouse', skins: ['pallets', 'pillar', 'crates', 'crate', 'rack', 'container', 'container'],
    field: { name: 'Warehouse', len: 0.98, wid: 1, cover: 1.2, gaps: 0.85, snake: 1, theme: 0, seed: 3, wx: 'clear', extra: [[0.36, 0.72, 3], [0.64, 0.58, 1], [0.2, 0.575, 3]],
      kinds: [[1.3, 0.5], [0.8, 0.8], [1.0, 0.9], [0.85, 0.85], [1.5, 0.6]], rk: [0, 2, 3, 4, 1, 2], ck: [3, 1, 0], set: [[0.12, 0.95, 5, 2.6, 0.95], [0.88, 0.95, 6, 2.6, 0.95]] } },
  { id: 'woods', name: 'Woods', look: 'woods', skins: ['logs', 'tree', 'boulder', 'fort', 'spool', 'fallen', 'cabin'],
    field: { name: 'Woods', len: 1.28, wid: 1.14, cover: 1.05, gaps: 1.15, snake: 1.2, theme: 0, seed: 5, wx: 'clear', extra: [[0.38, 0.73, 1], [0.62, 0.6, 2], [0.15, 0.6, 1], [0.85, 0.72, 1]],
      kinds: [[1.35, 0.45], [0.8, 0.8], [1.1, 0.9], [0.9, 0.85], [0.85, 0.85]], rk: [1, 2, 0, 1, 3, 4], ck: [0, 1, 4], set: [[0.12, 0.95, 5, 2.7, 0.93], [0.88, 0.95, 6, 2.1, 0.95]] } },
  { id: 'boneyard', name: 'Boneyard', look: 'boneyard', skins: ['cars', 'drums', 'cab', 'heli', 'blocks', 'tyres', 'plane', 'bus'],
    field: { name: 'Boneyard', len: 1.15, wid: 1.1, cover: 1, gaps: 1, snake: 1, theme: 0, seed: 2, wx: 'clear', extra: [[0.39, 0.72, 1], [0.61, 0.58, 5], [0.17, 0.59, 4]],
      kinds: [[1.9, 0.85], [0.85, 0.85], [1.1, 0.95], [1.5, 0.9], [1.3, 0.45], [0.85, 0.85]], rk: [0, 2, 3, 1, 5, 4], ck: [4, 1, 5], set: [[0.12, 0.95, 6, 3.1, 0.95], [0.88, 0.95, 7, 3.2, 0.95]] } }
];
const LOOK = {
  turf: { sky: 0x9fd0f2, fog: [55, 140], hemi: [0xffffff, 0x54714f, 2.1], sun: 2.3, ground: ['#2e7a4d', '#2a7046'], line: 0xffffff },
  warehouse: { sky: 0x23272b, fog: [70, 190], hemi: [0xfff3dc, 0x5a5f66, 2.0], sun: 1.1, ground: ['#8d9296', '#878c90'], line: 0xe2b100 },
  woods: { sky: 0xa9c2a3, fog: [16, 95], hemi: [0xe4f0dd, 0x3d4a2f, 1.9], sun: 1.6, ground: ['#3f5a34', '#465f36'], line: 0xe2b100 },
  boneyard: { sky: 0xdccba6, fog: [35, 160], hemi: [0xfff4dc, 0x8a7550, 2.0], sun: 2.4, ground: ['#b89c70', '#b09466'], line: 0xffffff }
};
const MAT = {}, mat = c => MAT[c] || (MAT[c] = new THREE.MeshLambertMaterial({ color: c }));
// Small builders. Every part goes into a group standing on the ground at the middle of its footprint.
function part(g, geo, c, x, y, z, edge) {
  const m = new THREE.Mesh(geo, typeof c === 'number' ? mat(c) : c); m.position.set(x, y, z); g.add(m);
  if (edge) { const e = new THREE.LineSegments(new THREE.EdgesGeometry(geo, 30), M.edge); e.position.set(x, y, z); g.add(e); }
  return m;
}
const bx = (g, w, h, d, c, x, y, z, edge = true) => part(g, new THREE.BoxGeometry(w, h, d), c, x, y, z, edge);
const cy = (g, r, h, c, x, y, z, edge = true, rTop, seg) => part(g, new THREE.CylinderGeometry(rTop == null ? r : rTop, r, h, seg || 16), c, x, y, z, edge);
// a cylinder lying down along x or z; r is the radius at the low end of that axis, r2 at the high end
const tube = (g, r, len, c, x, y, z, ax, edge = true, r2) => { const geo = new THREE.CylinderGeometry(r2 == null ? r : r2, r, len, 14); if (ax === 'x') geo.rotateZ(-Math.PI / 2); else geo.rotateX(Math.PI / 2); return part(g, geo, c, x, y, z, edge); };
const wheels = (g, r, hx, hz, ax) => [-1, 1].forEach(sx => [-1, 1].forEach(sz => tube(g, r, 0.26, 0x1b1e21, sx * hx, r, sz * hz, ax, false)));
/* What stands on a footprint. (g, hx, hz, q, i): the group, half the footprint in metres, the engine's bunker, a
   number to vary colours with. Returns how tall it is and whether it is round, for paint and for walking into. */
const SKIN = {
  // warehouse
  pallets: (g, hx, hz) => { bx(g, 2 * hx, 0.16, 2 * hz, 0x7a5a36, 0, 0.08, 0); bx(g, 2 * hx - 0.1, 1.95, 2 * hz - 0.08, 0xc49a62, 0, 1.13, 0); [0.8, 1.5].forEach(y => bx(g, 2 * hx - 0.06, 0.07, 2 * hz - 0.04, 0x2f6fb0, 0, y, 0, false)); return { h: 2.1 }; },
  pillar: (g, hx) => { cy(g, hx, 7.2, 0xa7abad, 0, 3.6, 0, true, null, 12); cy(g, hx + 0.03, 1.0, 0xe2b100, 0, 0.5, 0, false, null, 12); return { h: 7.2, round: 1 }; },
  crates: (g, hx, hz) => { bx(g, 2 * hx, 1.2, 2 * hz, 0xa87b45, 0, 0.6, 0); bx(g, 1.7 * hx, 1.05, 1.7 * hz, 0x8f6638, 0.1 * hx, 1.725, -0.1 * hz); return { h: 2.25 }; },
  crate: (g, hx, hz) => { bx(g, 2 * hx, 2.1, 2 * hz, 0xb38a52, 0, 1.05, 0); [0.5, 1.6].forEach(y => bx(g, 2 * hx + 0.05, 0.14, 2 * hz + 0.05, 0x7a5a36, 0, y, 0, false)); return { h: 2.1 }; },
  rack: (g, hx, hz) => { bx(g, 2 * hx - 0.16, 2.3, 2 * hz - 0.1, 0xc9a877, 0, 1.25, 0); [-1, 1].forEach(s => bx(g, 0.1, 2.7, 2 * hz, 0x2f5fa8, s * (hx - 0.05), 1.35, 0, false)); [0.08, 0.9, 1.75, 2.5].forEach(y => bx(g, 2 * hx, 0.1, 2 * hz + 0.03, 0xe07b1a, 0, y, 0, false)); return { h: 2.5 }; },
  container: (g, hx, hz, q) => { const red = (q.x < 0.5) === (q.y > 0.5); bx(g, 2 * hx, 2.6, 2 * hz, red ? 0xb5452c : 0x2d6f9e, 0, 1.3, 0); for (let i = -4; i <= 4; i++) bx(g, 0.08, 2.4, 2 * hz + 0.06, red ? 0x953823 : 0x245a82, i * hx / 4.6, 1.3, 0, false); return { h: 2.6 }; },
  // woods
  logs: (g, hx, hz) => { [0.34, 1.02, 1.7].forEach((y, i) => tube(g, 0.34, 2 * hx - (i === 1 ? 0.3 : 0), 0x7a5533, 0, y, 0, 'x')); [-1, 1].forEach(sx => [-1, 1].forEach(sz => bx(g, 0.14, 2.2, 0.14, 0x4d3620, sx * (hx - 0.45), 1.1, sz * 0.42, false))); return { h: 2.05 }; },
  tree: (g, hx, hz, q, i) => { const h = 7 + (i % 3), c = [0x2f6b36, 0x3a7a3c, 0x2a5f33][i % 3]; cy(g, hx, h, 0x6b4a2f, 0, h / 2, 0, true, hx * 0.72, 10); part(g, new THREE.ConeGeometry(3.4, 5.5, 9), c, 0, h + 1.2, 0, false); part(g, new THREE.ConeGeometry(2.4, 4.2, 9), c, 0, h + 4, 0, false); return { h, round: 1 }; },
  boulder: (g, hx, hz, q, i) => { const geo = new THREE.DodecahedronGeometry(1, 0); geo.rotateY(i * 1.3); geo.scale(hx * 1.14, 1.45, hz * 1.14); part(g, geo, 0x8a8d88, 0, 1.05, 0, true); return { h: 2.3 }; },
  fort: (g, hx, hz) => { bx(g, 2 * hx, 2.0, 2 * hz, 0x8a6a45, 0, 1.0, 0); for (let i = -2; i <= 2; i++) bx(g, 0.05, 2.0, 2 * hz + 0.04, 0x5e4528, i * hx / 2.6, 1.0, 0, false); bx(g, 2 * hx + 0.3, 0.14, 2 * hz + 0.3, 0x4d3620, 0, 2.07, 0); return { h: 2.1 }; },
  spool: (g, hx) => { cy(g, hx, 0.16, 0xb08a55, 0, 0.08, 0); cy(g, hx * 0.8, 1.9, 0x8f6b3d, 0, 1.11, 0); cy(g, hx, 0.16, 0xb08a55, 0, 2.14, 0); return { h: 2.2, round: 1 }; },
  fallen: (g, hx, hz) => { const r = hz * 0.98; tube(g, r * 0.8, 2 * hx - 0.5, 0x6b4a2f, -0.25, r, 0, 'x', true, r); const geo = new THREE.CylinderGeometry(r * 1.45, r * 1.45, 0.4, 9); geo.rotateZ(Math.PI / 2); part(g, geo, 0x4d3620, hx - 0.25, r * 1.15, 0, true); return { h: 2 * r }; },
  cabin: (g, hx, hz, q) => { const s = q.y > 0.5 ? -1 : 1; bx(g, 2 * hx, 2.3, 2 * hz, 0x7a5533, 0, 1.15, 0); [0.45, 0.9, 1.35, 1.8].forEach(y => bx(g, 2 * hx + 0.05, 0.05, 2 * hz + 0.05, 0x4d3620, 0, y, 0, false));
    const roof = new THREE.CylinderGeometry(0, 1, 1.3, 4); roof.rotateY(Math.PI / 4); roof.scale(2.3 * hx / Math.SQRT2, 1, 2.5 * hz / Math.SQRT2); part(g, roof, 0x4a3a2a, 0, 2.95, 0, true); bx(g, 0.9, 1.7, 0.08, 0x2a2018, 0.5, 0.85, s * (hz + 0.02), false); return { h: 2.3 }; },
  // boneyard
  cars: (g, hx, hz, q, i) => { const P = [0xa5522e, 0x4f7a8a, 0xc9a13a, 0x6e7468, 0x8a3b3b];
    bx(g, 2 * hx, 0.62, 1.88 * hz, P[i % 5], 0, 0.62, 0); bx(g, 1.1 * hx, 0.5, 1.68 * hz, 0x2b3a44, -0.1 * hx, 1.18, 0); wheels(g, 0.33, hx * 0.62, hz * 0.86, 'z');
    bx(g, 1.9 * hx, 0.55, 1.8 * hz, P[(i + 2) % 5], 0.05 * hx, 1.715, 0); bx(g, hx, 0.42, 1.6 * hz, 0x2b3a44, 0.15 * hx, 2.2, 0); return { h: 2.4 }; },
  drums: (g, hx, hz, q, i) => { const P = [0x2d6f9e, 0xb5452c, 0xd1a521, 0x4e5b52]; [[-0.44, -0.28], [0.44, -0.28], [0, 0.46]].forEach((o, j) => [0, 1].forEach(k => cy(g, hx * 0.52, 1.0, P[(i + j + k) % 4], o[0] * hx, 0.5 + k * 1.02, o[1] * hx, true, null, 12))); return { h: 2.05, round: 1 }; },
  cab: (g, hx, hz, q, i) => { const s = q.y > 0.5 ? -1 : 1;   // nose toward the middle of the field
    bx(g, 2 * hx, 2.0, 2 * hz, [0x4e6b8a, 0xb07a2a, 0x5d7a55][i % 3], 0, 1.35, 0); bx(g, 2 * hx - 0.3, 0.7, 0.06, 0x2b3a44, 0, 1.8, s * (hz + 0.01), false); bx(g, 2 * hx + 0.1, 0.3, 0.2, 0x3a3f44, 0, 0.5, s * (hz + 0.06), false);
    wheels(g, 0.42, hx - 0.1, hz * 0.55, 'x'); return { h: 2.35 }; },
  heli: (g, hx, hz, q, i) => { const c = [0x5d6b4a, 0xd9d4c5][i % 2], body = new THREE.SphereGeometry(1, 14, 10); body.scale(hx, 1.14, hz); part(g, body, c, 0, 1.2, 0, false);
    [-1, 1].forEach(s => bx(g, 1.8 * hx, 0.08, 0.08, 0x2a2d30, 0, 0.05, s * hz * 0.7, false)); bx(g, 0.06, 0.8, hz * 1.3, 0x2b3a44, -hx * 0.84, 1.45, 0, false);
    tube(g, 0.24, 3.4, c, hx + 1.3, 2.35, 0, 'x', false, 0.1); bx(g, 0.1, 1.1, 0.7, c, hx + 2.9, 2.85, 0, false);   // tail boom and fin: above head height
    cy(g, 0.12, 0.6, 0x2a2d30, 0, 2.6, 0, false); bx(g, 7.4, 0.05, 0.3, 0x2a2d30, 0, 2.95, 0, false); bx(g, 0.3, 0.05, 7.4, 0x2a2d30, 0, 2.95, 0, false); return { h: 2.3 }; },
  blocks: (g, hx, hz) => { bx(g, 2 * hx, 1.0, 2 * hz, 0xa3a59f, 0, 0.5, 0); bx(g, 2 * hx - 0.25, 1.0, 2 * hz - 0.12, 0x979a94, 0, 1.5, 0); return { h: 2.0 }; },
  tyres: (g, hx) => { for (let j = 0; j < 5; j++) { const geo = new THREE.TorusGeometry(hx * 0.64, hx * 0.36, 8, 16); geo.rotateX(Math.PI / 2); part(g, geo, j % 2 ? 0x26292c : 0x1b1e21, j % 2 ? 0.05 : -0.04, 0.32 + j * 0.44, 0, false); } return { h: 2.3, round: 1 }; },
  plane: (g, hx, hz, q) => { const s = q.x < 0.5 ? -1 : 1, r = hz * 0.98, w = 0xe8e4d8;   // nose toward the side line, wing overhead
    tube(g, r, 1.2 * hx, w, 0, r, 0, 'x'); tube(g, s > 0 ? r : r * 0.3, 0.4 * hx, w, s * 0.8 * hx, r, 0, 'x', true, s > 0 ? r * 0.3 : r); tube(g, s > 0 ? r * 0.35 : r, 0.4 * hx, w, -s * 0.8 * hx, r * 1.1, 0, 'x', true, s > 0 ? r : r * 0.35);
    bx(g, 1.9, 0.2, 10.5, w, s * 0.15 * hx, 2 * r + 0.3, 0); bx(g, 0.9, 1.5, 0.12, 0xb5452c, -s * 0.9 * hx, 2 * r + 0.55, 0); bx(g, 0.8, 0.1, 3.2, w, -s * 0.9 * hx, 2 * r - 0.1, 0, false);
    bx(g, 1.2 * hx, 0.22, 2 * r + 0.02, 0xb5452c, 0, r, 0, false); bx(g, 0.06, 2.2, 0.2, 0x2a2d30, s * (hx + 0.02), r, 0, false); return { h: 2 * r }; },
  bus: (g, hx, hz) => { bx(g, 2 * hx, 2.3, 2 * hz, 0x3f8f8a, 0, 1.55, 0); bx(g, 2 * hx + 0.05, 0.75, 2 * hz + 0.05, 0x2b3a44, 0, 1.95, 0, false); bx(g, 2 * hx - 0.2, 0.12, 2 * hz - 0.2, 0xe8e4d8, 0, 2.76, 0, false); wheels(g, 0.45, hx * 0.62, hz - 0.12, 'z'); return { h: 2.7 }; }
};
let FG = null;
const SPEC = new THREE.Vector3(0, 25, L / 2 + 5);   // where you watch from once you are out
function buildField(MAP, FIELD, n) {
  if (FG) { scene.remove(FG); FG.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material && o.material.map) { o.material.map.dispose(); o.material.dispose(); } }); }
  FG = new THREE.Group(); scene.add(FG); COL.length = 0;
  const size = PB.fieldSize(FIELD, n), look = MAP.look, K = LOOK[look];
  W = W0 * size.w; L = L0 * size.l; SPEC.set(0, 20 + W * 0.2, L / 2 + 6);
  scene.background.set(K.sky); scene.fog.color.set(K.sky); scene.fog.near = K.fog[0]; scene.fog.far = K.fog[1];
  hemi.color.set(K.hemi[0]); hemi.groundColor.set(K.hemi[1]); hemi.intensity = K.hemi[2]; sun.intensity = K.sun;
  const c = document.createElement('canvas'); c.width = 8; c.height = 64; const g2 = c.getContext('2d');
  g2.fillStyle = K.ground[0]; g2.fillRect(0, 0, 8, 32); g2.fillStyle = K.ground[1]; g2.fillRect(0, 32, 8, 32);
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.repeat.set(1, (L + 60) / 9.6); tex.magFilter = THREE.NearestFilter;
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(W + 110, L + 60), new THREE.MeshLambertMaterial({ map: tex })); ground.rotation.x = -Math.PI / 2; FG.add(ground);
  const lineM = K.line === 0xffffff ? M.white : (MAT.line || (MAT.line = new THREE.MeshBasicMaterial({ color: K.line })));
  const line = (w, d, x, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), lineM); m.rotation.x = -Math.PI / 2; m.position.set(x, 0.012, z); FG.add(m); };
  line(W, 0.14, 0, -L / 2); line(W, 0.14, 0, L / 2); line(0.14, L, -W / 2, 0); line(0.14, L, W / 2, 0); line(W, 0.1, 0, 0);
  // a start gate at each end, in the two teams' colours
  [[L / 2 - 0.5, team.color], [-L / 2 + 0.5, team.them]].forEach(([z, col]) => { bx(FG, 4.4, 0.3, 0.3, mat(col), 0, 2.6, z, false); [-2.2, 2.2].forEach(x => bx(FG, 0.2, 2.6, 0.2, M.dark, x, 1.3, z, false)); });
  const NX = W / 2 + 1.3, NZ = L / 2 + 1.6;
  const wall = (w, h, x, y, z, ry, m) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); p.rotation.y = ry; FG.add(p); };
  const ring = (h, m) => { wall(NX * 2, h, 0, h / 2, -NZ, 0, m); wall(NX * 2, h, 0, h / 2, NZ, Math.PI, m); wall(NZ * 2, h, -NX, h / 2, 0, Math.PI / 2, m); wall(NZ * 2, h, NX, h / 2, 0, -Math.PI / 2, m); };
  const posts = (h, m) => { const nx = Math.max(2, Math.round(NX / 3.6)), nz = Math.max(3, Math.round(NZ / 3.6));
    for (let i = -nz; i <= nz; i++) [-NX, NX].forEach(x => bx(FG, 0.16, h, 0.16, m, x, h / 2, i * NZ / nz, false)); for (let i = -nx + 1; i < nx; i++) [-NZ, NZ].forEach(z => bx(FG, 0.16, h, 0.16, m, i * NX / nx, h / 2, z, false)); };
  let seed = 7; const rnd01 = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  if (look === 'turf' || look === 'boneyard') { ring(5, M.net); posts(5, M.dark); }
  if (look === 'warehouse') {   // four walls and a roof you only see from inside, beams and strip lights
    ring(7.4, mat(0x74818c)); wall(NX * 2, 1.2, 0, 0.6, -NZ + 0.02, 0, mat(0xe2b100)); wall(NX * 2, 1.2, 0, 0.6, NZ - 0.02, Math.PI, mat(0xe2b100));
    const roof = new THREE.Mesh(new THREE.PlaneGeometry(NX * 2, NZ * 2), mat(0x4a5058)); roof.rotation.x = Math.PI / 2; roof.position.y = 7.4; FG.add(roof);
    const glow = MAT.glow || (MAT.glow = new THREE.MeshBasicMaterial({ color: 0xfff3c4 }));
    for (let z = -NZ + 3; z < NZ; z += 6) { bx(FG, NX * 2, 0.4, 0.3, 0x2a2d30, 0, 7.1, z, false); for (let x = -NX + 4; x < NX; x += 8) bx(FG, 2.2, 0.08, 0.35, glow, x, 6.85, z, false); }
  }
  if (look === 'woods') {       // tape round the field and the wood carrying on past it
    const tape = MAT.tape || (MAT.tape = new THREE.MeshBasicMaterial({ color: 0xe2b100, side: THREE.DoubleSide })); wall(NX * 2, 0.08, 0, 1.0, -NZ, 0, tape); wall(NX * 2, 0.08, 0, 1.0, NZ, 0, tape); wall(NZ * 2, 0.08, -NX, 1.0, 0, Math.PI / 2, tape); wall(NZ * 2, 0.08, NX, 1.0, 0, Math.PI / 2, tape); posts(1.2, mat(0x4d3620));
    for (let i = 0; i < 44; i++) { const side = i % 4, t = rnd01() * 2 - 1, out = 2.5 + rnd01() * 9, x = side < 2 ? (side ? 1 : -1) * (NX + out) : t * (NX + 6), z = side < 2 ? t * (NZ + 6) : (side === 2 ? 1 : -1) * (NZ + out), h = 7 + rnd01() * 4, g = new THREE.Group(); g.position.set(x, 0, z); FG.add(g);
      cy(g, 0.4, h, 0x6b4a2f, 0, h / 2, 0, false, 0.28, 8); part(g, new THREE.ConeGeometry(2.6 + rnd01(), 6, 8), [0x2f6b36, 0x3a7a3c, 0x2a5f33][i % 3], 0, h + 1, 0, false); }
  }
  if (look === 'boneyard') {    // outside the fence: a big wreck, a tower and a row of scrap
    const g = new THREE.Group(); g.position.set(NX + 9, 0, -3); FG.add(g); const w = 0xcfcabb;
    tube(g, 2.5, 20, w, 0, 2.5, 0, 'z'); tube(g, 0.8, 5, w, 0, 2.5, -12.5, 'z', true, 2.5); tube(g, 2.5, 6, w, 0, 2.9, 13, 'z', true, 1.0); bx(g, 0.3, 5.5, 3.6, 0x8a3b3b, 0, 7.4, 14.2); bx(g, 13, 0.5, 4.2, w, -6.5, 2.2, -1); bx(g, 3, 0.4, 2.6, w, 3.6, 1.2, 1);
    const t = new THREE.Group(); t.position.set(-NX - 8, 0, 5); FG.add(t); bx(t, 3.2, 9, 3.2, 0xb9b2a0, 0, 4.5, 0); bx(t, 4.6, 1.9, 4.6, 0x2b3a44, 0, 9.95, 0); bx(t, 5, 0.3, 5, 0xb9b2a0, 0, 11.05, 0);
    [[-NX - 5, -9], [-NX - 5.5, -3], [NX + 4.5, 14]].forEach((o, i) => { const k = new THREE.Group(); k.position.set(o[0], 0, o[1]); FG.add(k); SKIN.cars(k, 2.1, 0.95, null, i + 1); k.rotation.y = Math.PI / 2 + i * 0.2; });
  }
  // cover: the very same layout and footprints the match engine uses for line of sight
  const solid = (mesh, col) => { FG.add(mesh); const e = new THREE.LineSegments(new THREE.EdgesGeometry(mesh.geometry, 30), M.edge); e.position.copy(mesh.position); e.scale.copy(mesh.scale); FG.add(e); COL.push(col); };
  PB.bunkers(FIELD, n).forEach((q, i) => {
    const x = wx(q.x), z = wz(q.y), hx = q.hw * W, hz = q.hh * L;
    if (MAP.skins) { const g = new THREE.Group(); g.position.set(x, 0, z); FG.add(g); const r = SKIN[MAP.skins[q.kind]](g, hx, hz, q, i + (FIELD.seed | 0)); COL.push(r.round ? { x, z, hx: Math.min(hx, hz), hz: Math.min(hx, hz), h: r.h, kind: 'cyl' } : { x, z, hx, hz, h: r.h, kind: 'box' }); return; }
    const mt = M.bunk[q.kind]; let m, col;
    if (q.kind === 1) { const h = 2.3; m = new THREE.Mesh(new THREE.CylinderGeometry(hx, hx, h, 22), mt); m.position.set(x, h / 2, z); col = { x, z, hx, hz: hx, h, kind: 'cyl' }; }
    else if (q.kind === 2) { const h = 2.4, top = 0.38, geo = new THREE.CylinderGeometry(top * Math.SQRT2, Math.SQRT2, h, 4); geo.rotateY(Math.PI / 4); m = new THREE.Mesh(geo, mt); m.scale.set(hx, 1, hz); m.position.set(x, h / 2, z); col = { x, z, hx, hz, h, kind: 'pyr', top }; }
    else { const h = q.kind === 0 ? 2.0 : 2.1; m = new THREE.Mesh(new THREE.BoxGeometry(hx * 2, h, hz * 2), mt); m.position.set(x, h / 2, z); col = { x, z, hx, hz, h, kind: 'box' }; }
    solid(m, col);
  });
  // the snake down the left side of a tournament field: low, only scenery to the engine, but solid here
  if (look === 'turf' && n <= 5) for (let k = -2; k <= 2; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.1, 1.7), M.bunk[1]); m.position.set(wx(0.035), 0.55, k * 2.3); solid(m, { x: wx(0.035), z: k * 2.3, hx: 0.45, hz: 0.85, h: 1.1, kind: 'box' }); }
}
function inside(c, x, y, z) {
  if (y < 0 || y > c.h) return false; const dx = Math.abs(x - c.x), dz = Math.abs(z - c.z);
  if (c.kind === 'cyl') return dx * dx + dz * dz < c.hx * c.hx;
  const k = c.kind === 'pyr' ? 1 - (1 - c.top) * (y / c.h) : 1; return dx < c.hx * k && dz < c.hz * k;
}
// Keep a standing body of radius r out of everything solid and inside the lines.
function pushOut(p, r) {
  for (let pass = 0; pass < 2; pass++) for (const c of COL) {
    const dx = p.x - c.x, dz = p.z - c.z;
    if (c.kind === 'cyl') { const d = Math.hypot(dx, dz), m = c.hx + r; if (d < m) { if (d > 1e-4) { p.x = c.x + dx * m / d; p.z = c.z + dz * m / d; } else p.x = c.x + m; } continue; }
    const s = c.kind === 'pyr' ? 0.9 : 1, hx = c.hx * s, hz = c.hz * s;
    const ox = dx - clamp(dx, -hx, hx), oz = dz - clamp(dz, -hz, hz), d = Math.hypot(ox, oz);
    if (d >= r) continue;
    if (d > 1e-5) { p.x += ox / d * (r - d); p.z += oz / d * (r - d); }
    else if (hx + r - Math.abs(dx) < hz + r - Math.abs(dz)) p.x = c.x + (dx < 0 ? -1 : 1) * (hx + r); else p.z = c.z + (dz < 0 ? -1 : 1) * (hz + r);
  }
  p.x = clamp(p.x, -W / 2 + r, W / 2 - r); p.z = clamp(p.z, -L / 2 + r, L / 2 - r);
}

/* ---- Players ---- */
function makeFig(color) {
  const g = new THREE.Group(), jersey = lam(color);
  const add = (geo, mat, x, y, z) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); g.add(m); return m; };
  add(GEO.legs, M.pants, 0, 0.42, 0); add(GEO.torso, jersey, 0, 1.16, 0); add(GEO.head, M.mask, 0, 1.64, 0); add(GEO.visor, M.lens, 0, 1.65, -0.13);
  add(GEO.gun, M.dark, 0.2, 1.3, -0.44); add(GEO.hop, jersey, 0.2, 1.43, -0.3);
  scene.add(g);
  return { g, jersey, color: new THREE.Color(color) };
}
const F = [];
function setFigs(n) { F.forEach(f => { scene.remove(f.g); f.jersey.dispose(); }); F.length = 0; for (let i = 0; i < 2 * n; i++) F.push(makeFig(i < n ? team.color : team.them)); }
// Your own marker, in the corner of your view: body, barrel, loader, regulator, grip, tank and your two hands, from
// plain shapes. A better marker body (tier 0 to 5) wears more of your team's colour.
const vm = new THREE.Group(); vm.scale.setScalar(0.72); camera.add(vm);
function buildGun(tier) {
  while (vm.children.length) { const o = vm.children[0]; vm.remove(o); o.traverse(q => { if (q.geometry) q.geometry.dispose(); }); }
  const g = new THREE.Group(); g.position.set(0.3, -0.31, -0.6); g.rotation.set(0.05, 0.075, 0); vm.add(g);
  const you = mat(team.color), body = mat(tier >= 4 ? 0x3b3f45 : 0x2b2e33), black = mat(0x15171a), rubber = mat(0x101214), glove = mat(0x23262b), steel = mat(0xb9bec4), acc = tier >= 2 ? you : mat(0x41454b);
  const B = (w, h, d, m, x, y, z, rx) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m); o.position.set(x, y, z); if (rx) o.rotation.x = rx; g.add(o); return o; };
  const Z = (r, len, m, x, y, z, rx, r2) => { const geo = new THREE.CylinderGeometry(r2 == null ? r : r2, r, len, 14); geo.rotateX(Math.PI / 2); const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); if (rx) o.rotation.x = rx; g.add(o); return o; };
  const Y = (r, h, m, x, y, z) => { const o = new THREE.Mesh(new THREE.CylinderGeometry(r, r, h, 14), m); o.position.set(x, y, z); g.add(o); return o; };
  const E = (sx, sy, sz, m, x, y, z) => { const geo = new THREE.SphereGeometry(1, 14, 10); geo.scale(sx, sy, sz); const o = new THREE.Mesh(geo, m); o.position.set(x, y, z); g.add(o); return o; };
  B(0.058, 0.08, 0.26, body, 0, 0, 0); B(0.06, 0.012, 0.2, acc, 0, 0.046, -0.01); if (tier >= 3) B(0.062, 0.03, 0.12, you, 0, -0.002, -0.03); B(0.05, 0.05, 0.03, black, 0, 0.004, 0.142);      // body, rail, side plate, back cap
  Z(0.0155, 0.4, black, 0, 0.012, -0.33); Z(0.0205, 0.09, black, 0, 0.012, -0.5); Z(0.0215, 0.014, acc, 0, 0.012, -0.452); if (tier >= 5) Z(0.0215, 0.014, steel, 0, 0.012, -0.2);   // barrel, tip, rings
  Y(0.021, 0.05, black, 0, 0.062, 0.02); E(0.054, 0.05, 0.1, mat(0x30343a), 0, 0.128, 0.045); E(0.045, 0.017, 0.074, you, 0, 0.163, 0.05); B(0.11, 0.011, 0.026, you, 0, 0.128, 0.0);   // feed neck, loader, lid, band
  Y(0.02, 0.11, mat(0x1c1e22), 0, -0.09, -0.09); Y(0.0235, 0.016, acc, 0, -0.148, -0.09);                                                  // regulator under the front
  B(0.036, 0.03, 0.12, body, 0, -0.052, 0.04); B(0.04, 0.115, 0.046, rubber, 0, -0.112, 0.088, -0.26); B(0.01, 0.01, 0.075, black, 0, -0.09, 0.02); B(0.008, 0.034, 0.01, steel, 0, -0.07, 0.036, 0.2);   // frame, grip, guard, trigger
  Z(0.034, 0.22, mat(0x17191c), 0, -0.178, 0.215, -0.3); Z(0.0347, 0.04, acc, 0, -0.169, 0.185, -0.3); E(0.034, 0.034, 0.034, mat(0x17191c), 0, -0.211, 0.32);   // air tank behind the grip
  B(0.056, 0.064, 0.074, glove, -0.004, -0.098, -0.09); const la = B(0.056, 0.056, 0.36, you, -0.095, -0.2, 0.03, 0.46); la.rotation.y = -0.55;   // front hand and sleeve
  B(0.056, 0.085, 0.064, glove, 0.004, -0.108, 0.09, -0.26); B(0.066, 0.066, 0.32, you, 0.03, -0.215, 0.24, 0.55);                              // trigger hand and sleeve
}
buildGun(1);

/* ---- Paintballs and splats ---- */
const BALLS = [], SPLATS = []; let splatAt = 0;
for (let i = 0; i < 180; i++) { const m = new THREE.Mesh(GEO.ball, M.ball[0]); m.visible = false; scene.add(m); BALLS.push({ m, on: false, pos: m.position, vel: new THREE.Vector3() }); }
for (let i = 0; i < 140; i++) { const m = new THREE.Mesh(GEO.splat, M.splat[0]); m.visible = false; scene.add(m); SPLATS.push(m); }
function splat(x, y, z, t, flat) { const m = SPLATS[splatAt++ % SPLATS.length]; m.material = M.splat[t]; m.position.set(x, y, z); const s = rnd(0.8, 1.5); m.scale.set(s, flat ? 0.12 : s, s); m.visible = true; }
const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
// from and aim are points in the world; the ball is thrown to land on aim (its drop is allowed for).
function fireBall(from, aim, speed, t, kind, by, hitWho) {
  const b = BALLS.find(q => !q.on); if (!b) return;
  const fl = Math.max(0.02, from.distanceTo(aim) / speed);
  b.vel.copy(aim).sub(from).divideScalar(fl); b.vel.y += 0.5 * GRAV * fl;
  b.pos.copy(from); b.on = true; b.m.visible = true; b.m.material = M.ball[t]; b.t = t; b.kind = kind; b.by = by; b.life = 0; b.hitWho = hitWho; b.max = hitWho >= 0 ? fl : 3; b.g = GRAV;
}
function killBall(b) { b.on = false; b.m.visible = false; }
function balls(dt) {
  for (const b of BALLS) {
    if (!b.on) continue;
    const n = Math.max(1, Math.ceil(b.vel.length() * dt / 0.22)), h = dt / n;
    for (let i = 0; i < n && b.on; i++) {
      tmpA.copy(b.pos); b.vel.y -= b.g * h; b.pos.addScaledVector(b.vel, h); b.life += h;
      const p = b.pos;
      if (b.hitWho >= 0 && b.life >= b.max) { killBall(b); break; }                                  // the engine already decided this one lands
      if (p.y <= 0.03) { splat(p.x, 0.03, p.z, b.t, true); killBall(b); break; }
      if (Math.abs(p.x) > W / 2 + 1.2 || Math.abs(p.z) > L / 2 + 1.5 || b.life > 3) { killBall(b); break; }   // the netting
      let hitC = false; for (const c of COL) if (inside(c, p.x, p.y, p.z)) { hitC = true; break; }
      if (hitC) { splat(tmpA.x, tmpA.y, tmpA.z, b.t, false); sound('splat', dist2me(p)); if (b.kind === 'me') scare(p, 3.2); killBall(b); break; }
      if (b.kind === 'me') {
        if (p.y < 2.4) scare(p, 1.3);
        for (let k = N; k < 2 * N && b.on; k++) { const f = F[k]; if (!X.ps[k].alive || f.dead || p.y > H_BODY) continue;
          if (Math.hypot(p.x - f.x, p.z - f.z) < (f.moving ? R_BODY - 0.06 : R_BODY + 0.06)) { if (PB.tagOut(X, k, G.slot)) { f.dieAt = G.now; G.tags++; flashHit(); sound('tag', 0); show(F_NAME[k] + ' OUT', '', 900); } killBall(b); } }
      } else if (b.kind === 'atMe' && H.alive && p.y > 0.1 && p.y < H_BODY && Math.hypot(p.x - H.x, p.z - H.z) < R_BODY) { killBall(b); youOut(b.by); }
    }
  }
}
const dist2me = p => Math.hypot(p.x - H.x, p.z - H.z);
// Your paint going past an opponent, or splatting on his bunker, makes him duck back in. Better players pop back out sooner,
// and after ducking he gets one clear look before he can be pinned again.
function scare(p, reach) {
  for (let k = N; k < 2 * N; k++) { const f = F[k]; if (!X.ps[k].alive || f.dead || G.now < f.suppAt || Math.hypot(p.x - f.x, p.z - f.z) > reach) continue;
    const n = SKILL[G.level].supp; if (PB.suppress(X, k, n)) f.suppAt = G.now + n * TICK + 1.2; }
}

/* ---- Sound: small synthesised pops, nothing downloaded ---- */
let AC = null;
function sound(kind, dist, pitch) {
  if (team.mute) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state === 'suspended') AC.resume();
    const t = AC.currentTime, vol = clamp(1 - (dist || 0) / 45, 0.08, 1), g = AC.createGain(); g.connect(AC.destination);
    const tone = (f0, f1, d, type, v) => { const o = AC.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(v * vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(g); o.start(t); o.stop(t + d + 0.02); };
    if (kind === 'pop') tone(520 * (pitch || 1), 90, 0.07, 'square', 0.16);
    else if (kind === 'far') tone(360, 80, 0.06, 'square', 0.07);
    else if (kind === 'splat') tone(180, 60, 0.05, 'sawtooth', 0.06);
    else if (kind === 'tag') { tone(660, 990, 0.14, 'triangle', 0.3); }
    else if (kind === 'out') tone(220, 55, 0.5, 'sawtooth', 0.3);
    else if (kind === 'horn') tone(300, 290, 0.45, 'square', 0.18);
  } catch (e) { /* no sound on this device */ }
}

/* ---- The match ---- */
const G = { state: 'menu', slot: 1, level: team.level, map: 0, field: PB.FIELD0, rv: 1, score: [0, 0], now: 0, last: 0, acc: 0, until: 0, tags: 0, count: 0 };
if (!MATCH) try { const v = localStorage.getItem('paintball-arena-level'); if (v != null && v !== '') G.level = clamp(+v | 0, 0, 5); } catch (e) { /* start at your division */ }
const H = { x: 0, z: 0, vx: 0, vz: 0, yaw: 0, pitch: 0, alive: true, paint: HOPPER, cool: 0, speed: 5.4, kick: 0, air: 1 };
let F_NAME = [];
const OPP = ['Ace', 'Blitz', 'Cruz', 'Dax', 'Echo', 'Finn', 'Gage', 'Hawk', 'Ivy', 'Jett'];
const isPlain = f => !f || (f.len === 1 && f.wid === 1 && f.cover === 1 && f.gaps === 1 && f.snake === 1 && !(f.extra && f.extra.length) && !f.kinds);
const esc = t => String(t).replace(/[<>&"]/g, '');
// Everything that depends on the map and the team size: the field, the figures, the names, the buttons.
function setup(mapI, n) {
  if (MATCH) { n = MATCH.mine.length; mapI = 0; const f = MATCH.opts && MATCH.opts.field; G.field = isPlain(f) ? PB.FIELD0 : Object.assign({}, f, { wx: 'clear' }); }   // a real match: the event's own field, in clear weather
  else {
    n = [3, 5, 7, 10].indexOf(n) < 0 ? 3 : n; mapI = clamp(mapI | 0, 0, MAPS.length - 1);
    const f = MAPS[mapI].field; G.field = n > 5 && f !== PB.FIELD0 && f.wid > 1 ? Object.assign({}, f, { wid: 1 }) : f;   // big games are already on a wider field
    team.pl = roster(n);
    try { localStorage.setItem('paintball-arena-map', MAPS[mapI].id); localStorage.setItem('paintball-arena-size', String(n)); } catch (e) { /* not kept */ }
  }
  N = n; G.map = mapI; buildField(MAPS[mapI], G.field, n); setFigs(n); X = null;
  G.rv = (L0 / L) * (G.field.len || 1);   // opponents and teammates run as fast in metres here as on the home field
  F_NAME = team.pl.map(p => p.n).concat(MATCH ? MATCH.opp.players.map(p => String(p.n || 'Them')) : OPP.slice(0, n));
  $('#top').classList.toggle('many', n > 5);
  const roles = PB.rolesFor(n), list = n <= 5 ? team.pl.map((p, i) => ({ i, big: p.n, small: PB.SLOT_NAME[roles[i]] })) : ['F', 'M', 'B'].map(r => { const i = roles.indexOf(r); return { i, big: PB.SLOT_NAME[r], small: team.pl[i].n }; });
  const def = roles.indexOf('M');
  $('#m-pick').innerHTML = list.map(o => `<button class="btn${o.i === def ? ' go' : ''}" data-i="${o.i}">${esc(o.big)}<small${o.i === def ? ' style="color:#fff"' : ''}>${esc(o.small)}</small></button>`).join('');
  document.querySelectorAll('#m-map button').forEach((b, i) => b.classList.toggle('on', i === mapI)); document.querySelectorAll('#m-size button').forEach(b => b.classList.toggle('on', +b.dataset.n === n));
  if (G.state === 'menu') { camera.position.set(-W * 0.32, look0(), L / 2 + 6); camera.lookAt(2, 1, -2); }
}
const look0 = () => MAPS[G.map].look === 'warehouse' ? 5.6 : 7;   // the view behind the first screen stays under the warehouse roof
const TO_WIN = MATCH ? (MATCH.need | 0) || 2 : 2;
let X = null, rng = null;

function newPoint() {
  const r = (PB.TIERS0 || PB.TIERS)[G.level].rating, st = (a, b, c) => ({ spd: clamp(r + a, 1, 99), acc: clamp(r + b, 1, 99), sta: clamp(r + c, 1, 99) });
  const A = team.pl.map(p => p.st);
  if (MATCH) {   // the team you actually drew, as tired as the match has made both sides, playing the way they play
    const k = (MATCH.k | 0) + RES.points.length, last = RES.points.length ? RES.points[RES.points.length - 1].opp : MATCH.opp.last, style = PB.PLANS[MATCH.opp.style] ? MATCH.opp.style : 'hold';
    G.oppPlan = k === 0 || !PB.PLANS[last] ? (PB.PLANS[MATCH.opp.plan] ? MATCH.opp.plan : PB.oppPlan(Math.random, style)) : (Math.random() < 0.7 ? last : PB.oppPlan(Math.random, style));
    const o = Object.assign({}, MATCH.opts || {}); o.field = G.field;
    X = PB.pointInitK(A, MATCH.opp.players.map(p => p.st), team.plan, G.oppPlan, o, k);
  } else { const off = [[2, -1, 0], [0, 0, 0], [-2, 2, 0], [1, 1, -1], [-1, 0, 2]];   // practice: opponents as good as that division's teams
    X = PB.pointInit(A, A.map((_, i) => st(off[i % 5][0], off[i % 5][1], off[i % 5][2])), team.plan, ['rush', 'hold', 'flank'][Math.floor(Math.random() * 3)], G.field); }
  X.rt = { m: RT.m, T: RT.T, v: G.rv, sk: [MATES, SKILL[G.level]] }; X.ticks = Math.round(X.ticks * RT.T * (N > 5 ? 1.5 : 1));
  rng = PB.rng((Math.random() * 1e9) | 0);
  const me = X.ps[G.slot]; me.you = true; me.free = true;
  X.ps.forEach((p, i) => { const f = F[i]; f.px = f.cx = f.x = wx(p.x); f.pz = f.cz = f.z = wz(p.y); f.lean = 0; f.leanTo = 0; f.leanUntil = 0; f.swerve = 0; f.moving = false;
    f.face = p.team === 0 ? 0 : Math.PI; f.dead = false; f.dieAt = 0; f.fall = 0; f.suppAt = 0; f.g.visible = i !== G.slot; f.g.scale.set(1, 1, 1); f.g.rotation.set(0, f.face, 0); f.g.position.set(f.x, 0, f.z); f.jersey.color.copy(f.color); });
  BALLS.forEach(killBall);
  Object.assign(H, { x: wx(me.x), z: wz(me.y), vx: 0, vz: 0, yaw: 0, pitch: 0, alive: true, paint: HOPPER, cool: 0, kick: 0, air: 1, speed: 4.3 + 2.4 * (team.pl[G.slot].st.spd || 50) / 99 });
  G.acc = 0; G.state = 'count'; G.count = 3; G.until = G.now + 0.8; show('3', '', 700); hud(true); grab(false);
}
function setLevel(l) {
  G.level = clamp(l | 0, 0, 5); if (!MATCH) try { localStorage.setItem('paintball-arena-level', String(G.level)); } catch (e) { /* not kept */ }
  $('#m-lvname').textContent = LEVELS[G.level]; document.querySelectorAll('#m-lv button').forEach((b, i) => b.classList.toggle('go', i === G.level));
}
function startMatch(slot) { G.slot = clamp(slot | 0, 0, N - 1); buildGun(team.pl[G.slot].gun | 0); G.score = MATCH ? [RES.sa, RES.sb] : [0, 0]; G.tags = 0; $('#menu').hidden = true; $('#end').hidden = true; newPoint(); if (window.matchMedia && window.matchMedia('(pointer: fine)').matches) { document.body.classList.add('mouse'); grab(); } }

const leanOf = o => { const m = (o || 0) * W; return Math.abs(m) > TUCK ? m - Math.sign(m) * TUCK : m; };
function onShot(s) {
  const f = F[s.from], sp = X.ps[s.from], tp = X.ps[s.to], toMe = s.to === G.slot && H.alive;
  const ox = wx(sp.x) + (s.o || 0) * W, oz = wz(sp.y);
  let ax = toMe ? H.x : wx(tp.x) + (s.p || 0) * W, az = toMe ? H.z : wz(tp.y), ay = 1.15, kind = 'fx';
  const d = Math.hypot(ax - ox, az - oz) || 1, ux = (ax - ox) / d, uz = (az - oz) / d;
  f.leanTo = leanOf(s.o); f.leanUntil = G.now + 0.3; f.face = Math.atan2(-ux, -uz);
  const from = tmpB.set(ox + ux * 0.5, 1.32, oz + uz * 0.5), wide = () => (Math.random() < 0.5 ? -1 : 1);
  if (toMe) {
    kind = 'atMe';
    const fl = d / AI_SPEED, still = Math.hypot(H.vx, H.vz) < 1.2;
    ax += H.vx * fl * 0.85; az += H.vz * fl * 0.85;                                   // every ball is thrown at where you are heading, so stopping or turning throws them off
    if (!s.blk && Math.random() < (s.ch || 0) * (still ? STILL : MOVING) * SKILL[G.level].aim) { ax += rnd(-0.12, 0.12); az += rnd(-0.12, 0.12); ay = rnd(0.9, 1.4); }   // a ball that will find you if you carry on
    else if (!s.blk) { const r = Math.random();                                       // a miss, still real paint: over your head, short, or wide
      if (r < 0.35) ay = rnd(2.3, 3.4); else if (r < 0.55) { const sh = rnd(1.5, 4); ax -= ux * sh; az -= uz * sh; ay = 0.05; } else { const lat = H.vx * -uz + H.vz * ux;                                         // how fast you are crossing the shooter's line of fire
        const off = Math.abs(lat) > 1 ? -Math.sign(lat) * (rnd(0.9, 2.6) + Math.abs(lat) * fl * 0.85) : rnd(1.0, 2.4) * wide();   // crossing: the paint trails behind you. Otherwise: wide to one side
        ax += -uz * off; az += ux * off; ay = rnd(0.5, 2.2); } }
  } else if (s.hit) F[s.to].dieAt = G.now + d / AI_SPEED;
  else if (!s.blk) { const off = rnd(0.6, 1.7) * wide(); ax += -uz * off; az += ux * off; ay = rnd(0.6, 2.2); }
  fireBall(from, tmpA.set(ax, ay, az), AI_SPEED, sp.team, kind, s.from, kind === 'fx' && s.hit ? s.to : -1);
  sound('far', Math.hypot(ox - H.x, oz - H.z));
}
// One engine tick: tell it where you are, let everyone else think, then turn its shots into paintballs.
function tick() {
  const me = X.ps[G.slot];
  if (H.alive) { me.x = clamp(fx(H.x), 0.02, 0.98); me.y = clamp(fy(H.z), 0.02, 0.98); me.moving = Math.hypot(H.vx, H.vz) > 1.2; }
  const n0 = X.shots.length, paused = PB.pointRun(X, rng, () => true);
  X.ps.forEach((p, i) => { const f = F[i]; f.px = f.cx; f.pz = f.cz; f.cx = wx(p.x); f.cz = wz(p.y); f.moving = !!p.moving; if (!p.alive && !f.dead && !f.dieAt) f.dieAt = G.now; });
  for (let k = n0; k < X.shots.length; k++) onShot(X.shots[k]);
  if (X.shots.length > 4000) X.shots.length = 0;   // nothing reads old shots; keep the list short
  if (X.frames.length > 4) X.frames.length = 1;
  if (!paused) endPoint();
}
function youOut(by) {
  if (!H.alive) return;
  H.alive = false; PB.tagOut(X, G.slot, by); sound('out', 0); show('OUT', F_NAME[by] + ' got you', 1600);
  const fl = $('#flash'); fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go');   // a splash of their paint across the screen
}
function endPoint() {
  if (G.state !== 'play') return;
  if (X.winner < 0) PB.pointEnd(X, rng);
  const won = X.winner === 0; G.score[won ? 0 : 1]++; G.state = 'over'; G.until = G.now + 2.6; sound('horn', 0);
  if (MATCH) { RES.points.push({ w: won ? 1 : 0, opp: G.oppPlan, outs: X.outs.map(o => ({ who: o.who, by: o.by })) }); RES.sa = G.score[0]; RES.sb = G.score[1]; RES.done = Math.max(RES.sa, RES.sb) >= TO_WIN; saveRes(); }
  show(won ? 'POINT' : 'THEIR POINT', G.score[0] + ' – ' + G.score[1], 2400); hud(true);
}
function endMatch() {
  const won = G.score[0] > G.score[1]; G.state = 'end'; document.exitPointerLock && document.exitPointerLock();
  $('#e-eye').textContent = G.score[0] + ' – ' + G.score[1] + (G.tags ? ' · ' + G.tags + (G.tags === 1 ? ' TAG' : ' TAGS') : '');
  $('#e-title').textContent = won ? 'You win' : 'You lose'; $('#end').hidden = false;
  const nx = $('#e-next'), up = !MATCH && won && G.level < 5; nx.hidden = !up; if (up) nx.textContent = 'Next: ' + LEVELS[G.level + 1]; $('#e-again').classList.toggle('go', !up);
  $('#e-eye').textContent = (MATCH ? String(MATCH.label || 'Match').toUpperCase() : (G.map || N !== 3 ? MAPS[G.map].name.toUpperCase() + ' · ' + N + ' V ' + N + ' · ' : '') + LEVELS[G.level].toUpperCase()) + ' · ' + $('#e-eye').textContent;
  if (MATCH) { $('#e-again').hidden = true; const bk = $('#e-back'); bk.classList.add('go'); bk.textContent = 'Back to the manager'; }
}

// On a phone, pointing at an opponent you have a clear line to fires the marker: aiming with a thumb is hard enough.
function onTarget(dir) { return aimedAt(dir) >= 0; }
// Which opponent the crosshair is on, with nothing solid in between: his number, or -1.
function aimedAt(dir) {
  for (let i = N; i < 2 * N; i++) {
    const f = F[i]; if (!X.ps[i].alive || f.dead || (f.dieAt && G.now >= f.dieAt)) continue;
    const px = f.x - H.x, py = 1.1 - EYE, pz = f.z - H.z, t = px * dir.x + py * dir.y + pz * dir.z; if (t < 1.5 || t > 60) continue;
    if (Math.hypot(px - dir.x * t, pz - dir.z * t) > 0.5 || Math.abs(py - dir.y * t) > 0.85) continue;
    let clear = true; const n = Math.ceil(t / 0.3);
    for (let k = 1; k < n && clear; k++) { const q = k / n * t, x = H.x + dir.x * q, y = EYE + dir.y * q, z = H.z + dir.z * q; for (const c of COL) if (inside(c, x, y, z)) { clear = false; break; } }
    if (clear) return i;
  }
  return -1;
}
// How far away the thing under the crosshair is: the first bunker, player or patch of ground along the line of sight.
function aimDist(dir) {
  for (let d = 3; d < 60; d += 0.25) {   // never nearer than 3 m: closer than that the ball would leave the barrel at a silly angle
    const x = H.x + dir.x * d, y = EYE + dir.y * d, z = H.z + dir.z * d;
    if (y <= 0.02) return d;
    for (const c of COL) if (inside(c, x, y, z)) return d;
    if (y < H_BODY) for (let i = N; i < 2 * N; i++) { const f = F[i]; if (f.dead) continue; if (Math.hypot(x - f.x, z - f.z) < R_BODY) return d; }   // opponents only: your paint passes your own team
  }
  return 60;
}
function human(dt) {
  // moving
  let f = IN.f, s = IN.s; const k = IN.keys;
  if (k.w) f += 1; if (k.s) f -= 1; if (k.d) s += 1; if (k.a) s -= 1;
  if (k.arrowleft || k.q) H.yaw += 2.2 * dt; if (k.arrowright || k.e) H.yaw -= 2.2 * dt;
  if (k.arrowup) H.pitch = Math.min(PITCH_MAX, H.pitch + 1.2 * dt); if (k.arrowdown) H.pitch = Math.max(-PITCH_MAX, H.pitch - 1.2 * dt);
  const len = Math.hypot(f, s); if (len > 1) { f /= len; s /= len; }
  const sy = Math.sin(H.yaw), cy = Math.cos(H.yaw), tvx = (-sy * f + cy * s) * H.speed, tvz = (-cy * f - sy * s) * H.speed, e = Math.min(1, dt * 12);
  H.vx += (tvx - H.vx) * e; H.vz += (tvz - H.vz) * e;
  H.x += H.vx * dt; H.z += H.vz * dt; pushOut(H, R_BODY + 0.04);
  // shooting
  H.cool -= dt;
  const cp = Math.cos(H.pitch), dir = tmpA.set(-sy * cp, Math.sin(H.pitch), -cy * cp);
  // An opponent who is watching you does not stand there while you line him up: hold the crosshair on him too long and he ducks.
  const on = aimedAt(dir);
  for (let i = N; i < 2 * N; i++) { const f = F[i], p = X.ps[i]; if (i !== on || !(p.sawF > 0) || p.moving || p.pkOut === false) { f.aimed = 0; continue; }
    f.aimed = (f.aimed || 0) + dt; if (f.aimed >= SKILL[G.level].duck && G.now >= f.suppAt) { const n = SKILL[G.level].in[1]; if (PB.suppress(X, i, n)) f.suppAt = G.now + n * TICK + 0.6; f.aimed = 0; } }
  /* Air. Every ball takes a little pressure and the marker's regulator puts it back. A cheap marker cannot keep up with
     a held trigger: the pressure sags, and a ball fired on low pressure leaves slower (so it drops) and wanders more.
     hold is 0 for a rental on a steel tank and 1 for the best body and tank, which barely sags at all. */
  const hold = team.pl[G.slot].air || 0; H.air += (1 - H.air) * (1 - Math.exp(-(1.2 + 1.8 * hold) * dt));
  if (H.cool <= 0 && H.paint > 0 && (IN.fire || k[' '] || k.f || (IN.touch && on >= 0))) {
    H.cool = 1 / RATE; H.paint--; H.kick = 0.05;
    const air = H.air; H.air = Math.max(0.2, H.air - (0.098 - 0.068 * hold));
    if (air < 0.5 && !G.airTold) { G.airTold = 1; show('LOW AIR', 'Fire in short bursts', 1500); }
    const right = tmpB.set(cy, 0, -sy), from = new THREE.Vector3(H.x, EYE, H.z).addScaledVector(right, 0.2).addScaledVector(dir, 0.6); from.y -= 0.17;
    // The marker sits low and to the right of your eye, so the ball is thrown at whatever the crosshair is on: it lands
    // there at two metres or at thirty. Past that, each ball wanders (less with Accuracy, more on the run) and drops.
    const acc = team.pl[G.slot].st.acc || 50, sd = (0.03 - 0.018 * clamp(acc, 1, 99) / 99) * (Math.hypot(H.vx, H.vz) > 1.5 ? 1.6 : 1) * (1 + 2.2 * Math.pow(1 - air, 1.5)), dist = aimDist(dir);
    const far = 1 + Math.max(0, dist - 15) / 25;                             // past 15 m a paintball starts to wander: at 40 m it is twice as wild
    const wob = () => (rnd(-1, 1) + rnd(-1, 1) + rnd(-1, 1)) * sd * far * dist;   // roughly bell-shaped: most balls near the middle, a few well wide
    const aim = new THREE.Vector3(H.x, EYE, H.z).addScaledVector(dir, dist); aim.x += wob(); aim.y += wob(); aim.z += wob();
    const b0 = BALLS.find(q => !q.on);
    if (b0) { const fl = Math.max(0.02, from.distanceTo(aim) / (MY_SPEED * (0.7 + 0.3 * air))); b0.vel.copy(aim).sub(from).divideScalar(fl); b0.pos.copy(from); b0.on = true; b0.m.visible = true; b0.m.material = M.ball[0]; b0.t = 0; b0.kind = 'me'; b0.by = G.slot; b0.life = 0; b0.hitWho = -1; b0.max = 3; b0.g = MY_GRAV; }
    sound('pop', 0, 0.62 + 0.38 * air); hud();
  }
}
const lerpA = (a, b, t) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * t; };
function figs(dt) {
  const a = clamp(G.acc / TICK, 0, 1);
  F.forEach((f, i) => {
    if (i === G.slot || f.dead) return;
    if (f.dieAt && G.now >= f.dieAt) {   // out: he drops his marker and goes grey, then leaves the field
      f.fall += dt; f.jersey.color.lerp(GREY, Math.min(1, dt * 6)); f.g.scale.y = Math.max(0.4, 1 - f.fall * 0.9); if (f.fall > 1.1) { f.dead = true; f.g.visible = false; } return; }
    let x = f.px + (f.cx - f.px) * a; const z = f.pz + (f.cz - f.pz) * a;
    const p = X.ps[i], watching = i >= N && H.alive && p.sawF > 0 && p.pkOut !== false;   // out and looking at you, even before he fires
    const lt = f.moving || p.pkOut === false ? 0 : G.now < f.leanUntil ? f.leanTo : watching ? leanOf(p.sawO) : 0; f.lean += (lt - f.lean) * Math.min(1, dt * 12);
    if (watching && G.now >= f.leanUntil) f.face = Math.atan2(-(H.x - f.x), -(H.z - f.z));
    // a runner goes round a bunker, not through it
    let need = 0;
    if (f.moving) for (const c of COL) { const dx = x - c.x, reach = c.hx + R_BODY + 0.12; if (Math.abs(dx) >= reach) continue;
      const prox = clamp(1 - (Math.abs(z - c.z) - c.hz) / 1.6, 0, 1); if (prox <= 0) continue;
      const side = Math.abs(dx) > 0.05 ? Math.sign(dx) : (f.cx - f.px >= 0 ? 1 : -1), n = side * (reach - Math.abs(dx)) * prox; if (Math.abs(n) > Math.abs(need)) need = n; }
    f.swerve += (need - f.swerve) * Math.min(1, dt * 8);
    f.wv = (f.wv || 0) + ((f.moving ? (i >= N ? 0.25 + 0.09 * G.level : 0.3) : 0) - (f.wv || 0)) * Math.min(1, dt * 6);   // runners weave; better players weave more
    x += f.lean + f.swerve + Math.sin(G.now * 7 + i * 2.1) * f.wv; f.x = x; f.z = z;
    f.g.position.set(x, f.moving ? Math.abs(Math.sin(G.now * 11 + i)) * 0.07 : 0, z);
    let face = f.face; const mx = f.cx - f.px, mz = f.cz - f.pz;
    if (f.moving && Math.hypot(mx, mz) > 0.02) face = Math.atan2(-mx, -mz); else if (G.now > f.leanUntil + 1.2) face = i < N ? 0 : Math.PI;
    f.g.rotation.y = lerpA(f.g.rotation.y, face, Math.min(1, dt * 10));
    f.g.rotation.z = -f.lean * 0.12;
  });
}
const GREY = new THREE.Color(0x8a8f94);

/* ---- What you see around the edge of the screen ---- */
let hudKey = '', msgT = 0;
function hud(force) {
  if (!X) return;
  const a = X.ps.slice(0, N).map(p => p.alive ? 1 : 0).join(''), b = X.ps.slice(N).map(p => p.alive ? 1 : 0).join(''), key = a + b + G.score.join() + H.paint;
  if (key === hudKey && !force) return; hudKey = key;
  const pips = s => s.split('').map(c => `<i class="${c === '1' ? '' : 'x'}"></i>`).join('');
  $('#pipA').innerHTML = pips(a); $('#pipB').innerHTML = pips(b); $('#score').textContent = G.score[0] + ' – ' + G.score[1]; $('#balls').textContent = H.paint;
}
function show(big, small, ms) { const el = $('#msg'); el.innerHTML = big + (small ? '<small>' + small + '</small>' : ''); el.classList.add('on'); msgT = performance.now() + (ms || 1200); }
function flashHit() { const c = $('#cross'); c.classList.add('hit'); setTimeout(() => c.classList.remove('hit'), 220); }

/* ---- Controls: two thumbs on a phone; keys and a mouse or trackpad on a computer ---- */
const IN = { f: 0, s: 0, fire: false, keys: {}, stick: null, look: null, fireId: null };
const SENS_TOUCH = 0.0055, SENS_MOUSE = 0.0024;
const PITCH_MAX = 0.6;   // about 34 degrees up or down: the horizon never leaves the screen
function look(dx, dy, k) { H.yaw -= dx * k; H.pitch = clamp(H.pitch - dy * k * 0.75, -PITCH_MAX, PITCH_MAX); }
const pad = $('#touch'), stickEl = $('#stick'), fireEl = $('#fire');
const overFire = e => { const r = fireEl.getBoundingClientRect(); return Math.hypot(e.clientX - (r.left + r.width / 2), e.clientY - (r.top + r.height / 2)) < r.width * 0.7; };
pad.addEventListener('pointerdown', e => {
  sound('', 0);   // wakes the sound up on the first touch
  if (e.pointerType === 'mouse') return;   // the mouse is handled for the whole page, below
  IN.touch = true; pad.setPointerCapture && pad.setPointerCapture(e.pointerId);
  if (overFire(e)) { IN.fireId = e.pointerId; IN.fire = true; IN.fx = e.clientX; IN.fy = e.clientY; fireEl.classList.add('on'); }
  else if (e.clientX < window.innerWidth * 0.45 && IN.stick == null) { IN.stick = { id: e.pointerId, x: e.clientX, y: e.clientY }; stickEl.style.display = 'block'; stickEl.style.left = (e.clientX - 60) + 'px'; stickEl.style.top = (e.clientY - 60) + 'px'; stickEl.firstElementChild.style.transform = ''; }
  else if (IN.look == null) IN.look = { id: e.pointerId, x: e.clientX, y: e.clientY };
});
pad.addEventListener('pointermove', e => {
  if (e.pointerType === 'mouse') return;
  if (IN.stick && e.pointerId === IN.stick.id) { const dx = clamp((e.clientX - IN.stick.x) / 46, -1, 1), dy = clamp((e.clientY - IN.stick.y) / 46, -1, 1); IN.s = dx; IN.f = -dy; stickEl.firstElementChild.style.transform = `translate(${dx * 34}px,${dy * 34}px)`; }
  else if (IN.look && e.pointerId === IN.look.id) { look(e.clientX - IN.look.x, e.clientY - IN.look.y, SENS_TOUCH); IN.look.x = e.clientX; IN.look.y = e.clientY; }
  else if (e.pointerId === IN.fireId) { look(e.clientX - IN.fx, e.clientY - IN.fy, SENS_TOUCH); IN.fx = e.clientX; IN.fy = e.clientY; }
});
const lift = e => {
  if (e.pointerType === 'mouse') return;
  if (IN.stick && e.pointerId === IN.stick.id) { IN.stick = null; IN.f = IN.s = 0; stickEl.style.display = 'none'; }
  if (IN.look && e.pointerId === IN.look.id) IN.look = null;
  if (e.pointerId === IN.fireId) { IN.fireId = null; IN.fire = false; fireEl.classList.remove('on'); }
};
pad.addEventListener('pointerup', lift); pad.addEventListener('pointercancel', lift);
const playing = () => G.state === 'play' || G.state === 'count';
const locked = () => document.pointerLockElement === canvas;
// Capturing the pointer: the browser hides it and gives us its movement with no screen edge to stop at. The browser
// only allows it from a click or a key press, so every one of those asks again until it is granted. lockFails counts
// refusals, so the game can say so and offer two-finger looking in its place.
let lockFails = 0, failAt = 0, askAt = 0, asking = false, askGesture = false;
const framed = (() => { try { return window.self !== window.top; } catch (e) { return true; } })();
const lockFail = () => { if (!asking) return; asking = false; if (askGesture) { if (!lockFails) failAt = performance.now(); lockFails++; } };
const inMatch = () => G.state === 'play' || G.state === 'count' || G.state === 'over';   // 'over' is the pause between points
// by: false when the game asks by itself (a new point), which a browser may refuse without it meaning anything.
const grab = (by, gap) => {
  if (!inMatch() || locked() || !canvas.requestPointerLock || !document.body.classList.contains('mouse')) return;
  const now = performance.now(); if (now - askAt < (gap || 30)) return;
  askAt = now; asking = true; askGesture = by !== false;
  try { const pr = canvas.requestPointerLock(); if (pr && pr.catch) pr.catch(lockFail); } catch (e) { lockFail(); }
};
document.addEventListener('pointerlockerror', lockFail);
// true once the browser has refused several real clicks or key presses over more than two seconds
const lockRefused = () => lockFails >= 3 && performance.now() - failAt > 2000;
// Mouse buttons, for the whole page: a click captures the pointer and fires; letting go stops. (While the pointer is
// captured its events go to the canvas, so listening on the touch overlay alone left the marker firing for ever.)
document.addEventListener('pointerdown', e => {
  if (e.pointerType !== 'mouse' || e.button !== 0) return;
  if (e.target && e.target.closest && e.target.closest('a,button,.sheet')) return;
  document.body.classList.add('mouse'); grab(); if (playing()) IN.fire = true;
});
document.addEventListener('pointerup', e => { if (e.pointerType === 'mouse') IN.fire = false; });
// Some browsers only allow the capture from one kind of event, so the plain mouse events ask as well.
['mousedown', 'mouseup', 'click'].forEach(t => document.addEventListener(t, e => { if (e.button === 0 && !(e.target && e.target.closest && e.target.closest('a,button,.sheet'))) grab(); }));
// A trackpad or mouse looks just by moving: no button held. Capturing the pointer hides it and stops it at no edge.
// The view only ever turns on real movement: a freak jump from the browser (they happen as the pointer is captured)
// is thrown away, and nothing turns the view by itself.
document.addEventListener('mousemove', e => {
  const mx = e.movementX || 0, my = e.movementY || 0;
  if (IN.skip > 0) { IN.skip--; return; }
  if (Math.abs(mx) > 220 || Math.abs(my) > 220) return;
  if (locked() || (playing() && document.body.classList.contains('mouse'))) look(mx, my, SENS_MOUSE);
});
document.addEventListener('pointerlockchange', () => { IN.skip = 2; asking = false; if (locked()) lockFails = 0; else IN.fire = false; });
// Two fingers on a trackpad would otherwise zoom the page or swipe back to the last page in the middle of a point.
window.addEventListener('wheel', e => { if (!playing()) return; e.preventDefault(); if (!locked() && !e.ctrlKey && document.body.classList.contains('mouse')) look(-e.deltaX, -e.deltaY, SENS_MOUSE * 0.9); }, { passive: false });
['gesturestart', 'gesturechange', 'gestureend'].forEach(t => document.addEventListener(t, e => e.preventDefault()));
window.addEventListener('keydown', e => { const k = String(e.key).toLowerCase(); IN.keys[k] = true; if (k === ' ' || k.startsWith('arrow')) e.preventDefault(); if (k !== 'escape') { document.body.classList.add('mouse'); grab(true, e.repeat ? 300 : 30); } });
window.addEventListener('keyup', e => { IN.keys[String(e.key).toLowerCase()] = false; });
window.addEventListener('blur', () => { IN.keys = {}; IN.fire = false; });

/* ---- Every frame ---- */
function frame(ts) {
  requestAnimationFrame(frame);
  const dt = Math.min(0.05, G.last ? (ts - G.last) / 1000 : 0.016); G.last = ts;
  if (msgT && performance.now() > msgT) { $('#msg').classList.remove('on'); msgT = 0; }
  if (!G.hold) advance(dt);
  document.body.classList.toggle('playing', playing() && H.alive);
  $('#dead').hidden = !(G.state === 'play' && !H.alive);
  $('#cross').style.display = H.alive ? '' : 'none';
  const lh = $('#lockhint'), free = inMatch() && document.body.classList.contains('mouse') && !locked(); lh.hidden = !free;
  if (free) { const t = lockRefused() ? (framed ? 'OPEN THE GAME IN ITS OWN TAB TO AIM · OR SWIPE WITH TWO FINGERS' : 'THIS BROWSER WILL NOT CAPTURE THE POINTER · SWIPE WITH TWO FINGERS TO LOOK') : 'CLICK TO AIM'; if (lh.textContent !== t) lh.textContent = t; }
  renderer.render(scene, camera);
}
function advance(dt) {
  if (G.state === 'menu' || G.state === 'end' || !X) return;
  G.now += dt;
  if (G.state === 'count' && G.now >= G.until) { G.count--; if (G.count > 0) { show(String(G.count), '', 700); G.until = G.now + 0.8; } else { G.state = 'play'; show('GO', '', 700); sound('horn', 0); } }
  if (G.state === 'play') {
    if (H.alive) human(dt);
    G.acc += dt * (H.alive ? 1 : 4);                       // once you are out the rest plays through fast
    while (G.acc >= TICK && G.state === 'play') { G.acc -= TICK; tick(); }
  } else if (G.state === 'over' && G.now >= G.until) { if (Math.max(G.score[0], G.score[1]) >= TO_WIN) endMatch(); else newPoint(); }
  balls(dt); figs(dt); hud();
  if (H.alive) { camera.position.set(H.x, EYE, H.z); camera.rotation.set(H.pitch, H.yaw, 0); H.kick *= Math.pow(0.001, dt); vm.visible = true;
    const sp = Math.min(1, Math.hypot(H.vx, H.vz) / 3); G.bob = (G.bob || 0) + dt * (3 + sp * 9); const turn = H.yaw - (G.yaw0 == null ? H.yaw : G.yaw0); G.yaw0 = H.yaw; G.sway = clamp((G.sway || 0) * Math.pow(0.002, dt) + clamp(turn, -0.15, 0.15) * 0.4, -0.05, 0.05);
    vm.position.set(Math.sin(G.bob * 0.5) * 0.005 * sp, -Math.abs(Math.sin(G.bob)) * 0.007 * sp, H.kick); vm.rotation.set(H.kick * 0.9, G.sway, 0);
    const av = Math.round(H.air * 50) / 50; if (av !== G.airShown) { G.airShown = av; const ab = $('#airbar'); ab.style.transform = 'scaleX(' + av + ')'; ab.className = av < 0.45 ? 'out' : av < 0.7 ? 'low' : ''; } }
  else { camera.position.lerp(SPEC, Math.min(1, dt * 2)); camera.lookAt(0, 0, -2); vm.visible = false; }
}

/* ---- The first screen ---- */
(function menu() {
  $('#m-team').textContent = MATCH ? String(MATCH.label || 'Match').toUpperCase() + ' · VS ' + String(MATCH.opp.name || 'them').toUpperCase() : team.name.toUpperCase() + ' · 3D';
  if (MATCH) { $('#m-lvrow').hidden = true; $('#m-lv').hidden = true; $('#m-note').hidden = false; $('#m-note').textContent = 'First to ' + TO_WIN + (RES.sa || RES.sb ? ' · ' + RES.sa + ' – ' + RES.sb + ' so far' : '') + ' · it counts'; }
  let m0 = 0, n0 = 3; if (!MATCH) try { m0 = Math.max(0, MAPS.findIndex(m => m.id === localStorage.getItem('paintball-arena-map'))); n0 = +localStorage.getItem('paintball-arena-size') || 3; } catch (e) { /* home field, three a side */ }
  $('#m-map').innerHTML = MAPS.map((m, i) => `<button data-m="${i}">${m.name}</button>`).join(''); $('#m-size').innerHTML = [3, 5, 7, 10].map(n => `<button data-n="${n}">${n} v ${n}</button>`).join('');
  $('#m-map').hidden = $('#m-size').hidden = !!MATCH;
  $('#m-map').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setup(+b.dataset.m, N); });
  $('#m-size').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setup(G.map, +b.dataset.n); });
  setup(m0, n0);
  $('#m-pick').addEventListener('click', e => { const b = e.target.closest('button'); if (b) startMatch(+b.dataset.i); });
  const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  $('#m-keys').innerHTML = coarse ? '<span>Left thumb <b>move</b></span><span>Right thumb <b>look</b></span><span>Aim at them: it <b>fires</b></span>' + (window.innerHeight > window.innerWidth ? '<span><b>Sideways</b> is better</span>' : '')
    : '<span><b>A W S D</b> move</span><span><b>Trackpad</b> looks</span><span><b>Space</b> shoots</span><span><b>Arrows</b> turn too</span>';
  $('#e-again').addEventListener('click', () => startMatch(G.slot));
  $('#e-next').addEventListener('click', () => { setLevel(G.level + 1); startMatch(G.slot); });
  $('#m-lv').innerHTML = LEVELS.map((n, i) => `<button class="btn lv" data-l="${i}">${i + 1}</button>`).join('');
  $('#m-lv').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setLevel(+b.dataset.l); });
  setLevel(G.level);
  const ua = navigator.userAgent, br = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
  if (!coarse) $('#m-diag').textContent = br + (/Electron/.test(ua) ? ' (in an app)' : '') + ' · ' + (framed ? 'inside a frame' : 'own tab') + ' · ' + (canvas.requestPointerLock ? 'aim capture ready' : 'no aim capture');
  if (MATCH && RES.done) { G.score = [RES.sa, RES.sb]; $('#menu').hidden = true; endMatch(); }   // this match is already over: only the way back is left
})();
requestAnimationFrame(frame);
window.__arena = { G, H, F, IN, COL, BALLS, team, start: startMatch, get X() { return X; }, get lockFails() { return lockFails; }, get lockRefused() { return lockRefused(); }, tick, advance, out: youOut, setup, MAPS, get W() { return W; }, get L() { return L; }, get N() { return N; }, get names() { return F_NAME; }, buildGun, vm };   // for the automated checks
