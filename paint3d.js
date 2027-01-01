/* Painting tools shared by the redone maps (warehouse3d.js, west3d.js): pictures painted in code when a map is first
   opened, full colour, mostly laid once over a whole face. Nothing is downloaded or copied. */
export function makePaint(THREE, KIT) {
if (KIT.paint) return KIT.paint;
const { TEX, MAT, mat, bx, part } = KIT;
const rng = s => { let a = (s * 7919 + 13) % 2147483647 || 1; return () => (a = (a * 16807) % 2147483647) / 2147483647; };
const rgb = (c, k) => { const f = v => Math.max(0, Math.min(255, Math.round(v * k))); return 'rgb(' + f(c >> 16 & 255) + ',' + f(c >> 8 & 255) + ',' + f(c & 255) + ')'; };
/* ---- Painting tools ---- */
// Soft cloudy noise that tiles, used over every surface at two sizes so nothing is one flat colour.
let cloud = null;
function clouds() {
  if (cloud) return cloud; const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d'), im = g.createImageData(S, S), v = new Float32Array(S * S), r = rng(41);
  [[4, 0.5], [8, 0.26], [16, 0.14], [64, 0.1]].forEach(([n, a]) => { const q = Array.from({ length: n * n }, r), s = S / n; for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const i = x / s | 0, j = y / s | 0; let u = x / s - i, w = y / s - j; u = u * u * (3 - 2 * u); w = w * w * (3 - 2 * w); const A = (p, o) => q[(o % n) * n + p % n]; v[y * S + x] += a * ((A(i, j) * (1 - u) + A(i + 1, j) * u) * (1 - w) + (A(i, j + 1) * (1 - u) + A(i + 1, j + 1) * u) * w); } });
  for (let i = 0; i < S * S; i++) { const k = Math.max(0, Math.min(255, (v[i] - 0.5) * 420 + 128)); im.data[i * 4] = im.data[i * 4 + 1] = im.data[i * 4 + 2] = k; im.data[i * 4 + 3] = 255; }
  g.putImageData(im, 0, 0); return (cloud = c);
}
const grime = (g, x, y, w, h, a, scale) => { g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.globalCompositeOperation = 'overlay'; g.globalAlpha = a; const s = 256 * (scale || 1); for (let j = y; j < y + h; j += s) for (let i = x; i < x + w; i += s) g.drawImage(clouds(), i, j, s, s); g.restore(); };
const fade = (g, x, y, w, h, c0, c1) => { const k = g.createLinearGradient(0, y, 0, y + h); k.addColorStop(0, c0); k.addColorStop(1, c1); g.fillStyle = k; g.fillRect(x, y, w, h); };
const line = (g, x0, y0, x1, y1, w, c) => { g.strokeStyle = c; g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
const specks = (g, x, y, w, h, n, r, a) => { for (let i = 0; i < n; i++) { g.fillStyle = r() < 0.55 ? 'rgba(0,0,0,' + a * r() + ')' : 'rgba(255,255,255,' + a * 0.8 * r() + ')'; const s = 1 + r() * 1.6; g.fillRect(x + r() * w, y + r() * h, s, s); } };
// One sawn board: its own shade, grain along it, a knot now and then, a lit edge and a dark one, nails at the ends.
function board(g, x, y, w, h, c, r, nails) {
  const up = h > w, len = up ? h : w, wid = up ? w : h; g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.fillStyle = rgb(c, 0.86 + r() * 0.24); g.fillRect(x, y, w, h);
  const kn = r() < 0.5 ? [r() * len, wid * (0.25 + r() * 0.5), 3 + r() * wid * 0.09] : null;
  for (let i = 0; i < wid * 0.55; i++) { const o = r() * wid, a = 0.05 + r() * 0.17; g.strokeStyle = r() < 0.72 ? 'rgba(58,32,10,' + a + ')' : 'rgba(255,232,190,' + a + ')'; g.lineWidth = 0.6 + r() * 1.3; g.beginPath(); const s0 = r() * len * 0.5, s1 = s0 + len * (0.3 + r() * 0.7);
    for (let t = s0, k = 0; k <= 9; k++, t += (s1 - s0) / 9) { let q = o + Math.sin(t * 0.013 + o) * 1.6; if (kn) { const d = Math.abs(t - kn[0]) / 30; if (d < 1) q += Math.sign(o - kn[1] || 1) * kn[2] * (1 - d) * (1 - d); } if (up) g[k ? 'lineTo' : 'moveTo'](x + q, y + t); else g[k ? 'lineTo' : 'moveTo'](x + t, y + q); } g.stroke(); }
  if (kn) { g.fillStyle = 'rgba(62,34,14,.75)'; g.beginPath(); g.ellipse(up ? x + kn[1] : x + kn[0], up ? y + kn[0] : y + kn[1], up ? kn[2] * 0.7 : kn[2], up ? kn[2] : kn[2] * 0.7, 0, 0, 7); g.fill(); }
  g.fillStyle = 'rgba(255,240,210,.28)'; g.fillRect(x, y, up ? 2 : w, up ? h : 2); g.fillStyle = 'rgba(20,10,2,.55)'; if (up) g.fillRect(x + w - 3, y, 3, h); else g.fillRect(x, y + h - 3, w, 3);
  if (nails) [0.022, 0.978].forEach(a => [0.28, 0.72].forEach(b => { const nx = up ? x + w * b : x + w * a, ny = up ? y + h * a : y + h * b; g.fillStyle = 'rgba(30,26,22,.85)'; g.beginPath(); g.arc(nx, ny, 2.6, 0, 7); g.fill(); g.fillStyle = 'rgba(70,40,20,.25)'; g.fillRect(nx - 1.5, ny, 3, 14); })); g.restore();
}
function pic(name, w, h, draw, o) {
  const k = 'wh:' + name; if (MAT[k]) return MAT[k]; o = o || {}; const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); draw(g, rng(name.length * 31 + name.charCodeAt(0) + name.charCodeAt(name.length - 1) * 7), w, h);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; if (o.tile) t.wrapS = t.wrapT = THREE.RepeatWrapping; TEX[k] = t;
  return (MAT[k] = o.soft ? new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1, blending: o.add ? THREE.AdditiveBlending : THREE.NormalBlending, fog: !o.add }) : new THREE.MeshLambertMaterial({ map: t }));
}
const steel = (g, x, y, w, h, c, r, pitch) => { for (let i = x; i < x + w; i += pitch) { [[0, 0.3, 1.05], [0.3, 0.16, 0.66], [0.46, 0.34, 0.86], [0.8, 0.2, 1.22]].forEach(b => { g.fillStyle = rgb(c, b[2]); g.fillRect(i + b[0] * pitch, y, b[1] * pitch + 1, h); }); } };
const rust = (g, x, y, w, h, n, r) => { for (let i = 0; i < n; i++) { const a = x + r() * w, b = y + (r() < 0.6 ? 0 : r() * h * 0.7), l = h * (0.05 + r() * 0.3), q = 1.5 + r() * 5, k = g.createLinearGradient(0, b, 0, b + l); k.addColorStop(0, 'rgba(112,52,20,.6)'); k.addColorStop(1, 'rgba(112,52,20,0)'); g.fillStyle = k; g.fillRect(a, b, q, l); } for (let i = 0; i < n; i++) { g.fillStyle = 'rgba(' + (96 + r() * 40 | 0) + ',48,20,' + (0.25 + r() * 0.5) + ')'; g.beginPath(); g.ellipse(x + r() * w, y + h * (r() < 0.6 ? 0.9 + r() * 0.1 : r()), 2 + r() * 7, 1 + r() * 4, r() * 3, 0, 7); g.fill(); } };
// one flat face with its own piece of a picture: u0, v0, u1, v1 from the bottom left
function face(g, w, h, m, x, y, z, ry, rx, a) { const geo = new THREE.PlaneGeometry(w, h); if (a) { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, a[0] + uv.getX(i) * (a[2] - a[0]), a[1] + uv.getY(i) * (a[3] - a[1])); } if (rx) geo.rotateX(rx); if (ry) geo.rotateY(ry); return part(g, geo, m, x, y, z); }
const cell = (n, k) => { const s = 1 / n, x = k % n, y = k / n | 0, e = 0.0015; return [x * s + e, 1 - (y + 1) * s + e, (x + 1) * s - e, 1 - y * s - e]; };
// an upright: the grain runs up it, not round it
const upright = (g, w, h, d, m, x, y, z) => { const o = bx(g, w, h, d, m, x, y, z), uv = o.geometry.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getY(i) + x, uv.getX(i) + z); return o; };
const plank = () => { const m = pic('plank', 256, 256, (g, r) => { board(g, -6, -6, 268, 268, 0xa97f4b, r); grime(g, 0, 0, 256, 256, 0.3, 1); }, { tile: 1 }); m.userData.T = 1; return m; };
const old = () => { const m = pic('pallet', 256, 256, (g, r) => { for (let i = 0; i < 4; i++) board(g, 0, i * 64, 256, 64, 0x9d8a6c, r, true); grime(g, 0, 0, 256, 256, 0.5, 1); }, { tile: 1 }); m.userData.T = 1; return m; };
const shadeP = () => pic('shade', 64, 64, (g, r, S) => { const im = g.createImageData(S, S); for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) { const a = Math.min(1, 2 * Math.min(x, S - 1 - x) / (S - 1)), b = Math.min(1, 2 * Math.min(y, S - 1 - y) / (S - 1)), d = Math.max(0, 1 - Math.hypot(1 - a, 1 - b)); im.data[(y * S + x) * 4 + 3] = 165 * d * d * (3 - 2 * d); } g.putImageData(im, 0, 0); }, { soft: 1 });
// flat quads on the ground, gathered into one piece: add(x0, x1, z0, z1, u0, u1, v0, v1), then lay them with one picture
function quads() { const P = [], U = [], I = []; return {
  add(x0, x1, z0, z1, u0, u1, v0, v1) { const n = P.length / 3; P.push(x0, 0, z0, x1, 0, z0, x1, 0, z1, x0, 0, z1); U.push(u0, v0, u1, v0, u1, v1, u0, v1); I.push(n, n + 2, n + 1, n, n + 3, n + 2); },
  lay(g, m, y) { const geo = new THREE.BufferGeometry(), N = new Float32Array(P.length); for (let i = 1; i < N.length; i += 3) N[i] = 1; geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(N, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(U, 2)); geo.setIndex(I); const o = new THREE.Mesh(geo, m); o.position.y = y; o.renderOrder = 1; g.add(o); return o; } }; }
// the soft dark where each piece of cover meets the ground; room: half width and half length of four walls, if there are any
function shadows(g, COL, room) { const q = quads(), e = 0.7, t = [0, 0.5, 0.5, 1];
  COL.forEach(c => { const xs = [c.x - c.hx - e, c.x - c.hx + 0.25, c.x + c.hx - 0.25, c.x + c.hx + e], zs = [c.z - c.hz - e, c.z - c.hz + 0.25, c.z + c.hz - 0.25, c.z + c.hz + e]; for (let i = 0; i < 3; i++) for (let k = 0; k < 3; k++) q.add(xs[i], xs[i + 1], zs[k], zs[k + 1], t[i], t[i + 1], t[k], t[k + 1]); });
  if (room) { const [X, Z] = room, w = 1.3; q.add(-X, -X + w, -Z, Z, 0.5, 0, 0.5, 0.5); q.add(X - w, X, -Z, Z, 0, 0.5, 0.5, 0.5); q.add(-X, X, -Z, -Z + w, 0.5, 0.5, 0.5, 0); q.add(-X, X, Z - w, Z, 0.5, 0.5, 0, 0.5); }
  q.lay(g, shadeP(), 0.018); }
return (KIT.paint = { rng, rgb, clouds, grime, fade, line, specks, board, pic, steel, rust, face, cell, upright, plank, old, shadows, quads });
}
