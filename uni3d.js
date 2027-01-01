/* The team uniform in 3D, for the gear room, on the same turntable as the marker, the shoe and the mask. The jersey (or,
   on the Pants tab, the pants) hangs on a dark display stand. The front and back are the same painted pictures the
   players wear in matches. Every shape is built here; nothing is downloaded and no real maker's kit or mark is copied.

   o: { pat, c1, c2, c3, seed   pattern, jersey colours, pants colour
        st       neck: 0 crew, 1 V, 2 hood, 3 collar
        jersey, pants, pads  0-3: the parts, stock first
        num, name, chest     what is printed on it
        fill, text           the game's own painters (PB.kitFill, PB.kitText)
        sel      'jersey' | 'pants' | 'pads' | 'look': which part is open } */
export function buildUni(T, o) {
  const g = new T.Group(), int = (v, m) => Math.max(0, Math.min(m, v | 0)), st = int(o.st, 3), J = int(o.jersey, 3), PN = int(o.pants, 3), PD = int(o.pads, 3);
  const c1 = o.c1 || '#e0245e', c2 = o.c2 || '#ffffff', c3 = o.c3 || '#2b3036', mat = (color, rough, metal, more) => new T.MeshStandardMaterial(Object.assign({ color: new T.Color(color), roughness: rough, metalness: metal || 0, side: T.DoubleSide }, more || {}));
  // The weave: a fine knit with soft folds, as height only, so the light finds it without changing the colours.
  const knit = (rep, folds) => { const c = document.createElement('canvas'); c.width = c.height = 512; const x = c.getContext('2d'); x.fillStyle = '#808080'; x.fillRect(0, 0, 512, 512); let sd = 11 + folds; const r = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    for (let i = 0; i < folds; i++) { const a = r() * 512, b = r() * 512, w = 30 + r() * 60, l = 80 + r() * 200, k = r() < 0.5 ? '255,255,255' : '0,0,0'; x.save(); x.translate(a, b); x.rotate((r() - 0.5) * 1.3); x.scale(w / l, 1); const gr = x.createRadialGradient(0, 0, 0, 0, 0, l / 2); gr.addColorStop(0, `rgba(${k},.26)`); gr.addColorStop(0.5, `rgba(${k},.1)`); gr.addColorStop(1, `rgba(${k},0)`); x.fillStyle = gr; x.beginPath(); x.arc(0, 0, l / 2, 0, 7); x.fill(); x.restore(); }
    for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) { x.fillStyle = (i + j) % 2 ? 'rgba(0,0,0,.10)' : 'rgba(255,255,255,.08)'; x.fillRect(i * 4, j * 4, 3, 3); }
    const t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(rep, rep); t.anisotropy = 4; return t; };
  const sheen = [0.9, 0.78, 0.66, 0.52][J];
  const SLEEVE = mat(c1, sheen, 0, { bumpMap: knit(1, 26), bumpScale: 2.2 }), TRIM = mat(c2, 0.6), PANTS = mat(c3, [0.9, 0.8, 0.5, 0.36][PN], PN === 3 ? 0.15 : 0, { bumpMap: knit(1, 34), bumpScale: 2.6 }), SIDE = mat(c2, 0.55);
  const DARK = mat(0x0c0e10, 1), STAND = mat(0x2b3138, 0.5, 0.6), PAD = mat(0x1c2025, 0.7), MESH = mat(0x101316, 0.95), CARBON = new T.MeshPhysicalMaterial({ color: 0x1d2126, roughness: 0.3, metalness: 0.5, clearcoat: 1, side: T.DoubleSide }), STEEL = mat(0xb9c0c7, 0.3, 1);
  const part = n => { const p = new T.Group(); p.name = n; g.add(p); return p; };
  const add = (p, geo, m, x, y, z, rx, ry, rz) => { const k = new T.Mesh(geo, m); k.position.set(x || 0, y || 0, z || 0); k.rotation.set(rx || 0, ry || 0, rz || 0); p.add(k); return k; };
  const lin = (tab, v) => { if (v <= tab[0][0]) return tab[0][1]; for (let i = 1; i < tab.length; i++) if (v <= tab[i][0]) { const p = tab[Math.max(0, i - 2)], q = tab[i - 1], r = tab[i], w = tab[Math.min(tab.length - 1, i + 1)], h = r[0] - q[0], t = (v - q[0]) / h, m0 = (r[1] - p[1]) / Math.max(1e-6, r[0] - p[0]) * h, m1 = (w[1] - q[1]) / Math.max(1e-6, w[0] - q[0]) * h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * q[1] + (t3 - 2 * t2 + t) * m0 + (3 * t2 - 2 * t3) * r[1] + (t3 - t2) * m1; } return tab[tab.length - 1][1]; };
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), two = f => [-1, 1].forEach(f), pw = (v, e) => Math.sign(v) * Math.pow(Math.abs(v), e);
  const mesh = (nu, nv, f, uv) => { const P = [], U = [], I = [], w = nv + 1; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const q = f(i / nu, j / nv), t = uv ? uv(q, i / nu, j / nv) : [j / nv, i / nu]; P.push(q[0], q[1], q[2]); U.push(t[0], t[1]); }
    for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * w + j, b = a + w; I.push(a, b, a + 1, b, b + 1, a + 1); } const e = new T.BufferGeometry(); e.setAttribute('position', new T.Float32BufferAttribute(P, 3)); e.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); e.setIndex(I); e.computeVertexNormals(); return e; };
  // Two halves, or a tube closed on itself, meet without a hard line.
  const shut = (e, nu, nv) => { const n = e.attributes.normal, w = nv + 1; for (let i = 0; i <= nu; i++) { const a = i * w, b = a + nv, v = new T.Vector3(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } return e; };
  const tube = (pts, r, seg, sh) => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], p[2])), !!sh), seg || 32, r, 8, !!sh);
  // A sleeve or a trouser leg: a tube that follows a line and changes thickness. rad(t) gives [across, front to back].
  const limb = (pts, rad) => { const cv = new T.CatmullRomCurve3(pts.map(p => new T.Vector3(p[0], p[1], p[2]))), F = new T.Vector3(0, 0, 1); return (t, a, off) => { const c = cv.getPoint(clamp(t, 0, 1)), d = cv.getTangent(clamp(t, 0, 1)), s = new T.Vector3().crossVectors(d, F).normalize(), f = new T.Vector3().crossVectors(s, d).normalize(), r = rad(t); return [c.x + s.x * Math.cos(a) * (r[0] + off) + f.x * Math.sin(a) * (r[1] + off), c.y + s.y * Math.cos(a) * (r[0] + off) + f.y * Math.sin(a) * (r[1] + off), c.z + s.z * Math.cos(a) * (r[0] + off) + f.z * Math.sin(a) * (r[1] + off)]; }; };
  const whole = (L, t0, t1, off, nu) => shut(mesh(nu || 50, 36, (u, v) => L(t0 + (t1 - t0) * u, v * Math.PI * 2, off)), nu || 50, 36);
  const patch = (L, t, a, rt, ra, off, puff, sq) => mesh(8, 36, (u, v) => { const k = v * Math.PI * 2, e = 2 / (sq || 3); return L(t + pw(Math.sin(k), e) * rt * u, a + pw(Math.cos(k), e) * ra * u, off + (puff || 0) * (1 - u * u)); });
  const TAU = Math.PI * 2, showPants = o.sel === 'pants';

  if (!showPants) {
    /* ---- The jersey ---- */
    const H = 9.0, W = y => lin([[0, 3.75], [1.5, 3.55], [3.4, 3.5], [5.4, 3.95], [6.7, 4.15], [7.5, 3.75], [8.2, 2.75], [8.75, 1.8], [9, 1.5]], y), D = y => lin([[0, 2.25], [1.5, 2.1], [3.4, 2.15], [5.4, 2.45], [6.7, 2.25], [7.5, 1.9], [8.2, 1.6], [8.75, 1.45], [9, 1.38]], y);
    const B = (y, a, off) => { off = off || 0; const fold = (0.05 * Math.sin(a * 7 + y * 1.3) + 0.04 * Math.sin(a * 11 - y * 2.1)) * clamp(1 - y / 5, 0, 1); return [(W(y) + off + fold) * pw(Math.cos(a), 0.86), y + (y > 7.2 && Math.sin(a) > 0 ? -0.5 * (y - 7.2) / 1.8 * Math.sin(a) : 0), (D(y) + off + fold) * pw(Math.sin(a), 0.86)]; };   // a: 0 his left side, PI/2 the front; the neck sits lower in front
    const paint = back => { const c = document.createElement('canvas'); c.width = c.height = 1024; const x = c.getContext('2d'), kit = { pat: o.pat, c1, c2, seed: o.seed };
      if (o.fill) o.fill(x, 0, 0, 1024, 1024, kit, back); else { x.fillStyle = c1; x.fillRect(0, 0, 1024, 1024); }
      x.fillStyle = c2; x.fillRect(0, 980, 1024, 44); x.fillStyle = 'rgba(0,0,0,.25)'; x.fillRect(0, 976, 1024, 4);
      if (o.text) { if (back) { o.text(x, String(o.name || '').toUpperCase(), 512, 300, 104, 560, kit); o.text(x, String(o.num), 512, 590, 420, 620, kit); } else { o.text(x, String(o.chest || '').toUpperCase(), 512, 350, 120, 600, kit); o.text(x, String(o.num), 512, 590, 260, 400, kit); } }
      const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
    const body = part('jersey'), fold = knit(2, 30);
    [0, 1].forEach(bk => { const m = mat('#ffffff', sheen, 0, { map: paint(!!bk), bumpMap: fold, bumpScale: 2 }); add(body, mesh(70, 60, (u, v) => B(H * u, (bk ? Math.PI : 0) + v * Math.PI), q => [0.5 + (bk ? -1 : 1) * q[0] / 8.6, q[1] / H]), m); });
    two(s => { const P = []; for (let i = 0; i <= 30; i++) P.push(B(0.05 + 5.6 * i / 30, s > 0 ? 0 : Math.PI, 0.01)); add(body, tube(P, 0.05, 50), TRIM); });      // the side seams
    { const P = []; for (let i = 0; i < 60; i++) P.push(B(0.02, i / 60 * TAU)); add(body, tube(P, 0.09, 120, true), TRIM); }
    add(body, mesh(1, 48, (u, v) => { const q = B(0.15, v * TAU, -0.06); return [q[0] * u, q[1], q[2] * u]; }), DARK);

    /* Sleeves, hanging a little away from the body. */
    const arm = s => limb([[s * 2.0, 6.75, 0], [s * 3.9, 6.3, 0], [s * 5.35, 4.3, 0.1], [s * 6.0, 2.2, 0.45], [s * 6.45, 0.2, 0.95]], t => { const r = lin([[0, 0.7], [0.1, 1.05], [0.22, 1.4], [0.32, 1.42], [0.5, 1.18], [0.58, 1.2], [0.8, 0.98], [1, 0.72]], t) + 0.035 * Math.sin(t * 46) * clamp((t - 0.35) * 3, 0, 1); return [r, r * 0.98]; });
    const cuff = part('cuffs'); two(s => { const A = arm(s); add(body, whole(A, 0, 0.93, 0, 90), SLEEVE); add(cuff, whole(A, 0.92, 1, 0.06, 8), TRIM); add(cuff, mesh(1, 30, (u, v) => { const c = A(1, 0, 0), d = A(1, Math.PI, 0), q = A(1, v * TAU, 0); return [0, 1, 2].map(i => (c[i] + d[i]) / 2 * (1 - u) + q[i] * u); }), DARK); add(cuff, whole(A, 0.43, 0.46, 0.03, 4), TRIM); });

    /* The cloth: open mesh, then vents up the sides, then a heat-moving panel with light seams. */
    const jv = part('jerseyparts'), flank = (y, ry, ra, m, off) => two(s => add(jv, mesh(8, 36, (u, v) => { const k = v * TAU; return B(y + pw(Math.sin(k), 0.7) * ry * u, (s > 0 ? 0 : Math.PI) + pw(Math.cos(k), 0.7) * ra * u, off); }), m));
    if (J >= 1) { flank(3.2, 2.4, 0.3, MESH, 0.05); flank(3.2, 1.9, 0.18, SLEEVE, 0.08); }
    if (J >= 2) two(s => { const A = arm(s); [0.5, 0.54, 0.58].forEach(t => add(jv, patch(A, t, s > 0 ? Math.PI : 0, 0.012, 0.75, 0.05), MESH)); [7.35, 7.62].forEach(y => { const P = []; for (let i = 0; i <= 14; i++) P.push(B(y, s > 0 ? 0.5 + i * 0.045 : Math.PI - 0.5 - i * 0.045, 0.03)); add(jv, tube(P, 0.05, 24), STEEL); }); });
    if (J >= 3) two(s => { const GLOW = mat(c2, 0.4, 0, { emissive: new T.Color(c2), emissiveIntensity: 0.55 }), P = []; for (let i = 0; i <= 24; i++) P.push(B(0.3 + 6.2 * i / 24, s > 0 ? 0.42 : Math.PI - 0.42, 0.05)); add(jv, tube(P, 0.07, 40), GLOW); const A = arm(s), Q = []; for (let i = 0; i <= 20; i++) Q.push(A(0.22 + 0.68 * i / 20, Math.PI / 2, 0.05)); add(jv, tube(Q, 0.07, 40), GLOW); });

    /* Padding: elbows, then shoulders, then ribs and forearms. */
    const pd = part('pads'), ribbed = (A, t, a, rt, ra, n) => { add(pd, patch(A, t, a, rt, ra, 0.05, 0.3), PAD); for (let i = 0; i < n; i++) add(pd, patch(A, t + (i - (n - 1) / 2) * rt * 0.55, a, rt * 0.13, ra * 0.72, 0.3, 0.1), TRIM); };
    if (PD >= 1) two(s => ribbed(arm(s), 0.62, s > 0 ? Math.PI + 0.75 : -0.75, 0.09, 0.85, 3));
    if (PD >= 2) two(s => { const A = arm(s), up = s > 0 ? Math.PI : 0; add(pd, patch(A, 0.3, up, 0.115, 1.0, 0.05, 0.3, 2.6), CARBON); add(pd, patch(A, 0.3, up, 0.08, 0.16, 0.33, 0.06, 3), TRIM); });
    if (PD >= 3) two(s => { const A = arm(s); ribbed(A, 0.8, s > 0 ? Math.PI + 0.3 : -0.3, 0.075, 0.8, 3); for (let i = 0; i < 4; i++) add(pd, mesh(6, 30, (u, v) => { const k = v * TAU; return B(1.5 + i * 0.95 + pw(Math.sin(k), 0.7) * 0.36 * u, (s > 0 ? 0.5 : Math.PI - 0.5) + pw(Math.cos(k), 0.7) * 0.2 * u, 0.05 + 0.11 * (1 - u * u)); }), CARBON); });

    /* The neck. */
    const nk = part('look'), rim = (off, dy, v) => { const P = []; for (let i = 0; i < 60; i++) { const a = i / 60 * TAU, q = B(H - 0.02, a, off); const d = v ? Math.pow(Math.max(0, Math.sin(a)), 7) : 0; P.push([q[0] * (1 - 0.1 * d), q[1] + dy - 1.25 * d, q[2] + 0.42 * d]); } return P; };
    add(nk, mesh(1, 48, (u, v) => { const q = B(H - 0.05, v * TAU, -0.05); return [q[0] * u, q[1] - 0.12, q[2] * u]; }), DARK);
    if (st === 1) { const s = new T.Shape(); s.moveTo(-0.95, 0); s.lineTo(0.95, 0); s.lineTo(0, -1.55); s.closePath(); add(nk, new T.ShapeGeometry(s), DARK, 0, 8.5, 1.62, -0.42); }
    if (st !== 3) add(nk, tube(rim(0.02, 0, st === 1), st === 2 ? 0.2 : 0.17, 120, true), TRIM);
    if (st === 3) { add(nk, shut(mesh(8, 48, (u, v) => { const q = B(H - 0.05, v * TAU, 0.05 - 0.12 * u); return [q[0], q[1] + 1.05 * u, q[2]]; }), 8, 48), TRIM); add(nk, tube(rim(-0.07, 1.02), 0.08, 90, true), SLEEVE); add(nk, new T.BoxGeometry(0.16, 2.0, 0.1), STEEL, 0, 8.45, 1.62, -0.2); add(nk, new T.BoxGeometry(0.22, 0.42, 0.12), TRIM, 0, 7.5, 1.95, -0.25); }
    if (st === 2) { add(nk, shut(mesh(26, 48, (u, v) => { const a = v * TAU, k = u * Math.PI * 2, back = clamp(0.5 - 0.62 * Math.sin(a), 0, 1), r = 0.24 + 0.72 * back, q = B(H - 0.25, a, 0.2 + 0.35 * back); return [q[0] * (1 + 0.22 * Math.cos(k) * r), q[1] + 0.12 + 0.35 * back + Math.sin(k) * r * 0.8, q[2] + (q[2] < 0 ? -1 : 0.4) * Math.cos(k) * r * 0.55]; }), 26, 48), SLEEVE); two(s => { add(nk, tube([[s * 0.55, 8.35, 1.7], [s * 0.65, 7.6, 2.15], [s * 0.6, 6.7, 2.45]], 0.06, 20), TRIM); add(nk, new T.CylinderGeometry(0.085, 0.085, 0.32, 10), STEEL, s * 0.6, 6.55, 2.48); }); }

    /* The stand: a neck stub and a pole. */
    const sd = part('stand'); add(sd, new T.CylinderGeometry(0.95, 1.15, 1.5, 32), STAND, 0, 9.1, -0.05); add(sd, new T.SphereGeometry(0.95, 28, 12, 0, 7, 0, Math.PI / 2), STAND, 0, 9.84, -0.05).scale.set(1, 0.35, 1); add(sd, new T.CylinderGeometry(0.28, 0.28, 2.4, 20), STAND, 0, -1.1, 0);
  } else {
    /* ---- The pants ---- */
    const pt = part('pants'), CR = 6.1, hipW = y => lin([[CR - 1.15, 2.9], [5.9, 3.32], [7.4, 3.42], [8.6, 3.05], [9.8, 2.75]], y), hipD = y => lin([[CR - 1.15, 1.35], [5.9, 1.82], [7.4, 2.12], [8.6, 2.0], [9.8, 1.75]], y);
    const Hp = (y, a, off) => [(hipW(y) + (off || 0)) * pw(Math.cos(a), 0.84), y, (hipD(y) + (off || 0)) * pw(Math.sin(a), 0.84)];
    add(pt, shut(mesh(30, 64, (u, v) => { const a = v * TAU, low = CR - 0.15 - 1.0 * Math.pow(Math.abs(Math.cos(a)), 1.5); return Hp(low + (9.8 - low) * u, a); }), 30, 64), PANTS);
    const leg = s => limb([[s * 1.5, 7.9, 0], [s * 1.78, 4.9, 0.1], [s * 2.05, 2.4, 0.25], [s * 2.2, 0.2, -0.02], [s * 2.3, -1.9, -0.2]], t => { const r = lin([[0, 1.2], [0.08, 1.62], [0.16, 1.76], [0.3, 1.68], [0.5, 1.4], [0.62, 1.36], [0.85, 1.2], [1, 0.92]], t) + 0.045 * Math.sin(t * 40 + s) * clamp((t - 0.45) * 2.4, 0, 1); return [r * 0.98, r * 1.06]; });
    const FR = Math.PI / 2;      // which way round the leg is the front; worked out from the leg itself, since the frame turns with the line
    two(s => { const A = leg(s), f0 = A(0.5, FR, 0)[2] > A(0.5, -FR, 0)[2] ? FR : -FR, out = A(0.5, 0, 0)[0] * s > A(0.5, Math.PI, 0)[0] * s ? 0 : Math.PI;
      add(pt, whole(A, 0, 0.95, 0, 90), PANTS); add(pt, whole(A, 0.935, 1, 0.07, 8), SIDE); add(pt, mesh(1, 30, (u, v) => { const c = A(1, 0, 0), d = A(1, Math.PI, 0), q = A(1, v * TAU, 0); return [0, 1, 2].map(i => (c[i] + d[i]) / 2 * (1 - u) + q[i] * u); }), DARK);
      add(pt, mesh(50, 6, (u, v) => A(0.2 + 0.72 * u, out + (v - 0.5) * 0.42, 0.035)), SIDE);                                     // the stripe down the side
      add(pt, patch(A, 0.555, f0, 0.1, 0.72, 0.03, 0.22), PAD); [-1, 0, 1].forEach(i => add(pt, patch(A, 0.555 + i * 0.05, f0, 0.011, 0.52, 0.22, 0.08), SIDE));          // the knee, on every pair
      const pp = part(s < 0 ? 'pantsparts' : 'pantsparts2');
      if (PN >= 1) { add(pp, patch(A, 0.25, f0 + (out === 0 ? -1 : 1) * (f0 > 0 ? 0.75 : -0.75), 0.13, 0.42, 0.04, 0.2), PAD); add(pp, patch(A, 0.78, f0, 0.1, 0.5, 0.03, 0.16), PAD); }
      if (PN >= 2) { for (let i = 0; i < 2; i++) add(pp, whole(A, 0.69 + i * 0.19, 0.705 + i * 0.19, 0.05, 3), STEEL); const P = []; for (let i = 0; i <= 16; i++) P.push(A(0.1 + 0.3 * i / 16, out + 0.34 * (f0 > 0 ? 1 : -1), 0.05)); add(pp, tube(P, 0.055, 30), STEEL); }      // taped seams and a sealed pocket
      if (PN >= 3) { add(pp, whole(A, 0.715, 0.87, 0.13, 20), CARBON); [0.75, 0.79, 0.83].forEach(t => add(pp, patch(A, t, f0, 0.009, 0.9, 0.16, 0.05), SIDE)); add(pp, patch(A, 0.555, f0, 0.075, 0.5, 0.3, 0.14), CARBON); }      // storm gaiters
      const mk = [[0, 0, 0.032, 0.2], [0.045, 0.2, 0.012, 0.08], [-0.04, 0.24, 0.011, 0.07], [0.03, -0.24, 0.012, 0.07]]; if (s > 0) mk.forEach(d => add(pt, patch(A, 0.24 + d[0], f0 + d[1], d[2], d[3], 0.045, 0, 2), SIDE));      // our own mark: a paint splat
    });
    add(pt, shut(mesh(6, 64, (u, v) => Hp(9.1 + 0.85 * u, v * TAU, 0.08)), 6, 64), SIDE); add(pt, mesh(1, 48, (u, v) => { const q = Hp(9.75, v * TAU, 0); return [q[0] * u, q[1], q[2] * u]; }), DARK);
    add(pt, new T.BoxGeometry(1.1, 0.72, 0.2), STEEL, 0, 9.52, 1.9); add(pt, new T.BoxGeometry(0.7, 0.36, 0.22), PAD, 0, 9.52, 1.94);
    { const P = []; for (let i = 0; i <= 12; i++) P.push(Hp(9.0 - 2.9 * i / 12, FR, 0.03)); add(pt, tube(P, 0.05, 30), PAD); }
    two(s => { const P = []; for (let i = 0; i <= 10; i++) P.push(Hp(8.9 - 1.5 * i / 10, s > 0 ? FR - 0.35 - 0.09 * i : FR + 0.35 + 0.09 * i, 0.03)); add(pt, tube(P, 0.055, 24), SIDE); });
  }

  // Centre it on its own pole, and let it turn all the way round: it has a back worth seeing.
  const box = new T.Box3().setFromObject(g), c = box.getCenter(new T.Vector3()), size = box.getSize(new T.Vector3()); g.children.forEach(ch => { ch.position.y -= c.y; });
  const out = new T.Group(), k = Math.min((showPants ? 10.7 : 11.3) / size.y, 15.5 / size.x); g.scale.setScalar(k); g.position.y = showPants ? -1.9 : -1.65; out.add(g);
  out.userData.size = size; out.userData.view = 19.5;
  return out;
}
