/* Live PvP: two people on one field, 3 a side, no link to the manager. Two games:
     plain (step 1)   seeing each other move. No shooting, no score.
     vip=1            Protect the President. One person is the President, fully armed, with two computer bodyguards.
                      He wins the point by reaching the gold zone at the far end, or when the ambush is wiped out.
                      The other person leads the ambush and wins by tagging him, or when time runs out. They swap
                      every point; first to two. Whoever made the link picks the game; the friend's device is told.
   Paint: a ball is judged on the screen of whoever fired it (a computer player's ball at a person: on that person's
   screen), then the first device has the last word and tells both who is out. arena.js loads this only when the address says pvp=1; pvp.html makes the link and holds the parent gate.
   The one who made the link (s=a) runs the field: his device moves the four computer players. Both send where they
   stand. The friend (s=b) draws everybody exactly where the first device drew them. Each player is number 0 to N-1 on
   his own device, so the friend's numbers are turned round: his 0, 1, 2 are the field's 3, 4, 5. */
import { open, goodCode, RATE } from './net.js?v=1798819242';

const ZONE = 2.6, WHY = ['', 'President is safe', 'President tagged', 'Ambush wiped out', 'Out of time', 'Everyone tagged', 'Flag brought home', 'Holding the flag', 'More players left', 'Time is up'];

const LATE = 0.15;                     // everyone else is drawn this many seconds in the past, so there is always a next place to move to
const GONE = 2.5;                      // seconds of silence before the screen says so
const STALE = 0.6;                     // seconds of silence before nobody can tag him: where he is drawn is where he was, not where he is
const GAMES = ['vip', 'dm', 'ctf'], SIZES = [3, 5, 7, 10];      // Protect the President, Death match, Capture the flag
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
  const { G, H, F } = A, PB = window.PB, $ = s => document.querySelector(s), home = Q.get('lobby') === '1' ? 'index.html' : 'pvp.html' + (via ? '?via=local' : '') + (guest ? '#' + code : '');      // lobby: both came from the game (live.js), so Leave goes back to it
  let ok = false; try { ok = sessionStorage.getItem('paintball-pvp-ok') === '1'; } catch (e) { /* no storage: ask again */ }
  if (!goodCode(code) || !ok) { location.replace(goodCode(code) ? 'pvp.html' + (via ? '?via=local' : '') + '#' + code : 'pvp.html'); return null; }   // nobody walks round the parent gate

  // a name for this window that lasts through a reload, so a friend who reloads is let back in
  const idKey = 'paintball-pvp-id-' + (guest ? 'b' : 'a'); let me = 0; try { me = +sessionStorage.getItem(idKey) || 0; } catch (e) { /* new each time */ }
  if (!me) { me = 1 + Math.floor(Math.random() * 1e9); try { sessionStorage.setItem(idKey, String(me)); } catch (e) { /* new each time */ } }

  const T = track(); let game = guest ? '' : GAMES.includes(Q.get('game')) ? Q.get('game') : Q.get('vip') === '1' ? 'vip' : '', size = guest ? 3 : SIZES.includes(+Q.get('n')) ? +Q.get('n') : 3, SL = 1;      // SL: you both play Mid
  let vip = !!game, vt = 0,      // vip: paint is live, whatever the game
     res = null, left = 0, newest = 0, shotId = 0, ballId = 0, gotShot = 0, gotBall = 0, flagSeen = 0, marks = null; const sent3 = [], mine = [], claims = [];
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

  const go = () => { live = true; if (!vip) $('#fire').style.display = $('#paint').style.display = $('#score').style.display = 'none'; G.wxPick = 'clear'; G.mode = game === 'ctf' ? 'ctf2' : null; SL = Math.max(0, PB.rolesFor(size).indexOf('M')); A.setup(0, size); A.start(SL); };
  const pres = () => game === 'vip';
  const fld = i => guest ? (i + n()) % (2 * n()) : i;                 // a player's number on this device <-> his number on the field (the same sum both ways)
  const amVip = () => pres() && vt === (guest ? 1 : 0), vipFig = () => amVip() ? G.slot : n() + SL, zoneZ = () => (vt === 0 ? -1 : 1) * (A.L / 2 - 3);
  const pair = c => Array.isArray(c) && c.length === 2 && c.every(v => Number.isInteger(v) && v >= 0 && v < 2 * n()), nums = (a, k) => Array.isArray(a) && a.length === k && a.every(num);
  // the gold zone, and the gold star over the President's head
  function mark() {
    if (!pres()) return; const T3 = A.THREE;
    if (!marks) { const gold = new T3.MeshBasicMaterial({ color: 0xf2b705, side: T3.DoubleSide }), glow = new T3.MeshBasicMaterial({ color: 0xf2b705, transparent: true, opacity: 0.16, side: T3.DoubleSide, depthWrite: false });
      const ring = new T3.Mesh(new T3.RingGeometry(ZONE - 0.35, ZONE, 40), gold); ring.rotation.x = -Math.PI / 2; ring.position.y = 0.04;
      const beam = new T3.Mesh(new T3.CylinderGeometry(ZONE, ZONE, 9, 32, 1, true), glow); beam.position.y = 4.5;
      const zone = new T3.Group(); zone.add(ring, beam); const star = new T3.Mesh(new T3.OctahedronGeometry(0.26), gold); A.scene.add(zone, star); marks = { zone, star }; }
    marks.zone.position.set(0, 0, zoneZ());
  }
  // First device only: is the point decided? [winning side, why], or null while it is still on.
  function verdict() {
    const X = A.X, N = n();
    if (!pres()) { const c = t => X.ps.filter(p => p.alive && p.team === t).length, a = c(0), b = c(1), has = t => !!X.fl && X.fl.f.some(f => f.by >= 0 && X.ps[f.by].team === t);
      if (X.winner >= 0 && X.reason === 'flag') return [X.winner, 6]; if (!a || !b) return [a ? 0 : 1, 5]; if (X.t < X.ticks) return null;
      return has(0) !== has(1) ? [has(0) ? 0 : 1, 7] : a !== b ? [a > b ? 0 : 1, 8] : [2, 9]; }      // dead even: nobody scores, play it again
    const v = X.ps[vt === 0 ? G.slot : N + SL]; if (!v.alive) return [1 - vt, 2];
    const at = vt === 0 ? [H.x, H.z] : foe; if (at && Math.hypot(at[0], at[1] - zoneZ()) < ZONE) return [vt, 1];
    if (!X.ps.some(p => p.alive && p.team !== vt)) return [vt, 3];
    return null;
  }
  const result = r => { G.state = 'over'; G.until = G.now + 3; A.show(r[0] === 2 ? 'DRAW' : r[0] === (guest ? 1 : 0) ? 'POINT' : 'THEIR POINT', WHY[r[1]] || '', 2600); };
  const n = () => A.N, place = f => [r2(f.x), r2(f.z), r2(f.g.rotation.y), f.moving ? 1 : 0];
  const self = () => [r2(H.x), r2(H.z), r2(H.yaw), Math.hypot(H.vx, H.vz) > 1.2 ? 1 : 0];
  // Anything that is not a sensible place on this field is thrown away.
  const good = p => Array.isArray(p) && p.length === 4 && p.every(num) && Math.abs(p[0]) < (live ? A.W / 2 + 3 : 80) && Math.abs(p[1]) < (live ? A.L / 2 + 3 : 80);      // before the match starts this device does not know how big the field is

  // Somebody has to run the field. If everyone came in by the link (the one who made it opened his own link too), one of
  // them takes over: the lower number after 2.5 seconds, or anyone after 8 in case the other cannot. If two are running it,
  // the one the friend is not playing with steps down.
  let rival = 0, rivalAt = 0, boss = false, moved = false;
  const swap = s => { if (moved) return; moved = true; net.close(); location.replace('arena.html?pvp=1' + (s === 'a' ? '&game=' + (game || 'dm') + '&n=' + size : '') + (Q.get('lobby') === '1' ? '&lobby=1' : '') + (via ? '&via=local' : '') + '&s=' + s + '#' + code); };
  function sameSide(d, now) {
    if (guest) { if (boss || live) return; if (rival !== d.id) { rival = d.id; rivalAt = now; } const t = now - rivalAt; if (t > 8 || t > 2.5 && me < d.id) swap('a'); }
    else if (d.to && now - heard > GONE) swap('b');
  }
  function got(d) {
    if (moved || !d || typeof d !== 'object' || !num(d.id) || !num(d.t) || d.id === me) return;
    const now = secs(), want = guest ? 'a' : 'b'; if (d.k !== want) { if (d.k === (guest ? 'b' : 'a')) sameSide(d, now); return; }
    if (guest) boss = true;
    if (d.to && d.to !== me) { if (guest && d.id !== peer && !live) say('This game already has two players'); return; }
    if (peer && d.id !== peer) { if (now - heard < GONE * 2) return; peer = 0; T.clear(); }      // a stranger to this match, unless the friend has been gone a while
    if (guest ? !(Array.isArray(d.p) && d.p.length === 2 * (live ? n() : SIZES.includes(d.n) ? d.n : 3) && d.p.every(good) && num(d.r)) : !(d.p == null || good(d.p))) return;
    if (d.t < newest && newest - d.t < 5) return; newest = d.t;                                   // an old message that arrived late
    if (d.id !== peer) gotShot = gotBall = 0;
    peer = d.id; heard = now; seen++; echo = [d.t, now];
    if (Array.isArray(d.e) && d.e.every(num)) { const p = (now - d.e[0] - d.e[1]) * 1000; if (p >= 0 && p < 5000) ping = ping == null ? p : ping * 0.9 + p * 0.1; }
    if (guest) {
      const gm = d.v === 0 || d.v === 1 ? 'vip' : d.v === 2 ? 'dm' : d.v === 3 ? 'ctf' : ''; if (!live) { game = gm; vip = !!gm; size = SIZES.includes(d.n) ? d.n : 3; } if (gm !== game) return; if (pres()) vt = d.v;
      if (!live) go();
      if (d.r !== round) { if (round) { if (G.state === 'end') A.start(SL); else A.newPoint(); } round = d.r; claims.length = 0; flagSeen = 0; }
      if (vip) {
        if (nums(d.sc, 2)) { G.score[0] = d.sc[1] | 0; G.score[1] = d.sc[0] | 0; } if (num(d.tl)) left = d.tl;
        const X = A.X, live2 = G.state === 'play' || G.state === 'over';
        if (live2 && Array.isArray(d.o)) lastOuts = d.o.slice(0, 2 * n()).filter(pair);
        if (live2 && Array.isArray(d.o)) d.o.slice(0, 2 * n()).forEach(c => { if (!pair(c)) return; const w = fld(c[0]), by = fld(c[1]), k = claims.findIndex(q => q[0] === c[0]); if (k >= 0) claims.splice(k, 1);
          if (!X.ps[w].alive) return; if (w === G.slot) A.out(by); else { X.ps[w].alive = false; if (!F[w].dieAt) F[w].dieAt = G.now; } });
        if (G.state === 'play' && Array.isArray(d.sh) && num(d.sh[0])) d.sh.slice(1, 60).forEach((q, k) => { const id = d.sh[0] + k; if (id <= gotShot && gotShot - id < 500 || !nums(q, 7) || !pair([q[0], q[1]])) return; gotShot = id;
          A.onShot({ from: fld(q[0]), to: fld(q[1]), hit: !!q[2], o: q[3], p: q[4], ch: q[5], blk: q[6] }); });
      }
      const FL = A.X && A.X.fl, N = n();      // the flags: where they are, who has them, and what just happened
      if (FL && Array.isArray(d.f) && d.f.length === 2) d.f.forEach((q, k) => { if (!nums(q, 4)) return; const f = FL.f[1 - k]; f.x = q[0]; f.y = q[1]; f.by = Number.isInteger(q[2]) && q[2] >= 0 && q[2] < 2 * N ? fld(q[2]) : -1; f.home = !!q[3]; });
      if (FL && Array.isArray(d.fe) && num(d.fe[0])) d.fe.slice(1, 7).forEach((q, k) => { if (!Array.isArray(q) || d.fe[0] + k < flagSeen) return; flagSeen = d.fe[0] + k + 1; const w = q[2]; FL.log.push({ k: String(q[0]), f: 1 - q[1], who: Number.isInteger(w) && w >= 0 && w < 2 * N ? fld(w) : -1 }); });
      if (d.s === 1 && G.state === 'count' && G.count < 3 || d.s === 1 && G.state === 'over' && !vip) { G.state = 'play'; G.acc = 0; } else if (d.s === 2 && G.state === 'play') over(d.w);
      else if (vip && d.s === 3 && G.state !== 'end') { if (G.state === 'play') over(d.w); A.end(); }
      T.add(d.t, d.p, now);
    } else {
      if (!live) go(); if (d.p) { foe = d.p; T.add(d.t, [d.p], now); }
      // what the friend's own screen saw: his paint on one of yours, or a computer player's paint on him
      const X = A.X, N = n(), fo = N + SL;
      if (vip && X && d.r === round && G.state === 'play' && Array.isArray(d.c)) d.c.slice(0, 8).forEach(c => { if (!pair(c)) return; const w = c[0], by = c[1];
        if (w < N && by === fo) { if (w === G.slot) A.out(by); else PB.tagOut(X, w, by); } else if (w === fo && by < N) PB.tagOut(X, fo, by); });
    }
    if (vip && live && Array.isArray(d.b) && num(d.b[0])) d.b.slice(1, 13).forEach((q, k) => { const id = d.b[0] + k; if (id <= gotBall && gotBall - id < 500 || !nums(q, 6)) return; gotBall = id; if (G.state === 'play') A.netBall(q.slice(0, 3), q.slice(3)); });
  }
  /* Your own record (1/1/27): after each point that counts, a line for the manager to add up: your tags, whether you were out,
     and the match once somebody has two points. It goes in a box of its own, never in the save. The first device's list of
     who is out is the one both use. */
  let lastOuts = [];
  function tally() {
    const N = n(), o = guest ? lastOuts.map(c => [fld(c[0]), fld(c[1])]) : A.X.outs.map(c => [c.who, c.by]), done = Math.max(G.score[0], G.score[1]) >= 2;
    try { const K = 'paintball-you-pvp', q = JSON.parse(localStorage.getItem(K) || '[]'), L = Array.isArray(q) ? q.slice(-80) : [];
      L.push({ s: +localStorage.getItem('paintball-manager-slot') || 1, tags: o.filter(c => c[1] === G.slot && c[0] >= N).length, out: o.some(c => c[0] === G.slot) ? 1 : 0, end: done ? 1 : 0, won: done && G.score[0] > G.score[1] ? 1 : 0 });
      localStorage.setItem(K, JSON.stringify(L)); } catch (e) { /* no storage: the match still plays */ }
  }
  // The point is over. On the first device this is where a Protect the President point is decided.
  function over(w) {
    if (!vip) { G.state = 'over'; G.until = G.now + 1.6; A.show('AGAIN', 'Back to the start', 1400); return; }
    if (guest) { tally(); if (pair(w)) result(w); else { G.state = 'over'; G.until = G.now + 3; } return; }
    res = verdict() || (pres() ? [1 - vt, 4] : [2, 9]); if (res[0] < 2) G.score[res[0]]++; tally(); result(res);
  }

  const net = open(code, { via, host: window.__pvpHost, onMessage: got, onState: s => { up = s === 'on'; refused = s === 'refused'; } });
  window.addEventListener('pagehide', () => net.close());
  // Came from the game's Players list: stay online there, shown as in a match.
  if (Q.get('lobby') === '1') { let key = ''; try { key = sessionStorage.getItem('paintball-live-as') || ''; } catch (e) { /* not shown */ } if (key) { const s = document.createElement('script'); s.src = 'live.js' + new URL(import.meta.url).search; s.onload = () => window.PBLive.inMatch(key); document.head.append(s); } }

  function send(now) {
    if (now - sent < 1 / RATE - 0.004) return;
    const m = { k: guest ? 'b' : 'a', id: me, t: Math.round(now * 1000) / 1000 };
    const recent = a => { while (a.length && now - a[0].t > 0.45) a.shift(); return a.length ? [a[0].id].concat(a.map(q => q.d)) : undefined; };
    if (guest) { if (live) { m.to = peer; m.p = self(); if (vip) { m.r = round; if (claims.length) m.c = claims.slice(0, 8); m.b = recent(mine); } } else { if (now - hiAt < 0.7) return; hiAt = now; } }
    else { if (!live) return; m.to = peer; m.r = round; m.s = G.state === 'play' ? 1 : G.state === 'over' ? 2 : G.state === 'end' ? 3 : 0; m.p = F.map((f, i) => i === G.slot ? self() : place(f));
      if (vip) { const X = A.X; m.v = pres() ? vt : game === 'dm' ? 2 : 3; m.n = n(); if (X.fl) { m.f = X.fl.f.map(f => { const h = f.by >= 0 ? X.ps[f.by] : f; return [Math.round(h.x * 1000) / 1000, Math.round(h.y * 1000) / 1000, f.by, f.home ? 1 : 0]; }); const L = X.fl.log, i = Math.max(0, L.length - 6); m.fe = [i].concat(L.slice(i).map(e => [e.k, e.f, e.who])); } m.sc = [G.score[0], G.score[1]]; m.o = X.outs.map(o => [o.who, o.by]); m.tl = Math.max(0, Math.ceil((X.ticks - X.t) * A.TICK)); if (res && G.state !== 'play') m.w = res; m.sh = recent(sent3); m.b = recent(mine); } }
    const key = JSON.stringify([m.p, m.r, m.s, m.o, m.c, m.sh, m.b, m.f, m.fe]); if (key === last && now - lastAt < 0.25) return;      // nobody moved: four times a second, so silence means trouble
    if (echo) m.e = [echo[0], Math.round((now - echo[1]) * 1000) / 1000];
    sent = now; last = key; lastAt = now; net.send(m);
  }

  return {
    guest,
    // a new point: nobody shoots in step 1, and the other side has a person in it too
    point(X) {
      if (guest) { const N = n(); X.ps = X.ps.slice(N).concat(X.ps.slice(0, N)); if (X.fl) { X.fl.base.reverse(); X.fl.f.reverse(); X.fl.f.forEach(f => { f.team = 1 - f.team; }); } mark(); return; }   // your own three first, though they start at the far end
      round++; if (!vip) X.rt.quiet = 1; X.rt.sk[1] = X.rt.sk[0]; const o = X.ps[n() + SL]; o.you = o.free = true; foe = null;
      if (vip) { vt = round % 2 ? 0 : 1; res = null; sent3.length = 0; mark(); }
    },
    // The other person's line has gone quiet: he is hidden and paint goes through him until he is heard again.
    stale(i) { return i === n() + SL && secs() - heard > STALE; },
    get armed() { return vip; },
    // First device: the point also ends the moment the President is tagged or reaches the zone.
    done() { return vip && !guest && !!verdict(); },
    // A computer player fired (first device): the friend's device flies the same ball.
    shot(s) { if (vip && !guest) sent3.push({ id: ++shotId, t: secs(), d: [s.from, s.to, s.hit ? 1 : 0, r2(s.o || 0), r2(s.p || 0), r2(s.ch || 0), s.blk ? 1 : 0] }); },
    // You fired: the other device draws the ball. It is judged here.
    fired(b) { if (vip) mine.push({ id: ++ballId, t: secs(), d: [b.pos.x, b.pos.y, b.pos.z, b.vel.x, b.vel.y, b.vel.z].map(r2) }); },
    // This screen saw paint land on someone. The friend's device tells the first device, again and again until it answers.
    hit(who, by) { if (vip && guest && !claims.some(c => c[0] === fld(who))) claims.push([fld(who), fld(by)]); },
    radar(g, sx, sz, k) { if (!pres()) return; g.strokeStyle = '#f2b705'; g.lineWidth = 1.6; g.beginPath(); g.arc(sx(0), sz(zoneZ()), Math.max(3, ZONE * k), 0, 6.3); g.stroke();
      const i = vipFig(), f = F[i]; if (i !== G.slot && A.X.ps[i].alive && (f.spot || G.now - (f.spotAt == null ? -9 : f.spotAt) < 1.5)) { g.beginPath(); g.arc(sx(f.x), sz(f.z), 6.5, 0, 6.3); g.stroke(); } },
    // one engine tick. The friend's device does not run the engine: it only notes where everyone is. Returns true when that is all.
    tick(X) {
      const put = (p, x, z, mv) => { p.x = Math.max(0.02, Math.min(0.98, x / A.W + 0.5)); p.y = Math.max(0.02, Math.min(0.98, z / A.L + 0.5)); p.moving = mv; };
      if (guest) { X.ps.forEach((p, i) => { if (i === G.slot) put(p, H.x, H.z, Math.hypot(H.vx, H.vz) > 1.2); else put(p, F[i].x, F[i].z, F[i].moving); }); return true; }
      if (foe) put(X.ps[n() + SL], foe[0], foe[1], !!foe[3]);
      return false;
    },
    over,
    // Draw figure i where the other device says he is. Returns false for the players this device moves itself.
    fig(i, f) {
      const N = n(); if (!guest && i !== N + SL) return false;
      if (vip && f.dieAt && G.now >= f.dieAt) return false;                                          // out: the game itself shows him going down
      if (i === N + SL) f.g.visible = secs() - heard <= STALE;
      const q = T.at(guest ? (i + N) % (2 * N) : 0, secs()); if (!q) return true;
      f.x = q.x; f.z = q.z; f.moving = q.mv; f.lean = 0;
      f.g.position.set(q.x, q.mv ? Math.abs(Math.sin(G.now * 11 + i)) * 0.07 : 0, q.z); f.g.rotation.set(0, q.yaw, 0); return true;
    },
    frame() {
      const now = secs(), quiet = now - heard; send(now);
      say(!up ? (refused ? 'The connection was refused. Trying again' : 'Connecting') : !live ? (told === 'This game already has two players' ? told : 'Waiting for your friend') : quiet > GONE ? 'Your friend dropped out. Waiting' : quiet > STALE ? 'Your friend is lagging' : '');
      if (vip && live) { const on = G.state === 'play' || G.state === 'count', t = (on ? (game === 'dm' ? 'TAG THEM ALL' : game === 'ctf' ? '' : amVip() ? 'YOU ARE THE PRESIDENT · REACH THE GOLD ZONE' : 'TAG THE PRESIDENT') : '') + (G.state === 'play' ? ' · ' + Math.floor((guest ? left : Math.max(0, Math.ceil((A.X.ticks - A.X.t) * A.TICK))) / 60) + ':' + String((guest ? left : Math.max(0, Math.ceil((A.X.ticks - A.X.t) * A.TICK))) % 60).padStart(2, '0') : '');
        const t2 = game === 'ctf' ? t.replace(' · ', '') : t; if (game === 'ctf') chip.style.top = 'calc(max(8px,env(safe-area-inset-top)) + 88px)';      // the flag line says what to do; this is only the clock
        if (chip.textContent !== t2) chip.textContent = t2; chip.hidden = !t2 || !wait.hidden;
        if (marks) { const i = vipFig(), f = F[i], show = i !== G.slot && on && !f.dead && !(f.dieAt && G.now >= f.dieAt); marks.star.visible = show; marks.zone.visible = on; if (show) { marks.star.position.set(f.x, 2.45 + Math.sin(G.now * 3) * 0.06, f.z); marks.star.rotation.y = G.now * 2; } } }
      const l = ping != null && live && quiet < GONE ? Math.round(ping) + ' ms' : ''; if (lag.textContent !== l) lag.textContent = l;
    },
    get stats() { return { live, round, seen, ping, up, peer, told, vip, vt, amVip: amVip(), zoneZ: pres() ? zoneZ() : 0, game, size, claims: claims.length }; }
  };
}
