/* The 3D building kit, shared by the 3D game (arena.js) and the complex (stadium.js, which the manager shows too).
   Surfaces are drawn here in code and every shape is a plain box, cylinder, cone or blob. Nothing is downloaded or copied. */
export function makeKit(THREE) {
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
/* ---- Surfaces. Small tiling pictures drawn here in code (speckle, boards, corrugated sheet, brick, sandbags, bark,
   straw, cracks, windows, cloth), in greys, so one picture can be tinted any colour. Nothing is downloaded. ---- */
const TEX = {}, MAT = {};
function tex(name) {
  if (TEX[name]) return TEX[name];
  const S = 256, c = document.createElement('canvas'); c.width = c.height = S; const g = c.getContext('2d');
  let sd = 7 + name.charCodeAt(0) * 131 + name.length * 977; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
  const grey = v => { const k = Math.round(clamp(v, 0, 1) * 255); return 'rgb(' + k + ',' + k + ',' + k + ')'; };
  const dots = (n, lo, hi, s0, s1) => { for (let i = 0; i < n; i++) { g.fillStyle = grey(lo + r() * (hi - lo)); const s = s0 + r() * (s1 - s0); g.fillRect(r() * S, r() * S, s, s); } };
  const seg = (x0, y0, x1, y1, w, v) => { g.strokeStyle = grey(v); g.lineWidth = w; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); };
  g.fillStyle = grey(0.9); g.fillRect(0, 0, S, S);
  if (name === 'noise') dots(3200, 0.74, 1, 1, 5);
  else if (name === 'grass') { dots(2400, 0.7, 1, 1, 4); for (let i = 0; i < 900; i++) { const x = r() * S, y = r() * S; seg(x, y, x + r() * 4 - 2, y - 3 - r() * 6, 1, 0.6 + r() * 0.4); } }
  else if (name === 'planks') { dots(900, 0.8, 0.98, 1, 3); for (let y = 0; y < S; y += 32) { seg(0, y, S, y, 3, 0.42); for (let i = 0; i < 26; i++) { const x = r() * S, yy = y + 4 + r() * 24; seg(x, yy, x + 20 + r() * 50, yy + r() * 2 - 1, 1, 0.66 + r() * 0.2); } const x = ((y / 32) % 2 ? 64 : 160) + r() * 30; seg(x, y, x, y + 32, 2, 0.5); } }
  else if (name === 'ribs') { for (let x = 0; x < S; x += 16) { const gr = g.createLinearGradient(x, 0, x + 16, 0); gr.addColorStop(0, grey(0.6)); gr.addColorStop(0.5, grey(1)); gr.addColorStop(1, grey(0.6)); g.fillStyle = gr; g.fillRect(x, 0, 16, S); } dots(500, 0.6, 0.92, 1, 4); }
  else if (name === 'brick') { g.fillStyle = grey(0.5); g.fillRect(0, 0, S, S); for (let y = 0; y < S; y += 16) for (let x = (y / 16) % 2 ? -16 : 0; x < S; x += 32) { g.fillStyle = grey(0.76 + r() * 0.24); g.fillRect(x + 1, y + 1, 30, 14); } dots(500, 0.6, 0.95, 1, 3); }
  else if (name === 'bags') { g.fillStyle = grey(0.42); g.fillRect(0, 0, S, S); for (let y = 0; y < S; y += 32) for (let x = (y / 32) % 2 ? -32 : 0; x < S; x += 64) { const gr = g.createLinearGradient(0, y, 0, y + 32); gr.addColorStop(0, grey(1)); gr.addColorStop(1, grey(0.66)); g.fillStyle = gr; g.beginPath(); if (g.roundRect) g.roundRect(x + 2, y + 2, 60, 28, 10); else g.rect(x + 2, y + 2, 60, 28); g.fill(); } dots(700, 0.7, 1, 1, 2); }
  else if (name === 'bark') { for (let i = 0; i < 260; i++) { const x = r() * S; seg(x, r() * S, x + r() * 6 - 3, r() * S, 1 + r() * 3, 0.5 + r() * 0.45); } }
  else if (name === 'straw') { for (let i = 0; i < 1500; i++) { const x = r() * S, y = r() * S; seg(x, y, x + 10 + r() * 22, y + r() * 4 - 2, 1, 0.6 + r() * 0.4); } for (let y = 0; y < S; y += 64) seg(0, y, S, y, 3, 0.4); }
  else if (name === 'crack') { dots(2600, 0.72, 1, 1, 5); for (let i = 0; i < 9; i++) { let x = r() * S, y = r() * S; for (let k = 0; k < 14; k++) { const nx = x + r() * 30 - 15, ny = y + r() * 30 - 15; seg(x, y, nx, ny, 1.5, 0.35); x = nx; y = ny; } } }
  else if (name === 'windows') { dots(1200, 0.8, 1, 1, 4); for (let y = 16; y < S; y += 64) for (let x = 14; x < S; x += 64) { g.fillStyle = grey(r() < 0.25 ? 0.5 : 0.16); g.fillRect(x, y, 36, 40); g.fillStyle = grey(0.6); g.fillRect(x - 2, y + 40, 40, 4); } }
  else if (name === 'track') { g.fillStyle = grey(0.5); g.fillRect(0, 0, S, S); for (let x = 0; x < S; x += 16) { g.fillStyle = grey(0.3); g.fillRect(x, 0, 8, 26); g.fillRect(x, S - 26, 8, 26); } g.fillStyle = grey(0.84); g.beginPath(); g.arc(S / 2, S / 2, S * 0.36, 0, 7); g.fill(); g.fillStyle = grey(0.42); g.beginPath(); g.arc(S / 2, S / 2, S * 0.12, 0, 7); g.fill(); }
  else if (name === 'cloth') { dots(1500, 0.82, 1, 1, 3); for (let y = 0; y < S; y += 4) seg(0, y, S, y, 1, 0.86); for (let x = 0; x < S; x += 64) seg(x, 0, x, S, 2, 0.7); }
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 4;
  return (TEX[name] = t);
}
const mat = c => MAT[c] || (MAT[c] = new THREE.MeshLambertMaterial({ color: c }));
// a tinted surface: picture name, colour, and how many metres one tile of the picture covers
const tm = (name, color, T) => { const k = name + ':' + color + ':' + (T || 2); if (!MAT[k]) { MAT[k] = new THREE.MeshLambertMaterial({ map: tex(name), color }); MAT[k].userData.T = T || 2; } return MAT[k]; };
// a painted sign: plain words on a board, drawn here
function signMat(text, bg, fg) {
  const k = 'sign:' + text + ':' + (bg || '') + ':' + (fg || ''); if (MAT[k]) return MAT[k];
  const c = document.createElement('canvas'); c.width = 512; c.height = 128; const g = c.getContext('2d'); g.fillStyle = bg || '#e9dcc0'; g.fillRect(0, 0, 512, 128); g.strokeStyle = fg || '#3a2a1c'; g.lineWidth = 8; g.strokeRect(8, 8, 496, 112);
  g.fillStyle = fg || '#3a2a1c'; g.font = '700 ' + (text.length > 9 ? 56 : 72) + 'px Georgia, "Times New Roman", serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(text, 256, 68);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (MAT[k] = new THREE.MeshLambertMaterial({ map: t }));
}
// Pictures repeat by size in metres, so boards stay board-sized on a big wall and on a small crate.
function boxUV(geo, w, h, d, T) { const uv = geo.attributes.uv, dim = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]]; for (let f = 0; f < 6; f++) for (let k = 0; k < 4; k++) { const i = f * 4 + k; uv.setXY(i, uv.getX(i) * dim[f][0] / T, uv.getY(i) * dim[f][1] / T); } }
function cylUV(geo, r, h, T, seg) { const uv = geo.attributes.uv, n = (seg + 1) * 2; for (let i = 0; i < n; i++) uv.setXY(i, uv.getX(i) * 2 * Math.PI * r / T, uv.getY(i) * h / T); }
// Small builders. Every part goes into a group standing on the ground at the middle of its footprint, and casts a shadow.
function part(g, geo, c, x, y, z) { const m = new THREE.Mesh(geo, typeof c === 'number' ? mat(c) : c); m.position.set(x, y, z); m.castShadow = m.receiveShadow = true; g.add(m); return m; }
const bx = (g, w, h, d, c, x, y, z) => { const m = typeof c === 'number' ? mat(c) : c, geo = new THREE.BoxGeometry(w, h, d); if (m.map && m.userData.T) boxUV(geo, w, h, d, m.userData.T); return part(g, geo, m, x, y, z); };
const cy = (g, r, h, c, x, y, z, rTop, seg) => { const m = typeof c === 'number' ? mat(c) : c, n = seg || 16, geo = new THREE.CylinderGeometry(rTop == null ? r : rTop, r, h, n); if (m.map && m.userData.T) cylUV(geo, r, h, m.userData.T, n); return part(g, geo, m, x, y, z); };
// a cylinder lying down along x or z; r is the radius at the low end of that axis, r2 at the high end
const tube = (g, r, len, c, x, y, z, ax, r2, seg) => { const m = typeof c === 'number' ? mat(c) : c, n = seg || 14, geo = new THREE.CylinderGeometry(r2 == null ? r : r2, r, len, n); if (m.map && m.userData.T) cylUV(geo, r, len, m.userData.T, n); if (ax === 'x') geo.rotateZ(-Math.PI / 2); else geo.rotateX(Math.PI / 2); return part(g, geo, m, x, y, z); };
const wheels = (g, r, hx, hz, ax, w) => [-1, 1].forEach(sx => [-1, 1].forEach(sz => tube(g, r, w || 0.26, 0x1b1e21, sx * hx, r, sz * hz, ax)));
const blob = (g, sx, sy, sz, c, x, y, z, turn) => { const geo = new THREE.DodecahedronGeometry(1, 0); geo.rotateY(turn || 0); geo.scale(sx, sy, sz); return part(g, geo, c, x, y, z); };
// a tent or a roof: a ridge along z, w wide and h high
const prism = (g, w, h, d, c, x, y, z) => { const a = w / 2, b = d / 2, v = [-a, 0, b, a, 0, b, 0, h, b, a, 0, -b, -a, 0, -b, 0, h, -b, -a, 0, -b, -a, 0, b, 0, h, b, -a, 0, -b, 0, h, b, 0, h, -b, a, 0, b, a, 0, -b, 0, h, -b, a, 0, b, 0, h, -b, 0, h, b];
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); geo.computeVertexNormals(); return part(g, geo, typeof c === 'number' ? mat(c) : c, x, y, z); };

const planeUV = (geo, w, h, T) => { const uv = geo.attributes.uv; for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w / T, uv.getY(i) * h / T); };
/* A field is a thousand small parts that never move. Once it is built they are welded together, one mesh for each
   surface, so the device draws a few dozen things each frame in place of a thousand. (Cut into sections so the part behind
   you is skipped: tried 1/1/27, 7% fewer triangles for half as many draws again, so no.) Points are shared between triangles, and faces lying flat on the ground are left out. */
function weld(root) {
  root.updateMatrixWorld(true); const sets = new Map(), gone = [], nm = new THREE.Matrix3(), v = new THREE.Vector3();
  root.traverse(o => { if (!o.isMesh || o.userData.own || o.userData.live || o.material.transparent) return;
    const k = o.material.uuid + (o.castShadow ? 'c' : '-') + (o.receiveShadow ? 'r' : '-'); let S0 = sets.get(k); if (!S0) sets.set(k, S0 = { m: o.material, cast: o.castShadow, recv: o.receiveShadow, parts: [] });
    const g = o.geometry; if (!g.attributes.normal) g.computeVertexNormals();
    S0.parts.push({ g, M: o.matrixWorld, n: g.attributes.position.count, t: g.index ? g.index.count : g.attributes.position.count }); gone.push(o); });
  const out = []; sets.forEach(S0 => { const P = S0.parts; let n = 0, t = 0; P.forEach(p => { n += p.n; t += p.t; });
    const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), uv = new Float32Array(n * 2), ix = new (n > 65535 ? Uint32Array : Uint16Array)(t); let at = 0, w = 0;
    P.forEach(({ g, M, n: c, t: T }) => { const A = g.attributes, I = g.index; nm.getNormalMatrix(M);
      for (let i = 0; i < c; i++) { const q = (at + i) * 3; v.fromBufferAttribute(A.position, i).applyMatrix4(M); pos[q] = v.x; pos[q + 1] = v.y; pos[q + 2] = v.z; v.fromBufferAttribute(A.normal, i).applyNormalMatrix(nm); nor[q] = v.x; nor[q + 1] = v.y; nor[q + 2] = v.z; if (A.uv) { uv[(at + i) * 2] = A.uv.getX(i); uv[(at + i) * 2 + 1] = A.uv.getY(i); } }
      for (let i = 0; i < T; i += 3) { const a = at + (I ? I.getX(i) : i), b = at + (I ? I.getX(i + 1) : i + 1), d = at + (I ? I.getX(i + 2) : i + 2); if (pos[a * 3 + 1] < 0.02 && pos[b * 3 + 1] < 0.02 && pos[d * 3 + 1] < 0.02 && nor[a * 3 + 1] < -0.9) continue; ix[w++] = a; ix[w++] = b; ix[w++] = d; } at += c; });
    if (!w) return; const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); geo.setAttribute('uv', new THREE.BufferAttribute(uv, 2)); geo.setIndex(new THREE.BufferAttribute(w < t ? ix.slice(0, w) : ix, 1));
    const m = new THREE.Mesh(geo, S0.m); m.castShadow = S0.cast; m.receiveShadow = S0.recv; out.push(m); });
  gone.forEach(o => { o.parent.remove(o); o.geometry.dispose(); }); out.forEach(m => root.add(m));
}
// The groups the parts stood in are empty now: take them away, or the device still walks through them every frame.
function tidy(o) { for (let i = o.children.length - 1; i >= 0; i--) { const c = o.children[i]; tidy(c); if (c.isGroup && !c.children.length) o.remove(c); } }
return { TEX, MAT, tex, mat, tm, signMat, boxUV, cylUV, planeUV, part, bx, cy, tube, wheels, blob, prism, weld, tidy };
}
