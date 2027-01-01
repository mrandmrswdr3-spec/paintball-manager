/* The rooms inside your complex, in 3D: the locker room, the gym, the coach's office and the trophy room. The manager's
   Complex page shows them; you stand in the room and drag to look round. Everything is plain shapes and words drawn here:
   no real brands, nothing downloaded.

   buildRoom(THREE, K, kind, o) gives { g, cam } where cam = { at: [x, y, z], yaw, range, pitch, fov, spots }.
   o: color, name        team colour and name
      players            [{ n: last name, num }] for the locker room
      jersey(ctx, w, h, player)   draws a jersey (the game's own drawing)
      lens, shell        mask colours
      gym                gym level, 1 to 3
      screen             lines for the office screen
      cases              [{ t: title, s: small line, cups: [rank, ...] }] one for each season, oldest first
      best               the rank of the best trophy ever won, or -1 */
export function buildRoom(THREE, K, kind, o) {
  const { tm, mat, MAT, bx, cy, part } = K, g = new THREE.Group(), col = o.color || '#e0245e', name = String(o.name || 'Home').toUpperCase().slice(0, 18), ink = '#14171a';
  const you = mat(col), dark = mat(0x23272b), cream = mat(0xe8e2d0), steel = mat(0x8a9198), black = mat(0x15181b);
  const wood = tm('planks', 0x8a5a34, 1.6), wood2 = tm('planks', 0x5b3a22, 1.6), glow = MAT.glow || (MAT.glow = new THREE.MeshBasicMaterial({ color: 0xfff0c4 }));
  const shiny = (k, c, s) => MAT[k] || (MAT[k] = new THREE.MeshPhongMaterial({ color: c, specular: s, shininess: 70 }));
  const METAL = [shiny('bronze', 0xb8713a, 0xffc890), shiny('silver', 0xb9c3cb, 0xffffff), shiny('gold', 0xe0a81c, 0xfff2b0)];
  const chrome = shiny('chrome', 0x9aa4ac, 0xffffff);
  const grp = (x, y, z, ry, to) => { const q = new THREE.Group(); q.position.set(x, y, z); if (ry) q.rotation.y = ry; (to || g).add(q); return q; };
  // a flat picture drawn on a canvas; it belongs to this room and is thrown away with it
  const flat = (to, w, h, px, x, y, z, draw, clear) => { const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w); draw(c.getContext('2d'), c.width, c.height);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: !!clear, alphaTest: clear ? 0.4 : 0 })); m.position.set(x, y, z); m.userData.own = 1; to.add(m); return m; };
  const fit = (x, t, w, s, f) => { do { x.font = '900 ' + s + 'px ' + (f || '"Arial Black", Impact, Arial, sans-serif'); s -= 2; } while (x.measureText(t).width > w && s > 10); };
  const words = (to, w, h, x, y, z, lines, bg, fg, px) => flat(to, w, h, px || 512, x, y, z, (c, W, H) => { if (bg) { c.fillStyle = bg; c.fillRect(0, 0, W, H); } c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = fg;
    const n = lines.length, big = n > 1 ? 0.52 : 1; let y0 = 0; lines.forEach((t, i) => { const hh = H * (i ? (1 - big) / (n - 1) : big); fit(c, t, W * 0.92, Math.round(hh * 0.74)); c.fillText(t, W / 2, y0 + hh / 2 + hh * 0.04); y0 += hh; }); }, !bg);
  const light = (x, y, z, c, i, d) => { const l = new THREE.PointLight(c, i, d, 1.6); l.position.set(x, y, z); g.add(l); return l; };
  const lamp = (x, z, h, w, d) => { bx(g, w + 0.12, 0.06, d + 0.12, dark, x, h - 0.03, z); bx(g, w, 0.05, d, glow, x, h - 0.07, z); };
  // four walls, a floor and a ceiling round x = 0, z = 0
  const shell = (w, d, h, floor, wall, ceil, front) => { bx(g, w, 0.2, d, floor, 0, -0.1, 0); bx(g, w, 0.2, d, ceil, 0, h + 0.1, 0); if (!front) bx(g, w, h, 0.2, wall, 0, h / 2, -d / 2 - 0.1); bx(g, w, h, 0.2, wall, 0, h / 2, d / 2 + 0.1); [-1, 1].forEach(s => bx(g, 0.2, h, d, wall, s * (w / 2 + 0.1), h / 2, 0)); };
  const glass = (to, w, h, x, y, z) => { const gm = MAT.glass || (MAT.glass = new THREE.MeshBasicMaterial({ color: 0xcfe8ff, transparent: true, opacity: 0.07, depthWrite: false })), sm = MAT.shine || (MAT.shine = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.1, depthWrite: false, side: THREE.DoubleSide }));
    const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), gm); p.position.set(x, y, z); to.add(p);
    [[-0.3, 0.1], [-0.12, 0.04]].forEach(a => { const b = a[1] * w, c = a[0] * w, s = Math.min(w * 0.35, h * 0.3), geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute([c, -h / 2, 0, c + b, -h / 2, 0, c + b + s, h / 2, 0, c, -h / 2, 0, c + b + s, h / 2, 0, c + s, h / 2, 0], 3)); const m = new THREE.Mesh(geo, sm); m.position.set(x, y, z + 0.01); to.add(m); }); };
  const initials = name.split(/\s+/).map(w => w[0]).join('').slice(0, 3);
  const crest = (to, r, x, y, z, lying) => { const m = flat(to, r * 2, r * 2, 256, x, y, z, (c, W) => { c.clearRect(0, 0, W, W); c.fillStyle = '#f4efe2'; c.beginPath(); c.arc(W / 2, W / 2, W * 0.49, 0, 7); c.fill(); c.fillStyle = col; c.beginPath(); c.arc(W / 2, W / 2, W * 0.44, 0, 7); c.fill(); c.fillStyle = '#ffffff'; c.strokeStyle = ink; c.lineWidth = 8; c.lineJoin = 'round'; c.textAlign = 'center'; c.textBaseline = 'middle'; fit(c, initials, W * 0.66, 110); c.strokeText(initials, W / 2, W * 0.53); c.fillText(initials, W / 2, W * 0.53); }, true); if (lying) m.rotation.x = -Math.PI / 2; return m; };
  const chair = (x, z, ry, c) => { const q = grp(x, 0, z, ry); bx(q, 0.5, 0.07, 0.48, c || you, 0, 0.46, 0); bx(q, 0.5, 0.5, 0.06, c || you, 0, 0.78, -0.23); [-1, 1].forEach(a => [-1, 1].forEach(b => bx(q, 0.04, 0.45, 0.04, steel, a * 0.21, 0.22, b * 0.2))); };

  /* A trophy, by how big the title is (0 the smallest, 12 the World Cup). Bronze, then silver, then gold; five shapes. */
  const lathe = (q, pts, m, y) => part(q, new THREE.LatheGeometry(pts.map(p => new THREE.Vector2(p[0], p[1])), 18), m, 0, y, 0);
  const trophy = (to, rank, x, y, z, k) => { const q = grp(x, y, z, 0, to), m = METAL[rank < 4 ? 0 : rank < 8 ? 1 : 2]; q.scale.setScalar(k);
    const base = (r, h) => { bx(q, r * 2, h, r * 2, black, 0, h / 2, 0); bx(q, r * 1.3, h * 0.45, 0.01, m, 0, h / 2, r + 0.004); return h; };
    if (rank === 12) { const b = base(0.17, 0.14); cy(q, 0.12, 0.05, m, 0, b + 0.025, 0); lathe(q, [[0.1, 0], [0.045, 0.12], [0.05, 0.26], [0.13, 0.4]], m, b + 0.05); part(q, new THREE.SphereGeometry(0.19, 20, 14), m, 0, b + 0.6, 0); [0, 1].forEach(i => { const t = part(q, new THREE.TorusGeometry(0.2, 0.014, 6, 24), you, 0, b + 0.6, 0); t.rotation.set(i ? Math.PI / 2 : 0.3, 0, 0.3); }); return; }
    const type = rank % 4, tall = 0.85 + rank * 0.035, b = base(0.13, 0.1);
    if (type === 0 || type === 3) { lathe(q, [[0.09, 0], [0.03, 0.05], [0.028, 0.14 * tall], [0.09, 0.2 * tall], [0.15, 0.3 * tall], [0.17, 0.46 * tall], [0.15, 0.46 * tall], [0.12, 0.3 * tall], [0, 0.24 * tall]], m, b); [-1, 1].forEach(s => { const t = part(q, new THREE.TorusGeometry(0.075, 0.014, 6, 14, Math.PI * 1.2), m, s * 0.165, b + 0.36 * tall, 0); t.rotation.z = s > 0 ? -Math.PI * 0.6 : Math.PI * 0.4; }); if (type === 3) { part(q, new THREE.SphereGeometry(0.15, 14, 8, 0, 7, 0, Math.PI / 2), m, 0, b + 0.46 * tall, 0).scale.y = 0.6; part(q, new THREE.SphereGeometry(0.035, 10, 8), you, 0, b + 0.58 * tall, 0); } }
    if (type === 1) { [-1, 1].forEach(s => cy(q, 0.016, 0.34 * tall, you, s * 0.08, b + 0.17 * tall, 0, null, 8)); bx(q, 0.24, 0.03, 0.12, black, 0, b + 0.35 * tall, 0); const s = part(q, new THREE.OctahedronGeometry(0.12), m, 0, b + 0.35 * tall + 0.14, 0); s.scale.z = 0.5; }
    if (type === 2) { lathe(q, [[0.08, 0], [0.03, 0.04], [0.03, 0.1], [0.1, 0.14]], m, b); const p = cy(q, 0.19 * tall, 0.03, m, 0, b + 0.14 + 0.19 * tall, 0, null, 26); p.rotation.x = Math.PI / 2; const p2 = cy(q, 0.12 * tall, 0.036, you, 0, b + 0.14 + 0.19 * tall, 0, null, 22); p2.rotation.x = Math.PI / 2; } };

  // ---------------------------------------------------------------- locker room
  if (kind === 'locker') {
    const P = o.players || [], w = 9.4, d = 7.4, h = 3.5, LW = 1.36;
    shell(w, d, h, tm('noise', 0x3b4046, 2), tm('noise', 0xcfc8b8, 3), mat(0x6e7276));
    lamp(-2, 0, h, 0.3, 4.6); lamp(2, 0, h, 0.3, 4.6);
    light(0, 3.0, 0.6, 0xfff0d8, 16, 16); light(0, 1.6, 2.6, 0xffffff, 5, 10);
    const mask = (q, x, y, z) => { const s = part(q, new THREE.SphereGeometry(0.17, 16, 12), o.shell ? cream : dark, x, y, z); s.scale.set(1, 1.05, 0.9); const v = part(q, new THREE.SphereGeometry(0.165, 16, 8, 0, 7, 1.05, 0.72), shiny('lens' + o.lens, o.lens || 0x3a4656, 0xffffff), x, y + 0.02, z + 0.035); v.scale.set(1, 1, 0.95); [0, 1, 2].forEach(i => bx(q, 0.12 - i * 0.02, 0.012, 0.02, you, x, y - 0.07 - i * 0.03, z + 0.142 - i * 0.012)); };
    const locker = (x, z, ry, p) => { const q = grp(x, 0, z, ry), D = 0.72, H = 2.45;
      bx(q, LW, H, 0.05, wood2, 0, H / 2, -D / 2); [-1, 1].forEach(s => bx(q, 0.07, H, D, wood, s * (LW / 2 - 0.035), H / 2, 0)); bx(q, LW, 0.08, D, wood, 0, H, 0); bx(q, LW, 0.42, D + 0.1, wood, 0, 0.21, 0.05); bx(q, LW - 0.1, 0.05, D + 0.1, you, 0, 0.445, 0.05); bx(q, LW - 0.14, 0.04, D - 0.06, wood, 0, 1.94, 0); bx(q, LW - 0.2, 0.025, 0.03, glow, 0, H - 0.055, D / 2 - 0.06);
      if (!p) { words(q, 1.0, 0.2, 0, H + 0.17, D / 2, ['OPEN'], '#5a5f64', '#b9bdc0', 256); return; }
      bx(q, 1.16, 0.28, 0.04, dark, 0, H + 0.17, D / 2 - 0.03); words(q, 1.1, 0.23, 0, H + 0.17, D / 2, [p.n.toUpperCase()], '#f4efe2', ink, 320);
      cy(q, 0.015, LW - 0.14, chrome, 0, 1.86, 0.02, null, 6).rotation.z = Math.PI / 2;
      flat(q, 1.08, 1.24, 300, 0, 1.24, 0.06, (c, W, HH) => o.jersey(c, W, HH, p), true);
      mask(q, -0.28, 2.15, 0.08); bx(q, 0.34, 0.2, 0.24, black, 0.3, 2.06, 0.06); [-1, 1].forEach(s => bx(q, 0.12, 0.09, 0.3, dark, s * 0.09, 0.515, 0.2)); };
    const back = [], n = P.length > 10 ? 12 : 10;   // two more by the door once the roster passes ten
    for (let i = 0; i < 6; i++) back.push([-3.4 + i * LW, -d / 2 + 0.4, 0]);
    const slots = back.concat([[-w / 2 + 0.4, -1.75, Math.PI / 2], [w / 2 - 0.4, -1.75, -Math.PI / 2], [-w / 2 + 0.4, -1.75 + LW, Math.PI / 2], [w / 2 - 0.4, -1.75 + LW, -Math.PI / 2], [-w / 2 + 0.4, -1.75 + 2 * LW, Math.PI / 2], [w / 2 - 0.4, -1.75 + 2 * LW, -Math.PI / 2]]), order = [2, 3, 1, 4, 0, 5, 6, 7, 8, 9, 10, 11];
    for (let i = 0; i < n; i++) { const s = slots[order[i]]; locker(s[0], s[1], s[2], P[i]); }
    bx(g, 5.6, 0.62, 0.06, you, 0, 3.12, -d / 2 + 0.06); words(g, 5.4, 0.54, 0, 3.12, -d / 2 + 0.1, [name], col, '#ffffff', 768);
    [[-1.9, 0.3], [1.9, 0.3]].forEach(b => { bx(g, 2.2, 0.08, 0.5, wood, b[0], 0.48, b[1] - 0.6); [-1, 1].forEach(s => bx(g, 0.08, 0.46, 0.42, dark, b[0] + s * 0.9, 0.23, b[1] - 0.6)); });
    crest(g, 1.05, 0, 0.012, 0.9, true);
    return { g, cam: { at: [0, 1.75, 3.3], yaw: 0, range: 0.85, pitch: -0.07, fov: 56 } };
  }

  // ---------------------------------------------------------------- gym: more racks, more people, more room with each level
  if (kind === 'gym') {
    const lv = Math.max(1, Math.min(3, o.gym | 0)), cols = [2, 3, 5][lv - 1], rows = [1, 2, 3][lv - 1], sx = 3.1, sz = 3.3, w = cols * sx + [1.6, 2.4, 3][lv - 1], d = rows * sz + 4.4, h = [3.4, 4.6, 6][lv - 1];
    shell(w, d, h, tm('noise', 0x2c3034, 1.5), lv === 1 ? tm('ribs', 0xa9b0b4, 1.2) : lv === 2 ? tm('brick', 0xb58a74, 2.2) : tm('noise', 0xdfe3e6, 3), mat(0x5b6167));
    const nl = Math.max(2, cols - 1); for (let i = 0; i < nl; i++) lamp((i - (nl - 1) / 2) * (w / nl), 0, h, 0.3, d * 0.7);
    light(-w / 4, h - 0.5, 0, 0xffffff, 14 + lv * 8, w * 2.4); light(w / 4, h - 0.5, 0, 0xffffff, 14 + lv * 8, w * 2.4);
    bx(g, w, 0.5, 0.05, you, 0, 1.25, -d / 2 + 0.03); [-1, 1].forEach(s => bx(g, 0.05, 0.5, d, you, s * (w / 2 - 0.03), 1.25, 0));
    words(g, Math.min(w * 0.7, 8), Math.min(w * 0.7, 8) * 0.13, 0, h * (lv === 1 ? 0.84 : 0.68), -d / 2 + 0.06, [name], null, lv === 3 ? ink : '#ffffff', 768);
    const plate = (q, x, y, z, r) => { const p = cy(q, r, 0.05, black, x, y, z, null, 18); p.rotation.z = Math.PI / 2; const c = cy(q, r * 0.45, 0.055, you, x, y, z, null, 14); c.rotation.z = Math.PI / 2; };
    const bar = (q, y, z) => { cy(q, 0.018, 2.1, chrome, 0, y, z, null, 8).rotation.z = Math.PI / 2; [-1, 1].forEach(s => { plate(q, s * 0.82, y, z, 0.22); plate(q, s * 0.89, y, z, 0.22); }); };
    const SK = [0xe9b98f, 0xb97a50, 0x7a4b2e, 0xf0c9a4].map(c => mat(c));
    const person = (q, x, z, ry, i, armsUp) => { const m = grp(x, 0, z, ry, q), sk = SK[i % 4]; [-1, 1].forEach(s => { bx(m, 0.15, 0.78, 0.17, dark, s * 0.1, 0.42, 0); bx(m, 0.15, 0.08, 0.27, cream, s * 0.1, 0.04, 0.05); }); bx(m, 0.44, 0.58, 0.24, i % 3 === 2 ? cream : you, 0, 1.1, 0); part(m, new THREE.SphereGeometry(0.13, 14, 10), sk, 0, 1.56, 0); part(m, new THREE.SphereGeometry(0.137, 14, 8, 0, 7, 0, 1.35), [black, wood2, wood][i % 3], 0, 1.575, -0.012);
      [-1, 1].forEach(s => { if (armsUp) { bx(m, 0.1, 0.34, 0.1, sk, s * 0.32, 1.44, 0.04); } else { bx(m, 0.1, 0.56, 0.12, sk, s * 0.28, 1.08, 0.03); } }); };
    let k = 0; const z0 = -d / 2 + 1.7;
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const q = grp((c - (cols - 1) / 2) * sx, 0, z0 + r * sz), HT = 2.35;
      bx(q, 2.5, 0.04, 2.3, you, 0, 0.02, 0.35); bx(q, 2.3, 0.045, 2.1, black, 0, 0.022, 0.35); crest(q, 0.36, 0, 0.052, 1.05, true);
      [-1, 1].forEach(a => [-0.5, 0.45].forEach(b => bx(q, 0.08, HT, 0.08, you, a * 0.62, HT / 2, b))); [-0.5, 0.45].forEach(b => bx(q, 1.32, 0.08, 0.08, you, 0, HT, b)); [-1, 1].forEach(a => { bx(q, 0.08, 0.08, 0.95, you, a * 0.62, HT, 0); bx(q, 0.08, 0.08, 0.95, you, a * 0.62, 0.1, 0); bx(q, 0.05, 0.05, 0.4, chrome, a * 0.62, 0.8, 0.62); });
      const busy = k % 3 !== 2; bar(q, busy ? 1.6 : 1.3, busy ? 0.62 : 0.56); if (busy) person(q, 0, 0.6, 0, k, true); if (k % 2 === 0) person(q, 1.12, 0.75, -1.3, k + 1, false); k++; }
    // dumbbells down one side, and boxes and balls down the other from level 2
    { const q = grp(-w / 2 + 0.4, 0, d / 2 - 2, Math.PI / 2); [0.35, 0.75].forEach(y => { bx(q, 2.4, 0.05, 0.4, dark, 0, y, 0); for (let i = 0; i < 6; i++) { const x = -1 + i * 0.4; [-1, 1].forEach(s => bx(q, 0.13, 0.13, 0.1, i % 2 ? you : black, x, y + 0.1, s * 0.1)); bx(q, 0.04, 0.04, 0.12, chrome, x, y + 0.1, 0); } }); }
    if (lv >= 2) { const q = grp(w / 2 - 0.6, 0, d / 2 - 2); [0, 1, 2].forEach(i => bx(q, 0.7, 0.35 + i * 0.2, 0.55, wood, 0, (0.35 + i * 0.2) / 2, -0.9 + i * 0.75)); }
    return { g, cam: { at: [0, [1.95, 2.9, 4.3][lv - 1], d / 2 - 0.35], yaw: 0, range: 0.6, pitch: [-0.12, -0.2, -0.3][lv - 1], fov: 60 } };
  }

  // ---------------------------------------------------------------- trophy room: a lit glass case for each season
  if (kind === 'trophy') {
    const R = 9, CW = 2.15, w = 7.7, d = 7.7, h = 3.7, C = (o.cases || []).slice(-R), n = C.length, first = n > 5 ? 0 : Math.max(0, 4 - Math.max(0, n - 1));
    shell(w, d, h, shiny('floor', 0x3a2618, 0x6b5a48), tm('planks', 0x6b4326, 2.2), mat(0x2b2320)); bx(g, w, 0.05, d, MAT.floor, 0, 0.0, 0);
    [[-1.9, -1.4], [1.9, -1.4], [-1.9, 1.4], [1.9, 1.4]].forEach(p => lamp(p[0], p[1], h, 0.5, 0.5));
    light(0, 3.2, 0.2, 0xffe2b0, 30, 16); light(0, 1.9, 1.2, 0xffffff, 16, 12);
    const pos = i => { const s = Math.floor(i / 3), t = (i % 3) - 1, e = w / 2 - 0.36; return s === 0 ? [-e, -t * (CW + 0.12), Math.PI / 2] : s === 1 ? [t * (CW + 0.12), -e, 0] : [e, t * (CW + 0.12), -Math.PI / 2]; };
    const spots = [], eye = [0, 1.78, 1.5];
    for (let i = 0; i < R; i++) { const p = pos(i), q = grp(p[0], 0, p[1], p[2]), s = C[i - first], D = 0.6, y0 = 0.62, H = 2.72, on = !!s;
      bx(q, CW, y0, D, wood2, 0, y0 / 2, 0); bx(q, CW + 0.06, 0.06, D + 0.06, wood, 0, y0, 0); bx(q, CW, H - y0, 0.05, on ? (MAT.felt || (MAT.felt = new THREE.MeshBasicMaterial({ color: 0x4b5a74 }))) : black, 0, (H + y0) / 2, -D / 2); [-1, 1].forEach(a => bx(q, 0.07, H - y0, D, wood, a * (CW / 2 - 0.035), (H + y0) / 2, 0)); bx(q, CW + 0.06, 0.1, D + 0.06, wood, 0, H, 0);
      const sh = [y0 + 0.03, y0 + 0.74, y0 + 1.42]; sh.slice(1).forEach(y => bx(q, CW - 0.14, 0.03, D - 0.08, on ? cream : dark, 0, y, 0));
      if (on) { bx(q, CW - 0.2, 0.03, 0.05, glow, 0, H - 0.07, D / 2 - 0.08); sh.slice(1).forEach(y => bx(q, CW - 0.2, 0.02, 0.03, glow, 0, y - 0.03, D / 2 - 0.08));
        const L = s.cups.slice().sort((a, b) => b - a).slice(0, 15), per = L.length <= 3 ? 1 : L.length <= 9 ? 3 : 5, big = per === 5 ? 0.72 : 0.95;
        // best on the middle shelf at eye height, then the shelf below, then the top
        const line = [1, 0, 2]; L.forEach((r, j) => { const row = Math.floor(j / Math.max(3, per)), inRow = Math.min(Math.max(3, per), L.length - row * Math.max(3, per)), c = j % Math.max(3, per); trophy(q, r, (c - (inRow - 1) / 2) * ((CW - 0.3) / Math.max(3, per)), sh[line[row]] + 0.015, 0, big * 1.12); }); }
      words(q, 1.7, 0.42, 0, H + 0.3, D / 2 + 0.02, on ? [s.t.toUpperCase()].concat(s.s ? [s.s] : []) : ['NEXT SEASON'], on ? ink : '#241a14', on ? '#f2b705' : '#5d5148', 384);
      glass(q, CW - 0.14, H - y0 - 0.1, 0, (H + y0) / 2, D / 2); spots.push(Math.atan2(p[0] - eye[0], -(p[1] - eye[2]))); }
    // the best one of all, on a stand of its own
    if (o.best >= 0) { const q = grp(1.75, 0, -1.35); cy(q, 0.42, 0.12, black, 0, 0.06, 0, null, 8); cy(q, 0.3, 0.8, wood2, 0, 0.5, 0, 0.26, 8); cy(q, 0.36, 0.06, you, 0, 0.92, 0, null, 8); trophy(q, o.best, 0, 0.95, 0, 1.15); light(1.75, 3.1, -0.9, 0xfff0c0, 5, 5); }
    { const r = cy(g, 1.25, 0.02, you, 0, 0.035, 0.2, null, 40); r.receiveShadow = true; crest(g, 0.95, 0, 0.055, 0.2, true); }
    return { g, cam: { at: eye, yaw: spots[first + Math.max(0, n - 1)] || 0, range: 1.75, pitch: -0.05, fov: 52, spots: C.map((_, i) => spots[first + i]) } };
  }

  // ---------------------------------------------------------------- the coach's office: up high, glass over your own field (z runs towards the field at -z)
  const w = 9, d = 6.4, h = 3.3;
  shell(w, d, h, tm('planks', 0x9a6b42, 1.8), tm('noise', 0xd8d2c4, 3), mat(0xd9dcdd), true);
  bx(g, w, 0.55, 0.16, dark, 0, 0.27, -d / 2); bx(g, w, 0.22, 0.16, dark, 0, h - 0.11, -d / 2); for (let i = 0; i <= 4; i++) bx(g, 0.09, h, 0.12, dark, -w / 2 + i * w / 4, h / 2, -d / 2);
  for (let i = 0; i < 4; i++) glass(g, w / 4 - 0.1, h - 0.77, -w / 2 + (i + 0.5) * w / 4, h / 2 + 0.16, -d / 2 + 0.02);
  lamp(-2, 0.6, h, 1.2, 0.25); lamp(2, 0.6, h, 1.2, 0.25); light(0, 2.6, 0.8, 0xffe9c8, 9, 11);
  // the big screen on the left wall, a play board on the right
  { const q = grp(-w / 2 + 0.08, 0, -0.9, Math.PI / 2); bx(q, 2.9, 1.7, 0.08, black, 0, 1.85, 0); words(q, 2.75, 1.55, 0, 1.85, 0.05, o.screen && o.screen.length ? o.screen : [name], '#0f1a26', '#f2b705', 640); bx(q, 2.6, 0.5, 0.42, wood2, 0, 0.25, 0.2); }
  { const q = grp(w / 2 - 0.08, 0, -0.9, -Math.PI / 2); bx(q, 2.7, 1.6, 0.06, steel, 0, 1.85, 0); flat(q, 2.56, 1.46, 640, 0, 1.85, 0.04, (c, W, H) => { c.fillStyle = '#fbfbf7'; c.fillRect(0, 0, W, H); c.strokeStyle = '#2e7a4d'; c.lineWidth = 5; c.strokeRect(24, 24, W - 48, H - 48); c.beginPath(); c.moveTo(W / 2, 24); c.lineTo(W / 2, H - 24); c.stroke(); c.fillStyle = '#2b3a44';
      [[0.3, 0.25], [0.3, 0.75], [0.5, 0.5], [0.7, 0.25], [0.7, 0.75], [0.42, 0.14], [0.58, 0.86]].forEach((b, i) => i % 2 ? c.fillRect(W * b[0] - 14, H * b[1] - 10, 28, 20) : (c.beginPath(), c.arc(W * b[0], H * b[1], 13, 0, 7), c.fill()));
      c.strokeStyle = col; c.lineWidth = 7; c.setLineDash([16, 10]); [[0.1, 0.5, 0.25, 0.1, 0.42, 0.22], [0.1, 0.5, 0.25, 0.9, 0.42, 0.7], [0.1, 0.5, 0.3, 0.5, 0.45, 0.5]].forEach(a => { c.beginPath(); c.moveTo(W * a[0], H * a[1]); c.quadraticCurveTo(W * a[2], H * a[3], W * a[4], H * a[5]); c.stroke(); c.save(); c.setLineDash([]); c.fillStyle = col; c.beginPath(); c.arc(W * a[4], H * a[5], 10, 0, 7); c.fill(); c.restore(); }); }); }
  // the desk faces the glass, with chairs for the staff
  { const q = grp(0, 0, -0.9); bx(q, 2.5, 0.07, 0.95, wood, 0, 0.76, 0); [-1, 1].forEach(s => bx(q, 0.5, 0.74, 0.8, wood2, s * 0.92, 0.37, 0)); bx(q, 0.62, 0.4, 0.03, black, -0.45, 1.05, -0.18); bx(q, 0.08, 0.12, 0.08, black, -0.45, 0.84, -0.18); bx(q, 0.36, 0.02, 0.26, cream, 0.35, 0.805, 0.12).rotation.y = 0.2; cy(q, 0.045, 0.1, you, 0.85, 0.85, 0.1, null, 12); if (o.best >= 0) trophy(q, o.best, 0.75, 0.795, -0.24, 0.55); }
  chair(-1.7, 0.45, Math.PI); chair(0, 0.3, Math.PI, black); chair(1.7, 0.45, Math.PI);
  return { g, cam: { at: [0, 1.95, 2.75], yaw: 0, range: 0.95, pitch: -0.2, fov: 62 } };
}
