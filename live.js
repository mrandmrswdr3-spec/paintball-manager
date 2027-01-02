/* Who is on right now, and asking one of them to play live (1/1). Off until a grown-up turns it on, on each device.
   Only teams with it on are seen, and only they can see the others. It uses one Supabase Realtime channel ("lobby"):
   nothing is stored and no table is touched. What goes out is the leaderboard key (account id and team slot), never a name.
   An ask carries a fresh private code; on a yes both devices open the 3D match with it (pvp.js), as if a link was sent.
   Anyone signed in with this on can be seen and can ask. The channel is public, like net.js: the leaderboard key is taken
   on trust, so a person who knew how could pretend to be another team. There is no chat and nothing to win. */
(function (root) {
  'use strict';
  const HOST = 'wss://drvzwixwoneqbtiozfmt.supabase.co', KEY = 'sb_publishable_gBJ5LzSMCS-PNMijI7Pgsg_7eAxKcr_';
  const SW = 'paintball-manager-live', TOPIC = 'realtime:lobby', WAIT = 45000, AGAIN = 4000, d = root.document;
  const ABC = 'abcdefghjkmnpqrstuvwxyz23456789', newCode = () => Array.from(root.crypto.getRandomValues(new Uint32Array(12)), v => ABC[v % ABC.length]).join('');
  const GAMES = { dm: ['Death match', 'Tag them all'], ctf: ['Capture the flag', 'Bring their flag home'], vip: ['President', 'Reach the gold zone'] }, SIZES = [3, 5, 7, 10], PICK = 'paintball-manager-live-pick';
  const goodGame = (g, n) => !!GAMES[g] && SIZES.includes(n), what = (g, n) => GAMES[g][0] + ' · ' + n + ' v ' + n;
  const goodCode = c => /^[a-z2-9]{12}$/.test(String(c || ''));
  let H = { me: () => '', name: () => '', busy: () => false, saved: () => false, keep() {}, changed() {} };
  const metas = v => ((v || {}).metas || []).map(x => ({ r: x.phx_ref, busy: !!x.busy }));
  let field = false, hidAt = 0, title = '', ws = null, up = false, as = '', ref = 0, beat = 0, retry = 0, wait = 1000, here = {}, out = null, inn = null;
  const done = new Set();      // asks already answered, so a repeat of the same one does not pop up again

  const uid = () => H.me().split(':')[0];
  // Every account that went online on this device. It stays that way until somebody taps Go offline (1/1, his ask).
  const accts = () => String(root.localStorage.getItem(SW) || '').split(',').filter(Boolean);
  const isOn = () => { try { return !!uid() && (accts().includes(uid()) || H.saved()); } catch (e) { return false; } };
  const put = (topic, event, payload) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ topic, event, payload, ref: String(++ref), join_ref: '1' })); };
  const say = m => put(TOPIC, 'broadcast', { type: 'broadcast', event: 'm', payload: Object.assign({ from: as }, m) });

  /* ---- The connection ---- */
  function close() {
    clearTimeout(retry); retry = 0; clearInterval(beat); const s = ws; ws = null; up = false; as = '';
    if (s) try { s.close(); } catch (e) { /* already shut */ }
    if (Object.keys(here).length) { here = {}; H.changed(); }
  }
  function dial() {
    clearTimeout(retry); retry = 0; if (ws || !isOn() || !root.WebSocket) return;
    as = H.me(); const key = as, s = ws = new root.WebSocket((root.__liveHost || HOST) + '/realtime/v1/websocket?apikey=' + KEY + '&vsn=1.0.0');
    s.onopen = () => { if (s !== ws) return; put(TOPIC, 'phx_join', { config: { private: false, broadcast: { self: false, ack: false }, presence: { enabled: true, key }, postgres_changes: [] } }); beat = setInterval(() => put('phoenix', 'heartbeat', {}), 20000); };
    s.onmessage = e => {
      if (s !== ws) return; let m; try { m = JSON.parse(e.data); } catch (er) { return; }
      if (!m || m.topic !== TOPIC) return; const p = m.payload || {};
      if (m.event === 'phx_reply' && !up) {
        if (p.status !== 'ok') { s.close(); return; }
        up = true; wait = 1000; put(TOPIC, 'presence', { type: 'presence', event: 'track', payload: field ? { on: 1, busy: 1 } : { on: 1 } }); if (out) sendAsk(); H.changed();
      } else if (m.event === 'presence_state') { here = {}; Object.keys(p).forEach(k => { here[k] = metas(p[k]); }); H.changed(); }
      else if (m.event === 'presence_diff') {      // someone with two windows is on until the last one closes
        Object.keys(p.joins || {}).forEach(k => { here[k] = (here[k] || []).concat(metas(p.joins[k])); });
        Object.keys(p.leaves || {}).forEach(k => { const gone = metas(p.leaves[k]).map(x => x.r); here[k] = (here[k] || []).filter(x => !gone.includes(x.r)); if (!here[k].length) delete here[k]; });
        if (inn && !here[inn.from]) { clearTimeout(inn.end); inn = null; hide(); }      // the one who asked has gone
        H.changed();
      } else if (m.event === 'broadcast') { if (p.event === 'm') got(p.payload); }
      else if (m.event === 'phx_error' || m.event === 'phx_close') s.close();
    };
    s.onclose = () => { if (s !== ws) return; close(); if (isOn()) { retry = setTimeout(dial, wait); wait = Math.min(30000, wait * 2); } };
    s.onerror = () => { /* onclose follows */ };
  }
  // Called after every redraw: follows the switch, the sign-in and the team slot.
  function sync() { if (!isOn()) { if (ws || retry) close(); return; } if (ws && as !== H.me()) close(); if (!ws && !retry) dial(); }

  /* ---- Asking and answering ---- */
  function got(m) {
    if (!m || typeof m !== 'object' || m.to !== as || typeof m.from !== 'string' || !here[m.from] || !goodCode(m.code)) return;
    if (m.k === 'ask') {
      const g = m.g || 'vip', n = m.n || 3; if (!goodGame(g, n)) return;
      if (done.has(m.code) || (inn && inn.code === m.code)) return;
      if (out && out.to === m.from) { if (as < m.from) return; accept(m); return; }      // both asked at once: one of the two asks wins
      if (H.busy() || inn || out || !H.name(m.from)) { done.add(m.code); say({ k: 'busy', to: m.from, code: m.code }); return; }
      inn = { from: m.from, code: m.code, end: setTimeout(() => { done.add(m.code); inn = null; hide(); }, WAIT) };
      if (!title) { title = d.title; d.title = 'CHALLENGE! ' + H.name(m.from); }      // seen from another tab
      box(`<h2>${esc(H.name(m.from))}</h2><div>challenges you, live in 3D.</div><b>${what(g, n)}</b><div class="livebtns"><button class="btn go" data-live="yes">Play</button><button class="btn ghost" data-live="no">Not now</button></div>`);
    } else if (out && m.from === out.to && m.code === out.code) {
      if (m.k === 'yes') { const o = out; stop(); play('a', o.code, o.g, o.n); }
      else if (m.k === 'no' || m.k === 'busy') { const n = H.name(out.to); stop(); tell(n + (m.k === 'busy' ? ' is in the middle of a game.' : ' said not now.')); }
    } else if (m.k === 'off' && inn && inn.code === m.code) { clearTimeout(inn.end); done.add(inn.code); inn = null; hide(); }
  }
  const sendAsk = () => { if (out) say({ k: 'ask', to: out.to, code: out.code, g: out.g, n: out.n }); };
  function stop() { if (!out) return; clearInterval(out.tick); clearTimeout(out.end); out = null; }
  // Pick the game first. Your last pick is kept.
  let pick = { g: 'dm', n: 3 }; try { const p = JSON.parse(root.localStorage.getItem(PICK)); if (p && goodGame(p.g, p.n)) pick = { g: p.g, n: p.n }; } catch (e) { /* first time */ }
  function choose(to) {
    if (out || inn || !here[to] || here[to].every(x => x.busy) || to === as || H.busy()) return;
    const on = (a, b) => ` aria-pressed="${a === b}"`;
    box(`<h2>${esc(H.name(to))}</h2><div class="livepick">${Object.keys(GAMES).map(g => `<button data-live="g" data-v="${g}" data-to="${esc(to)}"${on(g, pick.g)}><b>${GAMES[g][0]}</b><small>${GAMES[g][1]}</small></button>`).join('')}</div>
      <div class="livepick four">${SIZES.map(n => `<button data-live="n" data-v="${n}" data-to="${esc(to)}"${on(n, pick.n)}><b>${n} v ${n}</b></button>`).join('')}</div><div>You two, and CPU players for the rest.</div>
      <div class="livebtns"><button class="btn go" data-live="go" data-to="${esc(to)}">Challenge</button><button class="btn ghost" data-live="shut">Not now</button></div>`);
  }
  function ask(to) {
    if (out || inn || !here[to] || here[to].every(x => x.busy) || to === as || H.busy()) return;
    const n = H.name(to); out = { to, code: newCode(), g: pick.g, n: pick.n };
    out.tick = setInterval(sendAsk, AGAIN);            // said again, so a short drop on either side does not lose it
    out.end = setTimeout(() => { cancel(); tell(n + ' did not answer.'); }, WAIT); sendAsk();
    box(`<h2>Asking ${esc(n)}</h2><b>${what(out.g, out.n)}</b><div>The match starts when they tap Play.</div><div class="livebtns one"><button class="btn ghost" data-live="cancel">Cancel</button></div>`);
  }
  function cancel() { if (!out) return; say({ k: 'off', to: out.to, code: out.code }); stop(); hide(); }
  function accept(m) { const c = m.code; say({ k: 'yes', to: m.from, code: c }); stop(); play('b', c); }
  function play(side, code, g, n) {
    try { root.sessionStorage.setItem('paintball-pvp-ok', '1'); root.sessionStorage.setItem('paintball-live-as', as); } catch (e) { /* the match page asks again */ }      // the grown-up check was passed to turn this on
    box('<h2>Here we go</h2><div>Opening the field.</div>');
    setTimeout(() => (root.__liveGo || (u => { root.location.href = u; }))('arena.html?pvp=1' + (side === 'a' ? '&game=' + g + '&n=' + n : '') + '&lobby=1&s=' + side + '#' + code), 300);      // a moment for the yes to leave
  }

  /* ---- The box on top of the game ---- */
  const esc = t => String(t == null ? '' : t).replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
  let el = null, sum = 0;
  function box(html) {
    if (!el) { el = d.createElement('div'); el.id = 'livebox'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', 'Play live'); el.addEventListener('click', tap); el.addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.id === 'livesum') { e.preventDefault(); check(); } }); d.body.appendChild(el); }
    el.innerHTML = '<div class="livecard">' + html + '</div>'; el.hidden = false; const b = el.querySelector('input,button'); if (b) b.focus();
  }
  function hide() { if (title) { d.title = title; title = ''; } if (!el) return; if (el.contains(d.activeElement)) d.activeElement.blur(); el.hidden = true; }
  const tell = t => box(`<div><b>${esc(t)}</b></div><div class="livebtns one"><button class="btn" data-live="shut">OK</button></div>`);
  function gate(bad) {
    const a = 12 + Math.floor(Math.random() * 8), b = 6 + Math.floor(Math.random() * 4); sum = a * b;
    box(`<h2>Grown-up check</h2><div>Players who are online will see that this team is online, and can challenge it live. No chat.</div><label for="livesum"><b>${a} × ${b} =</b></label><input id="livesum" inputmode="numeric" autocomplete="off" maxlength="4">${bad ? '<div role="alert">Not quite. Here is another.</div>' : ''}<div class="livebtns"><button class="btn go" data-live="ok">Go online</button><button class="btn ghost" data-live="shut">Not now</button></div>`);
    el.querySelector('input').focus();
  }
  function check() { if (+el.querySelector('#livesum').value !== sum) { gate(true); return; } try { root.localStorage.setItem(SW, accts().filter(x => x !== uid()).concat(uid()).join(',')); } catch (e) { /* no storage: stays off */ } H.keep(true); hide(); sync(); H.changed(); }
  function tap(e) {
    const b = e.target.closest && e.target.closest('[data-live]'); if (!b) return; e.stopPropagation(); const k = b.dataset.live;
    if (k === 'g' || k === 'n') { pick[k] = k === 'n' ? +b.dataset.v : b.dataset.v; try { root.localStorage.setItem(PICK, JSON.stringify(pick)); } catch (er) { /* not kept */ } choose(b.dataset.to); const f = el.querySelector(`[data-live='${k}'][aria-pressed='true']`); if (f) f.focus(); return; }
    if (k === 'ok') check(); else if (k === 'cancel') cancel(); else if (k === 'shut') hide(); else if (k === 'go') ask(b.dataset.to);
    else if (inn) { const m = inn; clearTimeout(m.end); inn = null; done.add(m.code); if (k === 'yes') accept(m); else { say({ k: 'no', to: m.from, code: m.code }); hide(); } }
  }

  // Another tab or app on top does not take you offline. A phone that sleeps loses the line by itself; a fresh one is opened on coming back.
  d.addEventListener('visibilitychange', () => { if (d.visibilityState === 'hidden') { hidAt = Date.now(); return; } if (hidAt && Date.now() - hidAt > 30000 && !out && !inn) close(); hidAt = 0; sync(); });
  root.addEventListener('pagehide', () => close());
  root.addEventListener('pageshow', e => { if (e.persisted) { hide(); sync(); } });

  root.PBLive = {
    init(h) { H = Object.assign(H, h); }, sync, isOn, ask, choose,
    flip() { if (!isOn()) { if (uid()) gate(); return; } cancel(); try { root.localStorage.setItem(SW, accts().filter(x => x !== uid()).join(',')); } catch (e) { /* ignore */ } H.keep(false); sync(); H.changed(); },
    has: k => up && k !== as && !!here[k], playing: k => !!here[k] && here[k].every(x => x.busy),
    // On the 3D field (pvp.js): still online, and told apart as in a match. Nobody can ask until he is back.
    inMatch(key) { field = true; H = { me: () => key, name: () => '', busy: () => true, saved: () => true, keep() {}, changed() {} }; sync(); }, list: () => up ? Object.keys(here).filter(k => k !== as) : [], ready: () => up,
    offer: choose
  };
})(typeof window !== 'undefined' ? window : this);
