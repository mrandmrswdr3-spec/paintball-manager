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
async function page({ side, via, host, code, id, gate, vip, set }) {
  const log = { errs: [], stored: [], read: [], went: null };
  const any = extra => { const f = function () { return p; }, own = Object.assign(Object.create(null), extra); const p = new Proxy(f, { get: (t, k) => k in own ? own[k] : k === Symbol.toPrimitive ? () => 0 : k === 'then' ? undefined : (own[k] = any()), set: (t, k, v) => { own[k] = v; return true; } }); return p; };
  const ctx = () => any({ measureText: () => ({ width: 10 }), getImageData: (x, y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }), createImageData: (w, h) => ({ data: new Uint8ClampedArray(w * h * 4), width: w, height: h }) });
  const el = (tag = 'div') => { const cls = new Set(); const e = { tagName: tag, style: { setProperty() {} }, dataset: {}, hidden: false, textContent: '', innerHTML: '', children: [], width: 300, height: 150, offsetWidth: 1,
    classList: { add: c => cls.add(c), remove: c => cls.delete(c), contains: c => cls.has(c), toggle: (c, on) => { (on === undefined ? !cls.has(c) : on) ? cls.add(c) : cls.delete(c); } },
    addEventListener() {}, removeEventListener() {}, setAttribute() {}, append() {}, appendChild() {}, querySelectorAll: () => [], querySelector: () => el(), getBoundingClientRect: () => ({ left: 0, top: 0, width: 92, height: 92 }), getContext: () => ctx() }; e.firstElementChild = { style: {} }; return e; };
  const els = {}, w = globalThis; w.window = w; w.self = w; w.top = w;
  w.document = Object.assign(el('document'), { body: el('body'), documentElement: el('html'), querySelector: s => els[s] || (els[s] = el(s)), createElement: t => el(t), createElementNS: (n, t) => el(t), pointerLockElement: null });
  const loc = { search: '?pvp=1' + (vip ? '&vip=1' : '') + (set ? '&' + set : '') + '&s=' + side + (via ? '&via=' + via : ''), hash: '#' + code, hostname: 'test', replace: u => { log.went = u; } }; w.location = loc;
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
  const A = () => w.__arena;
  parentPort.on('message', m => {
    if (m.keys) { for (const k in A().IN.keys) delete A().IN.keys[k]; m.keys.forEach(k => { A().IN.keys[k] = true; }); }
    if (m.yaw != null) A().H.yaw = m.yaw; if (m.h) { A().H.x = m.h[0]; A().H.z = m.h[1]; } if (m.fire != null) A().IN.fire = !!m.fire; if (m.tag != null) w.PB.tagOut(A().X, m.tag, 0); if (m.end) A().X.t = A().X.ticks; if (m.ask) { const a = A(), X = a && a.X;
      parentPort.postMessage({ ask: m.ask, went: log.went, errs: log.errs, stored: log.stored, read: log.read, cfg: a && { map: a.MAPS[a.G.map].id, wx: a.G.wx, wind: a.G.wind, n: a.N }, count: a && a.F.length, name: a && a.team.name, state: a && a.G.state, h: a && [a.H.x, a.H.z, a.H.yaw], f: a && a.F.map(f => [f.x, f.z, f.g.rotation.y, f.moving, f.g.visible]), alive: X && X.ps.map(p => p.alive), teams: X && X.ps.map(p => p.team), shots: X && X.shots.length, spot: a && a.F.map(f => f.spot), score: a && a.G.score, L: a && a.L, W: a && a.W, me: a && a.H.alive, flying: a && a.BALLS.filter(b => b.on).length, paint: a && a.H.paint }); }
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
      else if (m.event === 'broadcast' && me.topic === m.topic && m.payload.type === 'broadcast') { stat.sent++; stat.sizes += n; socks.forEach(q => { if (q !== me && q.topic === m.topic) setTimeout(() => q.put({ topic: m.topic, event: 'broadcast', payload: m.payload, ref: null }), lag + Math.random() * lag); }); } } });
  });
  return new Promise(r => srv.listen(0, '127.0.0.1', () => r({ url: 'ws://127.0.0.1:' + srv.address().port, stat, cut: () => socks.forEach(q => q.s.destroy()), close: () => { socks.forEach(q => q.s.destroy()); srv.close(); } })));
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
    ok(!A.me && A.state === 'over' && B.state === 'over', name + ': he tags the President and the point ends on both'); ok(A.score.join() === '0,1' && B.score.join() === '1,0', name + ': the ambush scores, and both show it');
    await until(a, q => q.state === 'play', 12000); await until(b, q => q.state === 'play', 9000); [A, B] = await Promise.all([a.ask(), b.ask()]); ok(A.me && B.me && A.alive.every(Boolean) && B.alive.every(Boolean), name + ': next point, everyone is back in');
    let sawCpu = 0; for (let i = 0; i < 100 && !(cpu = (await a.ask()).shots); i++) await sleep(100); for (let i = 0; i < 30 && !sawCpu; i++) { await sleep(50); sawCpu = (await b.ask()).flying; }
    ok(cpu > 0 && sawCpu > 0, name + ': the computer players shoot, and the friend sees their paint');
    // whoever is the President walks into the gold zone at the far end (points go odd: the first device, even: the friend)
    let zone = [0, 0], was = null; for (let i = 0; i < 400; i++) { [A, B] = await Promise.all([a.ask(), b.ask()]); const sum = A.score[0] + A.score[1];
      if (was && sum > was[0] && A.score[was[1]] > was[2]) zone[was[1]]++; was = null; if (A.state === 'end' && B.state === 'end') break;
      if (A.state === 'play' && B.state === 'play') { const k = sum % 2 ? 1 : 0; if (k ? B.me : A.me) { (k ? b : a).go({ h: [0, (k ? 1 : -1) * (A.L / 2 - 3)] }); was = [sum, k, A.score[k]]; } } await sleep(100); }
    ok(A.state === 'end' && B.state === 'end' && Math.max(...A.score) === 2 && A.score[0] === B.score[1] && A.score[1] === B.score[0], name + ': first to two, and both devices agree (' + A.score.join('-') + ')');
    ok(zone[0] + zone[1] > 0, name + ': a President who reaches the gold zone wins the point (first device ' + zone[0] + ', friend ' + zone[1] + ')');
    ok(!A.errs.length && !B.errs.length, name + ': no errors ' + A.errs.concat(B.errs).join(' | ')); ok(!A.stored.length && !B.stored.length, name + ': nothing was written'); a.shut(); b.shut();
  }
  /* Team Death Match with settings picked by the first device: his friend gets the same field, size, weather and length. */
  async function team(name, o, set, want, need) {
    const a = await open(Object.assign({ side: 'a', set }, o)); await sleep(300); const b = await open(Object.assign({ side: 'b' }, o));
    await until(a, q => q.state === 'play', 15000); await until(b, q => q.state === 'play', 15000); let [A, B] = await Promise.all([a.ask(), b.ask()]);
    ok(A.cfg.map === want.map && B.cfg.map === want.map && A.cfg.n === want.n && B.cfg.n === want.n && A.cfg.wx === want.wx && B.cfg.wx === want.wx, name + ': both play ' + want.map + ', ' + want.n + ' v ' + want.n + ', ' + want.wx);
    if (want.wx === 'wind') ok(Math.abs(A.cfg.wind.x - B.cfg.wind.x) < 0.02 && Math.abs(A.cfg.wind.z - B.cfg.wind.z) < 0.02, name + ': the wind blows the same way on both');
    ok(A.alive.length === 2 * want.n && B.alive.length === 2 * want.n && A.h[1] > 0 && B.h[1] < 0, name + ': everyone is there, at opposite ends');
    // level on time: nobody scores and the point is played again
    if (want.n === 1) { a.go({ end: 1 }); await until(b, q => q.state === 'over', 4000); [A, B] = await Promise.all([a.ask(), b.ask()]); ok(!(A.score[0] + A.score[1]) && !(B.score[0] + B.score[1]), name + ': level when time runs out, nobody scores');
      await until(a, q => q.state === 'play', 12000); await until(b, q => q.state === 'play', 12000); }
    const x = A.W / 2 - 0.8; let hits = 0, shotAt = 0;
    for (let i = 0; i < 1600; i++) { [A, B] = await Promise.all([a.ask(), b.ask()]); if (A.state === 'end' && B.state === 'end') break;
      if (want.n === 1 && A.state === 'play' && B.state === 'play') { if (A.me && B.me) { a.go({ h: [x, 6], yaw: 0 }); b.go({ h: [x, -6], yaw: Math.PI, fire: 1 }); shotAt = 1; } } else { b.go({ fire: 0 }); if (want.n > 1 && A.state === 'play' && i % 40 === 39) a.go({ tag: want.n, end: 1 }); }
      await sleep(50); }
    ok(A.state === 'end' && B.state === 'end' && Math.max(...A.score) === need && A.score[0] === B.score[1] && A.score[1] === B.score[0], name + ': first to ' + need + ', and both devices agree (' + A.score.join('-') + ')');
    if (want.n === 1) ok(A.score[1] === need, name + ': the friend tags him and wins every point');
    ok(!A.errs.length && !B.errs.length, name + ': no errors ' + A.errs.concat(B.errs).join(' | ')); ok(!A.stored.length && !B.stored.length, name + ': nothing was written'); a.shut(); b.shut();
  }
  // The door's lists are the ones the match knows.
  { const h = fs.readFileSync(ROOT + '/pvp.html', 'utf8'), L = new Function(h.slice(h.indexOf('/*lists*/'), h.indexOf('/*end*/')) + ';return { LIST, START, INDOOR }')(), ar = fs.readFileSync(ROOT + '/arena.js', 'utf8'), pv = fs.readFileSync(ROOT + '/pvp.js', 'utf8');
    const maps = [...ar.matchAll(/\{ id: '(\w+)', name: '[^']+', look: '(\w+)'/g)], roof = [...ar.matchAll(/^  (\w+): \{ indoor: 1/gm)].map(m => m[1]);
    ok(L.LIST.map.map(m => m[0]).join() === maps.map(m => m[1]).join() && L.INDOOR.join() === maps.filter(m => roof.includes(m[2])).map(m => m[1]).join(), 'the door offers every map, and knows which have a roof');
    ok(L.LIST.n.map(m => m[0]).join() === /SIZES = \[([^\]]+)/.exec(pv)[1].replace(/ /g, '') && L.LIST.bo.map(m => m[0]).join() === /BEST = \[([^\]]+)/.exec(pv)[1].replace(/ /g, '') && L.LIST.g.filter(m => m[0]).every(m => pv.includes(m[0] + ": '" + m[1] + "'")), 'and the sizes, lengths and modes the match can play');
    ok(JSON.stringify(L.START) === '{"map":"home","n":"3","g":"tdm","wx":"clear","bo":"3"}', 'it starts on the home field, 3 v 3, Team Death Match, sunny, best of 3'); }
  if (process.env.ONLY !== 'old' && process.env.ONLY !== 'vip') { const s3 = await standIn(40); await team('1 v 1', { host: s3.url, code: 'tttttttt2222' }, 'map=woods&n=1&g=tdm&wx=wind&bo=3', { map: 'woods', n: 1, wx: 'wind' }, 2);
    await team('5 v 5', { host: s3.url, code: 'tttttttt3333' }, 'map=army&n=5&g=tdm&wx=rain&bo=5', { map: 'army', n: 5, wx: 'rain' }, 3); await team('10 v 10 President', { via: 'local', code: 'tttttttt4444' }, 'map=arena&n=10&g=vip&wx=rain&bo=3', { map: 'arena', n: 10, wx: 'clear' }, 2); s3.close(); }
  if (process.env.ONLY !== 'old') { const s2 = await standIn(40); await president('president, one browser', { via: 'local', code: 'pppppppp2222' }); await president('president, over a connection', { host: s2.url, code: 'pppppppp3333' }, s2); s2.close(); if (process.env.ONLY === 'vip') { await Promise.all(all.map(w => w.terminate())); console.log('PASS'); process.exit(0); } }
  const srv = await standIn(40), t = Date.now();
  await Promise.all([match('one browser', { via: 'local' }), match('over a connection', { host: srv.url, code: 'mnpqrstu6789' }, srv)]);
  const g = await open({ side: 'b', via: 'local', gate: false, code: 'zzzzzzzz2222' }); await sleep(300); const G = await g.ask(); ok(G.went && G.went.startsWith('pvp.html') && G.state === 'menu', 'going straight to the field without the parent check sends you back to it');
  console.log('messages over the connection: ' + (srv.stat.sent / ((Date.now() - t) / 1000)).toFixed(0) + ' a second for both players, ' + Math.round(srv.stat.sizes / srv.stat.sent) + ' bytes each');
  srv.close(); await Promise.all(all.map(w => w.terminate())); console.log('PASS'); process.exit(0);
}
