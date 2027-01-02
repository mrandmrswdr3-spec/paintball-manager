/* The marker in 3D, for the gear room: brushed metal, an anodised body, a loader on top and an air tank behind, on a
   turntable under studio lights. Every shape is built here from plain solids. Nothing is downloaded and no real
   maker's marker is copied: the six bodies and the parts are this game's own designs.

   o: { bi      body model, 0 to 5
        b,f,t,k barrel 0-4, feeder 0-4, trigger 0-3, tank 0-4, s scope 0-4 (the catalog order: stock first)
        color   team colour, '#rrggbb'
        sel     'barrel' | 'feeder' | 'trigger' | 'tank' | '' : the part being looked at gets a faint lift, so it keeps its own colour } */
export function buildMarker(T, o) {
  const g = new T.Group(), team = new T.Color(o.color || '#e0245e');
  const mat = (color, metal, rough, more) => new T.MeshStandardMaterial(Object.assign({ color, metalness: metal, roughness: rough }, more || {}));
  const gloss = (color, more) => new T.MeshPhysicalMaterial(Object.assign({ color, metalness: 0.25, roughness: 0.38, clearcoat: 1, clearcoatRoughness: 0.18 }, more || {}));
  const STEEL = mat(0xb4bbc2, 1, 0.28), DARK = mat(0x1a1d21, 0.9, 0.42), BLACK = mat(0x0e1012, 0.6, 0.55), GOLD = mat(0xe7c14b, 1, 0.25), RUBBER = mat(0x121416, 0, 0.92);
  const TEAM = mat(team, 0.85, 0.3);
  const put = (grp, geo, m, x, y, z, rx, ry, rz) => { const k = new T.Mesh(geo, m); k.position.set(x || 0, y || 0, z || 0); k.rotation.set(rx || 0, ry || 0, rz || 0); grp.add(k); return k; };
  const poly = pts => { const s = new T.Shape(); pts.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); s.closePath(); return s; };
  const round = (w, h, r) => { const s = new T.Shape(), x = -w / 2, y = -h / 2; s.moveTo(x + r, y); s.lineTo(x + w - r, y); s.quadraticCurveTo(x + w, y, x + w, y + r); s.lineTo(x + w, y + h - r); s.quadraticCurveTo(x + w, y + h, x + w - r, y + h); s.lineTo(x + r, y + h); s.quadraticCurveTo(x, y + h, x, y + h - r); s.lineTo(x, y + r); s.quadraticCurveTo(x, y, x + r, y); return s; };
  const ext = (shape, depth, bevel) => { const e = new T.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: bevel, bevelSize: bevel, bevelSegments: 3, curveSegments: 14 }); e.translate(0, 0, -depth / 2); return e; };
  const cyl = (r, h, seg) => new T.CylinderGeometry(r, r, h, seg || 32);
  const part = name => { const p = new T.Group(); p.name = name; g.add(p); return p; };

  /* Body: a milled block. Each model has its own colour and number of cut-outs. */
  const bi = Math.max(0, Math.min(5, o.bi | 0));
  const BODY = [[0x5b6168, 0.75, 0.5], [0x4b5a48, 0.7, 0.5], [0x1f4f8a, 0.9, 0.3], [0xc3cad1, 1, 0.22], [0x7a1f1f, 0.9, 0.3], [0x15181b, 0.95, 0.26]][bi];
  const bodyM = mat(BODY[0], BODY[1], BODY[2]);
  const shape = round(9.8, 2.8, 0.55);
  for (let i = 0; i < Math.min(5, bi + 1); i++) { const h = new T.Path(), x = -3.7 + i * 0.9; h.moveTo(x, -0.1); h.lineTo(x + 0.5, -0.1); h.lineTo(x + 0.5, 0.9); h.lineTo(x, 0.9); h.closePath(); shape.holes.push(h); }
  const body = part('body');
  put(body, ext(shape, 2.0, 0.16), bodyM);
  put(body, new T.BoxGeometry(9.2, 0.5, 2.44), bi === 5 ? GOLD : DARK, 0, -0.85, 0);                      // the lower rail
  put(body, new T.BoxGeometry(5.2, 0.16, 2.5), TEAM, 1.6, 0.25, 0);                                       // a stripe in the team colour
  put(body, new T.BoxGeometry(4.6, 0.5, 1.5), DARK, 0.6, 1.5, 0);                                         // the top rail
  put(body, cyl(0.95, 1.0), STEEL, 0.4, 2.1, 0);                                                           // feed neck
  put(body, cyl(0.62, 0.5), STEEL, 4.95, 0.2, 0, 0, 0, Math.PI / 2);                                      // the back cap
  [-1, 1].forEach(sd => [[-4.2, 0.9], [4.2, 0.9], [-4.2, -0.3], [4.2, -0.3]].forEach(p => put(body, cyl(0.13, 0.12, 12), STEEL, p[0], p[1], sd * 1.18, Math.PI / 2)));   // screws

  /* Barrel: longer, slimmer, ported or two-piece as it gets better. */
  const b = Math.max(0, Math.min(4, o.b | 0)), bl = [9.6, 10.8, 14.2, 12.4, 13.4][b], br = [0.62, 0.57, 0.52, 0.47, 0.47][b];
  const bM = [mat(0x9aa1a8, 0.9, 0.45), mat(0xc9ced3, 1, 0.22), mat(0x8e969e, 1, 0.3), gloss(0x1b1e22), gloss(0x24282d)][b];
  const barrel = part('barrel'), bx = -4.9 - bl / 2;
  put(barrel, cyl(br, bl), bM, bx, 0.25, 0, 0, 0, Math.PI / 2);
  put(barrel, cyl(br + 0.16, 0.7), STEEL, -5.2, 0.25, 0, 0, 0, Math.PI / 2);                               // the collar where it threads in
  if (b === 1 || b === 4) put(barrel, cyl(br + 0.1, bl * 0.45), b === 4 ? gloss(0x1b1e22) : mat(0x7b838b, 1, 0.3), -4.9 - bl + bl * 0.225, 0.25, 0, 0, 0, Math.PI / 2);
  if (b >= 2) for (let i = 0; i < (b === 2 ? 6 : 4); i++) [0, 1, 2].forEach(a => put(barrel, cyl(0.1, br * 2.06, 10), BLACK, -4.9 - bl + 0.9 + i * 0.8, 0.25, 0, a * Math.PI / 3, 0, 0));   // porting
  if (b === 3) [0.25, 0.5, 0.75].forEach(f => put(barrel, new T.TorusGeometry(br + 0.02, 0.05, 8, 28), STEEL, -4.9 - bl * f, 0.25, 0, 0, Math.PI / 2, 0));
  if (b === 4) {                                                                                           // a slotted muzzle tip, our own shape
    put(barrel, cyl(br + 0.24, 1.5), mat(0xc9ced3, 1, 0.22), -4.9 - bl + 0.75, 0.25, 0, 0, 0, Math.PI / 2);
    [0, 1, 2, 3].forEach(a => put(barrel, new T.BoxGeometry(0.9, 0.16, (br + 0.24) * 2.04), BLACK, -4.9 - bl + 0.7, 0.25, 0, a * Math.PI / 4, 0, 0));
  }
  put(barrel, cyl(br * 0.72, 0.06), BLACK, -4.9 - bl - 0.01, 0.25, 0, 0, 0, Math.PI / 2);                 // the bore

  /* Feeder: a round gravity hopper up to a low, sharp loader. */
  const f = Math.max(0, Math.min(4, o.f | 0)), feeder = part('feeder');
  if (f < 2) {
    const shell = put(feeder, new T.SphereGeometry(1, 36, 24), f ? gloss(0x4a525b) : mat(0x3b4148, 0.1, 0.6), 0.4, 3.9, 0); shell.scale.set(f ? 3.4 : 3.0, f ? 1.6 : 1.5, 1.9);
    put(feeder, cyl(0.9, 0.3), mat(0x6f7780, 0.8, 0.4), 0.4, 5.4, 0);
    if (f) put(feeder, cyl(0.42, 0.2), GOLD, 1.9, 3.7, 1.75, Math.PI / 2);
  } else {
    const prof = [[[-3.2, 0], [-2.6, 2.6], [3.2, 2.8], [4.2, 1.2], [3.4, -0.2]], [[-3.0, 0], [-2.2, 2.0], [3.0, 2.2], [4.0, 0.8], [3.4, -0.2]], [[-3.4, -0.1], [-2.0, 2.2], [3.8, 2.0], [4.8, 0.6], [3.8, -0.2]]][f - 2];
    put(feeder, ext(poly(prof), 2.1, 0.2), [gloss(0x2b3036), mat(0xc9ced3, 1, 0.24), gloss(0x101214)][f - 2], 0.2, 2.7, 0);
    if (f === 2) put(feeder, new T.TorusGeometry(0.75, 0.12, 10, 28), GOLD, 0.8, 4.0, 1.28);
    if (f === 3) { put(feeder, new T.BoxGeometry(4.6, 0.1, 2.56), BLACK, 0.9, 4.2, 0); put(feeder, cyl(0.26, 0.2), TEAM, -1.0, 3.5, 1.28, Math.PI / 2); }
    if (f === 4) { put(feeder, new T.BoxGeometry(5.0, 0.2, 2.56), GOLD, 1.0, 4.35, 0); put(feeder, new T.BoxGeometry(4.2, 0.12, 2.56), GOLD, 0.9, 3.6, 0); }
  }

  /* Grip, guard and the regulator out front: the same on every marker. */
  const frame = part('frame');
  put(frame, ext(poly([[1.1, -1.3], [3.5, -1.3], [4.3, -5.4], [2.1, -5.4]]), 1.5, 0.18), RUBBER);
  [-2.2, -3.0, -3.8, -4.6].forEach((y, i) => put(frame, new T.BoxGeometry(1.5, 0.14, 1.9), DARK, 2.5 + i * 0.16, y, 0));
  put(frame, new T.TorusGeometry(1.7, 0.13, 10, 28, Math.PI), DARK, -0.6, -1.35, 0, 0, 0, Math.PI);
  put(frame, cyl(0.68, 3.0), STEEL, -3.6, -2.7, 0, 0, 0, 0.12);
  put(frame, cyl(0.78, 0.5), DARK, -3.42, -4.2, 0, 0, 0, 0.12);
  put(frame, cyl(0.3, 0.3, 16), GOLD, -3.75, -1.25, 0, 0, 0, 0.12);

  /* Trigger: single blade, roller, long two-finger switch, magnetic blade. */
  const t = Math.max(0, Math.min(3, o.t | 0)), trig = part('trigger');
  // A real trigger is a thin curved blade, not a block: a strip bent forward, longer for the two-finger ones.
  const blade = (len, bow, w) => { const N = 10, L = [], Rr = []; for (let i = 0; i <= N; i++) { const u = i / N, x = -bow * Math.sin(u * Math.PI * 0.62) - u * 0.25, y = -u * len; L.push([x - w / 2, y]); Rr.unshift([x + w / 2, y]); } return poly(L.concat(Rr)); };
  const tl = [1.25, 1.35, 1.6, 1.7][t], tw = [0.2, 0.18, 0.17, 0.15][t];
  put(trig, ext(blade(tl, [0.3, 0.38, 0.5, 0.55][t], tw), t >= 2 ? 0.62 : 0.4, 0.03), [mat(0x8e969e, 1, 0.35), mat(0xc9ced3, 1, 0.22), GOLD, mat(0x1b1e22, 1, 0.3)][t], 0.75, -1.35, 0);
  put(trig, cyl(0.12, 0.7, 12), STEEL, 0.75, -1.4, 0, Math.PI / 2);                                         // the pivot pin
  if (t === 1 || t === 3) put(trig, cyl(0.1, 0.5, 12), STEEL, 0.95, -1.9, 0, 0, 0, Math.PI / 2);          // the adjuster screw behind it

  /* Tank: a big steel bottle down to a short carbon one, screwed in behind the grip. */
  const k = Math.max(0, Math.min(4, o.k | 0)), tk = [[7.8, 1.4], [7.0, 1.25], [7.0, 1.15], [4.8, 1.1], [6.2, 1.0]][k], tank = part('tank');
  const tM = [mat(0x8e969e, 0.7, 0.5), mat(0xd0d5da, 1, 0.2), gloss(0x1d2126), gloss(0x1d2126), gloss(0x14171a)][k];
  const tg = new T.Group(); tg.position.set(4.1, -4.4, 0); tg.rotation.z = -0.28; tank.add(tg);
  put(tg, cyl(0.5, 1.1), GOLD, 0.5, 0, 0, 0, 0, Math.PI / 2);                                              // the regulator
  put(tg, cyl(0.62, 0.3), STEEL, 0.1, 0, 0, 0, 0, Math.PI / 2);
  put(tg, new T.CapsuleGeometry(tk[1], tk[0] - tk[1] * 2, 10, 28), tM, 1.0 + tk[0] / 2, 0, 0, 0, 0, Math.PI / 2);
  if (k >= 2) for (let i = 0; i < (k === 3 ? 2 : 4); i++) put(tg, new T.TorusGeometry(tk[1] + 0.01, 0.045, 8, 32), mat(0x4a525b, 0.6, 0.4), 2.2 + i * 1.1, 0, 0, 0, Math.PI / 2, 0);
  if (k === 4) put(tg, cyl(tk[1] + 0.03, 0.6), GOLD, 1.0 + tk[0] - tk[1] - 0.6, 0, 0, 0, 0, Math.PI / 2);
  if (k === 1) put(tg, cyl(tk[1] + 0.03, 0.4), mat(0x8e969e, 1, 0.3), 2.0, 0, 0, 0, 0, Math.PI / 2);

  /* Scope: nothing, a red dot window, a 2x tube, a long 4x tube, a square thermal sight, on a rail over the barrel. */
  const s = Math.max(0, Math.min(4, o.s | 0)), scope = part('scope');
  if (s) {
    const L = [0, 1.8, 3.4, 5.6, 3.6][s], sx = -5.5 - L / 2, GLASS = s === 4 ? mat(0xff8a2a, 0.2, 0.1) : mat(0x29506e, 0.3, 0.08), R90 = Math.PI / 2;
    put(scope, new T.BoxGeometry(L * 0.8, 0.3, 0.8), DARK, sx, 1.1, 0);                                     // the rail and its two feet
    [-0.28, 0.28].forEach(q => put(scope, new T.BoxGeometry(0.45, 0.9, 0.9), DARK, sx + q * L, 1.5, 0));
    if (s === 1) { const w = new T.Group(); w.position.set(sx, 2.7, 0); w.rotation.y = R90; scope.add(w); put(w, new T.TorusGeometry(0.95, 0.2, 10, 30), BLACK); put(w, cyl(0.9, 0.06), GLASS, 0, 0, 0, R90); put(w, new T.SphereGeometry(0.12, 12, 10), mat(0xff3b30, 0, 0.4)); }
    else if (s === 4) {
      put(scope, new T.BoxGeometry(L, 1.7, 1.6), BLACK, sx, 2.6, 0); put(scope, new T.BoxGeometry(L * 0.7, 0.12, 1.2), TEAM, sx, 3.5, 0);
      put(scope, cyl(0.72, 0.9), DARK, sx - L / 2 - 0.3, 2.6, 0, 0, 0, R90); put(scope, cyl(0.58, 0.05), GLASS, sx - L / 2 - 0.77, 2.6, 0, 0, 0, R90);
      put(scope, cyl(0.6, 0.8), DARK, sx + L / 2 + 0.3, 2.6, 0, 0, 0, R90); put(scope, cyl(0.46, 0.05), GLASS, sx + L / 2 + 0.72, 2.6, 0, 0, 0, R90);
      [-0.7, 0, 0.7].forEach(q => put(scope, new T.BoxGeometry(0.34, 0.2, 0.06), STEEL, sx + q, 2.9, 0.83));
    } else {
      put(scope, cyl(0.55, L), BLACK, sx, 2.45, 0, 0, 0, R90);
      [[-L / 2, s === 3 ? 1.1 : 0.85, 1.3], [L / 2, 0.75, 0.9]].forEach(q => { put(scope, cyl(q[1], q[2]), BLACK, sx + q[0], 2.45, 0, 0, 0, R90); put(scope, cyl(q[1] * 0.82, 0.05), GLASS, sx + q[0] + Math.sign(q[0]) * (q[2] / 2 + 0.01), 2.45, 0, 0, 0, R90); });
      put(scope, cyl(0.3, 0.7), STEEL, sx, 3.1, 0); put(scope, new T.TorusGeometry(0.57, 0.07, 8, 28), TEAM, sx + 0.7, 2.45, 0, 0, R90, 0);
    }
  }

  /* The part being looked at glows in the team colour. */
  const lit = g.getObjectByName(o.sel || '');
  if (lit) lit.traverse(m => { if (m.isMesh) { m.material = m.material.clone(); m.material.emissive = team.clone(); m.material.emissiveIntensity = 0.05; } });

  // Centre it on its own middle so it turns about itself.
  const box = new T.Box3().setFromObject(g), c = box.getCenter(new T.Vector3()); g.children.forEach(ch => ch.position.sub(c));
  g.userData.size = box.getSize(new T.Vector3());
  return g;
}

/* Studio light for metal to reflect: three soft boxes in a dark room, baked once into an environment map. */
export function studio(T, renderer) {
  const s = new T.Scene(); s.background = new T.Color(0x07080a);
  const panel = (w, h, x, y, z, v) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(v, v, v), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  panel(34, 14, 0, 26, 6, 9); panel(12, 26, -30, 8, 14, 5); panel(12, 26, 30, 6, -10, 3.5); panel(40, 6, 0, -4, 30, 1.6); panel(40, 6, 0, 2, -30, 1.2);
  const pm = new T.PMREMGenerator(renderer), tex = pm.fromScene(s, 0.03).texture; pm.dispose();
  s.traverse(m => { if (m.geometry) m.geometry.dispose(); if (m.material) m.material.dispose(); });
  return tex;
}
