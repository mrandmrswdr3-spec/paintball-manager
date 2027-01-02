/* The rooms inside your complex, in 3D: the locker room, the gym, the coach's office and the trophy room. The manager's
   Complex page shows them; you stand in the room and drag to look round. Everything is plain shapes and words drawn here:
   no real brands, nothing downloaded.

   buildRoom(THREE, K, kind, o) gives { g, cam } where cam = { at: [x, y, z], yaw, range, pitch, fov, spots }.
   o: color, name        team colour and name
      players            [{ n: last name, num }] for the locker room
      jersey(ctx, w, h, player)   draws a jersey (the game's own drawing)
      lens, shell        mask colours
      gym                gym level, 1 and up; trainer: { n, lv } or null, who runs it
      screen             lines for the office screen
      cups               the thirteen trophies, smallest first: { src, t: name, n: times won, h, ar }
      walls              what the two side walls of the trophy room show: [team, you]
      figs, kit          the players' own 3D model (figure3d.js) and the team's kit
      film               the last game, for the screen in the locker room
      best               the rank of the best trophy ever won, or -1 */
export function buildRoom(THREE, K, kind, o) {
  const { tm, mat, MAT, bx, cy, part } = K, g = new THREE.Group(), col = o.color || '#e0245e', name = String(o.name || 'Home').toUpperCase().slice(0, 18), ink = '#14171a';
  const you = mat(col), dark = mat(0x23272b), cream = mat(0xe8e2d0), steel = mat(0x8a9198), black = mat(0x15181b);
  const wood = tm('planks', 0x8a5a34, 1.6), wood2 = tm('planks', 0x5b3a22, 1.6), glow = MAT.glow || (MAT.glow = new THREE.MeshBasicMaterial({ color: 0xfff0c4 }));
  const shiny = (k, c, s) => MAT[k] || (MAT[k] = new THREE.MeshPhongMaterial({ color: c, specular: s, shininess: 70 }));
  const METAL = [shiny('bronze', 0xb8713a, 0xffc890), shiny('silver', 0xb9c3cb, 0xffffff), shiny('gold', 0xe0a81c, 0xfff2b0)];
  const chrome = shiny('chrome', 0x9aa4ac, 0xffffff), SKM = mat(0xe9b98f);
  const grp = (x, y, z, ry, to) => { const q = new THREE.Group(); q.position.set(x, y, z); if (ry) q.rotation.y = ry; (to || g).add(q); return q; };
  // a flat picture drawn on a canvas; it belongs to this room and is thrown away with it
  const flat = (to, w, h, px, x, y, z, draw, clear) => { const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w); draw(c.getContext('2d'), c.width, c.height);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t, transparent: !!clear, alphaTest: clear ? 0.4 : 0 })); m.position.set(x, y, z); m.userData.own = 1; to.add(m); return m; };
  const fit = (x, t, w, s, f) => { do { x.font = '900 ' + s + 'px ' + (f || '"Arial Black", Impact, Arial, sans-serif'); s -= 2; } while (x.measureText(t).width > w && s > 10); };
  const words = (to, w, h, x, y, z, lines, bg, fg, px, face) => flat(to, w, h, px || 512, x, y, z, (c, W, H) => { if (bg) { c.fillStyle = bg; c.fillRect(0, 0, W, H); } c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = fg;
    const n = lines.length, big = n > 1 ? 0.52 : 1; let y0 = 0; lines.forEach((t, i) => { const hh = H * (i ? (1 - big) / (n - 1) : big); fit(c, t, W * 0.92, Math.round(hh * (face ? 0.9 : 0.74)), face); c.fillText(t, W / 2, y0 + hh / 2 + hh * 0.04); y0 += hh; }); }, !bg);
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

  /* ---- Light you can see: a lamp, a soft cone under it and a glow where it lands. Painted, so a dozen cost next to nothing. ---- */
  const soft = (k, draw) => { if (MAT[k]) return MAT[k]; const c = document.createElement('canvas'); c.width = c.height = 128; draw(c.getContext('2d')); const t = new THREE.CanvasTexture(c); return (MAT[k] = new THREE.MeshBasicMaterial({ map: t, color: 0xffe9c4, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide })); };
  const POOL = soft('pool', x => { const q = x.createRadialGradient(64, 64, 0, 64, 64, 64); q.addColorStop(0, 'rgba(255,255,255,.85)'); q.addColorStop(0.45, 'rgba(255,255,255,.38)'); q.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = q; x.fillRect(0, 0, 128, 128); });
  const CONE = soft('cone', x => { const im = x.createImageData(128, 128); for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) { const v = j / 127, w = 0.1 + 0.9 * v, e = Math.abs(i / 127 - 0.5) * 2 / w, a = e < 1 ? Math.pow(1 - e, 0.8) * (0.62 * Math.pow(1 - v, 0.7) + 0.05) : 0, k = (j * 128 + i) * 4; im.data[k] = im.data[k + 1] = im.data[k + 2] = 255; im.data[k + 3] = a * 255; } x.putImageData(im, 0, 0); });
  const glowAt = (to, m, w, h, x, y, z, flatDown) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, h), m); p.position.set(x, y, z); if (flatDown) p.rotation.x = -Math.PI / 2; to.add(p); return p; };
  const spotlight = (to, x, top, z, h, w, back) => { cy(to, 0.055, 0.13, black, x, top, z, null, 12); cy(to, 0.042, 0.02, glow, x, top - 0.075, z, null, 12); glowAt(to, CONE, w, h, x, top - 0.07 - h / 2, z); if (back != null) glowAt(to, POOL, w * 1.25, h * 1.15, x, top - h * 0.52, back); };
  // A box with soft edges, for cushions.
  const pad = (to, w, h, d, m, x, y, z, r) => { r = r || 0.06; const q = new THREE.Shape(), a = w / 2 - r, c = h / 2 - r, e = 0.03; q.moveTo(-a, -c - e); q.lineTo(a, -c - e); q.quadraticCurveTo(a + e, -c - e, a + e, -c); q.lineTo(a + e, c); q.quadraticCurveTo(a + e, c + e, a, c + e); q.lineTo(-a, c + e); q.quadraticCurveTo(-a - e, c + e, -a - e, c); q.lineTo(-a - e, -c); q.quadraticCurveTo(-a - e, -c - e, -a, -c - e);
    const geo = new THREE.ExtrudeGeometry(q, { depth: Math.max(0.01, d - r), bevelEnabled: true, bevelThickness: r / 2, bevelSize: r - e, bevelSegments: 3, curveSegments: 5 }); geo.translate(0, 0, -(d - r) / 2); return part(to, geo, m, x, y, z); };
  // A wall or a screen that keeps changing: a picture redrawn a few times a second.
  const live = (to, w, h, px, x, y, z, draw, fps) => { const c = document.createElement('canvas'); c.width = px; c.height = Math.round(px * h / w); const cx = c.getContext('2d'), t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: t })); m.position.set(x, y, z); m.userData.own = 1; to.add(m);
    let last = -9; const go = now => { if (now - last < 1 / (fps || 12)) return; last = now; draw(cx, c.width, c.height, now); t.needsUpdate = true; }; go(0); return go; };
  const SKINS = ['#e9b98f', '#b97a50', '#7a4b2e', '#f0c9a4', '#9a6340'], HAIRS = ['#1b1512', '#3a2618', '#6b4526', '#14110f', '#8a6a3a'];
  // One of his players, out of the match and in his jersey. how: 'rack' or 'down'.
  const people = []; const person3 = (to, p, how, x, z, ry, kit) => { const k = Math.abs((p.id || 0) * 7 + (p.num || 0)), f = o.figs.build(kit || o.kit, { chest: o.name, num: kit ? '' : p.num, name: kit ? '' : p.n, gym: how, skin: SKINS[k % 5], hair: HAIRS[(k >> 1) % 5] }, 1); f.body.userData.live = 1; f.body.position.set(x, 0, z); f.body.rotation.y = ry; to.add(f.body); people.push(f); return f; };
  const drop = () => people.forEach(f => f.dispose());

  // ---------------------------------------------------------------- locker room, with the players' lounge in the middle
  if (kind === 'locker') {
    const P = o.players || [], w = 13.4, d = 9.6, h = 3.7, LW = 1.36, LH = 2.62, B = -d / 2, pics = {}, turn = [], spots = [], hits = [], walnut = tm('planks', 0x3a2a20, 1.6), inner = tm('planks', 0x6a4a34, 1.6), strip = MAT['glow' + col] || (MAT['glow' + col] = new THREE.MeshBasicMaterial({ color: col }));
    shell(w, d, h, shiny('lockfloor', 0x4a4f56, 0x30343a), tm('noise', 0x33383e, 3), mat(0x1b1e22));
    // the ceiling: a ring of light in the team's colour round a bright one
    [[2.7, 0.07, strip], [2.45, 0.05, glow]].forEach(r => { const t = part(g, new THREE.TorusGeometry(r[0], r[1], 8, 60), r[2], 0, h - 0.1, 0.5); t.rotation.x = Math.PI / 2; t.scale.y = 0.62; });
    light(0, 3.2, 0.9, 0xfff0d8, 30, 18); light(0, 1.9, 3.4, 0xffffff, 9, 12); light(0, 2.0, B + 1.6, 0xbfd4ff, 5, 7);
    const pic = (to, key, pw, ph, x, y, z) => { const m = new THREE.Mesh(new THREE.PlaneGeometry(pw, ph), new THREE.MeshBasicMaterial({ transparent: true, alphaTest: 0.08, opacity: 0 })); m.position.set(x, y, z); m.userData.own = 1; to.add(m); (pics[key] = pics[key] || []).push(m); turn.push(m); return m; };
    const locker = (x, z, ry, p, i) => { const q = grp(x, 0, z, ry), D = 0.74;
      bx(q, LW, LH, 0.05, inner, 0, LH / 2, -D / 2); [-1, 1].forEach(s => { bx(q, 0.07, LH, D, walnut, s * (LW / 2 - 0.035), LH / 2, 0); bx(q, 0.018, LH - 0.5, 0.02, strip, s * (LW / 2 - 0.035), LH / 2 + 0.2, D / 2 + 0.008); }); bx(q, LW, 0.1, D, walnut, 0, LH, 0); bx(q, LW, 0.4, D + 0.12, walnut, 0, 0.2, 0.06); pad(q, LW - 0.14, 0.1, D + 0.02, you, 0, 0.45, 0.04, 0.05); bx(q, LW - 0.14, 0.04, D - 0.06, walnut, 0, 2.02, -0.02);
      bx(q, LW - 0.1, 0.3, 0.05, black, 0, LH + 0.2, D / 2 - 0.05);
      if (!p) { words(q, 1.1, 0.22, 0, LH + 0.2, D / 2, ['OPEN'], '#15181b', '#7c848b', 256); return; }
      words(q, 1.2, 0.27, 0, LH + 0.2, D / 2, [(p.num ? p.num + '  ' : '') + p.n.toUpperCase()], '#15181b', '#ffffff', 384);
      cy(q, 0.014, LW - 0.14, chrome, 0, 1.94, 0, null, 6).rotation.z = Math.PI / 2;
      spotlight(q, 0, 1.99, 0.14, 1.5, 1.15, -D / 2 + 0.035);                       // his own spotlight, on his jersey
      glowAt(q, POOL, 1.5, 1.1, 0, 0.012, D / 2 + 0.55, true);
      flat(q, 1.02, 1.17, 300, 0, 1.33, 0.02, (c, W, H) => o.jersey(c, W, H, p), true).userData.stand = 'jersey' + p.id; pic(q, 'jersey' + p.id, 1.12, 1.28, 0, 1.33, 0.06);
      pic(q, 'mask', 0.5, 0.5, -0.33, 2.27, 0.08); pic(q, 'gun' + p.gun, 0.72, 0.5, 0.25, 2.27, 0.06); pic(q, 'shoe', 0.62, 0.46, 0, 0.69, 0.24);
      const c = Math.cos(ry), s = Math.sin(ry), far = 3.15; spots[i] = { at: [x + s * far, 1.65, z + c * far], yaw: -ry, pitch: 0.01, range: 0.35 }; hits.push({ i, x: x + s * 0.3, y: 1.3, z: z + c * 0.3 }); };
    const slots = []; for (let i = 0; i < 3; i++) { const e = 1.95 + LW / 2 + i * LW; slots.push([-e, B + 0.4, 0], [e, B + 0.4, 0]); } for (let i = 0; i < 3; i++) { const z = B + 1.55 + i * LW; slots.push([-w / 2 + 0.4, z, Math.PI / 2], [w / 2 - 0.4, z, -Math.PI / 2]); }
    slots.forEach((s, i) => locker(s[0], s[1], s[2], P[i], i));
    // the middle of the back wall: the name in lights, and the big screen with the film on
    bx(g, 3.9, h, 0.14, walnut, 0, h / 2, B + 0.07); bx(g, 3.5, 0.03, 0.03, strip, 0, 3.02, B + 0.16); words(g, 3.5, 0.5, 0, 3.33, B + 0.16, [name], '#241a14', '#ffffff', 768);
    bx(g, 3.44, 1.98, 0.07, black, 0, 1.9, B + 0.18); const tv = live(g, 3.34, 1.88, 768, 0, 1.9, B + 0.222, (c, W, H, t) => filmDraw(c, W, H, t, o.film, { col, name }), 15); glowAt(g, POOL, 6, 4, 0, 1.9, B + 0.16);
    bx(g, 2.6, 0.42, 0.42, walnut, 0, 0.3, B + 0.36); [-0.8, 0, 0.8].forEach(x => bx(g, 0.02, 0.36, 0.01, strip, x, 0.3, B + 0.575)); [-0.5, 0.5].forEach((x, i) => { bx(g, 0.3, 0.07, 0.24, i ? cream : black, x, 0.55, B + 0.36); });
    spots.tv = { at: [0, 1.7, B + 3.9], yaw: 0, pitch: 0.02, range: 0.5 };
    // the lounge: a sofa facing the screen, two chairs, a low table, a rug, a football table and a drinks fridge
    const leather = mat(0x2c3138), LZ = 0.35;
    { const r = cy(g, 2.55, 0.02, mat(0x23272d), 0, 0.012, LZ - 0.9, null, 48); r.scale.z = 0.78; const r2 = cy(g, 2.4, 0.022, you, 0, 0.013, LZ - 0.9, null, 48); r2.scale.z = 0.76; const r3 = cy(g, 2.28, 0.024, mat(0x343a42), 0, 0.014, LZ - 0.9, null, 48); r3.scale.z = 0.74; }
    const sofa = (x, z, ry, wd) => { const q = grp(x, 0, z, ry); pad(q, wd, 0.26, 0.92, leather, 0, 0.24, 0, 0.08); const n = Math.max(1, Math.round(wd / 0.85)), cw = (wd - 0.4) / n; for (let i = 0; i < n; i++) { const cx = (i - (n - 1) / 2) * cw; pad(q, cw - 0.03, 0.17, 0.72, leather, cx, 0.44, 0.07, 0.08); pad(q, cw - 0.04, 0.42, 0.2, leather, cx, 0.66, -0.3, 0.09); } [-1, 1].forEach(s => pad(q, 0.2, 0.46, 0.9, leather, s * (wd / 2 - 0.08), 0.4, 0, 0.08)); pad(q, 0.34, 0.34, 0.12, you, wd / 2 - 0.42, 0.68, -0.13, 0.08).rotation.set(-0.2, -0.3, 0); return q; };
    sofa(0, LZ + 0.55, Math.PI, 3.1); sofa(-2.15, LZ - 1.0, Math.PI / 2 - 0.25, 1.15); sofa(2.15, LZ - 1.0, -Math.PI / 2 + 0.25, 1.15);
    { const q = grp(0, 0, LZ - 0.95); pad(q, 1.5, 0.07, 0.72, walnut, 0, 0.38, 0, 0.05); [-1, 1].forEach(s => bx(q, 0.05, 0.36, 0.6, steel, s * 0.55, 0.18, 0)); [[-0.45, 0.1, you], [-0.3, -0.12, cream], [0.4, 0.08, you]].forEach(c => { cy(q, 0.035, 0.13, c[2], c[0], 0.48, c[1], null, 12); cy(q, 0.03, 0.01, chrome, c[0], 0.55, c[1], null, 12); }); cy(q, 0.15, 0.07, cream, 0.05, 0.45, 0.02, 0.19, 18); for (let i = 0; i < 12; i++) part(q, new THREE.SphereGeometry(0.035, 8, 6), i % 3 ? you : METAL[2], 0.05 + Math.cos(i * 2.4) * 0.09 * (i % 2 ? 1 : 0.5), 0.5, 0.02 + Math.sin(i * 2.4) * 0.09 * (i % 2 ? 1 : 0.5)); bx(q, 0.3, 0.015, 0.22, black, 0.42, 0.425, -0.16); }
    { const q = grp(4.1, 0, 1.5, 0.5); bx(q, 1.5, 0.3, 0.85, walnut, 0, 0.82, 0); bx(q, 1.34, 0.02, 0.7, tm('grass', 0x3f9a4a, 1), 0, 0.965, 0); [-1, 1].forEach(a => [-1, 1].forEach(b => bx(q, 0.09, 0.7, 0.09, walnut, a * 0.62, 0.35, b * 0.32))); for (let i = 0; i < 4; i++) { const x = -0.5 + i * 0.33; cy(q, 0.014, 1.35, chrome, x, 1.02, 0, null, 8).rotation.x = Math.PI / 2; [-0.18, 0, 0.18].forEach(z => { bx(q, 0.05, 0.16, 0.05, i % 2 ? you : cream, x, 1.02, z); part(q, new THREE.SphereGeometry(0.027, 8, 6), SKM, x, 1.12, z); }); [-1, 1].forEach(s => cy(q, 0.025, 0.09, black, x, 1.02, s * 0.7, null, 10).rotation.x = Math.PI / 2); } }
    { const q = grp(-4.5, 0, 1.9, 0.75); bx(q, 0.85, 1.85, 0.7, black, 0, 0.93, 0); bx(q, 0.72, 1.45, 0.02, MAT.ice || (MAT.ice = new THREE.MeshBasicMaterial({ color: 0x8fe0ff })), 0, 0.95, 0.352); for (let r = 0; r < 4; r++) for (let i = 0; i < 6; i++) cy(q, 0.04, 0.2, [you, cream, METAL[2]][(i + r) % 3], -0.27 + i * 0.108, 0.42 + r * 0.35, 0.39, null, 10); words(q, 0.72, 0.16, 0, 1.76, 0.36, ['DRINKS'], col, '#ffffff', 256); }
    // three of the players are in there now: two on the sofas and one at the football table
    const sit = o.figs ? [[-2.15, LZ - 1.0, -Math.PI / 2 - 0.25, 0], [2.15, LZ - 1.0, Math.PI / 2 + 0.25, 1], [4.65, 2.15, 0.5, 2]].map((s, i) => P[(i * 2 + 1) % Math.max(1, P.length)] && P.length > i ? { f: person3(g, P[(i * 2 + 1) % P.length], 'down', s[0], s[1], s[2]), i: s[3] } : null).filter(Boolean) : [];
    crest(g, 0.95, 0, 0.03, 3.1, true);
    const tick = (dt, t, eye) => { tv(t); sit.forEach(s => { const q = Math.sin(t * 0.9 + s.i * 2); if (s.i < 2) s.f.set({ tL: 1.45, tR: 1.38, sL: -1.5, sR: -1.28, lean: 0.12 + q * 0.015, head: 0.02 + q * 0.05, arms: 0.55, wide: 0.1, hy: 0.55, hz: 0.14, twist: 0.25 * Math.sin(t * 0.35 + s.i) }); else s.f.set({ lean: -0.3, arms: 1.05 + 0.08 * Math.sin(t * 7), head: -0.1, tL: 0.25, tR: 0.05, sL: -0.3, sR: -0.2, wide: 0.08, twist: 0.1 * Math.sin(t * 5) }); });
      turn.forEach(m => { m.parent.updateMatrixWorld(); const v = m.parent.worldToLocal(new THREE.Vector3(eye.x, eye.y, eye.z)); m.rotation.y = Math.max(-0.5, Math.min(0.5, Math.atan2(v.x - m.position.x, v.z - m.position.z) * 0.55)); }); };
    const put = (key, canvas) => { (pics[key] || []).forEach(m => { const t = new THREE.CanvasTexture(canvas); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; m.material.map = t; m.material.opacity = 1; m.material.needsUpdate = true; }); g.traverse(m => { if (m.userData.stand === key) m.visible = false; }); };
    return { g, tick, drop, put, hits, need: Object.keys(pics), cam: { at: [0, 1.95, 4.35], yaw: 0, range: 1.0, pitch: -0.1, fov: 52, amb: 0.95, spots } };
  }

  // ---------------------------------------------------------------- gym: more racks, more people, more room with each level
  if (kind === 'gym') {
    /* Each level adds something you can see (GYM_ADDS in game.js says it in words):
       1 a bare shed, 2 brick, mats and boxes, 3 a full hall, 4 treatment corner, 5 sprint lane, 6 mirrors and light strips,
       7 a balcony of bikes, 8 ice baths, 9 a wall of windows, 10 gold and a polished floor, then a banner a level (up to 8). */
    const L = Math.max(1, o.gym | 0), lv = Math.min(3, L), big = L > 3, cols = big ? 4 : [2, 3, 5][lv - 1], rows = big ? 4 : [1, 2, 3][lv - 1], sx = 3.1, sz = 3.3, wing = big ? 4.6 : 0, w = big ? 19.5 : cols * sx + [1.6, 2.4, 3][lv - 1], d = rows * sz + 4.4 + (big ? 3.6 : 0) + (L > 6 ? 1.6 : 0), h = [3.1, 4.6, 6][lv - 1] + (L > 6 ? 1.2 : 0), B = -d / 2, rich = L >= 10;
    const gold = METAL[2], acc = rich ? gold : you, strip = MAT['glow' + col] || (MAT['glow' + col] = new THREE.MeshBasicMaterial({ color: col }));
    shell(w, d, h, L === 1 ? tm('crack', 0x8a8378, 2.4) : rich ? shiny('gymfloor', 0x59616b, 0x4a5058) : tm('noise', L > 5 ? 0x4a5058 : 0x2c3034, 1.5), L === 1 ? tm('ribs', 0x8d8a80, 1.2) : lv === 2 ? tm('brick', 0xb58a74, 2.2) : tm('noise', L > 5 ? 0x75818d : 0xdfe3e6, 3), L === 1 ? tm('ribs', 0x6f6a60, 1.2) : mat(L > 5 ? 0x4a525a : 0x5b6167));
    if (L === 1) { [-1, 1].forEach(s => { cy(g, 0.01, 0.5, black, s * 1.6, h - 0.25, 0, null, 6); part(g, new THREE.SphereGeometry(0.08, 12, 8), glow, s * 1.6, h - 0.55, 0); }); light(0, h - 0.6, 0.3, 0xffd9a0, 9, 14); [-1.3, 0, 1.3].forEach(x => bx(g, 0.1, 0.12, d, wood2, x * 1.6, h - 0.06, 0)); }
    else { const nl = Math.max(2, cols - 1); for (let i = 0; i < nl; i++) lamp((i - (nl - 1) / 2) * (w / nl), 0, h, 0.3, d * 0.7); light(-w / 4, h - 0.5, 0, 0xffffff, 14 + lv * 8 + wing * 9, w * 2.4); light(w / 4, h - 0.5, 0, 0xffffff, 14 + lv * 8 + wing * 9, w * 2.4); }
    if (L > 1) { bx(g, w, L > 5 ? 0.12 : 0.5, 0.05, L > 5 ? strip : you, 0, 1.25, B + 0.03); [-1, 1].forEach(s => bx(g, 0.05, L > 5 ? 0.12 : 0.5, d, L > 5 ? strip : you, s * (w / 2 - 0.03), 1.25, 0)); }
    const nameW = L === 1 ? 3 : Math.min(w * 0.55, 8);
    words(g, nameW, nameW * 0.13, 0, L === 1 ? h * 0.86 : L > 6 ? h - 0.75 : h * 0.68, B + 0.06, [name], L === 1 ? '#8a5a34' : null, rich ? '#f2b705' : lv === 3 && L < 6 ? ink : '#ffffff', 768);
    const plate = (q, x, y, z, r) => { const p = cy(q, r, 0.05, black, x, y, z, null, 18); p.rotation.z = Math.PI / 2; const c = cy(q, r * 0.45, 0.055, L === 1 ? steel : acc, x, y, z, null, 14); c.rotation.z = Math.PI / 2; };
    const bar = (q, y, z) => { cy(q, 0.018, 2.1, chrome, 0, y, z, null, 8).rotation.z = Math.PI / 2; [-1, 1].forEach(s => { plate(q, s * 0.82, y, z, 0.22); if (L > 1) plate(q, s * 0.89, y, z, 0.22); }); };
    const SK = [0xe9b98f, 0xb97a50, 0x7a4b2e, 0xf0c9a4].map(c => mat(c));
    /* Who is training: his own players, one each, at the best places the gym has. moves[] is what each does, every frame. */
    const team = (o.figs ? o.players || [] : []).filter(p => !p.hurt), hurt = (o.figs ? o.players || [] : []).filter(p => p.hurt), moves = []; let next = 0;
    const weights = (f, how, big) => { const a = f.bones.arms, y = how === 'rack' ? 1.44 - 1.4 : 0.815 - 1.4, z = how === 'rack' ? -0.2 : -0.06, q = new THREE.Group(); q.position.set(0, y, z); const put2 = (r, l, m, x) => { const c = new THREE.Mesh(new THREE.CylinderGeometry(r, r, l, 18), m); c.rotation.z = Math.PI / 2; c.position.x = x; c.userData.live = 1; q.add(c); };
      if (big) { put2(0.016, 2.0, chrome, 0); [-1, 1].forEach(s => { put2(0.22, 0.05, black, s * 0.8); put2(0.1, 0.056, acc, s * 0.8); if (L > 1) put2(0.18, 0.05, black, s * 0.87); }); } else [-1, 1].forEach(s => { put2(0.014, 0.16, chrome, s * 0.246); [-1, 1].forEach(e => put2(0.055, 0.05, black, s * 0.246 + e * 0.07)); }); a.add(q); };
    const wave = (t, sp, ph) => 0.5 - 0.5 * Math.cos(t * sp + ph);
    const DO = { squat: (f, t, ph) => { const p = wave(t, 1.9, ph); f.set({ tL: 1.45 * p, tR: 1.45 * p, sL: -2.05 * p, sR: -2.05 * p, lean: -0.34 * p, head: 0.26 * p, arms: 0.2 * p, wide: 0.16, plant: 1 }); },
      dead: (f, t, ph) => { const p = wave(t, 1.6, ph); f.set({ tL: 0.75 * p, tR: 0.75 * p, sL: -0.95 * p, sR: -0.95 * p, lean: -1.0 * p, head: 0.5 * p, arms: 1.02 * p + 0.04, wide: 0.1, plant: 1 }); },
      raise: (f, t, ph) => { const p = wave(t, 2.2, ph); f.set({ arms: 1.35 * p, lean: 0.05 * p, wide: 0.1, tL: 0.06, tR: 0.06, sL: -0.1, sR: -0.1 }); },
      spot: (f, t, ph) => { const p = wave(t, 1.9, ph); f.set({ arms: 0.9 + 0.1 * p, lean: -0.12 - 0.05 * p, head: -0.05, wide: 0.1, tL: 0.15, tR: -0.1, sL: -0.15, sR: -0.1, twist: 0.06 * Math.sin(t) }); },
      bike: (f, t, ph) => { const a = t * 6.5 + ph, c = Math.cos(a), s2 = Math.sin(a); f.set({ tL: 1.05 + 0.34 * c, tR: 1.05 - 0.34 * c, sL: -1.35 - 0.34 * s2, sR: -1.35 + 0.34 * s2, lean: -0.5, head: 0.4, arms: 1.5, wide: 0.05, hy: 1.0, twist: 0.05 * s2 }); },
      push: (f, t, ph) => { const a = t * 8 + ph, c = Math.sin(a); f.set({ tL: 0.75 + 0.5 * c, tR: 0.75 - 0.5 * c, sL: -0.95 - 0.35 * Math.cos(a), sR: -0.95 + 0.35 * Math.cos(a), lean: -0.85, head: 0.55, arms: 2.15, wide: 0.05 }); },
      talk: (f, t) => f.set({ arms: 0.25 + 0.2 * Math.max(0, Math.sin(t * 1.3)), twist: 0.35 * Math.sin(t * 0.5), head: 0.05 * Math.sin(t * 0.8), wide: 0.09, tL: 0.05, sL: -0.06 }) };
    const put3 = (to, x, z, ry, what, how, big, extra) => { const p = team[next]; if (!p) return null; next++; const f = person3(to, p, how, x, z, ry); if (big != null) weights(f, how, big); const ph = next * 1.7, m = t => { DO[what](f, t, ph); if (extra) extra(f, t, ph); }; m(0); moves.push(m); return f; };
    const post = L === 1 ? tm('noise', 0x8b5a3c, 0.6) : L > 5 ? black : you;   // rusty, then team colour, then black with a light on it
    const racks = []; let k = 0; const z0 = B + 1.7 + (L > 6 ? 1.6 : 0);
    for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) { const q = grp(big ? [-7, -3.9, 3.9, 7][c] : (c - (cols - 1) / 2) * sx, 0, z0 + r * sz), HT = 2.35;
      if (L > 1) { bx(q, 2.5, 0.04, 2.3, acc, 0, 0.02, 0.35); bx(q, 2.3, 0.045, 2.1, black, 0, 0.022, 0.35); crest(q, 0.36, 0, 0.052, 1.05, true); }
      [-1, 1].forEach(a => [-0.5, 0.45].forEach(b => bx(q, 0.08, HT, 0.08, post, a * 0.62, HT / 2, b))); [-0.5, 0.45].forEach(b => bx(q, 1.32, 0.08, 0.08, post, 0, HT, b)); if (L > 5) bx(q, 1.1, 0.035, 0.02, rich ? glow : strip, 0, HT, 0.5); [-1, 1].forEach(a => { bx(q, 0.08, 0.08, 0.95, post, a * 0.62, HT, 0); bx(q, 0.08, 0.08, 0.95, post, a * 0.62, 0.1, 0); bx(q, 0.05, 0.05, 0.4, chrome, a * 0.62, 0.8, 0.62); });
      racks.push(q); k++; }
    // the players take the racks nearest the door first; an empty rack keeps its bar
    const FZ = d / 2 - 5.9;   // the open floor in front of the racks
    const jobs = [];
    // dumbbells down one side, and boxes down the other from level 2
    { const q = grp(-w / 2 + 0.4, 0, d / 2 - 2, Math.PI / 2); (L === 1 ? [0.35] : [0.35, 0.75]).forEach(y => { bx(q, 2.4, 0.05, 0.4, L === 1 ? wood2 : dark, 0, y, 0); for (let i = 0; i < 6; i++) { const x = -1 + i * 0.4; [-1, 1].forEach(s => bx(q, 0.13, 0.13, 0.1, i % 2 && L > 1 ? acc : black, x, y + 0.1, s * 0.1)); bx(q, 0.04, 0.04, 0.12, chrome, x, y + 0.1, 0); } }); }
    if (lv >= 2) { const q = grp(w / 2 - 0.6, 0, d / 2 - 2); [0, 1, 2].forEach(i => bx(q, 0.7, 0.35 + i * 0.2, 0.55, wood, 0, (0.35 + i * 0.2) / 2, -0.9 + i * 0.75)); }
    // 4: the trainer's treatment corner, on the right
    if (L > 3) { bx(g, 4.6, 0.03, 3.2, cream, 3.9, 0.015, FZ); bx(g, 4.4, 0.032, 3, mat(0x9fb9c6), 3.9, 0.016, FZ); [2.75, 4.75].forEach((x, i) => { const q = grp(x, 0, FZ - 0.1, -0.12); bx(q, 0.8, 0.14, 2, acc, 0, 0.78, 0); bx(q, 0.72, 0.1, 0.4, cream, 0, 0.9, -0.75); [-1, 1].forEach(a => [-1, 1].forEach(b => bx(q, 0.06, 0.72, 0.06, steel, a * 0.34, 0.36, b * 0.85))); const p = hurt[i]; if (p) { const f = person3(q, p, 'down', 0, 0.88, 0); f.body.position.y = 1.0; f.body.rotation.set(-Math.PI / 2, Math.PI, 0); f.set({ arms: 0.1, tL: i ? 0 : 0.5, sL: i ? 0 : -0.7, hy: 0.92 }); moves.push(t => f.set({ arms: 0.1 + 0.02 * Math.sin(t * 1.5), tL: 0.3 + 0.25 * Math.sin(t), sL: -0.5 - 0.3 * Math.sin(t), hy: 0.92 })); } }); }
    // 5: a turf sprint lane with sleds, on the left
    if (L > 4) { bx(g, 3, 0.03, d - 1, tm('grass', 0x3f9a4a, 2), 0, 0.02, 0); for (let i = 0; i < 9; i++) bx(g, 3, 0.035, 0.07, cream, 0, 0.022, B + 1.5 + i * (d - 3) / 8); [[-0.75, FZ - 2], [0.75, FZ - 5]].forEach((a, i) => { const q = grp(a[0], 0, a[1]); bx(q, 0.7, 0.08, 1, black, 0, 0.1, 0); [-1, 1].forEach(s => bx(q, 0.06, 1, 0.06, acc, s * 0.28, 0.6, 0.4)); cy(q, 0.24, 0.24, acc, 0, 0.26, -0.1, null, 18); jobs.push(() => { const z0s = a[1]; put3(q, 0, 1.02, 0, 'push', 'down', null, (f, t, ph) => { const T = 9, u = ((t + ph * 2) % T) / T, out = u < 0.5, e = out ? u * 2 : 2 - u * 2, far = Math.max(-4.2, B + 2.4 - z0s); q.position.z = z0s + far * e; q.rotation.y = out ? 0 : Math.PI; }); }); q.traverse(m => { if (m.isMesh) m.userData.live = 1; }); }); }
    // 6: mirrors down both sides
    if (L > 5) [-1, 1].forEach(s => { for (let i = 0; i < 4; i++) { const z = B + 1.9 + i * 1.75; if (s > 0 && z > -1.4) return; bx(g, 0.03, 2, 1.65, shiny('mirror', 0x9fb4c4, 0xffffff), s * (w / 2 - 0.02), 2.45, z); } });
    // 7: a balcony of bikes along the back
    if (L > 6) { const y = 2.95; bx(g, w, 0.18, 2, dark, 0, y, B + 1); bx(g, w, 0.07, 0.04, rich ? glow : strip, 0, y, B + 2.02); bx(g, w, 0.06, 0.06, chrome, 0, y + 1.05, B + 1.95); for (let i = 0; i <= 12; i++) bx(g, 0.05, 1, 0.05, steel, -w / 2 + 0.1 + i * (w - 0.2) / 12, y + 0.55, B + 1.95); for (let i = 0; i < 5; i++) bx(g, 0.18, y, 0.18, dark, -w / 2 + 0.6 + i * (w - 1.2) / 4, y / 2, B + 1.9);
      for (let i = 0; i < 9; i++) { const q = grp((i - 4) * (w / 10), y + 0.09, B + 1.05); bx(q, 0.12, 0.5, 0.9, black, 0, 0.35, 0); const wh = cy(q, 0.28, 0.08, acc, 0, 0.32, 0.45, null, 18); wh.rotation.z = Math.PI / 2; bx(q, 0.5, 0.05, 0.05, chrome, 0, 1, 0.38); bx(q, 0.05, 0.5, 0.05, chrome, 0, 0.75, 0.38); if (i % 4 === 2) jobs.push(() => put3(q, 0, -0.18, Math.PI, 'bike', 'down', null)); } }
    // 8: ice baths at the back on the right
    if (L > 7) [0, 1].forEach(i => { const q = grp(-4.75 + i * 1.95, 0, FZ); cy(q, 0.8, 0.85, i ? steel : chrome, 0, 0.42, 0, null, 24); cy(q, 0.72, 0.03, MAT.ice || (MAT.ice = new THREE.MeshBasicMaterial({ color: 0x8fe0ff })), 0, 0.86, 0, null, 24); for (let j = 0; j < 7; j++) bx(q, 0.13, 0.08, 0.13, cream, Math.cos(j * 2.4) * 0.45, 0.89, Math.sin(j * 2.4) * 0.45).rotation.y = j; });
    // 9: tall windows high on the back wall, each side of the name
    if (L > 8) [-1, 1].forEach(s => [0, 1, 2].forEach(i => { const x = s * (nameW / 2 + 1.3 + i * 1.9); if (Math.abs(x) > w / 2 - 0.8) return; bx(g, 1.7, 2.4, 0.06, black, x, h - 1.7, B + 0.04); bx(g, 1.52, 2.2, 0.07, MAT.day || (MAT.day = new THREE.MeshBasicMaterial({ color: 0xbfe3f7 })), x, h - 1.7, B + 0.05); bx(g, 0.05, 2.2, 0.08, black, x, h - 1.7, B + 0.06); }));
    // 10: gold edging; after that one more banner for every level
    if (rich) { bx(g, nameW + 0.6, 0.07, 0.08, gold, 0, h - 0.1, B + 0.08); bx(g, nameW + 0.6, 0.07, 0.08, gold, 0, h - 1.42, B + 0.08); const nb = Math.min(8, L - 9); for (let i = 0; i < nb; i++) { const q = grp((i % 2 ? 1 : -1) * (2.9 + Math.floor(i / 2) * 1.5), h, B + 5); bx(q, 1.1, 0.05, 0.05, gold, 0, -0.1, 0); bx(q, 1, 1.25, 0.03, you, 0, -0.75, 0); crest(q, 0.38, 0, -0.72, 0.025); } }
    // the trainer runs this room: he stands by his board, or the board says the job is open
    { const T = o.trainer, q = L > 3 ? grp(1.75, 0, FZ - 0.9, -0.1) : grp([0.75, 1.6, 1.5][lv - 1], 0, [0.2, 1.4, 1.9][lv - 1], -0.15); bx(q, 1.3, 0.62, 0.05, black, 0.55, 1.95, -0.35); [-1, 1].forEach(s => bx(q, 0.05, 1.7, 0.05, steel, 0.55 + s * 0.55, 0.85, -0.38)); words(q, 1.22, 0.54, 0.55, 1.95, -0.32, T ? [T.n.toUpperCase(), 'ATHLETIC TRAINER'] : ['JOB OPEN', 'ATHLETIC TRAINER'], '#f4efe2', ink, 384);
      if (T && o.figs) { const f = person3(q, { n: T.n, id: T.n.length * 3 + 1, num: 0 }, 'down', -0.4, 0.15, Math.PI, Object.assign({}, o.kit, { c1: '#f4efe2', c2: col, c3: '#23272b', pat: 'solid' })); moves.push(t => DO.talk(f, t)); } }
    { const near = racks.slice().sort((a, b) => (b.position.z - a.position.z) || (Math.abs(a.position.x) - Math.abs(b.position.x))), took = new Set(), lift = i => { const r = near[i]; if (!r || took.has(r) || next >= team.length) return; took.add(r); const dl = i % 3 === 1; put3(r, 0, 0.62, Math.PI, dl ? 'dead' : 'squat', dl ? 'down' : 'rack', true); };
      [0, 1].forEach(lift); jobs.slice(0, 2).forEach(f => f()); [2, 3, 4, 5].forEach(lift); jobs.slice(2).forEach(f => f()); [6, 7].forEach(lift); if (L > 1 && near[0]) put3(near[0], -1.4, 0.95, Math.PI + 0.9, 'raise', 'down', false); while (next < team.length && took.size < near.length) { const was = next; lift(near.findIndex(r => !took.has(r))); if (was === next) break; }
      near.forEach(r => { if (!took.has(r)) bar(r, 1.3, 0.56); }); }
    const tick = (dt, t) => moves.forEach(m => m(t));
    return { g, tick, drop, cam: { at: [0, [1.8, 2.9, 4.1][lv - 1], d / 2 - 0.35], yaw: 0, range: L > 3 ? 0.8 : 0.6, pitch: [-0.1, -0.2, -0.3][lv - 1] + (L > 6 ? 0.04 : 0), fov: 60, amb: 1.9 } };
  }

  /* ---------------------------------------------------------------- trophy room: every trophy on lit glass along the back,
     the biggest on its own stand in the middle. The side walls are the scoreboard: the numbers are on the wall itself. */
  if (kind === 'trophy') {
    const C = o.cups || [], w = 11, d = 9.4, h = 4.3, B = -d / 2, velvet = tm('noise', 0x20242b, 3), strip = MAT['glow' + col] || (MAT['glow' + col] = new THREE.MeshBasicMaterial({ color: col }));
    shell(w, d, h, shiny('trophyfloor', 0x2c3036, 0x3a3f46), velvet, mat(0x121417)); bx(g, w, 0.05, 0.05, strip, 0, 0.06, B + 0.03); bx(g, w, 0.05, 0.05, strip, 0, h - 0.05, B + 0.03);
    light(0, 3.6, 0.4, 0xffe2b0, 30, 16); light(-3, 2.4, B + 1.8, 0xfff0d0, 12, 8); light(3, 2.4, B + 1.8, 0xfff0d0, 12, 8);
    const cupPic = (c, k, x, y, z) => { const H = c.h * k, W = H * c.ar, m = new THREE.Mesh(new THREE.PlaneGeometry(W, H), new THREE.MeshBasicMaterial({ map: TX(c.src), transparent: true, alphaTest: 0.05, color: c.n ? 0xffffff : 0x0c0e11 })); if (!c.n) m.material.opacity = 0.55; m.position.set(x, y + H / 2, z); m.userData.own = 1; g.add(m);
      if (c.n) { const r = new THREE.Mesh(new THREE.PlaneGeometry(W, H * 0.5), new THREE.MeshBasicMaterial({ map: TX(c.src), transparent: true, opacity: 0.16, depthWrite: false })); const uv = r.geometry.attributes.uv; for (let i = 0; i < 4; i++) uv.setY(i, uv.getY(i) > 0.5 ? 0 : 0.5); r.position.set(x, y - H * 0.25 - 0.03, z); r.userData.own = 1; g.add(r); } return H; };
    const TX = src => { const t = new THREE.TextureLoader().load(src); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4; return t; };
    const small = C.slice(0, 12), SX = 1.58; [[2.52, small.slice(6)], [0.96, small.slice(0, 6)]].forEach(([y, L]) => { const gl = MAT.shelf || (MAT.shelf = new THREE.MeshPhongMaterial({ color: 0xbfd6e6, specular: 0xffffff, shininess: 90, transparent: true, opacity: 0.35 })); bx(g, 10.5, 0.045, 0.62, gl, 0, y - 0.025, B + 0.36); bx(g, 10.5, 0.02, 0.02, glow, 0, y - 0.03, B + 0.67);
      L.forEach((c, i) => { const x = (i - 2.5) * SX + (i < 3 ? -0.3 : 0.3); if (c.n) spotlight(g, x, y + 1.36, B + 0.3, 1.3, 1.5, B + 0.03); cupPic(c, 1.24, x, y, B + 0.34); words(g, 1.5, 0.24, x, y - 0.17, B + 0.68, [c.t.toUpperCase() + (c.n > 1 ? '  ×' + c.n : '')], null, c.n ? '#ffe2a0' : '#59616a', 384, '"Barlow Condensed","Arial Narrow",Arial,sans-serif'); }); });
    { const c = C[12], z = B + 2.3; if (c) { cy(g, 0.62, 0.14, black, 0, 0.07, z, null, 40); cy(g, 0.46, 0.62, velvet, 0, 0.42, z, 0.4, 40); const t = part(g, new THREE.TorusGeometry(0.52, 0.02, 8, 50), c.n ? METAL[2] : strip, 0, 0.15, z); t.rotation.x = Math.PI / 2; cy(g, 0.47, 0.05, c.n ? METAL[2] : black, 0, 0.75, z, null, 40); if (c.n) { spotlight(g, 0, 4.15, z, 3.5, 2.5); glowAt(g, POOL, 2.6, 2.6, 0, 0.02, z, true); } cupPic(c, 0.98, 0, 0.78, z); words(g, 0.86, 0.17, 0, 0.45, z + 0.47, [(c.n ? c.t + (c.n > 1 ? '  ×' + c.n : '') : 'World Cup').toUpperCase()], c.n ? '#f2b705' : '#1b1e22', c.n ? ink : '#7c848b', 320); } }
    words(g, 5.2, 0.3, 0, h - 0.24, B + 0.05, [name], null, '#ffffff', 768);
    const wallL = grp(-w / 2 + 0.03, 0, 0, Math.PI / 2), wallR = grp(w / 2 - 0.03, 0, 0, -Math.PI / 2), go = [live(wallL, d, h, 1500, 0, h / 2, 0, (c, W, H, t) => wallDraw(c, W, H, t, o.walls[0], col), 12), live(wallR, d, h, 1500, 0, h / 2, 0, (c, W, H, t) => wallDraw(c, W, H, t, o.walls[1], col), 12)], seen = [0, 0];
    { const c = document.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'); x.fillStyle = 'rgba(8,10,13,.34)'; for (let i = 0; i < 64; i += 8) { x.fillRect(0, i, 64, 2); x.fillRect(i, 0, 2, 64); } const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(26, 12); t.anisotropy = 4; [wallL, wallR].forEach(q => { const m = new THREE.Mesh(new THREE.PlaneGeometry(d, h), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.position.set(0, h / 2, 0.01); m.userData.own = 1; q.add(m); }); }      // the grain of the lights
    return { g, tick: (dt, t, eye, yaw) => go.forEach((f, i) => { if ((i ? yaw : -yaw) < 0.3) return; seen[i] += dt; f(seen[i]); }), cam: { at: [0, 1.95, 1.9], yaw: 0, range: 1.75, pitch: 0, fov: 56, amb: 1.0, spots: { team: { at: [-1.35, 2.15, 0], yaw: -Math.PI / 2, pitch: 0, range: 0.6 }, me: { at: [1.35, 2.15, 0], yaw: Math.PI / 2, pitch: 0, range: 0.6 } } } };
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

/* The film: a real point, seen from above, the way the coach would show it. f: { n, dt, bk: [[x, y, kind]], fr: [text], cap, game }.
   Each frame is one piece of text, three letters a player: across, up the field, and a or x for in or out (filmPack in game.js). */
function filmDraw(c, W, H, t, f, o) {
  c.fillStyle = '#0a0d10'; c.fillRect(0, 0, W, H);
  const say = (s, x, y, px, col, al) => { c.font = '700 ' + Math.round(px) + 'px "Barlow Condensed","Arial Narrow",Arial,sans-serif'; c.textAlign = al || 'left'; c.textBaseline = 'middle'; c.fillStyle = col; c.fillText(s, x, y); };
  if (!f || !f.fr || f.fr.length < 3) { say(o.name, W / 2, H * 0.44, H * 0.16, '#ffffff', 'center'); say('Play a match and the film runs here', W / 2, H * 0.62, H * 0.075, '#9fb0bf', 'center'); return; }
  const top = H * 0.02, ph = H * 0.84, X = v => W * (0.03 + 0.94 * (1 - v)), Y = v => top + ph * (0.06 + 0.88 * v), N = f.fr.length, len = (N - 1) * f.dt, sp = Math.max(1, len / 24), T = len / sp + 2.5, u = Math.min(len, (t % T) * sp) / f.dt, i = Math.min(N - 2, Math.floor(u)), k = Math.min(1, u - i), r = H / 360;
  for (let q = 0; q < 12; q++) { c.fillStyle = f.game ? (q % 2 ? '#141037' : '#1b1547') : q % 2 ? '#2f7d4b' : '#2b7345'; c.fillRect(q * W / 12, top, W / 12 + 1, ph); }
  c.strokeStyle = f.game ? '#45e0ff' : 'rgba(255,255,255,.55)'; c.lineWidth = 2.5 * r; c.strokeRect(W * 0.02, top + 4 * r, W * 0.96, ph - 8 * r); c.beginPath(); c.moveTo(W / 2, top + 4 * r); c.lineTo(W / 2, top + ph - 4 * r); c.stroke();
  f.bk.forEach(b => { const x = X(b[1]), y = Y(b[0]), s = 11 * r; c.fillStyle = 'rgba(0,0,0,.35)'; c.beginPath(); c.ellipse(x + 3 * r, y + 4 * r, s, s * 0.85, 0, 0, 7); c.fill(); c.fillStyle = f.game ? '#ff4fd8' : '#e9b31c'; c.strokeStyle = 'rgba(0,0,0,.55)'; c.lineWidth = 1.5 * r; c.beginPath(); if (b[2] === 1) c.arc(x, y, s * 0.9, 0, 7); else if (b[2] === 2) { c.moveTo(x - s, y); c.lineTo(x + s * 0.8, y - s); c.lineTo(x + s * 0.8, y + s); c.closePath(); } else if (b[2] === 0) c.rect(x - s * 0.5, y - s * 1.3, s, s * 2.6); else c.rect(x - s * 0.8, y - s * 0.8, s * 1.6, s * 1.6); c.fill(); c.stroke(); });
  const at = (fr, p) => { const a = f.fr[fr], j = p * 3; return [(a.charCodeAt(j) - 40) / 80, (a.charCodeAt(j + 1) - 40) / 80, a[j + 2] === 'a']; };
  for (let p = 0; p < f.n * 2; p++) { const A = at(i, p), Z = at(i + 1, p), x = X(A[1] + (Z[1] - A[1]) * k), y = Y(A[0] + (Z[0] - A[0]) * k), col = p < f.n ? o.col : f.game ? '#45e0ff' : '#5db2f5';
    if (!A[2]) { c.fillStyle = col; c.globalAlpha = 0.5; for (let q = 0; q < 7; q++) { c.beginPath(); c.arc(x + Math.cos(q * 2.4 + p) * 9 * r * (0.4 + q / 9), y + Math.sin(q * 2.4 + p) * 9 * r * (0.4 + q / 9), (4.5 - q * 0.4) * r, 0, 7); c.fill(); } c.globalAlpha = 1; continue; }
    c.strokeStyle = col; c.globalAlpha = 0.45; c.lineWidth = 4 * r; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); for (let q = 1; q < 7 && i - q >= 0; q++) { const b = at(i - q, p); c.lineTo(X(b[1]), Y(b[0])); } c.stroke(); c.globalAlpha = 1;
    c.fillStyle = 'rgba(0,0,0,.4)'; c.beginPath(); c.arc(x + 2 * r, y + 3 * r, 9 * r, 0, 7); c.fill(); c.fillStyle = col; c.strokeStyle = '#fff'; c.lineWidth = 2.2 * r; if (f.game) { c.fillRect(x - 8 * r, y - 8 * r, 16 * r, 16 * r); c.strokeRect(x - 8 * r, y - 8 * r, 16 * r, 16 * r); } else { c.beginPath(); c.arc(x, y, 9 * r, 0, 7); c.fill(); c.stroke(); } }
  c.fillStyle = '#0a0d10'; c.fillRect(0, H * 0.875, W, H * 0.125); c.fillStyle = o.col; c.fillRect(0, H * 0.875, W * 0.012, H * 0.125); say(f.cap || '', W * 0.03, H * 0.943, H * 0.08, '#ffffff'); say(f.game ? 'PLAYER 1' : 'FILM', W * 0.97, H * 0.943, H * 0.07, '#f2b705', 'right');
  c.fillStyle = '#3a4148'; c.fillRect(0, H * 0.862, W, H * 0.013); c.fillStyle = o.col; c.fillRect(0, H * 0.862, W * Math.min(1, u / (N - 1)), H * 0.013);
  const g2 = c.createRadialGradient(W / 2, H * 0.45, H * 0.3, W / 2, H * 0.45, W * 0.62); g2.addColorStop(0, 'rgba(0,0,0,0)'); g2.addColorStop(1, 'rgba(0,0,0,.4)'); c.fillStyle = g2; c.fillRect(0, 0, W, H * 0.86);
}

/* The wall that is the scoreboard. w: { head, big: [value, label, note], rows: [[label, value]] }. The numbers are lit
   from inside the wall: no frame, no screen. They count up, and a light runs along the rows one at a time. */
function wallDraw(c, W, H, t, w, col) {
  c.globalCompositeOperation = 'source-over'; c.fillStyle = '#15181d'; c.fillRect(0, 0, W, H); const gl = c.createRadialGradient(W * 0.3, H * 0.45, 0, W * 0.3, H * 0.45, W * 0.6); gl.addColorStop(0, col + '55'); gl.addColorStop(1, col + '00'); c.fillStyle = gl; c.fillRect(0, 0, W, H);
  const txt = (s, x, y, px, fill, al, disp, blur, max) => { do { c.font = (disp ? '400 ' : '700 ') + Math.round(px) + 'px ' + (disp ? 'Bungee,"Arial Black",Impact,sans-serif' : '"Barlow Condensed","Arial Narrow",Arial,sans-serif'); px *= 0.94; } while (max && c.measureText(s).width > max && px > 12); c.textAlign = al || 'left'; c.textBaseline = 'middle'; c.fillStyle = fill; c.shadowColor = blur ? fill : 'transparent'; c.shadowBlur = blur || 0; c.fillText(s, x, y); c.shadowBlur = 0; };
  if (!w) return; const grow = Math.min(1, t / 1.4), ez = 1 - Math.pow(1 - grow, 3), num = v => { const m = /^([^\d]*)([\d,]+(?:\.\d+)?)(.*)$/.exec(String(v)); if (!m || ez >= 1) return String(v); const n = parseFloat(m[2].replace(/,/g, '')) * ez, dec = (m[2].split('.')[1] || '').length; return m[1] + (dec ? n.toFixed(dec) : Math.round(n).toLocaleString('en-US')) + m[3]; };
  const full = W; c.save(); W = H * 1.3; c.translate((full - W) / 2, 0);      // the wall glows from end to end; the numbers stand in the middle of it
  const M = W * 0.05; txt(w.head, M, H * 0.14, H * 0.085, '#ffffff', 'left', true, 0, W * 0.86); c.fillStyle = col; c.fillRect(M, H * 0.205, W * 0.86, H * 0.008);
  txt(num(w.big[0]), M, H * 0.47, H * 0.36, '#ffffff', 'left', true, 26 + 8 * Math.sin(t * 2), W * 0.44); txt(w.big[1], M, H * 0.7, H * 0.085, '#f2b705', 'left', false, 0, W * 0.44); txt(w.big[2] || '', M, H * 0.79, H * 0.062, '#aeb8c1', 'left', false, 0, W * 0.44);
  const R = w.rows, rh = H * 0.66 / Math.max(5, R.length), on = Math.floor(t / 1.6) % R.length; R.forEach((r, i) => { const y = H * 0.285 + rh * (i + 0.5); if (i === on) { c.fillStyle = col + '66'; c.fillRect(W * 0.55, y - rh * 0.46, W * 0.38, rh * 0.92); } txt(r[0], W * 0.565, y, rh * 0.52, i === on ? '#ffffff' : '#aeb8c1', 'left', false, 0, W * 0.2); txt(num(r[1]), W * 0.92, y, rh * 0.62, '#ffffff', 'right', true, i === on ? 14 : 0, W * 0.19); });
  c.restore();
}

/* Pictures of the team's real gear, taken once from the Gear room's own 3D models and hung in the lockers. Give it the jobs
   [{ key, w, h, build, ry, rx, hide }]; each call to step() takes one picture, and it cleans up after the last. */
export function gearShots(THREE, studio, jobs, done) {
  let r = null, sc, cam, at = 0;
  const end = () => { if (r) { r.dispose(); r.forceContextLoss(); r = null; } };
  return { end, step() {
    if (at >= jobs.length) { end(); return false; }
    if (!r) { r = new THREE.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setClearColor(0, 0); r.toneMapping = THREE.ACESFilmicToneMapping; r.toneMappingExposure = 1.15; sc = new THREE.Scene(); sc.environment = studio(THREE, r); const k = new THREE.DirectionalLight(0xfff2dc, 2.6); k.position.set(1, 16, 9); sc.add(k); const f = new THREE.DirectionalLight(0xffffff, 0.7); f.position.set(-8, 2, 8); sc.add(f); cam = new THREE.PerspectiveCamera(20, 1, 1, 300); }
    const j = jobs[at++], g = j.build(), p = new THREE.Group(); g.traverse(o => { if (j.hide && j.hide.includes(o.name)) o.visible = false; }); p.add(g); p.rotation.set(j.rx || 0, j.ry || 0, 0); sc.add(p); p.updateMatrixWorld(true);
    const bb = new THREE.Box3(); g.traverse(o => { if (o.isMesh) { let v = true; for (let q = o; q; q = q.parent) if (!q.visible) v = false; if (v) bb.expandByObject(o); } }); const s = bb.getSize(new THREE.Vector3()), c = bb.getCenter(new THREE.Vector3()), asp = j.w / j.h, H = Math.max(s.y, s.x / asp) * 1.06, dist = H / 2 / Math.tan(10 * Math.PI / 180) + s.z / 2;
    cam.aspect = asp; cam.updateProjectionMatrix(); cam.position.set(c.x, c.y + (j.up || 0) * dist, c.z + dist); cam.lookAt(c); r.setSize(j.w, j.h, false); r.render(sc, cam);
    const out = document.createElement('canvas'); out.width = j.w; out.height = j.h; out.getContext('2d').drawImage(r.domElement, 0, 0); sc.remove(p); g.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.material) { ['map', 'bumpMap'].forEach(k => o.material[k] && o.material[k].dispose()); o.material.dispose(); } });
    done(j.key, out); if (at >= jobs.length) end(); return at < jobs.length; } };
}
