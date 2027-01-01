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
const tile = (name, w, h, T, draw) => { const m = pic(name, w, h, draw, { tile: 1 }); m.userData.T = T; return m; };
const cloudP = () => pic('skyclouds', 1024, 256, (g, r, w, h) => { for (let n = 0; n < 9; n++) { const cx = (n + r() * 0.7) * w / 9, cy0 = 70 + r() * 120, L = 46 + r() * 70; for (let i = 0; i < 60; i++) { const t = (r() + r() - 1), x = cx + t * L, y = cy0 - Math.pow(r(), 2) * (1 - t * t) * 30, q = 7 + (1 - Math.abs(t)) * 18 * r() + 4; [x - w, x, x + w].forEach(X => { const k = g.createRadialGradient(X, y, 0, X, y, q); k.addColorStop(0, 'rgba(255,253,248,.24)'); k.addColorStop(1, 'rgba(255,253,248,0)'); g.fillStyle = k; g.fillRect(X - q, y - q, 2 * q, 2 * q); }); } } }, { soft: 1, tile: 1 });
// a ring of soft cloud round the sky
function skyClouds(g) { const geo = new THREE.CylinderGeometry(250, 262, 130, 32, 1, true), m = new THREE.Mesh(geo, cloudP()); m.material.side = THREE.BackSide; m.material.fog = false; m.material.map.repeat.set(2, 1); m.position.y = 92; m.renderOrder = -1; g.add(m); }
// the same ground carried on to the horizon (m tiles every eight metres, as the field's own ground does)
function farGround(g, m) { const far = new THREE.PlaneGeometry(900, 900), fu = far.attributes.uv; for (let i = 0; i < fu.count; i++) fu.setXY(i, fu.getX(i) * 112, fu.getY(i) * 112); far.rotateX(-Math.PI / 2); part(g, far, m, 0, -0.04, 0).castShadow = false; }
// flat-sided solids. T is a list of points, three to a triangle; the picture is laid on by whichever way each side faces
function solid(g, T, m, x, y, z) { const geo = new THREE.BufferGeometry(), N = T.length / 3, u = new Float32Array(N * 2), k = (m.userData && m.userData.T) || 1; geo.setAttribute('position', new THREE.Float32BufferAttribute(T, 3)); geo.computeVertexNormals(); const n = geo.attributes.normal; for (let i = 0; i < N; i++) { const a = Math.abs(n.getX(i)), b = Math.abs(n.getY(i)), c = Math.abs(n.getZ(i)), px = T[i * 3] + x, py = T[i * 3 + 1] + y, pz = T[i * 3 + 2] + z; if (b > a && b > c) { u[i * 2] = px / k; u[i * 2 + 1] = pz / k; } else if (a > c) { u[i * 2] = pz / k; u[i * 2 + 1] = py / k; } else { u[i * 2] = px / k; u[i * 2 + 1] = py / k; } } geo.setAttribute('uv', new THREE.BufferAttribute(u, 2)); return part(g, geo, m, x, y, z); }
// a side view, [x, y] points in order, drawn out to hz each way
function extrude(g, pts, hz, m, x, y, z) { let a = 0; pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; a += p[0] * q[1] - q[0] * p[1]; }); if (a < 0) pts = pts.slice().reverse(); const T = [], tri = (...v) => v.forEach(p => T.push(p[0], p[1], p[2])); pts.forEach((p, i) => { const q = pts[(i + 1) % pts.length]; tri([...p, -hz], [...q, -hz], [...q, hz]); tri([...p, -hz], [...q, hz], [...p, hz]); }); THREE.ShapeUtils.triangulateShape(pts.map(p => new THREE.Vector2(p[0], p[1])), []).forEach(f => { const [A, B, C] = f.map(i => pts[i]); tri([...A, hz], [...B, hz], [...C, hz]); tri([...A, -hz], [...C, -hz], [...B, -hz]); }); return solid(g, T, m, x || 0, y || 0, z || 0); }
// a plan, [x, z] points round a bulging outline, standing h high and drawn in to k of its size at the top
function loft(g, pts, h, k, m, x, y, z, shift) { const T = [], n = pts.length, top = pts.map(p => [p[0] * k + (shift || 0), h, p[1] * k]), bot = pts.map(p => [p[0], 0, p[1]]), tri = (a, b, c) => { const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2], nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx, d = nx * (a[0] + b[0] + c[0]) / 3 + ny * ((a[1] + b[1] + c[1]) / 3 - h / 2) + nz * (a[2] + b[2] + c[2]) / 3; (d < 0 ? [a, c, b] : [a, b, c]).forEach(p => T.push(...p)); }; for (let i = 0; i < n; i++) { const j = (i + 1) % n; tri(bot[i], bot[j], top[j]); tri(bot[i], top[j], top[i]); if (i > 0 && i < n - 1) tri(top[0], top[i], top[i + 1]); } return solid(g, T, m, x, y, z); }
// things cut out of a picture, stood up and crossed: grass, sage. m: picture, a: which piece of it
function tuft(g, m, x, z, h, w, a, turn) { [0, Math.PI / 2].forEach(t => { const o = face(g, w, h, m, x, h / 2 - 0.02, z, turn + t, 0, a); o.castShadow = o.receiveShadow = false; }); }
const cutout = (name, w, h, draw, tint) => { const k = 'cut:' + name; return MAT[k] || (MAT[k] = new THREE.MeshBasicMaterial({ map: pic(name, w, h, draw, { tile: 1 }).map, color: tint || 0xffffff, alphaTest: 0.42, side: THREE.DoubleSide })); };
/* Fire and smoke that move. Every flame, glow, spark and plume on a map is one flat card that turns to face you, and all of
   them are drawn in a single go; the picture on each is worked out by the graphics chip from drifting noise. Looks only:
   nothing burns anyone. add(kind, x, y, z, wide, high): y is the foot. kinds: 0 smoke, 1 glow in the air, 2 glow on the
   ground, 3 flame, 4 sparks. */
function fires() { const A = []; let m = null; return {
  add(kind, x, y, z, w, h) { A.push([kind, x, y, z, w, h == null ? w : h, (A.length * 7.31) % 50]); },
  burn(x, y, z, w, h, o) { o = o || {}; this.add(3, x, y, z, w, h); this.add(1, x, y + h * 0.35, z, w * 3, w * 3); if (o.ground != null) this.add(2, x, o.ground, z, w * 4.6); if (o.sparks !== 0) this.add(4, x, y, z, w * 1.8, h * 2.6); if (o.smoke) this.add(0, x, y + h * 0.5, z, o.smoke * 0.5, o.smoke); },
  lay(g) { if (!A.length) return; const P = [], C = [], D = [], K = [], I = []; A.sort((a, b) => a[0] - b[0]).forEach((a, n) => { [[0, 0], [1, 0], [1, 1], [0, 1]].forEach(c => { P.push(a[1], a[2], a[3]); C.push(c[0], c[1]); D.push(a[4], a[5]); K.push(a[0], a[6]); }); const v = n * 4; I.push(v, v + 1, v + 2, v, v + 2, v + 3); });
    const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); geo.setAttribute('corner', new THREE.Float32BufferAttribute(C, 2)); geo.setAttribute('size', new THREE.Float32BufferAttribute(D, 2)); geo.setAttribute('kind', new THREE.Float32BufferAttribute(K, 2)); geo.setIndex(I);
    m = MAT.fires || (MAT.fires = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { t: { value: 0 } }, vertexShader: `
attribute vec2 corner; attribute vec2 size; attribute vec2 kind; varying vec2 u; varying vec2 k; varying float far;
void main() { u = corner; k = kind; vec3 p = position, d = cameraPosition - p; vec2 s = vec2(d.z, -d.x) / max(0.001, length(d.xz)); float c = corner.x - 0.5;
  if (kind.x > 1.5 && kind.x < 2.5) p += vec3(c * size.x, 0.0, (corner.y - 0.5) * size.x); else { p.xz += s * c * size.x; p.y += (kind.x > 0.5 && kind.x < 1.5 ? corner.y - 0.5 : corner.y) * size.y; if (kind.x > 2.5) p += normalize(vec3(d.x, 0.0, d.z)) * 0.05; }
  vec4 v = viewMatrix * vec4(p, 1.0); far = clamp((-v.z - 30.0) / 110.0, 0.0, 1.0); gl_Position = projectionMatrix * v; }`, fragmentShader: `
precision highp float; uniform float t; varying vec2 u; varying vec2 k; varying float far;
float h(vec2 p) { p = fract(p * vec2(0.1031, 0.1137)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x * 7.13); }
float n(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(h(i), h(i + vec2(1.0, 0.0)), f.x), mix(h(i + vec2(0.0, 1.0)), h(i + vec2(1.0, 1.0)), f.x), f.y); }
void main() { float s = k.y, x = (u.x - 0.5) * 2.0, y = u.y; vec4 c = vec4(0.0); float fl = 0.78 + 0.22 * n(vec2(t * 7.0, s));
  if (k.x < 0.5) { float w = 0.09 + 0.5 * y, m = 0.3 * y + 0.16 * y * sin(y * 6.0 - t * 0.35 + s); vec2 q = vec2(x * 2.6 + s, y * 4.2 - t * 0.33); float f = n(q + n(q * 1.9) * 1.1) * 0.65 + n(q * 3.1) * 0.35, e = 1.0 - abs(x - m) / w; float a = smoothstep(0.0, 0.75, e + (f - 0.5) * 1.1) * (0.35 + 0.65 * f) * smoothstep(0.0, 0.06, y) * (1.0 - smoothstep(0.35, 1.0, y)) * smoothstep(1.0, 0.8, abs(x)); c = vec4(mix(vec3(0.09, 0.075, 0.07), vec3(0.3, 0.235, 0.21), f * 0.55 + y * 0.35) + vec3(0.55, 0.2, 0.04) * (1.0 - smoothstep(0.0, 0.16, y)), a * 0.78); }
  else if (k.x < 2.5) { float d = length(vec2(x, y * 2.0 - 1.0)); float a = pow(max(0.0, 1.0 - d), 1.8) * fl; c = vec4(1.0, 0.5, 0.13, a * (k.x < 1.5 ? 0.34 : 0.5)); }
  else if (k.x < 3.5) { float a1 = n(vec2(x * 2.1 + s, y * 2.3 - t * 1.9)), a2 = n(vec2(x * 4.6 - s, y * 4.4 - t * 3.3)), a3 = n(vec2(x * 10.0 + s, y * 9.0 - t * 5.2)), f = a1 * 0.5 + a2 * 0.33 + a3 * 0.17; float X = x + (a1 - 0.5) * 0.95 * y + (a2 - 0.5) * 0.22; float b = 1.0 - abs(X) / mix(0.82, 0.16, pow(y, 0.8)); float v = b * 1.15 + (f - 0.5) * 1.5 - y * 0.85 + 0.12; v *= smoothstep(1.0, 0.82, abs(x)); float a = smoothstep(0.04, 0.3, v); vec3 col = mix(vec3(0.78, 0.13, 0.02), vec3(1.0, 0.46, 0.06), smoothstep(0.1, 0.42, v)); col = mix(col, vec3(1.0, 0.8, 0.3), smoothstep(0.42, 0.78, v)); col = mix(col, vec3(1.0, 0.96, 0.76), smoothstep(0.85, 1.25, v)); c = vec4(col, a * 0.96); }
  else { float a = 0.0; for (int i = 0; i < 5; i++) { float j = float(i), q = h(vec2(j * 17.0 + s, 3.7)), e = fract(t * (0.28 + 0.3 * q) + q * 7.0); vec2 p = vec2((q - 0.5) * 0.7 + 0.5 * sin(e * 6.0 + j * 2.0 + s) * e, e); a += smoothstep(0.03, 0.0, length(vec2((x - p.x) * 0.5, y - p.y))) * (1.0 - e); } c = vec4(1.0, 0.68, 0.24, min(1.0, a)); }
  c.a *= 1.0 - far * 0.6; if (c.a < 0.004) discard; gl_FragColor = c; }` })); const o = new THREE.Mesh(geo, m); o.frustumCulled = false; o.renderOrder = 3; g.add(o); },
  tick(t) { if (m) m.uniforms.t.value = t % 900; } }; }
return (KIT.paint = { rng, rgb, clouds, grime, fade, line, specks, board, pic, steel, rust, face, cell, upright, plank, old, shadows, quads, tile, skyClouds, farGround, solid, extrude, loft, tuft, cutout, fires });
}
