/* The field behind your players on the Team page: one real 3D scene, photographed once. It grows with Home turf at the
   Complex (a backyard with pallets and drums, a marked practice field, a tournament field in team colours, a showcase
   field) and the crowd grows with the seating. Looks only. Everything is built and painted here; nothing is downloaded.

   build(o) gives { scene, cam }. o: { lv 0-3, seats 0-3, c1, c2 team colours, name, asp width over height,
   spots: where each player's feet go, in hundredths across and down the picture; each gets cover of his own }
   The camera never moves, so game.js can stand the players on it by where their feet go on the picture. */
import { makeKit } from './kit3d.js?v=1798865253';
import { makePaint } from './paint3d.js?v=1798865253';
import { makeAir } from './air3d.js?v=1798865253';
export const TILT = 34 * Math.PI / 180, FOV = 36, EYE = 10;
export function makeField(T, PB) {
const KIT = makeKit(T), P = makePaint(T, KIT), A = makeAir(T, KIT).parts, { mat, bx, cy, tube, part } = KIT, { rng, rgb, grime, line, board, pic, face, old, tile, treeline, tuft, cutout, tyre, drumShape, puff, extrude } = P;
const hex = c => parseInt(String(c).replace('#', ''), 16) || 0;
// where a spot on the picture (0 to 1 from the left and from the top) is on the ground
const ground = (fx, fy, asp) => { const t = Math.tan(FOV * Math.PI / 360), v = (1 - 2 * fy) * t, u = (2 * fx - 1) * t * asp, c = Math.cos(TILT), s = Math.sin(TILT), k = EYE / (s - v * c); return [u * k, -(c + v * s) * k]; };
const flat = (g, w, d, m, x, y, z, turn) => { const geo = new T.PlaneGeometry(w, d); geo.rotateX(-Math.PI / 2); if (turn) geo.rotateY(turn); const o = new T.Mesh(geo, m); o.position.set(x, y, z); o.receiveShadow = true; g.add(o); return o; };
const over = (key, w, h, draw, op) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, rng(key.length * 7 + 3), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return new T.MeshLambertMaterial({ map: t, transparent: true, opacity: op || 1, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 }); };
// paint worn into the grass: the same strokes, with blades showing through
const worn = (g, r, w, h, n) => { g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < n; i++) { const x = r() * w, y = r() * h; line(g, x, y, x + (r() - 0.5) * 3, y - 4 - r() * 9, 1.5, 'rgba(0,0,0,' + (0.25 + r() * 0.5) + ')'); } g.globalCompositeOperation = 'source-over'; };
const splat = (g, x, y, q, c, r) => { g.fillStyle = c; g.beginPath(); g.arc(x, y, q, 0, 7); g.fill(); for (let i = 0; i < 11; i++) { const a = r() * 7, d = q * (1 + r() * 1.1), s = q * (0.1 + r() * 0.24); g.beginPath(); g.arc(x + Math.cos(a) * d, y + Math.sin(a) * d, s, 0, 7); g.fill(); g.lineWidth = s * 0.8; g.strokeStyle = c; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * d * 0.9, y + Math.sin(a) * d * 0.9); g.stroke(); } };

function build(o) {
  const lv = o.lv | 0, seats = o.seats | 0, asp = o.asp, g = new T.Group(), r = rng(97), scene = new T.Scene(), c1 = hex(o.c1), c2 = hex(o.c2), at = (fx, fy) => ground(fx, fy, asp);
  scene.background = new T.Color(0xbfd9ea); scene.add(g);
  scene.add(new T.HemisphereLight(0xffffff, 0x5c7350, 1.5)); const sun = new T.DirectionalLight(0xfff1d6, 2.7); sun.position.set(-9, 20, -2); sun.target.position.set(0, 0, -15); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -18, right: 18, top: 18, bottom: -18, near: 1, far: 60 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.03; sun.shadow.radius = 4; scene.add(sun, sun.target);
  const cam = new T.PerspectiveCamera(FOV, asp, 0.5, 200); cam.position.set(0, EYE, 0); cam.rotation.x = -TILT;
  const farZ = at(0.5, 0.205)[1], nearZ = at(0.5, 0.985)[1], NX = Math.abs(at(0.035, 0.6)[0]), L = nearZ - farZ;      // the boundary: far line, near line, half the width

  /* The ground, out past the edge of the picture. */
  const turf = A.ground([2, 0, 1, 3][lv]), floor = new T.PlaneGeometry(90, 90), fu = floor.attributes.uv; for (let i = 0; i < fu.count; i++) fu.setXY(i, fu.getX(i) * 20, fu.getY(i) * 20); floor.rotateX(-Math.PI / 2); part(g, floor, turf, 0, 0, -18).castShadow = false;
  if (lv) { for (let i = 1; i < 10; i += 2) flat(g, 2 * NX, L / 10, new T.MeshBasicMaterial({ color: lv > 1 ? 0x08351c : 0x12300a, transparent: true, opacity: 0.17, depthWrite: false }), 0, 0.006, farZ + (i + 0.5) * L / 10); }
  else { const dirt = over('dirt', 256, 256, (q, k) => { for (let i = 0; i < 160; i++) { const a = k() * 7, d = Math.pow(k(), 0.7) * 104, x = 128 + Math.cos(a) * d, y = 128 + Math.sin(a) * d, s = 10 + k() * 26, e = q.createRadialGradient(x, y, 0, x, y, s); e.addColorStop(0, 'rgba(146,112,70,.5)'); e.addColorStop(1, 'rgba(146,112,70,0)'); q.fillStyle = e; q.fillRect(x - s, y - s, 2 * s, 2 * s); } for (let i = 0; i < 500; i++) { q.fillStyle = k() < 0.5 ? 'rgba(80,56,30,.5)' : 'rgba(214,188,146,.5)'; q.fillRect(40 + k() * 176, 40 + k() * 176, 2, 2); } });
    [[0.3, 0.4, 5, 3], [0.72, 0.66, 6, 3.4], [0.36, 0.86, 5, 2.4], [0.62, 0.3, 4, 3]].forEach(a => { const p = at(a[0], a[1]); flat(g, a[2], a[3], dirt, p[0], 0.008, p[1]); });
    const S = cutout('teamweeds', 256, 256, (q, k) => { for (let i = 0; i < 70; i++) { const x = 128 + (k() - 0.5) * 110, a = (k() - 0.5) * 90; q.strokeStyle = ['#7f9a4c', '#a3ad62', '#5f7d3a'][i % 3]; q.lineWidth = 3 + k() * 3; q.beginPath(); q.moveTo(x, 256); q.quadraticCurveTo(x, 150, x + a, 256 - 110 - k() * 130); q.stroke(); } });
    for (let i = 0; i < 70; i++) { const s = i % 2 ? 1 : -1, x = s * (NX + 0.1 + r() * 1.6), z = farZ + r() * L; tuft(g, S, x, z, 0.25 + r() * 0.3, 0.45, [0, 0, 1, 1], r() * 3); } for (let i = 0; i < 26; i++) tuft(g, S, (r() - 0.5) * 2.4 * NX, farZ - 0.2 - r(), 0.3 + r() * 0.35, 0.5, [0, 0, 1, 1], r() * 3); }

  /* Lines, end zones, the team's name painted on the grass. */
  if (lv) {
    const W = A.paintline(), lay = (w, d, x, z) => { const q = flat(g, w, d, W, x, 0.014, z), u = q.geometry.attributes.uv; for (let i = 0; i < u.count; i++) u.setXY(i, u.getX(i) * w, u.getY(i) * d); };
    const e = 0.11; lay(2 * NX, e, 0, farZ); lay(2 * NX, e, 0, nearZ); [-1, 1].forEach(s => lay(e, L, s * NX, (farZ + nearZ) / 2));
    const zone = (za, zb, c, words) => { const d = zb - za, px = 1024, py = Math.round(px * d / (2 * NX)); flat(g, 2 * NX, d, over('zone' + c + words, px, py, (q, k, w, h) => { q.fillStyle = c; q.globalAlpha = 0.9; q.fillRect(0, 0, w, h); q.globalAlpha = 1; if (words) { let s = h * 0.74; q.textAlign = 'center'; q.textBaseline = 'middle'; q.font = '400 ' + s + 'px Bungee, Impact, sans-serif'; const m = q.measureText(words).width, fit = w * Math.min(0.9, 0.86 * Math.abs(at(0, 0.94)[0]) / NX); if (m > fit) { s *= fit / m; q.font = '400 ' + s + 'px Bungee, Impact, sans-serif'; } q.fillStyle = PB.ink(c); q.fillText(words, w / 2, h * 0.54); } worn(q, k, w, h, 5200); }), 0, 0.011, (za + zb) / 2); };
    const z1 = at(0.5, 0.875)[1], z2 = at(0.5, 0.265)[1];
    if (lv > 1) { zone(z1, nearZ, o.c1, String(o.name || '').toUpperCase()); zone(farZ, z2, '#39434c', ''); } lay(2 * NX, e, 0, z1); lay(2 * NX, e, 0, z2);
    if (lv === 1) { const z = (farZ + nearZ) / 2 - 1; for (let x = -NX + 0.4; x < NX; x += 1.1) lay(0.55, e, x + 0.2, z); }
    if (lv > 2) { const p = at(0.5, 0.56); flat(g, 4.4, 4.4, over('star' + o.c1 + o.c2, 512, 512, (q, k) => { q.strokeStyle = '#f6f7f4'; q.lineWidth = 15; q.beginPath(); q.arc(256, 256, 236, 0, 7); q.stroke(); q.fillStyle = o.c1; q.beginPath(); q.arc(256, 256, 222, 0, 7); q.fill(); q.fillStyle = '#f6f7f4'; q.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, d = i % 2 ? 84 : 196; q.lineTo(256 + Math.cos(a) * d, 256 + Math.sin(a) * d); } q.fill(); worn(q, k, 512, 512, 2600); }), p[0], 0.012, p[1]); }
  }
  // paint from the last game
  const INK = ['#ff4f9a', '#27b8ff', '#ffe03a', '#ff7a1c', '#6be04a'], SP = INK.map((c, i) => over('splat' + i, 128, 128, (q, k) => { for (let j = 0; j < i; j++) k(); splat(q, 64, 64, 22, c, k); }, 0.9));
  for (let i = 0; i < 30; i++) { const s = 0.2 + r() * 0.42; flat(g, s, s, SP[i % 5], (r() * 2 - 1) * NX * 0.95, 0.018, farZ + 0.5 + r() * (L - 1.4), r() * 6); }

  /* The cover. Each piece: across and down the picture, what it is, and how it is turned. */
  const spot = (fx, fy, turn) => { const p = at(fx, fy), q = new T.Group(); q.position.set(p[0], 0, p[1]); q.rotation.y = turn || 0; g.add(q); return q; };
  const put = kinds => { const S = (o.spots || []).map(p => [p[0] / 100, p[1] / 100]), at0 = []; S.forEach((p, i) => { const s = p[0] > 0.6 ? -1 : p[0] < 0.4 ? 1 : i % 2 ? 1 : -1, x = p[0] - s * 0.085; kinds[i % kinds.length](spot(x, p[1] - 0.045, -s * 0.18), p[1]); at0.push([x, p[1]]); });
    [[0.1, 0.36], [0.9, 0.37], [0.5, 0.56], [0.1, 0.6], [0.9, 0.6], [0.93, 0.83], [0.07, 0.83], [0.32, 0.45], [0.7, 0.45]].forEach((p, i) => { if (S.concat(at0).some(q => Math.abs(q[0] - p[0]) < 0.2 && Math.abs(q[1] - p[1]) < 0.16)) return; kinds[(i + S.length) % kinds.length](spot(p[0], p[1], p[0] < 0.5 ? 0.2 : -0.2), p[1]); at0.push(p); }); };
  if (!lv) {
    const W = old(), drumC = c => pic('teamdrum' + c, 256, 256, (q, k) => { q.fillStyle = rgb(c, 1); q.fillRect(0, 0, 256, 256); [85, 170].forEach(y => { q.fillStyle = 'rgba(0,0,0,.3)'; q.fillRect(0, y, 256, 7); q.fillStyle = 'rgba(255,255,255,.3)'; q.fillRect(0, y - 5, 256, 5); }); P.rust(q, 0, 0, 256, 256, 22, k); grime(q, 0, 0, 256, 256, 0.5, 1); }), lid = pic('teamlid', 128, 128, q => { q.fillStyle = '#6a7074'; q.fillRect(0, 0, 128, 128); q.strokeStyle = '#a5abad'; q.lineWidth = 7; q.beginPath(); q.arc(64, 64, 58, 0, 7); q.stroke(); grime(q, 0, 0, 128, 128, 0.6, 1); });
    const pallet = (q, x, z, y, ry, up) => { const k = new T.Group(); k.position.set(x, y, z); k.rotation.y = ry || 0; if (up) k.rotation.x = -0.16; q.add(k); const H = up ? 1 : 0; if (H) { [-0.52, 0, 0.52].forEach(a => bx(k, 0.09, 1.1, 0.1, W, a, 0.55, 0)); for (let i = 0; i < 6; i++) bx(k, 1.2, 0.13, 0.03, W, 0, 0.1 + i * 0.185, 0.065); } else { [-0.5, 0, 0.5].forEach(a => bx(k, 1.2, 0.09, 0.09, W, 0, 0.05, a)); for (let i = 0; i < 6; i++) bx(k, 0.13, 0.03, 1.1, W, -0.5 + i * 0.2, 0.11, 0); } };
    const drums = (q, L0) => L0.forEach((a, i) => drumShape(q, 0.3, 0.9, a[0], a[2] || 0, a[1], drumC(a[3]), lid, i * 2));
    const tyres = (q, n, m) => { for (let k = 0; k < m; k++) for (let i = 0; i < n; i++) tyre(q, 0.38, 0.21, (k - (m - 1) / 2) * 0.78 + Math.sin(i * 3 + k) * 0.03, i * 0.205, Math.cos(i * 2 + k) * 0.03, i === n - 1, i, 18); };
    const spool = q => { const rim = y => cy(q, 0.72, 0.07, W, 0, y, 0, null, 26); rim(0.04); rim(0.84); cy(q, 0.32, 0.76, W, 0, 0.44, 0, null, 18); cy(q, 0.07, 0.01, mat(0x14110e), 0, 0.881, 0, null, 12); };
    put([q => { pallet(q, -0.62, 0, 0, 0.05, 1); pallet(q, 0.62, 0, 0, -0.05, 1); }, q => drums(q, [[0, 0, 0, 0xb5542c], [0.6, 0.06, 0, 0x2f6f9f], [0.3, 0.02, 0.9, 0x8a8f92]]), q => tyres(q, 4, 2), spool, q => pallet(q, 0, 0, 0, 0.4, 1), q => drums(q, [[0, 0, 0, 0x2f6f9f], [0.62, 0.1, 0, 0x3f7f5a]]), q => { for (let i = 0; i < 6; i++) pallet(q, 0, 0, i * 0.135, 0.25 + Math.sin(i) * 0.05); }, q => tyres(q, 3, 2)]);
  } else {
    const mine = lv > 1 ? c1 : 0xf0b60a, them = lv > 1 ? 0x3d4852 : 0xf3c22a, both = lv > 1 ? 0xeceee9 : 0xe6a408, band = lv > 1 ? (c2 === c1 ? 0x14171a : c2) : 0x1d2024, d = lv === 1 ? 0.7 : lv === 2 ? 0.25 : 0.05;
    const M = A.vinyl(mine, band, d), E = A.vinyl(them, lv > 1 ? 0xaab3ba : 0x1d2024, d), B = A.vinyl(both, lv > 1 ? c1 : 0x1d2024, d);
    const can = (q, m) => A.round(q, 0.5, 1.55, m, 0.3), dor = (q, m) => puff(q, 0.82, 1.6, 0.6, 0.13, m, 0, 0, 0, { tx: 0.2, tz: 0.2 }), brick = (q, m) => { puff(q, 0.95, 0.78, 0.44, 0.18, m); puff(q, 0.8, 0.62, 0.36, 0.16, m, 0, 0.74, 0, { cells: [2, 2, 3] }); }, snake = (q, m, n) => puff(q, n, 0.76, 0.36, 0.34, m), temple = (q, m) => { puff(q, 1.05, 0.95, 0.55, 0.16, m, 0, 0, 0, { tx: 0.86, tz: 0.8 }); puff(q, 0.6, 0.72, 0.38, 0.14, m, 0, 0.9, 0, { tx: 0.55, tz: 0.6 }); };
    const who = y => y < 0.42 ? E : y < 0.68 ? B : M;
    put([(q, y) => (lv > 2 ? temple : can)(q, who(y)), (q, y) => brick(q, who(y)), (q, y) => dor(q, who(y)), (q, y) => can(q, who(y)), (q, y) => brick(q, who(y)), (q, y) => dor(q, who(y)), (q, y) => can(q, who(y))]); snake(spot(0.5, 0.255), E, 1.3);
  }

  /* Round the edge: a fence or netting, seats and people, trees. */
  const back = farZ - 0.9, wide = NX + 9;
  if (!lv) { const W = old(); [0.35, 0.75, 1.15].forEach(y => bx(g, 2 * wide, 0.16, 0.05, W, 0, y, back)); for (let x = -wide; x <= wide; x += 2) bx(g, 0.13, 1.35, 0.13, W, x, 0.67, back - 0.07); [-1, 1].forEach(s => { for (let z = farZ; z < nearZ + 1; z += 1.5) { cy(g, 0.03, 0.75, mat(0xd8cdb4), s * NX, 0.37, z, null, 6); } tube(g, 0.014, L + 1, mat(0xf06a1c), s * NX, 0.68, (farZ + nearZ) / 2, 'z', null, 4); }); tube(g, 0.014, 2 * NX, mat(0xf06a1c), 0, 0.68, farZ, 'x', null, 4); for (let i = 0; i <= 6; i++) cy(g, 0.03, 0.75, mat(0xd8cdb4), -NX + i * NX / 3, 0.37, farZ, null, 6); }
  else { const net = (w, h, x, z, ry) => { const q = face(g, w, h, A.netM(), x, h / 2, z, ry, 0, [0, 0, w / 0.5, h / 0.5]); q.castShadow = q.receiveShadow = false; }, post = mat(lv > 1 ? 0x22272c : 0x6b7075); if (lv < 3) { net(2 * wide, 4, 0, back, 0); for (let x = -wide; x <= wide; x += 3) cy(g, 0.06, 4, post, x, 2, back, null, 8); } [-1, 1].forEach(s => { for (let z = back; z < nearZ + 4; z += 3) cy(g, 0.05, 1.1, post, s * (NX + 0.45), 0.55, z, null, 8); tube(g, 0.035, L + 5, lv > 1 ? mat(c1) : mat(0xe9e4d6), s * (NX + 0.45), 1.08, (farZ + nearZ) / 2, 'z', null, 6); }); }
  if (lv > 1) { const n = 5, w = (2 * NX + 6) / n, H = 0.72; for (let i = 0; i < n; i++) { const odd = i % 2, bg = odd ? '#f4efe2' : o.c1, tx = [String(o.name || '').toUpperCase(), 'HOME TURF'][odd], m = pic('teamboard' + bg + tx, 512, 128, (q, k, a, b) => { q.fillStyle = bg; q.fillRect(0, 0, a, b); let s = 74; q.font = '400 ' + s + 'px Bungee, Impact, sans-serif'; const z = q.measureText(tx).width; if (z > a * 0.88) { s *= a * 0.88 / z; q.font = '400 ' + s + 'px Bungee, Impact, sans-serif'; } q.textAlign = 'center'; q.textBaseline = 'middle'; q.fillStyle = PB.ink(bg); q.fillText(tx, a / 2, b * 0.55); q.fillStyle = 'rgba(0,0,0,.35)'; q.fillRect(0, b - 6, a, 6); }); bx(g, w - 0.06, H, 0.08, mat(0x14171a), (i - (n - 1) / 2) * w, H / 2, back + 0.35); face(g, w - 0.12, H - 0.06, m, (i - (n - 1) / 2) * w, H / 2, back + 0.4, 0, 0); } }
  if (seats) { const rows = [0, 2, 4, 7][seats], R = [], W = seats < 2 ? old() : mat(0xa9afb3), C = mat(c1), put = (w, x, z, ry, n) => { const q = new T.Group(); q.position.set(x, 0, z); q.rotation.y = ry; g.add(q); for (let k = 0; k < n; k++) { const y = 0.55 + k * 0.46, d = -k * 0.78; bx(q, w, 0.08, 0.5, k % 2 && seats > 1 ? C : W, 0, y, d); bx(q, w, 0.06, 0.3, mat(0x6a7075), 0, y - 0.42, d + 0.34); for (let i = -w / 2; i <= w / 2; i += 2.2) bx(q, 0.06, y, 0.06, mat(0x565c61), i, y / 2, d - 0.1); const c = Math.cos(ry), s = Math.sin(ry); R.push([x + s * (d + 0.02), y - 0.3, z + c * (d + 0.02), w - 0.5, ry]); } };
    const base = back - (lv > 2 ? 0.5 : 0.7); put(2 * NX + 5, 0, base, 0, rows); if (seats > 1) [-1, 1].forEach(s => put(L * 0.8, s * (NX + 1.5), farZ + L * 0.45, -s * Math.PI / 2, Math.min(4, rows - 1))); A.people(g, R, 0, r); }
  if (!seats || seats < 3) { [[13, 0], [17, 0.4]].forEach(([d, k], i) => { const g2 = new T.Group(); g2.position.set(0, 0, back + 4); g.add(g2); treeline(g2, d + (seats ? 3 : 0), 7 + i * 2, 18, 8 + i); g2.traverse(m => { if (m.isMesh && m.position.z > -4) m.visible = false; }); }); }
  if (lv > 2) [-1, 1].forEach(s => { const x = s * (NX + 1.1), z = farZ + 0.6; cy(g, 0.09, 6, mat(0x2b3138), x, 3, z, 0.07, 10); [0, 1].forEach(k => { const geo = new T.PlaneGeometry(0.95, 2.1, 8, 10), p = geo.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, Math.sin(p.getX(i) * 4 + p.getY(i)) * 0.07); geo.computeVertexNormals(); const m = new T.MeshLambertMaterial({ color: k ? c2 : c1, side: T.DoubleSide }); part(g, geo, m, x - s * (0.55), 1.6 + k * 2.2, z + 0.05); }); });
  return { scene, cam, free() { scene.traverse(m => { if (m.geometry) m.geometry.dispose(); }); } };
}
return { build, ground };
}
