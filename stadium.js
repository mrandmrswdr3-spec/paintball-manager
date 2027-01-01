/* Your complex, in 3D: seating, lights, scoreboard, sponsor boards, the food stands, the gym and the pro shop round the
   home field. It grows with the levels built in the manager. The 3D game puts it round the Home field and the manager's
   Complex page shows the same model. Everything is plain shapes and words drawn here: no real brands, nothing downloaded.

   o: { W, L          the field in metres (long way is z; your end is +z)
        lv            { field, stands, conc, gym, shop }: 0 and up. Buildings look the same past 3; the stands add rows up to 9
        jobs          { stands: true, ... }: being built right now
        color, name   team colour and name
        fans          how many fans (fills the seats and the car park)
        sponsors      [names] for the boards and the paint on the field
        surface       'grass' or 'turf'
        box           true to draw the coach's office, up high at your end (the manager's page only)
        field         true to draw the field itself too (the manager's page); the 3D game draws its own } */
export function buildComplex(THREE, K, o) {
  const { tm, mat, signMat, bx, cy, prism, part, MAT } = K, g = new THREE.Group();
  const W = o.W, L = o.L, lv = o.lv || {}, col = o.color || '#e0245e', jobs = o.jobs || {}, fans = o.fans || 0, name = String(o.name || 'Home').toUpperCase().slice(0, 18);
  let seed = 4242; const r = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const at = (x, z, ry) => { const q = new THREE.Group(); q.position.set(x, 0, z); if (ry) q.rotation.y = ry; g.add(q); return q; };
  const lamp = MAT.lamp || (MAT.lamp = new THREE.MeshBasicMaterial({ color: 0xfff7d6 })), steel = mat(0x8a9198), dark = mat(0x2a2d30), cream = mat(0xe8e2d0), you = mat(col);
  const SHIRTS = [0xe8e2d0, 0x2f6fb0, 0xd1a521, 0x3a3f44, 0xb5452c, 0x4e8a55].map(c => mat(c));
  const ink = '#14171a';
  // words on a board, drawn here: lines of text, the first one big
  const board = (lines, bg, fg) => { const k = 'bd:' + lines.join('|') + bg + fg; if (MAT[k]) return MAT[k];
    const c = document.createElement('canvas'); c.width = 512; c.height = 256; const x = c.getContext('2d'); x.fillStyle = bg; x.fillRect(0, 0, 512, 256); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = fg;
    lines.forEach((t, i) => { let s = i ? 44 : 92; x.font = '900 ' + s + 'px "Arial Black", Impact, Arial, sans-serif'; while (x.measureText(t).width > 470 && s > 20) { s -= 4; x.font = '900 ' + s + 'px "Arial Black", Impact, Arial, sans-serif'; } x.fillText(t, 256, i ? 150 + i * 52 - 26 : (lines.length > 1 ? 86 : 128)); });
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return (MAT[k] = new THREE.MeshLambertMaterial({ map: t })); };
  // paint on the grass: see-through, lying flat
  const paint = (draw, w, d, x, z, ry) => { const c = document.createElement('canvas'); c.width = 512; c.height = Math.round(512 * d / w); draw(c.getContext('2d'), c.width, c.height);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.rotation.z = ry || 0; m.position.set(x, 0.018, z); m.userData.own = 1; g.add(m); };
  const sp = (o.sponsors || []).map(s => String(s).toUpperCase()).filter(Boolean), words = sp.length ? sp : [name];

  // a bank of seats: rows step up and back from the front (local +x is away from the field), people on it by how full it is
  const stand = (q, len, rows, fill, roof) => {
    const seat = tm('ribs', col, 0.55), conc = tm('noise', 0xb9bdc0, 2), D = 0.85, H = 0.42; let people = 0;
    for (let i = 0; i < rows; i++) { bx(q, D, H * (i + 1), len, conc, i * D + D / 2, H * (i + 1) / 2, 0); bx(q, D * 0.6, 0.12, len - 0.4, i % 4 === 3 ? cream : seat, i * D + D * 0.6, H * (i + 1) + 0.06, 0);
      const n = Math.floor((len - 0.6) / 0.62); for (let k = 0; k < n && people < 150; k++) if (r() < fill) { people++; bx(q, 0.36, 0.62, 0.34, SHIRTS[Math.floor(r() * 6)], i * D + D * 0.6, H * (i + 1) + 0.43, -len / 2 + 0.5 + k * 0.62); } }
    bx(q, 0.3, H * rows + 1.2, len, conc, rows * D + 0.15, (H * rows + 1.2) / 2, 0); bx(q, 0.34, 0.5, len, you, rows * D + 0.15, H * rows + 1.2, 0);           // back wall with a band in your colour
    if (roof) { const top = H * rows + 3.6; for (let z = -len / 2 + 1; z <= len / 2 - 0.9; z += Math.max(5, (len - 2) / Math.round((len - 2) / 6))) bx(q, 0.26, top, 0.26, steel, rows * D + 0.6, top / 2, z);
      bx(q, rows * D + 2.2, 0.2, len + 1, tm('ribs', col, 1.2), rows * D / 2 - 0.2, top + 0.2, 0).rotation.z = -0.07; }
  };
  const tower = (x, z) => { const q = at(x, z, Math.atan2(-x, -z)); cy(q, 0.28, 17, steel, 0, 8.5, 0, 0.2, 8); bx(q, 3.4, 1.8, 0.35, dark, 0, 17.4, 0); bx(q, 3.1, 1.5, 0.1, lamp, 0, 17.4, 0.22).castShadow = false; };
  const scaffold = (x, z, w, d, h) => { const q = at(x, z), y = mat(0xf2b705); [-1, 1].forEach(a => [-1, 1].forEach(b => bx(q, 0.14, h, 0.14, y, a * w / 2, h / 2, b * d / 2))); [h * 0.35, h * 0.7, h].forEach(yy => { bx(q, w, 0.1, 0.1, y, 0, yy, d / 2); bx(q, w, 0.1, 0.1, y, 0, yy, -d / 2); bx(q, 0.1, 0.1, d, y, w / 2, yy, 0); bx(q, 0.1, 0.1, d, y, -w / 2, yy, 0); });
    cy(q, 0.22, h + 7, y, w / 2 + 1.5, (h + 7) / 2, 0, null, 6); bx(q, 9, 0.3, 0.3, y, w / 2 - 1.5, h + 6.6, 0); bx(q, 0.06, 3, 0.06, dark, w / 2 - 4.5, h + 5, 0); };
  // a small building with a flat roof, a band in a colour, a glass front and a sign over the door (front faces local +z)
  const shop = (q, w, d, h, wall, band, sign, glass) => { bx(q, w, h, d, wall, 0, h / 2, 0); bx(q, w + 0.3, 0.35, d + 0.3, band, 0, h + 0.17, 0); bx(q, w * 0.86, h * (glass || 0.45), 0.08, mat(0x2b3a44), 0, h * 0.36, d / 2 + 0.03); bx(q, 1.1, 2.0, 0.1, dark, 0, 1.0, d / 2 + 0.06);
    if (sign) bx(q, Math.min(w * 0.8, 6), Math.min(1.1, h * 0.24), 0.12, signMat(sign, '#f4efe2', ink), 0, h * 0.82, d / 2 + 0.08); };

  const sLv = lv.stands | 0, more = Math.max(0, Math.min(6, sLv - 3)), fill = sLv ? Math.max(0.06, Math.min(0.92, fans / (sLv > 3 ? 3500 + 1200 * (sLv - 3) : [1, 150, 900, 3500][sLv]))) : 0, E = W / 2 + 3.4, N = L / 2 + 3.8;
  // ---- seating ----
  if (jobs.stands) scaffold(E + 4, 0, 6, 12, 4 + Math.min(3, sLv) * 2);
  if (sLv === 1) stand(at(E, 0), 14, 5, fill, false);
  if (sLv === 2) { stand(at(E, 0), L - 6, 9, fill, true); stand(at(-E, 0, Math.PI), L - 10, 6, fill * 0.8, false); }
  if (sLv >= 3) { stand(at(E, 0), L - 2, 14 + more, fill, true); stand(at(-E, 0, Math.PI), L - 2, 14 + more, fill, true); stand(at(0, -N, Math.PI / 2), W - 2, 10, fill * 0.9, false); stand(at(0, N, -Math.PI / 2), W - 2, 7, fill * 0.7, false);
    [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(c => tower(c[0] * (W / 2 + 5.5), c[1] * (L / 2 + 5.5)));
    for (let i = 0; i < 8; i++) { const sx = i % 2 ? 1 : -1, z = -L / 2 + 3 + Math.floor(i / 2) * (L - 6) / 3, q = at(sx * (E + (14 + more) * 0.85 + 1.4), z); const up = more * 0.42; cy(q, 0.07, 9.5 + up, steel, 0, 4.75 + up / 2, 0, null, 6); bx(q, 0.05, 0.9, 1.5, i % 4 < 2 ? you : cream, 0, 8.9 + up, 0.8); } }
  if (sLv === 2) [[1, -1], [-1, -1]].forEach(c => tower(c[0] * (W / 2 + 5.5), c[1] * (L / 2 + 5.5)));
  // ---- the scoreboard at the far end ----
  if (sLv >= 2 || (lv.field | 0) >= 3) { const big = sLv >= 3, bw = big ? 11 : 7, bh = big ? 5.5 : 3.5, z = -(N + (big ? 10 * 0.85 + 2.5 : 3)), q = at(0, z), y0 = big ? 9.5 : 4.5;
    [-1, 1].forEach(s => bx(q, 0.4, y0 + bh, 0.4, steel, s * (bw / 2 - 0.6), (y0 + bh) / 2, -0.3)); bx(q, bw + 0.5, bh + 0.5, 0.3, dark, 0, y0 + bh / 2, -0.1); bx(q, bw, bh, 0.12, board([name, 'HOME   0 – 0   AWAY'].concat(sp.length ? [sp[0]] : []), ink, '#f2b705'), 0, y0 + bh / 2, 0.1); }
  // ---- sponsor boards down both sides, and paint on the field ----
  if ((lv.field | 0) >= 1) { const n = Math.max(2, Math.floor((L - 4) / 3.5)), sty = [['#f4efe2', ink], [col, '#ffffff'], [ink, '#f2b705']];
    for (let i = 0; i < n; i++) [-1, 1].forEach(s => { const st = sty[(i + (s > 0 ? 0 : 1)) % 3], t = i % 3 === 1 ? name : words[(i + (s > 0 ? 0 : 1)) % words.length]; bx(g, 0.12, 0.95, 3.2, signMat(t, st[0], st[1]), s * (W / 2 + 2.3), 0.62, -L / 2 + 2 + 1.75 + i * ((L - 4) / n)); });
    const ini = name.split(/\s+/).map(w => w[0]).join('').slice(0, 3);
    paint((x, w, h) => { x.strokeStyle = col; x.lineWidth = 26; x.globalAlpha = 0.85; x.beginPath(); x.arc(w / 2, h / 2, w * 0.4, 0, 7); x.stroke(); x.fillStyle = '#ffffff'; x.globalAlpha = 0.8; x.font = '900 ' + Math.round(w * 0.36) + 'px "Arial Black", Impact, sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(ini, w / 2, h / 2 + w * 0.02); }, 7, 7, 0, 0, Math.PI / 2);
    words.slice(0, 2).forEach((t, i) => paint((x, w, h) => { x.fillStyle = '#ffffff'; x.globalAlpha = 0.55; let s = Math.round(h * 0.7); x.font = '900 ' + s + 'px "Arial Black", Impact, sans-serif'; while (x.measureText(t).width > w * 0.94 && s > 16) { s -= 4; x.font = '900 ' + s + 'px "Arial Black", Impact, sans-serif'; } x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, w / 2, h / 2); }, Math.min(W * 0.7, 16), 2.6, 0, (i ? 1 : -1) * L * 0.3, i ? 0 : Math.PI)); }
  // ---- the field's own extras: benches at level 2, a camera tower at level 3 ----
  if ((lv.field | 0) >= 2) [-1, 1].forEach(s => { const q = at(s * (W / 2 - 4), L / 2 + 2.6); bx(q, 4, 0.12, 1.4, you, 0, 2.3, 0); [-1, 1].forEach(a => bx(q, 0.1, 2.3, 0.1, steel, a * 1.9, 1.15, -0.6)); bx(q, 3.6, 0.1, 0.45, cream, 0, 0.5, 0.2); });
  if ((lv.field | 0) >= 3 && sLv < 3) { const q = at(-(W / 2 + 4.5), 0); [-1, 1].forEach(a => [-1, 1].forEach(b => bx(q, 0.14, 6, 0.14, steel, a * 1.1, 3, b * 1.1))); bx(q, 2.6, 0.18, 2.6, dark, 0, 6.1, 0); bx(q, 0.5, 0.5, 0.9, dark, 0.4, 6.7, 0); }
  if (jobs.field) scaffold(-(W / 2 + 6), L / 2 - 6, 4, 4, 4);
  // ---- food, at the corner on your right ----
  const cLv = lv.conc | 0, cx = W / 2 + 11, cz = L / 2 + 9;
  if (jobs.conc) scaffold(cx + 5, cz, 5, 4, 3 + Math.min(3, cLv));
  if (cLv === 1) { const q = at(cx, cz, Math.PI); bx(q, 2.2, 0.9, 0.9, cream, 0, 0.45, 0); [-1, 1].forEach(a => [-1, 1].forEach(b => bx(q, 0.08, 2.2, 0.08, steel, a * 1.4, 1.1, b * 1.2))); prism(q, 3.2, 1.0, 2.8, 0xc8102e, 0, 2.2, 0); }
  if (cLv >= 2) for (let i = 0; i < (cLv >= 3 ? 3 : 1); i++) { const q = at(cx + i * 7.5, cz, Math.PI); shop(q, 6, 3.4, 3.4, cream, mat([0xc8102e, 0x2f6fb0, 0xd1a521][i]), ['FOOD', 'GRILL', 'DRINKS'][i], 0.3); bx(q, 6.4, 0.12, 1.5, mat([0xc8102e, 0x2f6fb0, 0xd1a521][i]), 0, 2.75, 2.3).rotation.x = 0.22; }
  if (cLv >= 3) for (let i = 0; i < 5; i++) { const q = at(cx - 1 + i * 4, cz - 6); cy(q, 0.75, 0.08, cream, 0, 0.78, 0, null, 12); cy(q, 0.06, 2.3, steel, 0, 1.15, 0, null, 6); part(q, new THREE.ConeGeometry(1.5, 0.6, 10), mat([0xc8102e, 0xe8e2d0][i % 2]), 0, 2.5, 0); }
  // ---- the pro shop, at the corner on your left ----
  const pLv = lv.shop | 0, px = -(W / 2 + 11), pz = L / 2 + 9;
  if (jobs.shop) scaffold(px - 6, pz, 5, 4, 3 + Math.min(3, pLv) * 1.5);
  if (pLv === 1) shop(at(px, pz, Math.PI), 3.4, 3, 2.9, cream, you, 'MERCH', 0.35);
  if (pLv === 2) shop(at(px, pz, Math.PI), 9, 6, 4.3, cream, you, 'PRO SHOP', 0.5);
  if (pLv >= 3) { const q = at(px - 2, pz + 1, Math.PI); shop(q, 14, 8, 7, cream, you, name, 0.62); bx(q, 14.1, 0.5, 8.1, you, 0, 3.6, 0); [-1, 1].forEach(a => { cy(q, 0.07, 10, steel, a * 6.4, 5, 4.6, null, 6); bx(q, 1.5, 0.9, 0.05, you, a * 6.4 + 0.8, 9.4, 4.6); }); }
  // ---- the gym, at the far corner on your left ----
  const gLv = lv.gym | 0, gx = -(W / 2 + 12), gz = -(L / 2 + 10);
  if (jobs.gym) scaffold(gx - 7, gz, 5, 4, 3 + Math.min(3, gLv) * 1.5);
  if (gLv === 1) shop(at(gx, gz), 5, 4, 3, tm('ribs', 0x9aa3a6, 1.2), dark, 'GYM', 0.2);
  if (gLv === 2) shop(at(gx, gz), 11, 7, 4.6, tm('brick', 0xb07a62, 2.2), dark, 'GYM', 0.4);
  if (gLv >= 3) { const up = Math.min(7, gLv - 3), wd = 16 + up * 0.7, q = at(gx - 2 - up * 0.35, gz - 1); shop(q, wd, 9, 8, tm('noise', gLv > 5 ? 0x4a525b : 0xd9dde0, 3), you, 'PERFORMANCE', 0.7); bx(q, wd + 0.1, 0.4, 9.1, gLv > 5 ? you : dark, 0, 4.1, 0);   // wider with each level, darker at 6, windows at 9, a gold roof line at 10
    if (gLv > 8) for (let k = 0; k < 5; k++) bx(q, 2, 1.6, 0.1, mat(0xbfe3f7), (k - 2) * 2.9, 5.4, 4.53); if (gLv > 9) bx(q, wd + 0.3, 0.3, 9.3, mat(0xe0a81c), 0, 8.1, 0); }
  // ---- the coach's office, up on legs behind your end ----
  if (o.box) { const q = at(0, 32, Math.PI), y = 8.2; [-1, 1].forEach(a => [-1, 1].forEach(b => bx(q, 0.5, y, 0.5, steel, a * 3.6, y / 2, b * 2.3))); bx(q, 2.2, y, 2.2, tm('noise', 0xb9bdc0, 2), 0, y / 2, -1.4); bx(q, 9.4, 0.35, 6.8, dark, 0, y - 0.1, 0); bx(q, 9, 3.3, 6.2, cream, 0, y + 1.65, 0); bx(q, 9.6, 0.4, 7, you, 0, y + 3.5, 0); bx(q, 8.6, 1.9, 0.1, mat(0x2b3a44), 0, y + 1.7, 3.12); for (let i = 1; i < 4; i++) bx(q, 0.1, 1.9, 0.12, cream, -4.3 + i * 2.15, y + 1.7, 3.14); }
  // ---- cars, at the far corner on your right: the more fans, the fuller ----
  if (sLv >= 1) { const q = at(W / 2 + 14, -(L / 2 + 12)), n = Math.min(24, 3 + Math.floor(fans / 60)), P = [0xb85c34, 0x5a8a9c, 0xd6ad42, 0x7c8376, 0x9a4444, 0xe8e2d0, 0x2a2d30];
    bx(q, 22, 0.06, 13, tm('crack', 0x55585b, 5), 0, 0.03, 0); for (let i = 0; i < 9; i++) bx(q, 0.1, 0.02, 4.4, cream, -10 + i * 2.5, 0.07, -3.6), bx(q, 0.1, 0.02, 4.4, cream, -10 + i * 2.5, 0.07, 3.6);
    for (let i = 0; i < n; i++) { const x = -8.75 + (i % 8) * 2.5, z = i < 8 ? -3.6 : i < 16 ? 3.6 : 0, c = tm('noise', P[Math.floor(r() * P.length)], 2); if (i >= 16 && i % 2) continue; bx(q, 1.8, 0.6, 4.1, c, x, 0.6, z); bx(q, 1.6, 0.5, 2.1, mat(0x2b3a44), x, 1.15, z - 0.2); } }
  // ---- the field itself, for the manager's page ----
  if (o.field) { const turf = o.surface === 'turf', gm = turf ? tm('noise', 0x41b05c, 2) : tm('grass', 0x58a650, 3), flat = (w, d, x, z, m, y) => { const p = new THREE.Mesh(new THREE.PlaneGeometry(w, d), m); p.rotation.x = -Math.PI / 2; p.position.set(x, y, z); p.receiveShadow = true; g.add(p); return p; };
    bx(g, W + 5, 0.1, L + 6.4, gm, 0, 0.0, 0).castShadow = false; const wh = MAT.fl || (MAT.fl = new THREE.MeshBasicMaterial({ color: 0xffffff }));
    [[W, 0.16, 0, -L / 2], [W, 0.16, 0, L / 2], [0.16, L, -W / 2, 0], [0.16, L, W / 2, 0], [W, 0.12, 0, 0]].forEach(a => flat(a[0], a[1], a[2], a[3], wh, 0.06));
    if (!turf) { const sm = MAT.mow2 || (MAT.mow2 = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.08, depthWrite: false })); for (let z = -L / 2; z < L / 2 - 1; z += 9.6) { const p = flat(W, 4.8, 0, z + 2.4, sm, 0.055); p.userData.own = 0; } }
    const yb = mat(0xf2b705); [[-0.3, 0.3, 0], [0.3, 0.3, 1], [0, 0.36, 0], [-0.3, 0.14, 1], [0.3, 0.14, 0], [0, 0, 1], [-0.34, 0, 0], [0.34, 0, 0]].forEach(b => { [1, -1].forEach(s => { if (!b[1] && s < 0) return; const x = b[0] * W, z = s * b[1] * L; if (b[2]) cy(g, 0.95, 2.2, yb, x, 1.15, z, null, 14); else bx(g, 2.8, 2.0, 1.0, yb, x, 1.05, z); }); });
    [[L / 2 - 0.5, col], [-L / 2 + 0.5, '#1b7fd4']].forEach(e => { bx(g, 4.4, 0.3, 0.3, mat(e[1]), 0, 2.6, e[0]); [-2.2, 2.2].forEach(x => bx(g, 0.2, 2.6, 0.2, dark, x, 1.3, e[0])); }); }
  return g;
}
