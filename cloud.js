/* Game accounts: sign in with Google or a username and password, and keep the team on a server (Supabase).
   Only active when the game is hosted outside Claude. Adds one remote adapter to PBStore; the game itself
   keeps saving to the phone first, so a server that cannot be reached never blocks play. */
(function (root) {
  'use strict';
  const URL0 = 'https://drvzwixwoneqbtiozfmt.supabase.co';
  const KEY = 'sb_publishable_gBJ5LzSMCS-PNMijI7Pgsg_7eAxKcr_';   // public by design: row rules protect the data
  const GOOGLE_ON = true;                                         // flip once Google sign-in is set up in Supabase
  const MAIL = '@players.mrandmrswdr3-spec.github.io';                  // usernames ride on a made-up address; no mail is ever sent
  const STORE = 'paintball-manager-account';
  const host = (root.location && root.location.hostname) || '';
  const enabled = !(root.claude && root.claude.use) && !/claude/.test(host) && typeof fetch === 'function';

  const slotNow = () => (root.PBStore && root.PBStore.slot) || 1;
  let sess = null;
  try { sess = JSON.parse(localStorage.getItem(STORE)); } catch (e) { sess = null; }
  const keep = () => { try { if (sess) localStorage.setItem(STORE, JSON.stringify(sess)); else localStorage.removeItem(STORE); } catch (e) { /* ignore */ } };

  async function call(path, opt, token) {
    const o = opt || {};
    const res = await fetch(URL0 + path, {
      method: o.method || 'GET',
      headers: Object.assign({ apikey: KEY, Authorization: 'Bearer ' + (token || KEY), 'Content-Type': 'application/json' }, o.headers || {}),
      body: o.body ? JSON.stringify(o.body) : undefined
    });
    let data = null;
    try { data = await res.json(); } catch (e) { data = null; }
    if (!res.ok) { const err = new Error((data && (data.msg || data.message || data.error_description || data.error)) || ('HTTP ' + res.status)); err.status = res.status; err.code = data && (data.error_code || data.code); throw err; }
    return data;
  }
  function take(d, name) {
    if (!d || !d.access_token || !d.user) throw new Error('No session came back.');
    sess = { at: d.access_token, rt: d.refresh_token, exp: Date.now() + (d.expires_in || 3600) * 1000, id: d.user.id, name: name || nameOf(d.user) };
    keep();
    return sess;
  }
  const nameOf = u => { const e = (u && u.email) || ''; return e.endsWith(MAIL) ? e.slice(0, -MAIL.length) : ((u && u.user_metadata && (u.user_metadata.full_name || u.user_metadata.name)) || e || 'player'); };
  // Renewing the sign-in. A renewal token works once, so two renewals at the same moment (two tabs, or two requests
  // in one tab) used to leave the second one holding a dead token and sign the player out. Now: only one renewal
  // runs at a time, a tab first checks whether another tab already renewed, and a failed renewal signs the player
  // out only if nothing newer has been stored meanwhile.
  const stored = () => { try { return JSON.parse(localStorage.getItem(STORE)); } catch (e) { return null; } };
  const fresh = x => !!(x && x.at && x.rt && x.exp - Date.now() > 60000);
  let renewing = null;
  async function renew() {
    const other = stored();
    if (sess && other && other.id === sess.id && other.rt !== sess.rt && fresh(other)) { sess = other; return sess.at; }   // another tab did it
    const used = sess.rt;
    try { take(await call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: used } }), sess.name); }
    catch (e) {
      const now = stored();
      if (sess && now && now.id === sess.id && now.rt !== used && now.exp > Date.now()) { sess = now; return sess.at; }   // lost the race to another tab; use its result
      if (e.status === 400 || e.status === 401 || e.status === 403) { sess = null; keep(); }
      throw e;
    }
    return sess.at;
  }
  async function token() {
    if (!sess) throw new Error('signed out');
    if (sess.exp - Date.now() > 60000) return sess.at;
    if (!renewing) {
      const run = () => renew();
      const locked = root.navigator && root.navigator.locks && root.navigator.locks.request ? root.navigator.locks.request('paintball-manager-renew', run) : run();   // one tab at a time where the browser can do it
      renewing = Promise.resolve(locked).finally(() => { renewing = null; });
    }
    return renewing;
  }
  // Keep tabs in step: when another tab renews, signs in or signs out, this one follows.
  try { root.addEventListener('storage', e => { if (e.key === STORE) { const x = stored(); if (!x) sess = null; else if (!sess || x.id !== sess.id || x.exp >= sess.exp) sess = x; } }); } catch (e) { /* ignore */ }
  /* Hand-off helpers: a one-time secret, hashed for the lookup key and used to encrypt the sign-in in transit. */
  const PEND = 'paintball-manager-handoff';
  let polling = false;
  const canHand = () => !!(root.crypto && root.crypto.subtle && root.crypto.getRandomValues);
  const pend = () => { try { const x = JSON.parse(localStorage.getItem(PEND)); if (x && x.s && Date.now() - x.t < 10 * 60000) return x; if (x) localStorage.removeItem(PEND); } catch (e) { /* ignore */ } return null; };
  const hex = b => Array.from(b).map(x => x.toString(16).padStart(2, '0')).join('');
  const unhex = t => new Uint8Array((t.match(/../g) || []).map(x => parseInt(x, 16)));
  const digest = async t => new Uint8Array(await root.crypto.subtle.digest('SHA-256', new TextEncoder().encode(t)));
  const sha = async t => hex(await digest(t));
  const keyOf = async secret => root.crypto.subtle.importKey('raw', await digest('k:' + secret), 'AES-GCM', false, ['encrypt', 'decrypt']);
  async function seal(secret, text) { const iv = root.crypto.getRandomValues(new Uint8Array(12)); const ct = new Uint8Array(await root.crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await keyOf(secret), new TextEncoder().encode(text))); return hex(iv) + '.' + hex(ct); }
  async function unseal(secret, blob) { const [iv, ct] = String(blob).split('.'); return new TextDecoder().decode(await root.crypto.subtle.decrypt({ name: 'AES-GCM', iv: unhex(iv) }, await keyOf(secret), unhex(ct))); }
  const clean = n => String(n || '').trim().toLowerCase();
  function check(name, pw) {
    if (!/^[a-z0-9][a-z0-9._-]{2,19}$/.test(name)) return 'Usernames are 3 to 20 letters or numbers, no spaces.';
    if (String(pw || '').length < 6) return 'Passwords need at least 6 characters.';
    return '';
  }
  const friendly = e => {
    const m = String((e && e.message) || ''), c = String((e && e.code) || '');
    if (c === 'user_already_exists' || /already registered/i.test(m)) return 'That username is taken. Sign in, or pick another.';
    if (c === 'invalid_credentials' || /invalid login/i.test(m)) return 'Wrong username or password.';
    if (c === 'weak_password') return 'That password is too easy to guess. Try a longer one.';
    if (/failed to fetch|networkerror|load failed/i.test(m)) return 'Could not reach the server. Your team is still saved on this phone.';
    return m || 'That did not work. Try again.';
  };

  const PBAuth = {
    enabled, google: GOOGLE_ON,
    user() { return sess ? { id: sess.id, name: sess.name } : null; },
    friendly,
    async signUp(name, pw) {
      name = clean(name); const bad = check(name, pw); if (bad) throw new Error(bad);
      const d = await call('/auth/v1/signup', { method: 'POST', body: { email: name + MAIL, password: pw, data: { username: name } } });
      if (!d || !d.access_token) throw new Error('The account was made but could not sign in. Try Sign in.');
      return take(d, name);
    },
    async signIn(name, pw) {
      name = clean(name); const bad = check(name, pw); if (bad) throw new Error(bad);
      return take(await call('/auth/v1/token?grant_type=password', { method: 'POST', body: { email: name + MAIL, password: pw } }), name);
    },
    // Signing in with Google from the Home Screen app. On an iPhone the Google pages open in a separate browser
    // window with its own storage, so the sign-in used to land there and the app stayed signed out. Now the app makes
    // a one-time secret, the browser window encrypts the finished sign-in with it and leaves it on the server for a
    // few minutes, and the app picks it up. The server only ever holds the encrypted copy.
    googleStart() {
      let back = root.location.origin + root.location.pathname, app = false;
      try { app = !!(root.navigator.standalone || (root.matchMedia && root.matchMedia('(display-mode: standalone)').matches)); } catch (e) { app = false; }
      if (app && canHand()) {
        const secret = hex(root.crypto.getRandomValues(new Uint8Array(32)));
        try { localStorage.setItem(PEND, JSON.stringify({ s: secret, t: Date.now() })); } catch (e) { /* ignore */ }
        back += '?handoff=' + secret;
      }
      const url = URL0 + '/auth/v1/authorize?provider=google&prompt=select_account&redirect_to=' + encodeURIComponent(back);   // always let the player pick which Google account
      if (app && canHand()) { let w = null; try { w = root.open(url, '_blank'); } catch (e) { w = null; } if (w) return 'window'; }
      root.location.href = url;
      return 'here';
    },
    handoffPending() { const x = pend(); return !!(x && canHand()); },
    // The app's side: ask the server for the sign-in until it arrives, then call done().
    pollHandoff(done) {
      if (polling) return; const x = pend(); if (!x || !canHand()) return;
      polling = true;
      const stop = () => { polling = false; try { root.document.removeEventListener('visibilitychange', tick); } catch (e) { /* ignore */ } };
      let busy = false;
      async function tick() {
        const now = pend();
        if (!now || now.s !== x.s) { stop(); return; }
        if (busy) return; busy = true;
        try {
          const got = await call('/rest/v1/rpc/handoff_take', { method: 'POST', body: { k: await sha('h:' + x.s) } });
          if (got) { const v = JSON.parse(await unseal(x.s, got)); if (v && v.at && v.rt && v.id) { sess = v; keep(); try { localStorage.removeItem(PEND); } catch (e) { /* ignore */ } stop(); done(); return; } }
        } catch (e) { /* try again on the next tick */ }
        busy = false;
        if (polling) setTimeout(tick, 2500);
      }
      try { root.document.addEventListener('visibilitychange', tick); } catch (e) { /* ignore */ }
      tick();
    },
    // Coming back from Google: the session arrives in the address after the #.
    async finishRedirect() {
      const h = (root.location && root.location.hash) || '';
      if (h.indexOf('access_token=') < 0 && h.indexOf('error') < 0) return null;
      const p = new URLSearchParams(h.slice(1));
      const secret = ((/[?&]handoff=([0-9a-f]{64})(?:&|$)/.exec(root.location.search || '') || [])[1]) || '';
      try { root.history.replaceState(null, '', root.location.pathname); } catch (e) { /* ignore */ }
      if (!p.get('access_token')) throw new Error(p.get('error_description') || 'Google sign-in did not finish.');
      const u = await call('/auth/v1/user', {}, p.get('access_token'));
      const mine = pend();
      take({ access_token: p.get('access_token'), refresh_token: p.get('refresh_token'), expires_in: +p.get('expires_in') || 3600, user: u });
      if (!secret || !canHand()) return sess;
      if (mine && mine.s === secret) { try { localStorage.removeItem(PEND); } catch (e) { /* ignore */ } return sess; }   // it came back into the app itself
      // This is the browser window, not the app: pass the sign-in to the app and forget it here.
      await call('/rest/v1/rpc/handoff_put', { method: 'POST', body: { k: await sha('h:' + secret), p: await seal(secret, JSON.stringify(sess)) } }, sess.at);
      sess = null; keep();
      return { handed: true };
    },
    // The teams saved under this account, one line per slot.
    async teams() { return call('/rest/v1/saves?select=slot,name:data->>name,wins:data->>wins,losses:data->>losses,week:data->>week&order=slot', {}, await token()); },
    // Time played: adds seconds to today's line for this account. The server caps each report.
    async logPlay(secs) { if (!sess) return; return call('/rest/v1/rpc/log_play', { method: 'POST', body: { s: Math.round(secs) } }, await token()); },
    // Usage: which screens this device opened and how far it got. Works signed out too; no name is attached then.
    async logUse(dev, screen, step, tabs, secs, ref) { return call('/rest/v1/rpc/log_use', { method: 'POST', body: { d: dev, screen, st: step, t: tabs, s: Math.round(secs), r: ref || null } }, sess ? await token() : undefined); },
    async ownerUsage() { if (!sess) return null; return call('/rest/v1/rpc/owner_usage', { method: 'POST', body: {} }, await token()); },
    // Suggestion box: a signed-in player sends an idea and sees his own back with its status and any reply.
    async sendIdea(row) { return call('/rest/v1/ideas', { method: 'POST', headers: { Prefer: 'return=minimal' }, body: Object.assign({ user_id: sess.id }, row) }, await token()); },
    async myIdeas() { if (!sess) return []; return call('/rest/v1/ideas?select=id,body,at,status,reply&order=at.desc&limit=20', {}, await token()); },
    async ownerIdeas() { if (!sess) return null; return call('/rest/v1/rpc/owner_ideas', { method: 'POST', body: {} }, await token()); },
    async ownerIdeaSet(i, st, rk, rp) { return call('/rest/v1/rpc/owner_idea_set', { method: 'POST', body: { i, st, rk, rp: rp || null } }, await token()); },
    // The owner's report. Comes back null for everyone but the owner's account.
    async ownerReport() { if (!sess) return null; return call('/rest/v1/rpc/owner_report', { method: 'POST', body: {} }, await token()); },
    async board() { return call('/rest/v1/board?select=user_id,slot,name,color,wins,losses,titles,tier,rating,week&order=tier.desc,titles.desc,wins.desc,rating.desc&limit=50', {}, await token()); },
    async signOut() {
      const t = sess && sess.at; sess = null; keep();
      if (t) { try { await call('/auth/v1/logout', { method: 'POST' }, t); } catch (e) { /* already gone */ } }
    }
  };

  if (enabled && root.PBStore) {
    const was = root.PBStore.mayHaveRemote;
    root.PBStore.mayHaveRemote = () => was() || !!sess;
    root.PBStore.remotes.push(async function gameAccount() {
      if (!sess) return null;
      return {
        name: 'your game account',
        async read() {
          const rows = await call('/rest/v1/saves?select=data&slot=eq.' + slotNow(), {}, await token());
          return rows && rows.length ? JSON.stringify(rows[0].data) : null;
        },
        async write(json, meta) {
          await call('/rest/v1/saves?on_conflict=user_id,slot', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
            body: { user_id: sess.id, slot: slotNow(), data: JSON.parse(json), t: meta.t, updated_at: new Date().toISOString() } }, await token());
          if (meta.board) { try { await call('/rest/v1/board?on_conflict=user_id,slot', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: Object.assign({ user_id: sess.id, slot: slotNow(), updated_at: new Date().toISOString() }, meta.board) }, await token()); } catch (e) { /* the leaderboard line can wait for the next save */ } }
        },
        // Deleting a team removes its save and its leaderboard line.
        async clear() {
          const sl = slotNow(), tk = await token();
          await call('/rest/v1/saves?user_id=eq.' + sess.id + '&slot=eq.' + sl, { method: 'DELETE' }, tk);
          try { await call('/rest/v1/board?user_id=eq.' + sess.id + '&slot=eq.' + sl, { method: 'DELETE' }, tk); } catch (e) { /* the save is gone; the board line goes on the next try */ }
        }
      };
    });
  }
  root.PBAuth = PBAuth;
})(typeof window !== 'undefined' ? window : globalThis);
