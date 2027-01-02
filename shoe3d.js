/* The team shoe in 3D, for the gear room, on the same turntable as the marker. Every shape is built here from plain
   solids and one lofted skin. Nothing is downloaded and no real maker's shoe or mark is copied.

   o: { st       cut: 0 low, 1 mid, 2 high, 3 trail
        c1,c2,c3 upper, trim and lace colours, '#rrggbb'
        lace     0 flat, 1 round, 2 pull cord, 3 strap
        sole     0-4, grip 0-3, sup 0-3: the parts, stock first
        sel      'sole' | 'grip' | 'sup' | 'look': which part is open. Spikes tip the shoe over to show its underside } */
export function buildShoe(T, o) {
  const g = new T.Group(), int = (v, m) => Math.max(0, Math.min(m, v | 0)), st = int(o.st, 3), sole = int(o.sole, 4), grip = int(o.grip, 3), sup = int(o.sup, 3), lace = int(o.lace, 3);
  const mat = (color, rough, metal, more) => new T.MeshStandardMaterial(Object.assign({ color: new T.Color(color), roughness: rough, metalness: metal || 0 }, more || {}));
  const UP = mat(o.c1 || '#14171a', 0.62, 0, { side: T.DoubleSide }), TRIM = new T.MeshPhysicalMaterial({ color: new T.Color(o.c2 || '#e0245e'), roughness: 0.4, clearcoat: 0.7, clearcoatRoughness: 0.3, side: T.DoubleSide });
  const LACE = mat(o.c3 || '#ffffff', 0.8), LINING = mat(0x23272c, 0.95, 0, { side: T.DoubleSide }), RUBBER = mat(0x15181b, 0.85), CARBON = new T.MeshPhysicalMaterial({ color: 0x22262b, roughness: 0.35, metalness: 0.4, clearcoat: 1 }), STEEL = mat(0xb9c0c7, 0.3, 1);
  const part = n => { const p = new T.Group(); p.name = n; g.add(p); return p; };
  const add = (p, geo, m, x, y, z, rx, ry, rz) => { const k = new T.Mesh(geo, m); k.position.set(x || 0, y || 0, z || 0); k.rotation.set(rx || 0, ry || 0, rz || 0); p.add(k); return k; };
  /* The skin is cut in flat slices from the sole up. Each slice runs from the heel line to the instep line, so the toe,
     the instep and the ankle are one smooth shape. */
  const lin = (tab, v) => { if (v <= tab[0][0]) return tab[0][1]; for (let i = 1; i < tab.length; i++) if (v <= tab[i][0]) { const p = tab[Math.max(0, i - 2)], q = tab[i - 1], r = tab[i], w = tab[Math.min(tab.length - 1, i + 1)], h = r[0] - q[0], t = (v - q[0]) / h, m0 = (r[1] - p[1]) / Math.max(1e-6, r[0] - p[0]) * h, m1 = (w[1] - q[1]) / Math.max(1e-6, w[0] - q[0]) * h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * q[1] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * r[1] + (t3 - t2) * m1; } return tab[tab.length - 1][1]; };
  const TOP = [5.9, 7.4, 9.8, 6.4][st];
  const front = y => lin([[0, 8.9], [0.8, 9.0], [1.5, 8.7], [2.1, 7.9], [2.5, 6.8], [2.9, 5.3], [3.5, 3.5], [4.3, 1.7], [5.1, 0.3], [5.9, -0.7], [7.4, -1.5], [9.8, -1.7], [12, -1.6]], y);
  const back = y => lin([[0, -8.6], [1.4, -9.0], [3.0, -8.7], [4.6, -8.2], [5.9, -8.2], [7.4, -8.1], [9.8, -8.4]], y);
  const wide = x => lin([[-9, 2.65], [-5.5, 2.7], [-1.5, 2.65], [2, 3.15], [4.5, 3.45], [7, 3.2], [9, 2.9]], x);
  const slim = y => lin([[0, 1], [1.2, 1.02], [2.6, 0.95], [4.2, 0.86], [5.9, 0.84], [9.8, 0.9]], y);
  // th: 0 is the toe, PI the heel. `off` lifts it off the skin.
  const S = (y, th, off) => { off = off || 0; const f = front(y) + off, k = back(y) - off, m = (f + k) / 2, r = (f - k) / 2, c = Math.cos(th), s = Math.sin(th), x = m + r * Math.sign(c) * Math.pow(Math.abs(c), 0.86); return [x, y, (wide(x) * slim(y) + off) * Math.sign(s) * Math.pow(Math.abs(s), 0.74)]; };
  const lip = (y, x) => { const t = Math.max(0, (y - (TOP - 2.2)) / 2.2), c = (x + 4.9) / 3.4; return t * t * (c > 0 ? 0.45 : 0.75) * Math.min(1.3, c * c) ; };   // the collar dips at the ankle bone
  const pt = (y, th, off) => { const q = S(y, th, off); q[1] += lip(y, q[0]); return q; };
  const mesh = (nu, nv, f, closed) => { const P = [], UV = [], I = [], w = nv + 1; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const q = f(i / nu, j / nv); P.push(q[0], q[1], q[2]); UV.push((q[0] + 10) / 20, q[1] / 12); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * w + j, b = a + w; I.push(a, b, a + 1, b, b + 1, a + 1); }
    const e = new T.BufferGeometry(); e.setAttribute('position', new T.Float32BufferAttribute(P, 3)); e.setAttribute('uv', new T.Float32BufferAttribute(UV, 2)); e.setIndex(I); e.computeVertexNormals();
    if (closed) { const n = e.attributes.normal; for (let i = 0; i <= nu; i++) { const a = i * w, b = a + nv, v = new T.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } } return e; };
  const tube = (pts, r, seg, shut) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], p[2])), !!shut), seg || 32, r, 8, !!shut);
  const TAU = Math.PI * 2;

  /* The side of the shoe is painted flat, then wrapped on: panels, stitching and the weave, each once in colour and once
     as height so the light catches the seams. */
  const paint = bump => { const c = document.createElement('canvas'); c.width = 1600; c.height = 960; const x = c.getContext('2d'), X = v => (v + 10) * 80, Y = v => 960 - v * 80;
    const c1 = bump ? '#808080' : (o.c1 || '#14171a'), c2 = bump ? '#c4c4c4' : (o.c2 || '#e0245e'), seam = bump ? '#2c2c2c' : 'rgba(0,0,0,.38)', thread = bump ? '#e6e6e6' : 'rgba(255,255,255,.55)';
    x.fillStyle = c1; x.fillRect(0, 0, 1600, 960);
    x.fillStyle = bump ? 'rgba(0,0,0,.28)' : 'rgba(0,0,0,.13)'; for (let j = 0; j < 120; j++) for (let i = 0; i < 200; i++) { if ((i + j) % 2) continue; x.beginPath(); x.arc(i * 8, j * 8, 1.9, 0, 7); x.fill(); }   // the weave
    const panel = (draw, col) => { x.beginPath(); draw(); x.closePath(); x.fillStyle = col; x.fill(); x.strokeStyle = seam; x.lineWidth = 5; x.stroke(); x.save(); x.clip(); x.setLineDash([9, 7]); x.lineWidth = 3; x.strokeStyle = thread; x.beginPath(); draw(); x.closePath(); x.save(); x.lineWidth = 22; x.globalAlpha = 0; x.stroke(); x.restore(); x.lineWidth = 3; x.translate(0, 9); x.stroke(); x.restore(); x.setLineDash([]); };
    const M = (a, b) => x.moveTo(X(a), Y(b)), Q = (a, b, d, e) => x.quadraticCurveTo(X(a), Y(b), X(d), Y(e)), Ln = (a, b) => x.lineTo(X(a), Y(b));
    panel(() => { M(5.6, -1); Q(5.0, 1.6, 6.6, 3.4); Ln(10, 3.4); Ln(10, -1); }, c2);                                    // toe cap
    panel(() => { M(-10, -1); Ln(-10, 4.4); Ln(-8.0, 4.5); Q(-6.1, 3.4, -5.4, -1); }, c2);                                // heel counter
    panel(() => { M(-3.9, -1); Q(-1.6, 1.0, -0.9, 4.6); Ln(0.5, 5.3); Q(3.2, 3.2, 5.2, 2.9); Ln(4.7, 2.2); Q(2.2, 2.4, 1.2, 1.3); Q(0.4, 0.4, 0.2, -1); }, bump ? '#a4a4a4' : c1);       // the saddle that holds the laces
    panel(() => { M(-5.6, -1); Ln(-5.3, 0.9); [[-4.6, 1.0], [-3.7, 2.1], [-2.9, 0.95], [-2.0, 1.55], [-1.2, 0.9], [-0.2, 2.5], [0.8, 0.95], [1.6, 1.45], [2.4, 0.85], [3.2, 1.2], [4.0, 0.8], [5.4, 0.75]].reduce((a, b) => { x.bezierCurveTo(X((a[0] + b[0]) / 2), Y(a[1]), X((a[0] + b[0]) / 2), Y(b[1]), X(b[0]), Y(b[1])); return b; }, [-5.3, 0.9]); Ln(5.4, -1); }, c2);   // paint splashed up off the ground
    if (TOP > 7) panel(() => { M(-9.2, 5.2); Q(-5, 4.6, -1.0, 5.6); Ln(-1.0, 6.3); Q(-5, 5.4, -9.2, 6.0); }, c2);
    x.fillStyle = bump ? '#303030' : 'rgba(0,0,0,.5)'; for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) { x.beginPath(); x.arc(X(3.1 + i * 0.5 - j * 0.12), Y(2.35 - j * 0.36), 6, 0, 7); x.fill(); }   // air holes
    x.fillStyle = c2; [[-6.95, 2.2, 0.42], [-7.45, 2.75, 0.16], [-6.35, 2.75, 0.13], [-6.45, 1.6, 0.17]].forEach(d => { x.fillStyle = c1; x.beginPath(); x.arc(X(d[0]), Y(d[1]), d[2] * 80, 0, 7); x.fill(); });   // our own mark: a paint splat
    const t = new T.CanvasTexture(c); if (!bump) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
  const SKIN = new T.MeshPhysicalMaterial({ map: paint(0), bumpMap: paint(1), bumpScale: 1.6, roughness: 0.55, clearcoat: 0.18, clearcoatRoughness: 0.5, side: T.DoubleSide });

  /* Upper: the skin, the padded collar, the lining and the tongue. */
  const up = part('upper');
  add(up, mesh(110, 96, (u, v) => pt(TOP * (u < 0.5 ? u * 1.1 : 0.55 + (u - 0.5) * 0.9), v * TAU), true), SKIN);
  const CY = TOP - 2.3;
  add(up, mesh(14, 64, (u, v) => pt(CY + (TOP - CY) * u, v * TAU, -0.45), true), LINING);
  { const m = add(up, mesh(6, 48, (u, v) => { const q = S(CY + 0.3, v * TAU, -0.4), cx = (front(CY) + back(CY)) / 2; return [cx + (q[0] - cx) * u, CY + 0.3, q[2] * u]; }), LINING); m.name = 'insole'; }
  { const pad = [0.3, 0.42, 0.46, 0.5][sup], R = []; for (let i = 0; i < 40; i++) R.push(pt(TOP, i / 40 * TAU, -0.22)); add(up, tube(R, pad, 90, true), sup ? TRIM : LINING); }
  { const y0 = TOP - 2.6, y1 = TOP + 1.25; add(up, mesh(18, 40, (u, v) => { const y = y0 + (y1 - y0) * u, a = v * TAU, cap = Math.sqrt(Math.max(0, 1 - Math.pow(Math.max(0, u - 0.8) / 0.2, 2))), z = Math.cos(a) * 1.45 * (0.35 + 0.65 * cap), d = Math.sin(a) * 0.24 * (0.2 + 0.8 * cap); return [front(Math.min(y, TOP)) - 0.42 + (y > TOP ? (y - TOP) * 0.28 : 0) + d - z * z * 0.3, y + 0.35, z]; }, true), UP); }
  { const q = pt(TOP - 0.3, Math.PI, 0.05); add(up, tube([[q[0] + 0.1, q[1] + 0.35, 0], [q[0] - 0.75, q[1] + 0.2, 0], [q[0] - 0.6, q[1] - 1.1, 0], [q[0] - 0.02, q[1] - 1.4, 0]], 0.16, 20), TRIM); }   // pull tab

  /* Laces: eyelets down both sides of the instep, crossed over. */
  const lp = part('look'), N = 6, Y0 = Math.min(5.2, TOP - 0.7), row = i => Y0 - i * (Y0 - 3.05) / (N - 1);
  const on = (y, z, off) => { let lo = 0, hi = Math.PI / 2; for (let i = 0; i < 24; i++) { const t = (lo + hi) / 2; if (Math.abs(S(y, t, 0)[2]) < Math.abs(z)) lo = t; else hi = t; } const q = S(y, (lo + hi) / 2 * (z < 0 ? -1 : 1), 0); return [q[0] + off * 0.62, q[1] + off * 0.78, z]; };
  const EZ = 1.12, dip = z => 0.55 * (z / EZ) * (z / EZ);
  const over = (i0, i1, r, lift) => { const pts = []; for (let k = 0; k <= 10; k++) { const t = k / 10, z = -EZ + 2 * EZ * t, y = row(i0) + (row(i1) - row(i0)) * t - dip(z); pts.push(on(y, z, 0.13 + (lift || 0.08) * Math.sin(t * Math.PI))); } return tube(pts, r, 22); };
  add(lp, mesh(30, 10, (u, v) => { const z = (v - 0.5) * 1.5, y = row(0) + 0.1 + (row(N - 1) - 0.15 - row(0)) * u; return on(y - dip(z) * 0.8, z, 0.05); }), LINING);                                  // the gap between the eyelets
  if (lace === 3) [0.7, 2.4, 4.1].forEach(i => { add(lp, mesh(6, 30, (u, v) => { const z = -1.9 + 3.8 * v, y = row(i) + 0.2 - 0.5 * u - 0.55 * Math.pow(z / 1.12, 2) * 0.75; return on(y, z, 0.2); }), LACE); const q = on(row(i) - 0.75, 1.35, 0.3); add(lp, new T.BoxGeometry(0.62, 0.5, 0.16), STEEL, q[0], q[1], q[2] + 0.1, -0.7, 0, -0.5); });
  else {
    const r = [0.15, 0.115, 0.085][lace];
    for (let i = 0; i < N; i++) [-EZ, EZ].forEach(z => { const q = on(row(i) - dip(z), z * 1.04, 0.08); const e = add(lp, new T.TorusGeometry(0.15, 0.055, 6, 16), STEEL, q[0], q[1], q[2]); e.lookAt(q[0] + 0.5, q[1] + 0.75, q[2] + Math.sign(z) * 0.6); });
    for (let i = 0; i < N - 1; i++) { add(lp, over(i, i + 1, r, 0.1), LACE); add(lp, over(i + 1, i, r, 0.2), LACE); }
    add(lp, over(N - 1, N - 1, r), LACE);
    const k0 = on(row(0) + 0.15, 0, 0.3), p = (dx, dy, z) => [k0[0] + dx, k0[1] + dy, z];
    if (lace === 2) { add(lp, new T.CapsuleGeometry(0.26, 0.5, 6, 14), RUBBER, k0[0] + 0.1, k0[1] + 0.05, 0, Math.PI / 2); [-1, 1].forEach(s => add(lp, tube([p(0.1, 0, s * 0.3), p(0.9, 0.15, s * 0.75), p(1.7, -0.75, s * 0.5), p(1.9, -1.0, 0)], r, 18), LACE)); }
    else { add(lp, new T.SphereGeometry(r * 1.9, 12, 10), LACE, k0[0], k0[1], 0); [-1, 1].forEach(s => { add(lp, tube([p(0, 0, 0), p(0.35, 0.35, s * 0.8), p(0.35, -0.1, s * 1.75), p(0.25, -0.35, s * 1.3), p(0, 0, 0)], r, 30), LACE); add(lp, tube([p(0, 0, 0), p(0.75, -0.2, s * 0.55), p(1.25, -0.95, s * 1.25)], r, 16), LACE); }); }   // a bow
  }

  /* Sole: thinner, lighter and more cut away as it gets better. */
  const so = part('sole'), outline = off => { const s = new T.Shape(); for (let i = 0; i <= 72; i++) { const q = S(0.4, i / 72 * TAU, off); i ? s.lineTo(q[0], q[2]) : s.moveTo(q[0], q[2]); } return s; };
  const slab = (off, h, y, m) => { const e = new T.ExtrudeGeometry(outline(off), { depth: h, bevelEnabled: true, bevelThickness: 0.12, bevelSize: 0.12, bevelSegments: 3 }); add(so, e, m, 0, y, 0, Math.PI / 2); };
  const th = [1.5, 1.35, 1.2, 1.05, 0.9][sole] + (st === 3 ? 0.35 : 0), foam = [mat(0x8a8272, 0.95), mat(0xd9d4c8, 0.85), mat(0xe9e4da, 0.7), mat(0xf2f2f0, 0.55), mat(0xf6f6f6, 0.45)][sole], line = (y, off) => { const R = []; for (let i = 0; i < 60; i++) { const q = S(0.4, i / 60 * TAU, off); R.push([q[0], y, q[2]]); } return R; };
  slab(0.12, th, 0.35, foam); slab(0.04, 0.3, 0.35 - th - 0.14, sole >= 3 ? CARBON : RUBBER);
  const SY = 0.35 - th - 0.56, MY = 0.35 - th / 2;                          // SY: the ground side of the sole
  add(so, tube(line(0.3, 0.2), 0.07, 120, true), RUBBER);                    // the seam where the upper meets it
  if (sole >= 2) add(so, tube(line(MY - 0.12, 0.26), 0.08, 120, true), TRIM);
  if (sole >= 3) for (let i = 0; i < (sole === 4 ? 7 : 4); i++) [-1, 1].forEach(s => { const q = S(0.4, s * (2.05 + i * 0.12), 0.2), m = add(so, new T.CapsuleGeometry(0.13, th * 0.32, 4, 10), RUBBER, q[0], MY, q[2]); m.rotation.z = 0.35; });   // cut-outs in the heel

  /* Spikes under it. */
  const sp = part('grip'), stud = (x, z) => {
    if (grip === 1) add(sp, new T.CylinderGeometry(0.5, 0.42, 0.5, 18), RUBBER, x, SY - 0.15, z);
    if (grip === 2) { add(sp, new T.CylinderGeometry(0.55, 0.5, 0.3, 18), RUBBER, x, SY - 0.1, z); add(sp, new T.CylinderGeometry(0.4, 0.22, 0.75, 16), TRIM, x, SY - 0.55, z); }
    if (grip === 3) { add(sp, new T.CylinderGeometry(0.62, 0.55, 0.3, 6), CARBON, x, SY - 0.1, z); add(sp, new T.CylinderGeometry(0.46, 0.2, 1.05, 4), TRIM, x, SY - 0.72, z, 0, Math.PI / 4); }
  };
  if (grip) { [[-7.2, 1.35], [-5.0, 1.65], [1.4, 2.1], [3.8, 2.45], [6.2, 2.0]].forEach(q => [-1, 1].forEach(s => stud(q[0], s * q[1]))); stud(7.9, 0); if (grip === 3) [2.6, 5.0].forEach(x => stud(x, 0)); }
  else for (let i = 0; i < 14; i++) { const x = -7.6 + i * 1.15; add(sp, new T.BoxGeometry(0.3, 0.12, wide(x) * 1.5), mat(0x2c3136, 0.9), x, SY - 0.02, 0); }   // worn flat tread

  /* Support: a fatter collar, then a strap, then a carbon cradle round the heel. */
  const su = part('sup');
  if (sup >= 2) { const y = TOP - 1.55; add(su, mesh(6, 80, (u, v) => pt(y + 0.85 * u, v * TAU, 0.1), true), TRIM); [-1, 1].forEach(s => { const q = pt(y + 0.42, s * 1.45, 0.16); add(su, new T.BoxGeometry(0.95, 1.05, 0.18), STEEL, q[0], q[1], q[2], 0, s * -0.05); }); }
  if (sup >= 3) { add(su, mesh(16, 60, (u, v) => { const a = Math.PI + (v - 0.5) * 2.5, e = Math.abs(v - 0.5) * 2; return pt(0.25 + (2.9 - 2.3 * e * e) * u, a, 0.13); }), CARBON);
    [-1, 1].forEach(s => { const pts = []; for (let i = 0; i <= 8; i++) pts.push(pt(0.8 + (TOP - 1.9) * i / 8, s * (Math.PI - 1.15 - 0.35 * i / 8), 0.2)); add(su, tube(pts, 0.2, 24), CARBON); }); }

  const hot = g.getObjectByName({ sole: 'sole', grip: 'grip', sup: 'sup' }[o.sel] || 'none'); if (hot) { const team = new T.Color(o.color || '#e0245e'); hot.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.emissive = team; m.material.emissiveIntensity = 0.06; } }); }
  // Centre it, then lean it: the spikes want to be seen from below. A tall boot is made to fit the same turntable.
  const box = new T.Box3().setFromObject(g), c = box.getCenter(new T.Vector3()), size = box.getSize(new T.Vector3()); g.children.forEach(ch => ch.position.sub(c));
  const out = new T.Group(), lean = new T.Group(), fit = Math.min(1, 10.4 / size.y); lean.add(g); out.add(lean); lean.scale.setScalar(o.sel === 'grip' ? fit * 0.86 : fit);
  if (o.sel === 'grip') { lean.rotation.set(-1.0, 0, 0.12); lean.position.y = -1.4; } else { lean.rotation.z = 0.07; lean.position.y = -1.45; }
  out.userData.size = size; out.userData.view = 21;
  return out;
}
