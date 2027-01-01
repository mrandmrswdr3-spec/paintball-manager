// Live PvP, step 1: two copies of the real 3D match (arena.js + pvp.js + net.js), each in its own thread with its own page,
// joined by a private link. Drives both players and checks that each side sees the other where he really is.
//   node pvptest.js        both ways of connecting: two windows of one browser, and the internet way through a stand-in
//                          server that speaks Supabase Realtime's message format (it does not touch the real one)
// There is no picture here: drawing is stubbed out. Looking at it in real browsers is a separate check.
const { Worker, isMainThread, parentPort, workerData } = require('worker_threads'), fs = require('fs'), path = require('path'), { pathToFileURL } = require('url');
const ROOT = [path.join(__dirname, '..'), __dirname, '/home/claude/paintball-manager'].find(d => fs.existsSync(path.join(d, 'vendor')) && fs.existsSync(path.join(d, 'pvp.js')));
const CODE = 'abcdefgh2345', sleep = ms => new Promise(r => setTimeout(r, ms));

if (!isMainThread) page(workerData); else main().catch(e => { console.log('FAIL ' + e.message); process.exit(1); });

/* ---- One page: just enough of a browser for arena.js to run ---- */
async function page({ side, via, host, code, id, gate, vip, game, size }) {
  const log = { errs: [], stored: [], read: [], went: null };
  const any = extra => { const f = function () { return p; }, own = Object.assign(Object.create(null), extra); const p = new Proxy(f, { get: (t, k) => k in own ? own[k] : k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : (own[k] = any()), set: (t, k, v) => { own[k] = v; return true; } }); return p; };
  const ctx = () => any({ measureText: () => ({ width: 10 }), getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }), createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }) });
  const el = (tag = 'div') => { const cls = new Set(); const e = { tagName: tag, style: { setProperty() {} }, dataset: {}, hidden: false, textContent: '', innerHTML: '', children: [], width: 300, height: 150, offsetWidth: 1,
    classList: { add: c => cls.add(c), remove: c => cls.delete(c), contains: c => cls.has(c), toggle: (c, on) => { (on === undefined ? !cls.has(c) : on) ? cls.add(c) : cls.delete(c); } },
    addEventListener() {}, removeEventListener() {}, setAttribute() {}, append() {}, appendChild() {}, querySelectorAll: () => [], querySelector: () => el(), getBoundingClientRect: () => ({ left: 0, top: 0, width: 92, height: 92 }), getContext: () => ctx() }; e.firstElementChild = { style: {} }; return e; };
  const els = {}, w = globalThis; w.window = w; w.self = w; w.top = w;
  w.document = Object.assign(el('document'), { body: el('body'), documentElement: el('html'), querySelector: s => els[s] || (els[s] = el(s)), createElement: t => el(t), createElementNS: (n, t) => el(t), pointerLockElement: null });
  const loc = { search: '?pvp=1' + (vip ? '&vip=1' : '') + (game ? '&game=' + game + '&n=' + size : '') + '&s=' + side + (via ? '&via=' + via : ''), hash: '#' + code, hostname: 'test', replace: u => { log.went = u; } }; w.location = loc;
  Object.defineProperty(w, 'navigator', { value: { userAgent: 'test' }, configurable: true });
  const store = (init, watch) => { const m = new Map(Object.entries(init)); return { getItem: k => { if (watch) log.read.push(k); return m.has(k) ? m.get(k) : null; }, setItem: (k, v) => { if (watch) log.stored.push(k); m.set(k, String(v)); }, removeItem: k => { if (watch) log.stored.push(k); m.delete(k); } }; };
  Object.defineProperty(w, 'localStorage', { value: store({ 'paintball-manager-v1': JSON.stringify({ name: 'SAVED TEAM', color: '#00ff00', lineup: [], players: [] }) }, true), configurable: true });
  Object.defineProperty(w, 'sessionStorage', { value: store(Object.assign(gate === false ? {} : { 'paintball-pvp-ok': '1' }, id ? { ['paintball-pvp-id-' + side]: String(id) } : {})), configurable: true });
  w.innerWidth = 800; w.innerHeight = 400; w.devicePixelRatio = 1; w.addEventListener = () => {}; w.matchMedia = () => ({ matches: false }); if (host) w.__pvpHost = host;
  let raf = null; w.requestAnimationFrame = f => { raf = f; };
  process.on('uncaughtException', e => log.errs.push(String(e && e.stack || e).slice(0, 400))); process.on('unhandledRejection', e => log.errs.push(String(e && e.stack || e).slice(0, 400)));
  // three.js with the one part that needs a graphics card taken out
  require('module').registerHooks({
    resolve: (s, c, next) => s.endsWith('three.module.min.js') && !String(c.parentURL).startsWith('stub:') ? { url: 'stub:three', format: 'module', shortCircuit: true } : next(s, String(c.parentURL).startsWith('stub:') ? Object.assign({}, c, { parentURL: pathToFileURL(ROOT + '/x.js').href }) : c),
    load: (u, c, next) => u === 'stub:three' ? { format: 'module', shortCircuit: true, source: `export * from '${pathToFileURL(ROOT + '/vendor/three.module.min.js').href}'; export const WebGLRenderer = globalThis.__GL;` } : u.startsWith(pathToFileURL(ROOT).href) ? { format: 'module', shortCircuit: true, source: fs.readFileSync(new URL(u.split('?')[0]), 'utf8') } : next(u, c) });
  w.__GL = function () { return any({ shadowMap: {}, capabilities: any({ getMaxAnisotropy: () => 1 }) }); };
  const g = {}; new Function('window', 'globalThis', fs.readFileSync(ROOT + '/engine.js', 'utf8'))(g, g); w.PB = g.PB;
  try { await import(pathToFileURL(ROOT + '/arena.js').href); } catch (e) { log.errs.push(String(e.stack || e).slice(0, 600)); }
  const t0 = performance.now(); setInterval(() => { const f = raf; raf = null; if (f) try { f(performance.now() - t0); } catch (e) { if (log.errs.length < 5) log.errs.push(String(e.stack).slice(0, 400)); } }, 16);
  const A = () => w.__arena, r3 = v => Math.round(v * 1000) / 1000;
  parentPort.on('message', m => {
    if (m.keys) { for (const k in A().IN.keys) delete A().IN.keys[k]; m.keys.forEach(k => { A().IN.keys[k] = true; }); }
    if (m.yaw != null) A().H.yaw = m.yaw; if (m.h) { A().H.x = m.h[0]; A().H.z = m.h[1]; } if (m.fire != null) A().IN.fire = !!m.fire; if (m.end) A().X.t = A().X.ticks; if (m.ask) { const a = A(), X = a && a.X;
      parentPort.postMessage({ ask: m.ask, big: a && a.N, cover: a && a.COL.map(c => [r3(c.x), r3(c.z)]), fl: X && X.fl && X.fl.f.map(f => [r3(f.x), r3(f.y), f.by, f.home, f.team]), base: X && X.fl && X.fl.base.map(b => [(b.x - 0.5) * a.W, (b.y - 0.5) * a.L]), fnews: X && X.fl && X.fl.log.map(e => e.k + ':' + e.who), slot: a && a.G.slot, xo: X && X.outs.map(o => [o.who, o.by]), you: JSON.parse(w.localStorage.getItem('paintball-you-pvp') || '[]'), went: log.went, errs: log.errs, stored: log.stored, read: log.read, name: a && a.team.name, state: a && a.G.state, h: a && [a.H.x, a.H.z, a.H.yaw], f: a && a.F.map(f => [f.x, f.z, f.g.rotation.y, f.moving, f.g.visible]), alive: X && X.ps.map(p => p.alive), teams: X && X.ps.map(p => p.team), shots: X && X.shots.length, spot: a && a.F.map(f => f.spot), score: a && a.G.score, L: a && a.L, W: a && a.W, me: a && a.H.alive, flying: a && a.BALLS.filter(b => b.on).length, paint: a && a.H.paint }); }
  });
  parentPort.postMessage({ ready: 1 });
}

/* ---- A stand-in for the message service: same frames as Supabase Realtime protocol 1.0.0, and a real delay ---- */
function standIn(lag) {
  const http = require('http'), crypto = require('crypto'), socks = new Set(), stat = { sent: 0, refused: 0, sizes: 0 };
  const srv = http.createServer(); srv.on('upgrade', (req, s) => {
    s.write('HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: ' + crypto.createHash('sha1').update(req.headers['sec-websocket-key'] + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').digest('base64') + '\r\n\r\n');
    const me = { s, topic: null }; socks.add(me); s.on('close', () => socks.delete(me)); s.on('error', () => socks.delete(me)); let buf = Buffer.alloc(0);
    me.put = o => { const b = Buffer.from(JSON.stringify(o)), h = b.length < 126 ? Buffer.from([0x81, b.length]) : Buffer.from([0x81, 126, b.length >> 8, b.length & 255]); if (!s.destroyed) s.write(Buffer.concat([h, b])); };
    s.on('data', d => { buf = Buffer.concat([buf, d]); for (;;) { if (buf.length < 6) return; let n = buf[1] & 127, o = 2; if (n === 126) { if (buf.length < 8) return; n = buf.readUInt16BE(2); o = 4; } if (buf.length < o + 4 + n) return;
      const k = buf.subarray(o, o + 4), b = Buffer.from(buf.subarray(o + 4, o + 4 + n)), op = buf[0] & 15; buf = buf.subarray(o + 4 + n); if (op === 8) { s.end(); return; } if (op !== 1) continue; for (let i = 0; i < n; i++) b[i] ^= k[i % 4]; const m = JSON.parse(b);
      if (m.event === 'phx_join') { if (!/apikey=/.test(req.url) || !m.payload.config) { stat.refused++; me.put({ topic: m.topic, event: 'phx_reply', payload: { status: 'error', response: {} }, ref: m.ref }); continue; } me.topic = m.topic; me.put({ topic: m.topic, event: 'phx_reply', payload: { status: 'ok', response: { postgres_changes: [] } }, ref: m.ref }); }
      else if (m.event === 'heartbeat') me.put({ topic: 'phoenix', event: 'phx_reply', payload: { status: 'ok', response: {} }, ref: m.ref });
      else if (m.event === 'broadcast' && me.topic === m.topic && m.payload.type === 'broadcast') { if (stat.mute) continue; stat.sent++; stat.sizes += n; socks.forEach(q => { if (q !== me && q.topic === m.topic) setTimeout(() => q.put({ topic: m.topic, event: 'broadcast', payload: m.payload, ref: null }), lag + Math.random() * lag); }); } } });
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r({ url: 'ws://127.0.0.1:' + srv.address().port, stat, mute: v => { stat.mute = v; }, cut: () => socks.forEach(q => q.s.destroy()), close: () => { socks.forEach(q => q.s.destroy()); srv.close(); } })));
}

async function main() {
  const ok = (c, m) => { if (!c) throw new Error(m); console.log('ok  ' + m); }, all = [];
  const open = o => new Promise((res, rej) => { const w = new Worker(__filename, { workerData: Object.assign({ code: CODE }, o) }); all.push(w); w.on('error', rej); let n = 0; const wait = {};
    w.on('message', m => { if (m.ready) res({ go: k => w.postMessage(k), ask: () => new Promise(r => { wait[++n] = r; w.postMessage({ ask: n }); }), shut: () => w.terminate() }); else if (wait[m.ask]) wait[m.ask](m); }); });
  const until = async (P, f, ms) => { const t = Date.now(); for (;;) { const s = await P.ask(); if (f(s)) return s; if (Date.now() - t > ms) throw new Error('waited too long: ' + JSON.stringify(s).slice(0, 500)); await sleep(50); } };
  const far = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]), turnOf = (a, b) => Math.abs(Math.atan2(Math.sin(a - b), Math.cos(a - b)));
  const YOU = 1, HIM = 4;   // on either device: you are number 1, the other person is number 4

  async function match(name, o, srv) {
    const a = await open(Object.assign({ side: 'a' }, o)); await sleep(300); let s = await a.ask(); ok(s.state === 'menu' && !s.errs.length, name + ': alone, the field waits for a friend');
    const b = await open(Object.assign({ side: 'b' }, o)); await until(a, q => q.state === 'play', 9000); await until(b, q => q.state === 'play', 9000);
    let A = await a.ask(), B = await b.ask(); ok(A.h[1] > 15 && B.h[1] < -15 && turnOf(B.h[2], Math.PI) < 0.01, name + ': both are in, at opposite ends, facing each other');
    ok(A.teams.join('') === '000111' && B.teams.join('') === '111000', name + ': 3 v 3, and each has his own three first');
    // each runs a different way, off the line of the middle bunker; compare what the other sees with where he really is
    a.go({ keys: ['w', 'd'] }); b.go({ keys: ['w', 'd'] }); const pa0 = A.h, pb0 = B.h; let worst = 0, seenA = 0, seenB = 0, trail = [], back = 0, prev = null;
    for (let i = 0; i < 24; i++) { await sleep(50); const [p, q] = await Promise.all([a.ask(), b.ask()]); trail.push([p.h, q.h, Date.now()]); if (p.f[HIM][3]) seenA++; if (q.f[HIM][3]) seenB++;
      const near = (seen, k) => Math.min(...trail.slice(-14).map(t => far(seen, t[k]))); if (i > 8) worst = Math.max(worst, near(p.f[HIM], 1), near(q.f[HIM], 0));
      if (prev && q.f[HIM][1] > prev + 0.05) back++; prev = q.f[HIM][1]; }
    a.go({ keys: [] }); b.go({ keys: [] }); await sleep(900); [A, B] = await Promise.all([a.ask(), b.ask()]);
    ok(far(A.h, pa0) > 3 && far(B.h, pb0) > 3, name + ': both really ran (' + far(A.h, pa0).toFixed(1) + ' m and ' + far(B.h, pb0).toFixed(1) + ' m)');
    ok(seenA > 10 && seenB > 10, name + ': each sees the other running while he runs'); ok(back === 0, name + ': he moves smoothly forward, never jumping back');
    ok(worst < 0.6, name + ': on the run he is drawn on the path he took (worst ' + worst.toFixed(2) + ' m off)');
    ok(far(A.f[HIM], B.h) < 0.03 && far(B.f[HIM], A.h) < 0.03, name + ': once they stop, each stands exactly where the other sees him');
    a.go({ yaw: 0.9 }); b.go({ yaw: 2.0 }); await sleep(900); [A, B] = await Promise.all([a.ask(), b.ask()]); ok(turnOf(A.f[HIM][2], 2.0) < 0.03 && turnOf(B.f[HIM][2], 0.9) < 0.03, name + ': and faces the way he is looking');
    let bots; for (let i = 0; i < 40; i++) { [A, B] = await Promise.all([a.ask(), b.ask()]); bots = [0, 2, 3, 5].map(k => [far(A.f[k], B.f[(k + 3) % 6]), A.f[k][3] || B.f[(k + 3) % 6][3]]); if (!bots.some(q => q[1])) break; await sleep(100); }   // let them reach their bunkers
    await sleep(900); [A, B] = await Promise.all([a.ask(), b.ask()]); bots = [0, 2, 3, 5].map(k => [far(A.f[k], B.f[(k + 3) % 6]), A.f[k][3]]);
    if (process.env.V) console.log(bots, A.f, B.f);
    ok(bots.every(q => q[0] < (q[1] ? 1.5 : 0.05)),  name + ': the four computer players stand in the same places on both');
    ok(A.shots === 0 && A.alive.every(Boolean) && B.alive.every(Boolean) && !(A.score[0] + A.score[1]), name + ': nobody shoots, nobody is out, no score');
    a.go({ end: 1 }); await until(b, q => q.state === 'over', 3000); await until(b, q => q.state === 'play', 9000); await sleep(600); [A, B] = await Promise.all([a.ask(), b.ask()]);
    ok(far(A.f[HIM], B.h) < 0.03 && B.h[1] < -15 && A.h[1] > 15, name + ': when time runs out both go back to the start together');
    if (srv) { srv.cut(); await sleep(200); a.go({ keys: ['a'] }); await sleep(500); a.go({ keys: [] }); await sleep(2500); [A, B] = await Promise.all([a.ask(), b.ask()]); ok(far(B.f[HIM], A.h) < 0.03 && far(A.h, [B.f[HIM][0], B.f[HIM][1]]) < 0.03, name + ': the connection is cut, comes back by itself, and they see each other again'); }
    if (srv) { const c = await open(Object.assign({ side: 'b' }, o)); await sleep(1500); const C = await c.ask(); ok(C.state === 'menu', name + ': a third person with the link is kept out'); c.shut(); }
    [A, B] = await Promise.all([a.ask(), b.ask()]); ok(!A.errs.length && !B.errs.length, name + ': no errors ' + A.errs.concat(B.errs).join(' | '));
    const touched = A.stored.concat(B.stored, A.read, B.read).filter(k => /manager|match|result/.test(k)); ok(!touched.length && !A.stored.length && !B.stored.length && A.name === 'Your team', name + ': the saved team was not read and nothing was written');
    a.shut(); b.shut();
  }
  /* Protect the President: paint is live. Point 1, the one who made the link is the President and his friend tags him.
     Point 2 they swap, and the friend walks into the gold zone. */
  async function president(name, o, srv) {
    o = Object.assign({ vip: 1 }, o); const a = await open(Object.assign({ side: 'a' }, o)); await sleep(300); const b = await open(Object.assign({ side: 'b' }, o));
    await until(a, q => q.state === 'play', 9000); await until(b, q => q.state === 'play', 9000); let A = await a.ask(), B = await b.ask();
    // stand them 12 m apart by the side line, the friend looking straight at the President, and let him fire
    const x = A.W / 2 - 0.8; a.go({ h: [x, 6] }); b.go({ h: [x, -6], yaw: Math.PI }); await sleep(500); b.go({ fire: 1 }); let fly = 0, cpu = 0;
    for (let i = 0; i < 80; i++) { await sleep(50); [A, B] = await Promise.all([a.ask(), b.ask()]); a.go({ h: [x, 6] }); if (A.flying) fly++; cpu = Math.max(cpu, A.shots); if (A.state !== 'play' && B.state !== 'play') break; }
    b.go({ fire: 0 }); ok(B.paint < 200, name + ': the friend can shoot (' + (200 - B.paint) + ' balls)'); ok(fly > 0, name + ': his paint is seen flying on the other device');
    ok(B.you.length === 1 && B.you[0].tags === A.xo.filter(c => c[1] === 4 && c[0] < 3).length && A.you[0].out === (A.xo.some(c => c[0] === 1) ? 1 : 0), name + ': the friend\'s record matches the official list of who got whom (' + JSON.stringify(A.xo) + ')');
    ok(!A.me && A.state === 'over' && B.state === 'over', name + ': he tags the President and the point ends on both'); ok(A.score.join() === '0,1' && B.score.join() === '1,0', name + ': the ambush scores, and both show it');
    if (srv) { // the friend's line goes quiet while he stands in the open: paint goes through him, and he is not drawn
      await until(a, q => q.state === 'play', 12000); await until(b, q => q.state === 'play', 9000); b.go({ h: [x, -6] }); a.go({ h: [x, 6], yaw: 0 }); await sleep(400); srv.mute(1); await sleep(900); a.go({ fire: 1 }); let shown = 0, was; for (let i = 0; i < 16; i++) { await sleep(50); a.go({ h: [x, 6], yaw: 0 }); was = await a.ask(); if (was.f[HIM][4]) shown++; } a.go({ fire: 0 });
      ok(!shown && was.alive[HIM], name + ': a friend whose line has gone quiet is not drawn and cannot be tagged'); srv.mute(0); await sleep(500); ok((await a.ask()).f[HIM][4] || !(await b.ask()).me, name + ': and he is back the moment he is heard'); }
    await until(a, q => q.state === 'play', 12000); await until(b, q => q.state === 'play', 9000); [A, B] = await Promise.all([a.ask(), b.ask()]); ok(A.me && B.me && A.alive.every(Boolean) && B.alive.every(Boolean), name + ': next point, everyone is back in');
    let sawCpu = 0; for (let i = 0; i < 100 && !(cpu = (await a.ask()).shots); i++) await sleep(100); for (let i = 0; i < 30 && !sawCpu; i++) { await sleep(50); sawCpu = (await b.ask()).flying; }
    ok(cpu > 0 && sawCpu > 0, name + ': the computer players shoot, and the friend sees their paint');
    // whoever is the President walks into the gold zone at the far end (points go odd: the first device, even: the friend)
    let zone = [0, 0], was = null; for (let i = 0; i < 400; i++) { [A, B] = await Promise.all([a.ask(), b.ask()]); const sum = A.score[0] + A.score[1];
      if (was && sum > was[0] && A.score[was[1]] > was[2]) zone[was[1]]++; was = null; if (A.state === 'end' && B.state === 'end') break;
      if (A.state === 'play' && B.state === 'play') { const k = sum % 2 ? 1 : 0; if (k ? B.me : A.me) { (k ? b : a).go({ h: [0, (k ? 1 : -1) * (A.L / 2 - 3)] }); was = [sum, k, A.score[k]]; } } await sleep(100); }
    ok(A.state === 'end' && B.state === 'end' && Math.max(...A.score) === 2 && A.score[0] === B.score[1] && A.score[1] === B.score[0], name + ': first to two, and both devices agree (' + A.score.join('-') + ')');
    ok(zone[0] + zone[1] > 0, name + ': a President who reaches the gold zone wins the point (first device ' + zone[0] + ', friend ' + zone[1] + ')');
    ok(!A.errs.length && !B.errs.length, name + ': no errors ' + A.errs.concat(B.errs).join(' | ')); ok(A.stored.concat(B.stored).every(k => k === 'paintball-you-pvp'), name + ': nothing was written but your own record');
    { const n = A.score[0] + A.score[1], t = L => L.reduce((s, x) => s + x.tags, 0); ok(A.you.length === n && B.you.length === n, name + ': every point is on both records (' + A.you.length + ', ' + B.you.length + ')');
      ok(A.you.filter(x => x.end).length === 1 && B.you.filter(x => x.end).length === 1 && A.you[n - 1].won + B.you[n - 1].won === 1, name + ': one match, one winner'); ok(A.you.concat(B.you).some(x => x.out), name + ': an out is on them'); void t; }
    a.shut(); b.shut();
  }
  /* Death match and Capture the flag, at every size: the friend is told the game and the size, both stand on the same field,
     a tag and a flag show the same on both, and the score agrees. */
  async function other(o) {
    const name = o.game + ' ' + o.size + ' v ' + o.size, N = o.size, a = await open(Object.assign({ side: 'a' }, o)), b = await open(Object.assign({ side: 'b' }, o, { game: '', size: 0 }));
    await until(a, q => q.state === 'play', 12000); await until(b, q => q.state === 'play', 12000); let [A, B] = await Promise.all([a.ask(), b.ask()]); const him = N + A.slot, x = A.W / 2 - 0.8;
    ok(A.big === N && B.big === N && A.slot === B.slot && A.alive.length === 2 * N, name + ': the friend gets the same game and size'); ok(JSON.stringify(A.cover) === JSON.stringify(B.cover) && A.cover.length > 5, name + ': the same bunkers in the same places');
    if (o.game === 'ctf') {
      ok(A.fl.length === 2 && A.fl[0][4] === 0 && B.fl[0][4] === 0 && A.fl[0][1] === B.fl[1][1] && far(A.base[0], B.base[1]) < 0.01, name + ': each has his own flag at his own end');
      // The friend takes the first device's flag and runs it home. He lands among three or more who shoot, so he gets several goes;
      // what is never allowed: standing on the flag, in, without having it, or the two devices disagreeing.
      let took = false, won = false;
      for (let go = 0; go < 8 && !won; go++) {
        await until(a, q => q.state === 'play', 14000); await until(b, q => q.state === 'play', 14000); const was = (await a.ask()).score.join(); let stood = 0;
        for (let i = 0; i < 160; i++) { b.go({ h: A.base[0] }); await sleep(50); [A, B] = await Promise.all([a.ask(), b.ask()]); if (A.fl[0][2] === him || A.state !== 'play' || !B.me || !A.alive[him]) break; if (far(A.f[him], A.base[0]) < 0.5) stood++; if (stood > 40) throw new Error(name + ': he stands on the flag and does not get it'); }
        if (A.fl[0][2] === him) { await sleep(250); [A, B] = await Promise.all([a.ask(), b.ask()]); if (A.fl[0][2] === him && B.me) { took = took || B.fl[1][2] === B.slot && B.fnews.includes('take:' + B.slot) && A.fnews.includes('take:' + him); for (let i = 0; i < 60 && A.state === 'play' && B.me; i++) { b.go({ h: A.base[1] }); await sleep(50); [A, B] = await Promise.all([a.ask(), b.ask()]); } } }
        if (A.state === 'play') { a.go({ end: 1 }); } A = await until(a, q => q.state !== 'play', 5000); if (A.state === 'over') B = await until(b, q => q.state === 'over', 3000);
        const d = A.score.map((v, k) => v - +was.split(',')[k]).join(); won = d === '0,1' && A.fnews.includes('hang:' + him); if (won) ok(A.score[0] === B.score[1] && A.score[1] === B.score[0], name + ': he brings it home and scores on both (go ' + (go + 1) + ')');
        if (A.state === 'end' || Math.max(...A.score) > 1) break; }
      ok(took, name + ': he takes the flag, both see him with it, and both are told'); o.won = won;
    } else {
      let lane = [x, 0, -1]; for (let lx = -A.W / 2 + 1; lx < A.W / 2; lx += 0.5) for (let lz = -A.L / 4; lz < A.L / 4; lz += 1) { const room = Math.min(9, ...A.cover.map(c => Math.abs(c[1] - lz) < 6 ? Math.abs(c[0] - lx) : 9)); if (room > lane[2]) lane = [lx, lz, room]; }      // a lane with no bunker in it
      const stand = () => { a.go({ h: [lane[0], lane[1] + 4], yaw: 0 }); b.go({ h: [lane[0], lane[1] - 4], yaw: Math.PI }); }; stand(); await sleep(400); b.go({ fire: 1 }); for (let i = 0; i < 80; i++) { await sleep(50); stand(); A = await a.ask(); if (!A.me || !(await b.ask()).me) break; } b.go({ fire: 0 }); await sleep(400); [A, B] = await Promise.all([a.ask(), b.ask()]);
      ok(A.me === B.alive[N + B.slot] && B.me === A.alive[N + A.slot] && (!A.me || !B.me), name + ': a tag shows on both'); if (N === 3) ok(A.state === 'play' || A.alive.slice(0, N).every(v => !v) || A.alive.slice(N).every(v => !v), name + ': and the point goes on without him');
      a.go({ end: 1 }); A = await until(a, q => q.state === 'over' || q.state === 'count', 4000); B = await until(b, q => q.state === 'over' || q.state === 'count', 4000); }
    A = await until(a, q => q.state === 'play' || q.state === 'end', 14000); if (A.state !== 'end') {
    await until(a, q => q.state === 'play', 12000); await until(b, q => q.state === 'play', 12000); [A, B] = await Promise.all([a.ask(), b.ask()]); ok(A.score[0] === B.score[1] && A.score[1] === B.score[0] && A.me && B.me, name + ': next point, same score (' + A.score.join('-') + '), everyone back'); }
    for (let i = 0; i < 8 && A.state !== 'end'; i++) { a.go({ end: 1 }); await until(a, q => q.state !== 'play', 4000); A = await until(a, q => q.state === 'play' || q.state === 'end', 12000); } if (A.state === 'end') { B = await until(b, q => q.state === 'end', 4000); ok(Math.max(...A.score) === 2 && A.score[0] === B.score[1] && A.score[1] === B.score[0], name + ': first to two, and both agree'); }
    [A, B] = await Promise.all([a.ask(), b.ask()]); ok(A.you.length > 0 && A.you.length === B.you.length && A.you.filter(x => x.won).length + B.you.filter(x => x.won).length === (A.state === 'end' ? 1 : 0), name + ': both own records kept (' + A.you.length + ' points)');
    [A, B] = await Promise.all([a.ask(), b.ask()]); ok(!A.errs.length && !B.errs.length, name + ': no errors ' + A.errs.concat(B.errs).join(' | ')); a.shut(); b.shut();
  }
  if (!process.env.ONLY || process.env.ONLY === 'games') { const s4 = await standIn(40); let k = 0; for (const [game, size] of [['dm', 3], ['ctf', 3], ['dm', 5], ['ctf', 7], ['dm', 10], ['ctf', 10], ['vip', 5]].filter(q => !process.env.G || process.env.G === q[0] + q[1])) { if (game === 'vip') continue; s4.stat.sent = s4.stat.sizes = 0; await other({ host: s4.url, game, size, code: 'gggggggg222' + 'abcdefgh'[k++] }); console.log('    ' + Math.round(s4.stat.sizes / s4.stat.sent) + ' bytes a message'); } s4.close(); if (process.env.ONLY) { console.log('PASS'); process.exit(0); } }
  if (process.env.ONLY !== 'old') { const s2 = await standIn(40); await president('president, one browser', { via: 'local', code: 'pppppppp2222' }); await president('president, over a connection', { host: s2.url, code: 'pppppppp3333' }, s2); s2.close(); if (process.env.ONLY === 'vip') { await Promise.all(all.map(w => w.terminate())); console.log('PASS'); process.exit(0); } }
  { // Both came in by the link, so nobody was running the field (his report, 1/1): one of them takes over by himself
    const s3 = await standIn(40), o = { host: s3.url, code: 'qqqqqqqq4444' }, p = await open(Object.assign({ side: 'b', id: 11 }, o)), q = await open(Object.assign({ side: 'b', id: 22 }, o));
    const P = await until(p, s => s.went, 7000); ok(P.went === 'arena.html?pvp=1&game=dm&n=3&s=a#qqqqqqqq4444', 'two joiners: one of them goes to run the field, same link'); ok(!(await q.ask()).went, 'two joiners: and only one');
    p.shut(); const a = await open(Object.assign({ side: 'a', vip: 1 }, o)); await until(a, s => s.state === 'play', 9000); await until(q, s => s.state === 'play', 9000); ok(true, 'two joiners: and the match starts');
    const c = await open(Object.assign({ side: 'a', vip: 1 }, o)); const C = await until(c, s => s.went, 9000); ok(/&s=b#/.test(C.went), 'a second one running the same field steps down'); await sleep(500);
    const [A, B] = await Promise.all([a.ask(), q.ask()]); ok(!A.went && !B.went && !A.errs.length && !B.errs.length, 'and the match goes on without him'); [a, q, c].forEach(w => w.shut()); s3.close(); }
  const srv = await standIn(40), t = Date.now();
  await Promise.all([match('one browser', { via: 'local' }), match('over a connection', { host: srv.url, code: 'mnpqrstu6789' }, srv)]);
  const g = await open({ side: 'b', via: 'local', gate: false, code: 'zzzzzzzz2222' }); await sleep(300); const G = await g.ask(); ok(G.went && G.went.startsWith('pvp.html') && G.state === 'menu', 'going straight to the field without the parent check sends you back to it');
  console.log('messages over the connection: ' + (srv.stat.sent / ((Date.now() - t) / 1000)).toFixed(0) + ' a second for both players, ' + Math.round(srv.stat.sizes / srv.stat.sent) + ' bytes each');
  srv.close(); await Promise.all(all.map(w => w.terminate())); console.log('PASS'); process.exit(0);
}
