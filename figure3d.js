/* The players in the 3D match: a shaped body in loose kit, a full mask, gloves, a pod pack and a marker held in both
   hands, with joints, so they crouch over the marker, run with their legs, and put the marker up when they are out.
   Looks only: where a player can be hit is decided in arena.js (R_BODY, H_BODY) and does not change with the pose.
   Each player is one mesh wearing one painted sheet, so he costs one thing to draw. Everything is built and painted
   here; nothing is downloaded and no real maker's kit is copied. He faces -z, and his right hand is at +x. */
export function makeFigures(THREE, PB) {
const V = (x, y, z) => new THREE.Vector3(x, y, z), TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), mixN = (a, b, t) => a + (b - a) * t;
const smooth = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
const pw = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);

/* ---- Joints: where each one turns (standing straight), and what it hangs from. ---- */
const J = { hips: [0, 0.92, 0], torso: [0, 0.97, 0, 'hips'], head: [0, 1.5, 0, 'torso'], arms: [0, 1.4, 0, 'torso'],
  thighL: [-0.095, 0.9, 0, 'hips'], shinL: [-0.1, 0.5, 0, 'thighL'], footL: [-0.1, 0.09, 0, 'shinL'],
  thighR: [0.095, 0.9, 0, 'hips'], shinR: [0.1, 0.5, 0, 'thighR'], footR: [0.1, 0.09, 0, 'shinR'] };
const NAMES = Object.keys(J), ID = {}; NAMES.forEach((n, i) => { ID[n] = i; });

/* ---- The painted sheet, in 256ths. ---- */
const R = { front: [0, 0, 128, 128], back: [128, 0, 256, 128], sleeve: [0, 128, 64, 192], cuff: [66, 130, 94, 190], pants: [96, 128, 160, 192], lens: [162, 130, 222, 158], shell: [160, 160, 224, 192], wrap: [226, 130, 254, 190],
  shoe: [2, 194, 30, 222], sole: [34, 194, 62, 222], glove: [66, 194, 94, 222], metal: [98, 194, 126, 222], accent: [130, 194, 158, 222], pod: [162, 194, 190, 222], pad: [194, 194, 222, 222], belt: [226, 194, 254, 222] };
function sheet(kit, o, px) {
  const c = document.createElement('canvas'); c.width = c.height = px; const x = c.getContext('2d'), u = px / 256; let sd = 31; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const fill = (k, col) => { const q = R[k]; x.fillStyle = col; x.fillRect((q[0] - 2) * u, (q[1] - 2) * u, (q[2] - q[0] + 4) * u, (q[3] - q[1] + 4) * u); };
  const dim = (x0, y0, w, h, a) => { x.fillStyle = a < 0 ? 'rgba(255,255,255,' + -a + ')' : 'rgba(0,0,0,' + a + ')'; x.fillRect(x0 * u, y0 * u, w * u, h * u); };
  // creases in loose cloth: soft dark lines with a light edge, mostly running the way `lie` says
  const folds = (q, n, lie, len, a, hi) => { x.save(); x.beginPath(); x.rect(q[0] * u, q[1] * u, (q[2] - q[0]) * u, (q[3] - q[1]) * u); x.clip(); x.lineCap = 'round';
    for (let i = 0; i < n; i++) { const fx = q[0] + r() * (q[2] - q[0]), fy = q[1] + r() * (q[3] - q[1]), d = lie + (r() - 0.5) * 0.9, l = len * (0.5 + r()), dx = Math.cos(d) * l / 2, dy = Math.sin(d) * l / 2, b = (r() - 0.5) * l * 0.35;
      [[5, 0.35, 0, '0,0,0'], [2.4, 0.6, 0, '0,0,0'], [1.8, 0.5, -2.1, '255,255,255']].forEach(s => { x.strokeStyle = 'rgba(' + s[3] + ',' + (a * s[1] * (s[2] && hi != null ? hi : 1)).toFixed(3) + ')'; x.lineWidth = s[0] * u; x.beginPath(); x.moveTo((fx - dx) * u, (fy - dy + s[2]) * u); x.quadraticCurveTo((fx - dy * 0.3 + b) * u, (fy + dx * 0.3 + b + s[2]) * u, (fx + dx) * u, (fy + dy + s[2]) * u); x.stroke(); }); }
    x.restore(); };
  x.fillStyle = kit.c1; x.fillRect(0, 0, px, px);
  PB.kitFill(x, 0, 0, 128 * u, 128 * u, kit, false); PB.kitFill(x, 128 * u, 0, 128 * u, 128 * u, kit, true);
  folds(R.front, 15, 0.5, 34, 0.3); folds(R.back, 13, 2.5, 34, 0.26);
  x.fillStyle = kit.c2; x.fillRect(0, 121 * u, px, 7 * u); dim(0, 120, 256, 1, 0.3);                       // the hem
  // what is printed on it sits inside the flat of the chest and the back, clear of the arms
  if (o.chest) PB.kitText(x, String(o.chest).toUpperCase(), 64 * u, 42 * u, 17 * u, 74 * u, kit);
  if (o.num != null) { PB.kitText(x, String(o.num), 64 * u, 74 * u, 34 * u, 56 * u, kit); PB.kitText(x, String(o.num), 192 * u, 70 * u, 54 * u, 78 * u, kit); }
  if (o.name) PB.kitText(x, String(o.name).toUpperCase(), 192 * u, 32 * u, 17 * u, 82 * u, kit);
  [0, 124, 128, 252].forEach(s => dim(s, 0, 4, 128, 0.16));                                                // side seams
  const pants = kit.c3 || '#2b3036', shell = kit.mask ? kit.mask.c1 : kit.shell ? kit.c1 : '#14171a', trim = kit.mask ? kit.mask.c2 : kit.c1, lens = PB.LENS[kit.lens].c;
  fill('sleeve', kit.c1); folds(R.sleeve, 16, 0.1, 26, 0.34); fill('cuff', kit.c2);
  fill('pants', pants); folds(R.pants, 18, 0.15, 26, 0.4, 0.3); [[126, 4]].forEach(s => { x.fillStyle = kit.c2; x.fillRect(s[0] * u, 128 * u, s[1] * u, 64 * u); });
  fill('wrap', kit.c1); folds(R.wrap, 7, 0.5, 20, 0.34);
  // lens: dark glass, sky along the top, one hard streak of light
  { const q = R.lens, g = x.createLinearGradient(0, q[1] * u, 0, q[3] * u); fill('lens', '#0b0e12'); g.addColorStop(0, '#ffffff'); g.addColorStop(0.16, lens); g.addColorStop(0.62, lens); g.addColorStop(1, '#0d1116'); x.globalAlpha = 0.86; x.fillStyle = g; x.fillRect(q[0] * u, q[1] * u, 60 * u, 28 * u); x.globalAlpha = 1;
    x.fillStyle = 'rgba(255,255,255,.5)'; x.beginPath(); x.moveTo(204 * u, 130 * u); x.lineTo(211 * u, 130 * u); x.lineTo(203 * u, 158 * u); x.lineTo(196 * u, 158 * u); x.closePath(); x.fill(); x.fillStyle = 'rgba(0,0,0,.55)'; x.fillRect(162 * u, 130 * u, 60 * u, 1.5 * u); }
  // the mask's lower face: breathing slots and a flash of colour on each cheek
  { fill('shell', shell); dim(158, 158, 68, 3, -0.16); for (let i = 0; i < 4; i++) { [[183, 7], [194, 7]].forEach(s => { x.fillStyle = 'rgba(0,0,0,.75)'; x.fillRect(s[0] * u, (167 + i * 5) * u, s[1] * u, 2.4 * u); }); [[168, 9], [207, 9]].forEach(s => { x.fillStyle = i < 2 ? trim : 'rgba(0,0,0,.6)'; x.fillRect(s[0] * u, (168 + i * 5) * u, s[1] * u, 2.2 * u); }); } }
  fill('shoe', kit.shoe.c1); dim(2, 206, 28, 3, -0.3); dim(2, 212, 28, 2, -0.3); fill('sole', kit.shoe.c2); fill('glove', '#1d2126'); dim(66, 200, 28, 4, -0.12); fill('metal', o.metal || '#3b4249'); dim(98, 194, 28, 5, -0.22); fill('accent', kit.c1); dim(130, 194, 28, 5, -0.25);
  fill('pod', '#8d979f'); dim(162, 194, 28, 5, 0.55); dim(170, 199, 5, 23, -0.4); fill('pad', '#23282d'); for (let i = 0; i < 4; i++) dim(194, 198 + i * 6, 28, 2, 0.45); fill('belt', '#15181b');
  if (o.skin) { fill('shell', o.skin); fill('lens', o.hair || '#2a1c14'); fill('glove', o.skin); }      // at the complex: no mask and no gloves
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = px > 256 ? 4 : 1; return t;
}

/* ---- The body. Every part is skinned to the joints and shaded a little where the light would not reach. The shape is
   the same for every player, so it is built once for each level of detail and shared. ---- */
/* v: nothing is the player in a match. 'gymrack' and 'gymdown' are for the rooms at the complex: no marker, no mask, no pods; his hands
   are up at his shoulders holding a bar, or hang at his sides. */
const SHAPE = {};
// arms: 'lift' (both up, holding something), 'cheer' and 'cheerL' (a fist up), 'down', 'hips'. For still pictures: no marker in his hands. Left out, he is ready to play.
function shape(level, v) {      // 2: seen up close. 1: fewer sides. 0: for ten a side, or a device that is struggling
  const gym = /^gym/.test(v || '') ? v.slice(3) : '', pose = gym ? '' : v || '', memo = level + (v || ''); if (SHAPE[memo]) return SHAPE[memo]; const fine = level === 2;
  const P = [], N = [], U = [], C = [], SI = [], SW = [], IX = [], seg = [7, 9, 14][level], k = n => Math.max(2, Math.round(n * [0.42, 0.62, 1][level]));
  // pts: points in rows. bone(p) gives [joint, joint, how much of the second]; shade(p) 0 to 1. smoothN: no hard edges.
  const put = (pts, tri, uvs, bone, shade, hard) => {
    const nn = pts.map(() => V(0, 0, 0)), a = V(0, 0, 0), b = V(0, 0, 0), key = p => Math.round(p.x * 5e3) + ',' + Math.round(p.y * 5e3) + ',' + Math.round(p.z * 5e3), at = new Map();
    for (let i = 0; i < tri.length; i += 3) { a.subVectors(pts[tri[i + 1]], pts[tri[i]]); b.subVectors(pts[tri[i + 2]], pts[tri[i]]); a.cross(b); nn[tri[i]].add(a); nn[tri[i + 1]].add(a); nn[tri[i + 2]].add(a); }
    if (!hard) { pts.forEach((p, i) => { const q = key(p); if (!at.has(q)) at.set(q, V(0, 0, 0)); at.get(q).add(nn[i]); }); pts.forEach((p, i) => nn[i].copy(at.get(key(p)))); }
    const base = P.length / 3; pts.forEach((p, i) => { const n = nn[i].normalize(), w = bone(p), s = shade ? shade(p) : 1; P.push(p.x, p.y, p.z); N.push(n.x, n.y, n.z); U.push(uvs[i][0] / 256, 1 - uvs[i][1] / 256); C.push(s, s, s); SI.push(w[0], w[1], 0, 0); SW.push(1 - w[2], w[2], 0, 0); });
    tri.forEach(i => IX.push(base + i));
  };
  const only = n => { const w = [ID[n], ID[n], 0]; return () => w; };
  // A surface of nu by nv squares. f(u, v) is the point, uv(u, v) where it is on the sheet; out is a point inside it, to keep the right side facing out.
  const skin = (nu, nv, f, rect, bone, shade, flip) => { const pts = [], uvs = [], tri = [], w = nv + 1; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { pts.push(f(i / nu, j / nv)); uvs.push([mixN(rect[0], rect[2], j / nv), mixN(rect[1], rect[3], i / nu)]); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * w + j, b = a + w; if (flip) tri.push(a, a + 1, b, b, a + 1, b + 1); else tri.push(a, b, a + 1, b, b + 1, a + 1); } put(pts, tri, uvs, bone, shade); };
  // A limb: a tube along a line, r(t) = [across, front to back], closed at both ends by running down to nothing.
  const limb = (line, nu, r, rect, bone, shade, nv) => { const cv = new THREE.CatmullRomCurve3(line), F = V(0, 0, 1), m = nv || seg;
    skin(nu, m, (u, v) => { const c = cv.getPoint(u), d = cv.getTangent(u), s = V(0, 0, 0).crossVectors(d, Math.abs(d.z) > 0.9 ? V(0, 1, 0) : F).normalize(), f = V(0, 0, 0).crossVectors(s, d).normalize(), q = r(u), a = v * TAU; return c.addScaledVector(s, Math.cos(a) * q[0]).addScaledVector(f, Math.sin(a) * q[1]); }, rect, bone, shade, false); };
  const egg = (cx, cy, cz, rx, ry, rz, rect, bone, nu, nv, tilt) => { const e = new THREE.Euler(tilt || 0, 0, 0); skin(Math.max(5, nu || k(7)), nv || seg, (u, v) => { const a = u * Math.PI, b = v * TAU; return V(Math.sin(a) * Math.cos(b) * rx, Math.cos(a) * ry, Math.sin(a) * Math.sin(b) * rz).applyEuler(e).add(V(cx, cy, cz)); }, rect, bone, null, true); };
  const box = (w, h, d, x, y, z, rect, bone, rx) => { const g = new THREE.BoxGeometry(w, h, d); if (rx) g.rotateX(rx); g.translate(x, y, z); const p = g.attributes.position, uv = g.attributes.uv, pts = [], uvs = []; for (let i = 0; i < p.count; i++) { pts.push(V(p.getX(i), p.getY(i), p.getZ(i))); uvs.push([mixN(rect[0], rect[2], uv.getX(i)), mixN(rect[3], rect[1], uv.getY(i))]); } put(pts, Array.from(g.index.array), uvs, bone, null, true); g.dispose(); };
  // a rod from a to b: round is how much of each end is a dome (0: cut flat)
  const rod = (a, b, r, rect, bone, round, n) => { const d = V(0, 0, 0).subVectors(b, a), l = d.length(); d.normalize(); const s = V(0, 0, 0).crossVectors(d, Math.abs(d.z) > 0.9 ? V(0, 1, 0) : V(0, 0, 1)).normalize(), f = V(0, 0, 0).crossVectors(s, d), m = n || Math.max(6, seg - 4), D = round ? Math.min(l / 2, l * round / 2) : 0;
    const row = round ? [[0, 0], [D * 0.3, 0.72], [D, 1], [l - D, 1], [l - D * 0.3, 0.72], [l, 0]] : [[0, 0], [0, 1], [l, 1], [l, 0]];
    skin(row.length - 1, m, (u, v) => { const q = row[Math.round(u * (row.length - 1))], k = v * TAU; return a.clone().addScaledVector(d, q[0]).addScaledVector(s, Math.cos(k) * r * q[1]).addScaledVector(f, Math.sin(k) * r * q[1]); }, rect, bone, null, false); };
  const tab = (t, v, i) => { if (v <= t[0][0]) return t[0][i]; for (let j = 1; j < t.length; j++) if (v <= t[j][0]) { const s = (v - t[j - 1][0]) / (t[j][0] - t[j - 1][0]); return mixN(t[j - 1][i], t[j][i], s * s * (3 - 2 * s) * 0.5 + s * 0.5); } return t[t.length - 1][i]; };

  /* Jersey: loose at the hem, broad at the shoulder. Front and back halves each wear their own picture. */
  const B = [[0.865, 0.203, 0.152], [0.93, 0.193, 0.143], [1.03, 0.174, 0.126], [1.16, 0.178, 0.128], [1.3, 0.202, 0.136], [1.39, 0.208, 0.13], [1.45, 0.168, 0.112], [1.49, 0.108, 0.088], [1.53, 0.07, 0.072]];
  const trunk = p => { const t = smooth(0.84, 1.04, p.y); return [ID.hips, ID.torso, t]; };
  const jersey = (u, a) => { const y = mixN(0.865, 1.53, u), rip = (Math.sin(a * 5 + y * 23) * 0.004 + Math.sin(a * 9 - y * 31) * 0.003) * clamp((1.3 - y) * 4, 0, 1); return V((tab(B, y, 1) + rip) * pw(Math.cos(a), 0.9), y, (tab(B, y, 2) + rip) * pw(Math.sin(a), 0.85)); };
  const tint = p => clamp(0.74 + 0.26 * smooth(0.86, 1.0, p.y), 0, 1) * (1 - 0.3 * smooth(1.47, 1.53, p.y));
  skin(k(15), seg, (u, v) => jersey(1 - u, -v * Math.PI), R.front, trunk, tint, false);        // u on the sheet runs from his right side to his left: what a person looking at him reads
  skin(k(15), seg, (u, v) => jersey(1 - u, Math.PI - v * Math.PI), R.back, trunk, tint, false);
  limb([V(0, 1.47, 0.005), V(0, 1.6, 0.0)], 2, () => gym ? [0.052, 0.056] : [0.066, 0.068], gym ? R.shell : R.belt, p => [ID.torso, ID.head, smooth(1.48, 1.56, p.y)], () => 0.8);                                       // the neck guard
  // collar
  limb([V(0, 1.495, 0.004), V(0, 1.535, 0.002)], 2, u => [0.092 - 0.016 * u, 0.088 - 0.012 * u], R.cuff, only('torso'), null);

  /* Trousers: baggy, pulled in at the ankle, with a pad over the knee. */
  const L = [[0, 0.085, 0.1], [0.12, 0.104, 0.116], [0.3, 0.1, 0.112], [0.45, 0.086, 0.094], [0.55, 0.084, 0.09], [0.68, 0.085, 0.096], [0.85, 0.07, 0.08], [0.95, 0.06, 0.068], [1, 0.05, 0.056]];
  limb([V(0, 0.98, 0), V(0, 0.9, 0), V(0, 0.82, 0)], k(5), u => { const q = [0.15, 0.172, 0.13][Math.round(u * 2)], e = u > 0.95 ? 0.4 : 1; return [q * e, 0.112 * e]; }, R.pants, p => [ID.hips, ID.hips, 0], () => 0.72);
  [['L', -1], ['R', 1]].forEach(([n, s]) => {
    const th = ID['thigh' + n], sh = ID['shin' + n], ft = ID['foot' + n];
    const w = p => p.y > 0.78 ? [th, ID.hips, smooth(0.8, 0.94, p.y) * 0.75] : p.y > 0.3 ? [sh, th, smooth(0.43, 0.57, p.y)] : [sh, ft, smooth(0.14, 0.07, p.y) * 0.5];
    limb([V(s * 0.088, 0.93, 0), V(s * 0.096, 0.72, -0.004), V(s * 0.1, 0.5, -0.006), V(s * 0.1, 0.28, 0.012), V(s * 0.1, 0.085, 0.012)], k(20), u => { const f = Math.sin(u * 52 + s) * 0.0045 * smooth(0.35, 0.8, u) + Math.sin(u * 30) * 0.002; return [tab(L, u, 1) + f, tab(L, u, 2) + f]; }, R.pants, w, p => 0.68 + 0.32 * smooth(0.0, 0.1, p.x * s - 0.03 + (p.z < -0.03 ? 0.05 : 0)));
    skin(k(6), k(8), (u, v) => { const a = (v - 0.5) * 2.1, y = mixN(0.6, 0.41, u), c = Math.sin(u * Math.PI), e = Math.pow(c, 0.5) * Math.pow(Math.cos((v - 0.5) * 2.9), 0.5); return V(s * 0.1 + Math.sin(a) * -0.088, y, -0.006 - Math.cos(a) * (0.082 + 0.03 * e)); }, R.pad, w, null, false);      // knee pad
    // shoe: a rounded toe, a heel, a sole in the second colour
    const Sh = [[0, 0.001, 0.02], [0.03, 0.032, 0.075], [0.08, 0.038, 0.1], [0.3, 0.042, 0.105], [0.5, 0.045, 0.08], [0.8, 0.05, 0.058], [0.93, 0.042, 0.048], [0.98, 0.026, 0.034], [1, 0.001, 0.004]], foot = only('foot' + n), fz = u => mixN(0.088, -0.2, u);
    skin(k(14), k(10), (u0, v) => { const u = 0.5 - 0.5 * Math.cos(u0 * Math.PI), a = v * Math.PI, h = tab(Sh, u, 2), b = tab(Sh, u, 1); return V(s * (0.1 + 0.012 * u) + Math.cos(a) * b, 0.028 + Math.pow(Math.sin(a), 0.7) * h, fz(u)); }, R.shoe, foot, null, false);
    skin(k(14), 4, (u0, v) => { const u = 0.5 - 0.5 * Math.cos(u0 * Math.PI), b = tab(Sh, u, 1) + 0.006, q = [[-1, 0.034], [-1, 0], [0, 0], [1, 0], [1, 0.034]][Math.round(v * 4)]; return V(s * (0.1 + 0.012 * u) + q[0] * b, q[1] + 0.012 * smooth(0.75, 1, u), fz(u) + (u === 1 ? -0.004 : 0)); }, R.sole, foot, null, false);
  });

  /* Arms: both hands on the marker. The sleeve starts inside the shoulder and follows the joint. */
  const GX = 0.1, GY = 1.415, arms = only(pose ? 'torso' : 'arms'), aw = pose ? only('torso') : p => { const t = smooth(0.02, -0.16, p.z) * 0.6 + smooth(1.43, 1.26, p.y) * 0.5; return [ID.torso, ID.arms, clamp(t, 0, 1)]; };
  const A = [[0, 0.045, 0.045], [0.1, 0.076, 0.082], [0.3, 0.068, 0.074], [0.5, 0.058, 0.064], [0.58, 0.056, 0.062], [0.8, 0.045, 0.048], [0.95, 0.036, 0.038], [1, 0.03, 0.032]];
  const arm = line => { limb(line, k(18), u => { const f = Math.sin(u * 44) * 0.004 * smooth(0.25, 0.6, u) + Math.sin(u * 27) * 0.002; return [tab(A, u, 1) + f, tab(A, u, 2) + f]; }, R.sleeve, aw, p => 0.78 + 0.22 * smooth(1.2, 1.36, p.y));
    const e = line[line.length - 1], q = line[line.length - 2], d = V(0, 0, 0).subVectors(e, q).normalize(); rod(e.clone().addScaledVector(d, -0.045), e.clone().addScaledVector(d, 0.006), 0.041, R.cuff, arms, 0, seg); };
  const hr = V(GX + 0.012, GY - 0.115, -0.235), hl = V(GX - 0.02, GY - 0.1, -0.4);
  if (gym) { const up = gym === 'rack'; [1, -1].forEach(s => { const line = up ? [V(s * 0.155, 1.405, 0), V(s * 0.225, 1.345, -0.05), V(s * 0.285, 1.25, -0.15), V(s * 0.285, 1.33, -0.19), V(s * 0.272, 1.415, -0.18)] : [V(s * 0.155, 1.405, 0), V(s * 0.218, 1.32, 0), V(s * 0.24, 1.14, 0), V(s * 0.246, 1.0, -0.03), V(s * 0.246, 0.88, -0.055)];
      const wt = p => [ID.torso, ID.arms, up ? smooth(-0.02, -0.13, p.z) : smooth(1.42, 1.27, p.y)]; limb(line, k(18), u => { const f = Math.sin(u * 44) * 0.003 * smooth(0.25, 0.6, u); return [tab(A, u, 1) + f, tab(A, u, 2) + f]; }, R.sleeve, wt, p => 0.78 + 0.22 * smooth(1.2, 1.36, p.y));
      const e = line[4]; egg(e.x, e.y + (up ? 0.03 : -0.035), e.z, 0.036, 0.05, 0.042, R.glove, arms, k(6), 8); for (let i = 0; i < 4; i++) { const x = e.x + (i - 1.5) * 0.019; if (up) rod(V(x, e.y + 0.05, e.z - 0.03), V(x, e.y + 0.03, e.z - 0.05), 0.011, R.glove, arms, 0.4, 6); else rod(V(x, e.y - 0.06, e.z - 0.03), V(x, e.y - 0.095, e.z - 0.012), 0.011, R.glove, arms, 0.4, 6); } }); }
  if (!v) {
  arm([V(0.155, 1.405, 0.0), V(0.225, 1.33, -0.02), V(0.268, 1.19, -0.075), V(0.215, 1.215, -0.15), V(GX + 0.045, GY - 0.13, -0.2)]);
  arm([V(-0.155, 1.405, 0.0), V(-0.215, 1.32, -0.05), V(-0.2, 1.2, -0.165), V(-0.1, 1.215, -0.28), V(GX - 0.06, GY - 0.125, -0.36)]);
  }
  // gloves: a palm, curled fingers round the grip, a thumb
  const hand = (h, s) => { egg(h.x + s * 0.014, h.y, h.z + 0.012, 0.034, 0.048, 0.04, R.glove, arms, k(6), 8); for (let i = 0; i < (fine ? 4 : 2); i++) { const y = h.y + 0.032 - i * (fine ? 0.02 : 0.036); rod(V(h.x + s * 0.03, y, h.z - 0.022), V(h.x - s * 0.03, y - 0.002, h.z - 0.034), fine ? 0.0105 : 0.018, R.glove, arms, 0.35, 6); } rod(V(h.x - s * 0.012, h.y + 0.03, h.z + 0.03), V(h.x - s * 0.03, h.y + 0.036, h.z - 0.014), 0.011, R.glove, arms, 0.4, 6); };
  if (pose) {
    const UP = [[0.155, 1.405, 0], [0.25, 1.49, -0.03], [0.315, 1.67, -0.06], [0.25, 1.86, -0.1], [0.175, 2.0, -0.12]], FIST = [[0.155, 1.405, 0], [0.25, 1.5, -0.02], [0.335, 1.67, -0.05], [0.345, 1.85, -0.07], [0.33, 2.02, -0.08]];
    const LOW = [[0.155, 1.405, 0], [0.225, 1.3, 0.005], [0.258, 1.13, 0], [0.256, 0.98, -0.035], [0.24, 0.85, -0.07]], HIP = [[0.155, 1.405, 0], [0.25, 1.31, 0.02], [0.37, 1.15, 0.05], [0.3, 1.07, -0.02], [0.215, 1.0, -0.085]];
    const side = { lift: [UP, UP], cheer: [FIST, LOW], cheerL: [LOW, FIST], down: [LOW, LOW], hips: [HIP, HIP] }[pose];
    side.forEach((l, i) => { const s = i ? -1 : 1, q = l.map(p => V(p[0] * s, p[1], p[2])), e = q[4], d = V(0, 0, 0).subVectors(e, q[3]).normalize(); arm(q); hand(e.clone().addScaledVector(d, 0.035), s); });
  } else if (!gym) { hand(hr, 1); hand(hl, -1); }

  /* The marker, held up to the mask: body, barrel, feed neck, loader, grip, regulator, tank into the shoulder. */
  if (!v) {
  box(0.034, 0.062, 0.25, GX, GY, -0.31, R.metal, arms); box(0.036, 0.014, 0.22, GX, GY + 0.036, -0.31, R.accent, arms); box(0.03, 0.03, 0.15, GX, GY - 0.045, -0.27, R.metal, arms);
  rod(V(GX, GY + 0.008, -0.43), V(GX, GY + 0.008, -0.76), 0.0125, R.metal, arms); rod(V(GX, GY + 0.008, -0.68), V(GX, GY + 0.008, -0.79), 0.0165, R.metal, arms); rod(V(GX, GY + 0.008, -0.44), V(GX, GY + 0.008, -0.47), 0.0185, R.accent, arms);
  rod(V(GX, GY + 0.03, -0.31), V(GX, GY + 0.085, -0.31), 0.018, R.metal, arms);
  egg(GX, GY + 0.122, -0.285, 0.047, 0.048, 0.088, R.metal, arms, k(8), seg, 0.08); egg(GX, GY + 0.15, -0.28, 0.038, 0.026, 0.066, R.accent, arms, k(5), seg, 0.08);
  box(0.028, 0.11, 0.04, GX, GY - 0.11, -0.232, R.metal, arms, -0.2); rod(V(GX, GY - 0.04, -0.4), V(GX, GY - 0.155, -0.4), 0.016, R.metal, arms); box(0.008, 0.008, 0.07, GX, GY - 0.095, -0.28, R.metal, arms);
  rod(V(GX, GY - 0.15, -0.215), V(GX + 0.012, GY - 0.11, -0.16), 0.016, R.metal, arms); rod(V(GX + 0.008, GY - 0.13, -0.19), V(GX + 0.035, GY - 0.045, 0.035), 0.044, R.belt, arms, 0.3, seg);
  }

  /* Head: a cloth wrap, and a full mask with the glass standing proud of it, a peak and ear covers. */
  const hd = only('head'), HY = 1.645;
  if (gym) {   // a bare head: skin, hair, ears, nose, brow and eyes
    skin(k(14), seg + 4, (u, v) => { const a = u * Math.PI, b = v * TAU, y = Math.cos(a), low = clamp(-y, 0, 1), front = Math.max(0, -Math.sin(b)); return V(Math.sin(a) * Math.cos(b) * (0.08 - 0.018 * low), HY + y * 0.118, 0.004 + Math.sin(a) * Math.sin(b) * (0.098 - 0.012 * low * (1 - front)) ); }, R.shell, hd, p => 1 - 0.18 * smooth(HY - 0.05, HY - 0.12, p.y), true);
    skin(k(9), seg + 4, (u, v) => { const b = v * TAU, front = Math.max(0, -Math.sin(b)), a = u * Math.PI * (0.62 - 0.33 * Math.pow(front, 0.6)); return V(Math.sin(a) * Math.cos(b) * 0.087, HY + 0.004 + Math.cos(a) * 0.124, 0.008 + Math.sin(a) * Math.sin(b) * 0.104); }, R.lens, hd, null, true);
    egg(0, HY - 0.016, -0.096, 0.012, 0.024, 0.017, R.shell, hd, 6, 8, 0.25); [-1, 1].forEach(s => { egg(s * 0.081, HY - 0.008, 0.012, 0.012, 0.028, 0.018, R.shell, hd, 6, 8); egg(s * 0.031, HY + 0.012, -0.084, 0.012, 0.0075, 0.008, R.belt, hd, 5, 8); box(0.032, 0.008, 0.012, s * 0.032, HY + 0.034, -0.088, R.lens, hd); }); box(0.036, 0.006, 0.01, 0, HY - 0.06, -0.083, R.belt, hd); }
  else { egg(0, HY + 0.012, 0.012, 0.087, 0.112, 0.106, R.wrap, hd, k(10), seg);
  egg(0.0, HY - 0.012, 0.122, 0.02, 0.022, 0.016, R.wrap, hd, 4, 6); [-1, 1].forEach(s => rod(V(s * 0.006, HY - 0.02, 0.124), V(s * 0.03, HY - 0.12, 0.138), 0.011, R.wrap, hd, 0.3, 5));        // the knot and its two tails
  const face = (a, y) => { const t = clamp((HY + 0.06 - y) / 0.2, 0, 1), jaw = Math.pow(Math.max(0, Math.cos(a)), 2.2); return V(-Math.sin(a) * (0.1 - 0.03 * t * t), y, -Math.cos(a) * (0.104 - 0.012 * t) - jaw * (0.022 + 0.028 * Math.sin(t * 2.6)) + 0.006); };
  skin(k(9), k(18), (u, v) => { const a = (v - 0.5) * 3.7, e = Math.abs(v - 0.5) * 2; return face(a, mixN(HY + 0.064, HY - 0.135 + 0.075 * Math.pow(e, 2.2), u)); }, R.shell, hd, p => 1 - 0.3 * smooth(HY - 0.06, HY - 0.14, p.y), false);
  skin(k(6), k(14), (u, v) => { const a = (v - 0.5) * 2.5, e = Math.abs(v - 0.5) * 2, y0 = HY + 0.056 - 0.012 * e * e, y1 = HY - 0.028 + 0.02 * Math.pow(e, 3), y = mixN(y0, y1, u), q = face(a, y), b = Math.pow(Math.sin(Math.PI * clamp(u, 0.0, 1)), 0.5) * Math.pow(Math.max(0, 1 - Math.pow(e, 6)), 0.5); q.x += -Math.sin(a) * (0.003 + 0.011 * b); q.z -= Math.cos(a) * (0.003 + 0.011 * b); return q; }, R.lens, hd, null, false);
  [[0, false], [0.004, true]].forEach(([dy, fl]) => skin(k(4), k(12), (u, v) => { const a = (v - 0.5) * 2.3, q = face(a, HY + 0.064), c = Math.cos(a); return V(q.x * (1 + 0.1 * u), HY + 0.068 + dy + 0.01 * (1 - u) - 0.006 * u - 0.012 * Math.abs(Math.sin(a)), q.z - u * 0.06 * c); }, R.belt, hd, null, fl));      // the peak, seen from above and below
  [-1, 1].forEach(s => egg(s * 0.09, HY - 0.012, 0.022, 0.018, 0.046, 0.038, R.belt, hd, k(6), 8));
  limb([V(0, HY + 0.026, 0.012), V(0, HY - 0.004, 0.012)], 2, () => [0.0915, 0.111], R.belt, hd, null); }       // the strap

  /* Pods on the belt, under his number. */
  skin(1, seg * 2, (u, v) => { const a = v * TAU, q = jersey((mixN(0.968, 0.925, u) - 0.865) / 0.665, a); q.x += Math.cos(a) * 0.007; q.z += Math.sin(a) * 0.007; return q; }, R.belt, trunk, null, true);
  if (!gym) [-0.105, -0.035, 0.035, 0.105].forEach(x => { const z = 0.176 - Math.abs(x) * 0.28, l = x * 0.16; rod(V(x - l, 0.88, z), V(x + l, 1.055, z + 0.008), 0.03, R.pod, only('hips'), 0.22, fine ? 10 : 7); });

  const g = new THREE.BufferGeometry(), at = (n, a, s) => g.setAttribute(n, new THREE.BufferAttribute(a, s));
  at('position', new Float32Array(P), 3); at('normal', new Float32Array(N), 3); at('uv', new Float32Array(U), 2); at('color', new Float32Array(C), 3); at('skinIndex', new Uint16Array(SI), 4); at('skinWeight', new Float32Array(SW), 4); g.setIndex(IX);
  return (SHAPE[memo] = g);
}

/* ---- Poses: how far each joint is turned. Lean and look are forward and back, legs are forward swing and knee bend. ---- */
const ZERO = () => ({ lean: 0, head: 0, arms: 0, tL: 0, sL: 0, tR: 0, sR: 0, wide: 0, twist: 0, up: 0 }), KEYS = Object.keys(ZERO());
const AIM = Object.assign(ZERO(), { lean: -0.17, head: 0.1, arms: 0.17, tL: 0.5, sL: -0.62, tR: -0.06, sR: -0.5, wide: 0.11, twist: 0.1 });
const OUTP = Object.assign(ZERO(), { lean: -0.02, head: -0.25, arms: 1.2, tL: 0.12, sL: -0.14, tR: -0.04, sR: -0.1, wide: 0.06 });
const RUNP = ZERO();
function running(ph, hard) {   // ph goes round once for every two steps
  const q = RUNP, leg = (a, t, s) => { const c = Math.sin(a); q[t] = 0.18 + c * 0.78 * hard; q[s] = -(0.28 + 1.15 * hard * Math.pow(Math.max(0, Math.sin(a + 1.75 - Math.PI * 0.5 + 0.4)), 1.4) * (Math.cos(a) > -0.35 ? 1 : 0.35)); };
  leg(ph, 'tL', 'sL'); leg(ph + Math.PI, 'tR', 'sR'); q.lean = -0.3 * hard; q.head = 0.24 * hard; q.arms = -0.28 + 0.06 * Math.sin(ph * 2); q.wide = 0.02; q.twist = 0.16 * Math.sin(ph); q.up = 0.045 * hard * Math.abs(Math.cos(ph)); return q;
}

/* One player. o: { chest, num, name, metal (the marker's colour, if it is not the usual grey) }. level: 2, 1 or 0, as in shape(). Returns the mesh, its material and sheet, and
   pose(dt, { speed, out, t, lean, steady }): metres a second, seconds since he was tagged, the game clock, how far he is leaning out. */
function build(kit, o, level) {
  const geo = shape(level, o.gym ? 'gym' + o.gym : o.arms), tex = sheet(kit, o, level === 2 ? 512 : 256), mat = new THREE.MeshLambertMaterial({ map: tex, vertexColors: true });
  const b = {}, list = NAMES.map(n => { const q = new THREE.Bone(), j = J[n], up = j[3] ? J[j[3]] : null; q.name = n; q.position.set(j[0] - (up ? up[0] : 0), j[1] - (up ? up[1] : 0), j[2] - (up ? up[2] : 0)); b[n] = q; if (up) b[j[3]].add(q); return q; });
  const body = new THREE.SkinnedMesh(geo, mat); body.receiveShadow = true; body.add(b.hips); body.updateMatrixWorld(true); const sk = new THREE.Skeleton(list); body.bind(sk); body.boundingSphere = new THREE.Sphere(V(0, 0.95, 0), 1.35);
  const now = ZERO(); let ph = Math.random() * TAU, run = 0, spd = 0;
  const apply = () => {
    const q = now, reach = (t, s) => 0.4 * Math.cos(t) + 0.41 * Math.cos(t + s) + 0.09;
    b.hips.position.y = Math.max(reach(q.tL, q.sL), reach(q.tR, q.sR)) * Math.cos(q.wide) + 0.02 + q.up;       // he stands on his lower foot
    b.torso.rotation.set(q.lean, q.twist * 0.6, 0); b.head.rotation.set(q.head, -q.twist * 0.6, 0); b.arms.rotation.set(q.arms, -q.twist * 0.6, 0);
    b.thighL.rotation.set(q.tL, 0, -q.wide); b.shinL.rotation.x = q.sL; b.thighR.rotation.set(q.tR, 0, q.wide); b.shinR.rotation.x = q.sR;
    const flat = 1 - 0.55 * run; b.footL.rotation.x = -(q.tL + q.sL) * flat; b.footR.rotation.x = -(q.tR + q.sR) * flat;
  };
  const pose = (dt, s) => {
    const sp = s.speed || 0, out = s.out || 0; spd += (sp - spd) * Math.min(1, dt * 8); run += ((sp > 0.6 && !out ? 1 : 0) - run) * Math.min(1, dt * 9); ph = (ph + dt * clamp(spd, 1.5, 8) * 2.7) % TAU;
    const r = running(ph, clamp(0.55 + spd * 0.09, 0.55, 1)), up = out ? smooth(0, 0.45, out) : 0;
    KEYS.forEach(k => { now[k] = mixN(mixN(AIM[k], r[k], run), OUTP[k], up); });
    if (!out) { const br = Math.sin((s.t || 0) * 2.1) * 0.012 * (1 - run); now.lean += br; now.arms -= br * 0.6; }
    apply(); const l = clamp(s.lean || 0, -1, 1) * (1 - up); b.torso.rotation.z = -l * 0.3; b.head.rotation.z = l * 0.16; b.hips.rotation.z = 0;
  };
  const reset = () => { run = 0; spd = 0; pose(0, { speed: 0, out: 0, t: 0 }); };
  reset();
  return { body, mat, tex, pose, reset, setLevel(l) { body.geometry = shape(l, o.gym ? 'gym' + o.gym : o.arms); }, bones: b,
    still(q) { KEYS.forEach(k => { now[k] = (q && q[k]) || 0; }); run = 0; apply(); body.updateMatrixWorld(true); },
    /* Any pose at all, for the rooms: the same numbers as AIM and OUTP, and hz, hy to move his hips (his feet stay where they are without them). */
    set(q) { KEYS.forEach(k => { now[k] = q[k] || 0; }); apply(); b.hips.position.z = q.hz != null ? q.hz : q.plant ? 0.4 * Math.sin((now.tL + now.tR) / 2) + 0.41 * Math.sin((now.tL + now.sL + now.tR + now.sR) / 2) : 0; if (q.hy != null) b.hips.position.y = q.hy; }, dispose() { mat.dispose(); tex.dispose(); sk.dispose(); } };   // the shape is shared, so it stays
}
return { build };
}
