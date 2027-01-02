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
  let sess = null, canStore = true;            // canStore: this browser really keeps what we write (private windows may not)
  try { sess = JSON.parse(localStorage.getItem(STORE)); } catch (e) { sess = null; }
  const keep = () => { try { if (sess) localStorage.setItem(STORE, JSON.stringify(sess)); else localStorage.removeItem(STORE); canStore = true; } catch (e) { canStore = false; } };
  /* A short diary of sign-in events on this device (signed in, renewed, signed out and why), for the Account screen.
     It is how a sign-out that "just happened" can be explained afterwards. Never a token, never a password. */
  const LOG = 'paintball-manager-signin-log', LOST = 'paintball-manager-signin-lost';
  const jget = k => { try { return JSON.parse(localStorage.getItem(k)); } catch (e) { return null; } };
  const jset = (k, v) => { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } };
  function note(e, more) {
    const list = Array.isArray(jget(LOG)) ? jget(LOG) : [], row = Object.assign({ t: Date.now(), e }, more || {});
    if (list.length && list[list.length - 1].e === e && (e === 'renew' || e === 'fail')) list[list.length - 1] = Object.assign(row, { n: (list[list.length - 1].n || 1) + 1 });   // a run of the same thing is one line with a count
    else list.push(row);
    jset(LOG, list.slice(-12));
  }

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
    sess = { at: d.access_token, rt: d.refresh_token, exp: Date.now() + (d.expires_in || 3600) * 1000, id: d.user.id, name: name || nameOf(d.user), mail: mailOf(d.user), how: howOf(d.user) };
    keep();
    return sess;
  }
  const nameOf = u => { const e = (u && u.email) || ''; return e.endsWith(MAIL) ? e.slice(0, -MAIL.length) : ((u && u.user_metadata && (u.user_metadata.full_name || u.user_metadata.name)) || e || 'player'); };
  // Which account this is, in words the player can check: a Google account shows its address, a username account shows none
  // (its address is made up). Two Google accounts can carry the same name, so the name alone does not say which one this is.
  const mailOf = u => { const e = (u && u.email) || ''; return e.endsWith(MAIL) ? '' : e; };
  const howOf = u => { const e = (u && u.email) || ''; return e.endsWith(MAIL) ? 'username' : ((u && u.app_metadata && u.app_metadata.provider) || 'google'); };
  /* Renewing the sign-in. A renewal token works once. The server forgives the same token for ten seconds and forgives the
     one just before the newest (an answer that never arrived), but a token older than that ends the sign-in for every
     window that holds it. So the rule here is: ALWAYS renew with the newest token this browser has stored, never with
     the one this page happens to remember. A page that slept in the background while another tab renewed twice used to
     break that rule (12/28) and signed the player out everywhere.
     Also: only one renewal runs at a time, a failed renewal looks once more at what is stored before giving up, no
     connection never signs anyone out, and when the server really has ended the sign-in the reason is written down. */
  const stored = () => { try { return JSON.parse(localStorage.getItem(STORE)); } catch (e) { return null; } };
  const fresh = x => !!(x && x.at && x.rt && x.exp - Date.now() > 60000);
  const watchers = [];
  // Catch up with what is stored: another tab may have renewed, signed out, or signed in as someone else.
  function sync() {
    if (!canStore) return;                                   // nothing we write is kept here, so what is stored says nothing
    const x = stored(), was = sess ? sess.id : null;
    if (!x || !x.rt) { if (sess) sess = null; }
    else if (!sess || x.id !== sess.id || (x.rt !== sess.rt && x.exp >= sess.exp)) sess = x;
    const now = sess ? sess.id : null;
    if (now !== was) watchers.forEach(f => { try { f(now, was); } catch (e) { /* ignore */ } });
  }
  const ended = e => e && (e.status === 400 || e.status === 401 || e.status === 403);
  const ask = rt => call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: rt } });
  let renewing = null;
  async function renew() {
    sync();
    if (!sess) throw new Error('signed out');
    if (fresh(sess)) return sess.at;                         // another tab already did it
    const who = sess.id, used = sess.rt;
    try { take(await ask(used), sess.name); note('renew'); return sess.at; }
    catch (e) {
      let err = e;
      sync();                                                // did another tab renew while this request was out?
      if (sess && sess.id === who && sess.rt !== used) {
        if (fresh(sess)) return sess.at;
        try { take(await ask(sess.rt), sess.name); note('renew'); return sess.at; } catch (e2) { err = e2; }
      }
      if (ended(err) && sess && sess.id === who) {           // the server has ended this sign-in: say so, and remember why
        const why = String(err.code || err.message || err.status || '').slice(0, 80);
        note('out', { why, who: sess.name, mail: sess.mail || '', how: sess.how || '' });
        jset(LOST, { t: Date.now(), who: sess.name, mail: sess.mail || '', how: sess.how || '', why });
        sess = null; keep();
        watchers.forEach(f => { try { f(null, who); } catch (x) { /* ignore */ } });
      } else if (!ended(err)) note('fail', { why: String(err.message || err.status || '').slice(0, 80) });
      throw err;
    }
  }
  async function token() {
    sync();
    if (!sess) throw new Error('signed out');
    if (sess.exp - Date.now() > 60000) return sess.at;
    if (!renewing) {
      const run = () => renew();
      const locked = root.navigator && root.navigator.locks && root.navigator.locks.request ? root.navigator.locks.request('paintball-manager-renew', run) : run();   // one tab at a time where the browser can do it
      renewing = Promise.resolve(locked).finally(() => { renewing = null; });
    }
    return renewing;
  }
  // Keep tabs in step: when another tab renews, signs in or signs out, this one follows. A page that was asleep does not
  // hear those changes, so it also catches up every time it is shown again.
  try {
    root.addEventListener('storage', e => { if (!e || e.key === STORE || e.key == null) sync(); });
    root.addEventListener('pageshow', sync);
    root.addEventListener('focus', sync);
    if (root.document && root.document.addEventListener) root.document.addEventListener('visibilitychange', () => { if (root.document.visibilityState !== 'hidden') sync(); });
  } catch (e) { /* ignore */ }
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
    user() { return sess ? { id: sess.id, name: sess.name, mail: sess.mail || '', how: sess.how || '' } : null; },
    friendly,
    // Told when the signed-in account changes under this page (another tab signed out, or in as someone else).
    onChange(f) { if (typeof f === 'function') watchers.push(f); },
    // The last time the server ended the sign-in on this device (not the player signing out), until someone signs in again.
    lost() { const x = jget(LOST); return !sess && x && x.who ? x : null; },
    clearLost() { jset(LOST, null); },
    // The sign-in diary, newest last, and where this page is running (the Home Screen app keeps its own sign-in).
    log() { const x = jget(LOG); return Array.isArray(x) ? x : []; },
    where() { let app = false; try { app = !!(root.navigator.standalone || (root.matchMedia && root.matchMedia('(display-mode: standalone)').matches)); } catch (e) { app = false; } return app ? 'app' : 'browser'; },
    async signUp(name, pw) {
      name = clean(name); const bad = check(name, pw); if (bad) throw new Error(bad);
      const d = await call('/auth/v1/signup', { method: 'POST', body: { email: name + MAIL, password: pw, data: { username: name } } });
      if (!d || !d.access_token) throw new Error('The account was made but could not sign in. Try Sign in.');
      take(d, name); jset(LOST, null); note('in', { how: 'new username', who: sess.name });
      return sess;
    },
    async signIn(name, pw) {
      name = clean(name); const bad = check(name, pw); if (bad) throw new Error(bad);
      take(await call('/auth/v1/token?grant_type=password', { method: 'POST', body: { email: name + MAIL, password: pw } }), name);
      jset(LOST, null); note('in', { how: 'username', who: sess.name });
      return sess;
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
      // Signed out by the server, not by him: go straight back to the same Google account. Any other time he picks which one.
      const L = this.lost && this.lost(), hint = L && L.how === 'google' && L.mail ? 'login_hint=' + encodeURIComponent(L.mail) : 'prompt=select_account';
      const url = URL0 + '/auth/v1/authorize?provider=google&' + hint + '&redirect_to=' + encodeURIComponent(back);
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
          if (got) { const v = JSON.parse(await unseal(x.s, got)); if (v && v.at && v.rt && v.id) { sess = v; keep(); jset(LOST, null); note('in', { how: 'google, passed to the app', who: sess.name, mail: sess.mail || '' }); try { localStorage.removeItem(PEND); } catch (e) { /* ignore */ } stop(); done(); return; } }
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
      if (!p.get('access_token')) { note('fail', { why: ('google: ' + (p.get('error_description') || p.get('error') || 'did not finish')).slice(0, 80) }); throw new Error(p.get('error_description') || 'Google sign-in did not finish.'); }
      const u = await call('/auth/v1/user', {}, p.get('access_token'));
      const mine = pend();
      take({ access_token: p.get('access_token'), refresh_token: p.get('refresh_token'), expires_in: +p.get('expires_in') || 3600, user: u });
      if (!secret || !canHand()) { jset(LOST, null); note('in', { how: 'google', who: sess.name, mail: sess.mail || '' }); return sess; }
      if (mine && mine.s === secret) { try { localStorage.removeItem(PEND); } catch (e) { /* ignore */ } jset(LOST, null); note('in', { how: 'google', who: sess.name, mail: sess.mail || '' }); return sess; }   // it came back into the app itself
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
    async board() { return call('/rest/v1/board?select=user_id,slot,name,color,wins,losses,titles,tier,rating,week&order=tier.desc,titles.desc,wins.desc,rating.desc&limit=500', {}, await token()); },
    // Mini-game bests, asked for on their own: a server without those columns still gives the rest of the leaderboard.
    // Everyone's own 3D record, on its own for the same reason as the scores: a server without the column still gives the rest.
    async people() { return call('/rest/v1/board?select=user_id,slot,you&you=not.is.null&limit=500', {}, await token()); },
    async scores(since) { return call('/rest/v1/board?select=user_id,slot,g_tg,g_call,g_beat' + (since ? '&updated_at=gte.' + since : '') + '&or=(g_tg.gt.0,g_call.gt.0,g_beat.gt.0)&limit=500', {}, await token()); },
    // Only this device. Without scope=local the server ends the sign-in on every phone and computer the account is on.
    async signOut() {
      const t = sess && sess.at; if (sess) note('out', { why: 'you signed out', who: sess.name }); jset(LOST, null); sess = null; keep();
      if (t) { try { await call('/auth/v1/logout?scope=local', { method: 'POST' }, t); } catch (e) { /* already gone */ } }
    }
  };

  if (enabled && root.PBStore) {
    const was = root.PBStore.mayHaveRemote;
    root.PBStore.mayHaveRemote = () => was() || !!sess;
    root.PBStore.remotes.push(async function gameAccount() {
      if (!sess) return null;
      // This adapter belongs to ONE account. If the account changes under this page (another tab signed in as someone
      // else), it stops, so this page's team is never written into a different account's save.
      let sent = '', sentYou = '';
      const uid = sess.id, mine = tk => { if (!sess || sess.id !== uid) throw new Error('account changed'); return tk; };
      return {
        name: 'your game account',
        async read() {
          const rows = await call('/rest/v1/saves?select=data&slot=eq.' + slotNow(), {}, mine(await token()));
          return rows && rows.length ? JSON.stringify(rows[0].data) : null;
        },
        async write(json, meta) {
          await call('/rest/v1/saves?on_conflict=user_id,slot', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
            body: { user_id: uid, slot: slotNow(), data: JSON.parse(json), t: meta.t, updated_at: new Date().toISOString() } }, mine(await token()));
          let line = false;
          if (meta.board) { try { await call('/rest/v1/board?on_conflict=user_id,slot', { method: 'POST', headers: { Prefer: 'resolution=merge-duplicates,return=minimal' }, body: Object.assign({ user_id: uid, slot: slotNow(), updated_at: new Date().toISOString() }, meta.board) }, mine(await token())); line = true; } catch (e) { /* the leaderboard line can wait for the next save */ } }
          // Mini-game bests go on that line separately, and only when they change. A server without the columns answers 400: leave it until the next visit.
          const now = meta.scores && JSON.stringify(meta.scores);
          if (line && now && now !== sent) { try { await call('/rest/v1/board?user_id=eq.' + uid + '&slot=eq.' + slotNow(), { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: meta.scores }, mine(await token())); sent = now; } catch (e) { if (e && e.status === 400) sent = now; } }
          const yo = 'you' in meta && JSON.stringify(meta.you);
          if (line && yo && yo !== sentYou) { try { await call('/rest/v1/board?user_id=eq.' + uid + '&slot=eq.' + slotNow(), { method: 'PATCH', headers: { Prefer: 'return=minimal' }, body: { you: meta.you } }, mine(await token())); sentYou = yo; } catch (e) { if (e && e.status === 400) sentYou = yo; } }
        },
        // Deleting a team removes its save and its leaderboard line.
        async clear() {
          const sl = slotNow(), tk = mine(await token());
          await call('/rest/v1/saves?user_id=eq.' + uid + '&slot=eq.' + sl, { method: 'DELETE' }, tk);
          try { await call('/rest/v1/board?user_id=eq.' + uid + '&slot=eq.' + sl, { method: 'DELETE' }, tk); } catch (e) { /* the save is gone; the board line goes on the next try */ }
        }
      };
    });
  }
  root.PBAuth = PBAuth;
})(typeof window !== 'undefined' ? window : globalThis);
