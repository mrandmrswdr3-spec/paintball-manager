/* The team mask in 3D, for the gear room, on the same turntable as the marker and the shoe. It sits on a plain dark head
   form. Every shape is built here; nothing is downloaded and no real maker's mask or mark is copied.

   o: { st       shape: 0 visor, 1 bare, 2 ridge, 3 jaw
        c1, c2   shell and trim colours; lens: the lens tint, all '#rrggbb'
        weight   0-4: lighter shells are cut away more
        glare, fog, air  0-3: the parts, stock first
        sel      'weight' | 'glare' | 'fog' | 'air' | 'look': which part is open } */
export function buildMask(T, o) {
  const g = new T.Group(), int = (v, m) => Math.max(0, Math.min(m, v | 0)), st = int(o.st, 3), wt = int(o.weight, 4), glare = int(o.glare, 3), fog = int(o.fog, 3), air = int(o.air, 3);
  const mat = (color, rough, metal, more) => new T.MeshStandardMaterial(Object.assign({ color: new T.Color(color), roughness: rough, metalness: metal || 0, side: T.DoubleSide }, more || {}));
  const SHELL = new T.MeshPhysicalMaterial({ color: new T.Color(o.c1 || '#14171a'), roughness: 0.42, clearcoat: 0.55, clearcoatRoughness: 0.35, side: T.DoubleSide });
  const TRIM = new T.MeshPhysicalMaterial({ color: new T.Color(o.c2 || '#e0245e'), roughness: 0.35, clearcoat: 0.8, clearcoatRoughness: 0.25, side: T.DoubleSide });
  const HOLE = mat(0x050607, 0.95), FOAM = mat(0x24282d, 1), STRAP = mat(0x1b1f24, 0.9), HEAD = mat(0x39414a, 0.85), CARBON = new T.MeshPhysicalMaterial({ color: 0x1d2126, roughness: 0.3, metalness: 0.5, clearcoat: 1, side: T.DoubleSide }), STEEL = mat(0xb9c0c7, 0.3, 1);
  const tint = new T.Color(o.lens || '#3a4656'), LENS = new T.MeshPhysicalMaterial({ color: glare ? tint : tint.clone().lerp(new T.Color('#20272e'), 0.55), roughness: [0.16, 0.1, 0.05, 0.04][glare], metalness: [0.15, 0.35, 0.85, 0.8][glare], clearcoat: 1, clearcoatRoughness: 0.03, envMapIntensity: [0.8, 1.1, 1.7, 1.9][glare], iridescence: glare === 3 ? 1 : 0, iridescenceIOR: 1.9, side: T.DoubleSide });
  const part = n => { const p = new T.Group(); p.name = n; g.add(p); return p; };
  const add = (p, geo, m, x, y, z, rx, ry, rz) => { const k = new T.Mesh(geo, m); k.position.set(x || 0, y || 0, z || 0); k.rotation.set(rx || 0, ry || 0, rz || 0); p.add(k); return k; };
  const lin = (tab, v) => { if (v <= tab[0][0]) return tab[0][1]; for (let i = 1; i < tab.length; i++) if (v <= tab[i][0]) { const p = tab[Math.max(0, i - 2)], q = tab[i - 1], r = tab[i], w = tab[Math.min(tab.length - 1, i + 1)], h = r[0] - q[0], t = (v - q[0]) / h, m0 = (r[1] - p[1]) / Math.max(1e-6, r[0] - p[0]) * h, m1 = (w[1] - q[1]) / Math.max(1e-6, w[0] - q[0]) * h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * q[1] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * r[1] + (t3 - t2) * m1; } return tab[tab.length - 1][1]; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), ease = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

  /* The mask's skin. y runs from the chin (-5) to the brow (4); a is the angle round the head, 0 at the nose, +-PI/2 at
     the ears. `deep` is how far the face stands out in front, `wide` how far the cheeks stand out to the side. */
  const jaw = st === 3 ? 0.7 : 0;
  const deep = y => lin([[-5.4, 4.0 + jaw], [-4.6, 5.3 + jaw], [-3.2, 6.3 + jaw], [-1.8, 6.5 + jaw * 0.6], [-0.4, 6.0], [0.8, 5.45], [2.4, 5.2], [3.8, 4.75], [4.6, 4.3]], y);
  const wide = y => lin([[-5.4, 1.9], [-4.6, 2.7], [-3.2, 3.55], [-1.8, 4.0], [0, 4.25], [2.2, 4.35], [3.8, 4.15], [4.6, 3.9]], y);
  const point = y => lin([[-5.4, 1.1], [-3.2, 1.45], [-1.6, 1.4], [0.2, 1.0], [1.4, 0.82], [4.6, 0.85]], y);          // above 1 the front comes to a snout, below 1 it is a flat wrap
  const at = (a, y, off) => { off = off || 0; const c = Math.cos(a), s = Math.sin(a); return [(wide(y) + off) * s, y, (c >= 0 ? (deep(y) + off) * Math.pow(c, point(y)) : (4.4 + off) * c) ]; };
  const mesh = (nu, nv, f) => { const P = [], I = [], w = nv + 1; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const q = f(i / nu, j / nv); P.push(q[0], q[1], q[2]); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * w + j, b = a + w; I.push(a, b, a + 1, b, b + 1, a + 1); } const e = new T.BufferGeometry(); e.setAttribute('position', new T.Float32BufferAttribute(P, 3)); e.setIndex(I); e.computeVertexNormals(); return e; };
  const tube = (pts, r, seg, shut) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], p[2])), !!shut), seg || 32, r, 8, !!shut);
  // A rounded patch lying on the skin: ca, cy its middle, ra, ry its half sizes, turned by `rot`, `sq` how square, domed by `puff`.
  const pill = (ca, cy, ra, ry, off, rot, sq, puff) => mesh(8, 40, (u, v) => { const t = v * Math.PI * 2, e = 2 / (sq || 2.6), c = Math.cos(t), s = Math.sin(t), px = Math.sign(c) * Math.pow(Math.abs(c), e) * ra * u, py = Math.sign(s) * Math.pow(Math.abs(s), e) * ry * u, k = Math.cos(rot || 0), q = Math.sin(rot || 0); return at(ca + (px * k - py * q / 5), cy + (px * 5 * q + py * k), off + (puff || 0) * (1 - u * u)); });
  const rim = (ca, cy, ra, ry, off, rot, sq, r, m, p) => { const P = []; for (let i = 0; i < 36; i++) { const t = i / 36 * Math.PI * 2, e = 2 / (sq || 2.6), c = Math.cos(t), s = Math.sin(t), px = Math.sign(c) * Math.pow(Math.abs(c), e) * ra, py = Math.sign(s) * Math.pow(Math.abs(s), e) * ry, k = Math.cos(rot || 0), q = Math.sin(rot || 0); P.push(at(ca + (px * k - py * q / 5), cy + (px * 5 * q + py * k), off)); } add(p, tube(P, r, 72, true), m); };
  const two = f => [-1, 1].forEach(f);

  /* The head form, so the mask has something to sit on. */
  const head = part('head');
  { const pr = lin, R = y => pr([[-5.2, 2.2], [-3.5, 3.1], [0, 3.8], [3, 4.1], [5.4, 3.6], [6.8, 2.2], [7.35, 0.05]], y), B = y => pr([[-5.2, 1.6], [-3.5, 2.8], [0, 4.5], [3, 5.1], [5.4, 4.4], [6.8, 2.6], [7.35, 0.05]], y);
    add(head, mesh(48, 56, (u, v) => { const y = -5.2 + 12.55 * Math.sin(u * Math.PI / 2), a = v * Math.PI * 2; return [R(y) * Math.sin(a), y, (Math.cos(a) > 0 ? Math.min(B(y), 3.9) : B(y)) * Math.cos(a) - 0.3]; }), HEAD);
    add(head, new T.CylinderGeometry(2.1, 2.5, 1.7, 40), HEAD, 0, -5.3, -1.1); }

  /* The lens: one wide wrap with a notch for the nose. */
  const LA = 1.22, lo = a => 0.35 + 1.15 * Math.exp(-Math.pow(a / 0.24, 2)) + 0.55 * ease((Math.abs(a) - 0.75) / 0.5), hi = a => 3.75 - 0.75 * ease((Math.abs(a) - 0.7) / 0.55);
  const ln = part('glare');
  add(ln, mesh(20, 90, (u, v) => { const a = -LA + 2 * LA * v; return at(a, lo(a) + (hi(a) - lo(a)) * u, 0.05); }), LENS);
  if (glare === 3) add(ln, mesh(3, 60, (u, v) => { const a = -LA * 0.92 + 2 * LA * 0.92 * v; return at(a, hi(a) - 0.5 + 0.12 * u, 0.09); }), STEEL);
  const edge = (inset, off) => { const P = [], n = 44; for (let i = 0; i <= n; i++) { const a = (-LA + inset * 0.2) + 2 * (LA - inset * 0.2) * i / n; P.push(at(a, hi(a) - inset, off)); } for (let i = n; i >= 0; i--) { const a = (-LA + inset * 0.2) + 2 * (LA - inset * 0.2) * i / n; P.push(at(a, lo(a) + inset, off)); } return P; };
  const fr = part('frame'); add(fr, tube(edge(0, 0.1), 0.3, 220, true), SHELL); add(fr, tube(edge(0.17, 0.24), 0.085, 220, true), TRIM);

  /* The shell: brow, cheeks, snout and chin in one piece, meeting the frame. */
  const sh = part('weight'), SA = 1.8, bot = a => -4.9 + 3.3 * Math.pow(Math.abs(a) / SA, 2.1), topOf = a => Math.abs(a) < LA ? lo(a) : lo(LA) + (hi(LA) + 0.25 - lo(LA)) * ease((Math.abs(a) - LA) / 0.12);
  add(sh, mesh(44, 120, (u, v) => { const a = -SA + 2 * SA * v, y = bot(a) + (topOf(a) - bot(a)) * u; return at(a, y, 0.02 + 0.1 * Math.sin(Math.PI * u)); }), SHELL);
  add(sh, mesh(8, 90, (u, v) => { const a = -SA + 2 * SA * v, y0 = Math.abs(a) < LA ? hi(a) : hi(LA) + 0.1, q = at(a, y0 + (4.55 - 0.5 * Math.pow(a / SA, 2) - y0) * u, 0.05 - 0.3 * u * u); return q; }), SHELL);        // brow
  { const P = []; for (let i = 0; i <= 50; i++) { const a = -SA + 2 * SA * i / 50; P.push(at(a, bot(a), 0.03)); } add(sh, tube(P, 0.16, 120), SHELL); }
  add(sh, mesh(4, 60, (u, v) => { const a = -SA + 2 * SA * v; return at(a, bot(a) + 0.1, -0.1 - 0.8 * u); }), FOAM);
  two(s => { add(sh, mesh(10, 20, (u, v) => { const t = v, y = -3.9 + 3.6 * t + 0.0, a = s * (0.62 + 0.55 * t), w = 0.34 * Math.sin(Math.PI * clamp(t * 0.92 + 0.04, 0, 1)); return at(a + s * (u - 0.5) * w, y + (u - 0.5) * 0.55, 0.16 + 0.14 * Math.sin(Math.PI * u)); }), TRIM); });        // a swept blade down each cheek
  if (wt >= 2) two(s => { for (let i = 0; i < wt; i++) add(sh, pill(s * (1.42 - i * 0.02), 0.4 - i * 0.72, 0.085, 0.24, 0.17, s * 0.5, 3), HOLE); });        // lighter shells are cut away

  /* Ears and strap. */
  const er = part('ears'), EM = wt >= 3 ? CARBON : SHELL;
  two(s => { add(er, mesh(12, 48, (u, v) => { const t = v * Math.PI * 2, c = Math.cos(t), q = Math.sin(t), k = s * (1.93 + 0.5 * u * Math.sign(c) * Math.pow(Math.abs(c), 0.8)), y = -0.3 + 2.35 * u * Math.sign(q) * Math.pow(Math.abs(q), 0.8); const r = 4.3 + 0.5 * (1 - Math.pow(u, 3)); return [r * Math.sin(k), y, 4.5 * Math.cos(k) ]; }), EM);
    for (let i = 0; i < 3; i++) { const y = 0.55 - i * 0.85, k = s * 1.95; add(er, new T.CapsuleGeometry(0.15, 0.95, 4, 10), HOLE, 4.8 * Math.sin(k), y, 4.5 * Math.cos(k), Math.PI / 2, 0, 0); } });
  add(er, mesh(4, 90, (u, v) => { const a = 1.5 + (Math.PI * 2 - 3.0) * v; return [4.5 * Math.sin(a), 1.5 + 1.5 * u + 0.25 * Math.sin(Math.PI * v), 5.55 * Math.cos(a) - (Math.cos(a) < 0 ? 0 : 0.2)]; }), STRAP);
  add(er, mesh(2, 90, (u, v) => { const a = 1.5 + (Math.PI * 2 - 3.0) * v; return [4.54 * Math.sin(a), 2.05 + 0.4 * u + 0.25 * Math.sin(Math.PI * v), 5.6 * Math.cos(a) - (Math.cos(a) < 0 ? 0 : 0.2)]; }), TRIM);

  /* Shape: a visor, nothing, a ridge over the top, or a heavy jaw. */
  const lk = part('look');
  if (st === 0) {      // the visor: a solid peak, tipped down over the lens, with a trim lip and two ribs
    const V = (a, u, h) => { const q = at(a, 4.2, 0.12), r = Math.pow(Math.max(0, Math.cos(a / 1.08 * Math.PI / 2)), 0.6); return [q[0] * (1 + 0.02 * u), q[1] + (h || 0) + 0.3 * Math.cos(a) - u * r * 0.95 + 0.25 * Math.sin(u * Math.PI), q[2] + u * (0.25 + 2.7 * r)]; };
    [0.16, -0.16].forEach(h => add(lk, mesh(12, 60, (u, v) => V(-1.08 + 2.16 * v, u, h)), SHELL));
    const P = []; for (let i = 0; i <= 40; i++) P.push(V(-1.08 + 2.16 * i / 40, 1)); add(lk, tube(P, 0.2, 90), TRIM);
    two(s => { const R = []; for (let i = 0; i <= 10; i++) R.push(V(s * 0.3, 0.1 + 0.8 * i / 10, 0.2)); add(lk, tube(R, 0.1, 24), TRIM); });
  }
  if (st === 2) [-0.55, 0, 0.55].forEach(x => { const P = []; for (let i = 0; i <= 20; i++) { const t = i / 20 * 2.05, k = x * 1.9; P.push([k * (1 + 0.15 * Math.sin(t)), 3.9 + 3.75 * Math.sin(t) * (1 - 0.06 * Math.abs(x)), 4.75 - 0.25 * Math.abs(x) - 5.1 * (1 - Math.cos(t))]); } add(lk, tube(P, x ? 0.3 : 0.48, 50), x ? SHELL : TRIM); });
  if (st === 3) { add(lk, pill(0, -3.9, 0.55, 0.85, 0.24, 0, 4, 0.18), TRIM); two(s => { add(lk, pill(s * 0.95, -2.9, 0.2, 0.95, 0.2, s * 0.35, 4, 0.16), SHELL); }); }

  /* Airflow: the vents in the snout and cheeks. */
  const av = part('air'), slot = (a, y, ra, ry, rot, trim) => { add(av, pill(a, y, ra, ry, 0.15, rot, 3.2), HOLE); if (trim) rim(a, y, ra, ry, 0.15, rot, 3.2, 0.06, TRIM, av); };
  [0, 1, 2].forEach(i => slot(0, -1.0 - i * 0.72, 0.24 - i * 0.02, air >= 2 ? 0.25 : 0.14, 0, air >= 2));
  if (air >= 1) two(s => [0, 1, 2].forEach(i => slot(s * (0.5 + i * 0.03), -0.95 - i * 0.72, 0.13, air >= 2 ? 0.24 : 0.16, s * 0.25, air >= 2)));
  if (air >= 2) two(s => [0, 1].forEach(i => slot(s * (0.3 + i * 0.28), -3.35 + i * 0.2, 0.1, 0.34, s * 0.3, true)));
  if (air >= 3) two(s => { const q = at(s * 0.98, -1.55, 0.35), m = new T.Group(); m.position.set(q[0], q[1], q[2]); m.rotation.set(0.1, s * 0.62, 0); av.add(m); add(m, new T.CylinderGeometry(0.82, 0.62, 1.5, 28, 1, true), CARBON, 0, 0, 0, Math.PI / 2); add(m, new T.TorusGeometry(0.82, 0.1, 10, 36), TRIM, 0, 0, 0.75); add(m, new T.CircleGeometry(0.78, 28), HOLE, 0, 0, 0.3); for (let i = 0; i < 3; i++) add(m, new T.BoxGeometry(1.5, 0.07, 0.1), STEEL, 0, 0, 0.55, 0, 0, i * Math.PI / 3); });

  /* Anti-fog: a second pane, then vents along the brow, then a small fan on top. */
  const fg = part('fog');
  if (fog >= 1) add(fg, tube(edge(0.34, 0.1), 0.045, 220, true), STEEL);
  if (fog >= 2) for (let i = -3; i <= 3; i++) if (i || fog < 3) add(fg, pill(i * 0.27, 4.05 - 0.05 * Math.abs(i), 0.085, 0.13, 0.14, 0, 3), HOLE);
  if (fog >= 3) { const m = new T.Group(); m.position.set(0, st === 0 ? 5.3 : 4.75, 4.35); m.rotation.x = -0.3; fg.add(m); add(m, new T.BoxGeometry(2.5, 1.35, 0.9), CARBON, 0, 0, -0.1); add(m, new T.TorusGeometry(0.5, 0.09, 10, 32), TRIM, 0, 0, 0.38); add(m, new T.CircleGeometry(0.48, 24), HOLE, 0, 0, 0.37); for (let i = 0; i < 5; i++) { const b = add(m, new T.BoxGeometry(0.16, 0.42, 0.05), STEEL, Math.sin(i * 1.2566) * 0.24, Math.cos(i * 1.2566) * 0.24, 0.4); b.rotation.z = -i * 1.2566 + 0.5; } two(s => add(m, new T.CylinderGeometry(0.12, 0.12, 0.1, 12), STEEL, s * 0.95, 0, 0.38, Math.PI / 2)); }

  // Our own mark: a paint splat on each temple.
  two(s => [[1.42, 2.15, 0.07, 0.3], [1.34, 2.55, 0.025, 0.11], [1.5, 2.6, 0.02, 0.09], [1.52, 1.75, 0.024, 0.11]].forEach(d => add(lk, pill(s * d[0], d[1], d[2], d[3], 0.19, 0, 2), TRIM)));

  const hot = { weight: sh, fog: fg, air: av }[o.sel]; if (hot) { const team = new T.Color(o.color || '#e0245e'); hot.traverse(m => { if (m.isMesh && m.material !== HOLE) { m.material = m.material.clone(); m.material.emissive = team; m.material.emissiveIntensity = 0.018; } }); }
  // Small enough to stand on the table, and turned a quarter so it faces the same way as the marker when the page opens.
  const box = new T.Box3().setFromObject(g), c = box.getCenter(new T.Vector3()), size = box.getSize(new T.Vector3()); g.children.forEach(ch => { ch.position.x -= c.x; ch.position.y -= c.y; ch.position.z -= c.z + 0.6; });
  const out = new T.Group(); g.scale.setScalar(11.9 / size.y); g.position.y = -1.6; g.rotation.y = 1.0; out.add(g);
  out.userData.size = size; out.userData.view = 19.5; out.userData.sway = [-2.0, 0];      // it turns from side to side, so the face is always in view
  return out;
}
