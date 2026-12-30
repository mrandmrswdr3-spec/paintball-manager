/* Team practice: three short drills and a wheel. Each drill hands back a score from 0 to 1.
   Nothing here touches the save; game.js turns the score into training points. */
(function () {
  'use strict';
  const INK = '#14171a', GOLD = '#f2b705', TURF = '#2e7a4d', TURF2 = '#2a7046', PAPER = '#f4efe2';
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const now = () => performance.now();

  // A canvas that fills the host, with taps reported in CSS pixels. Returns helpers and a stop function.
  function stage(host) {
    const c = document.createElement('canvas'); c.className = 'pracv'; c.style.cssText = 'width:100%;height:100%;display:block;touch-action:none';
    host.appendChild(c);
    const ctx = c.getContext('2d'); let W = 0, H = 0, raf = 0, dead = false;
    const fit = () => { const r = c.getBoundingClientRect(), d = Math.min(2.5, window.devicePixelRatio || 1); W = Math.max(60, r.width); H = Math.max(60, r.height); c.width = Math.round(W * d); c.height = Math.round(H * d); ctx.setTransform(d, 0, 0, d, 0, 0); };
    // A phone that has just been turned reports its old size for a moment: measure again once it has settled.
    const refit = () => { fit(); setTimeout(fit, 150); setTimeout(fit, 500); };
    fit(); window.addEventListener('resize', refit); window.addEventListener('orientationchange', refit);
    const at = e => { const r = c.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
    const S = { c, ctx, get W() { return W; }, get H() { return H; }, at,
      loop(fn) { const tick = () => { if (dead) return; fn(); raf = requestAnimationFrame(tick); }; raf = requestAnimationFrame(tick); },
      stop() { dead = true; cancelAnimationFrame(raf); window.removeEventListener('resize', refit); window.removeEventListener('orientationchange', refit); if (c.parentNode) c.parentNode.removeChild(c); } };
    return S;
  }
  const font = (ctx, px, disp) => { ctx.font = (disp ? '400 ' : '700 ') + px + 'px ' + (disp ? 'Bungee, "Arial Black", sans-serif' : '"Barlow Condensed", "Arial Narrow", sans-serif'); };
  function turf(ctx, W, H) { for (let i = 0; i < 8; i++) { ctx.fillStyle = i % 2 ? TURF : TURF2; ctx.fillRect(0, i * H / 8, W, H / 8 + 1); } }
  function bar(ctx, W, f) { ctx.fillStyle = 'rgba(0,0,0,.35)'; ctx.fillRect(0, 0, W, 8); ctx.fillStyle = GOLD; ctx.fillRect(0, 0, W * clamp(f, 0, 1), 8); }
  function title(ctx, W, H, big, small) {
    ctx.fillStyle = 'rgba(20,23,26,.82)'; ctx.fillRect(0, H * 0.32, W, H * 0.3);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; font(ctx, Math.min(30, W / 11), true); ctx.fillText(big, W / 2, H * 0.42);
    ctx.fillStyle = GOLD; font(ctx, 20); ctx.fillText(small, W / 2, H * 0.53);
  }
  function bunker(ctx, x, y, s, kind, lit) {
    ctx.fillStyle = lit || GOLD; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath();
    if (kind === 0) ctx.arc(x, y, s * 0.5, 0, 7);
    else if (kind === 1) ctx.rect(x - s * 0.5, y - s * 0.5, s, s);
    else if (kind === 2) { ctx.moveTo(x, y - s * 0.56); ctx.lineTo(x + s * 0.56, y + s * 0.46); ctx.lineTo(x - s * 0.56, y + s * 0.46); ctx.closePath(); }
    else ctx.rect(x - s * 0.72, y - s * 0.28, s * 1.44, s * 0.56);
    ctx.fill(); ctx.stroke();
  }
  function head(ctx, x, y, r, col) {
    ctx.fillStyle = col; ctx.strokeStyle = INK; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke();
    ctx.fillStyle = INK; ctx.beginPath(); ctx.ellipse(x, y - r * 0.05, r * 0.62, r * 0.3, 0, 0, 7); ctx.fill();   // the mask lens
    ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.beginPath(); ctx.ellipse(x - r * 0.2, y - r * 0.12, r * 0.18, r * 0.08, 0, 0, 7); ctx.fill();
  }
  function splat(ctx, x, y, r, col) { const S = PB.splatShape(1 + Math.abs(Math.round(x + y)) % 16); ctx.fillStyle = col; ctx.beginPath(); S.out.forEach((p, i) => ctx[i ? 'lineTo' : 'moveTo'](x + p[0] * r * 1.4, y + p[1] * r * 1.4)); ctx.closePath(); S.drops.forEach(d => { ctx.moveTo(x + (d[0] + d[2]) * r * 1.4, y + d[1] * r * 1.4); ctx.arc(x + d[0] * r * 1.4, y + d[1] * r * 1.4, d[2] * r * 1.4, 0, 7); }); ctx.fill(); }

  /* ---- 1. Snap shots: opponents pop out from bunkers. Tap them. Leave your own players alone. ---- */
  function targets(host, o, done) {
    const T = stage(host), ctx = T.ctx, DUR = 20000;
    let st = 'ready', t0 = 0, next = 0, hits = 0, wrong = 0, foes = 0, slow = 1; const live = [], fx = [];   // slow: extra time for a mouse or trackpad, which is far slower than a thumb
    const spots = () => { const W = T.W, H = T.H, out = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 2; c++) out.push({ x: W * (0.28 + c * 0.44 + (r % 2 ? 0.04 : -0.04)), y: H * (0.24 + r * 0.25), k: (r * 2 + c) % 4 }); return out; };
    const size = () => Math.min(T.W * 0.2, T.H * 0.11);
    T.c.addEventListener('pointerdown', e => {
      const [x, y] = T.at(e);
      if (st === 'ready') { slow = e.pointerType === 'mouse' ? 1.6 : 1; st = 'play'; t0 = now(); next = t0 + 500; return; }
      if (st !== 'play') return;
      let best = null, bd = size() * 1.2;
      live.forEach(m => { const d = Math.hypot(m.hx - x, m.hy - y); if (!m.gone && d < bd) { bd = d; best = m; } });
      if (!best) return;
      best.gone = true;
      if (best.foe) { hits++; fx.push({ x: best.hx, y: best.hy, t: now(), ok: 1 }); } else { wrong++; fx.push({ x: best.hx, y: best.hy, t: now(), ok: 0 }); }
    });
    T.loop(() => {
      const W = T.W, H = T.H, t = now(), S = spots(), s = size(), el = st === 'play' ? t - t0 : 0, k = clamp(el / DUR, 0, 1);
      turf(ctx, W, H);
      if (st === 'play') {
        if (t >= next && el < DUR - 500) {
          const free = S.map((_, i) => i).filter(i => !live.some(m => m.i === i && !m.gone && t < m.end));
          if (free.length) { const i = free[Math.floor(Math.random() * free.length)], foe = Math.random() > 0.17; if (foe) foes++; live.push({ i, side: Math.random() < 0.5 ? -1 : 1, foe, t, end: t + (1350 - 330 * k) * slow }); }
          next = t + (1000 - 260 * k) * (1 + (slow - 1) * 0.6);
        }
        if (el >= DUR) { st = 'done'; setTimeout(() => { T.stop(); done(clamp((hits - 2 * wrong) / Math.max(1, foes), 0, 1), { hits, foes, wrong }); }, 500); }
      }
      // heads first, bunkers on top, so they lean out from behind
      live.forEach(m => { if (m.gone || t > m.end) return; const p = S[m.i], f = clamp(Math.min(t - m.t, m.end - t) / 110, 0, 1); m.hx = p.x + m.side * s * (0.35 + 0.5 * f); m.hy = p.y - s * 0.12; head(ctx, m.hx, m.hy, s * 0.36, m.foe ? o.them : o.you); });
      if (st !== 'ready') S.forEach(p => bunker(ctx, p.x, p.y, s, p.k));
      fx.forEach(f => { const a = 1 - (t - f.t) / 600; if (a <= 0) return; ctx.globalAlpha = a; if (f.ok) splat(ctx, f.x, f.y, s * 0.5, o.you); else { ctx.strokeStyle = '#c2372a'; ctx.lineWidth = 7; ctx.beginPath(); ctx.moveTo(f.x - s * 0.3, f.y - s * 0.3); ctx.lineTo(f.x + s * 0.3, f.y + s * 0.3); ctx.moveTo(f.x + s * 0.3, f.y - s * 0.3); ctx.lineTo(f.x - s * 0.3, f.y + s * 0.3); ctx.stroke(); } ctx.globalAlpha = 1; });
      bar(ctx, W, 1 - k);
      ctx.textAlign = 'left'; ctx.textBaseline = 'top'; ctx.fillStyle = '#fff'; font(ctx, 26, true); ctx.fillText(String(hits), 12, 16);
      if (st === 'ready') { title(ctx, W, H, 'SNAP SHOTS', 'Tap them. Not your own.'); head(ctx, W * 0.36, H * 0.7, 22, o.them); head(ctx, W * 0.64, H * 0.7, 22, o.you); ctx.fillStyle = '#fff'; font(ctx, 18); ctx.textAlign = 'center'; ctx.fillText('TAP', W * 0.36, H * 0.7 + 30); ctx.fillText('LEAVE', W * 0.64, H * 0.7 + 30); ctx.fillText('Tap to start', W / 2, H * 0.86); }
    });
    return T;
  }

  /* ---- 2. Coach's call: he lights a string of bunkers. Tap them back in order. ---- */
  function calls(host, o, done) {
    const T = stage(host), ctx = T.ctx, LENS = [3, 4, 5, 6], MAX = 18;
    let st = 'ready', round = 0, seq = [], shown = 0, tShow = 0, inp = 0, got = 0, flash = null, tIn = 0;
    const pads = () => { const W = T.W, H = T.H, out = []; for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) out.push({ x: W * (0.2 + c * 0.3), y: H * (0.3 + r * 0.2), k: (r + c * 2) % 4 }); return out; };
    const size = () => Math.min(T.W * 0.17, T.H * 0.1);
    const start = () => { seq = []; let last = -1; for (let i = 0; i < LENS[round]; i++) { let n; do { n = Math.floor(Math.random() * 9); } while (n === last); seq.push(n); last = n; } st = 'show'; shown = 0; tShow = now() + 500; inp = 0; };
    const nextRound = () => { round++; if (round >= LENS.length) { st = 'done'; setTimeout(() => { T.stop(); done(clamp(got / MAX, 0, 1), { got, of: MAX }); }, 500); } else setTimeout(start, 550); };
    T.c.addEventListener('pointerdown', e => {
      const [x, y] = T.at(e);
      if (st === 'ready') { start(); return; }
      if (st !== 'input') return;
      const P = pads(); let best = -1, bd = size() * 1.1; P.forEach((p, i) => { const d = Math.hypot(p.x - x, p.y - y); if (d < bd) { bd = d; best = i; } });
      if (best < 0) return;
      if (best === seq[inp]) { got++; inp++; flash = { i: best, t: now(), ok: 1 }; if (inp >= seq.length) { st = 'wait'; nextRound(); } }
      else { flash = { i: best, t: now(), ok: 0 }; st = 'wait'; nextRound(); }
    });
    T.loop(() => {
      const W = T.W, H = T.H, t = now(), P = pads(), s = size();
      turf(ctx, W, H);
      let lit = -1;
      if (st === 'show') { const step = 560, i = Math.floor((t - tShow) / step); if (t >= tShow) { if (i >= seq.length) { st = 'input'; tIn = t; } else if ((t - tShow) % step < 400) lit = seq[i]; } }
      if (st === 'input' && t - tIn > seq.length * 1700 + 1500) { st = 'wait'; nextRound(); }
      P.forEach((p, i) => { const fl = flash && flash.i === i && t - flash.t < 260 ? (flash.ok ? '#7CFC8A' : '#ff6b5e') : null; bunker(ctx, p.x, p.y, s * (i === lit ? 1.18 : 1), p.k, i === lit ? '#fff' : fl || GOLD); });
      bar(ctx, W, (round + (st === 'input' || st === 'wait' ? inp / Math.max(1, seq.length) : 0)) / LENS.length);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; font(ctx, 24, true);
      if (st === 'show') ctx.fillText('WATCH', W / 2, H * 0.13);
      else if (st === 'input') { ctx.fillStyle = GOLD; ctx.fillText('YOUR TURN', W / 2, H * 0.13); for (let i = 0; i < seq.length; i++) { ctx.fillStyle = i < inp ? '#fff' : 'rgba(255,255,255,.3)'; ctx.beginPath(); ctx.arc(W / 2 + (i - (seq.length - 1) / 2) * 18, H * 0.19, 5, 0, 7); ctx.fill(); } }
      if (st === 'ready') { title(ctx, W, H, "COACH'S CALL", 'Watch. Tap them back in order.'); ctx.fillStyle = '#fff'; font(ctx, 18); ctx.fillText('Tap to start', W / 2, H * 0.86); }
    });
    return T;
  }

  /* ---- 3. Rhythm run: paint comes down three lanes. Tap as it crosses the line; hold the long ones. ---- */
  function rhythm(host, o, done) {
    const T = stage(host), ctx = T.ctx, DUR = 20000, LEAD = 1350, OK = 210, GOOD = 115;
    let st = 'ready', t0 = 0, score = 0; const notes = [], held = {}, pop = [];
    (function chart() { let t = 1600, lane = 1; while (t < DUR - 900) { const k = t / DUR, gap = 560 - 190 * k; let l; do { l = Math.floor(Math.random() * 3); } while (l === lane && Math.random() < 0.6); lane = l;
      if (Math.random() < 0.22 && t < DUR - 2200) { const len = 650 + Math.random() * 350; notes.push({ t, l, len, s: 0 }); t += len + gap * 0.7; } else { notes.push({ t, l, len: 0, s: 0 }); t += gap; } } })();
    const laneX = l => T.W * (0.2 + l * 0.3), lineY = () => T.H * 0.8, rad = () => Math.min(T.W * 0.085, 34);
    const laneAt = x => clamp(Math.floor(x / (T.W / 3)), 0, 2);
    const press = (l, id) => {
      if (st === 'ready') { st = 'play'; t0 = now(); return; }
      if (st !== 'play' || held[id]) return;
      const t = now() - t0; let best = null, bd = OK;
      notes.forEach(n => { if (n.l !== l || n.j) return; const d = Math.abs(n.t - t); if (d < bd) { bd = d; best = n; } });
      if (!best) { pop.push({ l, t: now(), k: 0 }); return; }
      const q = bd <= GOOD ? 1 : 0.6; best.j = 1;
      if (best.len) { best.h = t; best.q = q; held[id] = best; } else { best.s = q; score += q; }
      pop.push({ l, t: now(), k: q });
    };
    T.c.addEventListener('pointerdown', e => press(laneAt(T.at(e)[0]), e.pointerId));
    const KEYS = { a: 0, s: 1, d: 2, j: 0, k: 1, l: 2, arrowleft: 0, arrowdown: 1, arrowright: 2, '1': 0, '2': 1, '3': 2 };
    const kd = e => { const l = KEYS[String(e.key).toLowerCase()]; if (l == null || e.repeat) return; e.preventDefault(); press(l, 'k' + l); };
    const ku = e => { const l = KEYS[String(e.key).toLowerCase()]; if (l != null) lift({ pointerId: 'k' + l }); };
    window.addEventListener('keydown', kd); window.addEventListener('keyup', ku);
    const stop0 = T.stop; T.stop = () => { window.removeEventListener('keydown', kd); window.removeEventListener('keyup', ku); stop0(); };
    const lift = e => { const n = held[e.pointerId]; if (!n) return; delete held[e.pointerId]; const t = now() - t0, f = clamp((Math.min(t, n.t + n.len) - n.t) / n.len, 0, 1); n.s = 0.4 * n.q + 0.6 * f; n.endAt = t; score += n.s; };
    T.c.addEventListener('pointerup', lift); T.c.addEventListener('pointercancel', lift); T.c.addEventListener('pointerleave', lift);
    T.loop(() => {
      const W = T.W, H = T.H, t = st === 'play' || st === 'done' ? now() - t0 : 0, ly = lineY(), r = rad(), px = (ly - 20) / LEAD;
      ctx.fillStyle = '#1b2026'; ctx.fillRect(0, 0, W, H);
      for (let l = 0; l < 3; l++) { ctx.fillStyle = l % 2 ? 'rgba(255,255,255,.04)' : 'rgba(255,255,255,.08)'; ctx.fillRect(l * W / 3, 0, W / 3, H); }
      ctx.fillStyle = 'rgba(242,183,5,.9)'; ctx.fillRect(0, ly - 3, W, 6);
      for (let l = 0; l < 3; l++) { const down = Object.keys(held).some(id => held[id].l === l); ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.fillStyle = down ? o.you : 'rgba(255,255,255,.12)'; ctx.beginPath(); ctx.arc(laneX(l), ly, r * 1.15, 0, 7); ctx.fill(); ctx.stroke(); }
      if (st === 'play') {
        Object.keys(held).forEach(id => { const n = held[id]; if (t >= n.t + n.len) { n.s = 0.4 * n.q + 0.6; n.endAt = n.t + n.len; score += n.s; delete held[id]; } });
        if (t >= DUR) { st = 'done'; Object.keys(held).forEach(id => lift({ pointerId: id })); setTimeout(() => { T.stop(); done(clamp(score / Math.max(1, notes.length), 0, 1), { notes: notes.length }); }, 500); }
      }
      notes.forEach(n => {
        const y = ly - (n.t - t) * px, x = laneX(n.l);
        if (n.len) { const y2 = ly - (n.t + n.len - t) * px, top = Math.min(y2, ly), bot = n.j && n.endAt == null ? ly : y; if (bot > -20 && top < H && bot > top && (n.endAt == null)) { ctx.fillStyle = n.j ? o.you : 'rgba(255,255,255,.55)'; ctx.fillRect(x - r * 0.42, top, r * 0.84, bot - top); ctx.beginPath(); ctx.arc(x, top, r * 0.42, 0, 7); ctx.fill(); } }
        if (n.j && !n.len) return; if (n.j && n.len) return;
        if (y < -r || y > H + r) return;
        ctx.fillStyle = y > ly + r * 1.4 ? 'rgba(255,255,255,.25)' : o.you; ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill(); ctx.stroke();
      });
      pop.forEach(p => { const a = 1 - (now() - p.t) / 350; if (a <= 0) return; ctx.globalAlpha = a; ctx.strokeStyle = p.k === 1 ? '#7CFC8A' : p.k ? GOLD : '#ff6b5e'; ctx.lineWidth = 5; ctx.beginPath(); ctx.arc(laneX(p.l), ly, r * (1.2 + (1 - a) * 0.9), 0, 7); ctx.stroke(); ctx.globalAlpha = 1; });
      bar(ctx, W, 1 - clamp(t / DUR, 0, 1));
      if (st === 'ready') { title(ctx, W, H, 'RHYTHM RUN', 'Tap on the line. Hold the long ones.'); ctx.fillStyle = '#fff'; font(ctx, 18); ctx.textAlign = 'center'; ctx.fillText('Tap to start  ·  keys A S D', W / 2, H * 0.92); }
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
