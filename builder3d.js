/* The field builder: draw your own home field (arena.html?build=1, &n=3, 5, 7 or 10 for the size).
   His rules: whatever goes on one side goes on the other, in the same third of the field, and anywhere you like inside that
   third. So a piece is always placed as a pair: the twin appears turned round on the far side, and either one can then be
   moved on its own within its third. Take one to another third and the twin goes with it. A field is used only once it is
   ok: enough cover, and the two start gates cannot see each other. Nobody can be walled in, because pieces never stand
   closer than PB.OWN.gap metres. Saved on this device under OWN_KEY; the manager picks it up into the save (hfPull in game.js). */
export function start(A, X) {
  const { THREE, MAPS, renderer } = A, { partOf, ownMap, SKIN, HD, OWN_KEY, camera } = X, PB = window.PB, O = PB.OWN, $ = (s, e) => (e || document).querySelector(s);
  const SAVE = X.SAVE || { hf: null }, gid = SAVE.gid || '', hf = SAVE.hf && SAVE.hf.l ? SAVE.hf : (SAVE.hf = { v: 1, l: {} });
  const q = new URLSearchParams(window.location.search), SIZES = [3, 5, 7, 10], THEMES_MAX = 3, clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  let n = SIZES.includes(+q.get('n')) ? +q.get('n') : 3, theme = 'home', arm = null, sel = null, open = null, view = 'plan', zoom = 1, ox = 0, oy = 0, undo = [];
  const THIRD = ['FRONT', 'MIDDLE', 'BACK'], HALF = O.back - 0.5, third = y => clamp(Math.floor(Math.abs(y - 0.5) / HALF * 3), 0, 2);

  /* ---- what can be placed ---- */
  const TRAY = {}; MAPS.forEach(m => { const ids = [], seen = new Set(); (m.skins ? [0, 1, 2, 3, 4, 5, 6, 7] : [0, 1, 2, 3]).forEach(k => { const p = partOf(m.id + ':' + k); if (p && !seen.has(p.skin)) { seen.add(p.skin); ids.push(p.id); } }); if (partOf(m.id + ':F')) ids.unshift(m.id + ':F'); TRAY[m.id] = ids; });
  const U = 28 * PB.GEO.ux, W = () => 28 * O.size[n][0], L = () => 28 * PB.GEO.asp * O.size[n][1];
  const dims = (id, t) => { const p = partOf(id), f = PB.BIG.fort; return p.fort ? { hx: f.half, hz: (f.deep + 2 * f.thick) / 2 } : { hx: p.d[t ? 1 : 0] * U, hz: p.d[t ? 0 : 1] * U }; };
  const cost = id => partOf(id).fort ? O.fort : 1;

  /* ---- the field being drawn: pairs, each [id, [x, y, turn], [x, y, turn]], yours first (y over a half is your side) ---- */
  let P = [];
  const load = () => { const h = hf.l[n], l = (h && h.p) || []; P = []; for (let i = 0; i + 1 < l.length; i += 2) if (partOf(l[i][0]) && l[i][0] === l[i + 1][0]) P.push([l[i][0], l[i].slice(1), l[i + 1].slice(1)]); sel = null; undo = []; };
  const list = () => P.flatMap(p => [[p[0], ...p[1]], [p[0], ...p[2]]]);
  const used = () => P.reduce((a, p) => a + cost(p[0]), 0), least = () => n + 2;
  const keep = () => { const ok = status().ok ? 1 : 0; if (P.length) hf.l[n] = { p: list().map(a => [a[0], +a[1].toFixed(4), +a[2].toFixed(4), a[3] ? 1 : 0]), ok }; else delete hf.l[n];
    try { localStorage.setItem(OWN_KEY, JSON.stringify({ v: 1, gid, l: hf.l })); saved = true; } catch (e) { saved = false; } };
  let saved = true;
  const mark = () => { undo.push(JSON.stringify(P)); if (undo.length > 40) undo.shift(); };
  // Does a piece fit there? Inside the lines, on its own side, and a way through between it and everything else.
  const fits = (id, x, y, t, side, skip) => { const d = dims(id, t), w = W(), l = L(), X0 = x * w, Z = y * l;
    if (X0 - d.hx < -0.01 || X0 + d.hx > w + 0.01) return false; const a = Math.abs(Z - l / 2); if ((y > 0.5) !== (side === 0) || a - d.hz < O.gap / 2 - 0.01 || a + d.hz > l * HALF + 0.01 + (partOf(id).fort ? 1 : 0)) return false;
    return P.every((p, i) => [1, 2].every(s => { if (skip && skip[0] === i && (skip[1] === 0 || skip[1] === s)) return true; const e = dims(p[0], p[s][2]); return Math.max(Math.abs(X0 - p[s][0] * w) - d.hx - e.hx, Math.abs(Z - p[s][1] * l) - d.hz - e.hz) >= O.gap - 0.01; })); };
  // The nearest place it does fit, in the same third if one is asked for.
  const near = (id, x, y, t, side, skip, th) => { const w = W(), l = L(); let best = null, bd = 1e9; const good = (a, b) => (th == null || third(b) === th) && fits(id, a, b, t, side, skip); if (good(x, y)) return [x, y];
    for (let r = 0.4; r < 14 && !best; r += 0.4) for (let k = 0; k < 28; k++) { const a = k / 28 * 6.283, u = x + Math.cos(a) * r / w, v = y + Math.sin(a) * r / l; if (good(u, v)) { const d = Math.hypot((u - x) * w, (v - y) * l); if (d < bd) { bd = d; best = [u, v]; } } }
    if (!best && th != null) for (let i = 0; i < 400; i++) { const u = Math.random(), v = side ? 0.5 - HALF * (th + Math.random()) / 3 : 0.5 + HALF * (th + Math.random()) / 3; if (good(u, v)) return [u, v]; }
    return best; };
  const looks = () => new Set(P.map(p => partOf(p[0]).map).filter(m => m.skins).map(m => m.id));
  function add(id, x, y, t) {
    const m = partOf(id).map, side = y > 0.5 ? 0 : 1, c = cost(id); if (used() + c > O.per[n]) return say('That is every piece this size can hold. Take something off first.');
    if (m.skins && !looks().has(m.id) && looks().size >= THEMES_MAX) return say('Three themes on one field is the limit, so it stays quick to load.');
    const a = near(id, x, y, t, side); if (!a) return say('No room there. Players need a gap to get through.');
    const pair = [id, null, null]; pair[1 + side] = [a[0], a[1], t ? 1 : 0]; const b0 = JSON.stringify(P); P.push(pair); pair[2 - side] = [9, 9, 0];
    const b = near(id, 1 - a[0], 1 - a[1], t, 1 - side, [P.length - 1, 2 - side], third(a[1])); if (!b) { P = JSON.parse(b0); return say('There is no room for its twin in the same third on the other side.'); }
    pair[2 - side] = [b[0], b[1], t ? 1 : 0]; undo.push(b0); sel = [P.length - 1, 1 + side]; changed(); return true;
  }

  /* ---- is it fit to play on ---- */
  function status() {
    if (!P.length) return { ok: false, t: 'Pick a piece, then tap the field. Its twin goes on the other side.' };
    if (open) return { ok: false, bad: 1, t: 'The start gates can see each other. Put cover on the red line.' };
    if (used() < least()) return { ok: false, t: 'Needs ' + (least() - used()) + ' more on each side before you can play on it.' };
    return { ok: true, t: 'Ready to play at ' + n + ' v ' + n + '. Saved.' };
  }
  const check = () => { if (!P.length) { open = null; return; } const f = ownMap(list(), n).field; open = PB.ownOpen(f, f.big.own, n); };
  let note = '', noteT = 0;
  const say = t => { note = t; clearTimeout(noteT); noteT = setTimeout(() => { note = ''; bar(); }, 3600); bar(); return false; };
  const changed = () => { check(); keep(); note = ''; bar(); draw(); };

  /* ---- close the open lines for him: nudge pieces near a line, each inside its own third, and keep a nudge only if it helps.
     A pair is added only when nudging alone does not do it and there is room in the count. ---- */
  function fix() {
    const was = JSON.stringify(P), count = () => { const f = ownMap(list(), n).field; return PB.ownOpen(f, f.big.own, n, true); }, w = W(), l = L(); let now = count();
    for (let go = 0; go < 4 && now; go++) { if (go) { P = JSON.parse(was); now = count(); }
      for (let k = 0; k < 900 && now; k++) { check(); if (!open) break;
        if (k % 150 === 149 && used() < O.per[n]) { const id = P.map(p => p[0]).filter(i => !partOf(i).fort).sort((a, b) => dims(b).hx - dims(a).hx)[0] || 'home:0', u = 0.1 + Math.random() * 0.34, a = near(id, clamp(open[0] + (open[1] - open[0]) * u, 0.05, 0.95), 0.95 - 0.9 * u, 0, 0); if (a) { P.push([id, [a[0], a[1], 0], [9, 9, 0]]); const b = near(id, 1 - a[0], 1 - a[1], 0, 1, [P.length - 1, 2], third(a[1])); if (b) { P[P.length - 1][2] = [b[0], b[1], 0]; now = count(); } else P.pop(); } continue; }
        const at = P.flatMap((p, i) => [1, 2].map(s => { const u = (0.95 - p[s][1]) / 0.9; return [i, s, Math.abs(p[s][0] - open[0] - (open[1] - open[0]) * u) * w]; })).sort((a, b) => a[2] - b[2]), c = at[Math.floor(Math.pow(Math.random(), 2) * Math.min(at.length, 10 + k / 40))], p = P[c[0]], m = p[c[1]], R = 1 + k / 120, old = m.slice(), x = m[0] + (Math.random() - 0.5) * 2 * R / w, y = m[1] + (Math.random() - 0.5) * 2 * R / l;
        if (third(y) !== third(m[1]) || !fits(p[0], x, y, m[2], c[1] - 1, [c[0], c[1]])) continue; m[0] = x; m[1] = y; const v = count(); if (v <= now) now = v; else { m[0] = old[0]; m[1] = old[1]; } } }
    if (now) { P = JSON.parse(was); check(); say('Could not close it by moving things a little. Take a small piece off and put a wide one on the line.'); draw(); return; }
    JSON.parse(was).forEach((p, i) => [1, 2].forEach(s => { const m = P[i][s], now = m.slice(); if (!fits(p[0], p[s][0], p[s][1], m[2], s - 1, [i, s])) return; m[0] = p[s][0]; m[1] = p[s][1]; if (count()) { m[0] = now[0]; m[1] = now[1]; } }));   // whatever did not have to move goes back
    undo.push(was); sel = null; changed();
  }
  /* ---- fill it for him: a field that is ready to play, from the theme on show ---- */
  function fill() {
    const ids = TRAY[theme].filter(i => !partOf(i).fort), wide = ids.slice().sort((a, b) => dims(b).hx - dims(a).hx), fort = TRAY[theme].find(i => partOf(i).fort); mark(); const was = undo.pop(); let best = null;
    for (let k = 0; k < 60; k++) { P = []; let miss = 0; const want = Math.round(O.per[n] * 0.82);
      const drop = (id, x, y, t) => { if (used() + cost(id) > O.per[n] || !fits(id, x, y, t, 0) ) return false; P.push([id, [x, y, t], [9, 9, 0]]); if (!fits(id, 1 - x, 1 - y, t, 1, [P.length - 1, 2])) { P.pop(); return false; } P[P.length - 1][2] = [1 - x, 1 - y, t]; return true; };
      if (fort && n > 3) drop(fort, 0.3 + Math.random() * 0.4, 0.79, 0);
      for (let i = 0; i < 7; i++) drop(wide[i % Math.min(3, wide.length)], 0.3 + Math.random() * 0.4, 0.53 + Math.random() * 0.3, 0);
      const C = Array.from({ length: 60 }, (_, i) => [((i % 6) + 0.5 + (Math.floor(i / 6) % 2 ? 0.25 : -0.25) + (Math.random() - 0.5) * 0.5) / 6, 0.5 + HALF * (Math.floor(i / 6) + Math.random()) / 10]).sort(() => Math.random() - 0.5);
      for (const c of C) { if (used() >= want) break; if (!drop(ids[Math.floor(Math.random() * ids.length)], c[0], c[1], Math.random() < 0.4 ? 1 : 0)) miss++; }
      for (let t = 0; t < 40; t++) { check(); if (!open) break; const u = 0.08 + Math.random() * 0.84, x = open[0] + (open[1] - open[0]) * u, y = 0.95 - 0.9 * u, id = wide[t % Math.min(3, wide.length)]; if (y > 0.5) drop(id, x, y, 0); else drop(id, 1 - x, 1 - y, 0); }
      if (!open && used() >= least()) { best = P; break; } }
    if (!best) { P = JSON.parse(was); say('That did not work out. Try again.'); return; } undo.push(was); sel = null; changed();
  }

  /* ---- pictures of each piece, taken from the real thing ---- */
  const pics = {}, RT = new THREE.WebGLRenderTarget(160, 160, { samples: 4 }), S2 = new THREE.Scene(), sun = new THREE.DirectionalLight(0xfff4e0, 2.6), cam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0.1, 60), LUT = Array.from({ length: 256 }, (_, i) => { const c = i / 255; return Math.round(255 * (c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055)); });
  sun.position.set(4, 9, 6); S2.add(sun, new THREE.HemisphereLight(0xffffff, 0x9a9484, 1.9));
  function piece(id) { const p = partOf(id), g = new THREE.Group(), d = dims(id, 0); if (p.map.skins && !piece.done[p.map.look]) { piece.done[p.map.look] = 1; HD[p.map.look].ready(); }
    if (!p.fort) { const w = new THREE.Group(); g.add(w); SKIN[p.skin](w, d.hx, d.hz, { x: 0.4, y: 0.6, hx: d.hx, hz: d.hz }, 1); return g; }
    const t = PB.BIG.fort, at = (s, hx, hz, x, z, sd) => { const w = new THREE.Group(); w.position.set(x, 0, z); g.add(w); SKIN[s](w, hx, hz, { x: 0.4, y: 0.6, hx, hz, fort: 1, side: sd, end: 1 }, 1); }, fx = (t.half - t.slit) / 2;
    [-1, 1].forEach(sd => { at(p.skins[0], fx, t.thick, sd * (t.slit + fx), -d.hz + t.thick, sd); at(p.skins[1], t.thick, t.deep / 2, sd * (t.half - t.thick), -d.hz + t.thick * 2 + t.deep / 2, sd); });
    const w = new THREE.Group(); w.position.z = -d.hz + t.thick; g.add(w); SKIN[p.skins[0] + 'Sill'](w, t.slit, t.thick - 0.03); return g; }
  piece.done = {};
  function pic(id, top) { const key = id + top; if (pics[key]) return pics[key]; const g = piece(id), d = dims(id, 0), c = document.createElement('canvas'); c.width = c.height = 160; S2.add(g);
    const box = new THREE.Box3().setFromObject(g), h = Math.min(4.2, box.max.y), R = top ? Math.max(d.hx, d.hz) * 1.2 : Math.max(Math.hypot(d.hx, d.hz) * 0.92, h * 0.62 + 0.25); cam.left = cam.bottom = -R; cam.right = cam.top = R; cam.updateProjectionMatrix();
    if (top) { cam.up.set(0, 0, -1); cam.position.set(0, 30, 0); cam.lookAt(0, 0, 0); } else { cam.up.set(0, 1, 0); cam.position.set(9, 8 + h * 0.45, 15); cam.lookAt(0, h * 0.45, 0); }
    const ca = new THREE.Color(), a = renderer.getClearAlpha(), bg = renderer.getRenderTarget(); renderer.getClearColor(ca); renderer.setClearColor(0x000000, 0); renderer.setRenderTarget(RT); renderer.clear(); renderer.render(S2, cam);
    const B = new Uint8Array(160 * 160 * 4); renderer.readRenderTargetPixels(RT, 0, 0, 160, 160, B); renderer.setRenderTarget(bg); renderer.setClearColor(ca, a); S2.remove(g); g.traverse(o => { if (o.geometry) o.geometry.dispose(); });
    const k = c.getContext('2d'), im = k.createImageData(160, 160); for (let y = 0; y < 160; y++) for (let x = 0; x < 160; x++) { const s = ((159 - y) * 160 + x) * 4, t = (y * 160 + x) * 4, al = B[s + 3]; for (let i = 0; i < 3; i++) im.data[t + i] = LUT[al ? Math.min(255, Math.round(B[s + i] * 255 / al)) : 0]; im.data[t + 3] = al; }
    k.putImageData(im, 0, 0); return (pics[key] = { c, R }); }

  /* ---- the screen ---- */
  const css = document.createElement('style'); css.textContent = `
#fb{position:fixed;inset:0;z-index:6;display:grid;grid-template:auto auto 1fr auto / 92px 1fr;background:#20262b;color:#fff;touch-action:none}
#fb.look{background:none;pointer-events:none}#fb.look>*{pointer-events:auto}#fb.look #fb-tray,#fb.look #fb-th,#fb.look #fb-c{visibility:hidden;pointer-events:none}
#fb .hd{grid-column:1/3;display:flex;align-items:center;gap:8px;padding:max(8px,env(safe-area-inset-top)) max(8px,env(safe-area-inset-right)) 8px max(8px,env(safe-area-inset-left));background:#14171a}
#fb .hd h1{margin:0;font:400 16px/1.1 "Bungee","Arial Black",sans-serif;flex:1;min-width:0}
#fb button,#fb a.b{font:400 12px/1 "Bungee","Arial Black",sans-serif;border:2px solid #14171a;border-radius:9px;background:#f4efe2;color:#14171a;min-height:40px;padding:0 11px;cursor:pointer;text-decoration:none;display:inline-flex;align-items:center;justify-content:center;white-space:nowrap}
#fb button.on{background:#f2b705}#fb button:disabled{opacity:.4}#fb button.go{background:#e0245e;color:#fff}
#fb-sz{display:flex;gap:4px}#fb-sz button{padding:0;width:40px}
#fb-th{grid-column:1/3;display:flex;gap:5px;overflow-x:auto;padding:7px 8px;background:#2a3137;touch-action:pan-x;scrollbar-width:none}
#fb-th button{background:#3a434a;color:#fff;min-height:36px;flex:none}#fb-th button i{width:7px;height:7px;border-radius:9px;background:#f2b705;margin-left:6px}
#fb-tray{overflow-y:auto;background:#2a3137;padding:0 6px 8px;display:grid;gap:6px;align-content:start;touch-action:pan-y;scrollbar-width:none}
#fb-tray button{padding:0;height:78px;width:80px;background:#59636a;border-color:#59636a;position:relative;touch-action:pan-y}#fb-tray button.on{border-color:#f2b705;background:#77838b}#fb-tray canvas{width:72px;height:72px;pointer-events:none}
#fb-tray small{position:absolute;right:4px;bottom:3px;font:700 12px/1 "Barlow Condensed",sans-serif;background:#14171a;color:#f2b705;border-radius:5px;padding:3px 5px}
#fb-c{display:block;width:100%;height:100%;min-width:0;min-height:0;touch-action:none}#fb .wr{position:relative;min-width:0;min-height:0;overflow:hidden}#fb .wr canvas{position:absolute;inset:0}
#fb .tl{position:absolute;right:8px;bottom:8px;display:flex;gap:6px;flex-wrap:wrap;justify-content:flex-end}
#fb .ft{grid-column:1/3;background:#14171a;padding:8px max(8px,env(safe-area-inset-right)) max(8px,env(safe-area-inset-bottom)) max(8px,env(safe-area-inset-left));display:grid;gap:7px}
#fb-st{font:700 18px/1.2 "Barlow Condensed",sans-serif;display:flex;justify-content:space-between;gap:10px;min-height:22px}#fb-st b{color:#f2b705;white-space:nowrap}#fb-st.ok span{color:#8fdc8a}#fb-st.bad span{color:#ff8a7a}
#fb .ac{display:flex;gap:6px;flex-wrap:wrap}#fb .ac button{flex:1 1 auto}#fb [hidden]{display:none!important}
@media(min-width:900px){#fb{grid-template-columns:196px 1fr}#fb-tray{grid-template-columns:1fr 1fr}#fb .ac{justify-content:flex-end}#fb .ac button{flex:0 0 auto;min-width:120px}#fb-tray button{width:88px;height:88px}#fb-tray canvas{width:82px;height:82px}}`;
  document.head.appendChild(css); const el = document.createElement('div'); el.id = 'fb';
  el.innerHTML = `<div class="hd"><a class="b" href="index.html" aria-label="Back to the manager">‹</a><h1>Home field</h1><div id="fb-sz">${SIZES.map(s => `<button data-n="${s}" aria-label="${s} against ${s}">${s}</button>`).join('')}</div></div>
<div id="fb-th">${MAPS.map(m => `<button data-t="${m.id}">${m.id === 'home' ? 'Air' : m.name}<i hidden></i></button>`).join('')}</div><div id="fb-tray"></div>
<div class="wr"><canvas id="fb-c"></canvas><div class="tl"><button id="fb-turn" hidden>Turn</button><button id="fb-del" hidden>Remove pair</button><button id="fb-zoom">Zoom</button></div></div>
<div class="ft"><div id="fb-st"><span></span><b></b></div><div class="ac"><button id="fb-undo">Undo</button><button id="fb-fix" class="go">Fix it</button><button id="fb-fill">Fill it for me</button><button id="fb-clear">Clear</button><button id="fb-look">See it in 3D</button><button class="go" id="fb-try">Play on it</button></div></div>`;
  document.body.appendChild(el); const cv = $('#fb-c'), tray = $('#fb-tray'); document.querySelectorAll('.hud,#fire,#quit,#sbtn').forEach(e => { e.style.visibility = 'hidden'; });
  function bar() {
    const s = note ? { t: note, bad: 1 } : status(); $('#fb-st').className = s.ok ? 'ok' : s.bad ? 'bad' : ''; $('#fb-st span').textContent = saved ? s.t : 'This device will not let the game save. Your field will be lost when you leave.'; $('#fb-st b').textContent = used() + ' / ' + O.per[n] + ' a side';
    $('#fb-turn').hidden = $('#fb-del').hidden = !sel || view !== 'plan'; if (sel) $('#fb-turn').hidden = !!partOf(P[sel[0]][0]).fort || view !== 'plan'; $('#fb-zoom').hidden = view !== 'plan'; $('#fb-zoom').textContent = zoom > 1 ? 'Zoom out' : 'Zoom in';
    $('#fb-fix').hidden = !open || view !== 'plan' || used() < least(); ['undo', 'fill', 'clear'].forEach(k => { $('#fb-' + k).hidden = view !== 'plan'; }); $('#fb-undo').disabled = !undo.length; $('#fb-clear').disabled = !P.length; $('#fb-look').disabled = !P.length; $('#fb-try').disabled = !status().ok; $('#fb-look').textContent = view === 'plan' ? 'See it in 3D' : 'Back to the plan'; el.classList.toggle('look', view !== 'plan');
    const on = looks(); document.querySelectorAll('#fb-sz button').forEach(b => b.classList.toggle('on', +b.dataset.n === n)); document.querySelectorAll('#fb-th button').forEach(b => { b.classList.toggle('on', b.dataset.t === theme); $('i', b).hidden = !on.has(b.dataset.t); }); tray.querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.id === arm));
  }
  function trayOf(t) { theme = t; arm = null; tray.innerHTML = ''; tray.scrollTop = 0; TRAY[t].forEach(id => { const b = document.createElement('button'), c = document.createElement('canvas'); c.width = c.height = 160; c.getContext('2d').drawImage(pic(id, 0).c, 0, 0); b.dataset.id = id; b.appendChild(c); if (partOf(id).fort) { const s = document.createElement('small'); s.textContent = 'counts ' + O.fort; b.appendChild(s); b.setAttribute('aria-label', 'Stronghold'); } else b.setAttribute('aria-label', 'Bunker'); tray.appendChild(b); }); bar(); }

  /* ---- the plan: your side at the bottom ---- */
  let T = { k: 1, x: 0, y: 0 }, pr = 1, grass = null;
  const fitView = () => { const r = cv.parentNode.getBoundingClientRect(); pr = Math.min(2, window.devicePixelRatio || 1); cv.width = r.width * pr; cv.height = r.height * pr; const k = Math.min((r.width - 20) / (W() + 1), (r.height - 62) / (L() + 1)) * zoom; T = { k, x: r.width / 2 + ox, y: (r.height - 46) / 2 + 4 + oy, w: r.width, h: r.height }; };
  const sx = x => T.x + (x - 0.5) * W() * T.k, sy = y => T.y + (y - 0.5) * L() * T.k, ux = x => (x - T.x) / T.k / W() + 0.5, uy = y => (y - T.y) / T.k / L() + 0.5;
  function draw(ghost) {
    if (view !== 'plan') return; fitView(); const g = cv.getContext('2d'); g.setTransform(pr, 0, 0, pr, 0, 0); g.clearRect(0, 0, T.w, T.h); const turf = SAVE.cx && SAVE.cx.surface === 'turf', w = W() * T.k, l = L() * T.k, x0 = sx(0), y0 = sy(0);
    g.fillStyle = turf ? '#3f7d4c' : '#567d3a'; g.fillRect(x0, y0, w, l); g.fillStyle = 'rgba(0,0,0,.07)'; for (let i = 0; i < 14; i += 2) g.fillRect(x0, y0 + l * i / 14, w, l / 14);
    // the thirds; while a piece is selected, its own third is lit on both sides
    const lit = ghost ? third(ghost[2]) : sel ? third(P[sel[0]][sel[1]][1]) : arm ? -1 : null;
    for (let s = 0; s < 2; s++) for (let t = 0; t < 3; t++) { const a = s ? 0.5 - HALF * (t + 1) / 3 : 0.5 + HALF * t / 3, h = l * HALF / 3; if (lit === t) { g.fillStyle = 'rgba(242,183,5,.2)'; g.fillRect(x0, sy(a), w, h); }
      g.strokeStyle = 'rgba(255,255,255,.3)'; g.lineWidth = 1; g.setLineDash([5, 6]); g.beginPath(); const e = sy(s ? a : a + HALF / 3); g.moveTo(x0, e); g.lineTo(x0 + w, e); g.stroke(); g.setLineDash([]);
      g.save(); g.translate(x0 + 11, sy(a) + h / 2); g.rotate(-Math.PI / 2); g.fillStyle = 'rgba(255,255,255,.62)'; g.font = '700 12px "Barlow Condensed",sans-serif'; g.textAlign = 'center'; g.fillText(THIRD[t], 0, 4); g.restore(); }
    g.strokeStyle = '#fff'; g.lineWidth = 2; g.strokeRect(x0, y0, w, l); g.lineWidth = 3; g.beginPath(); g.moveTo(x0, sy(0.5)); g.lineTo(x0 + w, sy(0.5)); g.stroke();
    [[0.95, A.team.color], [0.05, A.team.them]].forEach(a => { g.fillStyle = a[1]; g.strokeStyle = '#14171a'; g.lineWidth = 2; const gw = 0.42 * w; g.beginPath(); g.rect(sx(0.5) - gw / 2, sy(a[0]) - 5, gw, 10); g.fill(); g.stroke(); });
    const one = (id, x, y, t, side, al, hot) => { const p = pic(id, 1), d = dims(id, t), r = p.R * T.k; g.save(); g.globalAlpha = al; g.translate(sx(x), sy(y)); g.fillStyle = 'rgba(0,0,0,.28)'; g.fillRect(-d.hx * T.k + 2, -d.hz * T.k + 3, 2 * d.hx * T.k, 2 * d.hz * T.k); g.save(); g.rotate((t ? Math.PI / 2 : 0) + (side ? Math.PI : 0)); g.drawImage(p.c, -r, -r, r * 2, r * 2); g.restore();
      if (hot) { g.strokeStyle = hot; g.lineWidth = 2.5; g.strokeRect(-d.hx * T.k - 3, -d.hz * T.k - 3, 2 * d.hx * T.k + 6, 2 * d.hz * T.k + 6); } g.restore(); };
    P.forEach((p, i) => [1, 2].forEach(s => one(p[0], p[s][0], p[s][1], p[s][2], s - 1, 1, sel && sel[0] === i ? (sel[1] === s ? '#f2b705' : '#fff') : null)));
    if (ghost) one(ghost[0], ghost[1], ghost[2], ghost[3], ghost[2] > 0.5 ? 0 : 1, 0.75, ghost[4] ? '#8fdc8a' : '#ff5a4d');
    if (open) { g.strokeStyle = '#ff3b2f'; g.lineWidth = 3; g.setLineDash([9, 6]); g.beginPath(); g.moveTo(sx(open[0]), sy(0.95)); g.lineTo(sx(open[1]), sy(0.05)); g.stroke(); g.setLineDash([]); }
  }

  /* ---- fingers and mouse ---- */
  let drag = null; const at = e => { const r = cv.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
  const hit = (x, y) => { let best = null, bd = 1e9; P.forEach((p, i) => [1, 2].forEach(s => { const d = dims(p[0], p[s][2]), a = Math.max(0, Math.abs(x - sx(p[s][0])) - d.hx * T.k), b = Math.max(0, Math.abs(y - sy(p[s][1])) - d.hz * T.k), r = Math.hypot(a, b) + 0.02 * Math.hypot(x - sx(p[s][0]), y - sy(p[s][1])); if (Math.hypot(a, b) < 15 && r < bd) { bd = r; best = [i, s]; } })); return best; };
  tray.addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; arm = arm === b.dataset.id ? null : b.dataset.id; sel = null; note = ''; bar(); draw(); });
  tray.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b) drag = { new: b.dataset.id, x: e.clientX, y: e.clientY, on: false }; });
  cv.addEventListener('pointerdown', e => { const [x, y] = at(e), h = hit(x, y); cv.setPointerCapture(e.pointerId); const u = ux(x), v = uy(y);
    if (h) { sel = h; arm = null; drag = { was: JSON.stringify(P), p: P[h[0]][h[1]].slice(), dx: P[h[0]][h[1]][0] - u, dy: P[h[0]][h[1]][1] - v, x, y }; } else if (arm && u > 0 && u < 1 && v > 0.03 && v < 0.97) { const id = arm; add(id, clamp(u, 0.02, 0.98), clamp(v, 0.5 - HALF, 0.5 + HALF), 0); drag = null; } else { sel = null; drag = { pan: 1, x, y, ox, oy }; } bar(); draw(); });
  const move = e => { if (!drag) return;
    if (drag.new) { if (!drag.on && Math.abs(e.clientX - drag.x) < 14) return; const r = cv.getBoundingClientRect(); drag.on = true; sel = null; const x = e.clientX - r.left, y = e.clientY - r.top - (e.pointerType === 'touch' ? 34 : 0), u = ux(x), v = uy(y); drag.at = e.clientX > r.left ? [u, v] : null; draw(drag.at ? [drag.new, u, v, 0, v > 0 && v < 1 && fits(drag.new, u, v, 0, v > 0.5 ? 0 : 1)] : null); return; }
    const [x, y] = at(e); if (drag.pan) { if (zoom > 1) { ox = drag.ox + x - drag.x; oy = drag.oy + y - drag.y; draw(); } return; }
    if (!drag.on && Math.hypot(x - drag.x, y - drag.y) < 6) return; drag.on = true; const p = P[sel[0]], me = p[sel[1]], side = sel[1] - 1, u = ux(x) + drag.dx, v = uy(y) + drag.dy, lim = side ? Math.min(v, 0.499) : Math.max(v, 0.501);
    // a place that is taken: along one way, then the other, so it slides round what is there
    const th = third(me[1]), ok = (a, b) => fits(p[0], a, b, me[2], side, [sel[0], sel[1]]); let to = ok(u, lim) ? [u, lim] : ok(u, me[1]) ? [u, me[1]] : ok(me[0], lim) ? [me[0], lim] : null; if (!to) return;
    if (third(to[1]) !== th) { const o = 3 - sel[1], b = near(p[0], 1 - to[0], 1 - to[1], p[o][2], 1 - side, [sel[0], o], third(to[1])); if (!b) return; p[o][0] = b[0]; p[o][1] = b[1]; }   // another third: the twin goes too
    me[0] = to[0]; me[1] = to[1]; draw(); };
  const up = () => { const d = drag; drag = null; if (!d) return; if (d.new) { if (d.on && d.at && d.at[1] > 0 && d.at[1] < 1) { add(d.new, clamp(d.at[0], 0.02, 0.98), clamp(d.at[1], 0.5 - HALF, 0.5 + HALF), 0); } draw(); return; } if (d.on) { undo.push(d.was); changed(); } };
  window.addEventListener('pointermove', move); window.addEventListener('pointerup', up); window.addEventListener('pointercancel', () => { if (drag && drag.was && drag.on) P = JSON.parse(drag.was); drag = null; draw(); });
  $('#fb-turn').onclick = () => { const p = P[sel[0]], m = p[sel[1]], b = near(p[0], m[0], m[1], m[2] ? 0 : 1, sel[1] - 1, [sel[0], sel[1]], third(m[1])); if (!b) return say('No room to turn it there.'); mark(); m[0] = b[0]; m[1] = b[1]; m[2] = m[2] ? 0 : 1; changed(); };
  $('#fb-del').onclick = () => { mark(); P.splice(sel[0], 1); sel = null; changed(); };
  $('#fb-zoom').onclick = () => { zoom = zoom > 1 ? 1 : 2; ox = oy = 0; if (zoom > 1) { const c = sel ? P[sel[0]][sel[1]] : [0.5, 0.75]; fitView(); ox = -(c[0] - 0.5) * W() * T.k; oy = -(c[1] - 0.5) * L() * T.k; } bar(); draw(); };
  $('#fb-undo').onclick = () => { if (!undo.length) return; P = JSON.parse(undo.pop()); sel = null; changed(); };
  $('#fb-clear').onclick = () => { mark(); P = []; sel = null; changed(); }; $('#fb-fill').onclick = fill; $('#fb-fix').onclick = fix;
  $('#fb-sz').onclick = e => { const b = e.target.closest('button'); if (!b) return; n = +b.dataset.n; zoom = 1; ox = oy = 0; load(); view = 'plan'; changed0(); };
  $('#fb-th').onclick = e => { const b = e.target.closest('button'); if (b) trayOf(b.dataset.t); };
  const changed0 = () => { check(); bar(); draw(); };   // opened, not changed: nothing to save
  // The real field, seen from the air and turned slowly.
  const real = () => { const h = hf.l[n], ok = h.ok; h.ok = 1; A.G.state = 'menu'; A.setup(0, n); h.ok = ok; A.F.forEach(f => { f.g.visible = false; }); };
  let t0 = 0; const turn = ts => { if (view !== '3d') return; t0 = t0 || ts; const a = (ts - t0) / 9000, up = camera.aspect < 1, R = A.L * (up ? 0.52 : 0.55); camera.position.set(Math.sin(a) * R * 0.9, A.L * (up ? 0.95 : 0.52), Math.cos(a) * R);   // high enough to look over the stand roofs
    camera.lookAt(0, 0, 0); requestAnimationFrame(turn); };
  $('#fb-look').onclick = () => { view = view === 'plan' ? '3d' : 'plan'; sel = null; if (view === '3d') { real(); t0 = 0; A.G.noGun = true; requestAnimationFrame(turn); } bar(); draw(); };
  $('#fb-try').onclick = () => { view = 'off'; A.G.noGun = false; real(); el.hidden = true; el.style.display = 'none'; A.F.forEach(f => { f.g.visible = true; }); A.vm.visible = true; document.querySelectorAll('.hud,#fire,#quit,#sbtn').forEach(e => { e.style.visibility = ''; }); const back = 'arena.html?build=1&n=' + n; $('#quit').href = $('#e-back').href = back; $('#e-back').textContent = '‹ Your field'; A.start(Math.max(0, PB.rolesFor(n).indexOf('M'))); };
  window.addEventListener('resize', () => draw());
  load(); trayOf('home'); changed0(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(() => draw());
  window.__builder = { add, fill, fix, get P() { return P; }, set P(v) { P = v; sel = null; changed(); }, get open() { return open; }, status, size: k => { n = k; load(); changed0(); }, theme: trayOf, real, TRAY, third, fits, used, hf };   // for the automated checks
}
