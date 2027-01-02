/* Team practice: three short drills and a wheel. Each drill runs until you miss (three times in Rhythm run) and hands back how
   many levels were cleared.
   Nothing here touches the save; game.js turns the score into training points. */
(function () {
  'use strict';
  const INK = '#14171a', GOLD = '#f2b705', PAPER = '#f4efe2';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const now = () => performance.now();

  // A canvas that fills the host, with taps reported in CSS pixels. Returns helpers and a stop function.
  function stage(host) {
    const c = document.createElement('canvas'); c.className = 'pracv'; c.style.cssText = 'width:100%;height:100%;display:block;touch-action:none';
    host.appendChild(c);
    const ctx = c.getContext('2d'); let W = 0, H = 0, raf = 0, dead = false, acc = 0, last = now();
    const fit = () => { const r = c.getBoundingClientRect(), d = Math.min(2.5, window.devicePixelRatio || 1); W = Math.max(60, r.width); H = Math.max(60, r.height); c.width = Math.round(W * d); c.height = Math.round(H * d); ctx.setTransform(d, 0, 0, d, 0, 0); };
    // A phone that has just been turned reports its old size for a moment: measure again once it has settled.
    const refit = () => { fit(); setTimeout(fit, 150); setTimeout(fit, 500); };
    fit(); window.addEventListener('resize', refit); window.addEventListener('orientationchange', refit);
    // A long hold must stay a hold: no text picking, no magnifier, no menu.
    ['touchstart', 'touchmove', 'touchend', 'contextmenu', 'selectstart'].forEach(k => c.addEventListener(k, e => { if (e.cancelable) e.preventDefault(); }, { passive: false }));
    const at = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const S = { c, ctx, get W() { return W; }, get H() { return H; }, at, get dead() { return dead; }, get dpr() { return c.width / W; },
      clock() { return acc + Math.min(100, now() - last); },      // stands still while the page is hidden, so a phone call does not cost the run
      loop(fn) { const tick = () => { if (dead) return; const n = now(); acc += Math.min(100, n - last); last = n; fn(); raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick); },
      stop() { dead = true; cancelAnimationFrame(raf); window.removeEventListener('resize', refit); window.removeEventListener('orientationchange', refit); if (c.parentNode) c.parentNode.removeChild(c); } };
    return S;
  }
  const font = (ctx, px, disp) => { ctx.font = (disp ? '400 ' : '700 ') + px + 'px ' + (disp ? 'Bungee, "Arial Black", sans-serif' : '"Barlow Condensed", "Arial Narrow", sans-serif'); };
  function title(ctx, W, H, big, small) {
    ctx.fillStyle = 'rgba(20,23,26,.86)'; ctx.fillRect(0, H * 0.2, W, H * 0.2);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; font(ctx, Math.min(34, W / 11), true); ctx.fillText(big, W / 2, H * 0.27);
    ctx.fillStyle = GOLD; font(ctx, 20); ctx.fillText(small, W / 2, H * 0.345);
  }
  const startHint = (ctx, W, H, extra) => { ctx.fillStyle = 'rgba(20,23,26,.86)'; ctx.fillRect(0, H * 0.87, W, H * 0.1); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; font(ctx, 20); ctx.fillText('Tap to start' + (extra || ''), W / 2, H * 0.92); };
  // a colour pushed toward white (k above 0) or black (below)
  const tint = (hex, k) => { const n = parseInt(String(hex).slice(1), 16), to = k > 0 ? 255 : 0, f = Math.abs(k); return 'rgb(' + [16, 8, 0].map(b => Math.round(((n >> b) & 255) * (1 - f) + to * f)).join(',') + ')'; };
  function splat(ctx, x, y, r, col) { const S = PB.splatShape(1 + Math.abs(Math.round(x + y)) % 16); ctx.fillStyle = col; ctx.beginPath(); S.out.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](x + p[0] * r * 1.4, y + p[1] * r * 1.4)); ctx.closePath(); S.drops.forEach(d => { ctx.moveTo(x + (d[0] + d[2]) * r * 1.4, y + d[1] * r * 1.4); ctx.arc(x + d[0] * r * 1.4, y + d[1] * r * 1.4, d[2] * r * 1.4, 0, 7); }); ctx.fill(); }

  /* ---- Sound and buzz. Made on the spot, no files. o.mute is the game's own sound switch. Buzz is Android only: iPhones do not allow it. ---- */
  let AC = null; const wake = () => { try { AC = AC || new (window.AudioContext || window.webkitAudioContext)(); if (AC.state !== 'running' && AC.resume) AC.resume(); } catch (e) { /* no sound on this device */ } };
  const PADS = [262, 294, 330, 392, 440, 523, 587, 659, 784];      // one note a bunker, so a route is a tune as well
  function snd(o, kind, n) {
    if (o.mute || !AC || AC.state !== 'running') return;
    try {
      const tone = (at, f0, f1, d, type, v) => { const t = AC.currentTime + at, q = AC.createOscillator(), g = AC.createGain(); q.type = type; q.frequency.setValueAtTime(f0, t); q.frequency.exponentialRampToValueAtTime(f1, t + d); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + d); q.connect(g); g.connect(AC.destination); q.onended = () => { try { g.disconnect(); } catch (e) { /* gone */ } }; q.start(t); q.stop(t + d + 0.02); };
      if (kind === 'hit') { const f = 440 * Math.pow(2, Math.min(12, n || 0) / 12); tone(0, 520, 90, 0.06, 'square', 0.1); tone(0.02, f, f * 1.2, 0.11, 'triangle', 0.2); }      // the pitch climbs with the streak
      else if (kind === 'pad') tone(0, PADS[n % PADS.length], PADS[n % PADS.length], 0.22, 'triangle', 0.24);
      else if (kind === 'wide') tone(0, 360, 80, 0.06, 'square', 0.05);
      else if (kind === 'bad') tone(0, 200, 60, 0.32, 'sawtooth', 0.2);
      else if (kind === 'up') [523, 659, 784].forEach((f, i) => tone(i * 0.08, f, f, 0.14, 'triangle', 0.22));
      else if (kind === 'over') tone(0.1, 300, 290, 0.5, 'square', 0.13);
    } catch (e) { /* no sound on this device */ }
  }
  const buzz = (o, p) => { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) { /* not allowed here */ } };

  /* ---- A run: every drill goes on until the lives run out, and gets harder with each level. o.pts(level) is what the run is
     worth so far, shown live. bank() ends it early and keeps the points: that is the X. ---- */
  function runOf(T, o, done, info, lives = 3) {      // lives: 3 in Rhythm run, 1 in the other two
    const r = { st: 'ready', lv: 0, part: 0, left: lives, hurt: -9999, upAt: -9999, note: '', run: 0, top: 0, runAt: -9999,
      prog() { return r.lv + clamp(r.part, 0, 1); },
      // A good one: the streak grows, and the sound climbs with it. pad: the bunker's own note instead.
      good(pad) { r.run++; r.top = Math.max(r.top, r.run); r.runAt = T.clock(); if (pad == null) snd(o, 'hit', r.run); else snd(o, 'pad', pad); buzz(o, 12); },
      up(heal, note) { r.lv++; r.part = 0; r.upAt = T.clock(); r.note = note || ''; snd(o, 'up'); if (heal) r.left = Math.min(lives, r.left + 1); },
      miss() { if (r.st !== 'play') return; r.left--; r.run = 0; r.hurt = T.clock(); snd(o, 'bad'); buzz(o, [45, 30, 45]); if (r.left <= 0) { r.st = 'done'; snd(o, 'over'); setTimeout(end, lives === 1 ? 1400 : 800); } },
      bank() { if (r.st === 'ready') return false; r.st = 'done'; end(); return true; },
      hud() {
        const ctx = T.ctx, W = T.W, t = T.clock(), g = t - r.hurt;
        if (g < 260) { ctx.fillStyle = 'rgba(194,55,42,' + 0.35 * (1 - g / 260) + ')'; ctx.fillRect(0, 0, W, T.H); }
        ctx.fillStyle = 'rgba(20,23,26,.82)'; ctx.fillRect(0, 0, W, 46); ctx.fillStyle = 'rgba(255,255,255,.15)'; ctx.fillRect(0, 46, W, 5); ctx.fillStyle = GOLD; ctx.fillRect(0, 46, W * clamp(r.part, 0, 1), 5);
        ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillStyle = '#fff'; font(ctx, 17, true); ctx.fillText('LEVEL ' + (r.lv + 1), 14, 24);
        ctx.textAlign = 'right'; ctx.fillStyle = GOLD; ctx.fillText('+' + o.pts(r.prog()), W - 14, 24);
        if (lives > 1) for (let i = 0; i < lives; i++) { ctx.beginPath(); ctx.arc(W / 2 + (i - (lives - 1) / 2) * 24, 23, 8, 0, 7); ctx.fillStyle = i < r.left ? o.you : 'rgba(255,255,255,.12)'; ctx.fill(); ctx.strokeStyle = i < r.left ? '#fff' : 'rgba(255,255,255,.35)'; ctx.lineWidth = 2; ctx.stroke(); }
        if (r.run >= 5) { const k = 1 + 0.35 * Math.max(0, 1 - (t - r.runAt) / 160); ctx.textAlign = 'right'; font(ctx, (r.run >= 25 ? 26 : 21) * k, true); ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.strokeStyle = INK; const w = r.run + ' IN A ROW'; ctx.strokeText(w, W - 14, 72); ctx.fillStyle = r.run >= 25 ? '#ff8a3d' : r.run >= 10 ? GOLD : '#fff'; ctx.fillText(w, W - 14, 72); }
        const a = 1 - (t - r.upAt) / (r.note ? 1900 : 900); if (a > 0 && r.st === 'play') { ctx.globalAlpha = Math.min(1, a * 2); ctx.textAlign = 'center'; font(ctx, Math.min(40, W / 9), true); ctx.lineWidth = 8; ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.strokeText('LEVEL ' + (r.lv + 1), W / 2, 112); ctx.fillStyle = GOLD; ctx.fillText('LEVEL ' + (r.lv + 1), W / 2, 112); if (r.note) { font(ctx, Math.min(22, W / 17), true); ctx.strokeText(r.note, W / 2, 148); ctx.fillStyle = '#fff'; ctx.fillText(r.note, W / 2, 148); } ctx.globalAlpha = 1; }
      } };
    let over = false; function end() { if (over || T.dead) return; over = true; T.stop(); done(r.prog(), Object.assign({ level: r.lv + 1, streak: r.top }, info())); }
    T.c.addEventListener('pointerdown', wake); T.bank = r.bank; return r;
  }

  /* ---- Art. People are drawn in a box 80 wide and 100 tall with the feet at 40,98; bunkers stand on their base. ---- */
  // PROBE: while it is set, art() and bunker() draw nothing and only say whether that point is on them. So a hit is the drawing itself.
  let PROBE = null; const probed = (ctx, q) => { if (!PROBE.on && ctx.isPointInPath(q, PROBE.x, PROBE.y)) PROBE.on = true; };
  const touches = (ctx, x, y, d, fn) => { PROBE = { x: x * d, y: y * d, on: false }; try { fn(); return PROBE.on; } finally { PROBE = null; } };
  const P2 = {}; const path = d => P2[d] || (P2[d] = new Path2D(d));
  function art(ctx, x, y, h, flip, lean, parts) {
    ctx.save(); ctx.translate(x, y); ctx.rotate(lean || 0); ctx.scale((flip ? -1 : 1) * h / 100, h / 100); ctx.translate(-40, -98); ctx.lineJoin = ctx.lineCap = 'round';
    parts.forEach(p => { const q = path(p[0]); if (PROBE) { if (p[1]) probed(ctx, q); else { ctx.lineWidth = p[3] || 2; if (ctx.isPointInStroke(q, PROBE.x, PROBE.y)) PROBE.on = true; } return; } if (p[1]) { ctx.fillStyle = p[1]; ctx.fill(q); } if (p[2]) { ctx.strokeStyle = p[2]; ctx.lineWidth = p[3] || 2; ctx.stroke(q); } });
    ctx.restore();
  }
  const SKIN = ['#f6d3b3', '#d29c6c', '#8a5a36', '#eabf95'], HAIR = ['#3a2718', '#1b1b1b', '#a4672b', '#b23a2e'], DRESS = ['#cdb6ea', '#f6e7c4', '#b7e3d2', '#ead0c2'];
  // A tournament player: mask, jersey in the team colour, marker up with its loader and tank.
  function player(ctx, x, y, h, col, flip, lean) {
    const dk = tint(col, -0.3), lt = tint(col, 0.35);
    art(ctx, x, y, h, flip, lean, [
      ['M29 62L27 93H37L40 70L43 93H53L51 62Z', '#343b42', INK, 2.4], ['M28 76h9v8h-9zM43 76h9v8h-9z', '#1d2126'], ['M24 92h14v6H22zM42 92h14l2 6H42z', INK],
      ['M24 34Q40 27 56 34L58 48L54 66H26L22 48Z', col, INK, 2.6], ['M48 31.500Q53 32 56 34L58 48L54 66H47Z', dk], ['M27 37L46 64H37L25.500 48Z', lt], ['M26 61h28v5H26z', INK],
      ['M26 37Q16 44 22 54L34 55', null, INK, 12], ['M26 37Q16 44 22 54L34 55', null, col, 7.5],
      ['M30 7Q40 0 50 7Q55 14 53 22L48 31H32L27 22Q25 14 30 7Z', '#20252a', INK, 2.4], ['M30 8Q40 2 50 8L52 13H28Z', col, INK, 1.8],
      ['M28 14H52V20Q46 23 40 21Q34 23 28 20Z', '#f2a93b', INK, 2], ['M31 15.500h8l-3 3.500h-5z', 'rgba(255,255,255,.75)'], ['M35 26h10M36 28.500h8', null, '#6f7780', 1.4],
      ['M20 50h12l-2 5H18q-6 0-6-3t8-2z', '#14171a', INK, 1.5],                                                            // tank under the elbow
      ['M30 43H54V51H30Z', '#5b646d', INK, 2.2], ['M34 51h6l-2 10h-6z', '#14171a', INK, 1.5], ['M54 44.500H78V48.500H54Z', '#c9ced3', INK, 1.8], ['M74 43.500h5v6h-5z', INK],
      ['M36 40Q35 31 45 31Q55 31 53 40Z', '#2b3036', INK, 2.2], ['M42 40h5v4h-5z', INK], ['M39 36q1-3 5-3', null, 'rgba(255,255,255,.6)', 1.6],
      ['M55 38Q62 44 59 52L52 53', null, INK, 11], ['M55 38Q62 44 59 52L52 53', null, dk, 6.5], ['M32 55a4 4 0 1 0 8 0a4 4 0 1 0-8 0M49 53a4 4 0 1 0 8 0a4 4 0 1 0-8 0', '#14171a', '#4a5158', 1.2]]);
  }
  // The one to leave alone: a lady carrying her baby.
  function lady(ctx, x, y, h, v, flip, lean) {
    const sk = SKIN[v % 4], hr = HAIR[(v >> 2) % 4], dr = DRESS[(v >> 1) % 4], dk = tint(dr, -0.16);
    art(ctx, x, y, h, flip, lean, [
      ['M27 12Q22 30 25 42H55Q58 30 53 12Z', hr, INK, 2.4],
      ['M33 88h6v8h-6zM43 88h6v8h-6z', sk, INK, 1.6], ['M30 94h10v4H29zM42 94h9l2 4H42z', '#7a4a3a', INK, 1.4],
      ['M30 35Q40 31 50 35L52 52L62 89Q40 95 18 89L28 52Z', dr, INK, 2.6], ['M46 56L52 90Q58 89.500 61 88.500L52 54Z', dk], ['M28 53Q40 57 52 53', null, INK, 1.8],
      ['M36 28h8v8q-4 3-8 0z', sk, INK, 1.6], ['M30 14Q40 5 50 14V22Q48 32 40 32Q32 32 30 22Z', sk, INK, 2.2], ['M28 20Q28 5 40 4Q52 5 52 20Q49 12 41 11Q33 13 28 20Z', hr, INK, 2],
      ['M35.500 20.500v1M44.500 20.500v1', null, INK, 2.8], ['M36 26q4 3.500 8 0', null, '#b0483e', 1.8],
      ['M31 38Q22 46 26 55L36 58', null, INK, 9.5], ['M31 38Q22 46 26 55L36 58', null, sk, 5.5],
      ['M26 47Q31 39 41 43L59 50Q63 57 55 60L36 60Q25 57 26 47Z', '#fff', INK, 2.2], ['M40 45Q38 53 45 60M48 48Q46 54 51 60', null, '#a9cbe8', 2.4],
      ['M26 47a7 7 0 1 0 14 0a7 7 0 1 0-14 0', sk, INK, 2], ['M27 44Q32 37 39 44Q33 42 27 44Z', '#a9cbe8', INK, 1.4], ['M30.500 47.500h2M34.500 47.500h2', null, INK, 1.5], ['M32 50.500q1.500 1.200 3 0', null, INK, 1.2],
      ['M50 38Q60 46 55 56L42 59', null, INK, 9.5], ['M50 38Q60 46 55 56L42 59', null, sk, 5.5]]);
  }
  // An inflatable bunker, s tall, standing on x, y. Shaded like air-filled vinyl, with seams and a shine.
  const BUNK = {
    can: ['M-40-88Q0-104 40-88V-6Q0 10-40-6Z', ['M-40-62Q0-50 40-62', 'M-40-32Q0-20 40-32'], 'M-40-88Q0-104 40-88Q0-72-40-88Z'],
    dorito: ['M-7-100Q0-105 7-100L52-6Q0 12-52-6Z', ['M-20-70Q0-62 20-70', 'M-36-38Q0-26 36-38', 'M2-100L10 1'], ''],
    temple: ['M-28-88Q0-94 28-88L50-4Q0 6-50-4Z', ['M-39-46Q0-38 39-46', 'M-13-90L-20 0M13-90L20 0'], ''],
    brick: ['M-54-66Q-54-72-48-72H48Q54-72 54-66V-4Q54 2 48 2H-48Q-54 2-54-4Z', ['M-54-36H54', 'M-18-72V2M18-72V2'], ''],
    wing: ['M-56-30Q-52-60-22-62Q-16-94 10-92Q32-90 32-62Q56-56 56-28V-3Q0 8-56-3Z', ['M-22-62Q4-54 32-62', 'M-56-29Q0-18 56-29'], '']
  }, KINDS = ['can', 'dorito', 'temple', 'brick', 'wing'], VINYL = ['#f2b705', '#e4572e', '#2f7fd1', '#8a56c2', '#f4efe2'];
  function bunker(ctx, x, y, s, kind, col, glow) {
    const B = BUNK[kind], p = path(B[0]); ctx.save(); ctx.translate(x, y);
    if (PROBE) { ctx.scale(s / 100, s / 100); probed(ctx, p); ctx.restore(); return; }
    ctx.fillStyle = 'rgba(0,0,0,.28)'; ctx.beginPath(); ctx.ellipse(s * 0.1, 0, s * 0.62, s * 0.13, 0, 0, 7); ctx.fill();
    if (glow) { const g = ctx.createRadialGradient(0, -s * 0.45, s * 0.2, 0, -s * 0.45, s * 1.15); g.addColorStop(0, glow); g.addColorStop(1, 'rgba(255,255,255,0)'); ctx.globalAlpha = 0.85; ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, -s * 0.45, s * 1.15, 0, 7); ctx.fill(); ctx.globalAlpha = 1; }
    ctx.scale(s / 100, s / 100); ctx.lineJoin = ctx.lineCap = 'round';
    const g = ctx.createLinearGradient(-54, 0, 54, 0); g.addColorStop(0, tint(col, -0.12)); g.addColorStop(0.28, tint(col, 0.38)); g.addColorStop(0.55, tint(col, 0)); g.addColorStop(1, tint(col, -0.42));
    ctx.fillStyle = g; ctx.fill(p); ctx.save(); ctx.clip(p);
    const f = ctx.createLinearGradient(0, -40, 0, 8); f.addColorStop(0, 'rgba(0,0,0,0)'); f.addColorStop(1, 'rgba(0,0,0,.3)'); ctx.fillStyle = f; ctx.fillRect(-60, -40, 120, 60);
    ctx.lineWidth = 2.4; ctx.strokeStyle = 'rgba(20,23,26,.4)'; B[1].forEach(d => ctx.stroke(path(d))); ctx.translate(0, 2.4); ctx.lineWidth = 1.4; ctx.strokeStyle = 'rgba(255,255,255,.35)'; B[1].forEach(d => ctx.stroke(path(d))); ctx.restore();
    if (B[2]) { ctx.fillStyle = tint(col, 0.45); ctx.fill(path(B[2])); ctx.lineWidth = 2; ctx.strokeStyle = 'rgba(20,23,26,.45)'; ctx.stroke(path(B[2])); }
    if (glow) { ctx.fillStyle = 'rgba(255,255,255,.4)'; ctx.fill(p); }
    ctx.lineWidth = 4; ctx.strokeStyle = glow ? '#fff' : INK; ctx.stroke(p); ctx.restore();
  }
  // The field behind it all: sky, tree line, net, mown stripes running away from you. Drawn once for each size.
  function field(T, hz, dusk) {
    let c = null, key = '';
    return () => { const W = T.W, H = T.H, d = Math.min(2.5, window.devicePixelRatio || 1), k = W + 'x' + H + 'x' + d; if (k !== key) { key = k; c = document.createElement('canvas'); c.width = Math.round(W * d); c.height = Math.round(H * d); const g = c.getContext('2d'); g.scale(d, d); const y0 = H * hz;
      let q = g.createLinearGradient(0, 0, 0, y0); (dusk ? ['#141b3a', '#5b3f78', '#e58a5a'] : ['#4f9ed6', '#a9d6ee', '#eaf4ee']).forEach((v, i) => q.addColorStop(i / 2, v)); g.fillStyle = q; g.fillRect(0, 0, W, y0 + 2);
      for (let r = 0; r < 2; r++) { g.fillStyle = dusk ? ['#2a2f4a', '#1a2434'][r] : ['#5f9a7c', '#2f6b4a'][r]; g.beginPath(); g.moveTo(0, y0 + 2); for (let x = 0; x <= W + 20; x += 20) g.lineTo(x, y0 - (r ? 14 : 30) - Math.abs(Math.sin(x * 0.031 + r * 2) * 14 + Math.sin(x * 0.083) * 7)); g.lineTo(W, y0 + 2); g.fill(); }
      g.strokeStyle = 'rgba(255,255,255,.2)'; g.lineWidth = 1; for (let x = 0; x < W; x += 9) { g.beginPath(); g.moveTo(x, y0 - 34); g.lineTo(x, y0); g.stroke(); } for (let y = y0 - 34; y < y0; y += 9) { g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
      g.fillStyle = INK; for (let x = 8; x < W; x += Math.max(90, W / 9)) g.fillRect(x, y0 - 40, 4, 42);
      const A = dusk ? ['#23684a', '#1d5a40'] : ['#4a9a55', '#3f8b4b'], n = 12; g.save(); g.beginPath(); g.rect(0, y0, W, H - y0); g.clip(); for (let i = -n; i < n; i++) { g.fillStyle = A[(i + n) % 2]; g.beginPath(); g.moveTo(W / 2 + i * W / 9, y0); g.lineTo(W / 2 + (i + 1) * W / 9 + 1, y0); g.lineTo(W / 2 + (i + 1) * W / 4 + 1, H); g.lineTo(W / 2 + i * W / 4, H); g.fill(); }
      g.strokeStyle = 'rgba(255,255,255,.45)'; g.lineWidth = 4; g.beginPath(); g.moveTo(W * 0.1, y0 + 6); g.lineTo(W * 0.9, y0 + 6); g.moveTo(W * 0.1, y0 + 6); g.lineTo(-W * 0.1, H); g.moveTo(W * 0.9, y0 + 6); g.lineTo(W * 1.1, H); g.stroke(); g.restore();
      if (dusk) { [0.12, 0.88].forEach(f => { const x = W * f, y = 74; g.fillStyle = INK; g.fillRect(x - 2, y, 4, y0 - y); q = g.createRadialGradient(x, y, 2, x, y, Math.min(W * 0.24, H * 0.26)); q.addColorStop(0, 'rgba(255,244,200,.6)'); q.addColorStop(1, 'rgba(255,244,200,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H); g.fillStyle = '#fff8dc'; g.fillRect(x - 17, y - 7, 34, 13); });
        q = g.createRadialGradient(W / 2, H * 0.6, Math.min(W, H) * 0.3, W / 2, H * 0.6, Math.max(W, H) * 0.75); q.addColorStop(0, 'rgba(0,0,0,0)'); q.addColorStop(1, 'rgba(0,0,0,.45)'); g.fillStyle = q; g.fillRect(0, 0, W, H); } }
      T.ctx.drawImage(c, 0, 0, W, H); };
  }

  /* ---- 1. Snap shots: players lean out with their markers up. Tap them. Leave the lady with the baby alone. ---- */
  function targets(host, o, done) {
    const T = stage(host), ctx = T.ctx, PER = () => R.lv % 2 ? 6 : 7;      // tags to a level
    let next = 0, hits = 0, wrong = 0, last = -1, sinceFoe = 0, slow = 1, far = 1; const live = [], fx = [], bg = field(T, 0.2);   // slow: extra time for a mouse or trackpad, which is far slower than a thumb
    const R = runOf(T, o, done, () => ({ hits, wrong }), 1);
    // What each level brings in, on top of everything getting quicker.
    const NEW = { 1: 'THEY SPREAD OUT', 2: 'WATCH FOR FAKES', 3: 'TWO AT ONCE', 4: 'THEY BACK UP' };
    // Three rows going back. A wide screen gets more bunkers: 6 on a phone, 9 to 12 on a computer, kept close together so a trackpad can get round them.
    const spots = () => { const W = T.W, H = T.H, cols = W < 600 ? 2 : clamp(Math.round(W / 360), 3, 4), fw = cols === 2 ? W : Math.min(W, H * 1.25), out = []; for (let r = 0; r < 3; r++) { const z = [0.7, 0.85, 1][r], s = Math.min(fw / cols * 0.42, H * 0.17) * z * far, wide = cols === 2 ? 0.46 : (0.84 + r * 0.03) * (cols - 1) / cols; for (let c = 0; c < cols; c++) out.push({ x: W / 2 + fw * ((c / (cols - 1) - 0.5) * wide + (r % 2 ? 0.02 : -0.02)), y: H * [0.42, 0.67, 0.95][r], s, k: KINDS[(r * 2 + c) % 5], col: VINYL[(r + c * 2) % 5] }); } return out; };
    const at = (m, S, t) => { const p = S[m.i]; if (!m.gone && t < m.t) { const f = 0.5 * Math.sin(Math.PI * clamp(1 - (m.t - t) / m.fake, 0, 1)); return { x: p.x - m.side * p.s * (0.12 + 0.66 * f), y: p.y - p.s * 0.03, h: p.s * 1.42, f, side: -m.side }; }      // the fake: a peek out of the wrong side
      const q = m.gone ? Math.min(1, (m.goneAt + 420 - t) / 160) : Math.min(t - m.t, m.end - t) / 120, f = clamp(q, 0, 1), h = p.s * 1.42; return { x: p.x + m.side * p.s * (0.12 + 0.66 * f), y: p.y - p.s * 0.03, h, f, side: m.side }; };
    const person = (m, S, t) => { const a = at(m, S, t), lean = a.side * 0.1 * a.f; if (m.foe) player(ctx, a.x, a.y, a.h, o.them, a.side < 0, lean); else lady(ctx, a.x, a.y, a.h, m.v, a.side < 0, lean * 0.5); return a; };
    T.c.style.cursor = 'crosshair';
    T.c.addEventListener('pointerdown', e => {
      const [x, y] = T.at(e), t = T.clock();
      if (R.st === 'ready') { slow = e.pointerType === 'mouse' ? 1.5 : 1; R.st = 'play'; next = t + 500; return; }
      if (R.st !== 'play') return;
      // A hit is paint on the player you can see: the shape itself, not a box round it, and not through a bunker. The ring is the give for a fingertip or a mouse.
      const S = spots(), cols = S.length / 3, give = e.pointerType === 'mouse' ? 2 : 5, near = [[0, 0]]; for (let i = 0; i < 8; i++) near.push([Math.cos(i * Math.PI / 4) * give, Math.sin(i * Math.PI / 4) * give]);
      const seen = (m, px, py) => { const row = Math.floor(m.i / cols), on = fn => touches(ctx, px, py, T.dpr, fn); return on(() => person(m, S, t)) && !S.some((p, i) => Math.floor(i / cols) >= row && on(() => bunker(ctx, p.x, p.y, p.s, p.k, p.col))); };
      const up = live.filter(m => !m.gone && t <= m.end).sort((a, b) => b.i - a.i);
      let best = null; for (const n of near) { best = up.find(m => seen(m, x + n[0], y + n[1])); if (best) break; }
      if (!best) { snd(o, 'wide'); fx.push({ x, y, t, k: 'miss' }); return; }
      { const a = at(best, S, t); best.hx = x - a.x; best.hy = y - a.y; best.side = a.side; } best.gone = true; best.goneAt = t;
      if (best.foe) { hits++; best.hit = 1; R.good(); R.part += 1 / PER(); if (R.part > 0.999) R.up(false, NEW[R.lv + 1]); } else { wrong++; fx.push({ x, y, t, k: 'no' }); R.miss(); }
    });
    T.loop(() => {
      far += ((R.lv < 4 ? 1 : Math.max(0.64, 1 - 0.06 * (R.lv - 3))) - far) * 0.04;
      const W = T.W, H = T.H, t = T.clock(), S = spots(), L = R.prog();
      bg();
      if (R.st === 'play') {
        if (t >= next) {
          const pop = alone => {
            let free = S.map((_, i) => i).filter(i => i !== last && !live.some(m => m.i === i)); if (!free.length) return;
            if (R.lv >= 1 && last >= 0 && Math.random() < 0.75) { const d = i => Math.hypot(S[i].x - S[last].x, S[i].y - S[last].y); free = free.sort((a, b) => d(b) - d(a)).slice(0, Math.ceil(free.length / 2)); }      // the far half: you have to bring your aim back across
            const i = free[Math.floor(Math.random() * free.length)], foe = sinceFoe >= 2 || Math.random() > Math.min(0.36, 0.2 + L * 0.02), fake = R.lv >= 2 && alone && Math.random() < Math.min(0.4, 0.14 + R.lv * 0.04) ? 420 * slow : 0; sinceFoe = foe ? 0 : sinceFoe + 1; last = i;
            live.push({ i, side: Math.random() < 0.5 ? -1 : 1, foe, v: Math.floor(Math.random() * 16), fake, t: t + fake, end: t + fake + 1750 * Math.pow(0.92, L) * slow }); };
          const two = R.lv >= 3 && Math.random() < Math.min(0.4, 0.1 + R.lv * 0.035); pop(!two); if (two) pop(false);
          next = t + 1080 * Math.pow(0.93, L) * (1 + (slow - 1) * 0.6) * (two ? 1.5 : 1);
        }
        live.forEach(m => { if (m.foe && !m.gone && t >= m.end) { const p = S[m.i]; m.gone = true; m.goneAt = -9999; fx.push({ x: p.x + m.side * p.s * 0.7, y: p.y - p.s * 0.7, t, k: 'away' }); R.miss(); } });
      }
      for (let i = live.length - 1; i >= 0; i--) if (live[i].gone ? t > live[i].goneAt + 420 : t > live[i].end) live.splice(i, 1);
      const cols = S.length / 3;
      for (let r = 0; r < 3; r++) {      // back row first, and in each row the people before the bunkers they hide behind
        live.forEach(m => { if (Math.floor(m.i / cols) !== r) return; const a = person(m, S, t); if (m.hit) splat(ctx, a.x + m.hx, a.y + m.hy, a.h * 0.15, o.you); });
        if (R.st !== 'ready') for (let c = 0; c < cols; c++) { const p = S[r * cols + c]; bunker(ctx, p.x, p.y, p.s, p.k, p.col); }
      }
      fx.forEach(f => { const a = 1 - (t - f.t) / (f.k === 'miss' ? 350 : 1200); if (a <= 0) return; ctx.globalAlpha = a; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        if (f.k === 'miss') splat(ctx, f.x, f.y, 9, o.you); else { font(ctx, 20, true); ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.strokeStyle = INK; const w = f.k === 'no' ? 'NOT HER!' : 'GOT AWAY!', x = clamp(f.x, 96, W - 96), y = f.y - 34 * (1 - a) - 30; ctx.strokeText(w, x, y); ctx.fillStyle = f.k === 'no' ? '#ff6b5e' : '#fff'; ctx.fillText(w, x, y); } ctx.globalAlpha = 1; });
      while (fx.length && t - fx[0].t > 1300) fx.shift();
      if (R.st === 'ready') { const h = Math.min(H * 0.3, W * 0.42), dx = Math.min(W * 0.25, 170); title(ctx, W, H, 'SNAP SHOTS', 'One getaway and it is over.'); player(ctx, W / 2 - dx, H * 0.76, h, o.them, true); lady(ctx, W / 2 + dx, H * 0.76, h, 0); font(ctx, 18, true); ctx.textAlign = 'center'; ctx.lineWidth = 6; ctx.strokeStyle = INK; [['TAG HIM', -dx], ['NOT HER', dx]].forEach(q => { ctx.strokeText(q[0], W / 2 + q[1], H * 0.81); ctx.fillStyle = '#fff'; ctx.fillText(q[0], W / 2 + q[1], H * 0.81); }); startHint(ctx, W, H); }
      else R.hud();
    });
    return T;
  }

  /* ---- 2. Call it out: they peek out, then hide. Tap every bunker with a player behind it. More of them and less time each
     level; later some run to a new bunker and you have to follow them. The lady is not one of them. ---- */
  function calls(host, o, done) {
    const T = stage(host), ctx = T.ctx, bg = field(T, 0.2, true), PER = 2;      // rounds to a level
    let men = [], phase = '', at = 0, tIn = 0, best = 0, rounds = 0, runs = [], flash = null, call = null;
    const R = runOf(T, o, done, () => ({ best }), 1);
    const NEW = { 2: 'NOT THE LADY', 3: 'NOW THEY RUN', 4: 'BIGGER FIELD', 7: 'BIGGER FIELD' };
    const SAY = { dorito: 'DORITO', can: 'CAN', brick: 'BRICK', temple: 'TEMPLE', wing: 'WING' };
    // The field grows: 9 bunkers, 12 from level 5, 15 from level 8. A tall screen gets rows going back, a wide one gets columns.
    // The size is set when a round is dealt and kept until the next, even if the phone is turned.
    let G = { c: 3, r: 3 }; const grow = () => { const x = R.lv >= 7 ? 2 : R.lv >= 4 ? 1 : 0; G = T.W > T.H * 1.1 ? { c: 3 + x, r: 3 } : { c: 3, r: 3 + x }; };
    const kind = i => KINDS[(Math.floor(i / G.c) * 2 + i % G.c + 1) % 5], rowName = i => ({ 3: ['BACK', 'MID', 'FRONT'], 4: ['DEEP', 'BACK', 'MID', 'FRONT'], 5: ['DEEP', 'BACK', 'MID', 'FRONT', 'CLOSE'] })[G.r][Math.floor(i / G.c)];
    const pads = () => { const W = T.W, H = T.H, w = Math.min(W, H * (1.25 + (G.c - 3) * 0.2)), out = [], top = { 3: 0.43, 4: 0.39, 5: 0.36 }[G.r], tall = { 3: 0.135, 4: 0.115, 5: 0.1 }[G.r]; for (let r = 0; r < G.r; r++) for (let c = 0; c < G.c; c++) { const u = r / (G.r - 1), z = 0.76 + 0.24 * u; out.push({ x: W / 2 + (c - (G.c - 1) / 2) * w * (0.99 / G.c) * z, y: H * (top + (0.915 - top) * (u * 0.9 + u * u * 0.1)), s: Math.min(w * 0.57 / G.c, H * tall) * z, k: kind(r * G.c + c), col: VINYL[(r * 3 + c * 2 + 1) % 5] }); } return out; };
    const many = () => Math.min(G.c * G.r / 3 + 2, 2 + Math.floor((R.lv + 1) * 0.5)), peek = () => Math.max(900, 2500 * Math.pow(0.88, R.lv)), stride = () => Math.max(240, 800 * Math.pow(0.93, Math.max(0, R.lv - 3)));
    const foes = () => men.filter(m => m.foe), to = (ph, t) => { phase = ph; at = t; };
    const deal = t => {
      grow(); const ids = Array.from({ length: G.c * G.r }, (_, i) => i).sort(() => Math.random() - 0.5), n = many(), her = R.lv >= 2 && Math.random() < 0.6;
      men = ids.slice(0, n + (her ? 1 : 0)).map((i, k) => ({ pad: i, from: i, side: Math.random() < 0.5 ? -1 : 1, foe: k < n, v: Math.floor(Math.random() * 16), got: false }));
      runs = []; if (R.lv >= 3) { const c = 1 + Math.floor((R.lv - 3) / 2), pos = men.map(m => m.pad); let last = -1; for (let q = 0; q < c; q++) { const fs = pos.map((_, i) => i).filter(i => men[i].foe && (i !== last || n < 2)), i = fs[Math.floor(Math.random() * fs.length)], free = ids.filter(x => !pos.includes(x)); const b = free[Math.floor(Math.random() * free.length)]; runs.push({ m: men[i], a: pos[i], b }); pos[i] = b; last = i; } }
      call = null; to('show', t + 300);
    };
    const miss = (i, t) => { flash = { i, t, ok: 0 }; R.miss(); to('reveal', t); };
    T.c.addEventListener('pointerdown', e => {
      const [x, y] = T.at(e), t = T.clock();
      if (R.st === 'ready') { R.st = 'play'; deal(t); return; }
      if (R.st !== 'play' || phase !== 'in') return;
      let hit = -1, bd = 1; pads().forEach((p, i) => { const d = Math.hypot((p.x - x) / (p.s * 0.95), (p.y - p.s * 0.45 - y) / (p.s * 0.95)); if (d < bd) { bd = d; hit = i; } });
      if (hit < 0) return; const m = men.find(q => q.pad === hit); if (m && m.got) return;
      if (!m || !m.foe) return miss(hit, t);
      m.got = true; m.gotAt = t; best++; tIn = t; flash = { i: hit, t, ok: 1 }; call = { w: rowName(hit) + ' ' + SAY[kind(hit)] + '!', t }; R.good(hit);
      const n = foes().length, g = foes().filter(q => q.got).length; R.part = (rounds + g / n) / PER;
      if (g === n) { rounds++; to('won', t); if (rounds >= PER) { rounds = 0; R.up(false, NEW[R.lv + 1]); } }
    });
    T.loop(() => {
      const W = T.W, H = T.H, t = T.clock(); bg();
      if (R.st === 'play') {
        if (phase === 'show' && t >= at + peek()) { men.forEach(m => { m.from = m.pad; }); to(runs.length ? 'run' : 'dark', t + (runs.length ? 350 : 0)); }
        else if (phase === 'run' && t >= at + runs.length * (stride() + 120)) { runs.forEach(q => { q.m.pad = q.b; }); to('dark', t); }
        else if (phase === 'dark' && t >= at + 250) { to('in', t); tIn = t; }
        else if (phase === 'in' && t - tIn > 6000) miss(-1, t);
        else if (phase === 'reveal' && t >= at + 1300) { R.part = rounds / PER; deal(t); }
        else if (phase === 'won' && t >= at + (t - R.upAt < 2000 && R.note ? 1400 : 650)) deal(t);
      }
      const P = pads();      // after the phase has moved on: a new deal can be on a bigger field
      // Who can be seen right now, and how far out he is leaning.
      const seen = [], pk = (m, pad, f) => { const p = P[pad], h = p.s * 1.42; if (f > 0.02) seen.push({ m, x: p.x + m.side * p.s * (0.12 + 0.36 * f), y: p.y - p.s * 0.03, z: p.y - 0.5, h, lean: m.side * 0.1 * f, flip: m.side < 0 }); };
      if (phase === 'show') men.forEach(m => pk(m, m.pad, clamp(Math.min(t - at, at + peek() - t) / 140, 0, 1)));
      if (phase === 'run') { const len = stride() + 120, q = runs[Math.floor((t - at) / len)], f = clamp(((t - at) % len) / stride(), 0, 1); if (t >= at && q && f < 1) { const A = P[q.a], B = P[q.b], y = A.y + (B.y - A.y) * f; seen.push({ m: q.m, x: A.x + (B.x - A.x) * f, y: y - 2 - Math.abs(Math.sin(f * 12)) * 6, z: y - 0.5, h: (A.s + (B.s - A.s) * f) * 1.42, lean: B.x < A.x ? -0.16 : 0.16, flip: B.x < A.x }); } }
      if (phase === 'in' || phase === 'won') men.forEach(m => { if (m.got) pk(m, m.pad, clamp((t - m.gotAt) / 120, 0, 1)); });
      if (phase === 'reveal') men.forEach(m => pk(m, m.pad, m.got ? 1 : clamp((t - at) / 140, 0, 1)));
      const draw = R.st === 'ready' ? [] : P.map((p, i) => ({ z: p.y, b: i })).concat(seen).sort((a, b) => a.z - b.z);
      draw.forEach(d => {
        if (d.b != null) { const p = P[d.b], fl = flash && flash.i === d.b && t - flash.t < 420 ? (flash.ok ? '#7CFC8A' : '#ff3b2e') : null; bunker(ctx, p.x, p.y, p.s * (fl ? 1.1 : 1), p.k, p.col, fl); return; }
        if (d.m.foe) player(ctx, d.x, d.y, d.h, o.them, d.flip, d.lean); else lady(ctx, d.x, d.y, d.h, d.m.v, d.flip, d.lean * 0.5);
        if (d.m.got && (phase === 'in' || phase === 'won' || phase === 'reveal')) splat(ctx, d.x, d.y - d.h * 0.5, d.h * 0.16, o.you);
      });
      if (R.st === 'ready') { const h = Math.min(H * 0.28, W * 0.4); player(ctx, W / 2 + h * 0.34, H * 0.76, h, o.them, false, 0.08); bunker(ctx, W / 2 - h * 0.1, H * 0.77, h * 0.72, 'dorito', VINYL[1]); title(ctx, W, H, 'CALL IT OUT', 'Remember who is where. One miss ends it.'); startHint(ctx, W, H); return; }
      const y = Math.max(76, H * 0.13), big = (w, yy, px, col) => { font(ctx, px, true); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = 7; ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.strokeText(w, W / 2, yy); ctx.fillStyle = col; ctx.fillText(w, W / 2, yy); };
      if (t - R.upAt > (R.note ? 1900 : 900) && R.st === 'play') {
        const w = { show: 'WATCH', run: 'FOLLOW THEM', in: 'CALL IT OUT' }[phase]; if (w) big(w, y, 24, phase === 'in' ? GOLD : '#fff');
        if (phase === 'in') { const n = foes().length, g = foes().filter(m => m.got).length; for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.arc(W / 2 + (i - (n - 1) / 2) * 20, y + 26, 6, 0, 7); ctx.fillStyle = i < g ? GOLD : 'rgba(255,255,255,.35)'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 2; ctx.stroke(); } }
      }
      if (call && t - call.t < 700 && (phase === 'in' || t - R.upAt > 900)) big(call.w, y + 56, 20, '#fff');
      R.hud();
    });
    return T;
  }

  /* ---- 3. Rhythm run: paint comes down the rows. Tap as it crosses the line, hold the long ones, leave the black ones.
     One row to start, then two, three and four. Faster each level. ---- */
  function rhythm(host, o, done) {
    const T = stage(host), ctx = T.ctx, PER = 11;      // notes to a level
    let t0 = 0, got = 0, nt = 1600, lane = 0, lead = 1450, N = 1, Nf = 1, sinceBad = 0; const notes = [], held = {}, pop = [], shut = [0, 0, 0, 0];
    const R = runOf(T, o, done, () => ({ got }));
    const rowsAt = lv => lv >= 5 ? 4 : lv >= 3 ? 3 : lv >= 1 ? 2 : 1, BADFROM = 2;
    const pace = () => 580 * Math.pow(0.92, R.prog());
    // How far off the line still counts. It closes up with the pace: a fixed window let anyone mash through the fast levels.
    const OK = () => clamp(pace() * 0.6, 90, 210);
    // The next stretch is written as you go, at the pace of the level you are on.
    const write = t => { while (nt < t + 2200) { const gap = pace(), was = lane; if (N > 1) do { lane = Math.floor(Math.random() * N); } while (lane === was && Math.random() < 0.6); const l = lane;
      if (R.lv >= BADFROM && sinceBad > 2 && Math.random() < Math.min(0.3, 0.12 + R.lv * 0.015)) { notes.push({ t: nt, l, len: 0, bad: 1 }); nt += Math.max(gap, 200); sinceBad = 0; continue; }
      sinceBad++;
      if (Math.random() < 0.22) { const len = (650 + Math.random() * 400) * Math.pow(0.97, R.prog()); notes.push({ t: nt, l, len }); nt += len + Math.max(N === 1 ? 380 : 170, gap * 0.8); } else { notes.push({ t: nt, l, len: 0 }); nt += gap; } } };
    const space = () => Math.min(T.W * 0.94 / Math.max(3.1, Nf), 170), laneX = l => T.W / 2 + (l - (Nf - 1) / 2) * space(), lineY = () => T.H * 0.8, rad = () => Math.min(T.W * 0.085, 34);
    const laneAt = x => clamp(Math.round((x - T.W / 2) / space() + (Nf - 1) / 2), 0, N - 1);
    const time = () => T.clock() - t0;
    const good = () => { got++; R.good(); R.part += 1 / PER; if (R.part <= 0.999) return; const more = rowsAt(R.lv + 1) > N; R.up(true, more ? rowsAt(R.lv + 1) + ' ROWS' : R.lv + 1 === BADFROM ? 'LEAVE THE BLACK ONES' : '');
      // A new row: what was coming is cleared and there is a breath before the next paint.
      if (more || R.lv === BADFROM) { N = rowsAt(R.lv); for (let i = notes.length - 1; i >= 0; i--) if (!notes[i].j) notes.splice(i, 1); nt = time() + 1700; } };
    const press = (l, id) => {
      if (R.st === 'ready') { R.st = 'play'; t0 = T.clock(); return; }
      if (R.st !== 'play' || held[id]) return;
      const t = time(); if (t < shut[l]) return;
      let best = null, bd = OK(); notes.forEach(n => { if (n.l !== l || n.j) return; const d = Math.abs(n.t - t) * (n.bad ? 1.6 : 1); if (d < bd) { bd = d; best = n; } });
      if (!best) { snd(o, 'wide'); pop.push({ l, t, k: 0 }); shut[l] = t + 300; return; }      // a wild tap shuts the lane for a moment, so mashing does not work
      best.j = 1; if (best.bad) { best.boom = 1; pop.push({ l, t, k: 0 }); R.miss(); return; }
      if (best.len) { held[id] = best; snd(o, 'hit', R.run); } else good();
      pop.push({ l, t, k: bd <= OK() * 0.55 ? 1 : 0.6 });
    };
    const lift = id => { const n = held[id]; if (!n) return; delete held[id]; if (R.st !== 'play') return; const t = time(), f = (Math.min(t, n.t + n.len) - n.t) / n.len; n.endAt = t; if (f >= 0.7) good(); else { pop.push({ l: n.l, t, k: 0 }); R.miss(); } };
    T.c.addEventListener('pointerdown', e => { try { T.c.setPointerCapture(e.pointerId); } catch (x) { /* not needed */ } press(laneAt(T.at(e)[0]), e.pointerId); });
    ['pointerup', 'pointercancel'].forEach(k => T.c.addEventListener(k, e => lift(e.pointerId)));
    // Keys: A S D F, J K L ; or the arrows, as many as there are rows. With one row any of them will do.
    const SETS = ['asdf', 'jkl;', '1234'], ARR = { 2: ['left', 'right'], 3: ['left', 'down', 'right'], 4: ['left', 'down', 'up', 'right'] };
    const keyRow = k => { let l = -1; if (k.startsWith('arrow')) l = N === 1 ? 0 : ARR[N].indexOf(k.slice(5)); else if (k === ' ') l = N === 1 ? 0 : -1; else if (k.length === 1) SETS.forEach(q => { const i = q.indexOf(k); if (i >= 0) l = N === 1 ? 0 : i < N ? i : -1; }); return l; };
    const keyed = !!(window.matchMedia && window.matchMedia('(pointer:fine)').matches);
    const kd = e => { const k = String(e.key).toLowerCase(), l = keyRow(k); if (l < 0) return; e.preventDefault(); if (e.repeat) return; wake(); press(l, 'k' + k); };
    const ku = e => lift('k' + String(e.key).toLowerCase());
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
    const stop0 = T.stop; T.stop = () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); stop0(); };
    T.loop(() => {
      const W = T.W, H = T.H, on = R.st === 'play', t = R.st === 'ready' ? 0 : time(), ly = lineY(), r = rad(); Nf += (N - Nf) * 0.08; if (Math.abs(N - Nf) < 0.01) Nf = N; const lw = space();
      lead += (1450 * Math.pow(0.95, R.lv) - lead) * 0.02; const px = (ly - 20) / lead;
      ctx.fillStyle = '#1b2026'; ctx.fillRect(0, 0, W, H);
      for (let l = 0; l < N; l++) { ctx.fillStyle = l % 2 ? 'rgba(255,255,255,.04)' : 'rgba(255,255,255,.08)'; ctx.fillRect(laneX(l) - lw / 2, 0, lw, H); }
      ctx.fillStyle = 'rgba(242,183,5,.9)'; ctx.fillRect(laneX(0) - lw / 2, ly - 3, lw * N, 6);
      for (let l = 0; l < N; l++) { const down = Object.keys(held).some(id => held[id].l === l); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.fillStyle = down ? o.you : 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.arc(laneX(l), ly, r * 1.15, 0, 7); ctx.fill(); ctx.stroke(); if (keyed && N > 1) { ctx.fillStyle = 'rgba(255,255,255,.6)'; font(ctx, 16, true); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText('ASDF'[l], laneX(l), ly + r * 1.15 + 18); } }
      if (on) {
        write(t);
        Object.keys(held).forEach(id => { const n = held[id]; if (t >= n.t + n.len) { n.endAt = t; delete held[id]; good(); } });
        notes.forEach(n => { if (!n.j && t > n.t + OK()) { n.j = 1; if (n.bad) return; n.lost = 1; if (n.len) n.endAt = t; pop.push({ l: n.l, t, k: 0 }); R.miss(); } });
        while (notes.length && notes[0].j && notes[0].t + notes[0].len < t - 900) notes.shift();
        while (pop.length && t - pop[0].t > 500) pop.shift();
      }
      notes.forEach(n => {
        const y = ly - (n.t - t) * px, x = laneX(n.l);
        if (n.len && n.endAt == null) { const y2 = ly - (n.t + n.len - t) * px, top = Math.min(y2, ly), bot = n.j ? ly : y; if (bot > -20 && top < H && bot > top) { ctx.fillStyle = n.j ? o.you : 'rgba(255,255,255,.55)'; ctx.fillRect(x - r * 0.42, top, r * 0.84, bot - top); ctx.beginPath(); ctx.arc(x, top, r * 0.42, 0, 7); ctx.fill(); } }
        if (n.bad) { if (n.boom || y < -r || y > H + r) return; ctx.fillStyle = '#07090b'; ctx.strokeStyle = '#ff3b2e'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke(); ctx.lineWidth = 6; ctx.lineCap = 'round'; ctx.beginPath(); const q = r * 0.42; ctx.moveTo(x - q, y - q); ctx.lineTo(x + q, y + q); ctx.moveTo(x + q, y - q); ctx.lineTo(x - q, y + q); ctx.stroke(); return; }
        if ((n.j && !n.lost) || y < -r || y > H + r) return;
        ctx.fillStyle = n.lost ? 'rgba(255,255,255,.25)' : o.you; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke();
      });
      pop.forEach(p => { const a = 1 - (t - p.t) / 350; if (a <= 0) return; ctx.globalAlpha = a; ctx.strokeStyle = p.k === 1 ? '#7CFC8A' : p.k ? GOLD : '#ff6b5e'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(laneX(p.l), ly, r * (1.2 + (1 - a) * 0.9), 0, 7); ctx.stroke(); ctx.globalAlpha = 1; });
      if (R.st === 'ready') { title(ctx, W, H, 'RHYTHM RUN', 'Tap on the line. Hold the long ones.'); startHint(ctx, W, H, keyed ? '  ·  keys A S D F' : ''); } else R.hud();
    });
    return T;
  }

  /* ---- The wheel: it lands on the slice already chosen. ---- */
  function spin(host, slices, idx, done, color) {
    const T = stage(host), ctx = T.ctx, n = slices.length, per = Math.PI * 2 / n, t0 = now(), DUR = 2800;
    const end = Math.PI * 2 * 5 + (Math.PI * 1.5 - (idx + 0.5) * per);   // slice idx ends under the pointer at the top
    let fin = false;
    T.loop(() => {
      const W = T.W, H = T.H, k = clamp((now() - t0) / DUR, 0, 1), a = end * (1 - Math.pow(1 - k, 3)), cx = W / 2, cy = H * 0.5, R = Math.min(W * 0.42, H * 0.36);
      ctx.fillStyle = PAPER; ctx.fillRect(0, 0, W, H);
      for (let i = 0; i < n; i++) { ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, R, a + i * per, a + (i + 1) * per); ctx.closePath(); ctx.fillStyle = i % 2 ? GOLD : '#fff'; ctx.fill(); ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.stroke();
        ctx.save(); ctx.translate(cx, cy); ctx.rotate(a + (i + 0.5) * per); ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; ctx.fillStyle = INK; font(ctx, R * 0.15, true); ctx.fillText(slices[i].label, R * 0.92, 0); ctx.restore(); }
      ctx.fillStyle = INK; ctx.beginPath(); ctx.arc(cx, cy, R * 0.1, 0, 7); ctx.fill();
      ctx.fillStyle = color || '#e0245e'; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(cx, cy - R + 14); ctx.lineTo(cx - 16, cy - R - 18); ctx.lineTo(cx + 16, cy - R - 18); ctx.closePath(); ctx.fill(); ctx.stroke();
      if (k >= 1 && !fin) { fin = true; setTimeout(() => { T.stop(); done(); }, 700); }
    });
    return T;
  }

  window.PBPractice = { play(kind, host, o, done) { return (kind === 'tg' ? targets : kind === 'call' ? calls : rhythm)(host, o, done); }, spin };
})();
