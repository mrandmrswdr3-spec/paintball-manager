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
  async function token() {
    if (!sess) throw new Error('signed out');
    if (sess.exp - Date.now() > 60000) return sess.at;
    try { take(await call('/auth/v1/token?grant_type=refresh_token', { method: 'POST', body: { refresh_token: sess.rt } }), sess.name); }
    catch (e) { if (e.status === 400 || e.status === 401 || e.status === 403) { sess = null; keep(); } throw e; }
    return sess.at;
  }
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
    googleStart() {
      const back = root.location.origin + root.location.pathname;
      root.location.href = URL0 + '/auth/v1/authorize?provider=google&prompt=select_account&redirect_to=' + encodeURIComponent(back);   // always let the player pick which Google account
    },
    // Coming back from Google: the session arrives in the address after the #.
    async finishRedirect() {
      const h = (root.location && root.location.hash) || '';
      if (h.indexOf('access_token=') < 0 && h.indexOf('error') < 0) return null;
      const p = new URLSearchParams(h.slice(1));
      try { root.history.replaceState(null, '', root.location.pathname + root.location.search); } catch (e) { /* ignore */ }
      if (!p.get('access_token')) throw new Error(p.get('error_description') || 'Google sign-in did not finish.');
      const u = await call('/auth/v1/user', {}, p.get('access_token'));
      return take({ access_token: p.get('access_token'), refresh_token: p.get('refresh_token'), expires_in: +p.get('expires_in') || 3600, user: u });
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
