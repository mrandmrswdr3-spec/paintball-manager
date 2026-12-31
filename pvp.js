/* Live PvP, step 1: two people on one field, 3 a side, seeing each other move. No shooting, no score, no link to the
   manager. arena.js loads this only when the address says pvp=1; pvp.html makes the link and holds the parent gate.
   The one who made the link (s=a) runs the field: his device moves the four computer players. Both send where they
   stand. The friend (s=b) draws everybody exactly where the first device drew them. Each player is number 0 to N-1 on
   his own device, so the friend's numbers are turned round: his 0, 1, 2 are the field's 3, 4, 5. */
import { open, goodCode, RATE } from './net.js?v=1798727084';

const LATE = 0.15;                     // everyone else is drawn this many seconds in the past, so there is always a next place to move to
const GONE = 2.5;                      // seconds of silence before the screen says so
const SLOT = 1;                        // you both play Mid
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
  const { G, H, F } = A, $ = s => document.querySelector(s), home = 'pvp.html' + (via ? '?via=local' : '') + (guest ? '#' + code : '');
  let ok = false; try { ok = sessionStorage.getItem('paintball-pvp-ok') === '1'; } catch (e) { /* no storage: ask again */ }
  if (!goodCode(code) || !ok) { location.replace(goodCode(code) ? 'pvp.html' + (via ? '?via=local' : '') + '#' + code : 'pvp.html'); return null; }   // nobody walks round the parent gate

  // a name for this window that lasts through a reload, so a friend who reloads is let back in
  const idKey = 'paintball-pvp-id-' + (guest ? 'b' : 'a'); let me = 0; try { me = +sessionStorage.getItem(idKey) || 0; } catch (e) { /* new each time */ }
  if (!me) { me = 1 + Math.floor(Math.random() * 1e9); try { sessionStorage.setItem(idKey, String(me)); } catch (e) { /* new each time */ } }

  const T = track(); let peer = 0, heard = -99, live = false, round = 0, seen = 0, up = false, refused = false, sent = 0, last = '', lastAt = 0, hiAt = 0, echo = null, ping = null, foe = null, told = '';
  const wait = document.createElement('div'); wait.className = 'hud'; wait.id = 'pvpwait';
  wait.style.cssText = 'left:50%;top:64px;transform:translateX(-50%);background:var(--ink);border:3px solid #fff;border-radius:10px;padding:8px 14px;font:400 16px/1.2 "Bungee","Arial Black",sans-serif;text-align:center;max-width:92vw;z-index:4';
  const lag = document.createElement('div'); lag.className = 'hud'; lag.style.cssText = 'left:max(10px,env(safe-area-inset-left));top:62px;font:700 14px/1 "Barlow Condensed",sans-serif;opacity:.8';
  document.body.append(wait, lag);
  const say = t => { if (t !== told) { told = t; wait.textContent = t; wait.hidden = !t; } };
  $('#menu').hidden = true; $('#fire').style.display = $('#paint').style.display = $('#score').style.display = 'none'; $('#quit').href = home; $('#quit').setAttribute('aria-label', 'Leave');

  const go = () => { live = true; G.wxPick = 'clear'; A.setup(0, 3); A.start(SLOT); };
  const n = () => A.N, place = f => [r2(f.x), r2(f.z), r2(f.g.rotation.y), f.moving ? 1 : 0];
  const self = () => [r2(H.x), r2(H.z), r2(H.yaw), Math.hypot(H.vx, H.vz) > 1.2 ? 1 : 0];
  // Anything that is not a sensible place on this field is thrown away.
  const good = p => Array.isArray(p) && p.length === 4 && p.every(num) && Math.abs(p[0]) < A.W / 2 + 3 && Math.abs(p[1]) < A.L / 2 + 3;

  function got(d) {
    if (!d || typeof d !== 'object' || !num(d.id) || !num(d.t) || d.id === me) return;
    const now = secs(), want = guest ? 'a' : 'b'; if (d.k !== want) return;
    if (d.to && d.to !== me) { if (guest && d.id !== peer && !live) say('This game already has two players'); return; }
    if (peer && d.id !== peer) { if (now - heard < GONE * 2) return; peer = 0; T.clear(); }      // a stranger to this match, unless the friend has been gone a while
    if (guest ? !(Array.isArray(d.p) && d.p.length === 6 && d.p.every(good) && num(d.r)) : !(d.p == null || good(d.p))) return;
    peer = d.id; heard = now; seen++; echo = [d.t, now];
    if (Array.isArray(d.e) && d.e.every(num)) { const p = (now - d.e[0] - d.e[1]) * 1000; if (p >= 0 && p < 5000) ping = ping == null ? p : ping * 0.9 + p * 0.1; }
    if (guest) {
      if (!live) go();
      if (d.r !== round) { if (round) A.newPoint(); round = d.r; }
      if (d.s === 1 && G.state === 'count' && G.count < 3 || d.s === 1 && G.state === 'over') { G.state = 'play'; G.acc = 0; } else if (d.s === 2 && G.state === 'play') over();
      T.add(d.t, d.p, now);
    } else { if (!live) go(); if (d.p) { foe = d.p; T.add(d.t, [d.p], now); } }
  }
  function over() { G.state = 'over'; G.until = G.now + 1.6; A.show('AGAIN', 'Back to the start', 1400); }

  const net = open(code, { via, host: window.__pvpHost, onMessage: got, onState: s => { up = s === 'on'; refused = s === 'refused'; } });
  window.addEventListener('pagehide', () => net.close());

  function send(now) {
    if (now - sent < 1 / RATE - 0.004) return;
    const m = { k: guest ? 'b' : 'a', id: me, t: Math.round(now * 1000) / 1000 };
    if (guest) { if (live) m.p = self(); else { if (now - hiAt < 0.7) return; hiAt = now; } }
    else { if (!live) return; m.to = peer; m.r = round; m.s = G.state === 'play' ? 1 : G.state === 'over' ? 2 : 0; m.p = F.map((f, i) => i === G.slot ? self() : place(f)); }
    const key = JSON.stringify([m.p, m.r, m.s]); if (key === last && now - lastAt < 0.5) return;       // nobody moved: twice a second is enough
    if (echo) m.e = [echo[0], Math.round((now - echo[1]) * 1000) / 1000];
    sent = now; last = key; lastAt = now; net.send(m);
  }

  return {
    guest,
    // a new point: nobody shoots in step 1, and the other side has a person in it too
    point(X) {
      if (guest) { const N = n(); X.ps = X.ps.slice(N).concat(X.ps.slice(0, N)); return; }           // your own three first, though they start at the far end
      round++; X.rt.quiet = 1; X.rt.sk[1] = X.rt.sk[0]; const o = X.ps[n() + SLOT]; o.you = o.free = true; foe = null;
    },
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
      const q = T.at(guest ? (i + N) % (2 * N) : 0, secs()); if (!q) return true;
      f.x = q.x; f.z = q.z; f.moving = q.mv; f.lean = 0;
      f.g.position.set(q.x, q.mv ? Math.abs(Math.sin(G.now * 11 + i)) * 0.07 : 0, q.z); f.g.rotation.set(0, q.yaw, 0); return true;
    },
    frame() {
      const now = secs(), quiet = now - heard; send(now);
      say(!up ? (refused ? 'The connection was refused. Trying again' : 'Connecting') : !live ? (told === 'This game already has two players' ? told : guest ? 'Waiting for your friend to open the field' : 'Waiting for your friend') : quiet > GONE ? 'Your friend dropped out. Waiting' : '');
      const l = ping != null && live && quiet < GONE ? Math.round(ping) + ' ms' : ''; if (lag.textContent !== l) lag.textContent = l;
    },
    get stats() { return { live, round, seen, ping, up, peer, told }; }
  };
}
