/* In the game, 3D. You are one of your three players, in first person. Your two teammates and the three opponents
   are run by the same match engine as the manager game (engine.js), in its real-time mode; this file draws the
   field, moves you, and flies every paintball. It reads the manager's save for your team's colour, names and
   stats, and writes nothing to it. The 3D drawing is three.js (MIT licence, vendor/three-LICENSE.txt). */
import * as THREE from './vendor/three.module.min.js';
import { makeKit } from './kit3d.js?v=1798778271';
import { buildComplex } from './stadium.js?v=1798778271';

const PB = window.PB, $ = s => document.querySelector(s);
const W0 = 28, L0 = W0 * PB.GEO.asp;                    // the home field in metres: the same shape the manager draws
let W = W0, L = L0, N = 3;                              // this game's field and players a side: set by setup()
const EYE = 1.6, R_BODY = 0.36, H_BODY = 1.8;
const OUT_X = 1.3, OUT_Z = 1.6;                           // how far outside the painted lines the net, fence or tape stands
const RT = { m: 2, T: 14 }, TICK = 0.19;                // engine real-time mode: about five engine ticks a second
const GRAV = 3, AI_SPEED = 42, RATE = 8, HOPPER = 200;
/* Your paint flies like a real paintball: it leaves at 85 m/s (about 280 feet a second), the air slows it hard, and gravity
   is real. DRAG is the share of its speed it loses each metre. The crosshair is sighted in to ZERO metres: up to there the
   paint lands on it, past there it falls away below it. SCAT is how far off line a ball leaves the barrel (radians, at
   Accuracy 0 and how much 99 takes off); CURVE is how hard a ball can bend in the air, which only shows from long range. */
const BALL = { speed: 85, g: 9.8, drag: 0.022, zero: 20, scat: [0.024, 0.0135], least: 0.004, curve: 4, run: 1.1, settle: 0.35 };
function sag(d) { let x = 0, y = 0, v = BALL.speed, vy = 0; const h = 0.01; while (x < d) { const q = Math.min(h, (d - x) / v); vy += BALL.g * q; y += vy * q; x += v * q; const k = 1 / (1 + BALL.drag * v * q); v *= k; vy *= k; if (q < 1e-5) break; } return y; }   // how far a ball drops in d metres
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
  { aim: 2.2, react: 3, out: [5, 8], in: [4, 6], supp: 7, duck: 0.9, flank: 5 },      // flank: from State level up, keep to cover for about this many x 2.7 seconds and one of them works round to a bunker with a line on you
  { aim: 3.5, react: 2, out: [4, 7], in: [3, 5], supp: 5, duck: 0.7, flank: 4 },
  { aim: 5.0, react: 2, out: [4, 6], in: [3, 5], supp: 4, duck: 0.55, flank: 3 },
  { aim: 7.0, react: 1, out: [3, 5], in: [2, 4], supp: 3, duck: 0.45, flank: 2 }];
const MATES = { aim: 1, react: 3, out: [5, 8], in: [4, 6], supp: 6 };   // your two teammates snap shoot too
/* Two people on one field (pvp.js, opened by pvp.html). Off unless the address says so. It never reads or writes the
   manager's save. SIDE is -1 for the friend who joins: he starts at the far end, looking back up the same field. */
const PVP_ON = /[?&]pvp=1/.test(window.location.search), SIDE = PVP_ON && /[?&]s=b/.test(window.location.search) ? -1 : 1;
// How restless they are and how well they talk, by level (PB.MIX in engine.js). move: how long one stays put before he slips to another bunker, in units of about 2.7 seconds. talk: how often they act on a shout.
const MIX = [{ move: [3, 7], talk: 0.15 }, { move: [2.5, 6], talk: 0.3 }, { move: [2, 5.5], talk: 0.5 }, { move: [1.8, 5], talk: 0.65 }, { move: [1.6, 4.5], talk: 0.8 }, { move: [1.4, 4], talk: 0.95 }];
const SHARP = PVP_ON ? 1 : (window.__sharp || 1.25);   // every level's aim at you, a little up (12/31: "slightly harder")
const DEEP = PVP_ON ? [1, 1, 1, 1, 1, 1] : [1.1, 1.4, 1.6, 1.6, 1.5, 1.4];   // running through their end is no longer a free ride: how much surer they are of you past the 50
const MATES_MIX = { move: [2.5, 6], talk: 0.5 };
let PVP = null;
const wx = x => (x - 0.5) * W, wz = y => (y - 0.5) * L, fx = x => x / W + 0.5, fy = z => z / L + 0.5;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), rnd = (a, b) => a + Math.random() * (b - a);

/* ---- Your team, from the manager's save on this device (read only) ---- */
let SAVE = null;
const team = { name: 'Your team', color: '#e0245e', them: '#1b7fd4', plan: 'hold', mute: false, level: 0,
  pl: ['Front', 'Mid', 'Back'].map(n => ({ n, st: { spd: 50, acc: 50, sta: 50 } })) };
if (!PVP_ON) try {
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
    return { n: String(p.name || '').split(' ')[0] || PB.SLOT_NAME[roles[i]], st, air: PB.airHold(mk), gun: PB.gunTier(mk), num: p.num, ln: String(p.name || '').split(' ').slice(1).join(' ') };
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
  if (!PVP_ON && /[?&]m=1/.test(window.location.search)) {
    const p = JSON.parse(localStorage.getItem(A_MATCH) || 'null');
    if (p && p.v === 1 && p.mid && Array.isArray(p.mine) && PB.SIZES.indexOf(p.mine.length) >= 0 && p.opp && Array.isArray(p.opp.players) && p.opp.players.length === p.mine.length) MATCH = p;
  }
} catch (e) { /* no match: practice */ }
if (MATCH) {
  team.name = MATCH.team || team.name; team.color = MATCH.color || team.color; team.them = MATCH.them || team.them; team.mute = !!MATCH.mute; if (PB.PLANS[MATCH.plan]) team.plan = MATCH.plan;
  team.pl = MATCH.mine.map((p, i) => ({ n: String(p.n || 'Player ' + (i + 1)), st: p.st, air: typeof p.air === 'number' ? clamp(p.air, 0, 1) : 0.3, gun: clamp(p.gun | 0, 0, 5), num: p.num | 0, ln: String(p.ln || '').slice(0, 16) }));
  const T0 = PB.TIERS0 || PB.TIERS; let b = 0; T0.forEach((t, i) => { if (Math.abs(t.rating - MATCH.opp.rating) < Math.abs(T0[b].rating - MATCH.opp.rating)) b = i; }); team.level = b;   // they fight like the division their rating belongs to
  try { const r = JSON.parse(localStorage.getItem(A_RESULT) || 'null'); if (r && r.mid === MATCH.mid && Array.isArray(r.points)) RES = r; } catch (e) { /* start fresh */ }
  if (!RES) RES = { v: 1, mid: MATCH.mid, points: [], sa: MATCH.sa | 0, sb: MATCH.sb | 0, done: false };
}
// The paint in the hopper (PB.PAINT). Only a real match says; practice, and a team that has not opened paint yet, plays as before.
const paintLeft = () => MATCH.paint.left - RES.points.reduce((t, p) => t + (p.pg === MATCH.paint.use ? p.used | 0 : 0), 0);
const paintGrade = () => !MATCH || !MATCH.paint || !PB.PAINT[MATCH.paint.use] ? null : MATCH.paint.use !== 'prac' && paintLeft() > 0 ? MATCH.paint.use : 'prac';
const paintFire = () => PB.FIRE[MATCH && MATCH.paint && MATCH.paint.fire] || PB.FIRE.norm;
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
fit();
// A phone that has just been turned reports its old size for a moment: measure again once it has settled.
const refit = () => { fit(); radarFit(); setTimeout(() => { fit(); radarFit(); }, 150); setTimeout(() => { fit(); radarFit(); }, 500); };
window.addEventListener('resize', refit); window.addEventListener('orientationchange', refit);

const lam = c => new THREE.MeshLambertMaterial({ color: c });
const M = { white: new THREE.MeshBasicMaterial({ color: 0xffffff }), dark: lam(0x1d2126),
  bunk: [lam(0xf2b705), lam(0xf6c62a), lam(0xe9a900), lam(0xf2b705)], edge: new THREE.LineBasicMaterial({ color: 0x14171a }),
  net: new THREE.MeshBasicMaterial({ color: 0x14171a, transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false }),
  ball: [new THREE.MeshBasicMaterial({ color: team.color }), new THREE.MeshBasicMaterial({ color: team.them })],
  splat: [team.color, team.them].map(c => new THREE.MeshPhongMaterial({ color: c, specular: 0x555555, shininess: 70, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 })), shade: new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.3, depthWrite: false }) };
const GEO = { shade: new THREE.CircleGeometry(0.46, 16), ball: new THREE.SphereGeometry(0.032, 8, 6) };

const COL = [];   // everything solid: { x, z, hx, hz, h, kind: 'box' | 'cyl' | 'pyr', top }
// Surfaces and shape builders come from the shared kit (kit3d.js); the complex uses the same ones.
const KIT = makeKit(THREE), { TEX, MAT, tex, mat, tm, signMat, planeUV, part, bx, cy, tube, wheels, blob, prism, weld } = KIT;
/* ---- Maps. A map is a field for the match engine (so cover is real for both teams and for line of sight) plus a
   look. kinds are footprints in bunker units and skins says what stands on each; the last two skins are the big
   pieces in the corners. plan is where the landmarks stand on the big version, used from 5 a side up (PB.bigField).
   Everything is built here from plain shapes: nothing is downloaded or copied. ---- */
const MAPS = [
  { id: 'home', name: 'Home', look: 'turf', field: PB.FIELD0 },
  { id: 'warehouse', name: 'Warehouse', look: 'warehouse', skins: ['pallets', 'pillar', 'crates', 'crate', 'rack', 'container', 'container'],
    field: { name: 'Warehouse', len: 0.98, wid: 1, cover: 1.2, gaps: 0.85, snake: 1, theme: 0, seed: 3, wx: 'clear', extra: [[0.36, 0.72, 3], [0.64, 0.58, 1], [0.2, 0.575, 3]],
      lay: { 5: 10, 7: 15, 10: 35 }, plan: [[0.5, 0.5, 'A', 1], [0.2, 0.6, 'B', 1], [0.8, 0.67, 'A', 1], [0.5, 0.7, 'B', 0], [0.34, 0.56, 'w', 1], [0.66, 0.58, 'w', 1]],
      kinds: [[1.3, 0.5], [0.8, 0.8], [1.0, 0.9], [0.85, 0.85], [1.5, 0.6]], rk: [0, 2, 3, 4, 1, 2], ck: [3, 1, 0], set: [[0.12, 0.95, 5, 2.6, 0.95], [0.88, 0.95, 6, 2.6, 0.95]] } },
  { id: 'woods', name: 'Woods', look: 'woods', skins: ['logs', 'tree', 'boulder', 'fort', 'spool', 'fallen', 'cabin'],
    field: { name: 'Woods', len: 1.28, wid: 1.14, cover: 1.05, gaps: 1.15, snake: 1.2, theme: 0, seed: 5, wx: 'clear', extra: [[0.38, 0.73, 1], [0.62, 0.6, 2], [0.15, 0.6, 1], [0.85, 0.72, 1]],
      lay: { 5: 7, 7: 5, 10: 15 }, plan: [[0.5, 0.5, 'B', 0], [0.22, 0.58, 'A', 1], [0.78, 0.66, 'A', 0], [0.45, 0.72, 'w', 0]],
      kinds: [[1.35, 0.45], [0.8, 0.8], [1.1, 0.9], [0.9, 0.85], [0.85, 0.85]], rk: [1, 2, 0, 1, 3, 4], ck: [0, 1, 4], set: [[0.12, 0.95, 5, 2.7, 0.93], [0.88, 0.95, 6, 2.1, 0.95]] } },
  { id: 'boneyard', name: 'Boneyard', look: 'boneyard', skins: ['cars', 'drums', 'cab', 'heli', 'blocks', 'tyres', 'plane', 'bus'],
    field: { name: 'Boneyard', len: 1.15, wid: 1.1, cover: 1, gaps: 1, snake: 1, theme: 0, seed: 2, wx: 'clear', extra: [[0.39, 0.72, 1], [0.61, 0.58, 5], [0.17, 0.59, 4]],
      lay: { 5: 29, 7: 12, 10: 6 }, plan: [[0.5, 0.5, 'A', 1], [0.24, 0.62, 'B', 0], [0.76, 0.58, 'B', 1], [0.5, 0.74, 'w', 0]],
      kinds: [[1.9, 0.85], [0.85, 0.85], [1.1, 0.95], [1.5, 0.9], [1.3, 0.45], [0.85, 0.85]], rk: [0, 2, 3, 1, 5, 4], ck: [4, 1, 5], set: [[0.12, 0.95, 6, 3.1, 0.95], [0.88, 0.95, 7, 3.2, 0.95]] } },
  { id: 'army', name: 'Army', look: 'army', skins: ['tank', 'sandbags', 'ammo', 'fuel', 'tent', 'pillbox', 'bigtank', 'truck'],
    field: { name: 'Army', len: 1.2, wid: 1.1, cover: 1.05, gaps: 1.05, snake: 1, theme: 0, seed: 4, wx: 'clear', extra: [[0.38, 0.72, 3], [0.62, 0.58, 1], [0.18, 0.585, 2]],
      lay: { 5: 38, 7: 10, 10: 32 }, plan: [[0.5, 0.5, 'A', 0], [0.16, 0.56, 'w', 0], [0.33, 0.6, 'w', 1], [0.72, 0.6, 'B', 1], [0.86, 0.7, 'w', 0], [0.5, 0.72, 'B', 0]],
      kinds: [[1.9, 0.95], [1.3, 0.5], [1.0, 0.9], [0.85, 0.85], [1.2, 0.95], [1.1, 0.9]], rk: [0, 1, 4, 2, 5, 3], ck: [1, 3, 2], set: [[0.12, 0.945, 6, 2.9, 1.3], [0.88, 0.95, 7, 3.2, 1.0]] } },
  { id: 'apocalypse', name: 'Apocalypse', look: 'ruins', skins: ['wall', 'rubble', 'wreck', 'firebarrels', 'column', 'skip', 'burntbus', 'ruin'],
    field: { name: 'Apocalypse', len: 1.1, wid: 1.05, cover: 1.15, gaps: 0.95, snake: 1, theme: 0, seed: 6, wx: 'clear', extra: [[0.37, 0.725, 1], [0.63, 0.59, 3], [0.2, 0.58, 4]],
      lay: { 5: 8, 7: 10, 10: 45 }, plan: [[0.4, 0.54, 'B', 0], [0.16, 0.62, 'A', 1], [0.74, 0.6, 'B', 1], [0.5, 0.7, 'A', 0], [0.9, 0.56, 'w', 0]],
      kinds: [[1.35, 0.5], [1.0, 0.9], [1.9, 0.9], [0.85, 0.85], [0.85, 0.85], [1.1, 0.9]], rk: [0, 2, 1, 5, 4, 0], ck: [0, 3, 4], set: [[0.12, 0.95, 6, 3.2, 1.0], [0.88, 0.945, 7, 2.8, 1.3]] } },
  { id: 'west', name: 'Old West', look: 'west', skins: ['wagon', 'kegs', 'hay', 'outhouse', 'palisade', 'redrock', 'store', 'jail'],
    field: { name: 'Old West', len: 1.18, wid: 1.12, cover: 0.95, gaps: 1.1, snake: 1, theme: 0, seed: 8, wx: 'clear', extra: [[0.38, 0.72, 1], [0.62, 0.585, 2], [0.17, 0.59, 5]],
      lay: { 5: 40, 7: 38, 10: 40 }, plan: [[0.5, 0.5, 'w', 0], [0.3, 0.56, 'A', 1], [0.3, 0.72, 'B', 1], [0.7, 0.62, 'A', 1], [0.5, 0.74, 'w', 0], [0.9, 0.6, 'w', 0]],
      kinds: [[1.9, 0.9], [0.85, 0.85], [1.0, 0.9], [0.8, 0.8], [1.35, 0.45], [1.1, 0.9]], rk: [0, 2, 3, 1, 4, 5], ck: [4, 1, 2], set: [[0.12, 0.945, 6, 2.9, 1.3], [0.88, 0.945, 7, 2.9, 1.3]] } },
  /* Six more (12/28), fields getting richer on the way up the ladder. All our own shapes: no real maker's bunkers. */
  { id: 'tires', name: 'Tire Yard', look: 'yard', skins: ['tyrewall', 'tyres', 'tote', 'totes2', 'pallets', 'drums', 'tyrepile', 'toterow'],
    field: { name: 'Tire Yard', len: 1.0, wid: 1.0, cover: 0.95, gaps: 1.1, snake: 1, theme: 0, seed: 11, wx: 'clear', extra: [[0.38, 0.72, 1], [0.62, 0.59, 2], [0.18, 0.59, 5]],
      lay: { 5: 30, 7: 5, 10: 37 }, plan: [[0.5, 0.5, 'A', 1], [0.25, 0.6, 'B', 0], [0.75, 0.68, 'B', 1], [0.6, 0.58, 'w', 0]],
      kinds: [[1.6, 0.6], [0.85, 0.85], [0.9, 0.9], [1.0, 0.9], [1.3, 0.5], [0.85, 0.85]], rk: [0, 2, 3, 1, 5, 4], ck: [4, 1, 2], set: [[0.12, 0.95, 6, 2.6, 1.0], [0.88, 0.95, 7, 2.8, 0.95]] } },
  { id: 'airlow', name: 'Rec Ball', look: 'airlow', skins: ['aLwall', 'aLcan', 'aLbrick', 'aLwedge', 'aLsnake', 'aLcone', 'aLbig', 'aLbig'],
    field: { name: 'Rec Ball', len: 1.05, wid: 1.05, cover: 1, gaps: 1, snake: 1.15, theme: 0, seed: 12, wx: 'clear', extra: [[0.38, 0.72, 5], [0.62, 0.59, 1], [0.19, 0.59, 3]],
      lay: { 5: 43, 7: 13, 10: 23 }, plan: [[0.5, 0.5, 'A', 0], [0.08, 0.55, 'w', 1], [0.08, 0.68, 'w', 1], [0.8, 0.58, 'w', 0], [0.4, 0.66, 'B', 0]],
      kinds: [[1.5, 0.55], [0.85, 0.85], [1.0, 0.85], [1.0, 0.9], [1.5, 0.5], [0.9, 0.9]], rk: [0, 2, 3, 1, 5, 2], ck: [4, 1, 5], set: [[0.12, 0.95, 6, 2.4, 0.95], [0.88, 0.95, 7, 2.4, 0.95]] } },
  { id: 'pipes', name: 'Pipe Works', look: 'pipes', skins: ['pipe', 'pipeup', 'pipestack', 'culvert', 'pipelow', 'rings', 'pipepile', 'silo'],
    field: { name: 'Pipe Works', len: 1.15, wid: 1.08, cover: 1.05, gaps: 1.0, snake: 1, theme: 0, seed: 13, wx: 'clear', extra: [[0.38, 0.72, 1], [0.62, 0.585, 3], [0.18, 0.59, 5]],
      lay: { 5: 16, 7: 7, 10: 10 }, plan: [[0.5, 0.5, 'A', 0], [0.2, 0.57, 'A', 1], [0.76, 0.64, 'B', 0], [0.42, 0.68, 'A', 1], [0.9, 0.55, 'w', 1]],
      kinds: [[1.9, 0.75], [0.85, 0.85], [1.4, 0.95], [1.1, 0.9], [1.5, 0.5], [0.85, 0.85]], rk: [0, 2, 3, 1, 5, 4], ck: [4, 1, 5], set: [[0.12, 0.95, 6, 3.0, 1.1], [0.88, 0.945, 7, 1.6, 1.3]] } },
  { id: 'fort', name: 'Timber Fort', look: 'fortwood', skins: ['palisade', 'spool', 'fort', 'stockade', 'logs', 'post', 'tower', 'blockhouse'],
    field: { name: 'Timber Fort', len: 1.2, wid: 1.1, cover: 1.1, gaps: 0.95, snake: 1, theme: 0, seed: 14, wx: 'clear', extra: [[0.38, 0.725, 3], [0.62, 0.59, 1], [0.18, 0.585, 2]],
      lay: { 5: 17, 7: 21, 10: 34 }, plan: [[0.5, 0.5, 'A', 0], [0.34, 0.55, 'w', 1], [0.66, 0.55, 'w', 1], [0.5, 0.61, 'w', 0], [0.14, 0.66, 'B', 0], [0.82, 0.72, 'A', 0]],
      kinds: [[1.5, 0.5], [0.85, 0.85], [1.0, 0.9], [1.3, 0.9], [1.35, 0.45], [0.7, 0.7]], rk: [0, 2, 3, 1, 5, 4], ck: [4, 1, 2], set: [[0.12, 0.945, 6, 1.7, 1.3], [0.88, 0.945, 7, 2.9, 1.3]] } },
  { id: 'arena', name: 'The Arena', look: 'arena', skins: ['aNwall', 'aNcan', 'aNbrick', 'aNwedge', 'aNsnake', 'aNcone', 'aNbig', 'aNbig'],
    field: { name: 'The Arena', len: 1.0, wid: 1.0, cover: 1.15, gaps: 0.9, snake: 1.2, theme: 0, seed: 15, wx: 'clear', extra: [[0.37, 0.72, 5], [0.63, 0.59, 1], [0.2, 0.585, 3], [0.8, 0.72, 2]],
      lay: { 5: 36, 7: 37, 10: 38 }, plan: [[0.5, 0.5, 'A', 0], [0.3, 0.54, 'w', 0], [0.7, 0.54, 'w', 1], [0.12, 0.6, 'w', 1], [0.55, 0.68, 'B', 0], [0.86, 0.7, 'w', 0]],
      kinds: [[1.5, 0.55], [0.85, 0.85], [1.0, 0.85], [1.0, 0.9], [1.5, 0.5], [0.9, 0.9]], rk: [0, 2, 3, 1, 5, 2], ck: [4, 1, 5], set: [[0.12, 0.95, 6, 2.4, 0.95], [0.88, 0.95, 7, 2.4, 0.95]] } },
  { id: 'worldair', name: 'World Stage', look: 'worldair', skins: ['aPwall', 'aPcan', 'aPbrick', 'aPwedge', 'aPsnake', 'aPcone', 'aPbig', 'aPbig'],
    field: { name: 'World Stage', len: 1.2, wid: 1.12, cover: 1.2, gaps: 0.95, snake: 1.25, theme: 0, seed: 16, wx: 'clear', extra: [[0.37, 0.725, 5], [0.63, 0.59, 1], [0.19, 0.585, 3], [0.81, 0.72, 2], [0.5, 0.66, 5]],
      lay: { 5: 43, 7: 10, 10: 17 }, plan: [[0.5, 0.5, 'A', 0], [0.06, 0.54, 'w', 1], [0.06, 0.64, 'w', 1], [0.32, 0.6, 'w', 0], [0.68, 0.58, 'B', 0], [0.5, 0.72, 'w', 1], [0.88, 0.68, 'w', 0]],
      kinds: [[1.5, 0.55], [0.85, 0.85], [1.0, 0.85], [1.0, 0.9], [1.5, 0.5], [0.9, 0.9]], rk: [0, 2, 3, 1, 5, 2], ck: [4, 1, 5], set: [[0.12, 0.95, 6, 2.4, 0.95], [0.88, 0.95, 7, 2.4, 0.95]] } }
];
/* How each place is lit and what it stands on. sky: top and horizon colours. sun: strength and where it stands.
   ground: picture, colour, metres per tile. */
const LOOK = {
  turf: { sky: [0x3f8fdc, 0xcbe8f8], fog: [70, 180], hemi: [0xffffff, 0x54714f, 1.45], sun: [2.3, -0.5, 1, 0.45], ground: ['grass', 0x58a650, 3], line: 0xffffff, clouds: 1 },
  warehouse: { indoor: 1, sky: [0x1d2125, 0x2a2f34], fog: [80, 200], hemi: [0xfff3dc, 0x6a6f76, 1.55], sun: [1.2, 0.15, 1, 0.1], ground: ['crack', 0xa3a8ac, 6], line: 0xe2b100 },
  woods: { sky: [0x7fa7b8, 0xb9cdb4], fog: [16, 95], hemi: [0xe4f0dd, 0x3d4a2f, 1.35], sun: [1.9, -0.55, 1, 0.3], ground: ['grass', 0x56703f, 4], line: 0xe2b100 },
  boneyard: { sky: [0x6fa6d6, 0xe6d6b0], fog: [40, 170], hemi: [0xfff4dc, 0x8a7550, 1.4], sun: [2.5, -0.35, 1, 0.55], ground: ['noise', 0xd2b684, 4], line: 0xffffff, clouds: 1 },
  army: { sky: [0x7d94a6, 0xc9cfc4], fog: [35, 150], hemi: [0xeef2e6, 0x5a5a3c, 1.4], sun: [1.9, 0.5, 1, 0.4], ground: ['noise', 0x8a7a52, 4], line: 0xffffff, clouds: 1 },
  ruins: { sky: [0x4a4e5c, 0xd9a273], fog: [22, 120], hemi: [0xf0d6c0, 0x4a4038, 1.25], sun: [2.0, -0.7, 0.55, 0.3], ground: ['crack', 0x6a6c6e, 5], line: 0xe8e2c8 },
  west: { sky: [0x3f86d6, 0xf2ddb4], fog: [55, 200], hemi: [0xfff1d6, 0x9a6f48, 1.4], sun: [2.6, 0.45, 1, 0.5], ground: ['noise', 0xd9a86c, 4], line: 0xffffff, clouds: 1 },
  yard: { sky: [0x7fb2dc, 0xe2dccb], fog: [45, 170], hemi: [0xfff6e2, 0x6b5a3e, 1.4], sun: [2.3, -0.4, 1, 0.5], ground: ['noise', 0x9a8460, 4], line: 0xffffff, clouds: 1 },
  airlow: { sky: [0x58a0e0, 0xd6ecf8], fog: [60, 180], hemi: [0xffffff, 0x5a7350, 1.45], sun: [2.3, 0.4, 1, 0.45], ground: ['grass', 0x6c9a4c, 3], line: 0xffffff, clouds: 1 },
  pipes: { sky: [0x8a9cab, 0xd9d6cc], fog: [40, 160], hemi: [0xf2f2ea, 0x5e5e58, 1.4], sun: [2.0, 0.5, 1, 0.35], ground: ['crack', 0x9c9a92, 5], line: 0xe2b100, clouds: 1 },
  fortwood: { sky: [0x6aa2cf, 0xcfe0c4], fog: [30, 130], hemi: [0xf2f6e4, 0x4a5632, 1.4], sun: [2.2, -0.5, 1, 0.4], ground: ['grass', 0x5f7a44, 4], line: 0xe2b100, clouds: 1 },
  arena: { indoor: 1, sky: [0x0c0e12, 0x14171c], fog: [90, 220], hemi: [0xeaf2ff, 0x30343c, 1.5], sun: [1.5, 0.1, 1, 0.1], ground: ['noise', 0x2f7a46, 2], line: 0xffffff },
  worldair: { sky: [0x2f7fd6, 0xcfe6f8], fog: [80, 220], hemi: [0xffffff, 0x4e7a52, 1.5], sun: [2.5, -0.45, 1, 0.5], ground: ['noise', 0x3fae5c, 2], line: 0xffffff, clouds: 1 }
};
/* What stands on a footprint. (g, hx, hz, q, i): the group, half the footprint in metres, the engine's bunker, a
   number to vary colours with. Returns how tall it is and whether it is round, for paint and for walking into. */
const drumsOf = P => (g, hx, hz, q, i) => { [[-0.44, -0.28], [0.44, -0.28], [0, 0.46]].forEach((o, j) => [0, 1].forEach(k => cy(g, hx * 0.52, 1.0, P[(i + j + k) % P.length], o[0] * hx, 0.5 + k * 1.02, o[1] * hx, null, 12))); return { h: 2.05, round: 1 }; };
const busOf = (body, band, roof) => (g, hx, hz) => { bx(g, 2 * hx, 2.3, 2 * hz, tm('noise', body, 3), 0, 1.55, 0); bx(g, 2 * hx + 0.05, 0.75, 2 * hz + 0.05, band, 0, 1.95, 0); bx(g, 2 * hx - 0.2, 0.12, 2 * hz - 0.2, roof, 0, 2.76, 0); bx(g, 1.6 * hx, 0.5, 1.2 * hz, 0x1b1e21, 0, 0.45, 0); wheels(g, 0.45, hx * 0.62, hz - 0.12, 'z'); return { h: 2.7 }; };
const rockOf = c => (g, hx, hz, q, i) => { const m = tm('noise', c, 1.6); blob(g, hx * 1.14, 1.45, hz * 1.14, m, 0, 1.05, 0, i * 1.3); blob(g, hx * 0.45, 0.45, hz * 0.45, m, hx * 0.85, 0.25, hz * 0.55, i); return { h: 2.3 }; };
// a wooden building with a false front facing the middle of the field, a door, two windows, an awning and a painted sign
const shopOf = (sign, wall, front) => (g, hx, hz, q) => { const s = q.y > 0.5 ? -1 : 1, f = s * hz * 0.72;
  bx(g, 2 * hx, 3.0, 2 * hz * 0.86, tm('planks', wall, 1), 0, 1.5, -s * hz * 0.14); bx(g, 2 * hx, 4.5, 0.22, tm('planks', front, 1), 0, 2.25, f);
  bx(g, 1.8 * hx, 0.1, 1.1, 0x5e4528, 0, 2.5, f + s * 0.55).rotation.x = s * 0.12; bx(g, 1.0, 2.0, 0.06, 0x3a2a1c, 0, 1.0, f + s * 0.12);
  [-1, 1].forEach(k => bx(g, 1.1, 1.0, 0.06, 0x2b3a44, k * hx * 0.55, 1.4, f + s * 0.12)); bx(g, 3.0, 0.75, 0.08, signMat(sign), 0, 3.7, f + s * 0.13); return { h: 3.0 }; };
const tankOf = big => (g, hx, hz, q, i) => { const s = big ? (q.x < 0.5 ? 1 : -1) : (i % 2 ? 1 : -1), od = tm('noise', 0x6f7a4c, 2), dk = 0x4f5836, tw = big ? 0.55 : 0.42, th = big ? 0.85 : 0.66, up = big ? 0.22 : 0;
  [-1, 1].forEach(k => bx(g, 2 * hx, th, tw, tm('track', 0x5a5e50, th), 0, th / 2 + 0.03, k * (hz - tw / 2)));                  // tracks, with their road wheels
  prism(g, 1.0, 0.42, 1.96 * hz, od, s * hx * 0.86, 1.09 + up, 0); prism(g, 0.8, 0.42, 1.96 * hz, od, -s * hx * 0.9, 1.09 + up, 0);           // sloped plates front and back
  bx(g, 1.94 * hx, 0.62, 2 * hz - 2 * tw + 0.1, od, 0, 0.82 + up, 0); bx(g, 1.8 * hx, 0.42, 1.96 * hz, od, 0, 1.3 + up, 0);     // hull
  bx(g, hx, 0.18, 1.6 * hz, dk, -s * hx * 0.38, 1.6 + up, 0); bx(g, 0.8, 0.28, 0.4, dk, -s * hx * 0.55, 1.75 + up, hz * 0.6);    // engine deck, a stowage box
  cy(g, hz * (big ? 0.7 : 0.66), big ? 0.7 : 0.62, od, s * hx * 0.1, 1.86 + up * 1.4, 0, hz * 0.56, 10);                          // turret
  const reach = s * (hx * 0.1 + hz * 0.6), len = big ? 3.0 : 2.3; bx(g, 0.45, 0.4, 0.8, od, reach, 1.88 + up * 1.4, 0); tube(g, big ? 0.085 : 0.065, len, 0x3f4630, reach + s * len / 2, 1.9 + up * 1.4, 0, 'x');   // the gun, above head height
  cy(g, 0.22, 0.14, dk, 0, 2.24 + up * 1.9, 0.25, null, 8); return { h: big ? 2.5 : 2.2 }; };
/* Inflatable cover, three grades from one mould: P.c are its colours, P.sag squashes a cheap one, P.trim adds the
   stripe a tournament set has. Our own shapes. */
const airOf = P => { const col = i => P.c[Math.abs(i) % P.c.length], sq = P.sag || 1, m = c => mat(c);
  const cap = (g, r, c, x, y, z) => { const geo = new THREE.SphereGeometry(r, 14, 8, 0, Math.PI * 2, 0, Math.PI / 2); part(g, geo, m(c), x, y, z); };
  const trim = (g, w, d, y) => { if (P.trim) bx(g, w + 0.03, 0.16, d + 0.03, m(P.trim), 0, y, 0); };
  return {
    wall: (g, hx, hz, q, i) => { const h = 1.95 * sq; bx(g, 2 * hx, h, 2 * hz, m(col(i)), 0, h / 2, 0); tube(g, hz, 2 * hx, m(col(i)), 0, h, 0, 'x'); trim(g, 2 * hx, 2 * hz, h * 0.5); return { h: h + hz * 0.8 }; },
    can: (g, hx, hz, q, i) => { const h = 2.1 * sq; cy(g, hx, h, m(col(i)), 0, h / 2, 0, null, 16); cap(g, hx, col(i), 0, h, 0); if (P.trim) cy(g, hx + 0.02, 0.16, m(P.trim), 0, h * 0.55, 0, null, 16); return { h: h + hx * 0.6, round: 1 }; },
    brick: (g, hx, hz, q, i) => { const h = 1.5 * sq; bx(g, 2 * hx, h, 2 * hz, m(col(i + 1)), 0, h / 2, 0); bx(g, 1.6 * hx, 0.5 * sq, 1.6 * hz, m(col(i + 1)), 0, h + 0.25 * sq, 0); trim(g, 2 * hx, 2 * hz, h * 0.5); return { h: h + 0.5 * sq }; },
    wedge: (g, hx, hz, q, i) => { const h = 2.0 * sq; prism(g, 2 * hx, h, 2 * hz, m(col(i + 2)), 0, 0, 0); return { h: h * 0.8 }; },
    snake: (g, hx, hz, q, i) => { const r = Math.min(hz, 0.55) * sq; tube(g, r, 2 * hx, m(col(i)), 0, r, 0, 'x'); [-1, 1].forEach(s2 => part(g, new THREE.SphereGeometry(r, 10, 8), m(col(i)), s2 * hx, r, 0)); return { h: 2 * r }; },
    cone: (g, hx, hz, q, i) => { const h = 2.3 * sq, geo = new THREE.ConeGeometry(hx * 1.3, h, 4); geo.rotateY(Math.PI / 4); part(g, geo, m(col(i + 3)), 0, h / 2, 0); return { h: h * 0.75 }; },
    big: (g, hx, hz, q, i) => { const h = 2.6 * sq, c = col(q.x < 0.5 ? 0 : 1); bx(g, 2 * hx, h, 0.7 * hz, m(c), 0, h / 2, 0); bx(g, 0.7 * hx, h, 2 * hz, m(c), 0, h / 2, 0); tube(g, 0.35 * hz, 2 * hx, m(c), 0, h, 0, 'x'); trim(g, 2 * hx, 0.7 * hz, h * 0.5); return { h: h + 0.3 }; }
  }; };
const AIR = { L: airOf({ c: [0xc9b24a, 0x7f9aa8, 0xb86a4a, 0x8aa06a], sag: 0.9 }), N: airOf({ c: [0x17d1c6, 0xff3ea5, 0xf7e11a], trim: 0x101216 }), P: airOf({ c: [0x1565d8, 0xf2f4f6], trim: 0xe8b21c }) };
let TY = [8, 14];   // how finely a tyre is cut: coarser on the big maps, which have far more of them
const SKIN = {
  // inflatables: rec ball (cheap, faded, a bit soft), the arena (neon), the world stage (two colours and a gold band)
  aLwall: AIR.L.wall, aLcan: AIR.L.can, aLbrick: AIR.L.brick, aLwedge: AIR.L.wedge, aLsnake: AIR.L.snake, aLcone: AIR.L.cone, aLbig: AIR.L.big,
  aNwall: AIR.N.wall, aNcan: AIR.N.can, aNbrick: AIR.N.brick, aNwedge: AIR.N.wedge, aNsnake: AIR.N.snake, aNcone: AIR.N.cone, aNbig: AIR.N.big,
  aPwall: AIR.P.wall, aPcan: AIR.P.can, aPbrick: AIR.P.brick, aPwedge: AIR.P.wedge, aPsnake: AIR.P.snake, aPcone: AIR.P.cone, aPbig: AIR.P.big,
  // tire yard: stacked tyres and caged water totes on pallets
  tyrewall: (g, hx, hz) => { const n = Math.max(2, Math.round(hx / 0.55)); for (let k = 0; k < n; k++) for (let j = 0; j < 4; j++) { const geo = new THREE.TorusGeometry(0.36, 0.2, TY[0], TY[1]); geo.rotateX(Math.PI / 2); part(g, geo, (j + k) % 2 ? 0x2c3033 : 0x1f2225, -hx + (k + 0.5) * (2 * hx / n) + (j % 2 ? 0.12 : 0), 0.22 + j * 0.42, 0); } return { h: 1.75 }; },
  tote: (g, hx, hz) => { const cage = 0x9aa2a8; bx(g, 2 * hx, 0.15, 2 * hz, tm('planks', 0x8a6540, 1), 0, 0.075, 0); bx(g, 1.84 * hx, 1.7, 1.84 * hz, mat(0xe9eef0), 0, 1.0, 0); [-1, 1].forEach(a => [-1, 1].forEach(b => bx(g, 0.07, 1.8, 0.07, cage, a * hx * 0.96, 1.05, b * hz * 0.96))); [0.6, 1.2, 1.85].forEach(y => { bx(g, 2 * hx, 0.05, 0.05, cage, 0, y, hz * 0.96); bx(g, 2 * hx, 0.05, 0.05, cage, 0, y, -hz * 0.96); bx(g, 0.05, 0.05, 2 * hz, cage, hx * 0.96, y, 0); bx(g, 0.05, 0.05, 2 * hz, cage, -hx * 0.96, y, 0); }); cy(g, 0.16, 0.08, 0x1b6fb8, 0, 1.9, 0, null, 10); return { h: 1.95 }; },
  totes2: (g, hx, hz) => { SKIN.tote(g, hx, hz); bx(g, 1.84 * hx, 0.7, 1.84 * hz, mat(0xdfe6e9), 0, 2.3, 0); bx(g, 1.9 * hx, 0.05, 1.9 * hz, 0x9aa2a8, 0, 2.66, 0); return { h: 2.65 }; },
  toterow: (g, hx, hz) => { [-0.66, 0, 0.66].forEach(k => { const c = new THREE.Group(); c.position.x = k * hx; g.add(c); SKIN.tote(c, hx * 0.31, hz * 0.9); }); return { h: 1.95 }; },
  tyrepile: (g, hx, hz, q, i) => { let sd = 5 + i; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647; for (let k = 0; k < 16; k++) { const geo = new THREE.TorusGeometry(0.42, 0.22, TY[0], TY[1]); const t = part(g, geo, k % 3 ? 0x24272a : 0x303438, (r() - 0.5) * 1.6 * hx, 0.24 + (k % 4) * 0.42, (r() - 0.5) * 1.2 * hz); t.rotation.set(Math.PI / 2 + (r() - 0.5) * 0.5, 0, (r() - 0.5) * 0.5); } bx(g, 1.7 * hx, 1.5, 1.4 * hz, 0x1f2225, 0, 0.75, 0); return { h: 1.9 }; },
  // pipe works: concrete pipe, lying, stacked and standing
  pipe: (g, hx, hz) => { const r = Math.min(hz, 1.0); tube(g, r, 2 * hx, tm('noise', 0xb9bbb5, 2), 0, r, 0, 'x'); [-1, 1].forEach(a => part(g, new THREE.CircleGeometry(r * 0.78, 14), 0x23262a, a * (hx + 0.01), r, 0).rotation.y = a * Math.PI / 2); return { h: 2 * r }; },
  pipelow: (g, hx, hz) => { const r = Math.min(hz, 0.6); tube(g, r, 2 * hx, tm('noise', 0xa9aca6, 2), 0, r, 0, 'x'); return { h: 2 * r }; },
  pipeup: (g, hx) => { cy(g, hx, 2.2, tm('noise', 0xb9bbb5, 2), 0, 1.1, 0, null, 14); cy(g, hx * 0.8, 0.02, 0x23262a, 0, 2.21, 0, null, 14); return { h: 2.2, round: 1 }; },
  pipestack: (g, hx, hz) => { const r = Math.min(hz * 0.5, 0.55), m = tm('noise', 0xb4b7b0, 2); [-r, r].forEach(z => tube(g, r, 2 * hx, m, 0, r, z, 'x')); tube(g, r, 2 * hx, m, 0, r * 2.72, 0, 'x'); return { h: r * 3.7 }; },
  culvert: (g, hx, hz) => { const m = tm('noise', 0xa3a59e, 2); bx(g, 2 * hx, 0.25, 2 * hz, m, 0, 1.9, 0); [-1, 1].forEach(a => bx(g, 2 * hx, 1.8, 0.25, m, 0, 0.9, a * (hz - 0.125))); bx(g, 0.3, 1.8, 2 * hz - 0.5, 0x2a2d30, 0, 0.9, 0); return { h: 2.05 }; },
  rings: (g, hx) => { [0, 1, 2, 3].forEach(k => cy(g, hx * (k % 2 ? 0.92 : 1), 0.52, tm('noise', k % 2 ? 0xa9aca6 : 0xbcbeb8, 2), 0, 0.26 + k * 0.52, 0, null, 14)); return { h: 2.08, round: 1 }; },
  pipepile: (g, hx, hz) => { const r = 0.5, m = tm('noise', 0xb4b7b0, 2), n = Math.max(2, Math.floor(hz / r)); for (let k = 0; k < n; k++) tube(g, r, 2 * hx, m, 0, r, -hz + r + k * (2 * hz - 2 * r) / Math.max(1, n - 1), 'x'); for (let k = 0; k < n - 1; k++) tube(g, r, 2 * hx - 0.4, m, 0, r * 2.72, -hz + 2 * r + k * (2 * hz - 2 * r) / Math.max(1, n - 1), 'x'); return { h: r * 3.7 }; },
  silo: (g, hx, hz) => { const r = Math.min(hx, hz); cy(g, r, 4.2, tm('ribs', 0x8f979d, 1.6), 0, 2.1, 0, null, 16); part(g, new THREE.ConeGeometry(r, 0.9, 16), 0x7b8389, 0, 4.65, 0); cy(g, 0.06, 4.2, 0x3a3f44, r + 0.08, 2.1, 0, null, 6); return { h: 4.2, round: 1 }; },
  // timber fort
  stockade: (g, hx, hz) => { const n = Math.max(3, Math.round(hx / 0.22)); for (let k = 0; k < n; k++) { const h = 2.1 + (k % 2) * 0.18; cy(g, 0.2, h, tm('bark', 0x8a6238, 1.4), -hx + (k + 0.5) * (2 * hx / n), h / 2, 0, 0.18, 7); } bx(g, 2 * hx, 0.9, 2 * hz, tm('planks', 0x7a5a36, 1), 0, 0.45, 0); return { h: 2.1 }; },
  post: (g, hx) => { cy(g, hx, 2.3, tm('bark', 0x7a5636, 1.4), 0, 1.15, 0, hx * 0.9, 10); cy(g, hx * 1.15, 0.14, 0x4d3620, 0, 2.36, 0, null, 10); return { h: 2.3, round: 1 }; },
  tower: (g, hx, hz) => { const m = tm('planks', 0x8a6238, 1), d = 0x4d3620; [-1, 1].forEach(a => [-1, 1].forEach(b => cy(g, 0.14, 5.2, tm('bark', 0x7a5636, 1.4), a * (hx - 0.15), 2.6, b * (hz - 0.15), null, 7))); bx(g, 2 * hx, 2.1, 2 * hz, m, 0, 1.05, 0); bx(g, 2 * hx + 0.3, 0.16, 2 * hz + 0.3, d, 0, 3.6, 0); [-1, 1].forEach(a => { bx(g, 2 * hx + 0.3, 0.9, 0.1, m, 0, 4.1, a * (hz + 0.1)); bx(g, 0.1, 0.9, 2 * hz + 0.3, m, a * (hx + 0.1), 4.1, 0); }); prism(g, 2 * hx + 0.8, 1.0, 2 * hz + 0.8, d, 0, 5.2, 0); return { h: 3.6 }; },
  blockhouse: (g, hx, hz, q) => { const m = tm('planks', 0x8f6a3e, 0.9), sdn = q.y > 0.5 ? -1 : 1; bx(g, 2 * hx, 2.4, 2 * hz, m, 0, 1.2, 0); bx(g, 2 * hx + 0.5, 1.3, 2 * hz + 0.5, tm('planks', 0x7a5a36, 0.9), 0, 3.05, 0); prism(g, 2 * hz + 0.9, 1.1, 2 * hx + 0.9, 0x4a3a2a, 0, 3.7, 0).rotation.y = Math.PI / 2; [-0.5, 0, 0.5].forEach(k => bx(g, 0.5, 0.16, 0.06, 0x1d1a16, k * hx * 1.2, 3.1, sdn * (hz + 0.26))); bx(g, 0.9, 1.7, 0.08, 0x2a2018, 0, 0.85, sdn * (hz + 0.02)); return { h: 3.7 }; },
  // warehouse
  pallets: (g, hx, hz) => { bx(g, 2 * hx, 0.16, 2 * hz, tm('planks', 0x8a6540, 1), 0, 0.08, 0); bx(g, 2 * hx - 0.1, 1.95, 2 * hz - 0.08, tm('noise', 0xd6ab70, 1.5), 0, 1.13, 0); [0.8, 1.5].forEach(y => bx(g, 2 * hx - 0.06, 0.07, 2 * hz - 0.04, 0x2f6fb0, 0, y, 0)); return { h: 2.1 }; },
  pillar: (g, hx) => { cy(g, hx, 7.2, tm('noise', 0xbdc1c3, 2.5), 0, 3.6, 0, null, 12); cy(g, hx + 0.03, 1.0, 0xe2b100, 0, 0.5, 0, null, 12); return { h: 7.2, round: 1 }; },
  crates: (g, hx, hz) => { bx(g, 2 * hx, 1.2, 2 * hz, tm('planks', 0xb88a50, 1.2), 0, 0.6, 0); bx(g, 1.7 * hx, 1.05, 1.7 * hz, tm('planks', 0x9c7340, 1.2), 0.1 * hx, 1.725, -0.1 * hz); return { h: 2.25 }; },
  crate: (g, hx, hz) => { bx(g, 2 * hx, 2.1, 2 * hz, tm('planks', 0xc29a5c, 1.2), 0, 1.05, 0); [0.5, 1.6].forEach(y => bx(g, 2 * hx + 0.05, 0.14, 2 * hz + 0.05, 0x7a5a36, 0, y, 0)); return { h: 2.1 }; },
  rack: (g, hx, hz) => { bx(g, 2 * hx - 0.16, 2.3, 2 * hz - 0.1, tm('noise', 0xd4b483, 1.5), 0, 1.25, 0); [-1, 1].forEach(s => bx(g, 0.1, 2.7, 2 * hz, 0x2f5fa8, s * (hx - 0.05), 1.35, 0)); [0.08, 0.9, 1.75, 2.5].forEach(y => bx(g, 2 * hx, 0.1, 2 * hz + 0.03, 0xe07b1a, 0, y, 0)); return { h: 2.5 }; },
  container: (g, hx, hz, q) => { const red = (q.x < 0.5) === (q.y > 0.5), c = red ? 0xc24a30 : 0x3078aa, s = q.x < 0.5 ? 1 : -1; bx(g, 2 * hx, 2.6, 2 * hz, tm('ribs', c, 1.3), 0, 1.3, 0); bx(g, 2 * hx + 0.06, 0.12, 2 * hz + 0.06, red ? 0x953823 : 0x245a82, 0, 2.6, 0);
    bx(g, 0.06, 2.3, 2 * hz - 0.2, red ? 0x953823 : 0x245a82, s * (hx + 0.02), 1.3, 0); [-0.3, 0.3].forEach(z => bx(g, 0.05, 2.0, 0.05, 0xb9bec4, s * (hx + 0.06), 1.3, z)); return { h: 2.6 }; },
  // woods
  logs: (g, hx, hz) => { const m = tm('bark', 0x8a6238, 1.2); [0.34, 1.02, 1.7].forEach((y, i) => { tube(g, 0.34, 2 * hx - (i === 1 ? 0.3 : 0), m, 0, y, 0, 'x'); [-1, 1].forEach(s => part(g, new THREE.CircleGeometry(0.33, 12), 0xc9a877, s * (hx - (i === 1 ? 0.15 : 0) + 0.005), y, 0).rotation.y = s * Math.PI / 2); }); [-1, 1].forEach(sx => [-1, 1].forEach(sz => bx(g, 0.14, 2.2, 0.14, 0x4d3620, sx * (hx - 0.45), 1.1, sz * 0.42))); return { h: 2.05 }; },
  tree: (g, hx, hz, q, i) => { const h = 7 + (i % 3), c = tm('noise', [0x3a7a3f, 0x47894a, 0x33703b][i % 3], 2); cy(g, hx, h, tm('bark', 0x7a5636, 1.6), 0, h / 2, 0, hx * 0.72, 10); part(g, new THREE.ConeGeometry(3.4, 5.5, 9), c, 0, h + 1.2, 0); part(g, new THREE.ConeGeometry(2.4, 4.2, 9), c, 0, h + 4, 0); return { h, round: 1 }; },
  boulder: rockOf(0xa3a6a0),
  fort: (g, hx, hz) => { bx(g, 2 * hx, 2.0, 2 * hz, tm('planks', 0x9a7647, 1.2), 0, 1.0, 0); bx(g, 2 * hx + 0.3, 0.14, 2 * hz + 0.3, 0x4d3620, 0, 2.07, 0); return { h: 2.1 }; },
  spool: (g, hx) => { const m = tm('planks', 0xbf9a62, 1); cy(g, hx, 0.16, m, 0, 0.08, 0); cy(g, hx * 0.8, 1.9, tm('planks', 0x9a7647, 1), 0, 1.11, 0); cy(g, hx, 0.16, m, 0, 2.14, 0); return { h: 2.2, round: 1 }; },
  fallen: (g, hx, hz) => { const r = hz * 0.98; tube(g, r * 0.8, 2 * hx - 0.5, tm('bark', 0x7a5636, 1.6), -0.25, r, 0, 'x', r); const geo = new THREE.CylinderGeometry(r * 1.45, r * 1.45, 0.4, 9); geo.rotateZ(Math.PI / 2); part(g, geo, 0x4d3620, hx - 0.25, r * 1.15, 0); return { h: 2 * r }; },
  cabin: (g, hx, hz, q) => { const s = q.y > 0.5 ? -1 : 1; bx(g, 2 * hx, 2.3, 2 * hz, tm('planks', 0x8a6238, 0.9), 0, 1.15, 0); prism(g, 2.5 * hz, 1.2, 2.3 * hx, 0x4a3a2a, 0, 2.3, 0).rotation.y = Math.PI / 2; bx(g, 0.9, 1.7, 0.08, 0x2a2018, 0.5, 0.85, s * (hz + 0.02)); bx(g, 0.8, 0.7, 0.08, 0x2b3a44, -0.9, 1.4, s * (hz + 0.02)); return { h: 2.3 }; },
  // boneyard
  cars: (g, hx, hz, q, i) => { const P = [0xb85c34, 0x5a8a9c, 0xd6ad42, 0x7c8376, 0x9a4444];
    bx(g, 2 * hx, 0.62, 1.88 * hz, tm('noise', P[i % 5], 2), 0, 0.62, 0); bx(g, 1.1 * hx, 0.5, 1.68 * hz, 0x2b3a44, -0.1 * hx, 1.18, 0); wheels(g, 0.33, hx * 0.62, hz * 0.86, 'z');
    bx(g, 1.9 * hx, 0.55, 1.8 * hz, tm('noise', P[(i + 2) % 5], 2), 0.05 * hx, 1.715, 0); bx(g, hx, 0.42, 1.6 * hz, 0x2b3a44, 0.15 * hx, 2.2, 0); return { h: 2.4 }; },
  drums: drumsOf([0x2d6f9e, 0xb5452c, 0xd1a521, 0x4e5b52]),
  cab: (g, hx, hz, q, i) => { const s = q.y > 0.5 ? -1 : 1;   // nose toward the middle of the field
    bx(g, 2 * hx, 2.0, 2 * hz, tm('noise', [0x58789c, 0xc0862e, 0x688a5f][i % 3], 2), 0, 1.35, 0); bx(g, 2 * hx - 0.3, 0.7, 0.06, 0x2b3a44, 0, 1.8, s * (hz + 0.01)); bx(g, 2 * hx + 0.1, 0.3, 0.2, 0x3a3f44, 0, 0.5, s * (hz + 0.06));
    bx(g, 1.7 * hx, 0.4, 1.5 * hz, 0x1b1e21, 0, 0.3, 0); wheels(g, 0.42, hx - 0.1, hz * 0.55, 'x'); return { h: 2.35 }; },
  heli: (g, hx, hz, q, i) => { const c = tm('noise', [0x687850, 0xe4dfd0][i % 2], 3), body = new THREE.SphereGeometry(1, 14, 10); body.scale(hx, 1.14, hz); part(g, body, c, 0, 1.2, 0);
    [-1, 1].forEach(s => bx(g, 1.8 * hx, 0.08, 0.08, 0x2a2d30, 0, 0.05, s * hz * 0.7)); bx(g, 0.06, 0.8, hz * 1.3, 0x2b3a44, -hx * 0.84, 1.45, 0);
    tube(g, 0.24, 3.4, c, hx + 1.3, 2.35, 0, 'x', 0.1); bx(g, 0.1, 1.1, 0.7, c, hx + 2.9, 2.85, 0);   // tail boom and fin: above head height
    cy(g, 0.12, 0.6, 0x2a2d30, 0, 2.6, 0); bx(g, 7.4, 0.05, 0.3, 0x2a2d30, 0, 2.95, 0); bx(g, 0.3, 0.05, 7.4, 0x2a2d30, 0, 2.95, 0); return { h: 2.3 }; },
  blocks: (g, hx, hz) => { const m = tm('noise', 0xb4b6b0, 1.5); bx(g, 2 * hx, 1.0, 2 * hz, m, 0, 0.5, 0); bx(g, 2 * hx - 0.25, 1.0, 2 * hz - 0.12, m, 0, 1.5, 0); return { h: 2.0 }; },
  tyres: (g, hx) => { for (let j = 0; j < 5; j++) { const geo = new THREE.TorusGeometry(hx * 0.64, hx * 0.36, TY[0], TY[1] + 2); geo.rotateX(Math.PI / 2); part(g, geo, j % 2 ? 0x2c3033 : 0x202326, j % 2 ? 0.05 : -0.04, 0.32 + j * 0.44, 0); } return { h: 2.3, round: 1 }; },
  plane: (g, hx, hz, q) => { const s = q.x < 0.5 ? -1 : 1, r = hz * 0.98, w = tm('noise', 0xf0ece0, 3);   // nose toward the side line, wing overhead
    tube(g, r, 1.2 * hx, w, 0, r, 0, 'x'); tube(g, s > 0 ? r : r * 0.3, 0.4 * hx, w, s * 0.8 * hx, r, 0, 'x', s > 0 ? r * 0.3 : r); tube(g, s > 0 ? r * 0.35 : r, 0.4 * hx, w, -s * 0.8 * hx, r * 1.1, 0, 'x', s > 0 ? r : r * 0.35);
    bx(g, 1.9, 0.2, 10.5, w, s * 0.15 * hx, 2 * r + 0.3, 0); bx(g, 0.9, 1.5, 0.12, 0xb5452c, -s * 0.9 * hx, 2 * r + 0.55, 0); bx(g, 0.8, 0.1, 3.2, w, -s * 0.9 * hx, 2 * r - 0.1, 0);
    bx(g, 1.2 * hx, 0.22, 2 * r + 0.02, 0xb5452c, 0, r, 0); bx(g, 0.06, 2.2, 0.2, 0x2a2d30, s * (hx + 0.02), r, 0); bx(g, 0.5 * hx, 0.5, 2 * r + 0.03, 0x2b3a44, s * 0.42 * hx, r * 1.35, 0); return { h: 2 * r }; },
  bus: busOf(0x4a9a94, 0x2b3a44, 0xe8e4d8),
  // army
  tank: tankOf(false), bigtank: tankOf(true),
  sandbags: (g, hx, hz) => { const m = tm('bags', 0xc8b488, 3); for (let i = 0; i < 5; i++) bx(g, 2 * hx - (i % 2 ? 0.3 : 0), 0.42, 2 * hz - (i > 2 ? 0.15 : 0), m, i % 2 ? 0.07 : -0.07, 0.21 + i * 0.42, 0); return { h: 2.1 }; },
  ammo: (g, hx, hz) => { const m = tm('planks', 0x7f8a56, 1); bx(g, 2 * hx, 0.7, 2 * hz, m, 0, 0.35, 0); bx(g, 1.9 * hx, 0.7, 1.8 * hz, m, 0.04, 1.05, 0); bx(g, 1.55 * hx, 0.66, 1.7 * hz, m, -0.1, 1.73, 0.03); [0.35, 1.05].forEach(y => bx(g, 0.4, 0.12, 2 * hz + 0.03, 0xd9c24a, -0.3 * hx, y, 0)); return { h: 2.06 }; },
  fuel: drumsOf([0x6f7a4c, 0x8a3b2e, 0x4f5836]),
  tent: (g, hx, hz, q) => { const s = q.y > 0.5 ? -1 : 1; prism(g, 2 * hx, 2.4, 2 * hz, tm('cloth', 0xa59c72, 1.2), 0, 0, 0); [-1, 1].forEach(k => bx(g, 0.08, 2.5, 0.08, 0x5e4528, 0, 1.25, k * (hz + 0.03))); bx(g, 0.8, 1.6, 0.05, 0x3a3524, 0, 0.8, s * (hz + 0.02)); return { h: 2.4 }; },
  pillbox: (g, hx, hz, q) => { const s = q.y > 0.5 ? -1 : 1, m = tm('noise', 0xa4a69c, 2); bx(g, 2 * hx, 1.9, 2 * hz, m, 0, 0.95, 0); bx(g, 2 * hx + 0.3, 0.3, 2 * hz + 0.3, tm('noise', 0x8e9086, 2), 0, 2.05, 0); bx(g, 1.2 * hx, 0.18, 0.06, 0x141614, 0, 1.45, s * (hz + 0.01)); return { h: 2.2 }; },
  truck: (g, hx, hz, q) => { const s = q.x < 0.5 ? 1 : -1, od = tm('noise', 0x6f7a4c, 2);   // cab toward the middle
    bx(g, 1.3, 0.75, 1.56 * hz, od, s * (hx - 0.65), 1.2, 0); bx(g, 1.7, 1.5, 1.84 * hz, od, s * (hx - 2.15), 1.6, 0); bx(g, 0.05, 0.6, 1.6 * hz, 0x2b3a44, s * (hx - 1.31), 1.95, 0);
    bx(g, 2 * hx - 3.0, 0.2, 2 * hz, od, -s * 1.5, 1.15, 0); bx(g, 2 * hx - 3.1, 1.25, 1.92 * hz, tm('cloth', 0xa59c72, 1.2), -s * 1.5, 1.88, 0); bx(g, 1.84 * hx, 0.55, 1.2 * hz, 0x26281f, 0, 0.6, 0);
    [s * (hx - 0.75), -s * 0.6, -s * (hx - 1.0)].forEach(x => [-1, 1].forEach(k => tube(g, 0.5, 0.28, 0x1b1e21, x, 0.5, k * (hz - 0.14), 'z'))); return { h: 2.5 }; },
  // apocalypse
  wall: (g, hx, hz, q, i) => { const m = tm('brick', 0xb07a62, 2.2), s = i % 2 ? 1 : -1; bx(g, 2 * hx, 2.0, 1.2 * hz, m, 0, 1.0, 0); bx(g, 1.3 * hx, 0.6, 1.2 * hz, m, s * 0.35 * hx, 2.3, 0); bx(g, 0.6 * hx, 0.5, 1.2 * hz, m, s * 0.7 * hx, 2.85, 0);
    blob(g, 0.6, 0.35, 0.4, tm('noise', 0x97988f, 1.5), -s * 0.5 * hx, 0.2, hz * 0.75, i); [-0.5, -0.2].forEach(x => cy(g, 0.022, 0.7, 0x4a3a30, s * x * hx, 2.3, 0, null, 5)); return { h: 2.0 }; },
  rubble: (g, hx, hz, q, i) => { const m = tm('noise', 0x9c9d94, 1.5); blob(g, hx * 1.1, 1.35, hz * 1.1, m, 0, 0.95, 0, i); blob(g, hx * 0.55, 0.6, hz * 0.6, m, -hx * 0.6, 0.35, hz * 0.5, i + 1); blob(g, hx * 0.5, 0.5, hz * 0.5, m, hx * 0.65, 0.3, -hz * 0.45, i + 2);
    bx(g, 1.4, 0.18, 1.0, tm('crack', 0x8a8c88, 2), 0.1, 2.05, 0).rotation.z = 0.35; cy(g, 0.025, 1.2, 0x4a3a30, 0.3, 2.3, 0.2, null, 5); return { h: 2.2 }; },
  wreck: (g, hx, hz, q, i) => { bx(g, 2 * hx, 1.55, 1.84 * hz, tm('noise', [0x5a4c42, 0x6b4332, 0x4a4c4e][i % 3], 1.5), 0, 1.2, 0); bx(g, 1.2 * hx, 0.5, 1.86 * hz, 0x1a1c1e, -0.1 * hx, 1.55, 0); bx(g, 1.8 * hx, 0.5, 1.2 * hz, 0x1b1e21, 0, 0.3, 0);
    wheels(g, 0.38, hx * 0.62, hz * 0.84, 'z'); bx(g, 1.3 * hx, 0.22, 1.6 * hz, tm('crack', 0x8a8c88, 2), 0.1 * hx, 2.1, 0).rotation.z = 0.06; return { h: 2.2 }; },
  firebarrels: (g, hx, hz, q, i) => { const r = drumsOf([0x5a4a3c, 0x6b3b2a, 0x3f4144])(g, hx, hz, q, i); const e = MAT.ember || (MAT.ember = new THREE.MeshBasicMaterial({ color: 0xff8a2a })); cy(g, hx * 0.4, 0.05, e, 0, 2.06, 0.46 * hx, null, 12).castShadow = false; return r; },
  column: (g, hx, hz, q, i) => { const m = tm('noise', 0xabada6, 2); cy(g, hx * 0.95, 2.1, m, 0, 1.05, 0, null, 10); cy(g, hx * 0.7, 0.5, m, 0.12, 2.3, -0.1, hx * 0.5, 8); bx(g, 2.1 * hx, 0.3, 2.1 * hx, m, 0, 0.15, 0); [0.2, -0.15, 0.05].forEach((x, k) => cy(g, 0.022, 0.8, 0x4a3a30, x, 2.8, (k - 1) * 0.15, null, 5)); return { h: 2.3, round: 1 }; },
  skip: (g, hx, hz, q, i) => { bx(g, 2 * hx, 1.9, 2 * hz, tm('ribs', [0x487a5c, 0x7a6846, 0x556a7c][i % 3], 1.2), 0, 1.05, 0); bx(g, 2 * hx + 0.08, 0.12, 2 * hz + 0.08, 0x2a2d2a, 0, 2.02, 0); blob(g, hx * 0.7, 0.3, hz * 0.6, 0x2f3338, 0, 2.15, 0, i); return { h: 2.1 }; },
  burntbus: busOf(0x6a4a3c, 0x15171a, 0x3a3230),
  ruin: (g, hx, hz, q) => { const s = q.y > 0.5 ? 1 : -1, sx = q.x < 0.5 ? -1 : 1, m = tm('brick', 0xa67660, 2.2), c = tm('noise', 0x9c9d94, 1.5);
    bx(g, 2 * hx, 3.8, 0.4, m, 0, 1.9, s * (hz - 0.2)); bx(g, 0.4, 3.0, 2 * hz, m, sx * (hx - 0.2), 1.5, 0);                                   // the two walls left standing, on the outside
    blob(g, hx * 0.95, 1.7, hz * 0.85, c, -sx * 0.1 * hx, 0.75, -s * 0.1 * hz, 1); blob(g, hx * 0.5, 1.0, hz * 0.6, c, -sx * 0.6 * hx, 0.5, -s * 0.4 * hz, 2);   // the floors that came down
    bx(g, 2.2, 0.2, 1.4, tm('crack', 0x8a8c88, 2), 0, 2.3, 0).rotation.z = 0.3; [-0.5, 0.1, 0.6].forEach(x => bx(g, 0.9, 1.0, 0.42, 0x15171a, x * hx, 2.9, s * (hz - 0.2))); return { h: 2.3 }; },
  // old west
  wagon: (g, hx, hz, q, i) => { const dk = 0x5e4528; bx(g, 1.72 * hx, 0.55, 1.6 * hz, tm('planks', 0x9a7447, 0.8), 0, 1.08, 0); tube(g, hz * 0.78, 1.68 * hx, tm('cloth', 0xefe6cf, 1.2), 0, 1.62, 0, 'x', null, 12);
    bx(g, 1.2 * hx, 0.75, hz, tm('planks', 0x7a5a36, 0.8), 0, 0.38, 0); [-1, 1].forEach(sx => [-1, 1].forEach(sz => { tube(g, 0.62, 0.09, dk, sx * hx * 0.6, 0.62, sz * (hz - 0.05), 'z', null, 12); tube(g, 0.1, 0.14, 0x2a2018, sx * hx * 0.6, 0.62, sz * (hz - 0.05), 'z'); }));
    bx(g, 1.6, 0.08, 0.1, dk, (i % 2 ? 1 : -1) * (hx + 0.6), 0.8, 0); return { h: 2.38 }; },
  kegs: (g, hx, hz, q, i) => { const m = tm('planks', 0xa5723e, 0.7); [[-0.44, -0.28], [0.44, -0.28], [0, 0.46]].forEach(o => [0, 1].forEach(k => { cy(g, hx * 0.5, 1.0, m, o[0] * hx, 0.5 + k * 1.02, o[1] * hx, null, 12); cy(g, hx * 0.52, 0.07, 0x3a2f2a, o[0] * hx, 0.28 + k * 1.02, o[1] * hx, null, 12); cy(g, hx * 0.52, 0.07, 0x3a2f2a, o[0] * hx, 0.76 + k * 1.02, o[1] * hx, null, 12); })); return { h: 2.05, round: 1 }; },
  hay: (g, hx, hz) => { const m = tm('straw', 0xe6c25a, 1.4); for (let k = 0; k < 3; k++) bx(g, 2 * hx - (k === 1 ? 0.2 : 0), 0.69, 2 * hz - (k === 2 ? 0.2 : 0), m, k === 1 ? 0.08 : -0.05, 0.345 + k * 0.69, 0); return { h: 2.07 }; },
  outhouse: (g, hx, hz, q) => { const s = q.y > 0.5 ? -1 : 1; bx(g, 2 * hx, 2.25, 2 * hz, tm('planks', 0xa07a4a, 0.9), 0, 1.125, 0); bx(g, 2 * hx + 0.35, 0.1, 2 * hz + 0.5, 0x4d3620, 0, 2.38, 0).rotation.x = s * 0.16;
    bx(g, 0.8, 1.8, 0.05, tm('planks', 0x8a6238, 0.9), 0, 0.95, s * (hz + 0.02)); part(g, new THREE.CircleGeometry(0.11, 12), 0x1a1410, 0.12, 1.55, s * (hz + 0.05)).rotation.y = s > 0 ? 0 : Math.PI; return { h: 2.3 }; },
  palisade: (g, hx, hz) => { bx(g, 2 * hx, 2.1, 1.2 * hz, tm('planks', 0x9a7447, 1), 0, 1.05, 0); [-1, 0, 1].forEach(k => cy(g, 0.13, 2.4, 0x5e4528, k * (hx - 0.15), 1.2, 0.6 * hz + 0.1, 0.1, 8)); bx(g, 2 * hx + 0.1, 0.12, 1.3 * hz, 0x5e4528, 0, 2.16, 0); return { h: 2.1 }; },
  redrock: rockOf(0xc8744a),
  store: shopOf('GENERAL STORE', 0xb08a5a, 0xc9a06a), jail: shopOf('JAIL', 0x9a8f80, 0xb5a892)
};
/* ---- Sky, sun and shadows. The field never moves, so its shadows are worked out once when it is built. ---- */
const SHADOW = window.matchMedia && window.matchMedia('(pointer: coarse)').matches ? 1024 : 2048;
renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap; renderer.shadowMap.autoUpdate = false;
/* Detail. 2: shadows and sharp surfaces. 1: no shadows. 0: no shadows and a softer picture. The game watches how fast
   it is drawing while you play and steps down by itself on a device that cannot keep up; the level is remembered. */
let Q = 2; try { const v = localStorage.getItem('paintball-arena-q'); if (v != null && v !== '') Q = clamp(+v | 0, 0, 2); } catch (e) { /* full detail */ }
function setQ(q) {
  Q = clamp(q | 0, 0, 2); const sh = Q >= 2;
  if (renderer.shadowMap.enabled !== sh) { renderer.shadowMap.enabled = sh; sun.castShadow = sh; scene.traverse(o => { if (o.material) o.material.needsUpdate = true; }); if (sh) renderer.shadowMap.needsUpdate = true; }
  Object.keys(TEX).forEach(k => { const a = Q === 0 ? 1 : 4; if (TEX[k].anisotropy !== a) { TEX[k].anisotropy = a; TEX[k].needsUpdate = true; } });
  renderer.setPixelRatio(Q === 0 ? Math.min(1, window.devicePixelRatio || 1) * 0.8 : Math.min(2, window.devicePixelRatio || 1)); fit();
  const el = document.querySelector('#m-detail'); if (el) el.textContent = 'Detail: ' + ['low', 'medium', 'full'][Q];
  try { localStorage.setItem('paintball-arena-q', String(Q)); } catch (e) { /* not kept */ }
}
if (Q < 2) setQ(Q);
sun.castShadow = true; sun.shadow.mapSize.set(SHADOW, SHADOW); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03; scene.add(sun.target);
const skyC = document.createElement('canvas'); skyC.width = 4; skyC.height = 256;
const skyT = new THREE.CanvasTexture(skyC); skyT.colorSpace = THREE.SRGBColorSpace;
scene.add(new THREE.Mesh(new THREE.SphereGeometry(270, 24, 12), new THREE.MeshBasicMaterial({ map: skyT, side: THREE.BackSide, fog: false, depthWrite: false })));
const hexOf = n => '#' + ('00000' + n.toString(16)).slice(-6);
function setSky(top, hor) { const g = skyC.getContext('2d'), gr = g.createLinearGradient(0, 0, 0, 256); gr.addColorStop(0, hexOf(top)); gr.addColorStop(0.27, hexOf(top)); gr.addColorStop(0.5, hexOf(hor)); gr.addColorStop(1, hexOf(hor)); g.fillStyle = gr; g.fillRect(0, 0, 4, 256); skyT.needsUpdate = true; }
const CLOUDS = new THREE.Group(); scene.add(CLOUDS);
{ const m = new THREE.MeshBasicMaterial({ color: 0xffffff, fog: false, transparent: true, opacity: 0.88 }); let s = 11; const r = () => (s = (s * 16807) % 2147483647) / 2147483647;
  for (let i = 0; i < 11; i++) { const a = r() * Math.PI * 2, d = 90 + r() * 110, geo = new THREE.SphereGeometry(1, 10, 8); geo.scale(16 + r() * 16, 2.5 + r() * 2, 8 + r() * 8); const c = new THREE.Mesh(geo, m); c.position.set(Math.cos(a) * d, 52 + r() * 30, Math.sin(a) * d); CLOUDS.add(c); } }
let FG = null;
const SPEC = new THREE.Vector3(0, 25, L / 2 + 5);   // where you watch from once you are out

/* ---- Weather. The match engine already knows what each kind does to everyone else on the field (mud, drift, burst
   paint, bounces: PB.WX). This is what it looks like, and what it does to you:
     rain  mud: you run slower, and slow legs suffer most. Grey sky, less light, rain.
     wind  your paint drifts down wind: nothing at ten metres, most of a metre at thirty. Dust blows across.
     hot   now and then a ball bursts in the marker and never leaves it; a long run saps your legs. Hard light.
     cold  the feed runs slow (fewer balls a second) and about one hit in seven bounces off. Pale sky, snow.
   Indoors there is none. ---- */
const WX = {
  rain: { tip: 'RAIN · MUD SLOWS EVERYONE', sky: [0x59646e, 0x98a3aa], fog: [0.45, 0.55], hemi: 0.82, sun: 0.45, ground: [0x000000, 0.2], clouds: 0, n: [260, 420, 520], v: [1.6, -17, 0.6], len: 0.6, top: 11, col: 0xdfe7ee, op: 0.42 },
  wind: { tip: 'WIND · LONG SHOTS DRIFT', hemi: 1, sun: 1, n: [70, 120, 150], v: [11, 0, 0], len: 0.7, top: 4, col: 0xf3e6c8, op: 0.42 },
  hot: { tip: 'HOT · PAINT BURSTS, LEGS TIRE', warm: 0.4, hemi: 1.12, sun: 1.3, clouds: 0, n: [0, 0, 0] },
  cold: { tip: 'COLD · SLOW FEED, PAINT BOUNCES', sky: [0x94a9b8, 0xdfe8ec], fog: [0.6, 0.7], hemi: 0.95, sun: 0.7, ground: [0xffffff, 0.42], clouds: 0, n: [260, 420, 520], v: [0.7, -1.6, 0.25], sway: 0.9, top: 11, col: 0xffffff, op: 0.92, dots: 1 }
};
const WX_KEYS = ['clear', 'rain', 'wind', 'hot', 'cold'], WX_MAX = 520, CHOP = 0.06, BOUNCE = 0.14, COLD_FEED = 0.8, WIND = 5, HEAT_LEGS = 0.25;
const mixHex = (a, b, t) => { const c = new THREE.Color(a).lerp(new THREE.Color(b), t); return c.getHex(); };
const wxAt = new Float32Array(WX_MAX * 3), wxSeg = new Float32Array(WX_MAX * 6), WXS = { n: 0 };
const wxLines = new THREE.LineSegments(new THREE.BufferGeometry(), new THREE.LineBasicMaterial({ color: 0xdfe7ee, transparent: true, opacity: 0.42, depthWrite: false, fog: false }));
wxLines.geometry.setAttribute('position', new THREE.BufferAttribute(wxSeg, 3)); wxLines.frustumCulled = false; wxLines.visible = false; scene.add(wxLines);
const flakeT = (() => { const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d'), gr = g.createRadialGradient(16, 16, 0, 16, 16, 16); gr.addColorStop(0, 'rgba(255,255,255,1)'); gr.addColorStop(0.55, 'rgba(255,255,255,.9)'); gr.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = gr; g.fillRect(0, 0, 32, 32); return new THREE.CanvasTexture(c); })();
const wxDots = new THREE.Points(new THREE.BufferGeometry(), new THREE.PointsMaterial({ color: 0xffffff, map: flakeT, size: 0.085, sizeAttenuation: true, transparent: true, opacity: 0.92, depthWrite: false, fog: false }));
wxDots.geometry.setAttribute('position', new THREE.BufferAttribute(wxAt, 3)); wxDots.frustumCulled = false; wxDots.visible = false; scene.add(wxDots);
// Dress the field that buildField has just made for this weather, and start whatever falls or blows.
function setWeather(wx, K, ground) {
  const w = WX[wx] || null; G.wx = w ? wx : 'clear'; G.wind = null; WXS.n = 0; wxLines.visible = wxDots.visible = false;
  if (!w) return;
  let top = K.sky[0], hor = K.sky[1];
  if (w.sky) { top = mixHex(top, w.sky[0], 0.8); hor = mixHex(hor, w.sky[1], 0.8); }
  if (w.warm) { hor = mixHex(hor, 0xfff0c4, w.warm); top = mixHex(top, 0x9cc4ee, w.warm * 0.6); }
  setSky(top, hor); scene.background.set(hor); scene.fog.color.set(hor);
  if (w.fog) { scene.fog.near = K.fog[0] * w.fog[0]; scene.fog.far = K.fog[1] * w.fog[1]; }
  hemi.intensity = K.hemi[2] * w.hemi; sun.intensity = K.sun[0] * w.sun; if (w.clouds === 0) CLOUDS.visible = false;
  if (w.ground && ground) ground.material.color.lerp(new THREE.Color(w.ground[0]), w.ground[1]);
  if (wx === 'wind') { const s = Math.random() < 0.5 ? -1 : 1, a = rnd(-0.4, 0.4); G.wind = { x: s * Math.cos(a) * WIND, z: Math.sin(a) * WIND }; }   // mostly across the field, one way all match
  const n = w.n[Q]; if (!n) return;
  const v = w.v.slice(); if (G.wind) { v[0] = G.wind.x / WIND * 11; v[2] = G.wind.z / WIND * 11; }
  const sp = Math.hypot(v[0], v[1], v[2]) || 1; Object.assign(WXS, { n, vx: v[0], vy: v[1], vz: v[2], top: w.top, sway: w.sway || 0, dots: !!w.dots, lx: v[0] / sp * (w.len || 0), ly: v[1] / sp * (w.len || 0), lz: v[2] / sp * (w.len || 0), t: 0 });
  for (let i = 0; i < n; i++) { wxAt[i * 3] = rnd(-15, 15); wxAt[i * 3 + 1] = rnd(0.2, w.top); wxAt[i * 3 + 2] = rnd(-15, 15); }
  const obj = w.dots ? wxDots : wxLines; obj.material.color.set(w.col); obj.material.opacity = w.op; obj.geometry.setDrawRange(0, w.dots ? n : n * 2); obj.visible = true;
  weather(0);
}
// Every frame: move what is falling or blowing, and keep it around whoever is looking.
function weather(dt) {
  const S = WXS, n = S.n; if (!n) return;
  const c = camera.position, R = 15; S.t += dt;
  for (let i = 0; i < n; i++) {
    const k = i * 3; let x = wxAt[k] + S.vx * dt, y = wxAt[k + 1] + S.vy * dt, z = wxAt[k + 2] + S.vz * dt;
    if (S.sway) { x += Math.sin(S.t * 1.3 + i) * S.sway * dt; z += Math.cos(S.t * 1.1 + i * 1.7) * S.sway * dt; }
    if (y < 0) { y += S.top; x = c.x + rnd(-R, R); z = c.z + rnd(-R, R); }
    if (x - c.x > R) x -= 2 * R; else if (x - c.x < -R) x += 2 * R;
    if (z - c.z > R) z -= 2 * R; else if (z - c.z < -R) z += 2 * R;
    if (S.dots && Math.abs(x - c.x) < 2 && Math.abs(z - c.z) < 2 && Math.abs(y - c.y) < 2) x += x >= c.x ? 3 : -3;   // a flake against your mask would fill the screen
    wxAt[k] = x; wxAt[k + 1] = y; wxAt[k + 2] = z;
    if (!S.dots) { const j = i * 6; wxSeg[j] = x; wxSeg[j + 1] = y; wxSeg[j + 2] = z; wxSeg[j + 3] = x + S.lx; wxSeg[j + 4] = y + S.ly; wxSeg[j + 5] = z + S.lz; }
  }
  (S.dots ? wxDots : wxLines).geometry.attributes.position.needsUpdate = true;
}
function buildField(MAP, FIELD, n) {
  if (FG) { scene.remove(FG); FG.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.userData.own) { o.material.map.dispose(); o.material.dispose(); } }); }
  FG = new THREE.Group(); scene.add(FG); COL.length = 0;
  TY = FIELD.big ? [6, 10] : [8, 14];
  const size = PB.fieldSize(FIELD, n), look = MAP.look, K = LOOK[look];
  const mine = look === 'turf' && (FIELD === PB.FIELD0 || FIELD.home) && SAVE && SAVE.cx ? SAVE.cx : null, turfed = !!mine && mine.surface === 'turf', GK = turfed ? ['noise', 0x41b05c, 2] : K.ground;   // your home field: your complex, your surface
  W = W0 * size.w; L = L0 * size.l; SPEC.set(0, 20 + W * 0.2, L / 2 + 6);
  setSky(K.sky[0], K.sky[1]); scene.background.set(K.sky[1]); scene.fog.color.set(K.sky[1]); scene.fog.near = K.fog[0]; scene.fog.far = K.fog[1]; CLOUDS.visible = !!K.clouds;
  hemi.color.set(K.hemi[0]); hemi.groundColor.set(K.hemi[1]); hemi.intensity = K.hemi[2];
  sun.intensity = K.sun[0]; sun.position.set(K.sun[1], K.sun[2], K.sun[3]).normalize().multiplyScalar(90); sun.target.position.set(0, 0, 0); sun.target.updateMatrixWorld();
  const R = Math.hypot(W, L) / 2 + 12, sc = sun.shadow.camera; sc.left = -R; sc.right = R; sc.top = R; sc.bottom = -R; sc.near = 1; sc.far = 220; sc.updateProjectionMatrix();
  // the ground, the lines, and a start gate at each end in the two teams' colours
  const GW = W + 160, GL = L + 160, gt = tex(GK[0]).clone(); gt.anisotropy = Q === 0 ? 1 : 4; gt.needsUpdate = true; gt.repeat.set(GW / GK[2], GL / GK[2]);
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(GW, GL), new THREE.MeshLambertMaterial({ map: gt, color: GK[1] })); ground.rotation.x = -Math.PI / 2; ground.receiveShadow = true; ground.userData.own = 1; FG.add(ground);
  setWeather(K.indoor ? 'clear' : FIELD.wx, K, ground);
  const flat = (w, d, x, z, m, y) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); p.rotation.x = -Math.PI / 2; p.position.set(x, y || 0.012, z); FG.add(p); return p; };
  const lineM = K.line === 0xffffff ? M.white : (MAT['l' + K.line] || (MAT['l' + K.line] = new THREE.MeshBasicMaterial({ color: K.line })));
  [[W, 0.14, 0, -L / 2], [W, 0.14, 0, L / 2], [0.14, L, -W / 2, 0], [0.14, L, W / 2, 0], [W, 0.1, 0, 0]].forEach(a => flat(a[0], a[1], a[2], a[3], lineM));
  if (look === 'turf' && !turfed) { const sm = MAT.mow || (MAT.mow = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.07, depthWrite: false })); for (let z = -L / 2; z < L / 2 - 1; z += 9.6) flat(W, 4.8, 0, z + 2.4, sm, 0.006); }
  [[SIDE * (L / 2 - 0.5), team.color], [SIDE * (-L / 2 + 0.5), team.them]].forEach(([z, col]) => { bx(FG, 4.4, 0.3, 0.3, mat(col), 0, 2.6, z); [-2.2, 2.2].forEach(x => bx(FG, 0.2, 2.6, 0.2, M.dark, x, 1.3, z)); });
  // cover: the very same layout and footprints the match engine uses for line of sight
  const solid = (mesh, col) => { mesh.castShadow = mesh.receiveShadow = true; FG.add(mesh); col.src = mesh; COL.push(col); };
  PB.bunkers(FIELD, n).forEach((q, i) => {
    const x = wx(q.x), z = wz(q.y), hx = q.hw * W, hz = q.hh * L;
    if (MAP.skins) { const g = new THREE.Group(); g.position.set(x, 0, z); FG.add(g); g.rotation.y = (q.turn ? Math.PI / 2 : 0) + (q.tilt || 0); const r = SKIN[MAP.skins[q.kind]](g, q.turn ? hz : hx, q.turn ? hx : hz, q, i + (FIELD.seed | 0)); COL.push(r.round ? { src: g, x, z, hx: Math.min(hx, hz), hz: Math.min(hx, hz), h: r.h, kind: 'cyl' } : { src: g, x, z, hx, hz, h: r.h, kind: 'box' }); return; }
    const mt = M.bunk[q.kind]; let m, col;
    if (q.kind === 1) { const h = 2.3; m = new THREE.Mesh(new THREE.CylinderGeometry(hx, hx, h, 22), mt); m.position.set(x, h / 2, z); col = { x, z, hx, hz: hx, h, kind: 'cyl' }; }
    else if (q.kind === 2) { const h = 2.4, top = 0.38, geo = new THREE.CylinderGeometry(top * Math.SQRT2, Math.SQRT2, h, 4); geo.rotateY(Math.PI / 4); m = new THREE.Mesh(geo, mt); m.scale.set(hx, 1, hz); m.position.set(x, h / 2, z); col = { x, z, hx, hz, h, kind: 'pyr', top }; }
    else { const h = q.kind === 0 ? 2.0 : 2.1; m = new THREE.Mesh(new THREE.BoxGeometry(hx * 2, h, hz * 2), mt); m.position.set(x, h / 2, z); col = { x, z, hx, hz, h, kind: 'box' }; }
    if (q.tilt && q.kind !== 1) m.rotation.y = q.tilt;
    solid(m, col);
  });
  // the snake down the left side of a tournament field: low, only scenery to the engine, but solid here
  if (look === 'turf' && !FIELD.big) for (let k = -2; k <= 2; k++) { const m = new THREE.Mesh(new THREE.BoxGeometry(0.9, 1.1, 1.7), M.bunk[1]); m.position.set(wx(0.035), 0.55, k * 2.3); solid(m, { x: wx(0.035), z: k * 2.3, hx: 0.45, hz: 0.85, h: 1.1, kind: 'box' }); }
  // each bunker's own triangles, taken before everything is welded together: paint is laid on these
  COL.forEach(c => { if (!c.src) return; const T = [], v = new THREE.Vector3(); c.src.updateWorldMatrix(true, true); c.src.traverse(o => { if (!o.isMesh || (o.material && o.material.transparent)) return; const A = o.geometry.attributes.position, I = o.geometry.index, n = I ? I.count : A.count; for (let i = 0; i < n; i++) { v.fromBufferAttribute(A, I ? I.getX(i) : i).applyMatrix4(o.matrixWorld); T.push(v.x, v.y, v.z); } }); c.tri = new Float32Array(T); c.src = null; });
  SPLATS.forEach(m => { m.visible = false; });
  // ---- round the edge and beyond: what makes each place that place. None of it is in play. ----
  const NX = W / 2 + OUT_X, NZ = L / 2 + OUT_Z;
  const at = (x, z, ry) => { const g = new THREE.Group(); g.position.set(x, 0, z); if (ry) g.rotation.y = ry; FG.add(g); return g; };
  const sheet = (w, h, x, y, z, ry, m, T) => { const geo = new THREE.PlaneGeometry(w, h); if (T) planeUV(geo, w, h, T); const p = new THREE.Mesh(geo, m); p.position.set(x, y, z); p.rotation.y = ry; p.receiveShadow = true; FG.add(p); return p; };
  const ring = (h, m, T) => { sheet(NX * 2, h, 0, h / 2, -NZ, 0, m, T); sheet(NX * 2, h, 0, h / 2, NZ, Math.PI, m, T); sheet(NZ * 2, h, -NX, h / 2, 0, Math.PI / 2, m, T); sheet(NZ * 2, h, NX, h / 2, 0, -Math.PI / 2, m, T); };
  const posts = (h, m, t) => { const nx = Math.max(2, Math.round(NX / 3.6)), nz = Math.max(3, Math.round(NZ / 3.6)); t = t || 0.16;
    for (let i = -nz; i <= nz; i++) [-NX, NX].forEach(x => bx(FG, t, h, t, m, x, h / 2, i * NZ / nz)); for (let i = -nx + 1; i < nx; i++) [-NZ, NZ].forEach(z => bx(FG, t, h, t, m, i * NX / nx, h / 2, z)); };
  const rails = (ys, m, t, hgt) => ys.forEach(y => { [-NZ, NZ].forEach(z => bx(FG, NX * 2, hgt || t, t, m, 0, y, z)); [-NX, NX].forEach(x => bx(FG, t, hgt || t, NZ * 2, m, x, y, 0)); });
  let seed = 7 + look.length; const r01 = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const edge = (i, out) => { const side = i % 4, t = r01() * 2 - 1; return side < 2 ? [(side ? 1 : -1) * (NX + out), t * (NZ + 4)] : [t * (NX + 4), (side === 2 ? 1 : -1) * (NZ + out)]; };   // a spot outside the field, on one of its four sides
  if (look === 'turf') { ring(5, M.net); posts(5, M.dark);
    if (mine) FG.add(buildComplex(THREE, KIT, { W, L, lv: mine.lv || {}, jobs: (mine.jobs || []).reduce((a, j) => { a[j.k] = true; return a; }, {}), color: team.color, name: team.name, fans: SAVE.fans || 0, surface: mine.surface,
      sponsors: (SAVE.sponsors || []).map(id => (PB.SPONSORS.find(x => x.id === id) || {}).name).filter(Boolean) })); }
  if (look === 'warehouse') {   // four walls and a roof you only see from inside, roller doors, high windows, beams and strip lights
    ring(7.4, tm('ribs', 0x8f9ca8, 1.6), 1.6); const yb = MAT.yel || (MAT.yel = new THREE.MeshLambertMaterial({ color: 0xe2b100 })); sheet(NX * 2, 1.1, 0, 0.55, -NZ + 0.02, 0, yb); sheet(NX * 2, 1.1, 0, 0.55, NZ - 0.02, Math.PI, yb);
    const rg = new THREE.PlaneGeometry(NX * 2, NZ * 2); planeUV(rg, NX * 2, NZ * 2, 2); const roof = new THREE.Mesh(rg, tm('ribs', 0x5d646d, 2)); roof.rotation.x = Math.PI / 2; roof.position.y = 7.4; FG.add(roof);
    const glow = MAT.glow || (MAT.glow = new THREE.MeshBasicMaterial({ color: 0xfff3c4 })), day = MAT.day || (MAT.day = new THREE.MeshBasicMaterial({ color: 0xcfe6f5 })), door = mat(0xc4c8cc);
    [-1, 1].forEach(s => [-0.5, 0.5].forEach(k => { sheet(4.4, 4.2, k * NX, 2.1, s * (NZ - 0.04), s > 0 ? Math.PI : 0, door); sheet(4.8, 0.25, k * NX, 4.35, s * (NZ - 0.05), s > 0 ? Math.PI : 0, yb); }));
    for (let z = -NZ + 3; z < NZ; z += 6) { bx(FG, NX * 2, 0.4, 0.3, 0x2a2d30, 0, 7.1, z).castShadow = false; for (let x = -NX + 4; x < NX; x += 8) bx(FG, 2.2, 0.08, 0.35, glow, x, 6.85, z).castShadow = false;
      [-1, 1].forEach(s => sheet(3.2, 1.1, s * (NX - 0.03), 6.0, z, s > 0 ? -Math.PI / 2 : Math.PI / 2, day)); }
  }
  if (look === 'yard') {        // a chain fence, tyre stacks and spare totes outside it, a shed
    ring(2.4, M.net); posts(2.4, mat(0x7c858c), 0.1);
    for (let i = 0; i < 14; i++) { const [x, z] = edge(i, 4 + r01() * 8); const g = at(x, z, r01() * 3); (i % 3 ? SKIN.tyres : SKIN.tote)(g, 0.6, 0.6, { x: 0.5, y: 0.5 }, i); }
    const sh = at(-NX - 9, -NZ * 0.3, 0); bx(sh, 6, 3, 8, tm('ribs', 0x8f9ca8, 1.6), 0, 1.5, 0); prism(sh, 6.6, 1.2, 8.4, 0x6a7078, 0, 3, 0); }
  if (look === 'airlow') {      // netting on poles, a gazebo and a few cars: a field in someone's meadow
    ring(5, M.net); posts(5, M.dark);
    const gz = at(NX + 6, NZ * 0.2, 0); [-1, 1].forEach(a => [-1, 1].forEach(b => cy(gz, 0.05, 2.4, 0xd8dcdf, a * 1.5, 1.2, b * 1.5, null, 6))); prism(gz, 3.6, 0.9, 3.6, 0x2f6fb8, 0, 2.4, 0);
    for (let i = 0; i < 5; i++) { const c = at(-NX - 6 - (i % 2) * 3, -NZ + 4 + i * 5, 0); bx(c, 1.8, 0.7, 4.2, [0xb23b2e, 0xdadde0, 0x2f4f7a, 0x7a7f84, 0x1f2225][i], 0, 0.75, 0); bx(c, 1.6, 0.6, 2.2, 0x22262a, 0, 1.4, -0.2); } }
  if (look === 'pipes') {       // a builders' yard: fence, stacks of pipe, a crane mast, a site hut
    ring(2.6, M.net); posts(2.6, mat(0x6f777e), 0.1);
    for (let i = 0; i < 8; i++) { const [x, z] = edge(i, 5 + r01() * 9); SKIN.pipestack(at(x, z, i % 2 ? Math.PI / 2 : 0), 2.4, 1.1); }
    const cr = at(NX + 10, -NZ * 0.5, 0); bx(cr, 0.7, 22, 0.7, 0xd9a521, 0, 11, 0); bx(cr, 16, 0.6, 0.6, 0xd9a521, 5, 21.5, 0); bx(cr, 2, 1.4, 1.6, 0x4a4f55, -2.4, 21.2, 0);
    const hut = at(-NX - 8, NZ * 0.4, 0); bx(hut, 5, 2.5, 3, tm('ribs', 0x2f6fb8, 1.4), 0, 1.25, 0); }
  if (look === 'fortwood') {    // a log wall right round with corner towers, and trees past it
    const lg = tm('bark', 0x8a6238, 1.4); ring(3.2, tm('planks', 0x8a6238, 1.2), 1.2); posts(3.6, lg, 0.3);
    [-1, 1].forEach(a => [-1, 1].forEach(b => SKIN.tower(at(a * (NX + 0.6), b * (NZ + 0.6), 0), 1.3, 1.3)));
    for (let i = 0; i < 34; i++) { const [x, z] = edge(i, 6 + r01() * 22); SKIN.tree(at(x, z, 0), 0.3, 0.3, { x: 0.5, y: 0.5 }, i); } }
  if (look === 'arena' || look === 'worldair') {   // boards right round, and seating that climbs away behind them
    const indoor = look === 'arena', board = mat(indoor ? 0x15181c : 0xf2f4f6), band = mat(indoor ? 0xff3ea5 : 0xe8b21c);
    ring(1.2, board); rails([1.24], band, 0.14); ring(indoor ? 9 : 6, M.net); posts(indoor ? 9 : 6, M.dark, 0.12);
    const seat = [indoor ? 0x23272d : 0x1565d8, indoor ? 0x2c3138 : 0x1a56b4];
    [-1, 1].forEach(a => { for (let k = 0; k < (indoor ? 6 : 9); k++) { bx(FG, 2.2, 0.9 + k * 0.8, NZ * 2 + 8, seat[k % 2], a * (NX + 3 + k * 2.2), (0.9 + k * 0.8) / 2, 0); }
      for (let k = 0; k < (indoor ? 4 : 7); k++) bx(FG, NX * 2 + 8, 0.9 + k * 0.8, 2.2, seat[(k + 1) % 2], 0, (0.9 + k * 0.8) / 2, a * (NZ + 3 + k * 2.2)); });
    const lamp = MAT.glow || (MAT.glow = new THREE.MeshBasicMaterial({ color: 0xfff3c4 }));
    if (indoor) { const rg = new THREE.PlaneGeometry(NX * 2 + 40, NZ * 2 + 40), roof = new THREE.Mesh(rg, mat(0x0e1014)); roof.rotation.x = Math.PI / 2; roof.position.y = 15; FG.add(roof);
      for (let z = -NZ + 4; z < NZ; z += 8) { bx(FG, NX * 2 + 6, 0.35, 0.35, 0x2a2d30, 0, 13.6, z).castShadow = false; for (let x = -NX + 3; x < NX; x += 6) bx(FG, 1.6, 0.25, 1.0, lamp, x, 13.3, z).castShadow = false; } }
    else [-1, 1].forEach(a => [-1, 1].forEach(b => { const t = at(a * (NX + 24), b * (NZ + 22), 0); cy(t, 0.4, 26, 0x8f979d, 0, 13, 0, null, 8); bx(t, 6, 3, 0.5, 0x3a3f44, 0, 26.5, 0); bx(t, 5.4, 2.4, 0.2, lamp, 0, 26.5, -a * 0.3 * 0 + (b > 0 ? -0.36 : 0.36)); }));
    [-1, 1].forEach(a => bx(FG, 12, 2.2, 0.3, band, 0, 8.5 + (indoor ? 0 : 1), a * (NZ + (indoor ? 12 : 20)))); }
  if (look === 'woods') {       // tape round the field, the wood carrying on past it, ferns underfoot
    const tape = MAT.tape || (MAT.tape = new THREE.MeshBasicMaterial({ color: 0xe2b100, side: THREE.DoubleSide })); [[NX * 2, 0, -NZ, 0], [NX * 2, 0, NZ, Math.PI], [NZ * 2, -NX, 0, Math.PI / 2], [NZ * 2, NX, 0, -Math.PI / 2]].forEach(a => sheet(a[0], 0.08, a[1], 1.0, a[2], a[3], tape)); posts(1.2, mat(0x4d3620));
    for (let i = 0; i < 48; i++) { const e = edge(i, 2.5 + r01() * 10), h = 7 + r01() * 4, g = at(e[0], e[1]); cy(g, 0.4, h, tm('bark', 0x7a5636, 1.6), 0, h / 2, 0, 0.28, 8); part(g, new THREE.ConeGeometry(2.6 + r01(), 6, 8), tm('noise', [0x3a7a3f, 0x47894a, 0x33703b][i % 3], 2), 0, h + 1, 0); }
    for (let i = 0; i < 46; i++) { const x = (r01() - 0.5) * (W + 14), z = (r01() - 0.5) * (L + 14); if (COL.some(c => Math.abs(x - c.x) < c.hx + 0.7 && Math.abs(z - c.z) < c.hz + 0.7)) continue; blob(FG, 0.45 + r01() * 0.4, 0.3 + r01() * 0.2, 0.45 + r01() * 0.4, tm('noise', [0x4f8a45, 0x5c9a4f, 0x437a3c][i % 3], 1), x, 0.2, z, i).castShadow = false; }
  }
  if (look === 'boneyard') {    // a wire fence; outside it a big wreck, a tower, a hangar and a row of scrap
    ring(5, M.net); posts(5, M.dark); const w = tm('noise', 0xd8d3c4, 4), g = at(NX + 9, -3);
    tube(g, 2.5, 20, w, 0, 2.5, 0, 'z'); tube(g, 0.8, 5, w, 0, 2.5, -12.5, 'z', 2.5); tube(g, 2.5, 6, w, 0, 2.9, 13, 'z', 1.0); bx(g, 0.3, 5.5, 3.6, 0x8a3b3b, 0, 7.4, 14.2); bx(g, 13, 0.5, 4.2, w, -6.5, 2.2, -1); bx(g, 3, 0.4, 2.6, w, 3.6, 1.2, 1);
    const t = at(-NX - 8, 5); bx(t, 3.2, 9, 3.2, tm('noise', 0xc4bda8, 3), 0, 4.5, 0); bx(t, 4.6, 1.9, 4.6, 0x2b3a44, 0, 9.95, 0); bx(t, 5, 0.3, 5, 0xb9b2a0, 0, 11.05, 0);
    tube(at(0, -NZ - 20), 9, 26, tm('ribs', 0xb5b9bc, 2), 0, 0, 0, 'x', null, 20);
    [[-NX - 5, -9], [-NX - 5.5, -3], [NX + 4.5, 14], [-NX - 5, 13]].forEach((o, i) => SKIN.cars(at(o[0], o[1], Math.PI / 2 + i * 0.2), 2.1, 0.95, null, i + 1));
  }
  if (look === 'army') {        // barbed wire; outside it tanks, a truck, a watch tower, a row of tents and a hut
    rails([0.5, 0.95, 1.4], 0x2a2d2a, 0.03); posts(1.6, mat(0x5e4528), 0.12);
    SKIN.bigtank(at(-NX - 7, -7, 0.5), 3.2, 1.45, { x: 0.2 }, 0); SKIN.bigtank(at(NX + 8, 9, -0.4), 3.2, 1.45, { x: 0.8 }, 0); SKIN.truck(at(NX + 6, -9, Math.PI / 2), 3.5, 1.15, { x: 0.2 }, 0);
    const t = at(-NX - 5, 12), wd = tm('planks', 0x7a5a36, 1); [-1, 1].forEach(a => [-1, 1].forEach(b => { bx(t, 0.2, 6, 0.2, wd, a * 1.2, 3, b * 1.2); bx(t, 0.12, 2, 0.12, wd, a * 1.4, 7.1, b * 1.4); })); bx(t, 3.2, 0.2, 3.2, wd, 0, 6.1, 0); bx(t, 3.2, 0.9, 0.1, wd, 0, 6.6, 1.55); bx(t, 3.2, 0.9, 0.1, wd, 0, 6.6, -1.55); prism(t, 3.8, 1.2, 3.8, 0x5e4528, 0, 8.1, 0);
    for (let i = 0; i < 6; i++) SKIN.tent(at(-NX - 6 - (i % 2) * 4.5, -9 + i * 3.4, Math.PI / 2), 1.3, 1.1, { y: 0.2 }, i);
    tube(at(4, -NZ - 16), 6, 20, tm('ribs', 0x6f7a4c, 2), 0, 0, 0, 'x', null, 18);
  }
  if (look === 'ruins') {       // a low barrier; outside it what is left of the street
    const cm = tm('noise', 0x8e908c, 2); [-NZ, NZ].forEach(z => bx(FG, NX * 2 + 0.5, 0.9, 0.5, cm, 0, 0.45, z)); [-NX, NX].forEach(x => bx(FG, 0.5, 0.9, NZ * 2, cm, x, 0.45, 0));
    const smoke = MAT.smoke || (MAT.smoke = new THREE.MeshBasicMaterial({ color: 0x2a2624, transparent: true, opacity: 0.2, depthWrite: false }));
    for (let i = 0; i < 14; i++) { const e = edge(i, 8 + r01() * 7), w = 8 + r01() * 6, d = 8 + r01() * 5, h = 7 + r01() * 11, g = at(e[0], e[1]), m = tm('windows', [0xa39a8e, 0x93877f, 0xaca292][i % 3], 12);
      bx(g, w, h, d, m, 0, h / 2, 0); bx(g, w * 0.45, 2.6, d, m, -w * 0.275, h + 1.3, 0); if (i % 4 === 0) part(g, new THREE.ConeGeometry(4, 30, 10, 1, true), smoke, 1, h + 15, 0).castShadow = false; }
    for (let i = 0; i < 6; i++) { const e = edge(i, 3.5), g = at(e[0], e[1], r01() * 3); cy(g, 0.09, 6, 0x3a3f44, 0, 3, 0, 0.07, 8).rotation.z = (r01() - 0.5) * 0.3; }
    [[-NX - 4, -6], [NX + 4, 8], [NX + 4.5, -12]].forEach((o, i) => SKIN.wreck(at(o[0], o[1], Math.PI / 2 + i * 0.3), 2.1, 1.0, null, i));
  }
  if (look === 'west') {        // a rail fence; outside it the main street, a water tower, cactus and far-off mesas
    rails([0.6, 1.1], tm('planks', 0x7a5a36, 1), 0.08, 0.12); posts(1.3, mat(0x5e4528), 0.14);
    const signs = ['SALOON', 'HOTEL', 'BANK', 'LIVERY', 'BARBER', 'SHERIFF'], cols = [[0xb5774a, 0xc98a56], [0x9aa3a6, 0xb5bec0], [0xc9b27a, 0xdcc78e], [0x8a6a4a, 0xa07c58], [0xb9c4a8, 0xcbd6ba], [0xa5886a, 0xb99a7a]];
    signs.forEach((sg, i) => { const sx = i % 2 ? 1 : -1, z = (Math.floor(i / 2) - 1) * Math.min(13, L / 3.2); shopOf(sg, cols[i][0], cols[i][1])(at(sx * (NX + 5.2), z, sx * Math.PI / 2), 3.6, 1.9, { y: 0.8 }, 0); });
    const t = at(-NX - 4, -NZ - 7), wd = tm('planks', 0x8a6238, 1); [-1, 1].forEach(a => [-1, 1].forEach(b => bx(t, 0.25, 7, 0.25, wd, a * 1.5, 3.5, b * 1.5))); cy(t, 2.3, 3.2, tm('planks', 0x9a7447, 1), 0, 8.6, 0, null, 14); part(t, new THREE.ConeGeometry(2.7, 1.4, 14), 0x5e4528, 0, 10.9, 0);
    for (let i = 0; i < 10; i++) { const e = edge(i, 9 + r01() * 14), g = at(e[0], e[1], r01() * 3), c = tm('noise', 0x5a8a54, 1.5), h = 2.6 + r01() * 1.6; cy(g, 0.3, h, c, 0, h / 2, 0, 0.26, 8); cy(g, 0.17, 1.2, c, 0.7, h * 0.62, 0, null, 8); tube(g, 0.17, 0.7, c, 0.36, h * 0.42, 0, 'x'); cy(g, 0.17, 0.9, c, -0.65, h * 0.72, 0, null, 8); tube(g, 0.17, 0.66, c, -0.34, h * 0.56, 0, 'x'); }
    const mm = tm('noise', 0xc98052, 14); [[-120, -150, 70, 24, 40], [60, -170, 90, 30, 46], [165, -40, 50, 20, 70], [-170, 40, 46, 26, 80]].forEach(a => { bx(FG, a[2], a[3], a[4], mm, a[0], a[3] / 2, a[1]).castShadow = false; bx(FG, a[2] * 1.25, a[3] * 0.35, a[4] * 1.25, mm, a[0], a[3] * 0.17, a[1]).castShadow = false; });
  }
  weld(FG); renderer.shadowMap.needsUpdate = true;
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
  // You stop at the net you can see, not at the painted line (Tray 12/30: "a clear wall" behind the pipe pile on the back line). The match engine still places you inside the lines.
  const ox = p === H ? OUT_X - 0.12 : 0, oz = p === H ? OUT_Z - 0.12 : 0;
  p.x = clamp(p.x, -W / 2 - ox + r, W / 2 + ox - r); p.z = clamp(p.z, -L / 2 - oz + r, L / 2 + oz - r);
}

/* ---- Players. Each figure is one mesh wearing one small painted sheet: the jersey front and back (the team's pattern,
   its name, his number and his name), and plain patches for sleeves, trousers, shoes, mask, lens, gloves and marker.
   One mesh a player keeps a 10-a-side game as cheap to draw as the old block figures were. ---- */
const uvFace = (geo, f, x0, y0, x1, y1) => { const uv = geo.attributes.uv; for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, (x0 + uv.getX(i) * (x1 - x0)) / 256, 1 - (y1 - uv.getY(i) * (y1 - y0)) / 256); } return geo; };
const uvPt = (geo, x, y) => { const uv = geo.attributes.uv; for (let k = 0; k < uv.count; k++) uv.setXY(k, x / 256, 1 - y / 256); return geo; };
const SW = { pants: 0, shoe: 1, sole: 2, shell: 3, lens: 4, glove: 5, metal: 6, pod: 7 }, sw = (geo, k) => uvPt(geo, SW[k] * 32 + 16, 208);
function figSheet(kit, o) {
  const px = Q === 0 ? 128 : 256, c = document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d'), u = px / 256;
  x.fillStyle = kit.c1; x.fillRect(0, 0, px, px);
  PB.kitFill(x, 0, 0, 128 * u, 128 * u, kit, false); PB.kitFill(x, 128 * u, 0, 128 * u, 128 * u, kit, true);
  x.fillStyle = kit.c2; x.fillRect(0, 119 * u, px, 9 * u);                                                  // the hem
  if (o.chest) PB.kitText(x, String(o.chest).toUpperCase(), 64 * u, 30 * u, 22 * u, 112 * u, kit);
  if (o.num != null) { PB.kitText(x, String(o.num), 64 * u, 76 * u, 44 * u, 80 * u, kit); PB.kitText(x, String(o.num), 192 * u, 76 * u, 74 * u, 112 * u, kit); }
  if (o.name) PB.kitText(x, String(o.name).toUpperCase(), 192 * u, 22 * u, 22 * u, 116 * u, kit);
  x.fillStyle = kit.c1; x.fillRect(0, 128 * u, 64 * u, 64 * u); x.fillStyle = kit.c2; x.fillRect(64 * u, 128 * u, 32 * u, 64 * u);   // sleeve cloth, cuff
  ['#2b3036', kit.shoe.c1, kit.shoe.c2, kit.mask ? kit.mask.c1 : kit.shell ? kit.c1 : '#14171a', PB.LENS[kit.lens].c, '#1d2126', '#4a5158', kit.c1].forEach((col, i) => { x.fillStyle = col; x.fillRect(i * 32 * u, 192 * u, 32 * u, 32 * u); });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = Q === 0 ? 1 : 4; return t;
}
function makeFig(kit, o) {
  const g = new THREE.Group(), tmp = new THREE.Group(), tex = figSheet(kit, o), mat = new THREE.MeshLambertMaterial({ map: tex });
  const put = (geo, x, y, z, rx) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); if (rx) m.rotation.x = rx; m.receiveShadow = true; tmp.add(m); return m; };
  const box = (w, h, d) => new THREE.BoxGeometry(w, h, d);
  [-0.1, 0.1].forEach(x => {
    put(sw(box(0.13, 0.1, 0.3), 'shoe'), x, 0.085, -0.04); put(sw(box(0.14, 0.035, 0.31), 'sole'), x, 0.0175, -0.04);   // shoe and sole
    put(sw(box(0.15, 0.72, 0.19), 'pants'), x, 0.49, 0); put(sw(box(0.16, 0.13, 0.05), 'glove'), x, 0.5, -0.105);        // leg and knee pad
  });
  const t = box(0.48, 0.6, 0.27); [0, 1, 2, 3].forEach(f => uvFace(t, f, 8, 136, 56, 184)); uvFace(t, 5, 0, 0, 128, 128); uvFace(t, 4, 128, 0, 256, 128); put(t, 0, 1.14, 0);
  const arm = (sx, sy, sz, hx, hy, hz) => {            // shoulder to hand: a sleeve, a cuff in the second colour, a glove
    const s = new THREE.Vector3(sx, sy, sz), h = new THREE.Vector3(hx, hy, hz), len = s.distanceTo(h);
    const m = put(uvPt(box(0.12, 0.12, len), 32, 160), 0, 0, 0); m.position.copy(s).lerp(h, 0.5); m.lookAt(h);
    const c = put(uvPt(box(0.132, 0.132, 0.08), 80, 160), 0, 0, 0); c.position.copy(s).lerp(h, 0.84); c.lookAt(h);
    const gl = put(sw(box(0.1, 0.1, 0.12), 'glove'), 0, 0, 0); gl.position.copy(s).lerp(h, 1.02); gl.lookAt(h.clone().add(h).sub(s));
  };
  arm(0.29, 1.36, 0, 0.2, 1.25, -0.34); arm(-0.29, 1.36, 0, 0.16, 1.25, -0.58);
  put(sw(new THREE.SphereGeometry(0.16, 12, 10), 'shell'), 0, 1.63, 0); put(sw(box(0.27, 0.11, 0.08), 'lens'), 0, 1.65, -0.13);
  put(sw(box(0.26, 0.03, 0.2), 'shell'), 0, 1.765, -0.1); put(sw(box(0.2, 0.11, 0.1), 'shell'), 0, 1.53, -0.1);          // visor and the mask's chin
  put(sw(box(0.07, 0.1, 0.72), 'metal'), 0.2, 1.3, -0.44); put(sw(new THREE.SphereGeometry(0.09, 10, 8), 'pod'), 0.2, 1.43, -0.3);   // marker and loader
  put(sw(new THREE.CylinderGeometry(0.05, 0.05, 0.3, 8), 'metal'), 0.2, 1.21, -0.02, Math.PI / 2 - 0.3);                 // air tank
  put(sw(box(0.32, 0.14, 0.09), 'glove'), 0, 0.8, 0.16); [-0.1, 0, 0.1].forEach(x => put(sw(new THREE.CylinderGeometry(0.035, 0.035, 0.17, 8), 'pod'), x, 0.82, 0.22));   // pod pack on the belt, under the number
  weld(tmp); const body = tmp.children[0]; g.add(body);
  const sh = new THREE.Mesh(GEO.shade, M.shade); sh.rotation.x = -Math.PI / 2; sh.position.y = 0.02; g.add(sh);
  scene.add(g);
  return { g, jersey: mat, color: new THREE.Color(0xffffff), tex, body };
}
const F = [];
// A number for anyone who has none of his own (guests, opponents): the same name always wears the same one.
const numFor = (name, i) => { let h = 7 + i * 13; String(name || '').split('').forEach(ch => { h = (h * 31 + ch.charCodeAt(0)) >>> 0; }); return 2 + h % 97; };
function setFigs(n) {
  F.forEach(f => { scene.remove(f.g); f.jersey.dispose(); f.tex.dispose(); f.body.geometry.dispose(); }); F.length = 0;
  const kit = PB.kitOf({ color: team.color, kit: SAVE && SAVE.kit }), oppName = MATCH ? String(MATCH.opp.name || 'Them') : 'Rivals', them = PB.kitFor(oppName, team.them);
  const used = {}, free = v => { v = v | 0; while (v < 1 || v > 99 || used[v]) v = v >= 99 || v < 1 ? 2 : v + 1; used[v] = 1; return v; };
  for (let i = 0; i < n; i++) { const p = team.pl[i] || {}; F.push(makeFig(kit, { chest: team.name, num: free(p.num || numFor(p.n, i)), name: p.ln || p.n })); }
  const opp = MATCH ? MATCH.opp.players.map(p => String(p.n || 'Them')) : OPP.slice(0, n), usedB = {};
  for (let i = 0; i < n; i++) { let v = numFor(opp[i], i); while (usedB[v]) v = v >= 99 ? 2 : v + 1; usedB[v] = 1; F.push(makeFig(them, { chest: oppName, num: v, name: opp[i] })); }
}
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
// A splat is a flat shape laid on whatever it hit. Its edge normals lean outward, so it catches the light like a wet bump.
const splatGeo = (seed, drip) => { const S = PB.splatShape(seed, drip), P = [], N = [], v = (x, y, nx, ny) => { P.push(x, y, 0); const l = Math.hypot(nx, ny, 1); N.push(nx / l, ny / l, 1 / l); };
  const fan = (cx, cy, pts) => pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length], e = t => { const dx = t[0] - cx, dy = t[1] - cy, d = Math.hypot(dx, dy) || 1; v(t[0], t[1], dx / d * 0.9, dy / d * 0.9); }; v(cx, cy, 0, 0); e(p); e(q); });
  fan(0, 0, S.out); S.drops.forEach(d => { fan(d[0], d[1], Array.from({ length: 9 }, (_, i) => [d[0] + Math.cos(i / 9 * 6.2832) * d[2], d[1] + Math.sin(i / 9 * 6.2832) * d[2]])); if (d[3]) fan(d[0], d[1] / 2, [[d[0] - d[3], d[1]], [d[0] + d[3], d[1]], [d[0] + d[3], 0], [d[0] - d[3], 0]]); });
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(N, 3)); return g; };
const SPLAT_G = [1, 2, 3, 4, 5, 6].map(i => splatGeo(i)), DRIP_G = [7, 8, 9].map(i => splatGeo(i, true));
for (let i = 0; i < 200; i++) { const m = new THREE.Mesh(SPLAT_G[0], M.splat[0]); m.visible = false; scene.add(m); SPLATS.push(m); }
const sN = new THREE.Vector3(), sX = new THREE.Vector3(), sY = new THREE.Vector3(), sM = new THREE.Matrix4();
function splat(p, n, t, size) {
  const m = SPLATS[splatAt++ % SPLATS.length], wall = Math.abs(n.y) < 0.5, drip = wall && Math.random() < 0.4;
  m.geometry = (drip ? DRIP_G : SPLAT_G)[Math.floor(Math.random() * (drip ? DRIP_G : SPLAT_G).length)]; m.material = M.splat[t];
  sX.set(0, 1, 0); if (!wall) sX.set(0, 0, 1); sX.cross(n).normalize(); sY.crossVectors(n, sX); m.quaternion.setFromRotationMatrix(sM.makeBasis(sX, sY, n)); if (!drip) m.rotateZ(Math.random() * 6.28);
  m.position.copy(p).addScaledVector(n, 0.006 + (splatAt % 8) * 0.0006); m.scale.setScalar(size || rnd(0.14, 0.24)); m.visible = true;
}
// Where the paint lands on the thing you can see. The solid shapes are plain boxes and drums; a pipe or a tyre pile inside
// one is not, so the shot is carried on to the drawn surface. c.tri is that bunker's own triangles, kept when the field is built.
const ray = new THREE.Ray(), tv = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()], hv = new THREE.Vector3();
function rayTri(T, far, n) { let best = far; for (let i = 0; i < T.length; i += 9) { tv[0].fromArray(T, i); tv[1].fromArray(T, i + 3); tv[2].fromArray(T, i + 6);
    if (!ray.intersectTriangle(tv[0], tv[1], tv[2], false, hv)) continue; const d = hv.distanceTo(ray.origin); if (d < best) { best = d; if (n) { n.subVectors(tv[1], tv[0]).cross(tv[2].sub(tv[0])).normalize(); if (n.dot(ray.direction) > 0) n.negate(); } } } return best < far ? best : -1; }
const lp = new THREE.Vector3(), ld = new THREE.Vector3(), po = new THREE.Vector3();
function landOn(c, from, vel, t) {
  let d = -1; ld.copy(vel).normalize();
  if (c.tri) { ray.direction.copy(ld); ray.origin.copy(from).addScaledVector(ld, -0.25); d = rayTri(c.tri, 3, sN);
    if (d < 0) { ld.set(c.x - from.x, 0, c.z - from.z).normalize(); ray.direction.copy(ld); ray.origin.copy(from); d = rayTri(c.tri, 3, sN); } }
  if (d < 0) { lp.copy(from); const ex = (from.x - c.x) / c.hx, ez = (from.z - c.z) / c.hz; if (from.y > c.h) sN.set(0, 1, 0); else if (c.kind === 'cyl') sN.set(from.x - c.x, 0, from.z - c.z).normalize(); else if (Math.abs(ex) > Math.abs(ez)) sN.set(Math.sign(ex), 0, 0); else sN.set(0, 0, Math.sign(ez) || 1); splat(lp, sN, t, 0.12); return lp; }
  lp.copy(ray.origin).addScaledVector(ray.direction, d);
  // near an edge it would hang out in the air: make it small enough to sit on what is there
  let size = rnd(0.14, 0.24); if (c.tri && c.tri.length < 13500) { ray.direction.copy(sN).negate(); po.set(0, 1, 0); if (Math.abs(sN.y) > 0.9) po.set(1, 0, 0); sX.crossVectors(po, sN).normalize(); sY.crossVectors(sN, sX);
    for (let q = 0; q < 4; q++) { ray.origin.copy(lp).addScaledVector(sN, 0.1).addScaledVector(q < 2 ? sX : sY, (q % 2 ? 1 : -1) * size * 0.6); if (rayTri(c.tri, 0.2) < 0) { size = 0.09; break; } } }
  splat(lp, sN, t, size); return lp;
}
// Loose drops thrown off a hit.
const DROPS = []; let dropAt = 0; for (let i = 0; i < 90; i++) { const m = new THREE.Mesh(GEO.ball, M.ball[0]); m.visible = false; scene.add(m); DROPS.push({ m, v: new THREE.Vector3(), life: 0 }); }
function burst(p, t, n, back) { if (dist2me(p) > 30) return; for (let i = 0; i < (Q === 0 ? Math.ceil(n / 2) : n); i++) { const d = DROPS[dropAt++ % DROPS.length]; d.m.material = M.ball[t]; d.m.position.copy(p); d.m.scale.setScalar(rnd(0.35, 0.8)); d.v.set(rnd(-1.6, 1.6), rnd(0.2, 2.4), rnd(-1.6, 1.6)); if (back) d.v.addScaledVector(back, 1.6); d.life = rnd(0.25, 0.5); d.m.visible = true; } }
function drops(dt) { for (const d of DROPS) { if (d.life <= 0) continue; d.life -= dt; d.v.y -= 9.8 * dt; d.m.position.addScaledVector(d.v, dt); if (d.life <= 0 || d.m.position.y < 0.02) { d.life = 0; d.m.visible = false; } } }
const UP = new THREE.Vector3(0, 1, 0);
const tmpA = new THREE.Vector3(), tmpB = new THREE.Vector3();
// from and aim are points in the world; the ball is thrown to land on aim (its drop is allowed for).
function fireBall(from, aim, speed, t, kind, by, hitWho) {
  const b = BALLS.find(q => !q.on); if (!b) return;
  const fl = Math.max(0.02, from.distanceTo(aim) / speed);
  b.vel.copy(aim).sub(from).divideScalar(fl); b.vel.y += 0.5 * GRAV * fl;
  b.pos.copy(from); b.on = true; b.m.visible = true; b.m.material = M.ball[t]; b.t = t; b.kind = kind; b.by = by; b.life = 0; b.hitWho = hitWho; b.max = hitWho >= 0 ? fl : 3; b.g = GRAV; b.drag = 0;
}
function netBall(p, v) { const b = BALLS.find(q => !q.on); if (!b) return; b.pos.set(p[0], p[1], p[2]); b.vel.set(v[0], v[1], v[2]); b.on = true; b.m.visible = true; b.m.material = M.ball[1]; b.t = 1; b.kind = 'fx'; b.by = -1; b.life = 0; b.hitWho = -1; b.max = 3; b.g = BALL.g; b.drag = BALL.drag; b.cx = b.cy = b.cz = 0; sound('far', dist2me(b.pos)); }
function killBall(b) { b.on = false; b.m.visible = false; }
function balls(dt) {
  drops(dt);
  for (const b of BALLS) {
    if (!b.on) continue;
    const n = Math.max(1, Math.ceil(b.vel.length() * dt / 0.22)), h = dt / n;
    for (let i = 0; i < n && b.on; i++) {
      tmpA.copy(b.pos); b.vel.y -= b.g * h; if (b.drag) { b.vel.x += b.cx * h; b.vel.y += b.cy * h; b.vel.z += b.cz * h; b.vel.multiplyScalar(1 / (1 + b.drag * b.vel.length() * h)); } if (G.wind && b.kind === 'me') { b.vel.x += G.wind.x * h; b.vel.z += G.wind.z * h; } b.pos.addScaledVector(b.vel, h); b.life += h;
      const p = b.pos;
      if (b.hitWho >= 0 && b.life >= b.max) { burst(p, b.t, 8); killBall(b); break; }                                  // the engine already decided this one lands
      if (p.y <= 0.03) { lp.set(p.x, 0.014, p.z); splat(lp, UP, b.t); killBall(b); break; }
      if (Math.abs(p.x) > W / 2 + 1.2 || Math.abs(p.z) > L / 2 + 1.5 || b.life > 3) { killBall(b); break; }   // the netting
      let hitC = null; for (const c of COL) if (c !== b.past && inside(c, p.x, p.y, p.z)) { if (b.kind === 'me' && c.tri) { ray.direction.copy(b.vel).normalize(); ray.origin.copy(tmpA).addScaledVector(ray.direction, -Math.min(0.25, b.life * 40)); if (rayTri(c.tri, 2 * Math.hypot(c.hx, c.hz) + 0.6) < 0) { b.past = c; continue; } } hitC = c; break; }   // your paint only stops on what is drawn
      if (hitC) { burst(landOn(hitC, tmpA, b.vel, b.t), b.t, 5, sN); sound('splat', dist2me(p)); if (b.kind === 'me') scare(p, 3.2); killBall(b); break; }
      if (b.kind === 'me') {
        if (p.y < 2.4) scare(p, 1.3);
        for (let k = N; k < 2 * N && b.on; k++) { const f = F[k]; if (!X.ps[k].alive || f.dead || p.y > H_BODY) continue;
          if (Math.hypot(p.x - f.x, p.z - f.z) < (f.moving ? R_BODY - 0.06 : R_BODY + 0.06)) {
            if (Math.random() < (G.wx === 'cold' ? BOUNCE : 0) + (G.pg ? PB.PAINT[G.pg].bounce : 0)) { G.bounces = (G.bounces || 0) + 1; sound('splat', 0); show('BOUNCED', F_NAME[k] + ' stays in', 700); killBall(b); break; }   // cold paint, and cheap paint, does not always break
            if (PB.tagOut(X, k, G.slot)) { if (PVP) PVP.hit(k, G.slot); burst(p, b.t, 12); f.dieAt = G.now; G.tags++; flashHit(); sound('tag', 0); show(F_NAME[k] + ' OUT', '', 900); } killBall(b); } }
      } else if (b.kind === 'atMe' && H.alive && p.y > 0.1 && p.y < H_BODY && Math.hypot(p.x - H.x, p.z - H.z) < R_BODY) { killBall(b); youOut(b.by); }
    }
  }
}
const dist2me = p => Math.hypot(p.x - H.x, p.z - H.z);
// Your paint going past an opponent, or splatting on his bunker, makes him duck back in. Better players pop back out sooner,
// and after ducking he gets one clear look before he can be pinned again.
function scare(p, reach) {
  for (let k = N; k < 2 * N; k++) { const f = F[k]; if (!X.ps[k].alive || f.dead || G.now < f.suppAt || Math.hypot(p.x - f.x, p.z - f.z) > reach) continue;
    if (X.ps[k].moving) { PB.dive(X, k, rng); continue; }   // paint going past a runner
    const n = SKILL[G.level].supp; if (PB.suppress(X, k, n)) f.suppAt = G.now + n * TICK + 1.2; }
}

/* ---- Sound: small synthesised pops, nothing downloaded ---- */
let AC = null, voices = 0;
// Sound has to be woken by a tap, a click or a key on most devices; until it is running nothing is queued (queued
// sounds on a held-back device never finish and pile up in memory).
const wakeSound = () => { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state !== 'running' && AC.resume) AC.resume(); } catch (e) { /* no sound on this device */ } };
window.addEventListener('pointerdown', wakeSound); window.addEventListener('keydown', wakeSound);
function sound(kind, dist, pitch) {
  if (team.mute) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state !== 'running') { if (AC.resume) AC.resume(); return; }
    if (voices > 20) return;
    const t = AC.currentTime, vol = clamp(1 - (dist || 0) / 45, 0.08, 1), g = AC.createGain(); g.connect(AC.destination);
    const tone = (f0, f1, d, type, v) => { const o = AC.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(v * vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); o.connect(g); voices++; o.onended = () => { voices--; try { g.disconnect(); } catch (e) { /* already gone */ } }; o.start(t); o.stop(t + d + 0.02); };
    if (kind === 'pop') tone(520 * (pitch || 1), 90, 0.07, 'square', 0.16);
    else if (kind === 'far') tone(360, 80, 0.06, 'square', 0.07);
    else if (kind === 'splat') tone(180, 60, 0.05, 'sawtooth', 0.06);
    else if (kind === 'tag') { tone(660, 990, 0.14, 'triangle', 0.3); }
    else if (kind === 'out') tone(220, 55, 0.5, 'sawtooth', 0.3);
    else if (kind === 'horn') tone(300, 290, 0.45, 'square', 0.18);
    else if (kind === 'call') tone(880, 620, 0.16, 'triangle', 0.22);   // a teammate's shout: a runner is coming
    else if (kind === 'them') tone(420, 300, 0.2, 'triangle', 0.2);    // one of theirs, telling the others where you are
  } catch (e) { /* no sound on this device */ }
}

/* ---- The match ---- */
const G = { state: 'menu', slot: 1, level: team.level, map: 0, field: PB.FIELD0, rv: 1, score: [0, 0], now: 0, last: 0, acc: 0, until: 0, tags: 0, count: 0, wx: 'clear', wxPick: 'clear', wind: null };
if (!MATCH && !PVP_ON) try { G.horn = /[?&]horn=1/.test(window.location.search) || (!/[?&]horn=0/.test(window.location.search) && localStorage.getItem('paintball-arena-mode') === 'horn'); } catch (e) { /* the ordinary game */ }
if (!MATCH && !PVP_ON) try { const v = localStorage.getItem('paintball-arena-wx'); if (WX[v]) G.wxPick = v; } catch (e) { /* clear skies */ }
if (!MATCH && !PVP_ON) try { const v = localStorage.getItem('paintball-arena-level'); if (v != null && v !== '') G.level = clamp(+v | 0, 0, 5); } catch (e) { /* start at your division */ }
// The game being played: plain, or one of the flag games. A real match plays its tournament's; practice plays the one picked on the first screen.
G.mode = MATCH ? (MATCH.opts && PB.MODES[MATCH.opts.mode] ? MATCH.opts.mode : null) : null;
if (!MATCH && !PVP_ON) try { const v = localStorage.getItem('paintball-arena-mode'); if (PB.MODES[v] && !G.horn) G.mode = v; } catch (e) { /* the plain game */ }
const H = { x: 0, z: 0, vx: 0, vz: 0, yaw: 0, pitch: 0, alive: true, paint: HOPPER, cool: 0, speed: 5.4, kick: 0, air: 1, shake: 0 };
let F_NAME = [];
const OPP = ['Ace', 'Blitz', 'Cruz', 'Dax', 'Echo', 'Finn', 'Gage', 'Hawk', 'Ivy', 'Jett'];
const isPlain = f => !f || (f.len === 1 && f.wid === 1 && f.cover === 1 && f.gaps === 1 && f.snake === 1 && !(f.extra && f.extra.length) && !f.kinds);
const esc = t => String(t).replace(/[<>&"]/g, '');
// Everything that depends on the map and the team size: the field, the figures, the names, the buttons.
function setup(mapI, n) {
  if (MATCH) { n = MATCH.mine.length; mapI = 0; const f = MATCH.opts && MATCH.opts.field, wx = f && WX[f.wx] ? f.wx : 'clear';   // a real match: the event's own field, in the event's own weather
    const mi = f && f.map ? MAPS.findIndex(m => m.id === f.map) : -1;                                                               // a tournament with a map of its own is played there: same cover, that place's look
    if (mi > 0) { mapI = mi; G.field = Object.assign({}, f, { wx: LOOK[MAPS[mi].look].indoor ? 'clear' : wx }); }
    else G.field = isPlain(f) ? (wx === 'clear' ? PB.FIELD0 : Object.assign({}, PB.FIELD0, { wx, home: 1 })) : Object.assign({}, f, { wx }); }
  else {
    n = G.horn ? PB.HORN.size : [3, 5, 7, 10].indexOf(n) < 0 ? 3 : n; mapI = clamp(mapI | 0, 0, MAPS.length - 1);
    const f = MAPS[mapI].field; G.field = n > 5 && f !== PB.FIELD0 && f.wid > 1 ? Object.assign({}, f, { wid: 1 }) : f;   // big games are already on a wider field
    const wx = LOOK[MAPS[mapI].look].indoor || !WX[G.wxPick] ? 'clear' : G.wxPick;                                          // practice: the weather you picked, unless there is a roof
    if (wx !== 'clear') G.field = Object.assign({}, G.field, { wx, home: G.field === PB.FIELD0 ? 1 : 0 });
    team.pl = roster(n);
    if (!PVP_ON) try { localStorage.setItem('paintball-arena-map', MAPS[mapI].id); if (!G.horn) localStorage.setItem('paintball-arena-size', String(n)); } catch (e) { /* not kept */ }
  }
  if (n >= 5) { const f = mapI > 0 ? Object.assign({}, MAPS[mapI].field, { wx: G.field.wx }) : G.field; G.field = PB.bigField(f, n); }   // 5 a side and up is played on the big version of the map
  N = n; G.map = mapI; buildField(MAPS[mapI], G.field, n); setFigs(n); X = null; radarFit();
  G.rv = (L0 / L) * (G.field.len || 1);   // opponents and teammates run as fast in metres here as on the home field
  F_NAME = team.pl.map(p => p.n).concat(MATCH ? MATCH.opp.players.map(p => String(p.n || 'Them')) : OPP.slice(0, n));
  $('#top').classList.toggle('many', n > 5);
  // Any player on the field can be played, at every size (Tray 12/30: at 7 v 7 only three were offered).
  const roles = PB.rolesFor(n), list = team.pl.map((p, i) => ({ i, big: p.n, small: PB.SLOT_NAME[roles[i]] }));
  $('#m-pick').style.gridTemplateColumns = 'repeat(' + (n <= 5 ? 3 : n <= 8 ? 4 : 5) + ',minmax(0,1fr))'; $('#m-pick').classList.toggle('many', n > 5);
  const def = roles.indexOf('M');
  $('#m-pick').innerHTML = list.map(o => `<button class="btn${o.i === def ? ' go' : ''}" data-i="${o.i}">${esc(o.big)}<small${o.i === def ? ' style="color:#fff"' : ''}>${esc(o.small)}</small></button>`).join('');
  document.querySelectorAll('#m-map button').forEach((b, i) => b.classList.toggle('on', i === mapI)); document.querySelectorAll('#m-size button').forEach(b => b.classList.toggle('on', +b.dataset.n === n));
  document.body.classList.toggle('hornmode', !!G.horn); $('#m-size').hidden = !!MATCH || !!G.horn; document.querySelectorAll('#m-mode button').forEach(b => b.classList.toggle('on', b.dataset.g === (G.horn ? 'horn' : G.mode || ''))); hornHide();
  const wxRow = $('#m-wx'); wxRow.hidden = !!MATCH || !!LOOK[MAPS[mapI].look].indoor; wxRow.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.w === G.wx));
  if (G.state === 'menu') { camera.position.set(-W * 0.32, look0(), L / 2 + 6); camera.lookAt(2, 1, -2); }
}
const look0 = () => MAPS[G.map].look === 'warehouse' ? 5.6 : 7;   // the view behind the first screen stays under the warehouse roof
const TO_WIN = MATCH ? (MATCH.need | 0) || 2 : 2;
let X = null, rng = null;

// Nobody stands inside a bunker. On the themed maps a wreck or a stack of crates can sit right where the engine would
// put a player behind the next bunker along: he stands behind the wreck instead and uses that as his cover. If the wreck
// is against the back line he stands beside it, on the side nearer the middle.
function clearSpot(p) {
  const dir = p.team === 0 ? 1 : -1, mx = 0.4 / W, my = 0.4 / L, hit = () => X.bk.find(c => Math.abs(p.tx - c.x) < c.hw + mx && Math.abs(p.ty - c.y) < c.hh + my);
  for (let pass = 0; pass < 3; pass++) {
    const c = hit(); if (!c) return;
    const ty = c.y + dir * (c.hh + my + 0.004);
    if (ty > 0.03 && ty < 0.97) p.ty = ty; else { p.tx = clamp(c.x + (c.x < 0.5 ? 1 : -1) * (c.hw + mx + 0.004), 0.03, 0.97); p.ty = clamp(c.y, 0.03, 0.97); }
  }
}
function newPoint() {
  const r = (PB.TIERS0 || PB.TIERS)[G.level].rating, st = (a, b, c) => ({ spd: clamp(r + a, 1, 99), acc: clamp(r + b, 1, 99), sta: clamp(r + c, 1, 99) });
  const A = team.pl.map(p => p.st);
  if (MATCH) {   // the team you actually drew, as tired as the match has made both sides, playing the way they play
    const k = (MATCH.k | 0) + RES.points.length, last = RES.points.length ? RES.points[RES.points.length - 1].opp : MATCH.opp.last, style = PB.PLANS[MATCH.opp.style] ? MATCH.opp.style : 'hold';
    G.oppPlan = k === 0 || !PB.PLANS[last] ? (PB.PLANS[MATCH.opp.plan] ? MATCH.opp.plan : PB.oppPlan(Math.random, style)) : (Math.random() < 0.7 ? last : PB.oppPlan(Math.random, style));
    const o = Object.assign({}, MATCH.opts || {}); o.field = G.field; G.pg = paintGrade(); G.used = 0; if (G.pg) o.paintA = PB.PAINT[G.pg].hit * paintFire().hit;
    X = PB.pointInitK(A, MATCH.opp.players.map(p => p.st), team.plan, G.oppPlan, o, k);
  } else { const off = [[2, -1, 0], [0, 0, 0], [-2, 2, 0], [1, 1, -1], [-1, 0, 2]];   // practice: opponents as good as that division's teams
    X = PB.pointInit(A, A.map((_, i) => st(off[i % 5][0], off[i % 5][1], off[i % 5][2])), team.plan, ['rush', 'hold', 'flank'][Math.floor(Math.random() * 3)], G.field, G.horn ? null : G.mode); }
  X.rt = { m: RT.m, T: RT.T, v: G.rv, sk: [MATES, SKILL[G.level]] }; if (PVP) PVP.point(X); X.ticks = Math.round(X.ticks * RT.T * (N > 5 ? 1.5 : 1));
  rng = PB.rng((Math.random() * 1e9) | 0);
  const me = X.ps[G.slot]; me.you = true; me.free = true;
  if (!PVP_ON) { X.rt.mix = [MATES_MIX, MIX[G.level]]; PB.mixInit(X, rng); }   // computer players who do not do the same thing every point
  if (G.horn) hornStart();
  X.ps.forEach(p => { if (!p.free) clearSpot(p); });
  X.ps.forEach((p, i) => { const f = F[i]; f.px = f.cx = f.x = wx(p.x); f.pz = f.cz = f.z = wz(p.y); f.lean = 0; f.leanTo = 0; f.leanUntil = 0; f.swerve = 0; f.moving = false;
    f.face = p.team === 0 ? 0 : Math.PI; f.dead = false; f.dieAt = 0; f.fall = 0; f.suppAt = 0; f.spot = false; f.spotAt = null; f.shotAt = null; f.g.visible = i !== G.slot; f.g.scale.set(1, 1, 1); f.g.rotation.set(0, f.face, 0); f.g.position.set(f.x, 0, f.z); f.jersey.color.copy(f.color); });
  BALLS.forEach(killBall); setFlags();
  Object.assign(H, { x: wx(me.x), z: wz(me.y), vx: 0, vz: 0, yaw: SIDE < 0 ? Math.PI : 0, pitch: 0, alive: true, paint: HOPPER, cool: 0, kick: 0, air: 1, shake: 0, tire: 0, speed: (4.3 + 2.4 * (team.pl[G.slot].st.spd || 50) / 99) * (G.wx === 'rain' ? PB.mudPace(team.pl[G.slot].st.spd || 50, team.pl[G.slot].st.grip) : 1) });   // in the mud you bog down exactly as the engine's players do
  G.mv = 0; G.tk = 0; G.ot = 0; G.runner = null; RAD.at = 0; RAD.callAt = 0; RAD.talkAt = 0; CALL.hidden = true;
  G.acc = 0; G.state = 'count'; G.count = 3; G.until = G.now + (G.horn ? 1.6 : 0.8); show(G.horn ? (hornMine() ? 'ATTACK' : 'DEFEND') : '3', G.horn ? (hornMine() ? 'Get the box to the gold ring' : 'Keep the box off the gold ring') : X.fl ? PB.MODES[X.fl.mode].line : WX[G.wx] ? WX[G.wx].tip : '', G.horn ? 1500 : 700); hud(true); grab(false);
}
function setLevel(l) {
  G.level = clamp(l | 0, 0, 5); if (!MATCH && !PVP_ON) try { localStorage.setItem('paintball-arena-level', String(G.level)); } catch (e) { /* not kept */ }
  $('#m-lvname').textContent = LEVELS[G.level]; document.querySelectorAll('#m-lv button').forEach((b, i) => b.classList.toggle('go', i === G.level));
}
function startMatch(slot) { G.slot = clamp(slot | 0, 0, N - 1); buildGun(team.pl[G.slot].gun | 0); G.score = MATCH ? [RES.sa, RES.sb] : [0, 0]; G.tags = 0; G.pt = 0; $('#menu').hidden = true; $('#end').hidden = true; newPoint(); if (window.matchMedia && window.matchMedia('(pointer: fine)').matches) { document.body.classList.add('mouse'); grab(); } }

const leanOf = o => { const m = (o || 0) * W; return Math.abs(m) > TUCK ? m - Math.sign(m) * TUCK : m; };
function onShot(s) {
  if (s.from < N) G.used = (G.used || 0) + (MATCH && MATCH.paint ? paintFire().use : 1);   // in real time each shot is one ball, more or less by the team's setting
  const f = F[s.from], sp = X.ps[s.from], tp = X.ps[s.to], toMe = s.to === G.slot && H.alive;
  const ox = wx(sp.x) + (s.o || 0) * W, oz = wz(sp.y);
  let ax = toMe ? H.x : wx(tp.x) + (s.p || 0) * W, az = toMe ? H.z : wz(tp.y), ay = 1.15, kind = 'fx';
  const d = Math.hypot(ax - ox, az - oz) || 1, ux = (ax - ox) / d, uz = (az - oz) / d;
  f.leanTo = leanOf(s.o); f.leanUntil = G.now + 0.3; f.face = Math.atan2(-ux, -uz); f.shotAt = G.now;
  const from = tmpB.set(ox + ux * 0.5, 1.32, oz + uz * 0.5), wide = () => (Math.random() < 0.5 ? -1 : 1);
  if (toMe) {
    kind = 'atMe';
    const fl = d / AI_SPEED, still = Math.hypot(H.vx, H.vz) < 1.2;
    ax += H.vx * fl * 0.85; az += H.vz * fl * 0.85;                                   // every ball is thrown at where you are heading, so stopping or turning throws them off
    if (!s.blk && Math.random() < (s.ch || 0) * (still ? STILL : MOVING) * SKILL[G.level].aim * SHARP * (H.z * SIDE < -0.02 * L ? DEEP[G.level] : 1)) { ax += rnd(-0.12, 0.12); az += rnd(-0.12, 0.12); ay = rnd(0.9, 1.4); }   // a ball that will find you if you carry on
    else if (!s.blk) { const r = Math.random();                                       // a miss, still real paint: over your head, short, or wide
      if (r < 0.35) ay = rnd(2.3, 3.4); else if (r < 0.55) { const sh = rnd(1.5, 4); ax -= ux * sh; az -= uz * sh; ay = 0.05; } else { const lat = H.vx * -uz + H.vz * ux;                                         // how fast you are crossing the shooter's line of fire
        const off = Math.abs(lat) > 1 ? -Math.sign(lat) * (rnd(0.9, 2.6) + Math.abs(lat) * fl * 0.85) : rnd(1.0, 2.4) * wide();   // crossing: the paint trails behind you. Otherwise: wide to one side
        ax += -uz * off; az += ux * off; ay = rnd(0.5, 2.2); } }
  } else if (s.hit) F[s.to].dieAt = G.now + d / AI_SPEED;
  else if (!s.blk) { const off = rnd(0.6, 1.7) * wide(); ax += -uz * off; az += ux * off; ay = rnd(0.6, 2.2); }
  fireBall(from, tmpA.set(ax, ay, az), AI_SPEED, s.from < N ? 0 : 1, kind, s.from, kind === 'fx' && s.hit ? s.to : -1);
  sound('far', Math.hypot(ox - H.x, oz - H.z));
}
// One engine tick: tell it where you are, let everyone else think, then turn its shots into paintballs.
function tick() {
  if (PVP && PVP.tick(X)) { spot(); return; }   // the friend who joined: the other device runs the field
  const me = X.ps[G.slot];
  if (H.alive) { me.x = clamp(fx(H.x), 0.02, 0.98); me.y = clamp(fy(H.z), 0.02, 0.98); me.moving = Math.hypot(H.vx, H.vz) > 1.2; }
  const n0 = X.shots.length, paused = PB.pointRun(X, rng, () => true);
  X.ps.forEach(p => { if (p.alive && p.moving && !p.free) clearSpot(p); });
  X.ps.forEach((p, i) => { const f = F[i]; f.px = f.cx; f.pz = f.cz; f.cx = wx(p.x); f.cz = wz(p.y); f.moving = !!p.moving; if (!p.alive && !f.dead && !f.dieAt) f.dieAt = G.now; });
  for (let k = n0; k < X.shots.length; k++) { onShot(X.shots[k]); if (PVP) PVP.shot(X.shots[k]); }
  if (X.shots.length > 4000) X.shots.length = 0;   // nothing reads old shots; keep the list short
  if (X.frames.length > 4) X.frames.length = 1;
  spot(); if (X.horn) hornNews();
  if (X.fl) { for (; FLAGS.seen < X.fl.log.length; FLAGS.seen++) flagNote(X.fl.log[FLAGS.seen]); flagHud(); }
  if (!paused || (PVP && PVP.done(X))) endPoint();
}
function youOut(by) {
  if (!H.alive) return;
  H.alive = false; PB.tagOut(X, G.slot, by); if (PVP) PVP.hit(G.slot, by); sound('out', 0); show('OUT', F_NAME[by] + ' got you', 1600);
  const fl = $('#flash'), pt = (S, x, y, r) => { const q = p => (x + p[0] * r).toFixed(1) + ' ' + (y - p[1] * r).toFixed(1), n = S.out.length, md = i => { const a = S.out[i % n], c = S.out[(i + 1) % n]; return q([(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]); };
    let d = 'M' + md(0); for (let i = 1; i <= n; i++) d += 'Q' + q(S.out[i % n]) + ' ' + md(i); d += 'Z'; let h = '<path d="' + d + '"/>'; S.drops.forEach(o => { h += '<circle cx="' + (x + o[0] * r).toFixed(1) + '" cy="' + (y - o[1] * r).toFixed(1) + '" r="' + (o[2] * r).toFixed(1) + '"/>'; if (o[3]) h += '<rect x="' + (x + (o[0] - o[3]) * r).toFixed(1) + '" y="' + y + '" width="' + (o[3] * 2 * r).toFixed(1) + '" height="' + (-o[1] * r).toFixed(1) + '"/>'; }); return h; };
  const vw = innerWidth, vh = innerHeight, R = Math.min(vw, vh), sd = Math.floor(Math.random() * 40), sg = Math.random() < 0.5 ? -1 : 1;
  fl.innerHTML = '<svg width="100%" height="100%" fill="var(--them)">' + pt(PB.splatShape(sd + 1, true), vw / 2 + sg * vw * 0.14, vh * 0.36, R * 0.5) + pt(PB.splatShape(sd + 2), vw / 2 - sg * vw * 0.3, vh * 0.7, R * 0.24) + pt(PB.splatShape(sd + 3), vw / 2 + sg * vw * 0.38, vh * 0.8, R * 0.15) + '</svg>';
  fl.classList.remove('go'); void fl.offsetWidth; fl.classList.add('go');   // a splash of their paint across the screen
}
function endPoint() {
  if (G.state !== 'play') return;
  if (PVP) { PVP.over(); return; }
  if (X.winner < 0) PB.pointEnd(X, rng);
  const won = X.winner === 0; G.score[won ? 0 : 1]++; G.state = 'over'; G.until = G.now + 2.6; sound('horn', 0);
  if (MATCH) { RES.points.push({ w: won ? 1 : 0, opp: G.oppPlan, outs: X.outs.map(o => ({ who: o.who, by: o.by })), pg: G.pg || null, used: Math.round(G.used || 0) }); RES.sa = G.score[0]; RES.sb = G.score[1]; RES.done = Math.max(RES.sa, RES.sb) >= TO_WIN; saveRes(); }
  if (X.horn) { G.pt++; show(X.reason === 'horn' ? 'HORN!' : X.reason === 'defuse' ? 'SHUT OFF' : X.reason === 'time' ? 'TIME' : won ? 'POINT' : 'THEIR POINT', (won ? 'Your point' : 'Their point') + ' · ' + G.score[0] + ' – ' + G.score[1], 2400); hornHud(); hud(true); return; }
  show(won ? 'POINT' : 'THEIR POINT', (X.reason === 'flag' ? (X.fl.mode === 'ctf2' ? 'Flag brought home · ' : 'Flag hung · ') : X.reason === 'held' ? 'Holding the flag · ' : '') + G.score[0] + ' – ' + G.score[1], 2400); hud(true); $('#flag').hidden = true;
}
function endMatch() {
  const won = G.score[0] > G.score[1]; G.state = 'end'; document.exitPointerLock && document.exitPointerLock();
  $('#e-eye').textContent = G.score[0] + ' – ' + G.score[1] + (G.tags ? ' · ' + G.tags + (G.tags === 1 ? ' TAG' : ' TAGS') : '');
  $('#e-title').textContent = won ? 'You win' : 'You lose'; $('#end').hidden = false;
  const nx = $('#e-next'), up = !MATCH && won && G.level < 5; nx.hidden = !up; if (up) nx.textContent = 'Next: ' + LEVELS[G.level + 1]; $('#e-again').classList.toggle('go', !up);
  $('#e-eye').textContent = (MATCH ? String(MATCH.label || 'Match').toUpperCase() : (G.horn ? 'HORN RUN · ' + MAPS[G.map].name.toUpperCase() + ' · ' : G.map || N !== 3 ? MAPS[G.map].name.toUpperCase() + ' · ' + N + ' V ' + N + ' · ' : '') + LEVELS[G.level].toUpperCase()) + ' · ' + $('#e-eye').textContent;
  if (MATCH) { $('#e-again').hidden = true; const bk = $('#e-back'), more = won && !!MATCH.more; bk.classList.add('go'); bk.textContent = more ? 'Next match' : 'Back to the manager'; bk.href = more ? 'index.html?next=1' : 'index.html'; }
}

// On a phone, pointing at an opponent you have a clear line to fires the marker: aiming with a thumb is hard enough.
function onTarget(dir) { return aimedAt(dir) >= 0; }
// How far along a line the first thing you can SEE is (reach if nothing). A bunker's solid shape is a plain box or drum, and
// many are drawn smaller than that, so a line through an empty corner of the box carries on.
const wd = new THREE.Vector3();
function wallAt(o, dir, reach) {
  let best = reach; wd.copy(dir).normalize();
  for (const c of COL) {
    const R = Math.hypot(c.hx, c.hz), mid = (c.x - o.x) * wd.x + (c.z - o.z) * wd.z, flat = wd.x * wd.x + wd.z * wd.z, t0 = flat > 1e-6 ? mid / flat : 0;
    if (Math.hypot(o.x + wd.x * t0 - c.x, o.z + wd.z * t0 - c.z) > R) continue;
    const half = R / Math.sqrt(Math.max(flat, 1e-6)), end = Math.min(best, t0 + half);
    for (let t = Math.max(0, t0 - half); t <= end; t += 0.05) { if (!inside(c, o.x + wd.x * t, o.y + wd.y * t, o.z + wd.z * t)) continue;
      if (!c.tri) { best = t; break; } ray.origin.copy(o); ray.direction.copy(wd); const d = rayTri(c.tri, best); if (d >= 0) best = d; break; }
  }
  return best;
}
const eye = new THREE.Vector3(), muz = new THREE.Vector3(), seg = new THREE.Vector3();
// Where your ball starts: the tip of the barrel you see. Beside an edge the barrel can be behind the bunker while your eye is
// past it; then the ball starts nearer your eye line, so what the crosshair can see, the paint can reach.
function muzzle(dir, right, dist, out) {
  eye.set(H.x, EYE, H.z); const open = Math.min(wallAt(eye, dir, 60), dist);
  if (open > 0.95) for (const k of [1, 0.5, 0.2]) { out.copy(eye).addScaledVector(dir, 0.82).addScaledVector(right, 0.19 * k); out.y -= 0.195 * k;
    seg.copy(out).sub(eye); const a = seg.length(); if (wallAt(eye, seg, a) < a) continue;
    muz.copy(eye).addScaledVector(dir, dist).sub(out); if (wallAt(out, muz, open) >= Math.min(open, muz.length()) - 0.4) return out; }
  return out.copy(eye).addScaledVector(dir, Math.min(0.82, Math.max(0.05, open - 0.1)));
}
// Which opponent the crosshair is on, with nothing solid in between: his number, or -1.
function aimedAt(dir) {
  for (let i = N; i < 2 * N; i++) {
    const f = F[i]; if (!X.ps[i].alive || f.dead || (f.dieAt && G.now >= f.dieAt)) continue;
    const px = f.x - H.x, py = 1.1 - EYE, pz = f.z - H.z, t = px * dir.x + py * dir.y + pz * dir.z; if (t < 1.5 || t > 60) continue;
    if (Math.hypot(px - dir.x * t, pz - dir.z * t) > 0.5 || Math.abs(py - dir.y * t) > 0.85) continue;
    const clear = wallAt(eye.set(H.x, EYE, H.z), dir, t) >= t;
    if (clear) return i;
  }
  return -1;
}
// How far away the thing under the crosshair is: the first bunker, player or patch of ground along the line of sight.
function aimDist(dir) {
  const wall = Math.max(3, wallAt(eye.set(H.x, EYE, H.z), dir, 60));
  for (let d = 3; d < 60; d += 0.25) {   // never nearer than 3 m: closer than that the ball would leave the barrel at a silly angle
    const x = H.x + dir.x * d, y = EYE + dir.y * d, z = H.z + dir.z * d;
    if (y <= 0.02) return d;
    if (d >= wall) return wall;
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
  // Heat: a long run saps your legs (less so with good Stamina), and standing still for a couple of seconds brings them back.
  if (G.wx === 'hot') H.tire = clamp(H.tire + (Math.hypot(H.vx, H.vz) > 2 ? dt * (1 - 0.6 * (team.pl[G.slot].st.air || 0)) / (5 + 5 * (team.pl[G.slot].st.sta || 50) / 99) : -dt / 2.5), 0, 1);
  const spd = H.speed * (1 - HEAT_LEGS * (H.tire || 0));
  const sy = Math.sin(H.yaw), cy = Math.cos(H.yaw), tvx = (-sy * f + cy * s) * spd, tvz = (-cy * f - sy * s) * spd, e = Math.min(1, dt * 12);
  H.vx += (tvx - H.vx) * e; H.vz += (tvz - H.vz) * e;
  H.x += H.vx * dt; H.z += H.vz * dt; pushOut(H, R_BODY + 0.04);
  // shooting. Running shakes your aim, and it takes a moment to settle once you stop (sooner with Accuracy).
  const mv = clamp(Math.hypot(H.vx, H.vz) / 4, 0, 1); H.shake = mv > H.shake ? mv : Math.max(mv, H.shake - dt / (BALL.settle * (1.4 - 0.8 * clamp(team.pl[G.slot].st.acc || 50, 1, 99) / 99)));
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
  if (H.cool <= 0 && H.paint > 0 && (!PVP_ON || (PVP && PVP.armed)) && (IN.fire || k[' '] || k.f || (IN.touch && on >= 0))) {
    H.cool = 1 / (RATE * (G.wx === 'cold' ? COLD_FEED : 1)); H.paint--; G.used = (G.used || 0) + 1; H.kick = 0.05;   // cold paint feeds slowly
    const air = H.air; H.air = Math.max(0.2, H.air - (0.098 - 0.068 * hold));
    if (air < 0.5 && !G.airTold) { G.airTold = 1; show('LOW AIR', 'Fire in short bursts', 1500); }
    const right = tmpB.set(cy, 0, -sy);
    // The marker sits low and to the right of your eye, so the ball is thrown at whatever the crosshair is on, and it is
    // sighted in: on full air it lands on the crosshair out to BALL.zero metres. Over that it drops. Nothing under the
    // crosshair (you are aiming over a far player's head to allow for the drop) sights it at 25 m, and never makes it wilder.
    const acc = team.pl[G.slot].st.acc || 50, pw = G.pg ? PB.PAINT[G.pg].wob : 1, dist = Math.min(25, aimDist(dir)), from = muzzle(dir, right, dist, new THREE.Vector3());
    const sd = Math.max(BALL.least, BALL.scat[0] - BALL.scat[1] * clamp(acc, 1, 150) / 99) * (1 + BALL.run * H.shake) * (1 + 2.2 * Math.pow(1 - air, 1.5)) * pw;
    const bell = () => rnd(-1, 1) + rnd(-1, 1) + rnd(-1, 1);                 // roughly bell-shaped: most balls near the middle, a few well wide
    const chop = Math.random() < (G.wx === 'hot' ? CHOP : 0) + (G.pg ? PB.PAINT[G.pg].chop : 0);                       // heat: this one burst in the marker and never left it
    if (chop) { G.chops = (G.chops || 0) + 1; sound('splat', 0); if (!G.chopTold) { G.chopTold = 1; show('BURST', G.wx === 'hot' ? 'Paint breaks in the heat' : 'A ball broke in your marker', 1300); } }
    const b0 = chop ? null : BALLS.find(q => !q.on);
    if (b0) { const z = Math.min(dist, BALL.zero), up = bell() * sd + sag(z) / z, side = bell() * sd, c = BALL.curve * pw, bend = bell() * c;
      b0.vel.set(H.x, EYE, H.z).addScaledVector(dir, dist).sub(from).normalize(); b0.vel.addScaledVector(right, side); b0.vel.y += up; b0.vel.normalize().multiplyScalar(BALL.speed * (0.7 + 0.3 * air));
      b0.cx = right.x * bend; b0.cz = right.z * bend; b0.cy = bell() * c; b0.drag = BALL.drag; b0.pos.copy(from); b0.on = true; b0.m.visible = true; b0.m.material = M.ball[0]; b0.t = 0; b0.past = null; b0.kind = 'me'; b0.by = G.slot; b0.life = 0; b0.hitWho = -1; b0.max = 3; b0.g = BALL.g; if (PVP) PVP.fired(b0); }
    sound('pop', 0, 0.62 + 0.38 * air); hud();
  }
}
const lerpA = (a, b, t) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * t; };
function figs(dt) {
  const a = clamp(G.acc / TICK, 0, 1);
  F.forEach((f, i) => {
    if (i === G.slot || f.dead || (PVP && PVP.fig(i, f))) return;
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

/* ---- Flag games. The engine decides everything (who has the flag, when it is hung); this only draws it:
   a ring on the ground at each base, a pole and cloth for each flag, a line of words saying what to do. ---- */
const FLAGS = { g: null, items: [], seen: 0, key: '' };
const FLAG_GEO = { ring: new THREE.RingGeometry(1.05, 1.4, 32), pole: new THREE.CylinderGeometry(0.035, 0.035, 2.4, 8), cloth: new THREE.PlaneGeometry(0.95, 0.6) };
const flagCol = f => f.team === 0 ? team.color : f.team === 1 ? team.them : '#f2b705';
function setFlags() {
  if (FLAGS.g) { FLAGS.g.traverse(o => { if (o.material) o.material.dispose(); }); scene.remove(FLAGS.g); }
  FLAGS.g = null; FLAGS.items = []; FLAGS.seen = 0; FLAGS.key = ''; $('#flag').hidden = true;
  if (!X || !X.fl) return;
  const g = FLAGS.g = new THREE.Group(); scene.add(g);
  X.fl.base.forEach((b, tm) => { const m = new THREE.Mesh(FLAG_GEO.ring, new THREE.MeshBasicMaterial({ color: tm ? team.them : team.color, side: THREE.DoubleSide, transparent: true, opacity: 0.85, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(wx(b.x), 0.05, wz(b.y)); g.add(m); });
  X.fl.f.forEach(f => { const fg = new THREE.Group(), pole = new THREE.Mesh(FLAG_GEO.pole, new THREE.MeshLambertMaterial({ color: 0xf4f1e6 })), cloth = new THREE.Mesh(FLAG_GEO.cloth, new THREE.MeshLambertMaterial({ color: f.team < 0 ? 0xffffff : flagCol(f), side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }));
    const edge = new THREE.Mesh(FLAG_GEO.cloth, new THREE.MeshBasicMaterial({ color: 0x14171a, side: THREE.DoubleSide })); edge.scale.set(1.16, 1.24, 1); cloth.add(edge);   // an ink edge, so it reads against any bunker or sky
    pole.position.y = 1.2; cloth.position.set(0.5, 2.06, 0); fg.add(pole); fg.add(cloth); g.add(fg); FLAGS.items.push(fg); });
  flags3d(); flagHud();
}
function flags3d() {
  if (!X || !X.fl) return;
  X.fl.f.forEach((f, i) => { const m = FLAGS.items[i]; if (!m) return;
    if (f.by >= 0) { if (f.by === G.slot) { m.visible = false; return; } const c = F[f.by]; m.visible = !c.dead; m.position.set(c.x + 0.28, 0.5, c.z); m.rotation.z = 0; }
    else { m.visible = true; m.position.set(wx(f.x), 0, wz(f.y)); m.rotation.z = f.home ? 0 : -0.5; }                // lying where it fell: it leans
    m.children[1].rotation.y = Math.sin(G.now * 3 + i * 1.7) * 0.3; });
}
function flagNote(e) {
  const two = X.fl.mode === 'ctf2', me = e.who === G.slot, mine = e.who >= 0 && e.who < N, nm = e.who >= 0 ? String(F_NAME[e.who]).toUpperCase() : '';
  if (e.k === 'take') { if (me) { show('YOU HAVE THE FLAG', two ? 'Run it home' : 'Hang it at their base', 2200); sound('tag', 0); } else if (mine) show(nm + ' HAS THE FLAG', 'Cover him', 1600); else show(two ? 'THEY HAVE YOUR FLAG' : 'THEY HAVE THE FLAG', 'Tag ' + F_NAME[e.who], 1900); }
  else if (e.k === 'drop') show('FLAG DOWN', '', 1200);
  else if (e.k === 'back') show('FLAG RETURNED', '', 1200);
}
// One line under the score that always says what to do next.
function flagHud() {
  const el = $('#flag'); if (!X || !X.fl || !H.alive || G.state === 'over') { el.hidden = true; return; }
  const two = X.fl.mode === 'ctf2', f = X.fl.f[two ? 1 : 0], mine = two ? X.fl.f[0] : null;
  let t = two ? 'TAKE THEIR FLAG · BRING IT HOME' : 'GRAB THE FLAG ON THE 50';
  if (f.by === G.slot) t = two ? 'YOU HAVE THEIR FLAG · RUN IT HOME' : 'YOU HAVE THE FLAG · HANG IT AT THEIR BASE';
  else if (mine && mine.by >= 0) t = 'THEY HAVE YOUR FLAG · TAG ' + String(F_NAME[mine.by]).toUpperCase();
  else if (f.by >= 0 && f.by < N) t = String(F_NAME[f.by]).toUpperCase() + ' HAS THE FLAG · COVER HIM';
  else if (f.by >= 0) t = 'THEY HAVE THE FLAG · TAG ' + String(F_NAME[f.by]).toUpperCase();
  else if (mine && !mine.home) t = 'YOUR FLAG IS DOWN · TOUCH IT TO SEND IT HOME';
  if (t !== FLAGS.key) { FLAGS.key = t; el.textContent = t; } el.hidden = false;
}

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

/* ---- Radar: the field from above, your end at the bottom. Your own team always shows. An opponent shows only while
   someone on your team can see him, or just after he fires (you can hear where paint comes from), and his dot fades
   once he is lost. A ring round a dot is a man on the run. Out, you watch from above and see everyone. ---- */
const RAD = { el: $('#radar'), g: null, w: 0, h: 0, at: 0, callAt: 0, callEnd: 0 }, CALL = $('#call');
function radarFit() {
  const el = RAD.el; if (!el) return;
  const big = Math.min(window.innerWidth, window.innerHeight) >= 600, w = big ? 132 : 100, hh = Math.round(Math.min(big ? 210 : 150, w * L / W)), ww = Math.round(Math.min(w, hh * W / L)), k = Math.min(2, window.devicePixelRatio || 1);
  RAD.w = ww; RAD.h = hh; el.style.width = ww + 'px'; el.style.height = hh + 'px'; el.width = Math.round(ww * k); el.height = Math.round(hh * k);
  RAD.g = el.getContext('2d'); RAD.g.setTransform(k, 0, 0, k, 0, 0);
}
// A clear line at chest height between two places on the field: nothing solid in the way.
function clearLine(x0, z0, x1, z1) {
  const d = Math.hypot(x1 - x0, z1 - z0), n = Math.ceil(d / 0.3);
  for (let i = 1; i < n; i++) { const t = i / n, x = x0 + (x1 - x0) * t, z = z0 + (z1 - z0) * t; for (const c of COL) if (inside(c, x, 1.3, z)) return false; }
  return true;
}
// Who your team can see right now. Runs once an engine tick.
function spot() {
  if (!X) return;
  const sy = Math.sin(H.yaw), cy = Math.cos(H.yaw);
  for (let i = N; i < 2 * N; i++) {
    const p = X.ps[i], f = F[i]; if (!p.alive || f.dead) { f.spot = false; continue; }
    let s = !H.alive || G.now - (f.shotAt == null ? -9 : f.shotAt) < 1.2;
    if (!s) for (let m = 0; m < N && !s; m++) { const q = X.ps[m]; s = m !== G.slot && q.alive && !!PB.canSee(q, p, X.bk); }
    if (!s) { const dx = f.x - H.x, dz = f.z - H.z, d = Math.hypot(dx, dz) || 1; s = (dx * -sy + dz * -cy) / d > 0.6 && clearLine(H.x, H.z, f.x, f.z); }   // in front of you with nothing in the way
    f.spot = s; if (s) f.spotAt = G.now;
  }
  // A runner coming your way: the first time anyone sees him, your team calls the side.
  const mv = X.moves || []; for (let k = G.mv || 0; k < mv.length; k++) if (mv[k].who >= N) G.runner = mv[k].who; G.mv = mv.length;
  if (G.runner != null) { const p = X.ps[G.runner], f = F[G.runner];
    if (!p.alive || !p.moving) G.runner = null;
    else if (f.spot && H.alive && G.now >= RAD.callAt) { G.runner = null; RAD.callAt = G.now + 4; callOut('RUNNER ' + sideOf(f), 'call', 0); } }
  if (!PVP_ON) chatter();
}
const sideOf = f => f.x * SIDE < -W / 6 ? 'LEFT' : f.x * SIDE > W / 6 ? 'RIGHT' : 'MIDDLE';
function callOut(t, snd, d) { RAD.callEnd = G.now + 1.8; RAD.talkAt = G.now + 3; CALL.textContent = t; CALL.hidden = false; sound(snd, d); }
// What everyone is shouting. One short line at a time, at most one every three seconds, and a runner always comes first.
// Only things your team could know: a man nobody can see is not called.
function chatter() {
  const say = [], tk = X.talk || [], outs = X.outs;
  for (; G.tk < tk.length; G.tk++) { const e = tk[G.tk], f = F[e.who], up = String(F_NAME[e.who]).toUpperCase();
    if (e.k === 'push') say.push([4, 'THEY SEE YOU COMING', 'them', dist2me(f)]);
    else if (e.k === 'see') { if (e.who >= N) say.push([2, 'THEY SEE YOU · ' + sideOf(f), 'them', dist2me(f)]); }
    else if (e.who >= N) { if (f.spot) say.push([1, 'MOVING ' + sideOf(f), 'call', 0]); }
    else if (e.cov) say.push([1, up + ': COVER ME', 'call', dist2me(f)]); }
  for (; G.ot < outs.length; G.ot++) { const o = outs[G.ot], left = tm => X.ps.filter(p => p.alive && p.team === tm).length;
    if (o.who >= N && o.by !== G.slot && left(1)) say.push([3, 'GOT ONE · ' + left(1) + ' LEFT', 'call', 0]); else if (o.who < N && o.who !== G.slot) say.push([3, String(F_NAME[o.who]).toUpperCase() + ' IS OUT', 'call', 0]); }
  if (!say.length || !H.alive || G.now < (RAD.talkAt || 0) || G.state !== 'play') return;
  const s = say.sort((a, b) => b[0] - a[0])[0]; callOut(s[1], s[2], s[3]);
}
function radar() {
  const g = RAD.g; if (!g || !X) return;
  const w = RAD.w, h = RAD.h, pad = 5, sx = x => pad + (x * SIDE + W / 2) / W * (w - 2 * pad), sz = z => pad + (z * SIDE + L / 2) / L * (h - 2 * pad), kx = (w - 2 * pad) / W, kz = (h - 2 * pad) / L;
  g.clearRect(0, 0, w, h);
  g.fillStyle = 'rgba(20,23,26,.66)'; g.beginPath(); if (g.roundRect) g.roundRect(0, 0, w, h, 9); else g.rect(0, 0, w, h); g.fill();
  g.strokeStyle = 'rgba(255,255,255,.4)'; g.lineWidth = 1; g.strokeRect(pad + 0.5, pad + 0.5, w - 2 * pad - 1, h - 2 * pad - 1);
  g.beginPath(); g.moveTo(pad, h / 2 + 0.5); g.lineTo(w - pad, h / 2 + 0.5); g.strokeStyle = 'rgba(255,255,255,.16)'; g.stroke();
  g.fillStyle = 'rgba(255,255,255,.3)';
  for (const c of COL) { if (c.h < 0.6) continue;
    if (c.kind === 'cyl') { g.beginPath(); g.arc(sx(c.x), sz(c.z), Math.max(1.2, c.hx * kx), 0, 6.3); g.fill(); }
    else g.fillRect(sx(c.x - SIDE * c.hx), sz(c.z - SIDE * c.hz), Math.max(1.5, 2 * c.hx * kx), Math.max(1.5, 2 * c.hz * kz)); }
  if (G.wind) {   // which way the wind is blowing, bottom left, under the dots
    const m = Math.hypot(G.wind.x, G.wind.z) || 1, ux = G.wind.x / m, uz = G.wind.z / m, cx0 = 15, cz0 = h - 15, px = -uz, pz = ux;
    g.strokeStyle = '#ffe9a8'; g.fillStyle = '#ffe9a8'; g.lineWidth = 1.6; g.beginPath(); g.moveTo(cx0 - ux * 8, cz0 - uz * 8); g.lineTo(cx0 + ux * 5, cz0 + uz * 5); g.stroke();
    g.beginPath(); g.moveTo(cx0 + ux * 9, cz0 + uz * 9); g.lineTo(cx0 + ux * 3 + px * 4, cz0 + uz * 3 + pz * 4); g.lineTo(cx0 + ux * 3 - px * 4, cz0 + uz * 3 - pz * 4); g.closePath(); g.fill();
  }
  if (X.horn) { const h = X.horn, zx = sx(wx(h.zone.x)), zz = sz(wz(h.zone.y)); g.strokeStyle = '#f2b705'; g.lineWidth = 1.6; g.beginPath(); g.ellipse(zx, zz, HZ.rx * kx, HZ.rz * kz, 0, 0, 6.3); g.stroke();
    g.fillStyle = h.armed && Math.sin(G.now * 10) > 0 ? '#fff' : '#f2b705'; g.fillRect(sx(HB.position.x) - 3, sz(HB.position.z) - 3, 6, 6); }
  const dot = (x, z, col, al, ring) => { g.globalAlpha = al; g.fillStyle = col; g.beginPath(); g.arc(sx(x), sz(z), 3, 0, 6.3); g.fill();
    if (ring) { g.strokeStyle = col; g.lineWidth = 1.2; g.beginPath(); g.arc(sx(x), sz(z), 5.4, 0, 6.3); g.stroke(); } g.globalAlpha = 1; };
  for (let i = 0; i < 2 * N; i++) { const p = X.ps[i], f = F[i]; if (i === G.slot || !p.alive || f.dead || (f.dieAt && G.now >= f.dieAt)) continue;
    if (i < N) dot(f.x, f.z, '#ff5c8a', 1, false);
    else { const al = f.spot ? 1 : clamp(1 - (G.now - (f.spotAt == null ? -9 : f.spotAt)) / 1.5, 0, 1); if (al > 0.02) dot(f.x, f.z, '#59b4ff', al, f.spot && p.moving); } }
  if (X.fl) {      // flag games: a square for each base, a pennant for each flag
    const rc = tm => tm === 0 ? '#ff5c8a' : tm === 1 ? '#59b4ff' : '#fff';
    X.fl.base.forEach((b, tm) => { g.strokeStyle = rc(tm); g.lineWidth = 1.5; g.strokeRect(sx(wx(b.x)) - 4.5, sz(wz(b.y)) - 4.5, 9, 9); });
    X.fl.f.forEach(f => { const c = f.by < 0 ? null : f.by === G.slot ? H : F[f.by], x = sx(c ? c.x : wx(f.x)), z = sz(c ? c.z : wz(f.y));
      g.strokeStyle = '#fff'; g.lineWidth = 1.2; g.beginPath(); g.moveTo(x, z + 3); g.lineTo(x, z - 7); g.stroke(); g.fillStyle = rc(f.team); g.beginPath(); g.moveTo(x, z - 7); g.lineTo(x + 6, z - 4.5); g.lineTo(x, z - 2); g.closePath(); g.fill(); });
  }
  if (PVP) PVP.radar(g, sx, sz, kx);
  if (H.alive) {   // you: an arrow pointing where you look, and how wide you can see
    const x = sx(H.x), z = sz(H.z), dx = -Math.sin(H.yaw) * SIDE, dz = -Math.cos(H.yaw) * SIDE, nx = -dz, nz = dx;
    g.fillStyle = 'rgba(255,255,255,.14)'; g.beginPath(); g.moveTo(x, z); g.arc(x, z, 26, Math.atan2(dz, dx) - 0.62, Math.atan2(dz, dx) + 0.62); g.closePath(); g.fill();
    g.fillStyle = '#fff'; g.beginPath(); g.moveTo(x + dx * 6.5, z + dz * 6.5); g.lineTo(x - dx * 3.5 + nx * 4, z - dz * 3.5 + nz * 4); g.lineTo(x - dx * 3.5 - nx * 4, z - dz * 3.5 - nz * 4); g.closePath(); g.fill();
  }
}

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
  const real = G.last ? (ts - G.last) / 1000 : 0.016, dt = Math.min(0.05, real); G.last = ts;
  if (G.state === 'play' && real < 0.3) { G.pw = (G.pw || 0) + real; G.pf = (G.pf || 0) + 1; if (G.pw >= 2) { if (G.pf / G.pw < 24 && Q > 0) setQ(Q - 1); G.pw = G.pf = 0; } }   // too slow for two seconds: less detail
  if (msgT && performance.now() > msgT) { $('#msg').classList.remove('on'); msgT = 0; }
  if (!G.hold) advance(dt);
  if (PVP) PVP.frame();
  if (!G.hold) weather(dt);
  document.body.classList.toggle('playing', playing() && H.alive);
  $('#dead').hidden = !(G.state === 'play' && !H.alive);
  RAD.el.hidden = !inMatch(); if (!inMatch() && !CALL.hidden) CALL.hidden = true;
  $('#cross').style.display = H.alive ? '' : 'none';
  const lh = $('#lockhint'), free = inMatch() && document.body.classList.contains('mouse') && !locked(); lh.hidden = !free;
  if (free) { const t = lockRefused() ? (framed ? 'OPEN THE GAME IN ITS OWN TAB TO AIM · OR SWIPE WITH TWO FINGERS' : 'THIS BROWSER WILL NOT CAPTURE THE POINTER · SWIPE WITH TWO FINGERS TO LOOK') : 'CLICK TO AIM'; if (lh.textContent !== t) lh.textContent = t; }
  renderer.render(scene, camera);
}
function advance(dt) {
  if (G.state === 'menu' || G.state === 'end' || !X) return;
  G.now += dt;
  if (G.state === 'count' && G.now >= G.until) { G.count--; if (G.count > 0) { show(String(G.count), WX[G.wx] ? WX[G.wx].tip : '', 700); G.until = G.now + 0.8; } else { G.state = 'play'; show('GO', '', 700); sound('horn', 0); } }
  if (G.state === 'play') {
    if (H.alive) human(dt);
    G.acc += dt * (H.alive || PVP ? 1 : 4);                       // once you are out the rest plays through fast
    while (G.acc >= TICK && G.state === 'play') { G.acc -= TICK; tick(); }
  } else if (G.state === 'over' && G.now >= G.until && !(PVP && PVP.guest)) { if (Math.max(G.score[0], G.score[1]) >= (G.horn ? PB.HORN.toWin : TO_WIN)) endMatch(); else newPoint(); }
  balls(dt); figs(dt); flags3d(); hud(); if (G.horn) hornDraw(dt);
  if (G.now >= RAD.at) { RAD.at = G.now + 0.06; radar(); }
  if (!CALL.hidden && (G.now >= RAD.callEnd || !H.alive)) CALL.hidden = true;
  if (H.alive) { camera.position.set(H.x, EYE, H.z); camera.rotation.set(H.pitch, H.yaw, 0); H.kick *= Math.pow(0.001, dt); vm.visible = true;
    const sp = Math.min(1, Math.hypot(H.vx, H.vz) / 3); G.bob = (G.bob || 0) + dt * (3 + sp * 9); const turn = H.yaw - (G.yaw0 == null ? H.yaw : G.yaw0); G.yaw0 = H.yaw; G.sway = clamp((G.sway || 0) * Math.pow(0.002, dt) + clamp(turn, -0.15, 0.15) * 0.4, -0.05, 0.05);
    vm.position.set(Math.sin(G.bob * 0.5) * 0.005 * sp, -Math.abs(Math.sin(G.bob)) * 0.007 * sp, H.kick); vm.rotation.set(H.kick * 0.9, G.sway, 0);
    const gap = Math.round(7 * H.shake + 14 * Math.pow(1 - H.air, 1.5)); if (gap !== G.gap) { G.gap = gap; $('#cross').style.setProperty('--g', gap + 'px'); }   // the crosshair opens when your paint will spray
    const av = Math.round(H.air * 50) / 50; if (av !== G.airShown) { G.airShown = av; const ab = $('#airbar'); ab.style.transform = 'scaleX(' + av + ')'; ab.className = av < 0.45 ? 'out' : av < 0.7 ? 'low' : ''; } }
  else { camera.position.lerp(SPEC, Math.min(1, dt * 2)); camera.lookAt(0, 0, -2); vm.visible = false; }
}


/* ---- Horn Run (the rules are PB.hornInit and friends in engine.js; this draws them). Five a side, the sides swap
   every point, first to three. A gold ring marks the target and a beam of light stands over it and over the box,
   so both can be found from anywhere on the field. Nothing to press: stand in the ring with the box to set it, stand
   on a set box to shut it off. ---- */
const HZ = { g: new THREE.Group(), rx: 1, rz: 1 }, HB = new THREE.Group(), HEL = $('#horn');
(function hornBuild() {
  const gold = new THREE.MeshBasicMaterial({ color: 0xf2b705, transparent: true, opacity: 0.85, side: THREE.DoubleSide, depthWrite: false }), beam = new THREE.MeshBasicMaterial({ color: 0xffd34d, transparent: true, opacity: 0.22, depthWrite: false });
  const ring = new THREE.Mesh(new THREE.RingGeometry(0.93, 1, 48), gold); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04;
  const fill = new THREE.Mesh(new THREE.CircleGeometry(0.93, 48), new THREE.MeshBasicMaterial({ color: 0xf2b705, transparent: true, opacity: 0.13, depthWrite: false })); fill.rotation.x = -Math.PI / 2; fill.position.y = 0.03;
  HZ.ring = new THREE.Group(); HZ.ring.add(ring, fill); HZ.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 16, 8), beam); HZ.beam.position.y = 8; HZ.g.add(HZ.ring, HZ.beam);
  const body = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.36, 0.34), lam(0xd8342c)), cap = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.05, 0.38), M.dark); cap.position.y = 0.2;
  const bell = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.3, 14, 1, true), new THREE.MeshLambertMaterial({ color: 0xf2b705, side: THREE.DoubleSide })); bell.rotation.x = Math.PI; bell.position.y = 0.4;
  HB.lamp = new THREE.Mesh(new THREE.SphereGeometry(0.07, 10, 8), new THREE.MeshBasicMaterial({ color: 0xffffff })); HB.lamp.position.set(0.17, 0.27, 0);
  HB.beam = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 9, 6), new THREE.MeshBasicMaterial({ color: 0xff5a4d, transparent: true, opacity: 0.3, depthWrite: false })); HB.beam.position.y = 4.8;
  HB.add(body, cap, bell, HB.lamp, HB.beam); HB.traverse(o => { if (o.isMesh && o !== HB.beam) o.castShadow = true; });
  HZ.g.visible = HB.visible = false; scene.add(HZ.g, HB);
})();
const hornMine = () => !!X && !!X.horn && X.horn.att === 0;   // is your team the one attacking this point
function hornHide() { HZ.g.visible = HB.visible = false; if (HEL) HEL.hidden = true; }
function hornStart() {
  const h = PB.hornInit(X, (G.pt | 0) % 2), kx = X.kx || 1; G.hev = h.ev.length; G.hkey = '';
  HZ.rx = h.zone.r / kx * W; HZ.rz = h.zone.r / (X.asp || PB.GEO.asp) * L; HZ.ring.scale.set(HZ.rx, 1, HZ.rz); HZ.g.position.set(wx(h.zone.x), 0, wz(h.zone.y)); HZ.g.visible = HB.visible = true; hornDraw(0);
}
// What just happened to the box, said once.
function hornNews() {
  const h = X.horn, me = G.slot, mine = hornMine();
  for (; G.hev < h.ev.length; G.hev++) { const e = h.ev[G.hev];
    if (e.k === 'drop') { if (e.who !== me) show('BOX DOWN', mine ? 'Walk over it to take it' : '', 1300); }
    else if (e.k === 'pick') { if (e.who === me) { show('YOU HAVE IT', 'Stand in the gold ring', 1500); sound('call', 0); } }
    else if (e.k === 'set') { show('BOX SET', !H.alive ? '' : mine ? 'Keep them off it' : 'Stand on it to shut it off', 1700); sound('call', 0); } }
}
function hornHud() {
  if (!HEL || !X || !X.horn) return;
  const h = X.horn, s = PB.hornState(X), mine = hornMine(), me = G.slot, secs = v => Math.ceil(v * TICK), left = h.armed ? secs(Math.ceil(PB.HORN.fuse * (X.ky ? PB.HORN.big.fuse : 1) * RT.T) - (X.t - h.at)) : secs(X.ticks - X.t);
  let t, bar = 0, cls = mine ? 'you' : 'them';
  if (G.state === 'over') { HEL.hidden = true; return; }
  if (h.armed) { if (s.defuse > 0) { t = mine ? 'THEY ARE SHUTTING IT OFF' : 'SHUTTING IT OFF'; bar = s.defuse; cls = mine ? 'them' : 'you'; } else { t = mine ? 'SET · HORN IN ' + left : H.alive ? 'STAND ON THE BOX · ' + left : 'HORN IN ' + left; bar = s.fuse; cls = 'gold'; } }
  else if (s.plant > 0) { t = mine ? 'SETTING IT' : 'THEY ARE SETTING IT'; bar = s.plant; }
  else if (mine) t = (h.who === me ? 'YOU HAVE THE BOX · GET TO THE RING' : h.who >= 0 ? esc(F_NAME[h.who]).toUpperCase() + ' HAS THE BOX' : 'BOX DOWN · WALK OVER IT') + ' · ' + left;
  else t = (h.who >= 0 ? 'DEFEND THE RING' : 'BOX DOWN · DEFEND') + ' · ' + left;
  const key = t + '|' + Math.round(bar * 50) + cls; if (key === G.hkey) return; G.hkey = key;
  HEL.hidden = false; HEL.className = 'hud ' + cls; HEL.firstElementChild.textContent = t; HEL.lastElementChild.style.visibility = bar > 0 ? 'visible' : 'hidden'; HEL.lastElementChild.firstElementChild.style.transform = 'scaleX(' + bar.toFixed(2) + ')';
}
function hornDraw(dt) {
  if (!X || !X.horn) { hornHide(); return; }
  const h = X.horn, c = h.who; let x, y = 0.18, z, held = false;
  if (c === G.slot && H.alive) { x = H.x; z = H.z; held = true; }
  else if (c >= 0) { const f = F[c]; x = f.x - Math.sin(f.g.rotation.y) * 0.32; z = f.z - Math.cos(f.g.rotation.y) * 0.32; y = 0.95; }
  else { x = wx(h.bx); z = wz(h.by); }
  HB.visible = !held; HB.position.set(x, y, z); HB.rotation.y += dt * (h.armed ? 0 : 0.8);
  HB.beam.visible = c < 0; HB.lamp.visible = !h.armed || Math.sin(G.now * (6 + 10 * (1 - PB.hornState(X).fuse))) > 0;
  HZ.beam.visible = !h.armed; HZ.ring.position.y = 0.01 * Math.sin(G.now * 3);
  hornHud();
}

/* ---- The first screen ---- */
function hornNote() { if (MATCH) return; const el = $('#m-note'); el.hidden = !G.horn; if (G.horn) el.textContent = '5 v 5 · Carry the box to the gold ring · Sides swap · First to ' + PB.HORN.toWin; }
(function menu() {
  $('#m-team').textContent = MATCH ? String(MATCH.label || 'Match').toUpperCase() + ' · VS ' + String(MATCH.opp.name || 'them').toUpperCase() : team.name.toUpperCase() + ' · 3D';
  if (MATCH) { $('#m-lvrow').hidden = true; $('#m-lv').hidden = true; $('#m-note').hidden = false; $('#m-note').textContent = 'First to ' + TO_WIN + (RES.sa || RES.sb ? ' · ' + RES.sa + ' – ' + RES.sb + ' so far' : '') + ' · it counts'; }
  let m0 = 0, n0 = 3; if (!MATCH && !PVP_ON) try { m0 = Math.max(0, MAPS.findIndex(m => m.id === localStorage.getItem('paintball-arena-map'))); n0 = +localStorage.getItem('paintball-arena-size') || 3; } catch (e) { /* home field, three a side */ }
  $('#m-map').innerHTML = MAPS.map((m, i) => `<button data-m="${i}">${m.name}</button>`).join(''); $('#m-size').innerHTML = [3, 5, 7, 10].map(n => `<button data-n="${n}">${n} v ${n}</button>`).join('');
  $('#m-map').hidden = $('#m-size').hidden = !!MATCH;
  $('#m-mode').innerHTML = [['', 'Classic']].concat(Object.keys(PB.MODES).map(k => [k, PB.MODES[k].name]), [['horn', 'Horn Run']]).map(o => `<button data-g="${o[0]}">${o[1]}</button>`).join(''); $('#m-mode').hidden = !!MATCH;
  $('#m-mode').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; G.horn = b.dataset.g === 'horn'; G.mode = PB.MODES[b.dataset.g] ? b.dataset.g : null; try { localStorage.setItem('paintball-arena-mode', G.horn ? 'horn' : G.mode || ''); } catch (er) { /* not kept */ } let n = 3; try { n = +localStorage.getItem('paintball-arena-size') || 3; } catch (er) { /* three */ } setup(G.map, n); hornNote(); });
  $('#m-wx').innerHTML = WX_KEYS.map(k => `<button data-w="${k}">${PB.WX[k].name}</button>`).join('');
  $('#m-wx').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; G.wxPick = b.dataset.w; try { localStorage.setItem('paintball-arena-wx', G.wxPick); } catch (er) { /* not kept */ } setup(G.map, N); });
  $('#m-map').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setup(+b.dataset.m, N); });
  $('#m-size').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setup(G.map, +b.dataset.n); });
  setup(m0, n0); hornNote();
  if (paintGrade()) $('#m-note').textContent += ' · ' + PB.PAINT[paintGrade()].n.toUpperCase() + ' PAINT';
  if (MATCH && WX[G.wx]) $('#m-note').textContent += ' · ' + PB.WX[G.wx].name.toUpperCase();
  $('#m-pick').addEventListener('click', e => { const b = e.target.closest('button'); if (b) startMatch(+b.dataset.i); });
  const coarse = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  $('#m-keys').innerHTML = coarse ? '<span>Left thumb <b>move</b></span><span>Right thumb <b>look</b></span><span>Aim at them: it <b>fires</b></span>' + (window.innerHeight > window.innerWidth ? '<span><b>Sideways</b> is better</span>' : '')
    : '<span><b>A W S D</b> move</span><span><b>Trackpad</b> looks</span><span><b>Space</b> shoots</span><span><b>Arrows</b> turn too</span>';
  $('#e-again').addEventListener('click', () => startMatch(G.slot));
  $('#e-next').addEventListener('click', () => { setLevel(G.level + 1); startMatch(G.slot); });
  $('#m-lv').innerHTML = LEVELS.map((n, i) => `<button class="btn lv" data-l="${i}">${i + 1}</button>`).join('');
  $('#m-lv').addEventListener('click', e => { const b = e.target.closest('button'); if (b) setLevel(+b.dataset.l); });
  setLevel(G.level);
  $('#m-detail').textContent = 'Detail: ' + ['low', 'medium', 'full'][Q]; $('#m-detail').addEventListener('click', () => setQ((Q + 2) % 3));
  const ua = navigator.userAgent, br = /Edg\//.test(ua) ? 'Edge' : /OPR\//.test(ua) ? 'Opera' : /Firefox\//.test(ua) ? 'Firefox' : /Chrome\//.test(ua) ? 'Chrome' : /Safari\//.test(ua) ? 'Safari' : 'Browser';
  if (!coarse) $('#m-diag').textContent = br + (/Electron/.test(ua) ? ' (in an app)' : '') + ' · ' + (framed ? 'inside a frame' : 'own tab') + ' · ' + (canvas.requestPointerLock ? 'aim capture ready' : 'no aim capture');
  if (MATCH && RES.done) { G.score = [RES.sa, RES.sb]; $('#menu').hidden = true; endMatch(); }   // this match is already over: only the way back is left
})();
requestAnimationFrame(frame);
window.__arena = { newPoint, show, G, H, F, IN, COL, BALLS, team, weather, WXS, wxLines, wxDots, hemi, human, start: startMatch, get X() { return X; }, get lockFails() { return lockFails; }, get lockRefused() { return lockRefused(); }, tick, advance, out: youOut, onShot, netBall, end: endMatch, THREE, TICK, setup, MAPS, get W() { return W; }, get L() { return L; }, get N() { return N; }, get names() { return F_NAME; }, buildGun, vm, renderer, scene, sun, get Q() { return Q; }, setQ, HZ, HB };   // for the automated checks
if (PVP_ON) { $('#menu').hidden = true; import('./pvp.js?v=1798778271').then(m => { PVP = m.start(window.__arena); }); }
