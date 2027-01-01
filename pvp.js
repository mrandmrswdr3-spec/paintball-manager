/* Live PvP: two people on one field, 1 to 10 a side, computer players in the other places. It never touches a saved team.
   The one who makes the link picks the match on pvp.html: map, n (team count), g (game), wx (weather), bo (best of 3, 5, 7).
   Those settings go to the friend's device with every message (d.g), so both play the same field in the same wind. Games:
     g=tdm            Team Death Match: tag everyone. Time runs out: more players left wins; level, the point is played again.
     none (step 1)    seeing each other move. No shooting, no score. Kept for the tests; the door no longer offers it.
     g=vip or vip=1   Protect the President. One person is the President, fully armed, with two computer bodyguards.
                      He wins the point by reaching the gold zone at the far end, or when the ambush is wiped out.
                      The other person leads the ambush and wins by tagging him, or when time runs out. They swap
                      every point. Whoever made the link picks the game; the friend's device is told.
   Paint: a ball is judged on the screen of whoever fired it (a computer player's ball at a person: on that person's
   screen), then the first device has the last word and tells both who is out. arena.js loads this only when the address says pvp=1; pvp.html makes the link and holds the parent gate.
   The one who made the link (s=a) runs the field: his device moves the four computer players. Both send where they
   stand. The friend (s=b) draws everybody exactly where the first device drew them. Each player is number 0 to N-1 on
   his own device, so the friend's numbers are turned round: his 0, 1, 2 are the field's 3, 4, 5. */
import { open, goodCode, RATE } from './net.js?v=1798728231';

const ZONE = 2.6, WHY = ['', 'President is safe', 'President tagged', 'Ambush wiped out', 'Out of time', 'Everyone is out', 'Time · more players left', 'Time · level, so play it again'];
export const GAMES = { tdm: 'Team Death Match', vip: 'Protect the President' }, SIZES = [1, 3, 5, 7, 10], BEST = [3, 5, 7];

const LATE = 0.15;                     // everyone else is drawn this many seconds in the past, so there is always a next place to move to
const GONE = 2.5;                      // seconds of silence before the screen says so
const num = v => typeof v === 'number' && isFinite(v), lerp = (a, b, t) => a + (b - a) * t;
const turn = (a, b, t) => { let d = (b - a) % (Math.PI * 2); if (d > Math.PI) d -= Math.PI * 2; if (d < -Math.PI) d += Math.PI * 2; return a + d * t; };
const secs = () => (performance.timeOrigin + performance.now()) / 1000, r2 = v => Math.round(v * 100) / 100;

/* Smooth movement from ten places a second. Each place carries the sender's own clock; the quickest message seen sets
   how the two clocks compare, so a late message is still put where it belongs in time. */
export function track() {
  let q = [], off = null;
  return {
    clear() { q = []; off = null; },
    add(t, p, now) {
      const o = now - t; off = off == null || Math.abs(o - off) > 5 ? o : o < off ? o : off + (o - off) * 0.01;
      if (q.length && t <= q[q.length - 1].t) { if (q[q.length - 1].t - t < 5) return; q = []; }      // out of order: drop it. A clock that started again: start again
      q.push({ t, p }); if (q.length > 30) q.shift();
    },
    at(i, now) {
      if (!q.length) return null;
      const t = now - off - LATE; let k = q.length - 1; while (k > 0 && q[k].t > t) k--;
      const a = q[k], b = q[k + 1], A = a.p[i]; if (!b) return { x: A[0], z: A[1], yaw: A[2], mv: !!A[3] && t - a.t < 0.4 };
      const B = b.p[i], s = Math.max(0, Math.min(1, (t - a.t) / (b.t - a.t))), far = Math.hypot(B[0] - A[0], B[1] - A[1]) > 4;   // back to the start gate: jump, do not slide
      return far ? { x: B[0], z: B[1], yaw: B[2], mv: false } : { x: lerp(A[0], B[0], s), z: lerp(A[1], B[1], s), yaw: turn(A[2], B[2], s), mv: !!(s < 0.5 ? A[3] : B[3]) };
    }
  };
}

export function start(A) {
  const Q = new URLSearchParams(location.search), code = location.hash.slice(1), guest = Q.get('s') === 'b', via = Q.get('via') === 'local' ? 'local' : '';
  const { G, H, F } = A, PB = window.PB, $ = s => document.querySelector(s), home = 'pvp.html' + (via ? '?via=local' : '') + (guest ? '#' + code : '');
  let ok = false; try { ok = sessionStorage.getItem('paintball-pvp-ok') === '1'; } catch (e) { /* no storage: ask again */ }
  if (!goodCode(code) || !ok) { location.replace(goodCode(code) ? 'pvp.html' + (via ? '?via=local' : '') + '#' + code : 'pvp.html'); return null; }   // nobody walks round the parent gate

  // a name for this window that lasts through a reload, so a friend who reloads is let back in
  const idKey = 'paintball-pvp-id-' + (guest ? 'b' : 'a'); let me = 0; try { me = +sessionStorage.getItem(idKey) || 0; } catch (e) { /* new each time */ }
  if (!me) { me = 1 + Math.floor(Math.random() * 1e9); try { sessionStorage.setItem(idKey, String(me)); } catch (e) { /* new each time */ } }

  const T = track(); let mode = '', cfg = null, vip = false, armed = false, SLOT = 1, ready = false, vt = 0, res = null, left = 0, newest = 0, shotId = 0, ballId = 0, gotShot = 0, gotBall = 0, marks = null; const sent3 = [], mine = [], claims = [];
  let peer = 0, heard = -99, live = false, round = 0, seen = 0, up = false, refused = false, sent = 0, last = '', lastAt = 0, hiAt = 0, echo = null, ping = null, foe = null, told = '';
  const wait = document.createElement('div'); wait.className = 'hud'; wait.id = 'pvpwait';
  wait.style.cssText = 'left:50%;top:64px;transform:translateX(-50%);background:var(--ink);border:3px solid #fff;border-radius:10px;padding:8px 14px;font:400 16px/1.2 "Bungee","Arial Black",sans-serif;text-align:center;max-width:92vw;z-index:4';
  const lag = document.createElement('div'); lag.className = 'hud'; lag.style.cssText = 'left:max(10px,env(safe-area-inset-left));top:62px;font:700 14px/1 "Barlow Condensed",sans-serif;opacity:.8';
  document.body.append(wait, lag);
  const say = t => { if (t !== told) { told = t; wait.textContent = t; wait.hidden = !t; } };
  const chip = document.createElement('div'); chip.className = 'hud'; chip.id = 'pvprole'; chip.hidden = true;
  chip.style.cssText = 'left:50%;top:calc(max(8px,env(safe-area-inset-top)) + 46px);transform:translateX(-50%);background:var(--ink);border:3px solid #f2b705;border-radius:10px;padding:5px 12px;font:400 14px/1.2 "Bungee","Arial Black",sans-serif;color:#f2b705;text-align:center;max-width:92vw;z-index:3';
  document.body.append(chip);
  $('#menu').hidden = true; $('#quit').href = home; $('#quit').setAttribute('aria-label', 'Leave'); $('#e-next').style.display = 'none'; $('#e-back').href = home; $('#e-back').textContent = 'Leave'; if (guest) $('#e-again').style.display = 'none';

  // The match settings: [map, team count, game, weather, best of, wind x, wind z]. Anything odd is refused.
  const goodSet = c => Array.isArray(c) && c.length === 7 && A.MAPS.some(m => m.id === c[0]) && SIZES.includes(c[1]) && Object.hasOwn(GAMES, c[2]) && !(c[2] === 'vip' && c[1] === 1) && (c[3] === 'clear' || Object.hasOwn(A.WX, c[3])) && BEST.includes(c[4]) && num(c[5]) && num(c[6]) && Math.abs(c[5]) < 20 && Math.abs(c[6]) < 20;
  const same = (a, b) => a.slice(0, 5).join() === b.slice(0, 5).join();
  function use(c) { cfg = c; mode = c ? c[2] : ''; vip = mode === 'vip'; armed = !!mode; }
  if (!guest) { const g = Q.get('g') || (Q.get('vip') === '1' ? 'vip' : ''), c = [Q.get('map') || 'home', +(Q.get('n') || 3), g, Q.get('wx') || 'clear', +(Q.get('bo') || 3), 0, 0]; use(goodSet(c) ? c : null); }
  function prep() {
    if (ready) return; ready = true;
    if (!armed) $('#fire').style.display = $('#paint').style.display = $('#score').style.display = 'none';
    G.wxPick = cfg ? cfg[3] : 'clear'; if (guest && cfg && cfg[3] === 'wind') G.windIs = { x: cfg[5], z: cfg[6] };
    A.setup(cfg ? Math.max(0, A.MAPS.findIndex(m => m.id === cfg[0])) : 0, cfg ? cfg[1] : 3); SLOT = Math.max(0, PB.rolesFor(A.N).indexOf('M'));
    if (!guest && cfg && G.wind) { cfg[5] = r2(G.wind.x); cfg[6] = r2(G.wind.z); }
  }
  const go = () => { prep(); live = true; A.start(SLOT); };
  const title = () => cfg ? GAMES[mode] + ' · ' + A.MAPS[G.map].name + ' · ' + cfg[1] + ' v ' + cfg[1] : 'Play a friend';
  const fld = i => guest ? (i + n()) % (2 * n()) : i;                 // a player's number on this device <-> his number on the field (the same sum both ways)
  const amVip = () => vt === (guest ? 1 : 0), vipFig = () => amVip() ? G.slot : n() + SLOT, zoneZ = () => (vt === 0 ? -1 : 1) * (A.L / 2 - 3);
  const pair = c => Array.isArray(c) && c.length === 2 && c.every(v => Number.isInteger(v) && v >= 0 && v < 2 * n()), nums = (a, k) => Array.isArray(a) && a.length === k && a.every(num);
  // the gold zone, and the gold star over the President's head
  function mark() {
    if (!vip) return; const T3 = A.THREE;
    if (!marks) { const gold = new T3.MeshBasicMaterial({ color: 0xf2b705, side: T3.DoubleSide }), glow = new T3.MeshBasicMaterial({ color: 0xf2b705, transparent: true, opacity: 0.16, side: T3.DoubleSide, depthWrite: false });
      const ring = new T3.Mesh(new T3.RingGeometry(ZONE - 0.35, ZONE, 40), gold); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04;
      const beam = new T3.Mesh(new T3.CylinderGeometry(ZONE, ZONE, 9, 32, 1, true), glow); beam.position.y = 4.5;
      const zone = new T3.Group(); zone.add(ring, beam); const star = new T3.Mesh(new T3.OctahedronGeometry(0.26), gold); A.scene.add(zone, star); marks = { zone, star }; }
    marks.zone.position.set(0, 0, zoneZ());
  }
  // First device only: is the point decided? [winning side, why], or null while it is still on.
  function verdict() {
    if (!vip) return null;
    const X = A.X, N = n(), v = X.ps[vt === 0 ? G.slot : N + SLOT]; if (!v.alive) return [1 - vt, 2];
    const at = vt === 0 ? [H.x, H.z] : foe; if (at && Math.hypot(at[0], at[1] - zoneZ()) < ZONE) return [vt, 1];
    if (!X.ps.some(p => p.alive && p.team !== vt)) return [vt, 3];
    return null;
  }
  const result = r => { G.state = 'over'; G.until = G.now + 3; A.show(r[0] === 2 ? 'LEVEL' : r[0] === (guest ? 1 : 0) ? 'POINT' : 'THEIR POINT', WHY[r[1]] || '', 2600); };
  const goodRes = w => Array.isArray(w) && w.length === 2 && [0, 1, 2].includes(w[0]) && Number.isInteger(w[1]) && !!WHY[w[1]];
  const n = () => A.N, place = f => [r2(f.x), r2(f.z), r2(f.g.rotation.y), f.moving ? 1 : 0];
  const self = () => [r2(H.x), r2(H.z), r2(H.yaw), Math.hypot(H.vx, H.vz) > 1.2 ? 1 : 0];
  // Anything that is not a sensible place on this field is thrown away.
  const good = p => Array.isArray(p) && p.length === 4 && p.every(num) && Math.abs(p[0]) < A.W / 2 + 3 && Math.abs(p[1]) < A.L / 2 + 3;

  function got(d) {
    if (!d || typeof d !== 'object' || !num(d.id) || !num(d.t) || d.id === me) return;
    const now = secs(), want = guest ? 'a' : 'b'; if (d.k !== want) return;
    if (d.to && d.to !== me) { if (guest && d.id !== peer && !live) say('This game already has two players'); return; }
    if (peer && d.id !== peer) { if (now - heard < GONE * 2) return; peer = 0; T.clear(); }      // a stranger to this match, unless the friend has been gone a while
    if (guest && d.g && !goodSet(d.g)) return;
    if (guest && live && cfg && d.g && !same(d.g, cfg)) { location.reload(); return; }          // he picked another match on the same link: start again with it
    if (guest && !ready && Array.isArray(d.p) && d.p.length === 2 * (d.g ? d.g[1] : 3)) { use(d.g || null); prep(); }   // the field first: places are checked against its size
    if (guest ? !(Array.isArray(d.p) && d.p.length === 2 * n() && d.p.every(good) && num(d.r)) : !(d.p == null || good(d.p))) return;
    if (d.t < newest && newest - d.t < 5) return; newest = d.t;                                   // an old message that arrived late
    if (d.id !== peer) gotShot = gotBall = 0;
    peer = d.id; heard = now; seen++; echo = [d.t, now];
    if (Array.isArray(d.e) && d.e.every(num)) { const p = (now - d.e[0] - d.e[1]) * 1000; if (p >= 0 && p < 5000) ping = ping == null ? p : ping * 0.9 + p * 0.1; }
    if (guest) {
      if (vip && d.v !== 0 && d.v !== 1) return; if (vip) vt = d.v;
      if (!live) go();
      if (d.r !== round) { if (round) { if (G.state === 'end') A.start(SLOT); else A.newPoint(); } round = d.r; claims.length = 0; }
      if (armed) {
        if (nums(d.sc, 2)) { G.score[0] = d.sc[1] | 0; G.score[1] = d.sc[0] | 0; } if (num(d.tl)) left = d.tl;
        const X = A.X, live2 = G.state === 'play' || G.state === 'over';
        if (live2 && Array.isArray(d.o)) d.o.slice(0, 20).forEach(c => { if (!pair(c)) return; const w = fld(c[0]), by = fld(c[1]), k = claims.findIndex(q => q[0] === c[0]); if (k >= 0) claims.splice(k, 1);
          if (!X.ps[w].alive) return; if (w === G.slot) A.out(by); else { X.ps[w].alive = false; if (!F[w].dieAt) F[w].dieAt = G.now; } });
        if (G.state === 'play' && Array.isArray(d.sh) && num(d.sh[0])) d.sh.slice(1, 60).forEach((q, k) => { const id = d.sh[0] + k; if (id <= gotShot && gotShot - id < 500 || !nums(q, 7) || !pair([q[0], q[1]])) return; gotShot = id;
          A.onShot({ from: fld(q[0]), to: fld(q[1]), hit: !!q[2], o: q[3], p: q[4], ch: q[5], blk: q[6] }); });
      }
      if (d.s === 1 && G.state === 'count' && G.count < 3 || d.s === 1 && G.state === 'over' && !armed) { G.state = 'play'; G.acc = 0; } else if (d.s === 2 && G.state === 'play') over(d.w);
      else if (armed && d.s === 3 && G.state !== 'end') { if (G.state === 'play') over(d.w); A.end(); }
      T.add(d.t, d.p, now);
    } else {
      if (!live) go(); if (d.p) { foe = d.p; T.add(d.t, [d.p], now); }
      // what the friend's own screen saw: his paint on one of yours, or a computer player's paint on him
      const X = A.X, N = n(), fo = N + SLOT;
      if (armed && X && d.r === round && G.state === 'play' && Array.isArray(d.c)) d.c.slice(0, 8).forEach(c => { if (!pair(c)) return; const w = c[0], by = c[1];
        if (w < N && by === fo) { if (w === G.slot) A.out(by); else PB.tagOut(X, w, by); } else if (w === fo && by < N) PB.tagOut(X, fo, by); });
    }
    if (armed && live && Array.isArray(d.b) && num(d.b[0])) d.b.slice(1, 13).forEach((q, k) => { const id = d.b[0] + k; if (id <= gotBall && gotBall - id < 500 || !nums(q, 6)) return; gotBall = id; if (G.state === 'play') A.netBall(q.slice(0, 3), q.slice(3)); });
  }
  // The point is over. On the first device this is where a Protect the President point is decided.
  function over(w) {
    if (!armed) { G.state = 'over'; G.until = G.now + 1.6; A.show('AGAIN', 'Back to the start', 1400); return; }
    if (guest) { if (goodRes(w)) result(w); else { G.state = 'over'; G.until = G.now + 3; } return; }
    if (vip) res = verdict() || [1 - vt, 4];
    else { const X = A.X, up = t => X.ps.filter(p => p.alive && p.team === t).length, a = up(0), b = up(1); res = X.winner >= 0 ? [X.winner, 5] : a !== b ? [a > b ? 0 : 1, 6] : [2, 7]; }
    if (res[0] < 2) G.score[res[0]]++; result(res);
  }

  if (!guest) prep();
  const net = open(code, { via, host: window.__pvpHost, onMessage: got, onState: s => { up = s === 'on'; refused = s === 'refused'; } });
  window.addEventListener('pagehide', () => net.close());

  function send(now) {
    if (now - sent < 1 / RATE - 0.004) return;
    const m = { k: guest ? 'b' : 'a', id: me, t: Math.round(now * 1000) / 1000 };
    const recent = a => { while (a.length && now - a[0].t > 0.45) a.shift(); return a.length ? [a[0].id].concat(a.map(q => q.d)) : undefined; };
    if (guest) { if (live) { m.p = self(); if (armed) { m.r = round; if (claims.length) m.c = claims.slice(0, 8); m.b = recent(mine); } } else { if (now - hiAt < 0.7) return; hiAt = now; } }
    else { if (!live) return; m.to = peer; m.r = round; m.s = G.state === 'play' ? 1 : G.state === 'over' ? 2 : G.state === 'end' ? 3 : 0; m.p = F.map((f, i) => i === G.slot ? self() : place(f));
      if (armed) { const X = A.X; m.g = cfg; if (vip) m.v = vt; m.sc = [G.score[0], G.score[1]]; m.o = X.outs.map(o => [o.who, o.by]); m.tl = Math.max(0, Math.ceil((X.ticks - X.t) * A.TICK)); if (res && G.state !== 'play') m.w = res; m.sh = recent(sent3); m.b = recent(mine); } }
    const key = JSON.stringify([m.p, m.r, m.s, m.o, m.c, m.sh, m.b]); if (key === last && now - lastAt < 0.5) return;       // nobody moved: twice a second is enough
    if (echo) m.e = [echo[0], Math.round((now - echo[1]) * 1000) / 1000];
    sent = now; last = key; lastAt = now; net.send(m);
  }

  return {
    guest,
    // a new point: nobody shoots in step 1, and the other side has a person in it too
    point(X) {
      if (guest) { const N = n(); X.ps = X.ps.slice(N).concat(X.ps.slice(0, N)); mark(); return; }   // your own three first, though they start at the far end
      round++; if (!armed) X.rt.quiet = 1; X.rt.sk[1] = X.rt.sk[0]; const o = X.ps[n() + SLOT]; o.you = o.free = true; foe = null;
      res = null; sent3.length = 0; if (vip) { vt = round % 2 ? 0 : 1; mark(); }
    },
    get armed() { return armed; },
    get need() { return cfg ? (cfg[4] + 1) / 2 : 2; },
    get title() { return title(); },
    // First device: the point also ends the moment the President is tagged or reaches the zone.
    done() { return vip && !guest && !!verdict(); },
    // A computer player fired (first device): the friend's device flies the same ball.
    shot(s) { if (armed && !guest) sent3.push({ id: ++shotId, t: secs(), d: [s.from, s.to, s.hit ? 1 : 0, r2(s.o || 0), r2(s.p || 0), r2(s.ch || 0), s.blk ? 1 : 0] }); },
    // You fired: the other device draws the ball. It is judged here.
    fired(b) { if (armed) mine.push({ id: ++ballId, t: secs(), d: [b.pos.x, b.pos.y, b.pos.z, b.vel.x, b.vel.y, b.vel.z].map(r2) }); },
    // This screen saw paint land on someone. The friend's device tells the first device, again and again until it answers.
    hit(who, by) { if (armed && guest && !claims.some(c => c[0] === fld(who))) claims.push([fld(who), fld(by)]); },
    radar(g, sx, sz, k) { if (!vip) return; g.strokeStyle = '#f2b705'; g.lineWidth = 1.6; g.beginPath(); g.arc(sx(0), sz(zoneZ()), Math.max(3, ZONE * k), 0, 6.3); g.stroke();
      const i = vipFig(), f = F[i]; if (i !== G.slot && A.X.ps[i].alive && (f.spot || G.now - (f.spotAt == null ? -9 : f.spotAt) < 1.5)) { g.beginPath(); g.arc(sx(f.x), sz(f.z), 6.5, 0, 6.3); g.stroke(); } },
    // one engine tick. The friend's device does not run the engine: it only notes where everyone is. Returns true when that is all.
    tick(X) {
      const put = (p, x, z, mv) => { p.x = Math.max(0.02, Math.min(0.98, x / A.W + 0.5)); p.y = Math.max(0.02, Math.min(0.98, z / A.L + 0.5)); p.moving = mv; };
      if (guest) { X.ps.forEach((p, i) => { if (i === G.slot) put(p, H.x, H.z, Math.hypot(H.vx, H.vz) > 1.2); else put(p, F[i].x, F[i].z, F[i].moving); }); return true; }
      if (foe) put(X.ps[n() + SLOT], foe[0], foe[1], !!foe[3]);
      return false;
    },
    over,
    // Draw figure i where the other device says he is. Returns false for the players this device moves itself.
    fig(i, f) {
      const N = n(); if (!guest && i !== N + SLOT) return false;
      if (armed && f.dieAt && G.now >= f.dieAt) return false;                                          // out: the game itself shows him going down
      const q = T.at(guest ? (i + N) % (2 * N) : 0, secs()); if (!q) return true;
      f.x = q.x; f.z = q.z; f.moving = q.mv; f.lean = 0;
      f.g.position.set(q.x, q.mv ? Math.abs(Math.sin(G.now * 11 + i)) * 0.07 : 0, q.z); f.g.rotation.set(0, q.yaw, 0); return true;
    },
    frame() {
      const now = secs(), quiet = now - heard; send(now);
      say(!up ? (refused ? 'The connection was refused. Trying again' : 'Connecting') : !live ? (told === 'This game already has two players' ? told : guest ? 'Waiting for your friend to open the field' : 'Waiting for your friend') : quiet > GONE ? 'Your friend dropped out. Waiting' : '');
      if (armed && live) { const on = G.state === 'play' || G.state === 'count', t = (!on ? '' : vip ? (amVip() ? 'YOU ARE THE PRESIDENT · REACH THE GOLD ZONE' : 'TAG THE PRESIDENT') : G.state === 'count' ? 'TEAM DEATH MATCH · BEST OF ' + cfg[4] : '') + (G.state === 'play' ? (vip ? ' · ' : '') + Math.floor((guest ? left : Math.max(0, Math.ceil((A.X.ticks - A.X.t) * A.TICK))) / 60) + ':' + String((guest ? left : Math.max(0, Math.ceil((A.X.ticks - A.X.t) * A.TICK))) % 60).padStart(2, '0') : '');
        if (chip.textContent !== t) chip.textContent = t; chip.hidden = !t || !wait.hidden;
        if (marks) { const i = vipFig(), f = F[i], show = i !== G.slot && on && !f.dead && !(f.dieAt && G.now >= f.dieAt); marks.star.visible = show; marks.zone.visible = on; if (show) { marks.star.position.set(f.x, 2.45 + Math.sin(G.now * 3) * 0.06, f.z); marks.star.rotation.y = G.now * 2; } } }
      const l = ping != null && live && quiet < GONE ? Math.round(ping) + ' ms' : ''; if (lag.textContent !== l) lag.textContent = l;
    },
    get stats() { return { live, round, seen, ping, up, peer, told, vip, mode, cfg, vt, amVip: amVip(), zoneZ: vip ? zoneZ() : 0, claims: claims.length }; }
  };
}
