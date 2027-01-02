/* Paintball manager UI: screens, saving, and the animated match. Game rules live in engine.js (PB). */
(function () {
  'use strict';
  const $ = s => document.querySelector(s);
  const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const money = n => '$' + Math.round(n).toLocaleString('en-US');
  const first = n => String(n).split(' ')[0];
  const R = Math.random;
  const BLUE = '#1b7fd4';
  const COLORS = ['#e0245e', '#e8590c', '#7b3fe4', '#4c8a00', BLUE];
  const COLOR_NAME = { '#e0245e': 'pink', '#e8590c': 'orange', '#7b3fe4': 'purple', '#4c8a00': 'green', '#1b7fd4': 'blue' };
  // Opponents wear blue, unless you do: then they wear orange.
  const themColor = () => (S && S.color === BLUE) ? '#e8590c' : BLUE;
  const themLight = () => (S && S.color === BLUE) ? '#ff9a5c' : '#5db2f5';
  const WEAR = 'Uniform, shoes, masks';   // what the books call it
  const STAT = { spd: 'SPD', acc: 'ACC', sta: 'STA' };
  const STAT_LONG = { spd: 'Speed', acc: 'Accuracy', sta: 'Stamina' };

  let S = null;            // saved game state
  let tab = 'hq';
  let ui = { pickSlot: -1, armed: '', setupColor: COLORS[0], setupName: '', openMk: 0, giveMk: 0, slotPick: '', shopTab: 'markers', codeOpen: false, loadOpen: false, loadText: '', loadErr: '', player: 0, teamTab: 'players', pickMk: false, marker: 0, mkSlot: 'barrel', meetOpen: null, tour: -1, obPlan: '', obStep: 0, toasts: [], achOpen: false };
  let match = null;        // playback state, never saved

  // Saving happens in two places: this device's browser storage, and (when signed in to Claude) the player's own account record.
  function saveLocal() { PBStore.saveLocal(S); }
  function save() { if (!S) return; if (!S.ok) { const c = consent(); if (c) S.ok = c; } if (typeof ensureNums === 'function') ensureNums(); checkAch(); S.t = Date.now(); saveLocal(); cloudPush(); }
  // Bring a team saved by an earlier build up to date without losing anything.
  function migrate(s) {
    if (!s || s.v !== 1) return null;
    if ((s.payV || 0) < 2) { (s.players || []).forEach(p => { const j = p.job; if (!j || !j.f || !PB.FIELDS[j.f]) return; const F = PB.FIELDS[j.f], l = Math.max(0, Math.min(F.pay.length - 1, j.l | 0)), m = Math.round(F.pay[l] * Math.pow(1 + PB.STAR_PAY, j.x | 0) * 1000) / 1000; if (m > j.m) j.m = m; }); s.payV = 2; }
    if (s.moodSeen == null && s.hired && s.hired.mgr > 0) s.moodSeen = 1;
    if (s.lad && !s.open) { if (s.lad.tg == null) s.lad.tg = 0; if (s.lad.t0 != null && s.lad.fans == null) s.lad.fans = s.lad.t0; }   // a team already playing: the new rung names are not news to it
    if (!s.markers) {
      const old = (s.gear && s.gear.marker) || 0;
      s.markers = s.players.map((p, i) => Object.assign(PB.newMarker(i + 1, p.id), { barrel: Math.min(3, old), trigger: old > 3 ? 1 : 0 }));
      s.nextMk = s.markers.length + 1;
    }
    // Markers used to carry upgrade levels (0-3). Turn each level into the matching real part.
    const LV = { barrel: ['b0', 'b1', 'b3', 'b4'], feeder: ['f0', 'f1', 'f3', 'f4'], trigger: ['t0', 't1', 't2', 't3'], tank: ['k0', 'k1', 'k3', 'k4'] };
    s.markers.forEach(m => {
      if (!m.model) m.model = 'm0';
      PB.PART_SLOTS.forEach(k => { if (typeof m[k] === 'number') m[k] = LV[k][Math.max(0, Math.min(3, m[k]))]; else if (!PB.ITEM[m[k]]) m[k] = PB.STOCK[k]; });
    });
    if (!s.bag) s.bag = {};
    s.players.concat(s.market || []).forEach(p => { if (!p.job) p.job = PB.makeJob(p.id * 7 + p.name.length); });
    if (s.gear) delete s.gear.marker;
    if (s.gear && !s.gear.deal) s.gear.deal = PB.labVer(s.gear, 'shoe') > 0 || (s.gear.proj && s.gear.proj.k === 'shoe') ? { shoe: 1 } : {};   // a team that already built a shoe with the partner has signed
    // 12/31: every piece of gear has its own lab. The one project a team had running carries over to its piece.
    if (s.gear && !s.gear.projs) s.gear.projs = {};
    if (s.gear && s.gear.proj) { const o = s.gear.proj; if (PB.LABS[o.k] && !s.gear.projs[o.k]) s.gear.projs[o.k] = { f: o.f || o.k, w: o.w }; delete s.gear.proj; }
    if (s.gear && s.gear.deal && !('kit' in s.gear.deal) && (PB.labVer(s.gear, 'kit') > 0 || s.gear.projs.kit)) s.gear.deal.kit = 1;
    if (s.gear && s.gear.deal && !('mask' in s.gear.deal) && (PB.labVer(s.gear, 'mask') > 0 || s.gear.projs.mask)) s.gear.deal.mask = 1;   // a team that already worked with the mask partner has signed
    if (s.labDone && !Array.isArray(s.labDone)) s.labDone = [s.labDone];
    // 1/1/27, the Lab: research is paid by the week. A project already paid for in full is done when this week ends.
    if (s.gear && s.gear.projs) Object.keys(s.gear.projs).forEach(k => { const o = s.gear.projs[k]; if (o && o.d == null) s.gear.projs[k] = { f: o.f || k, d: 1 }; });
    if (s.rd == null) s.rd = 0;
    // v181: scopes have their own lab and sponsor. Research begun in the marker lab (v180) moves over, already signed.
    if (s.gear) { const g = s.gear, o = (g.projs || {}).mark, on = o && o.f === 'scope';
      if (on) { g.projs.scope = { f: 'scope', d: o.d || 0 }; if (o.off) g.projs.scope.off = 1; delete g.projs.mark; }
      if ((on || (g.lab && g.lab.scope > 0)) && !(g.deal && g.deal.scope)) g.deal = Object.assign({}, g.deal, { scope: 1 }); }
    delete s.budget;      // the Budget page only kept score
    // "Team gear" is gone as a name; the books say what it was.
    const rename = o => { if (!o || typeof o !== 'object') return; if (Array.isArray(o)) { o.forEach(rename); return; } if (o.c === 'Team gear') o.c = WEAR; Object.keys(o).forEach(k => { const nk = k.replace('Team gear', WEAR); if (nk !== k) { o[nk] = o[k]; delete o[k]; } rename(o[nk]); }); };
    [s.wk, s.pnl, s.books].forEach(rename);
    if (s.day == null) s.day = s.tour ? PB.PREP_DAYS + 1 : 1;
    if (!s.jobs) s.jobs = {};
    if (!('dayLog' in s)) s.dayLog = null;
    if (!s.staff) s.staff = { coach: 0, tech: 0, scout: 0 };
    PB.STAFF_ORDER.forEach(k => { if (!s.staff[k]) s.staff[k] = 0; });
    if (!s.hired) s.hired = Object.assign({}, s.staff);
    { const RENAMED = [['Dorito Dust', 'Wedge Dust'], ['Bunker Kings', 'Bunker Badgers'], ['Squeegee Squad', 'Squeegee Sharks']];   // opponent teams whose names turned out to be real brands (a snack, a paintball gear maker, a window-cleaning chain)
      const fix = o => { if (o && typeof o === 'object') Object.keys(o).forEach(k => { if (typeof o[k] === 'string') RENAMED.forEach(r => { if (o[k].indexOf(r[0]) >= 0) o[k] = o[k].split(r[0]).join(r[1]); }); else fix(o[k]); }); }; fix(s.lg); fix(s.tour); fix(s.last); fix(s.lostTo); fix(s.lgLast); }
    if (!s.crew) s.crew = {};   // staff became people: anyone already hired gets a name and keeps his level
    PB.STAFF_ORDER.forEach(k => { if (s.hired[k] == null) s.hired[k] = 0; if (k !== 'field' && s.hired[k] > 0 && !s.crew[k]) s.crew[k] = { n: PB.staffName(Math.random), lv: s.hired[k], xp: 0 }; if (k !== 'field' && !(s.hired[k] > 0)) delete s.crew[k]; });
    if (s.fans == null) { s.fans = s.open ? 0 : (s.wins || 0) * 8 + (s.trophies || []).reduce((a, n, i) => a + (n || 0) * (i + 1) * 40, 0); s.merch = 0; }
    if (!s.season) {   // seasons arrived later: every World Cup already won counts as a finished season
      const cups = (s.trophies && s.trophies[PB.TIERS.length - 1]) || 0;
      s.cups = []; for (let i = 1; i <= cups; i++) s.cups.push({ s: i });
      s.season = cups + 1; s.s0 = { w: s.wins || 0, l: s.losses || 0, wk: s.week || 1 };
    }
    // 12/31: the league is played against the fixed world teams. A season under way keeps its table; only who the four are changes.
    if (s.lg && s.lg.rivals && s.lg.rivals.some(r => r.world == null)) { const was = s.lg.rivals; s.lg.rivals = lgRivals(PB.clamp(s.lg.div | 0, 0, 5)); s.lg.rivals.forEach((r, i) => { r.w = (was[i] || {}).w || 0; r.l = (was[i] || {}).l || 0; }); }
    if (s.cx && s.cx.v !== 2) {   // 12/30: building prices went up and turf costs money. What a team already has, it keeps, at what it paid.
      const o = Object.assign({}, s.cx.lv); (s.cx.jobs || (s.cx.job ? [s.cx.job] : [])).forEach(j => { o[j.k] = Math.max(o[j.k] || 0, j.lv || 0); });
      s.cx.old = o; s.cx.oldCrew = s.cx.crew || 1; if (s.cx.surface === 'turf') s.cx.turf = 'kept'; s.cx.v = 2;
    }
    if (s.cx && s.cx.chef && s.cx.chefOld == null) s.cx.chefOld = s.cx.chef;   // 12/31: training a chef got cheaper; what he already paid stays on the balance sheet
    if (!s.wk) s.wk = { work: 0, prize: 0, ach: 0, fee: 0, start: s.cash };
    if (!s.sponsors) s.sponsors = [];
    if (!s.week) s.week = 1;
    if (s.tut == null) s.tut = true;
    if (!s.seen) s.seen = { daylog: 1, team: 1, shop: 1, events: 1, mood: s.hired.mgr > 0 ? 1 : 0, staff: 1 };
    if (!(s.hired && s.hired.mgr > 0)) { s.players.concat(s.market || [], s.obPick || []).forEach(p => { p.mood = 60; }); s.moodLog = null; }   // older teams already know their way around        // teams made before the tour existed have already found their way around
    if (!s.form) s.form = [];
    if (!s.jobBack) s.jobBack = {};
    if (!('lastTier' in s)) s.lastTier = null;
    if (!('moodLog' in s)) s.moodLog = null;
    s.players.concat(s.market || []).forEach(p => {
      if (p.mood == null) p.mood = 60;
      if (p.health == null) p.health = 100;
      if (p.rested == null) p.rested = 0;
      if (!p.wants || !p.wants.length) p.wants = PB.assignWants(PB.rng(p.id * 131 + p.name.length * 17 + 5));
    });
    // Nerve became Stamina, and every player gained Strength, Teamwork and Communication (off until unlocked).
    const sixStats = p => {
      if (p.sta == null) { p.sta = p.nrv == null ? 40 : p.nrv; }
      delete p.nrv;
      if (p.str == null) { const r = PB.rng(p.id * 977 + p.name.length * 31 + 3), o = PB.ovr(p); ['str', 'tw', 'com'].forEach(k => { p[k] = PB.clamp(o + Math.round((r() - 0.5) * 16), 20, 97); }); }
    };
    s.players.concat(s.market || [], s.obPick || []).forEach(sixStats);
    if (s.tour && s.tour.entrants) s.tour.entrants.forEach(t => (t.players || []).forEach(q => { if (q.sta == null) { q.sta = q.nrv == null ? 40 : q.nrv; } delete q.nrv; }));
    [s.jobs, s.jobBack].forEach(o => { if (o) Object.keys(o).forEach(k => { if (o[k] === 'nrv') o[k] = 'sta'; }); });
    if (s.dayLog && s.dayLog.rows) s.dayLog.rows.forEach(r => { if (r && r.sta == null) { r.sta = r.nrv || 0; delete r.nrv; } });
    if (!s.weekPay) s.weekPay = 0;
    if (s.tour && !s.tour.done && !s.tour.oppPlan) { s.tour.oppPlan = PB.oppPlan(Math.random, s.tour.entrants[1].style); s.tour.report = null; s.tour.q = 0; }
    if (!s.gid) s.gid = Math.floor(Math.random() * 1e9).toString(36) + Date.now().toString(36);
    if (!s.t) s.t = 0;
    // Career pay tables changed (doctors earn far more): bring every job on a career step up to today's pay.
    for (const p of (s.players || []).concat(s.market || [], s.obPick || [])) {
      const jb = p && p.job; if (!jb || !jb.f || !PB.FIELDS[jb.f]) continue;
      const F = PB.FIELDS[jb.f], l = Math.max(0, Math.min(6, jb.l | 0));
      jb.m = Math.round(F.pay[l] * Math.pow(1 + PB.STAR_PAY, jb.x | 0) * 1000) / 1000;
    }
    return s;
  }
  function load() { try { return migrate(PBStore.loadLocal()); } catch (e) { /* ignore */ } return null; }

  /* ---------- Account save ---------- */
  // state: 'checking' until the account answers, then 'on' (saving to the account) or 'off' (this device only).
  const cloud = { state: 'checking', remote: null, writing: false, dirty: false, timer: 0, failed: false };
  const played = x => (x.wins || 0) + (x.losses || 0);
  function keepBackup(x) { PBStore.backup(x); }
  function cloudPush() {
    if (cloud.state !== 'on' || !cloud.remote || !S) return;
    cloud.dirty = true;
    if (cloud.timer || cloud.writing) return;
    cloud.timer = setTimeout(async () => {
      cloud.timer = 0;
      if (!S) return;
      cloud.writing = true; cloud.dirty = false;
      try { await cloud.remote.write(JSON.stringify(S), { t: S.t, gid: S.gid, board: boardRow(), scores: scoreRow(), you: youRow() }); cloud.failed = false; }
      catch (e) { cloud.failed = true; }
      cloud.writing = false;
      if (cloud.dirty) cloudPush();
    }, 1200);
  }
  function adopt(x) { S = x; baselineAch(); baselineLad(); ui.tour = S.tut === false && !S.ob ? 0 : -1; saveLocal(); if (!match) render(); }
  function mergeCloud(json) {
    let C = null;
    if (json) { try { C = migrate(JSON.parse(json)); } catch (e) { C = null; } }
    if (!C) { cloudPush(); return; }                     // nothing in the account yet: send this device's team up
    if (!S) { adopt(C); return; }                        // this device is empty: bring the account's team down
    if (match) { cloudPush(); return; }
    if (S.gid === C.gid) { if ((C.t || 0) > (S.t || 0)) adopt(C); else if ((S.t || 0) > (C.t || 0)) cloudPush(); return; }
    // Two different teams: keep the one with more matches played, and keep the other as a backup on this device.
    if (played(C) >= played(S)) { keepBackup(S); adopt(C); } else { keepBackup(C); cloudPush(); }
  }
  async function cloudInit() {
    if (!PBStore.mayHaveRemote()) { cloud.state = 'off'; if (!match) render(); return; }
    const giveUp = setTimeout(() => { if (cloud.state === 'checking') { cloud.state = 'off'; if (!match) render(); } }, 10000);
    try {
      const remote = await PBStore.connect();
      if (!remote) throw new Error('no account save here');
      const json = await remote.read();          // rejects when it cannot tell, so we never overwrite on a guess
      cloud.remote = remote; cloud.state = 'on';
      mergeCloud(json);
      slotsLoad(); playClock(); ownLoad();
    } catch (e) { cloud.state = 'off'; }
    clearTimeout(giveUp);
    if (!match) render();
  }
  const encodeSave = () => 'PB1.' + btoa(unescape(encodeURIComponent(JSON.stringify(S))));
  function decodeSave(text) {
    try {
      const t = String(text).replace(/\s+/g, '');
      if (t.indexOf('PB1.') !== 0) return null;
      return migrate(JSON.parse(decodeURIComponent(escape(atob(t.slice(4))))));
    } catch (e) { return null; }
  }
  // A team that only lives in this browser can be lost. Every couple of weeks, offer a one-tap backup: the save
  // code goes to the phone's share sheet (text it to a parent, drop it in Notes) or to the clipboard.
  const needsBackup = () => cloud.state === 'off' && !S.tour && (S.week || 1) >= 2 && (S.week || 1) - (S.bk || 0) >= 2 && S.bkSkip !== S.week;
  // One card for "this team is only on this device" (12/30): it used to be two, and said phone on a computer.
  const thisDevice = () => deskWide() ? 'this computer' : 'this phone';
  const canSignIn = () => !!(window.PBAuth && window.PBAuth.enabled && !window.PBAuth.user());
  function deviceCard() {
    const due = needsBackup(), sign = canSignIn(); if (!due && !sign) return '';
    return `<div class="card" id="savecard" style="border-color:var(--gold)"><div>${due ? '<b>Back up your team.</b> It' : 'Your team'} is saved on <b>${thisDevice()} only</b>.${sign ? ' Sign in to keep it safe.' : ''}</div>
      <div class="yn">${sign ? '<button class="btn small go" data-tab="acct">Sign in</button>' : ''}<button class="btn small ${sign ? 'ghost' : 'go'}" data-act="backup">Backup code</button>${due ? '<button class="btn small ghost" data-act="backup-later">Later</button>' : ''}</div>
      ${ui.bkMsg ? '<div class="muted">' + esc(ui.bkMsg) + '</div>' : ''}</div>`;
  }
  function doBackup() {
    const code = encodeSave(), done = msg => { S.bk = S.week || 1; ui.bkMsg = msg; saveLocal(); render(); };
    const copy = () => { try { navigator.clipboard.writeText(code).then(() => done('Copied. Paste it into a note or a text to a parent.'), () => { ui.codeOpen = true; ui.bkMsg = 'Copy the code from the Saving card at the bottom of this page.'; render(); }); } catch (e) { ui.codeOpen = true; ui.bkMsg = 'Copy the code from the Saving card at the bottom of this page.'; render(); } };
    if (navigator.share) { try { navigator.share({ title: S.name + ' save code', text: code }).then(() => done('Backed up. Keep that message.'), copy); return; } catch (e) { /* fall through */ } }
    copy();
  }
  // Game account (only when hosted outside Claude): Google or a username and password.
  const acct = { busy: false, err: '', name: '', pw: '' };
  function acctCard() {
    const A = window.PBAuth; if (!A || !A.enabled) return '';
    const u = A.user();
    if (u) return `<div class="card soft"><div class="eyebrow">Account</div><div>Signed in as <b>${esc(u.name)}</b>${acctTag(u)}. ${cloud.state === 'on' ? 'Your team saves to your account and comes back on any phone.' : cloud.state === 'checking' ? 'Checking your account…' : 'The server did not answer, so the team is saving on this phone for now.'}</div>
      <button class="btn small ghost" data-act="acct-out" style="align-self:flex-start">${ui.armed === 'out' ? 'Tap again to sign out' : 'Sign out'}</button></div>`;
    const L = A.lost && A.lost();
    if (L && L.how === 'username' && !acct.name) acct.name = L.who;
    return `<div class="card" style="border-color:var(--you)"><div class="eyebrow">Keep your team safe</div>
      ${L ? `<div id="lostnote"><b>You were signed out of ${esc(L.who)}${L.mail ? ' (' + esc(L.mail) + ')' : ''}.</b> Your team is still on this phone. Sign in ${L.how === 'google' ? 'with Google, using that same address,' : L.how === 'username' ? 'with that username' : 'again'} and it saves to your account again.</div>` : '<div>Sign in and your team is saved to your account. It comes back on any phone, with no save code.</div>'}
      ${A.google ? '<button class="btn go wide" data-act="acct-google">Continue with Google</button>' : ''}
      ${A.google && !ui.userOpen && !acct.name && !acct.err && !acct.busy ? '<button class="btn wide" data-act="user-open">Use a username</button><div class="muted">No email needed. Good for kids.</div></div>' : `
      <label for="acct-name">Username<input type="text" id="acct-name" maxlength="20" autocomplete="username" autocapitalize="none" spellcheck="false" value="${esc(acct.name)}"></label>
      <label for="acct-pw">Password<input type="password" id="acct-pw" maxlength="72" autocomplete="current-password" value="${esc(acct.pw)}"></label>
      ${acct.err ? '<div style="color:var(--bad)">' + esc(acct.err) + '</div>' : ''}
      ${acct.msg ? '<div><b>' + esc(acct.msg) + '</b></div>' : ''}
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="btn small go" data-act="acct-in" ${acct.busy ? 'disabled' : ''}>${acct.busy ? 'Working…' : 'Sign in'}</button><button class="btn small" data-act="acct-up" ${acct.busy ? 'disabled' : ''}>Create account</button></div>
      <div class="muted">New here? Pick a username and password, then tap Create account. Write the password down: there is no reset by email.</div></div>`}`;
  }
  // Which account: a Google account shows its address (two of them can carry the same name), a username account says so.
  const acctTag = u => (u.mail ? ' · ' + esc(u.mail) : '') + (u.how === 'google' ? ' <span class="tag line">Google</span>' : u.how === 'username' ? ' <span class="tag line">Username</span>' : '');
  // HQ: the game signed him out (the server ended the sign-in). Say so, name the account, and offer the way back in.
  function lostCard() {
    const A = window.PBAuth, L = A && A.enabled && A.lost && A.lost(); if (!L) return '';
    return `<div class="card" id="lostcard" style="border-color:var(--bad)"><div class="eyebrow">Signed out</div>
      <div>You were signed out of <b>${esc(L.who)}</b>${L.mail ? ' (' + esc(L.mail) + ')' : ''}. Your team is safe on this phone, but it is not saving to your account.</div>
      <div style="display:grid;grid-template-columns:2fr 1fr;gap:8px"><button class="btn small go" data-tab="acct">Sign in again</button><button class="btn small ghost" data-act="lost-ok">Not now</button></div></div>`;
  }
  // Account screen: what this device knows about its sign-in, for a picture when something goes wrong. No token, no password.
  const browserName = () => { const a = (navigator.userAgent || ''); const os = /iPhone|iPad|iPod/.test(a) ? 'iPhone or iPad' : /Android/.test(a) ? 'Android' : /CrOS/.test(a) ? 'Chromebook' : /Mac OS X/.test(a) ? 'Mac' : /Windows/.test(a) ? 'Windows' : /Linux|X11/.test(a) ? 'Linux' : 'another device'; const b = /Edg\//.test(a) ? 'Edge' : /CriOS|Chrome\//.test(a) ? 'Chrome' : /FxiOS|Firefox\//.test(a) ? 'Firefox' : /Safari\//.test(a) ? 'Safari' : 'other browser'; return b + ' on ' + os; };
  function signinCard() {
    const A = window.PBAuth; if (!A || !A.enabled || !A.log) return '';
    if (!ui.sgOpen) return '<button class="btn ghost small" data-act="sg-toggle" style="align-self:center">Sign-in details</button>';
    const u = A.user(), rows = A.log();
    const when = t => { const d = new Date(t); return (d.getMonth() + 1) + '/' + d.getDate() + ' ' + d.toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' }); };
    const line = x => when(x.t) + ' · ' + (x.e === 'in' ? 'Signed in' + (x.who ? ' as ' + x.who : '') + (x.how ? ' (' + x.how + ')' : '') : x.e === 'renew' ? 'Sign-in renewed' + (x.n > 1 ? ', ' + x.n + ' times' : '') : x.e === 'out' ? 'Signed out: ' + (x.why || 'no reason given') : 'Could not renew' + (x.n > 1 ? ', ' + x.n + ' times' : '') + ': ' + (x.why || ''));
    return `<div class="card soft" id="sgcard"><div class="row"><div class="eyebrow">Sign-in details</div><button class="btn small ghost" data-act="sg-toggle">Hide</button></div>
      <div class="muted">If the game ever signs you out, send a picture of this card.</div>
      <div>${u ? 'Signed in as <b>' + esc(u.name) + '</b>' + acctTag(u) : '<b>Not signed in</b>'}</div>
      <div>This window: <b>${A.where() === 'app' ? 'Home Screen app' : 'browser tab'}</b>, ${esc(browserName())}</div>
      <div>Team: <b>${cloud.state === 'on' ? 'saving to the account' : cloud.state === 'checking' ? 'checking the account' : 'on this device only'}</b> · slot ${PBStore.slot}</div>
      <div class="muted">${rows.length ? rows.slice().reverse().map(x => esc(line(x))).join('<br>') : 'Nothing written down yet.'}</div></div>`;
  }
  // Leaderboard: one public line per account (team name, record, titles). Sent along with every save.
  function boardRow() {
    let best = -1; (S.trophies || []).forEach((n, i) => { if (n > 0) best = i; });
    let rating = 0; try { rating = Math.round(teamRating(3)); } catch (e) { rating = 0; }
    return { name: nameBad(S.name) ? 'Team' : String(S.name || 'Team').slice(0, 24), color: S.color, wins: S.wins || 0, losses: S.losses || 0, titles: (S.trophies || []).reduce((a, n) => a + (n || 0), 0), tier: best + 1, rating, week: S.week || 1 };
  }
  /* ---- Mini-game scores (1/1/27). 100 points a level, so a coach's bonus or a better squad does not change them. The world
     scores start again every Monday at midnight Central. S.mini is this week's: { w: which week, tg, call, beat, won: { tg: 1 } }.
     S.pb is your best ever, and S.crown says which drills you lead the world in this week, as the rankings last had it. ---- */
  const WK0 = Date.UTC(1970, 0, 5, 6), WKMS = 6048e5, wkNow = () => Math.floor((Date.now() - WK0) / WKMS), wkStart = () => new Date(WK0 + wkNow() * WKMS).toISOString();
  const mini = () => S.mini && S.mini.w === wkNow() ? S.mini : { w: wkNow() };
  const CROWN_MIN = 300, CROWN_UP = 3;      // clear level 3 to wear a crown; what it adds to the skill, for every player
  const crowned = k => !!(S.crown && S.crown.w === wkNow() && S.crown[k]);
  const scoreRow = () => { const b = mini(); return { g_tg: b.tg || null, g_call: b.call || null, g_beat: b.beat || null }; };
  const BOARD_MIN = 10;      // matches before a win % is ranked, so 1 win and no losses is not first in the world
  const board = { people: '', scores: '', state: '', rows: [], cpu: true };
  try { board.cpu = localStorage.getItem('paintball-manager-cpu') !== '0'; } catch (e) { /* on */ }
  // Computer teams fill out the ladder so there is always someone to climb past. Same list for everyone, tagged CPU.
  const CPU = PB.WORLD.map(t => ({ cpu: true, user_id: 'cpu' + t.i, world: t.i, name: t.name, tier: [0, 0, 0, 1, 1, 1, 2, 2, 2, 2, 3, 3, 3, 3, 4, 4, 4, 4, 5, 5, 5, 5, 6, 6][t.i], titles: t.titles, wins: 4 + t.i * 3, losses: 8 + t.i, rating: PB.worldTeam(t.i, 3).rating, color: t.color }));
  // Ahead of every other team this week? Then the crown is yours, and the first time each week it comes with a part.
  function crownCheck() {
    const u = window.PBAuth && PBAuth.user(); if (!S || S.ob || !u) return;
    const m = mini(), c = { w: wkNow() }, was = S.crown && S.crown.w === c.w ? S.crown : {};
    ['tg', 'call', 'beat'].forEach(k => { const mine = m[k] || 0, top = Math.max(0, ...board.rows.filter(r => !(r.user_id === u.id && (+r.slot || 1) === PBStore.slot)).map(r => r['g_' + k] || 0)); if (mine >= CROWN_MIN && (mine > top || (mine === top && was[k]))) c[k] = 1; });
    if (['tg', 'call', 'beat'].every(k => !!c[k] === !!was[k])) return;
    S.crown = c;
    ['tg', 'call', 'beat'].forEach(k => {
      if (c[k] && !was[k]) { const won = m.won || {}, it = won[k] ? null : giftPart(Math.max(3, partTier(m[k] / 100) + 1)); if (it) S.mini = Object.assign({}, mini(), { won: Object.assign({}, won, { [k]: 1 }) });
        cheer(PRAC[k].title, [`First in the world at ${PRAC[k].n} this week.`, `+${CROWN_UP} ${STAT_LONG[PRAC[k].s]} for your whole team while you hold it.`, it ? 'Prize: ' + it.name + ', in your gear bag.' : ''], '👑'); }
      else if (!c[k] && was[k]) cheer('You lost a crown', [`Another team beat your ${PRAC[k].n} score. Win it back before Monday.`], '👑');
    });
    save();
  }
  // A free part, better the higher the level: 1 to 4. It goes in the gear bag like one you bought.
  const partTier = lv => lv >= 10 ? 4 : lv >= 7 ? 3 : lv >= 4 ? 2 : 1;
  function giftPart(tier) { const sl = PB.PART_SLOTS[Math.floor(R() * PB.PART_SLOTS.length)], list = PB.CATALOG[sl].filter(x => x.price > 0), it = list[Math.min(list.length, tier) - 1]; S.bag[it.id] = (S.bag[it.id] || 0) + 1; return it; }
  async function boardLoad() {
    const A = window.PBAuth; if (!A || !A.user()) return;
    board.state = 'loading'; render();
    try {
      const ppl = A.people().then(x => { board.people = 'ok'; return Array.isArray(x) ? x : []; }, e => { board.people = e && e.status === 400 ? 'off' : 'err'; return []; });      // 400: no column for it yet
      const got = await Promise.all([A.board(), A.scores(wkStart()).then(x => { board.scores = 'ok'; return x; }, e => { board.scores = e && e.status === 400 ? 'off' : 'err'; return []; })]);      // 400: the server has no score columns yet
      const at = {}; got[1].forEach(r => { at[r.user_id + ':' + r.slot] = r; }); (await ppl).forEach(r => { const k = r.user_id + ':' + r.slot; at[k] = Object.assign({}, at[k], { you: r.you }); });
      board.rows = got[0].map(r => Object.assign({}, r, at[r.user_id + ':' + r.slot])); board.state = 'ok'; if (board.scores === 'ok') crownCheck();
    } catch (e) { board.state = 'err'; }
    render();
  }
  // Who is on right now (live.js): a team is known by its leaderboard line, so its name comes from there, never from a message.
  const keyOf = r => r.user_id + ':' + (+r.slot || 1), rowOf = k => board.rows.find(r => !r.cpu && keyOf(r) === k), LV = () => window.PBLive;
  let liveAsked = 0;
  if (LV()) LV().init({
    me: () => { const A = window.PBAuth, u = A && A.enabled && A.user(); return u && S && !S.ob ? u.id + ':' + PBStore.slot : ''; },
    name: k => { const r = rowOf(k); return r ? r.name : ''; },
    busy: () => !!match,
    saved: () => !!(S && S.live), keep: v => { if (!S) return; if (v) S.live = 1; else delete S.live; save(); },      // the grown-up said yes once: kept with the team, so a new device does not ask again
    changed: () => {
      if (LV().list().some(k => !rowOf(k)) && Date.now() - liveAsked > 60000) { liveAsked = Date.now(); boardLoad(); return; }      // someone the rankings do not have yet
      if (!match && (tab === 'events' || tab === 'hq' || tab === 'play') && !/^(INPUT|TEXTAREA|SELECT)$/.test((document.activeElement || {}).tagName || '')) render();
    }
  });
  // Players (1/1, his words: no links; who is online and who is not, and a Challenge button). Every real team on the
  // leaderboard: online, you play them live in 3D; offline, you play their team run by the computer.
  // Who is online is only known between people who went online themselves (live.js), so until you do, nobody is marked.
  const isOnline = r => !r.cpu && !!LV() && LV().has(keyOf(r));
  function playRows() {
    const A = window.PBAuth, u = A && A.user && A.user(), near = (a, b) => Math.abs(a.rating - teamRating()) - Math.abs(b.rating - teamRating());
    const real = board.rows.filter(r => r && r.name && !r.cpu && !(u && r.user_id === u.id)).sort((a, b) => isOnline(b) - isOnline(a) || near(a, b)).slice(0, 30);
    return real.concat(CPU.slice().sort(near).slice(0, Math.max(0, 4 - real.length)));
  }
  const onCount = () => playRows().filter(isOnline).length;
  function playCard() {
    const A = window.PBAuth, L = LV(), can = !!(L && A && A.enabled), u = can && A.user(), on = !!u && L.isOn();
    if (u && !board.state && !ui.boardAsked) { ui.boardAsked = 1; setTimeout(boardLoad, 0); }
    const why = openStage() < 3 || (S.week || 1) < 2 ? 'Offline teams open in week 2.' : S.tour ? 'Finish this event to play offline teams.' : daysLeft() < CHAL_DAYS ? 'Offline teams need a free day.' : '';
    const top = !can ? '' : !u ? '<div class="row"><span>Sign in to see who is online.</span><button class="btn small go" data-tab="acct">Sign in</button></div>'
      : on ? `<div class="row"><b>${L.ready() ? '<i class="ondot"></i>You are online' : 'Connecting…'}</b><button class="btn small ghost" data-act="live-flip">Go offline</button></div>`
      : '<button class="btn go wide" data-act="live-flip">Go online</button><div class="muted">See who is online, and let them see you.</div>';
    return `<div class="card soft" id="chalcard"><div class="eyebrow">Challenge a team</div>${top}
      ${playRows().map(r => { const o = isOnline(r), busy = o && LV().playing(keyOf(r)), off = busy || !o && !!why; return `<div class="row prow"><span><b>${esc(r.name)}</b>${r.cpu ? ' <span class="tag line">CPU</span>' : ''} <span class="muted">rated ${r.rating}</span><small>${busy ? '<i class="ondot"></i>In a match' : o ? '<i class="ondot"></i>Online · live in 3D' : r.cpu ? CHAL_DAYS + ' day' : (on && L.ready() ? '<i class="ondot off"></i>Offline · ' : '') + 'their CPU team · ' + CHAL_DAYS + ' day'}</small></span><button class="btn small ${off ? '' : 'go'}" data-act="${o ? 'live-ask' : 'chal'}" data-k="${esc(keyOf(r))}" ${off ? 'disabled' : ''}>Challenge</button></div>`; }).join('')}
      ${why ? `<div class="muted">${why}</div>` : ''}</div>`;
  }
  const viewPlay = () => '<h2>Players</h2>' + playCard();
  function boardCard() {
    const A = window.PBAuth; if (!A || !A.enabled) return '';
    const u = A.user();
    if (!u) return '<div class="muted">Sign in to see how your team ranks against other players.</div><button class="btn small go" data-tab="acct" style="align-self:flex-start">Sign in</button>';
    if (!board.state && !ui.boardAsked) { ui.boardAsked = 1; setTimeout(boardLoad, 0); }
    // Every score on one page (12/31): a team a row, a score a column, the best in each column in gold. A tap on a heading sorts by it.
    const isMe = r => r.user_id === u.id && (+r.slot || 1) === PBStore.slot, n = r => (r.wins || 0) + (r.losses || 0), pc = r => n(r) ? r.wins / n(r) : 0, ranked = r => n(r) >= BOARD_MIN;
    const PL = {}; peopleRows(u).forEach(x => { PL[x.id] = x; }); const per = r => r.cpu ? null : PL[r.user_id], kd = r => { const x = per(r); return x && x.all.pts >= PP_MIN ? ratioOf(x.all) : -1; };      // KDR is the person's, all his teams together
    const game = k => r => isMe(r) ? mini()[k] || 0 : r['g_' + k] || 0;      // your own score comes from your team, so a new best shows at once
    const minis = r => ['tg', 'call', 'beat'].reduce((n, k) => n + game(k)(r), 0);
    // Who leads each mini-game this week: the crown goes beside that team's total, and on the game itself when its name is tapped.
    const lead = {}; ['tg', 'call', 'beat'].forEach(k => { lead[k] = Math.max(0, ...board.rows.map(game(k))); }); const crown = k => r => !r.cpu && game(k)(r) >= CROWN_MIN && game(k)(r) === lead[k] ? '👑' : '', crowns = r => ['tg', 'call', 'beat'].map(k => crown(k)(r)).join('');
    const title = (a, b) => b.tier - a.tier || b.titles - a.titles || b.wins - a.wins || b.rating - a.rating;
    const COLS = [['titles', 'Titles', r => r.titles || 0, title, 'Biggest title won first.'],
      ['win', 'Win %', r => ranked(r) ? Math.round(pc(r) * 100) : 0, (a, b) => ranked(b) - ranked(a) || pc(b) - pc(a) || b.wins - a.wins, `${BOARD_MIN} matches to be ranked.`],
      ['str', 'Rating', r => r.rating || 0, (a, b) => b.rating - a.rating, 'Team rating.']]
      .concat([['kdr', 'KDR', r => Math.max(0, Math.round(kd(r) * 100)), (a, b) => kd(b) - kd(a) || ((per(b) || {}).all || YOU0()).pts - ((per(a) || {}).all || YOU0()).pts, `Real people only, by tags for each time out in 3D. ${PP_MIN} points played to be ranked.`],
        ['mini', 'Mini-games', minis, (a, b) => minis(b) - minis(a), `This week: best Shots, Calls and Rhythm added up. Lead one and wear its crown: +${CROWN_UP} to that skill for your whole team. Starts again Monday.`]]);
    const by = COLS.find(c => c[0] === ui.boardBy) || COLS[0], own = board.state === 'ok' ? [Object.assign({}, board.rows.find(isMe), boardRow(), { user_id: u.id, slot: PBStore.slot })] : [], rows = board.rows.filter(r => !isMe(r)).concat(own), all = (by[0] === 'kdr' ? rows.filter(r => per(r) && per(r).slot === (+r.slot || 1)) : rows.concat(board.cpu ? CPU : [])).sort((a, b) => by[3](a, b) || title(a, b));
    const top = {}; COLS.forEach(c => { top[c[0]] = Math.max(0, ...all.map(c[2])); });
    const mine = all.findIndex(isMe);
    const cell = (c, r) => { const v = c[2](r), t = c[0] === 'kdr' ? (v ? (v / 100).toFixed(2) : per(r) && per(r).all.pts ? 'New' : '–') : v ? (c[0] === 'mini' ? crowns(r) : '') + v + (c[0] === 'win' ? '%' : '') : c[0] === 'win' && n(r) ? 'New' : '–'; return `<span class="lbc${c === by ? ' by' : ''}${v && v === top[c[0]] ? ' top' : ''}${v ? '' : ' no'}">${t}</span>`; };
    // A tap on a name: the person's tags, and each mini-game. Yours has the way to your wall.
    const more = r => { const x = per(r) || { all: YOU0(), c: YOU0(), p: YOU0() }; return `<div class="lbmore"><span>${x.all.pts ? `<b>${x.all.tags}</b> tags · <b>${x.all.outs}</b> out · vs computer <b>${kdr(x.c)}</b> · vs people <b>${kdr(x.p)}</b>` : 'Has not played in 3D yet'}</span><span>${['tg', 'call', 'beat'].map(k => `${PRAC[k].b} <b>${crown(k)(r)}${game(k)(r) || '–'}</b>`).join(' · ')}</span>${isMe(r) ? '<button class="btn small ghost" data-act="room" data-k="trophy">See your wall</button>' : ''}</div>`; };
    const row = (r, i) => `<div class="lbrow${isMe(r) ? ' me' : ''}"><span class="lbrank">${i + 1}</span><span class="lbname"><span class="lbdot" style="background:${/^#[0-9a-f]{6}$/i.test(r.color || '') ? r.color : '#888'}"></span>${r.cpu ? `<b>${esc(r.name)}</b><span class="tag line">CPU</span>` : `<button class="lbopen" data-act="board-open" data-k="${esc(keyOf(r))}" aria-expanded="${ui.boardRow === keyOf(r)}"><b>${esc(r.name)}</b></button>`}${!r.cpu && LV() && LV().has(keyOf(r)) && !LV().playing(keyOf(r)) ? `<button class="ontag" data-act="live-offer" data-k="${esc(keyOf(r))}" aria-label="${esc(r.name)} is on. Play live"><i class="ondot"></i>Play</button>` : `<small>${r.wins}–${r.losses}</small>`}</span>${COLS.map(c => cell(c, r)).join('')}${!r.cpu && ui.boardRow === keyOf(r) ? more(r) : ''}</div>`;
    const head = `<div class="row"><b>${mine < 0 ? 'World' : by[0] === 'kdr' ? (kd(all[mine]) < 0 ? 'You are not ranked yet' : 'You are ' + (mine + 1) + ' of ' + all.filter(r => kd(r) >= 0).length) : 'You are ' + (mine + 1) + ' of ' + all.length}</b>${by[0] === 'kdr' ? '' : `<button class="swbtn" role="switch" aria-checked="${board.cpu}" data-act="board-cpu">CPU teams<i></i></button>`}</div>`;
    const body = board.state === 'loading' && !board.rows.length ? '<div class="muted">Loading…</div>' : board.state === 'err' ? '<div class="muted">Could not reach the server. Try again in a bit.</div>'
      : `<div class="lbtable" tabindex="0" role="region" aria-label="World rankings"><div class="lbrow lbhead"><span class="lbrank"></span><span class="lbname">Team</span>${COLS.map(c => `<button data-act="board-by" data-k="${c[0]}" aria-pressed="${c === by}">${c[1]}</button>`).join('')}</div>${all.map(row).join('')}</div>`;
    const note = board.state !== 'ok' ? '' : by[4] + (by[0] === 'kdr' && board.people === 'off' ? ' Other people are not switched on yet.' : by[0] === 'kdr' && board.people === 'err' ? " Could not load other people's." : '') + (by[0] !== 'mini' ? '' : board.scores === 'off' ? " Other players' mini-game scores are not switched on yet." : board.scores === 'err' ? " Could not load other players' mini-game scores." : '');
    return `<div id="boardcard">${head}${body}${note ? `<div class="muted">${note}</div>` : ''}</div>`;
  }
  // League and world in one card, one tap apart.
  /* ---- Your own record (1/1/27, his ask): what the person holding the phone does, whoever he plays as. Only points played in
     3D by hand: c is against the computer, p is live against a person. Simulated and watched points are the player's, not his. ---- */
  const YOU0 = () => ({ m: 0, w: 0, pts: 0, tags: 0, outs: 0 });
  const you = k => Object.assign(YOU0(), ((S.you || {})[k]));
  const youPut = (k, c) => { S.you = Object.assign({}, S.you, { [k]: c }); };
  function youPoint(slot, outs, n, s2, from) { const c = you('c'), two = (o, i) => s2 != null && i >= from; c.pts++; c.tags += outs.filter((o, i) => o.who >= n && (o.by === slot || (two(o, i) && o.by === s2))).length; c.outs += outs.filter((o, i) => o.who === slot || (two(o, i) && o.who === s2)).length; youPut('c', c); }   // s2: the teammate he took over, his from that tag on
  // Live matches leave their points in a box of their own (pvp.js). Take this team's, leave the other teams' for when they are open.
  function youTake() {
    const K = 'paintball-you-pvp'; let q; try { q = JSON.parse(localStorage.getItem(K) || '[]'); } catch (e) { return; }
    if (!Array.isArray(q) || !q.length) return; const mine = q.filter(x => x && x.s === PBStore.slot), c = you('p'); if (!mine.length) return;
    mine.forEach(x => { c.pts++; c.tags += PB.clamp(x.tags | 0, 0, 10); if (x.out) c.outs++; if (x.end) { c.m++; if (x.won) c.w++; } });
    youPut('p', c); save(); try { localStorage.setItem(K, JSON.stringify(q.filter(x => x && x.s !== PBStore.slot))); } catch (e) { /* ignore */ }
  }
  // The record as it goes to the server: against the computer, then against people. Nothing if he has never played in 3D by hand.
  const YK = ['m', 'w', 'pts', 'tags', 'outs'], youRow = () => { const c = you('c'), p = you('p'); return c.pts + p.pts ? YK.map(k => c[k]).concat(YK.map(k => p[k])) : null; };
  /* Every real person, one line each (1/1/27). Somebody with two teams is one person: his teams are added up, under the name of
     the one he has played most. Numbers from other devices are checked. Your own come straight from your team. */
  function peopleRows(u) {
    const sane = a => a && a.length === 10 && [0, 5].every(i => a[i + 1] <= a[i] && a[i] <= a[i + 2] && a[i + 4] <= a[i + 2] && a[i + 3] <= a[i + 2] * 10) ? a : null;      // more outs than points, or more tags than a point has opponents: thrown away
    const by = {}, num = v => { v = Math.round(+v); return v >= 0 ? Math.min(v, 1e6) : 0; };
    board.rows.forEach(r => {
      const me = r.user_id === u.id, now = me && (+r.slot || 1) === PBStore.slot, a = now ? youRow() : sane(Array.isArray(r.you) ? r.you.slice(0, 10).map(num) : null);
      const x = by[r.user_id] || (by[r.user_id] = { id: r.user_id, me, c: YOU0(), p: YOU0(), best: -1 }), pts = a ? (a[2] || 0) + (a[7] || 0) : 0;
      if (a) YK.forEach((k, i) => { x.c[k] += a[i] || 0; x.p[k] += a[i + 5] || 0; });
      if (pts * 1e5 + (r.wins || 0) > x.best) { x.best = pts * 1e5 + (r.wins || 0); x.name = nameBad(r.name) ? 'Team' : r.name; x.slot = +r.slot || 1; }
    });
    return Object.values(by).map(x => { const all = YOU0(); YK.forEach(k => { all[k] = x.c[k] + x.p[k]; }); return Object.assign(x, { all }); });
  }
  const PP_MIN = 10;      // points played before a ratio is ranked, so one lucky tag is not first in the world
  const nth = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th');
  // Everybody's own record by person, and yours with all your teams in it. Without the server, just this team's.
  const people = () => { const A = window.PBAuth, u = A && A.enabled && A.user(); return u && board.rows.length ? peopleRows(u) : []; };
  const yours = () => people().find(x => x.me) || (() => { const c = you('c'), p = you('p'), all = YOU0(); YK.forEach(k => { all[k] = c[k] + p[k]; }); return { me: 1, c, p, all }; })();
  const kdr = x => x.pts ? ratioOf(x).toFixed(2) : '–';
  /* Your wall (1/1/27, his idea): your own 3D record hangs in the trophy room, above the case. Everything at once, nothing to tap. */
  function youWall() {
    const A = window.PBAuth; if (A && A.enabled && A.user() && !board.state && !ui.boardAsked) { ui.boardAsked = 1; setTimeout(boardLoad, 0); }
    const y = yours(), a = y.all, L = people().filter(x => x.all.pts >= PP_MIN).sort((p, q) => ratioOf(q.all) - ratioOf(p.all)), at = L.findIndex(x => x.me), b = S.pb || {};
    const rank = at >= 0 && L.length > 1 ? `${nth(at + 1)} of ${L.length} people` : a.pts < PP_MIN ? `${PP_MIN - a.pts} more point${PP_MIN - a.pts === 1 ? '' : 's'} to be ranked` : 'tags for each time out';
    const side = (n, x, none) => `<div class="frame"><small>${n}</small><b>${kdr(x)}</b><span>${x.pts ? `${x.tags} tags · ${x.outs} out<br>${x.w}–${x.m - x.w} record` : none}</span></div>`;
    return `<section class="youwall c${caseOf(cupsWon())}" id="youwall" aria-label="Your own record">
      <div class="frame big"><small>Your KDR</small><b>${kdr(a)}</b><span>${a.pts ? rank : 'Play a match in 3D. Your record hangs here.'}</span></div>
      ${side('Vs computer', y.c, 'No 3D matches yet')}${side('Vs people', y.p, 'No live matches yet')}
      <div class="frame"><small>Mini-games</small>${['tg', 'call', 'beat'].map(k => `<div><span>${PRAC[k].b}</span><b>${b[k] || '–'}</b></div>`).join('')}</div></section>`;
  }
  // Two boards (1/1): the league and the world, both open. His own record is in the trophy room.
  function rankCard() {
    const world = !!(window.PBAuth && window.PBAuth.enabled);
    const league = lg() ? `<div id="lgtable"><div class="eyebrow">Season standings</div>${lgStandings()}</div>` : `<div class="muted">🔒 The league opens when you win the ${esc(PB.TIERS[0].name)}.</div>`;
    return `<div class="boards${world ? ' two' : ''}" id="rankcard"><div class="card"><h2>League</h2>${league}<button class="btn ghost wide trolink" data-act="room" data-k="trophy">🏆 Trophy room</button></div>${world ? `<div class="card"><h2>World</h2>${boardCard()}${topBtn()}</div>` : ''}</div>`;
  }
  // Team slots: one player, up to three teams. Switching saves this team, then loads the other one.
  const slots = { state: '', rows: [] };
  let clearing = null;   // a team delete on its way to the server; a slot switch waits for it
  async function slotsLoad() {
    const A = window.PBAuth; if (!A || !A.enabled || !A.user()) return;
    slots.state = 'loading';
    try { slots.rows = await A.teams(); slots.state = 'ok'; } catch (e) { slots.state = 'err'; }
    if ((tab === 'acct' || !S) && !match) render();
  }
  // On the new-team screen: a way back to a team in another slot, so an empty slot is never a dead end.
  function otherTeams() {
    const rows = [];
    for (let n = 1; n <= PBStore.slots; n++) {
      if (n === PBStore.slot) continue;
      const t = PBStore.peekLocal(n) || slots.rows.find(r => +r.slot === n);
      if (t && t.name) rows.push(`<button class="btn small" data-act="slot-go" data-n="${n}">Back to ${esc(t.name)}</button>`);
    }
    return rows.length ? `<div class="card soft"><div class="eyebrow">Your other teams</div><div class="muted">This is team slot ${PBStore.slot} of ${PBStore.slots}. Your other teams are untouched.</div>${rows.join('')}</div>` : '';
  }
  function slotsCard() {
    const cur = PBStore.slot, rows = [];
    for (let n = 1; n <= PBStore.slots; n++) {
      const local = n === cur ? S : PBStore.peekLocal(n), remote = slots.rows.find(r => +r.slot === n);
      const t = local && local.name ? { name: local.name, rec: (local.wins || 0) + '–' + (local.losses || 0), week: local.week || 1 } : remote && remote.name ? { name: remote.name, rec: (remote.wins || 0) + '–' + (remote.losses || 0), week: remote.week || 1 } : null;
      rows.push(`<div class="row" style="padding:8px 0;border-top:1px dashed var(--line)"><div><b>${t ? esc(t.name) : 'Empty slot'}</b><br><span class="muted">${t ? 'Record ' + t.rec + ' · week ' + t.week : 'Start a second team here without touching your others.'}</span></div>${n === cur ? '<span class="tag you">Playing</span>' : `<button class="btn small" data-act="slot-go" data-n="${n}">${t ? 'Play' : 'New team'}</button>`}</div>`);
    }
    const manage = ui.renameOpen
      ? `<label for="rename-input">New team name<input type="text" id="rename-input" maxlength="18" value="${esc(S.name)}" autocomplete="off"></label>${ui.nameErr ? '<div style="color:var(--bad)">That name is not allowed. Other players see it, so pick another.</div>' : ''}<div style="display:flex;gap:8px"><button class="btn small go" data-act="rename-go">Save name</button><button class="btn small ghost" data-act="rename-open">Cancel</button></div>`
      : `<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="btn small" data-act="rename-open">Rename ${esc(S.name)}</button><button class="btn small ghost" data-act="reset">${ui.armed === 'reset' ? 'Tap again to delete ' + esc(S.name) + ' for good' : 'Delete ' + esc(S.name)}</button></div>`;
    return `<div class="card"><div class="eyebrow">Your teams</div>${rows.join('')}<div style="border-top:1px dashed var(--line);padding-top:10px;display:flex;flex-direction:column;gap:8px">${manage}<div class="muted">Rename and delete work on the team you are playing. To change another team, tap Play on it first.</div></div></div>`;
  }
  /* ---------- Time played, and the owner's page ---------- */
  // Counts seconds only while the game is on screen with a team loaded, and reports them about once a minute.
  const clockT = { secs: 0, timer: 0 };
  function playFlush() {
    const A = window.PBAuth, n = clockT.secs; if (!A || !A.enabled || !A.user() || n < 5) return;
    clockT.secs = 0; A.logPlay(Math.min(n, 180)).catch(() => {});
  }
  function playClock() {
    const A = window.PBAuth; if (clockT.timer || !A || !A.enabled || !A.user()) return;
    clockT.timer = setInterval(() => {
      if (!window.PBAuth.user()) { clearInterval(clockT.timer); clockT.timer = 0; return; }
      if (S && document.visibilityState === 'visible' && (consent() || {}).track) { clockT.secs++; if (clockT.secs >= 60) playFlush(); }
    }, 1000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible') playFlush(); });
  }
  // Usage: which screen he is on and how far a new player got. Sent with the play-time report, signed in or not,
  // and only if he agreed to it. Signed out it carries a random device id and no name.
  const STEPS = ['Opened the game', 'Reached the team form', 'Played the practice match', 'Met the team', 'Picked the free player', 'Ran a prep day', 'Entered a tournament', 'Played a real match', 'Finished a tournament', 'Won a tournament', 'Won the County Open or better'];
  const use = { tabs: {}, secs: 0, last: '', dirty: false };
  function devId() {
    try { let d = localStorage.getItem('paintball-manager-dev'); if (!d) { d = 'xxxxxxxx-xxxx-4xxx-8xxx-xxxxxxxxxxxx'.replace(/x/g, () => Math.floor(Math.random() * 16).toString(16)); localStorage.setItem('paintball-manager-dev', d); } return d; } catch (e) { return null; }
  }
  const useRef = () => { try { let r = localStorage.getItem('paintball-manager-ref'); if (r == null) { r = ((/[?&]from=([a-z0-9_-]{1,24})/i.exec(location.search) || [])[1] || ''); localStorage.setItem('paintball-manager-ref', r); } return r; } catch (e) { return ''; } };
  function useStep() {
    if (!S) return 1;
    if (S.ob === 'match') return 1;
    if (S.ob && S.ob !== 'match' && S.ob !== 'pick') return 2;
    if (S.ob === 'pick') return 3;
    if ((S.trophies || []).some((n, i) => i >= 1 && n > 0)) return 10;
    if ((S.trophies || []).some(n => n > 0)) return 9;
    if ((S.week || 1) > 1) return 8;
    if ((S.wins || 0) + (S.losses || 0) > 0) return 7;
    if (S.tour) return 6;
    if ((S.day || 1) > 1) return 5;
    return 4;
  }
  function useScreen() { return !S ? (tab === 'own' ? 'owner' : 'setup') : match ? 'match' : S.ob ? 'ob-' + S.ob : tab; }
  function useNote() {
    if (!(consent() || {}).track) return;
    const k = useScreen(); if (k === use.last) return;
    use.last = k; use.tabs[k] = (use.tabs[k] || 0) + 1; use.dirty = true;
  }
  function useFlush() {
    const A = window.PBAuth; if (!A || !A.enabled || !A.logUse || !(consent() || {}).track) return;
    const d = devId(); if (!d) return;
    if (!use.dirty && use.secs < 5) return;
    const t = use.tabs, n = use.secs; use.tabs = {}; use.secs = 0; use.dirty = false;
    A.logUse(d, use.last || useScreen(), useStep(), t, Math.min(n, 180), useRef()).catch(() => {});
  }
  let useTimer = 0;
  function useClock() {
    const A = window.PBAuth; if (useTimer || !A || !A.enabled || !A.logUse) return;
    useTimer = setInterval(() => { if (document.visibilityState === 'visible' && (consent() || {}).track) { use.secs++; if (use.secs >= 60) useFlush(); } }, 1000);
    document.addEventListener('visibilitychange', () => { if (document.visibilityState !== 'visible') useFlush(); });
  }
  /* ---------- Suggestion box ---------- */
  const box = { text: '', img: '', busy: false, msg: '', mine: null, open: false };
  async function boxLoad() { const A = window.PBAuth; if (!A || !A.enabled || !A.user()) return; try { box.mine = await A.myIdeas(); } catch (e) { box.mine = box.mine || []; } if (tab === 'acct' && !match) render(); }
  // A screenshot from his photos, shrunk in the browser so it is small enough to send.
  function boxPick(file) {
    if (!file || !/^image\//.test(file.type)) return;
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { const k = Math.min(1, 520 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); box.img = c.toDataURL('image/jpeg', 0.6); URL.revokeObjectURL(url); const t = $('#box-text'); if (t) box.text = t.value; render(); };
    img.src = url;
  }
  async function boxSend() {
    const A = window.PBAuth, t = $('#box-text'); if (t) box.text = t.value;
    const body = box.text.trim(); if (!A || !A.user() || box.busy) return;
    if (body.length < 3) { box.msg = 'Write a few words first.'; render(); return; }
    box.busy = true; box.msg = ''; render();
    try { await A.sendIdea({ team: S ? String(S.name).slice(0, 24) : null, body: body.slice(0, 600), screen: ui.boxFrom || tab, img: box.img && box.img.length < 290000 ? box.img : null }); box.text = ''; box.img = ''; box.msg = 'Sent. Thank you.'; boxLoad(); }
    catch (e) { box.msg = 'That did not send. Try again.'; }
    box.busy = false; render();
  }
  const IDEA_TAG = { 'new': 'Sent', planned: 'Planned', built: 'Built', later: 'Not now' };
  function boxCard() {
    const A = window.PBAuth; if (!A || !A.enabled) return '';
    if (!A.user()) return `<div class="card soft"><div class="eyebrow">Suggestion box</div><div class="muted">Sign in to send an idea or report a problem.</div></div>`;
    const mine = (box.mine || []).map(i => `<div class="rung ok" style="grid-template-columns:1fr"><span><span class="tag ${i.status === 'built' ? 'gold' : i.status === 'planned' ? 'you' : 'line'}">${IDEA_TAG[i.status] || 'Sent'}</span> ${esc(i.body.slice(0, 140))}${i.reply ? '<br><b>Reply:</b> ' + esc(i.reply) : ''}</span></div>`).join('');
    return `<div class="card soft"><div class="row"><div><div class="eyebrow">Suggestion box</div><div>Got an idea, or something broken?</div></div><button class="btn small" data-act="box-open">${box.open ? 'Close' : 'Write one'}</button></div>
      ${box.open ? `<label for="box-text">Your idea<textarea id="box-text" rows="4" maxlength="600" placeholder="What should change?">${esc(box.text)}</textarea></label>
        ${box.img ? `<img src="${box.img}" alt="Your screenshot" style="max-width:120px;border-radius:8px;border:2px solid var(--ink)">` : ''}
        <div style="display:flex;gap:8px;flex-wrap:wrap"><label class="btn small ghost" style="cursor:pointer">${box.img ? 'Change picture' : 'Add a screenshot'}<input type="file" id="box-file" accept="image/*" hidden></label><button class="btn small go" data-act="box-send" ${box.busy ? 'disabled' : ''}>${box.busy ? 'Sending…' : 'Send'}</button></div>` : ''}
      ${box.msg ? `<div class="muted">${esc(box.msg)}</div>` : ''}${mine}</div>`;
  }
  const own = { state: '', rows: null, use: null, ideas: null };
  async function ownLoad(show) {
    const A = window.PBAuth; if (!A || !A.enabled || !A.user()) return;
    if (show) { own.state = 'loading'; render(); }
    try { const r = await A.ownerReport(); own.rows = Array.isArray(r) ? r : null; own.state = own.rows ? 'ok' : 'no'; } catch (e) { own.state = own.rows ? 'ok' : 'err'; }
    if (own.rows && show) { try { own.use = await A.ownerUsage(); } catch (e) { /* keep the last one */ } try { own.ideas = await A.ownerIdeas(); } catch (e) { /* keep the last one */ } }
    if (!match && (tab === 'own' || tab === 'acct' || !S)) render();
  }
  const hm = s => { const m = Math.round(s / 60); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + (m % 60) + ' min'; };
  const dayNum = d => Math.round(Date.parse(d + 'T00:00:00Z') / 864e5);
  // Where new players stop, and which screens get opened. One line per device that agreed to usage counting.
  function ownFunnel() {
    const U = own.use; if (!Array.isArray(U)) return '';
    if (!U.length) return `<div class="card soft"><div class="eyebrow">Where players stop</div><div class="muted">No devices have reported yet. This fills in as people open the game.</div></div>`;
    const n = U.length, rows = STEPS.map((name, i) => { const got = U.filter(u => u.step >= i).length, here = U.filter(u => u.step === i).length; return `<div class="row"><span>${name}</span><span><b>${got}</b>${here && i < STEPS.length - 1 ? ' <span class="muted">· ' + here + ' stopped here</span>' : ''}</span></div>`; }).join('');
    const tabs = {}; U.forEach(u => Object.keys(u.tabs || {}).forEach(k => { tabs[k] = (tabs[k] || 0) + (+u.tabs[k] || 0); }));
    const NAME = { hq: 'HQ', team: 'Team', shop: 'Gear', events: 'Events', cx: 'Complex', acct: 'Account', match: 'Match', setup: 'New-team screen', 'ob-match': 'Practice match', 'ob-team': 'Meet your team', 'ob-pick': 'Free player', owner: 'Owner page', own: 'Owner page' };
    const tabRows = Object.keys(tabs).sort((a, b) => tabs[b] - tabs[a]).map(k => `<div class="row"><span>${NAME[k] || esc(k)}</span><b>${tabs[k]}</b></div>`).join('');
    const refs = {}; U.forEach(u => { if (u.ref) refs[u.ref] = (refs[u.ref] || 0) + 1; });
    return `<div class="card"><div class="eyebrow">Where players stop · ${n} device${n === 1 ? '' : 's'}, ${U.filter(u => u.signed).length} signed in</div>${rows}
        <div class="muted">Each line counts devices that got at least that far. Counted from the day this shipped, and only for players who agreed to usage counting.</div></div>
      <div class="card soft"><div class="eyebrow">Screens opened</div>${tabRows || '<div class="muted">Nothing yet.</div>'}${Object.keys(refs).length ? '<div class="muted">Came from: ' + Object.keys(refs).map(k => esc(k) + ' ' + refs[k]).join(' · ') + '</div>' : ''}</div>`;
  }
  // The suggestion queue: rank them, mark them planned / built / not now, and send a short reply back.
  function ownIdeas() {
    const I = own.ideas; if (!Array.isArray(I)) return '';
    if (!I.length) return `<div class="card soft"><div class="eyebrow">Suggestions</div><div class="muted">None yet. Players send them from the Account screen.</div></div>`;
    const when = t => new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
    return `<h3>Suggestions · ${I.length}</h3>` + I.map(i => `<div class="card${i.status === 'new' ? '' : ' soft'}">
        <div class="row"><div><b>${esc(i.name || 'Player')}</b> <span class="muted">· ${esc(i.team || 'no team')} · ${when(i.at)}${i.screen ? ' · from ' + esc(i.screen) : ''}</span></div><span class="tag ${i.status === 'built' ? 'gold' : i.status === 'planned' ? 'you' : 'line'}">${IDEA_TAG[i.status] || 'New'}</span></div>
        <div>${esc(i.body)}</div>
        ${i.img && /^data:image\/jpeg;base64,[A-Za-z0-9+/=]+$/.test(i.img) ? `<img src="${i.img}" alt="Screenshot from the player" style="max-width:100%;border-radius:8px;border:2px solid var(--ink)">` : ''}
        <div style="display:flex;gap:6px;flex-wrap:wrap">${['planned', 'built', 'later', 'new'].map(k => `<button class="btn small ${i.status === k ? 'go' : 'ghost'}" data-act="idea-st" data-id="${i.id}" data-k="${k}">${IDEA_TAG[k] === 'Sent' ? 'New' : IDEA_TAG[k]}</button>`).join('')}</div>
        <div class="row"><span>Priority <b>${i.rank}</b></span><div style="display:flex;gap:6px"><button class="btn small" data-act="idea-rk" data-id="${i.id}" data-d="1" aria-label="Higher priority">▲</button><button class="btn small" data-act="idea-rk" data-id="${i.id}" data-d="-1" aria-label="Lower priority">▼</button></div></div>
        <label for="rp-${i.id}">Reply to the player<input type="text" id="rp-${i.id}" maxlength="400" value="${esc(i.reply || '')}" autocomplete="off"></label>
        <button class="btn small" data-act="idea-rp" data-id="${i.id}">Save reply</button></div>`).join('');
  }
  async function ideaSet(id, patch) {
    const A = window.PBAuth, i = (own.ideas || []).find(x => String(x.id) === String(id)); if (!A || !i) return;
    Object.assign(i, patch); own.ideas.sort((a, b) => b.rank - a.rank || Date.parse(b.at) - Date.parse(a.at)); render();
    try { await A.ownerIdeaSet(+i.id, i.status, i.rank, i.reply || ''); } catch (e) { ownLoad(true); }
  }
  function viewOwner() {
    const rows = own.rows || [];
    const today = new Date(Date.now() - 6 * 36e5).toISOString().slice(0, 10), t0 = dayNum(today);   // the server counts days in Central time
    const P = rows.map(r => { const d = (r.days || []).filter(x => x.secs > 0), ds = d.map(x => dayNum(x.day)); return { r, d, ds, first: ds[0], total: d.reduce((s, x) => s + x.secs, 0), today: (d.find(x => x.day === today) || {}).secs || 0 }; });
    const everPlayed = P.filter(p => p.d.length), todayN = P.filter(p => p.today > 0).length, weekN = P.filter(p => p.ds.some(x => x > t0 - 7)).length;
    const d1 = everPlayed.filter(p => p.first <= t0 - 1), d1back = d1.filter(p => p.ds.includes(p.first + 1));
    const d7 = everPlayed.filter(p => p.first <= t0 - 7), d7back = d7.filter(p => p.ds.some(x => x >= p.first + 7));
    const pc = (a, b) => b.length ? Math.round(100 * a.length / b.length) + '% (' + a.length + ' of ' + b.length + ')' : 'no one old enough yet';
    const cell = (k, v) => `<div class="cell"><span>${k}</span><b>${v}</b></div>`;
    const when = t => t ? new Date(t).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : 'never';
    const card = p => `<div class="card soft"><div class="row"><h3>${esc(p.r.name || 'Player')}</h3><span class="tag ${p.today ? 'gold' : 'line'}">${p.today ? 'Today · ' + hm(p.today) : 'Not today'}</span></div>
      <div class="muted">Joined ${when(p.r.created_at)} · last sign-in ${when(p.r.last_sign_in_at)}</div>
      <div><b>${hm(p.total)}</b> played over <b>${p.d.length}</b> day${p.d.length === 1 ? '' : 's'}${p.d.length ? ' · last played ' + when(p.d[p.d.length - 1].day + 'T12:00:00Z') : ''}</div>
      ${(p.r.teams || []).map(t => `<div class="muted">Slot ${t.slot}: <b>${esc(t.team || 'Team')}</b> · ${t.wins || 0}–${t.losses || 0} · week ${t.week || 1}</div>`).join('') || '<div class="muted">No team saved.</div>'}</div>`;
    const body = own.state === 'loading' && !own.rows ? '<div class="muted">Loading…</div>' : own.state === 'err' ? '<div class="muted">Could not reach the server. Try again.</div>' : own.state === 'no' ? '<div class="muted">This page is only for the owner account.</div>'
      : `<div class="card"><div class="statgrid" style="grid-template-columns:repeat(2,1fr)">${cell('Accounts', rows.length)}${cell('Played today', todayN)}${cell('Played this week', weekN)}${cell('Total time', hm(P.reduce((s, p) => s + p.total, 0)))}</div>
          <div><b>Came back the next day:</b> ${pc(d1back, d1)}</div><div><b>Still playing a week later:</b> ${pc(d7back, d7)}</div>
          <div class="muted">Time played is counted from the day this page shipped, only while the game is on screen and signed in. Days are Central time.</div></div>
        ${ownIdeas()}${ownFunnel()}
        <h3>Players</h3>
        ${P.slice().sort((a, b) => b.today - a.today || b.total - a.total).map(card).join('')}`;
    return `<div class="row"><h2>Owner's page</h2><div style="display:flex;gap:8px"><button class="btn small" data-act="own-load">Refresh</button><button class="btn small ghost" data-tab="acct">Back</button></div></div>${body}`;
  }
  function acctRecheck() { cloud.state = 'checking'; cloud.remote = null; cloud.failed = false; render(); cloudInit(); }
  function googleGo() { if (window.PBAuth.googleStart() === 'window') { acct.err = ''; acct.msg = 'Finish signing in with Google in the window that opened, then come back here. This screen signs in by itself.'; window.PBAuth.pollHandoff(() => location.reload()); render(); } }
  async function acctDo(kind) {
    const A = window.PBAuth; if (!A || acct.busy) return;
    const n = $('#acct-name'), w = $('#acct-pw');
    if (n) acct.name = n.value; if (w) acct.pw = w.value;
    acct.busy = true; acct.err = ''; render();
    try { await (kind === 'up' ? A.signUp(acct.name, acct.pw) : A.signIn(acct.name, acct.pw)); acct.pw = ''; acct.busy = false; acctRecheck(); }
    catch (e) { acct.busy = false; acct.err = A.friendly(e); render(); }
  }
  function saveCard() {
    const where = cloud.state === 'on' ? (cloud.failed ? '<b>Could not reach ' + cloud.remote.name + ' just now.</b> Your team is still saved on this device and will sync on the next change.' : '<b>Saved to ' + cloud.remote.name + '.</b> Your team comes back on any device where you are signed in.')
      : cloud.state === 'checking' ? 'Checking for a saved team…'
      : '<b>Saved on this device only.</b> Use a save code as a backup or to move the team to another device.';
    const code = ui.codeOpen ? `<label for="save-code">Your save code<textarea id="save-code" readonly rows="4">${esc(encodeSave())}</textarea></label><button class="btn small" data-act="code-copy" style="align-self:flex-start">Copy the code</button><div class="muted">Paste it somewhere safe, like a note or a text to yourself. It restores this exact team on any device.</div>` : '';
    const load = ui.loadOpen ? `<label for="load-code">Paste a save code<textarea id="load-code" rows="4" placeholder="PB1.…">${esc(ui.loadText)}</textarea></label>${ui.loadErr ? '<div style="color:var(--bad)">' + esc(ui.loadErr) + '</div>' : ''}<button class="btn small" data-act="load-go" style="align-self:flex-start">${ui.armed === 'load' ? 'Tap again to replace this team' : 'Load this team'}</button>` : '';
    return `<div class="card soft"><div class="eyebrow">Saving</div><div class="muted">${where}${S.bk ? ' Last backup: week ' + S.bk + '.' : ''}</div>
      ${cloud.state === 'on' ? '' : '<button class="btn small" data-act="backup" style="align-self:flex-start">Back up now</button>'}
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="btn small ghost" data-act="code-show">${ui.codeOpen ? 'Hide save code' : 'Get a save code'}</button><button class="btn small ghost" data-act="load-open">${ui.loadOpen ? 'Close' : 'Load a save code'}</button></div>${code}${load}</div>`;
  }

  const byId = id => S.players.find(p => p.id === id);

  /* ---------- Achievements ---------- */
  // Each one is checked against the saved team, pays a small cash reward once, and stays earned.
  const carOf = p => p.car || {};
  const anyP = f => S.players.some(f);
  const upgraded = () => S.markers.some(m => m.model !== 'm0' || PB.PART_SLOTS.some(k => m[k] !== PB.STOCK[k]));
  const ACH = [
    { k: 'win1', n: 'First blood', d: 'Win a match', r: 50, ok: () => S.wins >= 1 },
    { k: 'win10', n: 'Ten down', d: 'Win 10 matches', r: 200, ok: () => S.wins >= 10, p: () => [S.wins, 10] },
    { k: 'win50', n: 'Veteran', d: 'Win 50 matches', r: 1000, ok: () => S.wins >= 50, p: () => [S.wins, 50] },
    { k: 'streak3', n: 'On a roll', d: 'Win 3 matches in a row', r: 150, ok: () => (S.form || []).slice(-3).length === 3 && S.form.slice(-3).every(x => x) },
    { k: 'sweep', n: 'Clean sweep', d: 'Win a match 2–0', r: 100, ok: () => !!(S.last && !S.last.scrim && S.last.won && S.last.score[1] === 0) },
    { k: 'upset', n: 'Underdog', d: 'Win a match you had under a 40% chance in', r: 250, ok: () => !!(S.last && !S.last.scrim && S.last.won && S.last.odds != null && S.last.odds < 40) },
    { k: 't0', n: 'Backyard champs', d: 'Win the Backyard Brawl', r: 100, ok: () => S.trophies[0] > 0 },
    { k: 't1', n: 'County champs', d: 'Win the County Open', r: 250, ok: () => S.trophies[1] > 0 },
    { k: 't2', n: 'State champs', d: 'Win the State Cup', r: 500, ok: () => S.trophies[2] > 0 },
    { k: 't3', n: 'Regional champs', d: 'Win the Regional Major', r: 1000, ok: () => S.trophies[3] > 0 },
    { k: 't4', n: 'National champs', d: 'Win the National Championship', r: 2000, ok: () => S.trophies[4] > 0 },
    { k: 't5', n: 'World champs', d: 'Win the World Cup', r: 5000, ok: () => S.trophies[5] > 0 },
    { k: 's2', n: 'Back to back', d: 'Win two season cups', r: 10000, ok: () => (S.cups || []).length >= 2, p: () => [Math.min((S.cups || []).length, 2), 2] },
    { k: 's3', n: 'Dynasty', d: 'Win three season cups', r: 25000, ok: () => (S.cups || []).length >= 3, p: () => [Math.min((S.cups || []).length, 3), 3] },
    { k: 'five', n: 'Five alive', d: 'Win a 5-player tournament', r: 300, ok: () => !!S.won5 },
    { k: 'cash1', n: 'Payday', d: 'Have $1,000 in the bank', r: 50, ok: () => S.cash >= 1000, p: () => [Math.min(S.cash, 1000), 1000, true] },
    { k: 'cash10', n: 'Big money', d: 'Have $10,000 in the bank', r: 500, ok: () => S.cash >= 10000, p: () => [Math.min(S.cash, 10000), 10000, true] },
    { k: 'gear1', n: 'New toy', d: 'Buy a marker or fit an upgraded part', r: 50, ok: upgraded },
    { k: 'squad5', n: 'Full squad', d: 'Have 5 players on the team', r: 100, ok: () => S.players.length >= 5, p: () => [S.players.length, 5] },
    { k: 'squad8', n: 'Deep bench', d: 'Have 8 players on the team', r: 300, ok: () => S.players.length >= 8, p: () => [S.players.length, 8] },
    { k: 'staff1', n: 'Help wanted', d: 'Hire your first staff member', r: 100, ok: () => PB.STAFF_ORDER.some(k => S.staff[k] > 0) },
    { k: 'staff6', n: 'Front office', d: 'Fill every staff seat', r: 500, ok: () => PB.STAFF_ORDER.every(k => S.staff[k] > 0), p: () => [PB.STAFF_ORDER.filter(k => S.staff[k] > 0).length, PB.STAFF_ORDER.length] },
    { k: 'spons', n: 'Sponsored', d: 'Sign a sponsor', r: 200, ok: () => S.sponsors.length > 0 },
    { k: 'tags25', n: 'Sharpshooter', d: 'One player reaches 25 career tags', r: 150, ok: () => anyP(p => carOf(p).tags >= 25), p: () => [Math.max(0, ...S.players.map(p => carOf(p).tags || 0)), 25] },
    { k: 'tags100', n: 'Legend', d: 'One player reaches 100 career tags', r: 1000, ok: () => anyP(p => carOf(p).tags >= 100), p: () => [Math.max(0, ...S.players.map(p => carOf(p).tags || 0)), 100] },
    { k: 'iron', n: 'Iron man', d: 'One player plays 20 matches', r: 200, ok: () => anyP(p => carOf(p).m >= 20), p: () => [Math.max(0, ...S.players.map(p => carOf(p).m || 0)), 20] },
    { k: 'stat70', n: 'Standout', d: 'Train any stat to 70', r: 200, ok: () => anyP(p => Math.max(p.spd, p.acc, p.sta) >= 70), p: () => [Math.max(...S.players.map(p => Math.max(p.spd, p.acc, p.sta))), 70] },
    { k: 'stat90', n: 'Elite', d: 'Train any stat to 90', r: 1000, ok: () => anyP(p => Math.max(p.spd, p.acc, p.sta) >= 90), p: () => [Math.max(...S.players.map(p => Math.max(p.spd, p.acc, p.sta))), 90] }
  ];
  // A team that existed before achievements gets credit for what it has already done, with no rewards or pop-ups.
  function baselineAch() { if (S && !S.ach) { S.ach = {}; ACH.forEach(a => { try { if (a.ok()) S.ach[a.k] = 0; } catch (e) { /* ignore */ } }); } }
  /* ---------- What's new: shown once after an update, listing only what he has not seen yet ---------- */
  // Add new lines at the top with the next number. A player sees every line newer than the last one he dismissed.
  const NEWS = [
    { v: 187, t: 'The complex, rebuilt', d: 'Walk into a bigger locker room: every jersey under its own light, your real gear, and a lounge with film of your last game. Your own players train in the gym. The trophy room is a room again, and its walls are your live numbers. Building cards show what you have and what comes next.' },
    { v: 186, t: 'Your week in the paper', d: 'The Sunday Splat now covers everything: signings, retirements, sponsors, the Lab, buildings and fan events. The front page photo is your own team, holding the trophy when you win one. Your staff only recommend what you can do today, and the button does it right there.' },
    { v: 185, t: 'One Gear room', d: 'Uniform, shoes and masks now look and work like markers: arrows, bigger pictures, parts in the same place. Swipe to see each player\'s number on his jersey.' },
    { v: 184, t: 'Quicker mini-games', d: 'Levels are about a fifth shorter, so they get hard sooner. Snap shots and Call it out are one life now: one miss ends it. Rhythm run keeps three. On a computer or iPad the field is smaller, so it is easier to get round with a trackpad.' },
    { v: 183, t: 'A scope sponsor', d: 'Farwick Optics is on the Sponsors page. Sign them and scope research opens in the Lab. Scope research you already started carries on. In the Lab, whatever is yellow now says it is being researched.' },
    { v: 181, t: 'MVPs and rivals', d: 'Every tournament names an MVP, the best player in its final, and The Sunday Splat prints them each week. Yours win fans and fame, more at bigger events and more for weeks in a row, and it goes on his player card. Keep losing to the same star and you have a rival: the rematch draws extra fans.' },
    { v: 180, t: 'Scopes', d: 'Connor asked for them. Buy one for a marker in the Gear room: a red dot for the front, 2x, 4x for the back, or thermal. Pick your crosshair there too. In a 3D match press Q or right-click, or the SCOPE button on a phone. The Lab makes them better. On a computer you can also turn on auto-fire in the 3D menu.' },
    { v: 179, t: 'A scout with more to say', d: 'Recruits open up on their own, and your scout has much more to say about each one. Careers stay put when you tap, in name order. On the Team list, gold means a skill is at its limit.' },
    { v: 178, t: 'Room for big pay', d: 'The pay box on the Team list is wider, and big pay shrinks to fit it.' },
    { v: 177, t: 'Pick who you take over', d: 'Tagged out in 3D? You now sit out five seconds, then pick which teammate to jump into. Still once a point.' },
    { v: 176, t: 'Maps worth holding', d: 'At 5 v 5 and up in 3D, Army has a concrete bunker, the Woods a log fort and the Old West a saloon. Walk in, shoot out of the window, and make them cross open ground. There is a flag in the middle: hang it at their end, or have it when the clock runs out.' },
    { v: 175, t: 'One more life', d: 'Tagged out in 3D? You jump into the nearest teammate and play on. Once a point. After that you watch. Not in games against a friend.' },
    { v: 174, t: 'A new HQ', d: 'Your staff now come to you: tap a card under the coach to hear them out. The Sunday Splat covers you and your team, season results too. League and World sit side by side, and the trophy room is in the side bar on a computer. On a phone it is under League.' },
    { v: 173, t: 'The Lab', d: 'Research has its own tab. Sign your partners there, pick what each lab works on, and set one amount to spend a week. More money is faster, but each extra dollar buys a little less. A project you already paid for finishes this week. The Budget page is gone.' },
    { v: 172, t: 'Quicker to start', d: 'New players open the link and match 1 is already on. A mini-game, a color, a name, then they are on the field in 3D. Signing in comes after match 4. A grown-up says yes to online play once for each team, not on every device.' },
    { v: 172, t: 'More live games', d: 'Challenge someone online to Death match, Capture the flag or President, 3 v 3 up to 10 v 10, with CPU players filling both teams. Going online now stays on until you turn it off.' },
    { v: 171, t: 'Crowns', d: 'Lead the world in a mini-game and wear its crown: a title, a prize part and a boost for your whole team until someone beats you. Scores start again every Monday. Your own best now wins free parts. Coach\'s call is now Call it out: remember who is behind which bunker.' },
    { v: 170, t: 'Your stats are on the wall', d: 'Your own 3D record hangs in the trophy room now, so HQ is back to two rankings: League and World. World has a KDR column. Tap it to rank real people, and tap a name for more. Your numbers show to other signed-in players too.' },
    { v: 169, t: 'Getting in, and staying in', d: 'The first screen no longer gets stuck in a browser that cannot save. Signing out on one device leaves your other devices signed in.' },
    { v: 168, t: 'Smoother 3D, same look', d: 'The 3D match opens a little quicker and uses far less memory as you change maps. On a slower phone the picture softens a touch and the shadows stay, where they used to switch off for good.' },
    { v: 167, t: 'Drills with tricks', d: 'Rhythm run starts with one row and builds to four, with black ones to leave alone. Snap shots: they spread out, fake, come two at once and back up. Every drill has sound and counts how many you get in a row.' },
    { v: 166, t: 'Your real team, on a real field', d: 'The Team page shows your players the way they look in the 3D match, in your uniform, standing on your own field. Upgrade Home turf and the seating at the Complex and watch it change.' },
    { v: 165, t: 'Your own record', d: 'The rankings card on HQ has a You tab: your tag ratio, tags and wins in 3D, whoever on the team you play as. Against the computer and against people are counted apart. It starts from today.' },
    { v: 164, t: 'Play online', d: 'Tap Play online on HQ, then Go online. You see which players are online and which are offline, each with a Challenge button. Online: you play them live in 3D. Offline: you play their CPU team. No links to send.' },
    { v: 163, t: 'Every map redone', d: 'All thirteen 3D maps look real now, and they move: a tire fire, torches, stage lights and crowds, confetti, mist and falling leaves, welders, flags and smoke. The layouts are the same.' },
    { v: 162, t: 'Players look real in 3D', d: 'Proper bodies, masks, gloves and pod packs, in your own uniform. They crouch over the marker, run with their legs, and put the marker up when they are out.' },
    { v: 160, t: 'Smaller paint up close in 3D', d: 'Your paintballs leave the barrel smaller and look right up close. Far away they are the same size, so you can still follow your shots.' },
    { v: 159, t: 'A better Apocalypse', d: 'The Apocalypse is a real dead city now: shelled brick walls, piles of rubble, burned-out vans and a dead bus on a broken street, with fires burning and smoke over the ruins. The layout is the same.' },
    { v: 158, t: 'Your gear specialist runs the Gear room', d: 'He is at the top of every gear tab with one pick and a button to do it. Train him: at level 2 he reads the weather for your next event, at level 3 he knows which research pays. Every level makes research cheaper.' },
    { v: 158, t: 'Your team uniform', d: 'The uniform is in 3D in the Gear room, front and back. The jersey helps in heat and cold, pants in the rain, and padding stops injuries. Sign the uniform partner, design your own, and sell a player\'s number to fans.' },
    { v: 156, t: 'A better Army map', d: 'The Army map is a real base now: tanks with tracks and wheels, stacked sandbags, fuel drums, canvas tents, concrete bunkers, barbed wire and a forest all round. The layout is the same.' },
    { v: 155, t: 'The trainer runs the gym', d: 'Your athletic trainer sets a season plan for a few players at a time. Speed or Stamina can raise a limit for good, Stay young helps players 30 and over, and hurt players get rehab first. The gym looks better with every level, too.' },
    { v: 154, t: 'A better Old West', d: 'The Old West is a real town now: shops with porches and signs, covered wagons, barrels, a windmill, a schoolhouse and red mesas on the horizon. The layout is the same.' },
    { v: 153, t: 'Shooting past an edge in 3D', d: 'Paint now leaves from the tip of the barrel. If your crosshair is clear of the bunker, your paint is too.' },
    { v: 152, t: 'A better Warehouse', d: 'The Warehouse has been rebuilt to look real: braced crates, boxes on pallets, racking, rusty shipping containers, a proper roof and a concrete floor. The layout is the same.' },
    { v: 151, t: 'Your team mask', d: 'Masks are in 3D in the Gear room now, with their own weight, lens, anti-fog and airflow. The right mask helps in sun, cold, rain and heat. Win your way to the mask partner, design your own, and sell it to fans.' },
    { v: 150, t: 'Real paint flight in 3D', d: 'Paint leaves faster, slows in the air and drops. It lands on your crosshair out to 20 meters. Past that, aim above him. The crosshair opens when you run or your air is low: stop, let it close, then shoot.' },
    { v: 149, t: 'Recruiting', d: 'Team has a Recruit tab: free agents, and the top players in the world at every spot by rating, tag ratio or fame. The 24 computer teams are real clubs now, with their own players and stats, so your league rivals may have new names this week.' },
    { v: 148, t: 'No top level', d: 'Every building can keep growing now. Seating shows who came each week and at each tournament you hosted. Fans tell you what they think of every price on your menu, and your chef shows what training him gets you.' },
    { v: 147, t: 'Smarter opponents in 3D', d: 'Computer players no longer open every point the same way. They change bunkers, shout to each other, fill an empty side and turn on you when you charge. A little harder in 3D. Sim it is the same.' },
    { v: 146, t: 'A tab for every piece of gear', d: 'Uniform, Shoes and Masks have their own tabs beside Markers in the Gear room. Each piece has its own research lab now, so they can all work at once.' },
    { v: 145, t: 'Bigger maps', d: 'At 5 v 5 and up, every 3D map is a full-size field now: more ground, cover that breaks up the view, and a few long angled lanes worth holding. No lane runs from one end to the other, so losing one player on the end no longer opens the whole side. 3 v 3 maps are the same as before.' },
    { v: 144, t: 'One leaderboard', d: 'World rankings on HQ show every score for every team on one page: titles, win %, rating and all three mini-games. Gold is the best in the world. Tap a heading to sort by it.' },
    { v: 143, t: 'One team list', d: 'The list on the Team page now looks the same every day, tournament days too, and shows each player\'s age beside his name.' },
    { v: 142, t: 'The trophy room', d: 'Every tournament has its own trophy now. Win one and it drops onto your shelf at HQ. Tap the shelf to walk in. Pick a season to see just that year. It starts as a plank in the garage and grows into a champions\' case.' },
    { v: 141, t: 'More ways to be number one', d: 'World rankings on HQ now rank teams by titles, win %, strength and your best score in each mini-game.' },
    { v: 92, t: 'Players have ages', d: 'A season is a year. Players learn fast through 27, fade a little each year from 31, and retire at 40. Everyone on your team now is 18 to 23. Free agents run from 18 to 34, and older ones cost less. The age is on every player card.' },
    { v: 90, t: 'Flag games', d: 'Three tournaments are flag games now, marked with a flag: Center flag (grab it on the 50 and hang it at their base) and Capture the flag (take theirs and bring it home). Tagging everyone out still wins the point. Sim it, Coach it and 3D all play them.' },
    { v: 89, t: 'Horn Run', d: 'A new game in the 3D practice match: carry the box to the gold ring, set it, and keep them off it until the horn. Five a side, and the sides swap every point.' },
    { v: 88, t: 'Snap shots: true hits', d: 'Paint has to land on the player, not near him. You have 3 lives and do not win them back: a getaway costs one, and so does the lady.' },
    { v: 87, t: 'A complex to be proud of', d: 'Step inside: a locker room, a gym, the coach\'s office over your field, and a trophy room with a lit case for every season. Slide your food prices and find what sells. Buildings cost more now, and turf is an upgrade. What you already built is yours.' },
    { v: 86, t: 'Your team shoe', d: 'In the Gear room, under Shoes: the shoe is in 3D now, with its own sole, spikes and support. Win your way to the shoe partner, sign, and research your own. Then put a player\'s name on it and sell it to fans.' },
    { v: 85, t: 'New free agents every day', d: 'The list is new every day. A scout finds up to three more and tells you what a player wants, so you know if you can keep him happy. Some want to get better and learn faster. Some want first class. The roster now holds 12. Full? Pick who makes room and sign in one go.' },
    { v: 84, t: 'A new HQ', d: 'Every way to spend the day is in one place: follow the coach, or tap Train, Work or Rest and the day is played. Mini-games, fan events and the biggest events are right there. The Sunday Splat reports your last event, and the books have a Finance tab.' },
    { v: 83, t: 'Drills with no end', d: 'Team practice gets harder every level and never stops: go farther, earn more. Three misses end it, and the X keeps your points. Snap shots has real players, and a lady with a baby to leave alone. Coach\'s call has a new field.' },
    { v: 82, t: 'Pick your paint', d: 'Win the Gateway Open and paint opens in the Gear room. Buy it by the case and it is used up as you shoot. Practice paint is always free. Tell your players to save paint or spray. Set Rebuy and it restocks itself.' },
    { v: 81, t: 'Travel', d: 'The State Cup and up now cost travel. Economy gets you there. First class is a rest day for the whole team. Pick it at the top of Events.' },
    { v: 80, t: 'A new way into the State League', d: 'Win the County Open and you are in the next week. A top two finish still works too.' },
    { v: 79, t: 'Players by spot', d: 'The Team list is grouped by main spot: Front, Mid and Back. A star means he starts, for the match size picked over the field. "try Mid" means his skill fits Mid better.' },
    { v: 78, t: 'Real limits', d: 'Each player has one star skill, and the other two top out sooner. Spots matter more: Front runs on Speed, Mid on Stamina, Back on Accuracy. Eight matches at a new spot make it his own. Gear counts in full and can take a player past 100. Scouts show a recruit\'s limits and say what they saw.' },
    { v: 77, t: 'Pick what each player trains', d: 'On Team, tap a number to train it, or tap Work or Rest. Then Run the day. Picks stay until you change them. Once you have staff, 66/70 means 66 today and 70 is his own limit.' },
    { v: 76, t: 'The gold dot', d: 'It only shows when there is something worth doing. It never points at skipping a day.' },
    { v: 75, t: 'Paint splats', d: 'Paint now splats on what it hits, runs down walls, and covers your mask when you are tagged. Paintballs are smaller.' },
    { v: 74, t: 'Careers pay', d: 'Each career step now pays about double the last, up to about $2,000 a day for a top doctor, and promotions cost less for what they bring. The Team page lists every player with his numbers. Bigger adverts: TV and streaming. In 3D you can play any player at 7 v 7 and 10 v 10.' },
    { v: 73, t: 'Profit by business', d: 'The books have a new page: what each business made and what it cost, with the shared costs underneath. Adverts show what a fan costs and what he is worth.' },
    { v: 72, t: 'Player cards', d: 'A player opens as a card: his picture in your colours, his rating, and a border that grows from Rookie to Pro, Star and Legend. Name and look is a button on the card.' },
    { v: 71, t: 'Small fixes', d: 'In 3D, a win with another round to play says Next match and goes straight to it. Flankers go to where they last saw you. Fewer words on the cards: tap a stat for more.' },
    { v: 70, t: 'Padlocks, and a helper', d: 'Locked things show a padlock that says what opens them. New teams: team gear, fans, the complex and research open one at a time. Lose three times running at one event and a free helper offers to join.' },
    { v: 69, t: 'The Team page runs the day', d: 'Tap a player on the field to set his day and what he trains. Flags show who needs rest. The by-hand list moved here too. Mood shows from day one.' },
    { v: 68, t: 'Jobs and prizes', d: 'A job now pays the same in every league. Prizes are set by the tournament. Careers open with your first trophy. One unlock at a time.' },
    { v: 67, t: 'A new start, and unlocks you win', d: 'New teams begin with single matches: win one for Training, two for the Gear room and a free marker, three for tournaments. Careers now open with the Town Showdown and staff with the State Cup. Anything you already had stays open.' },
    { v: 66, t: 'Names and tidying', d: 'Season standings and World rankings. Your cash sits under the team name on a computer. Staff cards are all one size. Books opens from the week\'s profit and loss.' },
    { v: 65, t: 'A cleaner HQ', d: 'The week card, team practice and the trophy card are off HQ. The trophy case is at the Complex. The week\'s profit and loss reads top to bottom. The leaderboard shows the top five.' },
    { v: 64, t: 'Six new 3D maps', d: 'Tire Yard, Rec Ball, Pipe Works, Timber Fort, The Arena and World Stage are in the 3D map list.' },
    { v: 63, t: 'Thirteen tournaments', d: 'Seven new tournaments sit between the big six, each with its own team size and map. Win one to open the next.' },
    { v: 62, t: 'Your day is on Team', d: 'Team says what day it is. Train, Work or Rest is the whole team\'s day. Tap a player to set him differently. The coach\'s word sits under the player it is about.' },
    { v: 61, t: 'Back out', d: 'Entered a tournament by mistake? Back out before the first match and the fee comes back.' },
    { v: 60, t: 'The week at the top', d: 'Monday to Friday runs along the top of every page. On HQ, tap a tournament and pick the division right there.' },
    { v: 59, t: 'A truer marker', d: 'The trigger is a thin blade now, barrels stay silver or black, and the best barrel has a slotted tip.' },
    { v: 58, t: 'Challenge a team', d: 'On Events, pick a team near your rating and play them for pride. One day, no prize.' },
    { v: 57, t: 'Tournaments in order', d: 'Events lists them one to six. Pick the division when you enter. The league table moved to HQ.' },
    { v: 56, t: 'Days are your budget', d: 'A week is five days. A tournament, hosting or a challenge can go on any free day and uses days up. HQ shows the week and what would fit.' },
    { v: 55, t: 'Every player has his own limits', d: 'Once you have staff, each player has a ceiling of his own for Speed, Accuracy and Stamina. Good staff lift it a little. A scout gives you a range on a recruit before you sign.' },
    { v: 54, t: 'The marker, for real', d: 'In the gear room the marker is a metal model on a turntable. Drag it to spin it. New parts change how it looks.' },
    { v: 53, t: 'A shorter week', d: 'HQ runs in the order of the week. Staff ideas come first with a Not now button, and players who are fine are folded away.' },
    { v: 52, t: 'Built for a computer', d: 'On a computer the menu runs down the left and every page uses the whole screen. Phones are unchanged.' },
    { v: 51, t: 'New things say so', d: 'When a new part of the game opens, HQ tells you and takes you there, with one short tip the first time.' },
    { v: 50, t: 'Name and look', d: 'Open a player to change his name, skin, hair and cut. No two players share a name now.' },
    { v: 49, t: 'Fewer words, and faces', d: 'Mood is a face. Day results are one total. The ? buttons can be turned off on the Account screen.' },
    { v: 48, t: 'Sign-in that sticks', d: 'A fault that could sign you out when the game was open in two tabs is fixed. If you are ever signed out, the game now says so and from which account. The Account screen shows which account you are in.' },
    { v: 47, t: 'The P/L, the proper way', d: 'The books now run Revenue, Cost of goods sold, Gross profit, Expenses, Net profit. Food stands show their sales and what the food cost. The card on HQ shows the same numbers.' },
    { v: 46, t: 'A few new names', d: 'Two teams are now the Bunker Badgers and the Squeegee Sharks, two markers are the Wisp LT and the Meridian Pro, and two sponsors are Slicewagon Pizza and Thunderpop Energy. Only the names changed.' },
    { v: 45, t: 'A written privacy policy', d: 'One page on what the game keeps, where, who can see it and how to delete it. Find it on the Account screen under Privacy. Parents: please read it.' },
    { v: 44, t: 'Weather in 3D', d: 'Rain, wind, heat and cold now play in the 3D game: mud slows you, wind bends long shots, heat bursts paint and tires legs, cold slows the feed and bounces paint. Real matches use the event\'s weather. In practice you pick it.', go: 'arena.html' },
    { v: 43, t: 'They flank now, and you get a radar', d: 'In the 3D game, teams from State level up send a man round the side when you sit in cover. The radar in the corner shows your team and every opponent your team can see.', go: 'arena.html' },
    { v: 42, t: '7 v 7 and 10 v 10', d: 'Pick the team size on the Tournaments page. Bigger sizes need that many players and pay more. Playing time now counts for everyone who played, so a big match keeps the whole team happy.' },
    { v: 41, t: 'The books', d: 'From HQ: a profit and loss statement, a balance sheet, a weekly budget, and how much is safe to spend after wages and fees.' },
    { v: 40, t: 'Fewer words, and a party when you win', d: 'Tap the ? beside a heading for how it works. Titles and promotions now get a pop-up with confetti.' },
    { v: 39, t: 'A second way into the grand tournaments', d: 'Win the State Cup during the season and you are invited in finals week, wherever you finish in the league.' },
    { v: 38, t: 'Host your own tournament', d: 'Once a season, on a weekend with no league match: pick the teams, the purse, the referees, the field and the tickets. Your seats set the crowd. On the Tournaments page.' },
    { v: 37, t: 'Staff are people now', d: 'Each has a name and a level with no top. They get better with weeks on the job or on a course, new people look for work every week, and an athletic trainer keeps players fit.' },
    { v: 36, t: 'Uniforms, numbers and gear partners', d: 'In the Gear room, under Team: design your uniform, and work with partners on shoes, masks and markers that keep getting better. Your players wear their names and numbers in 3D.' },
    { v: 35, t: 'Injuries', d: 'Players can pick up a knock in a match. Tired players get hurt far more, so rest matters. A hurt player can still play, but it can get worse.' },
    { v: 34, t: 'Three ways to win fans', d: 'On Team, under Sponsors: order adverts, pick up to three players to post for the team, or hold a fan event that takes the team a prep day.' },
    { v: 33, t: 'A menu, prices and a chef', d: 'Your food stand now has a menu. Swap dishes, set each price low, fair or high, and hire a chef. Low prices bring fans. High prices need a good chef.' },
    { v: 32, t: 'Your complex, in 3D', d: 'The Complex page now shows your stadium in 3D: seats, crowd, lights, scoreboard and sponsor boards that grow as you build. It is the home field you play on in the 3D game. Pick grass or turf.', go: 'arena.html' },
    { v: 31, t: '3D: three more maps, and a real look', d: 'Army with tanks, Apocalypse and Old West town. Every map now has textured ground and cover, shadows and a proper sky.', go: 'arena.html' },
    { v: 30, t: '3D: a real marker, and air', d: 'Your marker looks like one. Hold the trigger on a cheap marker and it runs short of air: paint sprays and drops. Fire in bursts, or buy a better body and tank.', go: 'arena.html' },
    { v: 29, t: '3D: new maps and bigger teams', d: 'Three new 3D maps: Warehouse, Woods and Boneyard. Play 3 v 3, 5 v 5, 7 v 7 or 10 v 10 in practice, and play your 5-player matches in 3D.', go: 'arena.html' },
    { v: 28, t: 'Staff unlocks in the Regional League', d: 'Staff and sponsors now open when you reach the Regional League. Top two in a league are invited to the lowest grand tournament they have not won yet.' },
    { v: 27, t: 'Promotions cost 20% less', d: 'Every career promotion and extra training is 20% cheaper.' },
    { v: 26, t: 'Play real matches in 3D', d: 'Any 3-player match now has a third button: Play it in 3D. You play it in first person against the team you drew, and the result counts.' },
    { v: 25, t: 'Sponsor day, camp and tryouts are a bonus', d: 'They no longer use up the week. The choice sits at the top of HQ all week: pick one, then run your week as usual. Sponsors are under Team › Sponsors.' },
    { v: 24, t: 'Training camp is worth the wait', d: 'Once a season: every player +4 in the stat you pick and +1 in the other two. A gym makes it +5. It no longer costs health.' },
    { v: 23, t: 'In the game, in 3D', d: 'Play a point in first person as one of your players. Phone: left thumb moves, right thumb looks, aim at them and it fires. Computer: A W S D, trackpad looks, Space shoots.', go: 'arena.html' },
    { v: 22, t: 'Team practice', d: 'Once a week on HQ: play a 20-second drill and the whole team trains. Snap shots for Accuracy, Coach\'s call for Speed, Rhythm run for Stamina. Or spin the wheel for fewer points.' },
    { v: 21, t: 'A lesson, paint and teammates who back you up', d: 'The first time you play as a player, the point pauses and walks you through it. You now carry paint: 8 bursts in the hopper and 2 pods, and you reload tucked in. Teammates cover your runs, shoot at your target and fill the bunker you leave.' },
    { v: 20, t: 'New look', d: 'Poster ink: cream paper, thick black outlines and chunkier labels on every screen. Nothing moved.' },
    { v: 19, t: 'Play as one of your players', d: 'In Coach it, pick a player and press Play as. Tap a bunker and he runs there. Tap a ringed opponent and he leans out and shoots. Tap your own bunker to tuck in. Your teammates play themselves.' },
    { v: 18, t: 'Seasons', d: 'Win the Backyard Brawl and you join a league: twelve weeks on a set schedule, a table ranked by win rate, weeks that are not all the same, and grand tournaments you have to be invited to.' },
    { v: 17, t: 'You set the break', d: 'In Coach it, before every point: pick a player, then tap the bunker he runs to. And your calls are always heard now.' },
    { v: 16, t: 'Matches look and play like paintball', d: 'Players are people now, not dots. They lean out to shoot, run with their legs going, and put their hands up when they are out. Once a team is up a body, someone leaves his bunker and runs a man down.' },
    { v: 15, t: 'Bunkers are solid', d: 'Players can only shoot someone they can see. Paint splats on bunkers, angles matter, and a player with nobody in sight moves up.' },
    { v: 14, t: 'Careers has its own page', d: 'Team, then Careers. Every player\'s job, pay and energy cost on one screen, with Promote right there.' },
    { v: 13, t: 'Big jobs wear players out', d: 'Top careers pay far more now, and a doctor out-earns everyone. But the higher a player climbs, the more energy a work day costs him, so your best earners need more rest before a match.' },
    { v: 12, t: 'See your squad', d: 'The Team tab now shows your players standing on the field with their markers. Tap one, then another, to swap their spots.' },
    { v: 11, t: 'Invest in your players', d: 'Ten careers, from doctor and lawyer to coder and chef. Pick one on a player\'s page and pay to promote him up its seven steps. Opens after 5 wins.' },
    { v: 10, t: 'Put the game on your Home Screen', d: 'Make it an app with its own icon, so it opens full screen and you stop piling up browser tabs. The steps are on the Account screen, behind the person icon.' },
    { v: 9, t: 'Suggestion box', d: 'Got an idea or found a problem? Tap the person icon and send it, with a picture if you like.' },
    { v: 8, t: 'The ladder', d: 'HQ shows your next unlock and which win opens it. Tap See all for the whole list.' },
    { v: 7, t: 'Time outs', d: 'In Coach it, a point stops once so you can tell one player to push, hold or cover.' },
    { v: 6, t: 'The complex', d: 'A new tab. Build a field, seating, a food stand, a gym and a pro shop. Building takes real time.' },
    { v: 5, t: 'Seasons and the trophy case', d: 'Winning the World Cup ends the season, puts a cup in your case on HQ and starts a tougher one.' },
    { v: 4, t: 'Sim it or Coach it', d: 'Sim it runs the whole match. Coach it stops after every point so you can change the plan.' },
    { v: 3, t: 'More than one team', d: 'Tap the person icon to start a second or third team, or rename or delete one.' },
    { v: 2, t: 'Fans and merchandise', d: 'Wins bring fans. Sell merchandise to them from Team, then Fans.' },
    { v: 1, t: 'New fields and weather', d: 'Events move to different fields, and rain, wind, heat and cold change how a match plays.' }
  ];
  const NEWS_KEY = 'paintball-manager-news';
  const newsSeen = () => { try { const n = localStorage.getItem(NEWS_KEY); return n == null ? null : +n || 0; } catch (e) { return NEWS[0].v; } };
  const newsMark = () => { try { localStorage.setItem(NEWS_KEY, String(NEWS[0].v)); } catch (e) { /* ignore */ } };
  // What to show: nothing for a brand-new team (it is all new to him), otherwise every line he has not seen.
  function newsList() { const n = newsSeen(); return ui.newsAll ? NEWS : n == null ? NEWS : NEWS.filter(x => x.v > n); }
  function newsCard() {
    const L = newsList(); if (!L.length) return '';
    // Fewer words (12/28): the three newest, titles only. The whole list, with its notes, only when he asks for it.
    const all = !!ui.newsAll, show = all ? L : L.slice(0, 3);
    return `<div class="card" style="border-color:var(--gold)"><div class="row"><div><div class="eyebrow">What's new</div><h3>${all ? 'Every update' : L.length + ' update' + (L.length === 1 ? '' : 's')}</h3></div><button class="btn small go" data-act="news-ok">Got it</button></div>
      ${show.map(x => `<div class="newsrow"><span><b>${x.t}</b>${all ? '<br><span class="muted">' + x.d + '</span>' : ''}</span>${x.go ? `<br><a class="btn small go" href="${x.go}" style="text-decoration:none;display:inline-block;margin-top:6px">Play</a>` : ''}</div>`).join('')}
      ${!all && L.length > show.length ? `<button class="btn small ghost" data-act="news-all" style="align-self:flex-start">See all ${L.length}</button>` : ''}</div>`;
  }
  /* ---------- An icon on the Home Screen: the game opens like an app, full screen, one copy ---------- */
  const asApp = () => { try { return !!(window.navigator.standalone || (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches)); } catch (e) { return false; } };
  function appCard() {
    if (asApp()) return '';
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent || '');
    return `<div class="card soft"><div class="row"><div><div class="eyebrow">Make it an app</div><div>Put the game on your Home Screen.</div></div><button class="btn small" data-act="app-open">${ui.appOpen ? 'Hide' : 'Show me how'}</button></div>
      ${ui.appOpen ? (ios
        ? '<div><b>1.</b> Open this page in <b>Safari</b>.</div><div><b>2.</b> Tap the <b>Share</b> button, the square with an arrow pointing up.</div><div><b>3.</b> Scroll down and tap <b>Add to Home Screen</b>, then <b>Add</b>.</div>'
        : '<div><b>1.</b> Tap the browser menu, the three dots.</div><div><b>2.</b> Tap <b>Add to Home screen</b> or <b>Install app</b>.</div>')
        + '<div class="muted">Open the game from the new icon from then on. The first time, sign in again there and your team comes back from your account. Then close the old browser tabs.</div>' : ''}</div>`;
  }
  /* ---------- What the game keeps. Play-time counting starts off; the switch is on the Account screen (1/1: no wall before the first match) ---------- */
  const OK_KEY = 'paintball-manager-ok', OK_V = 2;
  // Some browsers keep nothing (private window, blocked cookies, some in-app browsers). The answer is then held for this
  // visit only. Before this, both buttons redrew the same screen and nobody could get in.
  let okMem = null;
  const keeps = (() => { try { const k = 'paintball-manager-try'; localStorage.setItem(k, '1'); const y = localStorage.getItem(k) === '1'; localStorage.removeItem(k); return y; } catch (e) { return false; } })();
  const fresh = (() => { try { return !localStorage.getItem(OK_KEY); } catch (e) { return true; } })();      // nobody has started a team here before
  function consent() { try { const c = JSON.parse(localStorage.getItem(OK_KEY)); return c && c.v === OK_V ? c : okMem; } catch (e) { return okMem; } }
  function setConsent(track) {
    const c = { v: OK_V, t: new Date().toISOString(), track: !!track };
    okMem = keeps ? null : c;
    try { localStorage.setItem(OK_KEY, JSON.stringify(c)); } catch (e) { /* ignore */ }
    if (!c.track) { try { localStorage.removeItem('paintball-manager-dev'); } catch (e) { /* ignore */ } }   // no counting, no device id
    if (S) { S.ok = c; save(); }
    return c;
  }
  const PRIVACY = `<div><b>Free, no ads.</b> Nothing here is sold or shared.</div>
      <div><b>Not signed in:</b> your team is saved only in this browser. No name or email is collected.</div>
      <div><b>Signed in:</b> the game keeps your username, or your Google name and email, your team save, and when you sign in.</div>
      <div><b>World rankings:</b> your team name and record are shown to other signed-in players.</div>
      <div><b>Go online:</b> off unless a grown-up turns it on. Then other players who have it on can see when your team is on and ask it to play live.</div>
      <div><b>Play time and usage:</b> how many minutes you play each day, which screens you open and how far you have got, so the people making it can see what is working. Signed out, this is counted for the device with no name attached. Off unless you turn it on here.</div>
      <div><b>Suggestions:</b> if you send one, the owner sees your words, any picture you attach, and your account name.</div>
      <div><b>Where it is kept:</b> on the game's hosting service. Only the game's owner can see who played and for how long.</div>
      <div><b>Under 13?</b> A parent should read this with you. Sign in with a username: it needs no email.</div>`;
  const POLICY = '<div><a href="privacy.html" style="color:inherit;font-weight:700">Read the full privacy policy</a></div>';   // the written policy: privacy.html, a page of its own
  /* ---------- Team names everyone can see: keep them clean ---------- */
  // Reads through spacing, symbols and number-for-letter swaps. "Anywhere" words are blocked inside any name;
  // "whole word" ones only when they stand alone, so Titans, Grapes and Assassins are fine.
  const NAME_ANY = ['fuck', 'fuk', 'shit', 'bitch', 'cunt', 'pussy', 'penis', 'vagina', 'boob', 'whore', 'slut', 'porn', 'sex', 'nude', 'naked', 'nigg', 'faggot', 'retard', 'dildo', 'jizz', 'horny', 'milf', 'orgasm', 'blowjob', 'handjob', 'wank', 'twat', 'piss', 'bastard', 'asshole', 'dick', 'rapist', 'hitler', 'nazi', 'chink', 'tranny', 'titties', 'boner', 'hentai', 'stripper', 'molest', 'pedo'];
  const NAME_WORD = ['ass', 'arse', 'cock', 'cocks', 'tit', 'tits', 'anal', 'rape', 'cum', 'fag', 'fags', 'spic', 'kike', 'dyke', 'kkk', 'hoe', 'hoes', 'thot'];
  const LEET = { 0: 'o', 1: 'i', 3: 'e', 4: 'a', 5: 's', 7: 't', 8: 'b', '@': 'a', $: 's', '!': 'i' };
  function nameBad(name) {
    const t = String(name || '').toLowerCase().replace(/[013457 8@$!]/g, c => c === ' ' ? ' ' : (LEET[c] || c));
    const squashed = t.replace(/[^a-z]/g, ''), words = t.split(/[^a-z]+/).filter(Boolean);
    if (words.some(x => NAME_ANY.some(w => x.includes(w))) || NAME_WORD.some(w => words.includes(w))) return true;
    // Letters spread out to dodge the filter ("f u c k"): read them as one word. Normal names are not squashed, so "Bass Hits" is fine.
    return words.length > 1 && words.every(x => x.length <= 2) && (NAME_ANY.some(w => squashed.includes(w)) || NAME_WORD.includes(squashed));
  }
  /* ---------- Careers: pick a field for a player, then pay to move him up it ---------- */
  function careerCard(p, bare) {      // bare: just the inside, for the drop-down in a row that already says who he is
    const pay = PB.payFor(p, S.unlocked), open = rung('w5'), r = p.job.r || 0, at = PB.fieldOf(p.job), F = PB.FIELDS[at.f];
    const nx = PB.promo(p), pc = PB.promoCost(p, S.unlocked), base = PB.JOB_BASE * (1 + PB.RAISE_STEP * r);
    const ladder = F.steps.map((t, i) => `<span class="cstep${i === at.l ? ' at' : i < at.l ? ' done' : ''}">${esc(t)}</span>`).join('');
    const head = `${bare ? '' : `<div class="row"><div><div class="eyebrow">Career · ${F.name}</div><h3>${esc(p.job.n)}</h3></div><span class="tag gold">${money(pay)} a day</span></div>`}
      <div class="csteps">${ladder}</div>
      <div class="muted">Step ${at.l + 1} of ${F.steps.length}. A day at this job costs him <b>${-PB.energyCost(p, 'work')}</b> energy.${p.job.dip > 0 ? ' Learning the new job: half pay for ' + p.job.dip + ' more working day' + (p.job.dip === 1 ? '' : 's') + '.' : ''}${r < PB.AUTO_RAISES ? ' His first ' + PB.AUTO_RAISES + ' small raises come from working ' + PB.RAISE_EVERY + ' days each.' : ''}</div>`;
    if (!open) return `<div class="${bare ? 'cardrop' : 'card soft'}">${head}<div class="muted">🔒 Win the Backyard Brawl to promote players and pick their careers.</div></div>`;
    const promo = !nx ? `<div class="muted">He is at the top of ${F.name}.</div>`
      : `${nx.x ? '<div class="muted">He is at the top of ' + F.name + '. Each star is extra training that pays a little more and costs more than the last.</div>' : ''}<div class="row"><div><b>${nx.x ? 'Extra training: ' : 'Promote to '}${esc(nx.n)}</b><br><span class="muted">${money(Math.round(base * nx.m))} a day instead of ${money(Math.round(base * p.job.m))}. Pays for itself in about ${Math.round(PB.COURSE_WEEKS * F.cost * Math.pow(PB.STAR_COST, nx.x || 0))} weeks of work.${nx.x ? '' : ' A harder job: each work day will cost ' + (-PB.energyCost(Object.assign({}, p, { job: Object.assign({}, p.job, nx) }), 'work')) + ' energy.'}</span></div><button class="btn small ${S.cash >= pc ? 'go' : ''}" data-act="career-promo" data-id="${p.id}" ${S.cash < pc ? 'disabled' : ''}>${money(pc)}</button></div>`;
    const sc = PB.switchCost(p, S.unlocked);
    const fields = `<b>Other careers</b><div class="muted">A new field costs ${money(sc)}, starts him one step lower, and pays half for his first ${PB.CAREER_DIP} working days.</div>` + PB.FIELD_ORDER.filter(k => k !== at.f).map(k => { const t = PB.switchTo(p, k), G = PB.FIELDS[k];
        return `<div class="row" style="border-top:1px dashed var(--line);padding-top:8px"><div><b>${G.name}</b> · ${esc(t.n)}<br><span class="muted">${money(Math.round(base * t.m))} a day now, up to ${money(Math.round(base * G.pay[G.pay.length - 1]))} as ${esc(G.steps[G.steps.length - 1])}, where a work day costs ${-PB.energyCost(Object.assign({}, p, { job: { f: k, l: 6, n: G.steps[6], m: G.pay[6] } }), 'work')} energy.</span></div><button class="btn small" data-act="career-field" data-id="${p.id}" data-k="${k}" ${S.cash < sc ? 'disabled' : ''}>Pick</button></div>`; }).join('');
    return `<div class="${bare ? 'cardrop' : 'card'}">${head}${promo}${fields}</div>`;
  }
  // Careers page: every player's job on one screen. Promote from the row, or open a player for the full card.
  function viewCareers() {
    const open = rung('w5'), t = S.unlocked, all = S.players.reduce((n, p) => n + PB.payFor(p, t), 0);
    const rows = S.players.slice().sort((a, b) => a.name.localeCompare(b.name)).map(p => {      // by name, so nobody moves when his pay does
      const at = PB.fieldOf(p.job), F = PB.FIELDS[at.f], nx = PB.promo(p), pc = PB.promoCost(p, t), on = ui.carOpen === p.id, i = slotOf(p.id);
      const row = `<div id="car-${p.id}" class="card${on ? '' : ' soft'}" style="gap:8px;scroll-margin-top:8px"><div class="row"><div style="min-width:0"><b>${esc(p.name)}</b> <span class="muted">· ${i >= 0 ? PB.SLOT_NAME[PB.SLOTS[i]] : 'Bench'}</span><br><span>${esc(p.job.n)}</span> <span class="muted">· ${F.name}</span></div><div style="text-align:right;flex:none"><span class="tag gold">${money(PB.payFor(p, t))} a day</span><br><span class="muted">${-PB.energyCost(p, 'work')} energy</span></div></div>
        <div class="muted" style="font-size:13px">Stamina ${p.sta}: ${p.sta >= 60 ? 'work tires him less' : p.sta <= 40 ? 'work tires him more' : 'average energy cost'}${p.job.r ? ' · ' + p.job.r + ' raise' + (p.job.r > 1 ? 's' : '') + ', +' + Math.round(p.job.r * PB.RAISE_STEP * 100) + '% pay' : ''}</div>
        <div class="row">${open && nx && !on ? `<button class="btn small ${S.cash >= pc ? 'go' : ''}" data-act="career-promo" data-id="${p.id}" ${S.cash < pc ? 'disabled' : ''}>${nx.x ? 'Train' : 'Promote'} · ${money(pc)}</button>` : '<span></span>'}<button class="btn small ghost" data-act="career-open" data-id="${p.id}">${on ? 'Close' : 'Other careers'}</button></div>${on ? careerCard(p, 1) : ''}</div>`;
      return row;
    }).join('');
    return `<div class="row"><h2>Careers${info('careers')}</h2><span class="tag gold">${money(all)} a work day</span></div>
      ${open ? '' : '<p class="muted" style="margin:0">🔒 Win the Backyard Brawl to promote players and pick their careers.</p>'}${rows}`;
  }
  /* ---------- The ladder: one list of what each win opens up, so there is always a next thing to reach for ---------- */
  const won = i => !!S && (S.trophies || [])[i] > 0;
  const inDiv = i => !!S && !!S.lg && S.lg.div >= i;   // playing in that league division or a higher one
  const LADDER = [
    { k: 'start', n: 'The basics', when: 'From day one', gives: '3-player events, Sim it and Coach it, day jobs, training and the gear room.', ok: () => true },
    { k: 'win1', n: 'Time outs', when: 'Win your first match', gives: 'In Coach it, stop a point and tell one player to push, hold or cover.', ok: () => (S.wins || 0) >= 1 },
    { k: 'w5', n: 'Invest in your players', when: 'Win the Backyard Brawl', gives: 'Pick a career for each player, such as doctor, lawyer or coder, and pay to promote him up it.', ok: () => won(0) || stepPast(stepBy('town')) },
    { k: 'tg', n: 'Uniform, shoes and masks', get when() { return late() ? 'Win the Town Showdown' : 'From day one'; }, gives: 'One set for the whole team, each with its own tab in the Gear room.', ok: () => !late() || stepPast(stepBy('town')) || Object.keys(PB.GEAR).some(k => (S.gear || {})[k] > 0) },
    { k: 'fans', n: 'Fans and merchandise', get when() { return late() ? 'Win the County Open' : 'Win the Backyard Brawl'; }, gives: 'Fans follow the team, and you can sell them merchandise.', ok: () => (late() ? won(1) : won(0)) || (S.fans || 0) > 0 },
    { k: 't0', n: 'The complex', get when() { return late() ? 'Win the Tri-County Classic' : 'Win the Backyard Brawl'; }, gives: 'Land to build your complex on.', ok: () => late() ? stepPast(stepBy('tri')) : won(0) },
    { k: 't1', n: 'New fields', when: 'Win the County Open', gives: 'Every event moves to a different field. Size, cover and gaps change each week.', ok: () => won(1) },
    { k: 't2', n: 'Weather, 5-player events, bigger buildings', when: 'Win the State Cup', gives: 'Rain, wind, heat and cold. 5-player events with a bigger prize. Level 2 buildings at the complex.', ok: () => won(2) },
    { k: 't3', n: 'Staff and sponsors', when: 'Win the State Cup', gives: 'Hire a coach, gear specialist, scout, pit crew and manager, and sign sponsors.', ok: () => won(2) || won(3) || inDiv(3) },
    { k: 'paint', n: 'Paint', when: 'Win the Gateway Open', gives: 'Pick the paint your team shoots and keep it in stock.', ok: () => stepPast(stepBy('gate')) },
    { k: 't4', n: 'The big build', when: 'Win the Champions Series', gives: 'Level 3 buildings at the complex, up to a full stadium.', ok: () => stepWon('champs') || won(5) },
    { k: 't5', n: 'Seasons', when: 'Win the World Cup', gives: 'A cup for the trophy case and a new, tougher season with bigger prizes.', ok: () => won(5) }
  ];
  const late = () => !!S && !!S.open;
  const rung = k => { const r = LADDER.find(x => x.k === k); return !!S && !!r && ((S.lad && S.lad[k] != null) || r.ok()); };
  /* The opening (held). A new team starts with single 3-player matches only. First win opens Training, the second
     the Gear room with a free marker, the third tournaments. Only teams created after this was built carry S.open,
     so nobody already playing is put back behind a door. */
  const OPENING = true;   // new teams start with the opening. The older test suites run with this off; opentest runs with it on.
  const openStage = () => (S && S.open ? Math.min(3, S.wins || 0) : 3);
  const OPEN_SAY = [null, ['Training'], ['The Gear room', 'A free marker is on the rack.'], ['The Backyard Brawl']];
  function openCheck() {
    if (!S || !S.open || S.ob) return;
    const st = openStage(), k = (S.openSeen || 0) + 1; if (k > st) return false;
    cheer(k === 3 ? 'You are invited!' : 'Unlocked', OPEN_SAY[k], k === 3 ? '🎟️' : '🔓'); if (k === 2) S.markers.push(PB.newMarker(S.nextMk++, 0, 'm1'));
    S.openSeen = k; return true;
  }
  function singleGo() {
    if (!S || S.tour || openStage() >= 3 || !lineupFor(3)) return;
    const side = prepping() ? 1 : 0, opp = PB.genOpponents(R, PB.TIERS[0], 1, 3)[0];
    S.tour = { tier: 0, n: 3, field: Object.assign({}, PB.FIELD0), round: 0, entrants: [{ you: true }, opp], rounds: [], done: false, result: null, champ: '', friendly: true, single: true };
    if (side) { S.tour.side = 1; S.tour.d0 = S.day; }
    S.last = null; S.dayLog = null; rollRound();
  }
  function singleCard() {
    const st = openStage(), left = 3 - st;
    return `<h2>Matches</h2><div class="card" id="singlecard"><div class="row"><div><div class="eyebrow">Single match · 3 v 3</div><b>${st} of 3 wins</b></div><span class="tag gold">${['Win 1: Training', 'Win 2: Gear room', 'Win 3: Tournaments'][st]}</span></div>
      <button class="btn go wide startbtn" data-act="single3d">Play</button><button class="btn ghost small" data-act="single" style="align-self:center">Watch it instead</button></div>
      <div class="card soft lockbox"><div class="eyebrow">🔒 Tournaments</div><div><b>Win ${left} more match${left === 1 ? '' : 'es'}</b> and you are invited to the Backyard Brawl.</div></div>` + playCard();
  }
  function baselineLad() { if (S && !S.lad) { S.lad = {}; LADDER.forEach(r => { if (r.ok()) S.lad[r.k] = 0; }); } }
  function checkLad() {
    if (!S || S.ob) return;
    if (!S.lad) { baselineLad(); return; }
    // The gold strip announces a ladder rung; the full pop-up is kept for the opening, one stage per win (Tray 12/29: a trickle, not "bam, bam, bam").
    if (!S.ladQ) S.ladQ = [];
    LADDER.forEach(r => { if (S.lad[r.k] == null && r.ok()) { S.lad[r.k] = S.week || 1; if (!(late() && r.k === 'win1')) S.ladQ.push(r.k); } });
    const said = !(S.tour && !S.tour.done) && openCheck(), key = (S.wins || 0) + '/' + (S.week || 1);
    if (said) S.ladSaid = key;
    else if (S.ladQ.length && S.ladSaid !== key && !(S.tour && !S.tour.done)) { ui.toasts.push('L:' + S.ladQ.shift()); S.ladSaid = key; }
    // Mood is on screen from day one, always green; the day it starts to count, say so once.
    if (moodOn() && !S.moodSeen) { S.moodSeen = 1; cheer('Mood counts now', ['Happy players train and play better. Tap a face to see why.'], '🙂'); }
  }
  function checkAch() {
    if (!S || S.ob) return;
    if (!S.ach) baselineAch();
    ACH.forEach(a => { if (S.ach[a.k] == null && a.ok()) { S.ach[a.k] = S.week || 1; S.cash += a.r; tally('ach', a.r); book('in', 'Achievements', a.n, a.r); ui.toasts.push(a.k); } });
    checkLad(); paintGift();
  }
  function achCard() {
    const got = ACH.filter(a => S.ach && S.ach[a.k] != null).length;
    const list = ui.achOpen ? ACH.map(a => { const on = S.ach && S.ach[a.k] != null, pr = !on && a.p ? a.p() : null;
      return `<div class="ach ${on ? 'on' : ''}"><span class="medal">${on ? '★' : '☆'}</span><span><b>${a.n}</b><br><span class="muted">${a.d}${pr ? ' · ' + (pr[2] ? money(pr[0]) + ' of ' + money(pr[1]) : pr[0] + ' of ' + pr[1]) : ''}</span></span><span class="tag ${on ? 'gold' : 'line'}">${on ? 'Earned' : '+' + money(a.r)}</span></div>`; }).join('') : '';
    return `<div class="card"><div class="row"><div><div class="eyebrow">Achievements</div><h2>${got} of ${ACH.length}</h2></div><button class="btn small ghost" data-act="ach-toggle">${ui.achOpen ? 'Hide' : 'See all'}</button></div>
      <span class="achbar"><span style="width:${Math.round(got / ACH.length * 100)}%"></span></span>${list}</div>`;
  }
  /* ---- Pop-up cards. Two kinds share one layer: an info card (the "?" beside a heading: the explanation is there when
     you ask for it, not printed on every screen), and a celebration when you win something big. ---- */
  const INFO = {
    staff: { t: 'Staff', d: ['Each seat holds one person. He draws a wage every week; miss it and he sits out that week.', 'He gets better two ways: weeks on the job, or a course you pay for. There is no top level, but each one is worth a little less than the last.', 'New people look for work every week. Signing one takes the seat from whoever holds it.'] },
    sponsors: { t: 'Sponsors', d: ['Win a tournament and its sponsor wants in.', 'Your team manager signs the deals: one sponsor for each of his levels.', 'They pay at the start of every week.'] },
    spd: { t: 'Speed', d: ['He gets to cover first.', 'He is harder to hit on the run.'] },
    acc: { t: 'Accuracy', d: ['How often his shots hit.', 'It matters most from long range.'] },
    sta: { t: 'Stamina', d: ['How much he can do before he rests.', 'He stays sharp late in a point.', 'A hard week costs him less health.'] },
    fans: { t: 'Fans', d: ['Wins bring fans and titles bring a crowd. Losing sends a few home.', 'Fans turn into money once you sell them something: merchandise, food at your complex, tickets when you host.', 'Adverts and your faces of the team run by themselves every week. A fan event is your call: it costs the whole team a prep day.'] },
    faces: { t: 'Faces of the team', d: ['Pick up to three players. They post every week without you.', 'Each button shows the fans he brings a week and his followers. More tags and more followers bring more fans.', 'It costs each of them 3 energy a week.'] },
    agents: { t: 'Free agents', d: ['The list is new every day, so sign the one you want before you run the day. Better tournaments bring better players.', 'A better scout tells you more: his limits, then what he wants, then how hard he is to keep happy.', 'Free agents are 18 to 34. An older one costs less, but he fades from ' + PB.AGE.fade + '.', 'Check the day job: a good earner is worth a bench spot.', 'A new player takes a spare marker from the rack if there is one.'] },
    careers: { t: 'Careers', d: ['Bigger jobs pay more but take more energy out of a player on a work day.', 'Higher Stamina means less energy lost. Raises from steady work add pay.', 'The total is what the whole team earns in a day if everyone works.'] },
    kit: { t: 'The team uniform', d: ['One uniform for the whole team, with each player\'s own name and number.', 'The jersey helps in heat and cold, on top of your mask. Pants help in the rain, on top of your spikes. Padding stops upper-body injuries.', 'Research on the Look tab brings new patterns and sells more merchandise.'] },
    shoe: { t: 'The team shoe', d: ['One pair for the whole team.', 'A lighter sole is Speed. Spikes give back what mud takes when it rains. Support stops leg injuries.', 'Research makes the part you pick a little better every time.'] },
    scope: { t: 'Scopes', d: ['A scope goes on one marker, so pick the zoom for the man who carries it: a red dot up front, 4x at the back.', 'You see through it when you play in 3D as him. In matches you watch, it helps his aim a little.', 'More zoom is slower to raise and shows less around it. Glass flashes on sunny days and draws fire. The Lab makes every scope lighter, clearer and quicker.'] },
    mask: { t: 'The team mask', d: ['One mask for the whole team. Every mask is fully safe: the parts are about comfort and seeing well.', 'A lighter mask is Stamina. The lens helps aim on clear days, anti-fog in cold and rain, and airflow in the heat.', 'Research makes the part you pick a little better every time.'] },
    sell: { t: 'Selling your gear', d: ['It earns a share of your merchandise money every week.', 'Better versions sell more, and so does a name with more followers. Faces of the team build followers.', 'You can change the name any time.'] },
    labs: { t: 'The Lab', d: ['Pick what each lab works on and set what you spend a week. They share the money and keep going until you stop them.', 'Spend more and it all comes sooner, but every extra dollar buys a little less. Slow is the cheap way.', 'Each version costs more than the last, and there is no last one.'] },
    markers: { t: 'Markers', d: ['Every marker comes with four stock parts: barrel, feeder, trigger and air tank. Each can be upgraded.', 'Weight matters: every pound lighter than a stock setup is Speed gained, every pound heavier is Speed lost.', 'A new marker waits on the rack until you hand it to a player.'] },
    tourn: { t: 'Tournaments', d: ['Open tournaments can be entered on any weekend that is not a league match.', 'The grand tournaments are invite only: finish in the top two of your league, or win the State Cup that season.', 'Once a season you can host your own.'] },
    pcard: { t: 'Reading a player', d: ['Front runs on Speed, Mid on Stamina, Back on Accuracy. ' + PB.LEARN + ' matches at a new spot make it his main one.', 'Everyone is a year older when a season ends. He learns fast through ' + PB.AGE.fast + ', loses a little Speed and Stamina each year from ' + PB.AGE.fade + ', and retires at ' + PB.AGE.out + '. A good trainer and a gym slow the fade.', 'The striped part of a bar is the bonus from gear and from playing his best position.', 'Health is energy. Work, training and matches use it; a Rest day gives back ' + PB.ENERGY.rest + '. Tired players play worse and get hurt more.', 'He plays for two or three things besides money. Once a week each one that is met adds ' + PB.MOOD_STEP.met + ' mood, and each one missed takes ' + (-PB.MOOD_STEP.unmet) + '.'] },
    books: { t: 'The books', d: ['Profit and loss: revenue, less what it cost to earn it (cost of goods sold: the food, entry fees, putting on your own event), less what it cost to run the team (expenses), is net profit.', 'Things you buy and keep (gear, buildings, research) are not an expense. They sit on the balance sheet instead.', 'The balance sheet is what you own and owe right now.'] },
    paint: { t: 'Paint', d: ['Every shot uses paint, so more shooting means more to buy. Practice paint is free and never runs out.', 'Real cheap paint has a thick shell and is not quite round: it flies wide and bounces off without breaking. A bounce is not a hit.', 'Run out and the team shoots practice paint until you buy more.', 'Spray burns more paint for more hits. Save paint does the opposite. In 3D it sets your teammates; your own trigger is yours.'] },
    league: { t: 'The league', d: ['A season is twelve weeks: eight league matches, a camp, a sponsor week, tryouts and finals week.', 'The top two go up a division and are invited to a grand tournament. Winning the County Open also puts you in the State League.', 'Winning the State Cup during the season is a wild card into that grand tournament.'] },
    host: { t: 'Hosting', d: ['Your team plays in its own tournament, at home.', 'You pay the costs and the purse when you announce it. Entry fees, tickets and food come in when it ends.', 'Your seating caps the crowd. Win it yourself and the purse comes back.'] },
    plan: { t: 'The season plan', d: ['Your trainer works with a few players at a time. A bigger gym gives him more spots. He sets the plan each season, and you can change any of it.', 'Speed and Stamina: the player trains 25% better at it, and after enough weeks his limit goes up by 1 for good. Each point takes longer than the last.', 'Stay young is for players 30 and over. The more weeks they do, the less they lose when they turn a year older.', 'Hurt players go first. They get rehab until they heal, and the last ones on the list wait. Accuracy is your coach\'s job.'] },
    food: { t: 'Food stands', d: ['Slide the price and watch what fans say. Fair makes the most money. Bargain and Good deal make less but bring new fans. Pricey sells too few. A Rip-off loses fans.', 'You keep the price less what the food costs you. A dish nobody buys makes nothing, however much you charge.', 'A better chef makes every dish worth 6% more to fans. Keep your prices and more people buy, or raise them and sell the same.', 'More fans and better seating mean a bigger crowd. Tap a dish to swap it.'] },
    complex: { t: 'Your complex', d: ['Buildings take real time to finish. Each builder does one job at a time.', 'This is the home field you play on in 3D.', 'Seating brings more fans for every win and sets the crowd when you host.', 'The field, the food stand, the gym and the pro shop each pay their own way.'] }
  };
  const info = k => S && S.noHelp ? '' : `<button class="infob" data-act="info" data-k="${k}" aria-label="How ${INFO[k] ? INFO[k].t.toLowerCase() : 'this'} works">?</button>`;
  const cheer = (title, lines, mark) => { if (!ui.pops) ui.pops = []; ui.pops.push({ title, lines: (lines || []).filter(Boolean), mark: mark || '🏆' }); };
  function paintPop() {
    const box = $('#pop'); if (!box) return;
    const w = S && !match && !S.ob && ui.pops && ui.pops[0], i = !w && ui.info && INFO[ui.info];
    box.hidden = !w && !i; if (box.hidden) { box.innerHTML = ''; return; }
    if (w) {
      const cols = [S.color, '#f2b705', '#1b7fd4', '#22a06b', '#ffffff', PB.kitOf(S).c2];
      let bits = ''; for (let n = 0; n < 36; n++) bits += `<i style="left:${(n * 37 + 11) % 100}%;background:${cols[n % cols.length]};animation-duration:${2.2 + (n % 7) * 0.35}s;animation-delay:-${(n * 0.37) % 3}s;transform:rotate(${n * 40}deg)"></i>`;
      box.innerHTML = `<div class="confetti" aria-hidden="true">${bits}</div><div class="popcard win" role="dialog" aria-label="${esc(w.title)}"><div class="cupbig">${w.mark}</div><div class="title"><em>${esc(w.title)}</em></div>${w.lines.map(l => `<div>${l}</div>`).join('')}<button class="btn go wide" data-act="pop-ok">${ui.pops.length > 1 ? 'Next' : 'Continue'}</button></div>`;
      return;
    }
    box.innerHTML = `<div class="popcard" role="dialog" aria-label="${esc(i.t)}"><div class="eyebrow">How it works</div><h2>${esc(i.t)}</h2>${i.d.map(l => `<div>${l}</div>`).join('')}<button class="btn wide" data-act="pop-ok">Got it</button></div>`;
  }
  function paintToast() {
    const box = $('#toast'); if (!box) return;
    const k = S && !match && !S.ob ? ui.toasts[0] : null, a = k && ACH.find(x => x.k === k), L = k && k.slice(0, 2) === 'L:' ? LADDER.find(x => x.k === k.slice(2)) : null;
    box.hidden = !a && !L;
    if (L) { box.innerHTML = `<span class="medal">🔓</span><span><span class="eyebrow" style="color:#14171a">Unlocked</span><br><b>${L.n}</b> · ${L.gives}</span><button class="btn small" data-act="toast-ok">${ui.toasts.length > 1 ? 'Next' : 'Nice'}</button>`; return; }
    if (a) box.innerHTML = `<span class="medal">★</span><span><span class="eyebrow" style="color:#14171a">Achievement unlocked</span><br><b>${a.n}</b> · ${a.d} · +${money(a.r)}</span><button class="btn small" data-act="toast-ok">${ui.toasts.length > 1 ? 'Next' : 'Nice'}</button>`;
  }
  const mkOf = p => S.markers.find(m => m.pid === p.id) || null;
  // Team size of the tournament in progress (3 unless a 5-player event is running).
  const fmtN = () => S.tour && PB.SIZES.indexOf(S.tour.n) >= 0 ? S.tour.n : 3;
  // The 5-player lineup: Front, Front, Mid, Back, Back. Built from the three starters plus the two best fits on the
  // bench the first time it is needed, then kept as the player sets it.
  function five() {
    if (S.players.length < 5) return null;
    const L = S.lineup5;
    if (L && L.length === 5 && new Set(L).size === 5 && L.every(id => byId(id))) return L;
    const used = new Set(S.lineup);
    const take = role => { const c = S.players.filter(p => !used.has(p.id)).sort((a, b) => (b.pref === role) - (a.pref === role) || PB.ovr(b) - PB.ovr(a))[0]; used.add(c.id); return c.id; };
    const f2 = take('F'), b2 = take('B');
    S.lineup5 = [S.lineup[0], f2, S.lineup[1], S.lineup[2], b2];
    return S.lineup5;
  }
  // The lineup for any team size. 3 and 5 are the ones he sets by hand first; 7 and 10 start from the 5 and add the best
  // fit for each spot still open, then stay as he arranges them.
  function lineupFor(n) {
    if (n === 3) return S.lineup;
    if (S.players.length < n) return null;
    if (n === 5) return five();
    const key = 'lineup' + n, L = S[key], roles = PB.rolesFor(n);
    if (L && L.length === n && new Set(L).size === n && L.every(id => byId(id))) return L;
    const base = five() || S.lineup, br = base.length === 5 ? PB.rolesFor(5) : PB.SLOTS, left = base.map((id, i) => ({ id, role: br[i] })), used = new Set(), out = roles.map(() => null);
    roles.forEach((r, i) => { const k = left.findIndex(x => x.role === r); if (k >= 0) { out[i] = left.splice(k, 1)[0].id; used.add(out[i]); } });
    roles.forEach((r, i) => { if (out[i] != null) return; const c = S.players.filter(p => !used.has(p.id)).sort((a, b) => (b.pref === r) - (a.pref === r) || PB.ovr(b) - PB.ovr(a))[0]; out[i] = c.id; used.add(c.id); });
    S[key] = out; return out;
  }
  const lineupIds = n => lineupFor(n || fmtN());
  // Why a team size cannot be entered yet ('' when it can), and the size picked on the Tournaments page.
  const sizeWhy = n => n === 3 ? '' : S.players.length < n ? 'needs ' + n + ' players' : !rung('t2') ? 'win the State Cup' : '';
  const evN = () => { const n = S.evN | 0; return PB.SIZES.indexOf(n) >= 0 && !sizeWhy(n) ? n : 3; };
  const lineupStats = n => { const roles = PB.rolesFor(n || fmtN()); return lineupIds(n).map((id, i) => crownUp(PB.effective(byId(id), roles[i], S.gear, mkOf(byId(id)), S.staff.tech))); };
  // A crown you hold lifts that skill in every match your team plays for real. Live matches read the plain skills, so they stay even.
  const crownUp = e => { ['tg', 'call', 'beat'].forEach(k => { if (crowned(k)) { const q = PRAC[k].s; e[q] = Math.min(PB.TOP, e[q] + CROWN_UP); } }); return e; };
  const prizeOf = (i, n) => Math.round(PB.TIERS[i].prize * PB.sizePay(n));
  /* Days are the budget (12/28). A week has five days. Work, training and rest each take a day; a tournament below the
     grand ones, hosting, or a challenge can be played on any free day and takes the days listed here. The league match
     and finals week stay where the season puts them. A side event pays against the days it eats: winning pays about two
     and a half times what those days of work would have, so entering is a bet. */
  const DAY_COST = [1, 2, 2], HOST_DAYS = 3, CHAL_DAYS = 1;
  /* The longer ladder, first step (held 12/28, not live): seven step tournaments sit between the six majors, so there
     are thirteen in a row and each has its own map, its own team size and stronger opponents. A step is played on free
     days. Winning it is what lets him into the next major below the invite ones. `after` is the major it follows. */
  const TSTEPS = [
    { id: 'town', name: 'Town Showdown', after: 0, rating: 45, size: 4, n: 3, fee: 50, prize: 700, days: 1, map: 'tires' },
    { id: 'tri', name: 'Tri-County Classic', after: 1, rating: 58, size: 8, n: 5, fee: 200, prize: 1800, days: 2, map: 'warehouse', mode: 'ctf1' },
    { id: 'gate', name: 'Gateway Open', after: 2, rating: 68, size: 8, n: 5, fee: 450, prize: 3600, days: 2, map: 'pipes' },
    { id: 'border', name: 'Border Clash', after: 2, needs: 'gate', rating: 72, size: 8, n: 5, fee: 600, prize: 4800, days: 2, map: 'boneyard', mode: 'ctf2' },
    { id: 'coast', name: 'Coast Invitational', after: 3, rating: 81, size: 8, n: 7, fee: 1300, prize: 10000, days: 2, map: 'fort', mode: 'ctf2' },
    { id: 'conti', name: 'Continental Cup', after: 4, rating: 89, size: 8, n: 10, fee: 3000, prize: 22000, days: 2, map: 'apocalypse' },
    { id: 'champs', name: 'Champions Series', after: 4, needs: 'conti', rating: 92, size: 8, n: 10, fee: 4000, prize: 28000, days: 2, map: 'arena' }
  ];
  const TIER_MAP = ['', 'airlow', 'woods', 'army', 'west', 'worldair'], MAP_NAME = { tires: 'Tire Yard', warehouse: 'Warehouse', pipes: 'Pipe Works', boneyard: 'Boneyard', fort: 'Timber Fort', apocalypse: 'Apocalypse', arena: 'The Arena', airlow: 'Rec Ball', woods: 'Woods', army: 'Army', west: 'Old West', worldair: 'World Stage' };
  const stepBy = id => TSTEPS.find(x => x.id === id);
  // Some tournaments are flag games. The mode belongs to the tournament, so nothing about it is kept in the save.
  const tourMode = () => { const st = S && S.tour && S.tour.step ? stepBy(S.tour.step) : null; return st && PB.MODES[st.mode] ? st.mode : null; };
  const FLAG_SVG = '<svg viewBox="0 0 12 12" width="11" height="11" style="vertical-align:-1px" aria-hidden="true"><path d="M2 1v10" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/><path d="M3 1.5h7l-2 2.5 2 2.5H3z" fill="currentColor"/></svg>';
  const modeTag = m => PB.MODES[m] ? `<span class="tag gold">${FLAG_SVG} ${PB.MODES[m].name}</span>` : '';
  const stepWon = id => !!S && ((S.steps || {})[id] || 0) > 0;
  // A team that was already past a step when the ladder grew keeps what it had: nothing it could enter is taken away.
  const stepPast = st => stepWon(st.id) || ((S.trophies || [])[st.after + 1] > 0) || S.unlocked > st.after + 1 || (!!S.lg && S.lg.div > st.after + 1);
  const majorOpen = i => TSTEPS.filter(x => x.after === i - 1).every(stepPast);
  const stepOpen = st => (((S.trophies || [])[st.after] > 0) || stepPast(st)) && (!st.needs || stepPast(stepBy(st.needs)));
  const stepFee = st => Math.round(st.fee * PB.sizePay(st.n) * (1 - 0.1 * PB.eLv(S.staff.mgr)) / 10) * 10;
  const stepPrize = st => Math.round(st.prize * PB.sizePay(st.n));
  const stepWhy = st => !stepOpen(st) ? 'Win the ' + (st.needs && !stepPast(stepBy(st.needs)) ? stepBy(st.needs).name : PB.TIERS[st.after].name) + ' first' : S.players.length < st.n ? 'Needs ' + st.n + ' players' : !prepping() ? 'On a free day' : st.days > daysLeft() ? 'Needs ' + st.days + ' free day' + (st.days === 1 ? '' : 's') : S.cash < stepFee(st) ? 'Need ' + money(stepFee(st)) : S.cash < stepFee(st) + tripCost(tripStep(st)) ? 'Need ' + money(stepFee(st) + tripCost(tripStep(st))) : '';
  /* Travel (12/30). From the State Cup up you have to get there. Economy is 5% of the top prize and changes nothing; first
     class is three times that and is a rest day for everyone. Picked once, kept until changed. Short of money, you fly economy. */
  const TRIP_FROM = 2;
  const tripFor = (prize, fee) => { const eco = Math.round(prize * 0.05 / 5) * 5, first = S.travel === 'first' && S.cash >= fee + eco * 3; return { c: first ? eco * 3 : eco, first }; };
  const tripMajor = (i, n) => i < TRIP_FROM ? null : tripFor(PB.TIERS[i].prize, feeFor(i, n)), tripStep = st => st.after < TRIP_FROM ? null : tripFor(st.prize, stepFee(st)), tripCost = t => t ? t.c : 0;
  function payTrip(t, trip, name) {
    if (!trip) return;
    S.cash -= trip.c; tally('fee', trip.c); book('out', 'Travel', name + (trip.first ? ' · first class' : ' · economy'), trip.c); t.trip = trip; trip.last = S.trip || null; S.trip = { wk: S.week || 1, first: trip.first ? 1 : 0 };
    if (trip.first) { trip.was = {}; S.players.forEach(p => { trip.was[p.id] = [p.health, p.rested || 0, p.inj ? p.inj.r || 0 : null]; p.health = Math.min(100, p.health + PB.ENERGY.rest); p.rested = (p.rested || 0) + 1; if (p.inj) p.inj.r = (p.inj.r || 0) + 1; }); }
  }
  // Backing out: the tickets are refunded, so the rest they bought goes back too.
  function undoTrip(t) {
    const r = t.trip; if (!r) return; S.trip = r.last || null; S.cash += r.c; tally('fee', -r.c); book('in', 'Travel', tierOf(t).name + ' (backed out)', r.c);
    if (r.was) S.players.forEach(p => { const w = r.was[p.id]; if (!w) return; p.health = w[0]; p.rested = w[1]; if (p.inj && w[2] != null) p.inj.r = w[2]; });
  }
  function travelCard() {
    const open = S.unlocked >= TRIP_FROM; if (!open) return lockBox('Travel', 'Reach the State League');
    const eco = Math.round(PB.TIERS[TRIP_FROM].prize * 0.05 / 5) * 5, b = (k, n, c, d) => `<button data-act="travel" data-k="${k}" aria-pressed="${(S.travel === 'first' ? 'first' : 'eco') === k}"><b>${n}</b><small>from ${money(c)}<br>${d}</small></button>`;
    return `<div class="hostrow" id="travelcard"><span class="eyebrow">Travel · State Cup and up</span><div class="hostopts" style="grid-template-columns:1fr 1fr">${b('eco', 'Economy', eco, 'gets you there')}${b('first', 'First class', eco * 3, 'a rest day for all')}</div></div>`;
  }
  /* Paint in stock (12/30). S.paint = { std, trn: balls left, use: grade, keep: cases to keep }. Until it opens there is none
     of this and the match plays as it always has. Out of the paint he picked, the team shoots practice paint. */
  const paintOn = () => !!S && !!S.paint && rung('paint');
  const paintNow = () => !paintOn() ? null : S.paint.use !== 'prac' && S.paint[S.paint.use] > 0 ? S.paint.use : 'prac';
  const fireNow = () => !paintOn() ? null : PB.FIRE[S.paint.fire] ? S.paint.fire : 'norm';
  const paintHit = (g, f) => PB.PAINT[g] ? PB.PAINT[g].hit * (PB.FIRE[f] || PB.FIRE.norm).hit : 0;
  function paintGift() { if (S.paint || !rung('paint')) return; S.paint = { std: 2 * PB.PAINT_CASE, trn: 0, use: 'std', keep: 0 }; }
  function buyPaint(g, n) { const P = PB.PAINT[g]; if (!paintOn() || !P || !P.price || !(n > 0) || S.cash < P.price * n) return false; S.cash -= P.price * n; S.paint[g] += n * PB.PAINT_CASE; book('out', 'Paint', P.n + ' paint', P.price * n); return true; }
  // Rebuy: when the paint in use drops under the cases he wants to keep, buy back up to it, as far as the cash goes.
  function rebuyPaint() { if (!paintOn()) return; const q = S.paint, P = PB.PAINT[q.use]; if (!q.keep || !P || !P.price) return; const need = Math.ceil((q.keep * PB.PAINT_CASE - q[q.use]) / PB.PAINT_CASE), can = Math.floor(S.cash / P.price); buyPaint(q.use, Math.min(need, can)); }
  function usePaint(g, balls) { if (!paintOn() || (g !== 'std' && g !== 'trn') || !(balls > 0)) return; S.paint[g] = Math.max(0, S.paint[g] - Math.round(balls)); }
  const ballsTxt = n => n.toLocaleString('en-US') + ' balls';
  function paintLine() { if (!paintOn()) return ''; const q = S.paint, g = paintNow(), out = g !== q.use; return `<div class="muted">Paint: <b>${PB.PAINT[g].n}</b> · ${PB.FIRE[fireNow()].n}${g === 'prac' ? '' : ' · ' + ballsTxt(q[g]) + ' left'}${out ? ' · <b class="over">out of ' + PB.PAINT[q.use].n.toLowerCase() + '</b>' : ''} <button class="linkbtn" data-act="paint-go">Change</button></div>`; }
  function shopPaint() {
    if (!paintOn()) return lockBox('Paint', LADDER.find(r => r.k === 'paint').when);
    const q = S.paint, row = g => { const P = PB.PAINT[g], on = q.use === g, left = g === 'prac' ? 'Never runs out' : ballsTxt(q[g]);
      return `<div class="bayrow${on ? ' on' : ''}" data-paint="${g}"><div><b>${P.n}</b> <span class="muted">${left}</span><div class="muted">${P.says}</div></div><div style="display:grid;gap:6px">${on ? '<span class="tag you">In use</span>' : `<button class="btn small ghost" data-act="paint-use" data-k="${g}">Use</button>`}${P.price ? `<button class="btn small" data-act="paint-buy" data-k="${g}" ${S.cash < P.price ? 'disabled' : ''}>Buy · ${money(P.price)}</button>` : ''}</div></div>`; };
    return `<div class="row"><div class="muted">A case is ${ballsTxt(PB.PAINT_CASE)}.</div>${info('paint')}</div>${['prac', 'std', 'trn'].map(row).join('')}
      <div class="eyebrow">How hard your players shoot</div><div class="seg" style="grid-template-columns:repeat(3,1fr)">${[['save', 'less paint, fewer hits'], ['norm', 'as they do now'], ['spray', 'more paint, more hits']].map(([k, d]) => `<button data-act="paint-fire" data-k="${k}" aria-pressed="${fireNow() === k}">${PB.FIRE[k].n}<small>${d}</small></button>`).join('')}</div>
      <div class="eyebrow">Rebuy by itself</div><div class="seg" style="grid-template-columns:repeat(4,1fr)">${[0, 1, 3, 5].map(n => `<button data-act="paint-keep" data-n="${n}" aria-pressed="${(q.keep || 0) === n}">${n ? 'Keep ' + n : 'Off'}<small>${n ? (n === 1 ? 'case' : 'cases') : 'buy it yourself'}</small></button>`).join('')}</div>`;
  }
  const daysLeft = () => (S && !S.tour && S.day <= PB.PREP_DAYS ? PB.PREP_DAYS + 1 - S.day : 0);
  const dayPay = () => S.players.reduce((a, p) => a + PB.payFor(p, S.unlocked), 0);
  const sideOpen = i => i < DAY_COST.length && i <= S.unlocked;
  const sidePrize = (i, n) => prizeOf(i, n);   // a prize is the tournament's own, whatever the players earn (12/29: the days rule paid a rich team millions)
  const teamRating = n => PB.rating(lineupStats(n));
  const slotOf = id => S.lineup.indexOf(id);

  /* ---------- Odds ---------- */
  let oddsCache = { key: '', match: null, tkey: '', title: null };
  const hashStr = str => { let h = 2166136261; for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
  function matchOdds() {
    const t = S.tour, opp = t.entrants[1], A = lineupStats();
    const key = JSON.stringify([A, opp.name, opp.rating, t.tier, t.round, t.report, t.q, fatigue(opp)]);
    if (oddsCache.key !== key) { oddsCache.key = key; oddsCache.match = PB.matchOdds(A, opp.players, PB.planWeights(opp.style, t.report, t.q), PB.rng(hashStr(key)), PB.oddsRuns(A.length), fatigue(opp)); oddsCache.tkey = ''; }
    return oddsCache.match;
  }
  function titleOdds(pFirst) {
    const t = S.tour, ratings = [teamRating()].concat(t.entrants.slice(1).map(e => e.rating));
    const key = oddsCache.key + S.plan;
    if (oddsCache.tkey !== key) { oddsCache.tkey = key; oddsCache.title = PB.titleOdds(ratings, pFirst, PB.rng(hashStr(key)), 4000); }
    return oddsCache.title;
  }
  const pct = v => Math.round(v * 100) + '%';

  /* ---------- Shared pieces ---------- */
  function statRows(p, eff, opts) {
    opts = opts || {};
    return '<div class="stats">' + ['spd', 'acc', 'sta'].map(k => {
      const base = p[k], total = eff ? eff[k] : base, bonus = Math.max(0, total - base), sc = 100 / Math.max(100, total);   // gear can take him past 100: the bar still fits
      const train = '<span></span>';
      return `<div class="stat ${opts.them ? 'them' : ''}">${opts.them ? `<span title="${STAT_LONG[k]}">${STAT[k]}</span>` : `<button class="statk" data-act="info" data-k="${k}" aria-label="${STAT_LONG[k]}: what it does">${STAT[k]}</button>`}<span class="track"><span class="fill" style="width:${Math.min(base, total) * sc}%"></span><span class="bonus" style="width:${bonus * sc}%"></span></span><span class="v">${total}</span>${train}</div>`;
    }).join('') + '</div>';
  }
  const lb = w => w.toFixed(1) + ' lb';
  const spdTxt = v => v === 0 ? 'no speed change' : 'Speed ' + (v > 0 ? '+' : '') + v;
  const mkName = m => `${PB.ITEM[m.model].name} #${m.id}`;
  function itemBits(it) {
    const b = [];
    if (it.zoom > 1) b.push(it.zoom + 'x zoom' + (it.hot ? ', people glow' : ''));
    if (it.acc) b.push('+' + it.acc + ' Accuracy');
    if (it.rof) b.push('+' + it.rof + '% fire rate');
    if (it.run) b.push('+' + Math.round(it.run * 100) + ' run-and-gun');
    if (it.sta) b.push('+' + it.sta + ' Stamina');
    if (!b.length) b.push('no bonus');
    if (it.wt) b.push(lb(it.zoom ? PB.scopeWt(it.id, PB.labLv(S.gear, 'scope')) : it.wt));
    if (it.who) b.push('good for ' + it.who);
    return b.join(' · ');
  }
  function mkSummary(m) {
    const s = PB.markerStats(m), b = [];
    if (s.acc) b.push('Accuracy +' + s.acc);
    if (s.rof) b.push('Fire rate +' + s.rof + '%');
    if (s.run) b.push('Run-and-gun +' + Math.round(s.run * 100));
    if (s.sta) b.push('Stamina +' + s.sta);
    b.push(lb(s.wt) + ' carried (' + spdTxt(s.spd) + ')');
    return b.join(' · ');
  }
  const mkLine = p => { const m = mkOf(p); return m ? `<b>${esc(mkName(m))}</b> · ${mkSummary(m)}` : 'Rental marker · ' + lb(PB.STOCK_WT) + ' carried'; };
  const mkBtn = p => { const m = mkOf(p); return `<button class="btn small ghost" data-act="mk-go" data-id="${m ? m.id : 0}">${m ? 'Parts' : 'Get one'}</button>`; };
  const jobTag = p => `<span class="tag line">${esc(p.job.n)} · ${money(PB.payFor(p, S.unlocked))}/day</span>`;
  const sponsorOf = id => PB.SPONSORS.find(x => x.id === id) || {};
  const sponsorDisc = () => S.sponsors.reduce((a, id) => a + (sponsorOf(id).disc || 0), 0);
  const sponsorPay = () => S.sponsors.reduce((a, id) => a + (sponsorOf(id).pay || 0), 0);
  const feeFor = (i, n) => Math.round(PB.TIERS[i].fee * PB.sizePay(n) * (1 - 0.1 * PB.eLv(S.staff.mgr)) / 10) * 10;
  // Every tournament has its own field, new each week. The one you enter is kept with the tournament.
  // Fields change once the County Open is won; weather arrives with the State Cup. Before that it is the home field on a clear day.
  const fieldOf = i => { if (!rung('t1')) return Object.assign({}, PB.FIELD0); const f = PB.genField(PB.rng(hashStr((S.gid || 'x') + ':field:' + (S.week || 1) + ':' + i)), i); if (!rung('t2')) f.wx = 'clear'; return f; };
  const tourField = () => (S.tour && S.tour.field) || null;
  const wxOf = f => PB.WX[(f && f.wx) || 'clear'] || PB.WX.clear;
  const fieldLine = f => f ? `<b>${esc(f.name)}</b> · ${PB.fieldTraits(f).join(' · ')}${f.wx && f.wx !== 'clear' ? ' · <b>' + wxOf(f).name + '</b>' : ''}` : '';
  const FIELD_TIP = { Small: 'Small: fights happen at close range.', 'Mid-size': '', Big: 'Big: long shots and a long run to cover, so Accuracy and Speed matter more.', wide: '', narrow: '',
    'packed with bunkers': 'Packed with bunkers: a player who has stopped is hard to hit.', 'wide open': 'Wide open: not much cover once you stop.',
    'big gaps': 'Big gaps: runners get shot on the way in.', 'tight gaps': 'Tight gaps: it is safer to move up.',
    'long snake': 'Long snake: a Flank is well hidden.', 'short snake': 'Short snake: a Flank is exposed.' };
  const fatigue = opp => { const o = { dropA: PB.FATIGUE - PB.eLv(S.staff.pit), dropB: opp.drop != null ? opp.drop : PB.FATIGUE }; if (tourField()) o.field = tourField(); if (tourMode()) o.mode = tourMode(); const pg = paintNow(); if (pg) o.paintA = paintHit(pg, fireNow()); return o; };
  // Innate limits. Off in the early game (until staff open), so first recruits are alike. Each player's ceilings are worked
  // out once from his id (no dice used, so nothing else changes) and stored; nobody already on a team starts above his.
  const potOn = () => !!S && staffOpen();
  const u01 = str => (hashStr(str) % 100000) / 100000;
  const limU = p => k => u01('lim2:' + (S.gid || '') + ':' + p.id + ':' + k);
  // A player of his own who has no limits yet always has a little room left, so a new team loses nothing when limits begin.
  function pot(p) { if (!p.pot) { const L = PB.limitsFor(p, limU(p)); p.pot = {}; ['spd', 'acc', 'sta'].forEach(k => { p.pot[k] = Math.max(L[k], Math.min(PB.POT.hi, p[k] + PB.POT.room)); }); } return p.pot; }
  // Real limits: one star skill stays, and nothing else stands above its limit. For recruits, and once for teams from before 12/30.
  function limitPlayer(p) { if (!potOn() || !p) return p; p.pot = PB.limitsFor(p, limU(p)); ['spd', 'acc', 'sta'].forEach(k => { p[k] = Math.min(97, p[k], p.pot[k]); }); return p; }
  function realLimits() {
    if (!S || S.lim) return;
    S.lim = 1; if (!potOn()) return;
    S.preLim = {}; S.players.forEach(p => { S.preLim[p.id] = [p.spd, p.acc, p.sta]; });      // what they were, in case this has to be undone
    S.players.concat(S.market || [], (S.lg && S.lg.try) || []).forEach(limitPlayer);
    cheer('Real limits are on', ['Each player keeps his best skill. The other two now have a limit.', 'Front runs on Speed, Mid on Stamina, Back on Accuracy.'], '📏'); save();
  }
  const potK = (p, k) => potOn() ? (pot(p), PB.potK(p, k, S.staff)) : 1;
  const potGuess = (p, k) => { if (!potOn()) return null; const q = { spd: p.spd, acc: p.acc, sta: p.sta, pot: { spd: capOf(p, 'spd'), acc: capOf(p, 'acc'), sta: capOf(p, 'sta') } }, g = PB.potGuess(q, k, S.staff.scout, u01('guess:' + (S.gid || '') + ':' + p.id + ':' + k)); return g && [Math.min(97, g[0]), Math.min(97, g[1])]; };
  /* The scout on a recruit (12/30). A new scout gives a wide range and small talk; a better one narrows the range, names
     the skill, and says where to play him. He is vague when he is not sure. He is never wrong. */
  const SAY = {
    small: ['Good kid. Could go either way.', 'Plays hard. How far he goes, I could not tell you.', 'Looked fine to me. I would want another look.', 'I saw him once, in the rain.', 'I only caught the last game. He was still smiling.', 'His mom says he is great. That is all I have.', 'I like him. I cannot tell you why yet.', 'Quiet one. I did not learn much.', 'He talked the whole game. I lost track of how he played.', 'I watched the wrong field for a while. Sorry.', 'People here know his name. I need to find out why.', 'Nothing bad to say. Nothing big to say either.'],
    star2: ['{S} is his best skill. The rest, I am less sure about.', 'You notice his {S} first.', 'Ask anyone here and they bring up his {S}.', '{S} is what he brings. I am still working out the rest.', 'I wrote down one word: {S}.', 'He leans on his {S}, and it works.'],
    star: { spd: ['First off the break, every time I watched.', 'He was in the bunker before they looked up.', 'You hear his feet, then he is gone.', 'He beats people to the good spots.'], acc: ['He waits, then one shot and it is over.', 'He does not waste paint.', 'Nobody wanted to lean out while he was up.', 'He hits the small stuff: hoppers, elbows, toes.'], sta: ['Last game of the day, and he looked like it was the first.', 'Everyone else was bent over. He was asking who is next.', 'He never took a point off.', 'He gets better as the other team gets tired.'] },
    done: ['His {S} is about as good as it will get.', 'What you see is what you get with his {S}.', 'I do not see more {S} coming.'],
    reach: ['His {S} can reach {n} or better.', 'Work with him and his {S} gets to {n}, maybe past it.', 'I would bet on {n} for his {S}.'],
    climb: ['His {S} is still climbing.', 'There is a little more {S} in there.'],
    lowDone: ['Do not expect much more from his {L}.', '{L} is his weak side, and it will stay that way.', 'His {L} is close to done.'],
    lowRoom: ['His {L} has room, but it stops well short.', '{L} is the soft spot. You can help it, not fix it.', 'You can train his {L} up some. It will never be his game.'],
    fit: ['A natural {P}.', 'Put him at {P} and leave him there.', '{P} is home for him.'],
    move: ['He plays {Q}, but I would teach him {P}.', 'They have him at {Q}. I think that is wrong. Try {P}.', 'Right player, wrong spot: move him from {Q} to {P}.'],
    flat: 'Even across the board today.', gap: 'One big strength, and a long drop after it.',
    young: ['He is {a}. You would have him for years.', 'Only {a}, so he learns fast.'], prime: ['At {a}, this is his prime.', 'He is {a} and knows what he is by now.'], old: ['He is {a} and starting to slow. Sign him for now, not for later.', 'At {a} he has a few good seasons left.'],
    want: { play: 'He asked me twice if he would start.', pos: 'He sees himself at {Q}. Moving him will not be popular.', win: 'He hates losing. I saw him walk it off alone.', gear: 'He spent our whole talk looking at the markers.', train: 'He wanted to know who coaches you.', stage: 'He wants the big events, and he says so.', rest: 'He likes his days off. Plan for it.', improve: 'He stayed after to work on his own. Nobody told him to.', lux: 'He asked what seat he gets on the plane.' } };
  function scoutSays(p) {
    const lv = S.staff.scout; if (!(lv > 0)) return 'No scout, so nobody knows his limits.';
    const star = PB.starOf(p), SPOT = { spd: 'F', sta: 'M', acc: 'B' }[star], own = ['spd', 'acc', 'sta'].filter(k => k !== star), low = own.sort((a, b) => capOf(p, a) - capOf(p, b))[0], g = potGuess(p, star), age = ageOf(p);
    // Each kind of line has its own draw, so two players with the same skills still read differently. Every line is true of him.
    const say = (k, a) => a[Math.floor(u01('say:' + k + ':' + (S.gid || '') + ':' + p.id) * a.length)], fill = t => t.replace(/\{(\w)\}/g, (_, c) => ({ S: STAT_LONG[star], L: STAT_LONG[low], n: g[0], P: PB.SLOT_NAME[SPOT], Q: PB.SLOT_NAME[p.pref], a: age })[c]);
    const ages = say('age', age <= PB.AGE.fast ? SAY.young : age < PB.AGE.fade ? SAY.prime : SAY.old), heard = (p.wants || []).slice(0, lv >= 3 ? 9 : lv), move = p.pref !== SPOT;
    const want = say('want', heard.map(k => SAY.want[k]).filter(Boolean).concat(ages));
    if (lv < 2) return fill(say('small', SAY.small));
    if (lv < 3) return [say('star2', SAY.star2), want].map(fill).join(' ');
    const top = capOf(p, star) - p[star] <= 3 ? 'done' : g[0] > p[star] + 1 ? 'reach' : 'climb', gap = p[star] - Math.max(p[own[0]], p[own[1]]), even = p[star] - Math.min(p[own[0]], p[own[1]]);
    const mid = capOf(p, low) - p[low] <= 5 ? 'lowDone' : 'lowRoom', shape = even <= 6 ? SAY.flat : gap >= 14 ? SAY.gap : '';
    return [say('open', SAY.star[star]), say(top, SAY[top]), shape || say(mid, SAY[mid]), say('spot', move ? SAY.move : SAY.fit), want].map(fill).join(' ');
  }
  /* What a recruit will want from him once he is on the team. A new scout hears one thing, a better one two, a good one all
     of it and says how hard he will be to keep happy. A tick means the team already does it. */
  const WANT_ASK = { play: () => 'To start', pos: p => 'To play ' + PB.SLOT_NAME[p.pref], win: () => 'To win half his matches', gear: () => 'A ' + money(PB.GEAR_WANT[Math.min(S.unlocked, PB.TIERS.length - 1)]) + ' marker', train: () => 'A good coach', stage: () => 'The biggest events', rest: () => 'A day off every week', improve: () => 'To train ' + PB.IMPROVE.days + ' days a week', lux: () => 'First class travel' };
  const wantDone = (p, k) => k === 'lux' ? S.travel === 'first' : ['win', 'train', 'stage'].includes(k) && PB.wantStatus(S, p, k).ok;
  function wantRows(p) {
    const lv = S.staff.scout || 0, all = p.wants || []; if (!lv || !all.length) return '';
    const see = lv >= 3 ? all : all.slice(0, lv), cost = all.filter(k => ['play', 'pos', 'gear', 'rest', 'lux'].includes(k) && !wantDone(p, k)).length;
    const sum = lv < 3 ? 'There may be more.' : (all.includes('improve') ? 'Hard worker. He learns faster. ' : '') + (cost >= 2 ? 'Hard to keep happy.' : cost ? 'One thing to look after.' : 'Easy to keep happy.');
    return `<div class="rwant"><b>Wants</b>${see.map(k => `<span class="chip ${k === 'improve' ? 'you' : wantDone(p, k) ? 'up' : ''}">${k === 'improve' ? '★ ' : wantDone(p, k) ? '✓ ' : ''}${WANT_ASK[k](p)}</span>`).join('')}<span class="rsum">${sum}</span></div>`;
  }
  // A recruit's three skills: where he is today, and the scout's range for his limit drawn on the same bar.
  function recruitRows(p) {
    if (!potOn()) return statRows(p, null);
    const who = S.crew && S.crew.scout && S.staff.scout > 0 ? first(S.crew.scout.n) + ', scout' : '';
    return `<div class="scoutline">${['spd', 'acc', 'sta'].map(k => { const g = potGuess(p, k); return `<div class="rlim"><span>${STAT_LONG[k]}</span><span class="rbar"><i style="width:${p[k]}%"></i>${g ? `<u style="left:${g[0]}%;width:${Math.max(2, g[1] - g[0])}%"></u>` : ''}</span><b>${Math.round(p[k])}<em>/${g ? (g[0] === g[1] ? g[0] : g[0] + '–' + g[1]) : '?'}</em></b></div>`; }).join('')}<div class="rsay">${who ? '<b>' + esc(who) + ':</b> ' : ''}${esc(scoutSays(p))}</div>${wantRows(p)}</div>`;
  }
  /* Ages (12/31). Worked out once from his id, with no dice, then kept on him. Anyone already on a team starts 18 to 23;
     free agents run 18 to 34, and an older one has already lost what those years take. */
  function ageOf(p) {
    if (p.age != null) return p.age;
    const top = S.players.includes(p) ? PB.AGE.own : PB.AGE.hi; p.age = PB.AGE.lo + Math.floor(u01('age:' + (S.gid || '') + ':' + p.id) * (top - PB.AGE.lo + 1));
    for (let a = PB.AGE.fade; a <= p.age; a++) { const f = PB.ageFade(a); p.fade = p.fade || { spd: 0, acc: 0, sta: 0 }; ['spd', 'acc', 'sta'].forEach(k => { p.fade[k] += f[k]; }); }
    return p.age;
  }
  const ageAll = () => { if (S) S.players.concat(S.market || [], (S.lg && S.lg.try) || []).forEach(ageOf); };
  const ageTag = p => { const a = ageOf(p); return `<span class="tag ${a >= PB.AGE.fade ? 'out' : a <= PB.AGE.fast ? 'you' : 'line'}">Age ${a} · ${PB.ageStage(a)}</span>`; };
  // The season is over: everyone is a year older. Some fade, and anyone who turns 40 retires.
  function birthdays() {
    const save = PB.ageSave(S.staff.trainer, cxLv('gym')), notes = [], gone = [];
    S.players.forEach(p => {
      p.age = ageOf(p) + 1; const f = PB.ageFade(p.age), lost = [];
      ['spd', 'acc', 'sta'].forEach(k => { let n = 0; for (let i = 0; i < f[k]; i++) if (u01('fade:' + (S.gid || '') + ':' + p.id + ':' + p.age + k + i) >= PB.planSave(save, p.yng)) n++;
        if (!n) return; p.fade = p.fade || { spd: 0, acc: 0, sta: 0 }; p.fade[k] += n; p[k] = Math.max(25, p[k] - n); lost.push('−' + n + ' ' + STAT_LONG[k]); });
      p.yng = 0;
      if (p.age >= PB.AGE.out) gone.push(p); else if (p.age === PB.AGE.out - 1) notes.unshift(p.name + ' is ' + p.age + '. Next season is his last.'); else if (lost.length) notes.push(p.name + ', ' + p.age + ': ' + lost.join(', '));
    });
    if (notes.length) cheer('A year older', notes.slice(0, 4).concat(notes.length > 4 ? ['And ' + (notes.length - 4) + ' more. See each player card.'] : []), '🎂');
    gone.forEach(p => {
      let kid = null; if (S.players.length <= fmtN()) {        // never short of a team: a young player steps up into his spot
        kid = PB.genPlayer(R, Math.max(30, PB.ovr(p) - 12), S.nextId++); kid.pref = p.pref; kid.age = 19; kid.health = 100; limitPlayer(kid); uniqueNames([kid], S.players); S.players.push(kid); }
      const card = { id: p.id, name: p.name, num: p.num, pref: p.pref, look: lookOf(p), ov: PB.ovr(p), car: p.car || null };
      if (!letGo(p.id)) return; inPaper('retire', p.name + ' retires', 'He is ' + p.age + (car(p).m ? ', with ' + car(p).tags + ' tags in ' + car(p).m + ' match' + (car(p).m === 1 ? '' : 'es') : '') + '.'); if (kid) inPaper('sign', kid.name, 'Steps up at ' + kid.age + '.'); S.retired = (S.retired || []).concat(card).slice(-20);
      const c = car(p); cheer(first(p.name) + ' retires', [p.name + ' is ' + p.age + '.', c.m ? c.m + ' matches, ' + c.tags + ' tags, ' + c.tw + (c.tw === 1 ? ' title' : ' titles') : '', 'His card hangs in the trophy room.', kid ? kid.name + ', ' + kid.age + ', steps up to take his spot.' : ''], '🎖️');
    });
  }
  /* ---------- The trainer's season plan ----------
     He needs a gym to work in: one spot more than its level. He fills the spots himself when a season starts; a spot the
     player has changed (me) is left alone. Hurt players come first: they take spots for rehab, and the last on the list wait. */
  const PLAN_NAME = { spd: 'Speed', sta: 'Stamina', age: 'Stay young' };
  const planOn = () => !!gymBoss() && cxLv('gym') > 0, planSpots = () => planOn() ? Math.min(S.players.length, cxLv('gym') + 1) : 0;
  const planOk = (p, k) => k === 'age' ? ageOf(p) >= PB.AGE.fade - 1 : (k === 'spd' || k === 'sta') && (capOf(p, k) || 97) < 97;
  // What he would pick for a player: hold on to an older one, else push the limit his spot runs on, else the one he is closest to.
  function planPick(p) {
    if (planOk(p, 'age')) return 'age'; const key = PB.KEYSTAT[p.pref], ok = ['spd', 'sta'].filter(k => planOk(p, k));
    return ok.includes(key) ? key : ok.sort((a, b) => (capOf(p, a) - p[a]) - (capOf(p, b) - p[b]))[0] || 'sta';
  }
  function plans() {
    const n = planSpots(); let L = (S.prog || []).filter((x, i, a) => byId(x.id) && PLAN_NAME[x.k] && a.findIndex(y => y.id === x.id) === i);
    if (n) { L = L.slice(0, n); L.forEach(x => { if (!planOk(byId(x.id), x.k)) { x.k = planPick(byId(x.id)); delete x.me; } });
      const rest = S.players.filter(p => !L.some(x => x.id === p.id)).sort((a, b) => ((slotOf(b.id) >= 0) - (slotOf(a.id) >= 0)) || ((ageOf(b) >= 30) - (ageOf(a) >= 30)) || PB.ovr(b) - PB.ovr(a));   // starters first
      while (L.length < n && rest.length) { const p = rest.shift(); L.push({ id: p.id, k: planPick(p) }); } S.prog = L; }
    return n ? L : [];
  }
  const planNew = all => { S.prog = all ? [] : (S.prog || []).filter(x => x.me); plans(); };
  // Who he sees this week: the hurt first, then down the list while there are spots.
  function planWeek() {
    const n = planSpots(), hurt = S.players.filter(p => p.inj).slice(0, n).map(p => p.id);
    return { hurt, on: n ? plans().filter(x => !byId(x.id).inj).slice(0, n - hurt.length) : [] };
  }
  const planHas = (p, k) => planOn() && planWeek().on.some(x => x.id === p.id && x.k === k);
  const planLeft = (p, k) => PB.planNeed((p.up || {})[k], S.staff.trainer);
  function planRun() {
    if (!planOn()) return; const W = planWeek(), up = [];
    W.hurt.forEach(id => { const p = byId(id); if (!p.inj.f && R() < PB.PLAN.rehab) p.inj.w--; });
    W.on.forEach(x => { const p = byId(x.id); if (x.k === 'age') { p.yng = (p.yng || 0) + 1; return; }
      p.pgw = p.pgw || {}; p.pgw[x.k] = (p.pgw[x.k] || 0) + 1; if (p.pgw[x.k] < planLeft(p, x.k)) return;
      pot(p); p.pgw[x.k] = 0; p.up = p.up || {}; p.up[x.k] = (p.up[x.k] || 0) + 1; up.push(p.name + ': ' + STAT_LONG[x.k] + ' limit is ' + capOf(p, x.k) + ' now'); });
    if (up.length) cheer('A higher limit', up.concat('Your trainer\'s plan paid off.'), '💪');
  }
  const trainOdds = (p, k) => Math.min(1, (planHas(p, k) ? PB.PLAN.train : 1) * PB.ageTrain(ageOf(p)) * PB.trainChance(p[k], S.staff.coach, S.staff.field) * PB.moodTrain(p) * potK(p, k) * ((p.wants || []).includes('improve') ? PB.IMPROVE.k : 1));
  function meter(label, val, lvl) { return `<span class="meter ${lvl.cls}"><i>${label}</i><span class="track"><span class="fill" style="width:${val}%"></span></span><b>${val}</b></span>`; }
  // Mood and what players play for are switched off until a team manager is hired. Until then every mood sits at a
  // neutral 60, which changes nothing in a match or in training.
  // S.hired is who is under contract (levels). S.staff is who is working this week: the same, unless a wage was missed.
  const hired = k => (S && S.hired && S.hired[k]) || 0;
  const staffOpen = () => !!S && (S.trophies[2] > 0 || S.trophies[PB.STAFF_TIER] > 0 || inDiv(PB.STAFF_TIER) || PB.STAFF_ORDER.some(k => hired(k) > 0));
  const wageOf = lv => lv > 0 ? Math.round(PB.workPay(S.unlocked) * PB.staffWage(lv) / 10) * 10 : 0;
  const wageBill = () => PB.STAFF_ORDER.reduce((s, k) => s + wageOf(hired(k)), 0);
  const tally = (k, v) => { if (!S.wk) S.wk = { work: 0, prize: 0, ach: 0, fee: 0, start: S.cash }; S.wk[k] = (S.wk[k] || 0) + v; };
  // The week's ledger behind the profit and loss statement: every dollar in or out, by category and by who or what.
  const book = (dir, cat, label, v) => { if (!v) return; if (!S.wk) tally('work', 0); const L = S.wk.items || (S.wk.items = []); const hit = L.find(x => x.d === dir && x.c === cat && x.l === label); if (hit) hit.v += v; else L.push({ d: dir, c: cat, l: label, v }); };
  // Fans and merchandise. Winning brings fans, titles bring a lot of them, losing costs a few. Fans only turn into
  // money once you sell them something: each step up in merchandise earns more per fan, every week.
  const MERCH = [{ name: 'Nothing for sale', per: 0, cost: 0 }, { name: 'Merch table', per: 0.5, cost: 500 }, { name: 'Online store', per: 1, cost: 3000 }, { name: 'Team shop', per: 2, cost: 12000 }];
  const fansOn = () => (S.fans || 0) > 0 || (late() ? rung('fans') : (S.trophies || []).some(n => n > 0));
  const merchBase = () => Math.round((S.fans || 0) * MERCH[S.merch || 0].per * cxMerch() * (1 + PB.LAB_MERCH * PB.labLv(S.gear, 'kit')) / 10) * 10;
  /* The team's own uniform, shoe and mask on sale. Each opens with the first version the partner finishes, and one player puts his name on it.
     It sells as a share of what the merchandise makes; a name with more followers sells more. */
  const wearSet = (q, o) => { S.kit = q === 'kit' ? Object.assign({}, S.kit, o) : Object.assign({}, S.kit, { [q]: Object.assign({}, (S.kit || {})[q], o) }); };
  const wearSig = q => (S.gear.sig && S.gear.sig[q] && byId(S.gear.sig[q])) || null;
  const starCut = p => p ? Math.min(0.15, Math.sqrt(p.soc || 0) * 0.002) : 0;
  const wearEarn = (q, p) => Math.round(merchBase() * (0.10 + Math.min(0.10, 0.01 * PB.labVer(S.gear, q)) + starCut(p)) / 10) * 10;
  const wearPay = q => S.gear && S.gear.sig && S.gear.sig[q] && PB.labVer(S.gear, q) > 0 ? wearEarn(q, wearSig(q)) : 0;
  const SOLD = ['kit', 'shoe', 'mask'], soldPay = () => SOLD.reduce((a, q) => a + wearPay(q), 0);
  const merchPay = () => merchBase() + soldPay();
  const addFans = n => { if (late() && !fansOn()) return; S.fans = Math.max(0, Math.round((S.fans || 0) + n)); };
  /* Three ways to win fans, besides winning. Adverts: a standing weekly order, money for fans. Faces of the team: up to
     three players post every week; more tags and more followers pull more fans, their following never stops growing,
     and now and then a clip takes off. Both are set once and run by themselves: no weekly clicking. A fan event is the
     one that is a choice each week: the whole team gives up a prep day to meet people. All of it grows with your division. */
  // The bigger the buy, the cheaper each fan (Tray 12/30): $25, $20, $16, $12 and $10 a fan before the fan rules scale them.
  const ADS = [{ n: 'No adverts', c: 0, f: 0 }, { n: 'Flyers', c: 150, f: 6 }, { n: 'Radio spot', c: 600, f: 30 }, { n: 'Billboard', c: 2000, f: 125 }, { n: 'TV spot', c: 6000, f: 500 }, { n: 'Streaming deal', c: 15000, f: 1500 }];
  const fanK = () => 1 + 0.5 * (S.unlocked || 0), fanCostK = () => 1 + 0.6 * (S.unlocked || 0);
  const adCost = i => Math.round(ADS[i].c * fanCostK() / 10) * 10, adFans = i => Math.round(ADS[i].f * fanK());
  const FACES = 3, postFans = p => (1.5 + car(p).tags * 0.02 + Math.sqrt(p.soc || 0) * 0.04) * fanK();
  const faces = () => (S.faces || []).filter(id => byId(id));
  const socTxt = n => n >= 1e6 ? (n / 1e6).toFixed(1) + 'm' : n >= 1000 ? (n / 1000).toFixed(1) + 'k' : String(n);
  function facesWeek() {                       // run when a week closes
    const rows = [];
    faces().forEach(id => {
      const p = byId(id), roll = R(), k = roll < 0.08 ? 4 : roll > 0.92 ? 0.2 : 0.8 + R() * 0.4, n = Math.max(1, Math.round(postFans(p) * k));
      addFans(n); p.soc = Math.round((p.soc || 0) + n * 12); p.health = Math.max(0, p.health - 3);
      rows.push({ n: first(p.name), f: n, k: k === 4 ? 1 : k === 0.2 ? -1 : 0 });
    });
    S.faces = faces(); S.fanLog = rows.length ? rows : null;
  }
  const FANEV = [
    { k: 'meet', n: 'Meet and greet', c: 0, f: () => 8 + 2 * S.players.length },
    { k: 'clinic', n: 'Kids clinic', c: 300, mood: 4, f: () => 14 + 3 * S.players.length },
    { k: 'open', n: 'Open practice', c: 0, f: () => 10 + lvNum([0, 10, 25, 60], 20, cxLv('stands')), need: () => cxLv('stands') ? '' : 'Needs seating' }];
  const fanEvCost = e => Math.round(e.c * fanCostK() / 10) * 10, fanEvFans = e => Math.round(e.f() * fanK());
  const fanEvWhy = e => (S.fanEvWk === (S.week || 0) ? 'One a week' : !prepping() || S.day > PB.PREP_DAYS ? 'No prep day left' : e.need && e.need() ? e.need() : S.cash < fanEvCost(e) ? 'Need ' + money(fanEvCost(e)) : '');
  function fanGrow() {
    const fs = faces(), list = S.players.slice().sort((x, y) => postFans(y) - postFans(x)), show = list.filter((p, i) => i < 6 || fs.includes(p.id));
    return `<div class="eyebrow">Adverts · every week</div>
      <div class="fgrid two">${ADS.map((a, i) => `<button class="btn small ${(S.ads || 0) === i ? 'go' : 'ghost'}" data-act="ads" data-i="${i}"><b>${a.n}</b>${i ? `<small>${money(adCost(i))} · +${adFans(i)} fans · ${money(Math.round(adCost(i) / Math.max(1, adFans(i))))} a fan</small>` : '<small>&nbsp;</small>'}</button>`).join('')}</div>
      ${(S.fans || 0) > 0 && merchPay() + cxConc() > 0 ? `<div class="muted">A fan is worth <b>$${((merchPay() + cxConc()) / S.fans).toFixed(2)}</b> a week. Flyers pay back in about ${Math.max(1, Math.round(adCost(1) / Math.max(1, adFans(1)) / ((merchPay() + cxConc()) / S.fans)))} weeks.</div>` : ''}
      <div class="eyebrow">Faces of the team · ${fs.length} of ${FACES}${info('faces')}</div>
      <div class="fgrid">${show.map(p => { const on = fs.includes(p.id); return `<button class="btn small ${on ? 'go' : 'ghost'}" data-act="face" data-id="${p.id}" ${!on && fs.length >= FACES ? 'disabled' : ''}><b>${esc(first(p.name))}</b><small>+${Math.round(postFans(p))} · ${socTxt(p.soc || 0)}</small></button>`; }).join('')}</div>
      ${S.fanLog ? `<div class="muted">Last week: ${S.fanLog.map(r => esc(r.n) + ' +' + r.f + (r.k > 0 ? ', it took off' : r.k < 0 ? ', it fell flat' : '')).join(' · ')}</div>` : ''}
      <div class="eyebrow">Fan event · costs the team a prep day</div>
      ${FANEV.map(e => { const why = fanEvWhy(e); return `<div class="row"><span><b>${e.n}</b><br><span class="muted">+${fanEvFans(e)} fans${fanEvCost(e) ? ' · ' + money(fanEvCost(e)) : ''}${e.mood && moodOn() ? ' · mood up' : ''}</span></span><button class="btn small ${why ? '' : 'go'}" data-act="fanev" data-k="${e.k}" ${why ? 'disabled' : ''}>${why || 'Hold it'}</button></div>`; }).join('')}`;
  }
  function fansCard() {
    if (!fansOn()) return lockBox('Fans and merchandise', LADDER.find(r => r.k === 'fans').when);
    const lv = S.merch || 0, next = MERCH[lv + 1];
    return `<div class="card"><div class="row"><div><div class="eyebrow">Fans${info('fans')}</div><div class="ovr">${(S.fans || 0).toLocaleString('en-US')}</div></div><div style="text-align:right"><div class="eyebrow">Merchandise</div><b>${lv ? money(merchPay()) + ' a week' : 'Not selling yet'}</b></div></div>
      <div class="muted"><b>${MERCH[lv].name}</b>${lv ? ': ' + money(MERCH[lv].per * 100) + ' a week for every 100 fans.' : '. Fans pay nothing until you sell them something.'}</div>
      ${next ? `<button class="btn wide ${S.cash >= next.cost ? 'go' : ''}" data-act="merch" ${S.cash < next.cost ? 'disabled' : ''}>${esc(next.name)} · ${money(next.cost)} · ${money(next.per * 100)} per 100 fans</button>` : '<div class="muted">Your merchandise is as big as it gets.</div>'}
      ${fanGrow()}</div>`;
  }
  // Start of a week: pay everyone who can be paid, in order. Anyone unpaid sits out until next payday.
  function payroll() {
    let paid = 0; const out = [];
    PB.STAFF_ORDER.forEach(k => { const lv = hired(k); if (!lv) return; const w = wageOf(lv); if (S.cash >= w) { S.cash -= w; paid += w; S.staff[k] = lv; book('out', 'Staff wages', PB.STAFF[k].name, w); } else { S.staff[k] = 0; out.push(PB.STAFF[k].name); } });
    return { paid, out };
  }
  const moodOn = () => hired('mgr') > 0;
  // A paid week on the job is a week of experience; enough of them and he moves up a level by himself. Then a new list of
  // people looking for work.
  function staffWeek() {
    S.staffUp = [];
    PB.STAFF_ORDER.forEach(k => { const c = k !== 'field' && S.crew && S.crew[k]; if (!c || !S.staff[k]) return; c.xp = (c.xp || 0) + 1;
      if (c.xp >= PB.staffXpNeed(c.lv)) { c.lv++; c.xp = 0; S.hired[k] = c.lv; S.staff[k] = c.lv; S.staffUp.push(c.n + ' · ' + PB.STAFF[k].name.toLowerCase() + ' level ' + c.lv); } });
    S.staffMarket = staffOpen() ? PB.genStaffMarket(R, Math.max(S.unlocked || 0, S.lg ? S.lg.div : 0) + (S.season || 1) - 1, 4) : [];
  }
  const moodOff = () => { if (!moodOn()) { S.players.concat(S.market || [], S.obPick || []).forEach(p => { p.mood = 60; }); S.moodLog = null; } };
  // Mood colours: green fired up, grey steady (no bonus, no penalty), gold unhappy, red wants out.
  const MOOD_CLS = { 'Fired up': 'good', Steady: 'steady', Unhappy: 'ok', 'Wants out': 'bad' };
  // Mood is a face, not a word (12/28): grin, smile, frown, scowl, in the same four colours. The word stays as the picture's label.
  const FACE = { 'Fired up': ['#4a9a35', 'M7 13.5 Q12 19.5 17 13.5 Z', ''], Steady: ['#9aa5ad', 'M8 14.5 Q12 17 16 14.5', ''], Fine: ['#4a9a35', 'M8 14.5 Q12 17 16 14.5', ''], Unhappy: ['#e0a81e', 'M8 16.5 Q12 13.5 16 16.5', ''], 'Wants out': ['#d2443a', 'M8 17 Q12 13 16 17', 'M6 7.5 L10 9.2 M18 7.5 L14 9.2'] };
  const moodFace = (p, px) => { const n = moodOn() ? PB.moodLevel(p.mood).name : 'Fine', f = FACE[n] || FACE.Steady; return `<svg class="face" width="${px || 20}" height="${px || 20}" viewBox="0 0 24 24" role="img" aria-label="Mood: ${n}"><title>${n}</title><circle cx="12" cy="12" r="10.5" fill="${f[0]}" stroke="#15181a" stroke-width="1.6"/><circle cx="8.5" cy="10" r="1.5" fill="#15181a"/><circle cx="15.5" cy="10" r="1.5" fill="#15181a"/><path d="${f[1]}" fill="${n === 'Fired up' ? '#fff' : 'none'}" stroke="#15181a" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/>${f[2] ? `<path d="${f[2]}" fill="none" stroke="#15181a" stroke-width="1.6" stroke-linecap="round"/>` : ''}</svg>`; };
  const meters = p => { const ml = PB.moodLevel(p.mood); return `<div class="meters">${moodOn() ? meter(moodFace(p), p.mood, { cls: MOOD_CLS[ml.name] || ml.cls }) : meter(moodFace(p), 100, { cls: 'good' })}${meter('Health', p.health, PB.healthLevel(p.health))}</div>`; };
  // On the main page a player only speaks up when something is wrong; the detail lives on his own page.
  // Injuries start with the league, so a first-week team never meets one. Care is the trainer's level (0 until one is hired).
  const injOn = () => !!S.lg, injCare = () => (S.staff && S.staff.trainer) || 0;
  const wks = n => n + ' week' + (n === 1 ? '' : 's');
  const hurtLines = L => (L.hurt || []).map(h => `<div><span class="chip down" style="white-space:normal">${esc(first(h.name))}: ${esc(h.n.toLowerCase())}${h.worse ? ' got worse' : ''} · ${wks(h.w)}${h.k ? ' · ' + STAT_LONG[h.k] + ' −' + PB.INJ.pen : ''}</span></div>`).join('') + ((L.saved || []).length ? `<div><span class="chip up" style="white-space:normal">The shoe saved ${L.saved.map(esc).join(' and ')} from a leg injury</span></div>` : '') + ((L.padded || []).length ? `<div><span class="chip up" style="white-space:normal">The padding saved ${L.padded.map(esc).join(' and ')} from an injury</span></div>` : '');
  const flag = p => { const ml = PB.moodLevel(p.mood), hl = PB.healthLevel(p.health), bits = [p.inj ? p.inj.n + ' (' + wks(p.inj.w) + ')' : '', moodOn() && ml.d < 0 ? moodFace(p, 16) : '', hl.d <= -5 ? hl.name : ''].filter(Boolean); return bits.length ? `<button class="chip down flagbtn" data-act="open-player" data-id="${p.id}">${bits.join(' ')} · why ›</button>` : ''; };
  // What moves his mood, at a glance: each thing he plays for, green when met and red when not.
  const wantLine = p => { const ml = PB.moodLevel(p.mood); return `<div class="wantline"><span class="muted">${moodFace(p, 18)}${ml.d ? ' ' + (ml.d > 0 ? '+' : '') + ml.d + ' all stats' : ''}</span>${(p.wants || []).map(k => { const w = PB.wantStatus(S, p, k); return `<span class="chip ${w.ok ? 'up' : 'down'}">${w.ok ? '✓' : '✗'} ${PB.WANT_NAME[k]}</span>`; }).join('')}</div>`; };
  function jobSeg(p) {
    const j = S.jobs[p.id] || 'work';
    const hook = p.id === S.players[0].id ? k => ` data-tour="${k === 'work' || k === 'rest' ? k : 'train'}"` : () => '';
    const b = (k, label, sub) => `<button data-act="job" data-id="${p.id}" data-j="${k}"${hook(k)} aria-pressed="${j === k}">${label}<small>${sub}</small></button>`;
    const tr = k => { if (openStage() < 1) return `<button disabled${hook(k)}>${STAT[k]}<small>🔒 win 1</small></button>`; const c = trainOdds(p, k); return b(k, STAT[k], p[k] >= 97 ? p[k] : p[k] + (c < 1 ? ' · ' + Math.round(c * 100) + '%' : '')); };
    return `<div class="seg" style="grid-template-columns:1.25fr 1fr 1fr 1fr 1fr">${b('work', 'Work', '+' + money(PB.payFor(p, S.unlocked)))}${tr('spd')}${tr('acc')}${tr('sta')}${b('rest', 'Rest', '1 day')}</div>`;
  }
  const prepping = () => !S.tour && S.day <= PB.PREP_DAYS;
  const prefTag = p => `<span class="tag line">Main: ${PB.SLOT_NAME[p.pref]}</span>`;
  // The spot he rates highest at today, skill and learning together. A tie goes to his main spot.
  const bestSpot = p => { const v = r => PB.spotBonus(p, r) + PB.fitBonus(p, r); return PB.SLOTS.slice().sort((a, b) => v(b) - v(a) || (b === p.pref) - (a === p.pref))[0]; };
  // The list grouped by main spot (12/30: "It should never say bench. It should show their primary spot"). Starters first, with a star.
  // Under the spot: what he is learning if he plays somewhere else, or a nudge when his skill belongs somewhere else.
  // Who starts follows the size picked over the field: 3 v 3, 5 v 5, 7 v 7 or 10 v 10.
  const startAt = p => { const i = sqIds().indexOf(p.id); return i >= 0 ? PB.rolesFor(sqN())[i] : null; };
  const bySpot = row => { const eff = (p, r) => PB.ovr(PB.effective(p, r, S.gear, mkOf(p), S.staff.tech));
    return PB.SLOTS.map(r => { const l = S.players.filter(p => p.pref === r).sort((a, b) => !!startAt(b) - !!startAt(a) || eff(b, r) - eff(a, r)); return `<div class="tgroup"><b>${PB.SLOT_NAME[r]}</b><span>${{ F: 'Speed', M: 'Stamina', B: 'Accuracy' }[r]}</span><em>${l.length || 'nobody'}</em></div>${l.map(row).join('')}`; }).join(''); };
  const starName = p => `${startAt(p) ? '<i class="st" title="Starts">★</i>' : ''}${esc(first(p.name))}`;
  const spotNote = p => { const at = startAt(p), b = bestSpot(p);
    return at && at !== p.pref ? `<small class="nt">at ${PB.SLOT_NAME[at]} ${PB.spotPlayed(p, at)}/${PB.LEARN}</small>` : b !== p.pref ? `<small class="nt">try ${PB.SLOT_NAME[b]}</small>` : ''; };
  const learnTag = p => PB.SLOTS.filter(r => r !== p.pref && p.sp && p.sp[r] > 0).map(r => `<span class="tag line">Learning ${PB.SLOT_NAME[r]} ${p.sp[r]}/${PB.LEARN}</span>`).join(' ');

  /* ---------- Screens ---------- */
  /* First open (1/1, his words: "you click the app and man, you start playing the game"). One button. The team name comes after
     his first win on the field, saving it to an account after three, and only playing online needs a sign-in. */
  function viewSetup() {
    const A = window.PBAuth, lost = !!(A && A.enabled && A.lost && A.lost()), wait = cloud.state === 'checking' && (PBStore.mayHaveRemote() || (!!A && A.enabled && A.handoffPending()) || /access_token/.test(location.hash)), have = ui.haveTeam || lost || !!acct.err || !!acct.msg || acct.busy || !!ui.loadErr;
    return `
      <div class="title">Win the <em>World Cup.</em></div>
      <img class="startpic" src="img/hq-field.jpg" alt="">
      <button class="btn go wide startbtn" data-act="start" ${wait ? 'disabled' : ''}>${wait ? 'Checking for a saved team…' : 'Play'}</button>
      <div style="text-align:center"><b>Free. No ads. No sign-up.</b></div>
      ${keeps ? '' : '<div class="card" id="nokeep" style="border-color:var(--bad)"><div><b>This browser is not saving.</b> You can play, but your team will be gone when you close it. To keep it, open the link in Safari or Chrome, not a private window.</div></div>'}
      ${otherTeams()}
      ${own.rows ? '<div class="card soft"><div class="row"><div><div class="eyebrow">Owner</div><div>Who is playing, and for how long.</div></div><button class="btn small" data-tab="own">Owner\'s page</button></div></div>' : ''}
      ${cloud.state === 'on' ? `<div class="card soft"><div>Signed in as <b>${esc(cloud.remote.name)}</b>. No team is saved there yet, so tap Play. If you played before without signing in, sign out to find that team.</div></div>` : ''}
      ${have ? acctCard() + `<div class="card soft"><button class="btn small ghost" data-act="load-open" style="align-self:flex-start">${ui.loadOpen ? 'Close' : 'Load a save code'}</button>
        ${ui.loadOpen ? `<label for="load-code">Paste a save code<textarea id="load-code" rows="4" placeholder="PB1.…">${esc(ui.loadText)}</textarea></label>${ui.loadErr ? '<div style="color:var(--bad)">' + esc(ui.loadErr) + '</div>' : ''}<button class="btn small" data-act="load-go" style="align-self:flex-start">Load this team</button>` : ''}</div>`
        : '<button class="btn wide" data-act="have-team">I already have a team</button>'}
      <div class="muted" style="text-align:center">${keeps ? 'Your team is saved on this device. ' : ''}Under 13? Show a parent the <a href="privacy.html" style="color:inherit;font-weight:700">privacy page</a>.</div>`;
  }
  // The baby steps, one at a time over HQ. Later puts a step off for a while; neither ever stops him playing.
  const NAME_AT = 1, SAVE_AT = 3;
  function stepCard1() {
    if (!S || match || S.ob || ui.tour >= 0 || S.tour && !S.tour.done || (ui.pops && ui.pops.length)) return '';
    const w = S.wins || 0, out = canSignIn(), box = h => `<div class="newsover"><div class="newsbox"><div class="card" id="babystep" role="dialog" aria-modal="true">${h}</div></div></div>`;
    if (S.unnamed && (w >= NAME_AT || (window.PBAuth && window.PBAuth.enabled && !out)) && w >= (S.nameLater || 0)) return box(`<h3>Name your team</h3>
      <label for="team-name">Team name<input type="text" id="team-name" maxlength="18" placeholder="Team name" value="${esc(ui.setupName)}" autocomplete="off"></label>
      ${ui.nameErr ? '<div role="alert" style="color:var(--bad)">' + (ui.nameErr === 2 ? 'Type a name first.' : 'That name is not allowed. Other players see it, so pick another.') + '</div>' : ''}
      <div class="swatches">${COLORS.map(c => `<button data-act="color" data-c="${c}" aria-pressed="${c === ui.setupColor}" aria-label="Team color ${COLOR_NAME[c]}" style="background:${c}"></button>`).join('')}</div>
      <button class="btn go wide" data-act="name-go">That's us</button><button class="btn ghost small" data-act="name-later">Later</button>`);
    if (out && w >= SAVE_AT && w >= (S.saveLater || 0)) return box(`<h3>Don't lose ${esc(S.name)}</h3><div>Your team is only on <b>${thisDevice()}</b>. Sign in and it is saved for good, on any device. It also opens Play online.</div>
      ${window.PBAuth.google ? '<button class="btn go wide" data-act="acct-google">Continue with Google</button>' : ''}<button class="btn wide" data-act="save-user">Use a username</button><div class="muted">No email needed.</div><button class="btn ghost small" data-act="save-later">Later</button>`);
    return '';
  }

  /* ---------- The complex: buildings he owns. Each one takes real time to build, one crew at a time. ---------- */
  /* No building has a top level (his call 12/31: "Nothing ever needs to max out"). Levels 1 to 3 have their own names and
     numbers; each one after that costs 35% more than the last, takes an hour longer (a day at most) and adds a set amount. */
  const lvNum = (arr, step, l) => l < arr.length ? arr[l] : arr[arr.length - 1] + step * (l - arr.length + 1);
  const turnout = l => l < 4 ? [0.08, 0.1, 0.13, 0.16][l] : 0.16 + 0.44 * (1 - Math.pow(0.95, l - 3));   // the share of the fans who come in a week
  const slotsAt = l => Math.min(FOOD_ORDER.length, lvNum([0, 2, 3, 4], 1, l));
  const cxName = (k, l) => l <= 3 ? CX[k].lv[l - 1] : CX[k].lv[2] + ' · Level ' + l;
  const cxCost = (k, l) => l < 3 ? CX[k].cost[l] : Math.round(CX[k].cost[2] * Math.pow(1.35, l - 2) / 1000) * 1000;   // from level l to the next
  const cxMin = (k, l) => l < 3 ? CX[k].min[l] : Math.min(1440, CX[k].min[2] + 60 * (l - 2));
  // What each gym level puts in the room. rooms.js draws it; past 10 it is a banner a level.
  const GYM_ADDS = ['', 'two old racks in a shed', 'brick walls, mats and six racks', 'a full hall with fifteen racks', 'a treatment corner and a sixteenth rack', 'a sprint lane with sleds', 'mirrors and light strips', 'a balcony of bikes', 'ice baths', 'a wall of windows', 'gold trim and a polished floor'];
  const gymAdds = l => GYM_ADDS[l] || (l < 18 ? 'another team banner' : '');
  const CX = {
    field: { name: 'Home turf', lv: ['Practice field', 'Tournament field', 'Showcase field'], cost: [2500, 20000, 200000], min: [2, 30, 240], what: 'Locals come to watch you scrimmage. New fans every week.', fx: l => `+${lvNum([0, 4, 12, 30], 10, l)} fans a week` },
    stands: { name: 'Seating', lv: ['Bleachers', 'Grandstand', 'Stadium'], cost: [5000, 45000, 650000], min: [10, 90, 720], what: 'More seats, so every win makes more fans.', fx: l => `${PB.hostSeats(l).toLocaleString('en-US')} seats · ${Math.round(turnout(l) * 100)}% of fans come each week · wins bring ${lvNum([0, 25, 50, 100], 20, l)}% more fans` },
    conc: { name: 'Concessions', lv: ['Snack table', 'Concession stand', 'Food court'], cost: [2000, 15000, 130000], min: [5, 45, 300], what: 'Feeds the crowd. Pays every week by your fans, your menu and your prices.', fx: l => `${slotsAt(l)} dishes on the menu${l > 3 ? ', and faster lines: ' + 5 * (l - 3) + '% more sold' : ''}` },
    gym: { name: 'Gym', lv: ['Weight shed', 'Team gym', 'Performance center'], cost: [3000, 22000, 210000], min: [10, 60, 360], what: 'Players recover faster during prep week.', fx: l => `+${lvNum([0, 2, 4, 6], 1, l)} energy back per player each day` },
    shop: { name: 'Pro shop', lv: ['Merch window', 'Pro shop', 'Flagship store'], cost: [3000, 22000, 210000], min: [10, 60, 360], what: 'A real store on site. Merchandise pays more.', fx: l => `Merchandise pays ${lvNum([0, 20, 40, 60], 15, l)}% more` }
  };
  // What the buildings cost before 12/30: a team that built at those prices keeps them "at cost" on its balance sheet.
  const CX_OLD = { field: [1500, 9000, 45000], stands: [4000, 22000, 100000], conc: [1500, 9000, 40000], gym: [2500, 12000, 50000], shop: [2500, 12000, 50000], crew: [0, 6000, 30000] };
  const TURF_COST = 60000, TURF_FANS = 10;   // turf is laid once; after that he can show grass or turf
  const CX_ORDER = ['field', 'stands', 'conc', 'gym', 'shop'];
  const cx = () => (S.cx || (S.cx = { lv: {}, jobs: [], crew: 1, v: 2 }));
  // Builders. Each builder does one job at a time; hire more to build more than one thing at once.
  const BUILDER_COST = [0, 10000, 60000, 150000, 350000], MAX_BUILDERS = 5;   // one for each building: a sixth would have nothing to do
  const cxCrew = () => Math.max(1, Math.min(MAX_BUILDERS, (S && S.cx && S.cx.crew) || 1));
  const cxJobs = () => { const c = S && S.cx; if (!c) return []; if (!c.jobs) { c.jobs = c.job ? [c.job] : []; delete c.job; } return c.jobs; };
  const cxJob = k => cxJobs().find(j => j.k === k) || null;
  const cxLv = k => (S && S.cx && S.cx.lv[k]) || 0;
  const cxOpen = () => (late() ? rung('t0') : (S.trophies || []).some(n => n > 0)) || CX_ORDER.some(k => cxLv(k) > 0) || cxJobs().length > 0;
  const turfOn = () => cxLv('field') > 0 && !!(S.cx && S.cx.turf) && S.cx.surface === 'turf';
  const cxFans = () => lvNum([0, 4, 12, 30], 10, cxLv('field')) + (turfOn() ? TURF_FANS : 0);
  const cxWinFans = () => 1 + lvNum([0, 0.25, 0.5, 1], 0.2, cxLv('stands'));
  /* Food: a menu, prices and a chef. A share of the fans turns up each week, more with better seating. Each person in the
     crowd may buy each dish: the higher the price, the lower the odds. Every dish has a price fans think is right
     (foodWorth). What they say goes by the price against that: Bargain, Good deal, Fair, Pricey, Rip-off. Fair is where the
     money is best; cheaper brings fans; a rip-off loses them. The chef makes the food better, with no top level: fans think
     every dish is worth 6% more for each of his levels, so more buy at the same price, or the same number pay more. */
  const FOOD = {
    dog: { n: 'Hot dog', c: 1, p: 4, t: 1.1, a: 1 }, soda: { n: 'Soda', c: 0.4, p: 3, t: 0.95, a: 1.2 }, nachos: { n: 'Nachos', c: 1.2, p: 5, t: 1.2, a: 0.9 }, pizza: { n: 'Pizza slice', c: 1.5, p: 5, t: 1.05, a: 1 },
    corn: { n: 'Popcorn', c: 0.5, p: 3, t: 1.3, a: 0.85 }, lemon: { n: 'Lemonade', c: 0.6, p: 4, t: 0.9, a: 0.9 }, ice: { n: 'Ice cream', c: 1, p: 4.5, t: 1.15, a: 0.9 },
    burger: { n: 'Burger', c: 2.5, p: 8, t: 1.1, a: 0.75, lv: 2 }, wings: { n: 'Wings', c: 3, p: 9, t: 1.2, a: 0.65, lv: 2 }, bbq: { n: 'BBQ plate', c: 4.5, p: 13, t: 0.95, a: 0.5, lv: 3 }
  };
  const FOOD_ORDER = ['dog', 'soda', 'nachos', 'pizza', 'corn', 'lemon', 'ice', 'burger', 'wings', 'bbq'], FOOD_START = ['dog', 'soda', 'nachos', 'pizza'];
  const FOOD_OLD = [0.75, 1, 1.3];   // FOOD_OLD: the three prices there used to be
  const foodSlots = () => slotsAt(cxLv('conc'));
  const chefLv = () => (S && S.cx && S.cx.chef) || 0;
  const chefBoost = l => 1 + 0.4 * (1 - Math.pow(0.8, l));
  const chefCost = l => Math.round(1500 * Math.pow(1.4, l) / 100) * 100, chefOldCost = l => Math.round(1500 * Math.pow(1.8, l) / 100) * 100;   // chefOldCost: before 12/31
  const CHEF_STEP = 0.06;
  const CHEF_NAME = ['No chef', 'Line cook', 'Grill cook', 'Sous chef', 'Head chef', 'Executive chef'];
  const chefName = l => l < CHEF_NAME.length ? CHEF_NAME[l] : 'Executive chef ★' + (l - CHEF_NAME.length + 1);
  const foodTop = k => Math.round(FOOD[k].p * 2.5 * (1 + CHEF_STEP * chefLv()) * 4) / 4, foodClamp = (k, d) => Math.round(PB.clamp(+d || 0, 0.5, foodTop(k)) * 4) / 4;   // quarters
  function foodMenu() {   // the menu as it stands: the saved one, cut or filled to the stand's number of dishes
    const n = foodSlots(), m = ((S.cx && S.cx.menu) || []).filter(x => x && FOOD[x.k] && (FOOD[x.k].lv || 1) <= cxLv('conc')).slice(0, n).map(x => ({ k: x.k, d: foodClamp(x.k, x.d > 0 ? x.d : FOOD[x.k].p * (FOOD_OLD[x.p] || 1)) }));
    FOOD_START.forEach(k => { if (m.length < n && !m.some(x => x.k === k)) m.push({ k, d: FOOD[k].p }); });
    return m;
  }
  const crowd = () => Math.round((S.fans || 0) * turnout(cxLv('stands')));   // how many come to the ground in a week
  const foodWorth = (k, c) => FOOD[k].p * FOOD[k].t * (1 + CHEF_STEP * (c == null ? chefLv() : c));   // the price fans think is right
  const foodOdds = (x, c) => { const q = c == null ? chefLv() : c; return Math.min(0.95, 0.6 * FOOD[x.k].a * chefBoost(q) / (1 + Math.exp(3 * (x.d / foodWorth(x.k, q) - 1)))); };   // the odds that one person buys it
  const foodServe = () => 1 + 0.05 * Math.max(0, cxLv('conc') - 3);   // faster lines past level 3
  const foodUnits = (x, c) => crowd() * foodOdds(x, c) * foodServe();
  // What fans say about a price. hi: the most it can be, as a part of what the dish is worth to them.
  const FOOD_SAY = [{ hi: 0.6, n: 'Bargain', c: 'good', d: 'brings fans' }, { hi: 0.85, n: 'Good deal', c: 'good', d: 'brings fans' }, { hi: 1.05, n: 'Fair', c: 'good', d: 'best money' }, { hi: 1.35, n: 'Pricey', c: 'warn', d: 'sales drop' }, { hi: 1e9, n: 'Rip-off', c: 'bad', d: 'loses fans' }];
  const foodRatio = x => x.d / foodWorth(x.k), foodSay = x => { const r = foodRatio(x); return FOOD_SAY.find(q => r <= q.hi); };
  const foodHappy = m => m.length ? Math.round(100 * m.reduce((a, x) => a + 1 / (1 + Math.exp(4 * (foodRatio(x) - 1.25))), 0) / m.length) : 0;   // how many in 100 are happy with the menu
  const foodItemPay = (x, c) => foodUnits(x, c) * (x.d - FOOD[x.k].c);
  const foodHead = () => cxLv('conc') ? foodMenu().reduce((a, x) => a + foodOdds(x) * foodServe() * (x.d - FOOD[x.k].c), 0) : 0;   // what one person in the crowd is worth at the stands
  const cxConc = () => cxLv('conc') ? Math.round(foodMenu().reduce((s, x) => s + foodItemPay(x), 0) / 10) * 10 : 0;   // what the stands clear: sales less what the food cost to make
  const foodSales = () => cxLv('conc') ? Math.max(cxConc(), Math.round(foodMenu().reduce((s, x) => s + foodUnits(x) * x.d, 0) / 10) * 10) : 0;   // what they took at the till 
  const foodFans = () => { const m = foodMenu(); if (!m.length) return 0;   // good deals bring fans, rip-offs lose them, everything between does neither
    return Math.round(m.reduce((a, x) => { const r = foodRatio(x); return a + PB.clamp((0.85 - r) / 0.25, 0, 1) - PB.clamp((r - 1.35) / 0.5, 0, 1); }, 0) / m.length * Math.min(4, m.length) * (S.fans || 0) * 0.004); };
  const cxRest = () => lvNum([0, 2, 4, 6], 1, cxLv('gym'));
  const cxMerch = () => 1 + lvNum([0, 0.2, 0.4, 0.6], 0.15, cxLv('shop'));
  const clock = ms => { const m = Math.max(0, Math.ceil(ms / 60000)); if (ms <= 0) return 'done'; if (ms < 60000) return Math.ceil(ms / 1000) + ' sec'; return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h' + (m % 60 ? ' ' + (m % 60) + ' min' : ''); };
  const span = min => min < 60 ? min + ' min' : (min / 60) + ' h';
  // A finished build is collected the next time the game draws, even if he was away.
  function cxTick() {
    const due = cxJobs().filter(j => Date.now() >= j.to); if (!due.length) return false;
    due.forEach(j => { S.cx.lv[j.k] = j.lv; inPaper('built', cxName(j.k, j.lv), 'Built at the Complex.'); ui.cxDone = cxName(j.k, j.lv); ui.cxSel = j.k; });
    S.cx.jobs = cxJobs().filter(j => due.indexOf(j) < 0); return true;
  }
  function cxWhyNot(k) {
    const l = cxLv(k);
    if (!cxOpen()) return late() ? 'Win the Tri-County Classic first' : 'Win a tournament first';
    if (cxJob(k)) return 'Building now';
    if (cxJobs().length >= cxCrew()) return cxCrew() > 1 ? 'All builders are busy' : 'Your builder is busy';
    if (k !== 'field' && !cxLv('field')) return 'Needs the practice field first';
    if (k !== 'field' && l >= cxLv('field')) return 'Upgrade the field first';
    if (l === 1 && !rung('t2')) return 'Win the State Cup';
    if (l >= 2 && !rung('t4')) return 'Win the Champions Series';
    if (S.cash < cxCost(k, l)) return 'Need ' + money(cxCost(k, l));
    return '';
  }
  function cxBuild(k) {
    if (!CX[k] || cxWhyNot(k)) return;
    const l = cxLv(k), c = cxCost(k, l);
    S.cash -= c; book('out', 'Complex', cxName(k, l + 1), c);
    cx(); cxJobs().push({ k, lv: l + 1, at: Date.now(), to: Date.now() + cxMin(k, l) * 60000 });
    ui.cxDone = '';
  }
  // The site, drawn. Empty lots, scaffolding while the crew works, and buildings that grow with each level.
  function cxArt() {
    const C = S.color, ink = '#14171a', lit = cxLv('stands') >= 3 || cxLv('field') >= 3;
    const lot = (x, y, w, h, t) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="4" fill="none" stroke="#f4efe2" stroke-opacity=".55" stroke-width="1.5" stroke-dasharray="5 4"/><text x="${x + w / 2}" y="${y + h / 2 + 4}" text-anchor="middle" font-size="9" font-weight="700" fill="#f4efe2" fill-opacity=".7" font-family="sans-serif">${t}</text>`;
    const scaf = (x, y, w, h) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="#f2b705" fill-opacity=".18" stroke="#f2b705" stroke-width="1.5"/>${[.25, .5, .75].map(f => `<line x1="${x + w * f}" y1="${y}" x2="${x + w * f}" y2="${y + h}" stroke="#f2b705" stroke-width="1.2"/>`).join('')}<line x1="${x}" y1="${y + h / 2}" x2="${x + w}" y2="${y + h / 2}" stroke="#f2b705" stroke-width="1.2"/><path d="M${x + w - 6} ${y}v-26h-22m22 0l-8 9" fill="none" stroke="#f2b705" stroke-width="2"/><line x1="${x + w - 24}" y1="${y - 26}" x2="${x + w - 24}" y2="${y - 12}" stroke="#f2b705" stroke-width="1"/>`;
    const win = (x, y, n, on) => Array.from({ length: n }, (_, i) => `<rect x="${x + i * 9}" y="${y}" width="6" height="6" fill="${on ? '#ffe9a8' : '#2a3338'}"/>`).join('');
    const part = (k, x, y, w, h, t, draw) => (cxJob(k) ? (cxLv(k) ? draw(Math.min(3, cxLv(k))) : '') + scaf(x, y, w, h) : cxLv(k) ? draw(Math.min(3, cxLv(k))) : lot(x, y, w, h, t));
    const field = l => `<rect x="96" y="150" width="168" height="78" rx="5" fill="${['', '#3f8f4a', '#3a9a4e', '#2fa653'][l]}" stroke="#f4efe2" stroke-width="2"/>${l >= 2 ? [0, 1, 2, 3, 4, 5].map(i => `<rect x="${96 + i * 28}" y="150" width="14" height="78" fill="#fff" fill-opacity=".06"/>`).join('') : ''}<line x1="180" y1="150" x2="180" y2="228" stroke="#f4efe2" stroke-opacity=".6"/>${[[122, 170], [122, 208], [150, 189], [210, 189], [238, 170], [238, 208]].concat(l >= 2 ? [[180, 165], [180, 213]] : []).map(([x, y], i) => `<rect x="${x - 5}" y="${y - 5}" width="10" height="10" rx="${i % 2 ? 5 : 2}" fill="${i < 3 ? C : '#f4efe2'}" stroke="${ink}"/>`).join('')}${l >= 3 ? `<rect x="92" y="146" width="176" height="86" rx="7" fill="none" stroke="${C}" stroke-width="2.5"/>` : ''}`;
    const stands = l => l === 1 ? `<path d="M120 142h120l-8-22h-104z" fill="#8d99a0" stroke="${ink}" stroke-width="2"/><path d="M124 135h112M127 128h106" stroke="${ink}"/>`
      : l === 2 ? `<path d="M104 142h152l-10-34h-132z" fill="#9aa6ad" stroke="${ink}" stroke-width="2"/><path d="M108 132h144M111 122h138M114 113h132" stroke="${ink}"/><path d="M100 108h160l-6-10h-148z" fill="${C}" stroke="${ink}" stroke-width="2"/>`
      : `<path d="M84 142h192l-14-52h-164z" fill="#a9b4ba" stroke="${ink}" stroke-width="2"/><path d="M88 130h184M92 118h176M95 106h170M98 96h164" stroke="${ink}"/><path d="M78 90h204l-8-14h-188z" fill="${C}" stroke="${ink}" stroke-width="2"/><rect x="130" y="78" width="100" height="10" fill="${ink}"/><text x="180" y="86.5" text-anchor="middle" font-size="7.5" font-weight="900" fill="#f4efe2" font-family="sans-serif">${esc(S.name.toUpperCase().slice(0, 18))}</text>${[70, 290].map(x => `<line x1="${x}" y1="142" x2="${x}" y2="52" stroke="#c9d1d5" stroke-width="3"/><rect x="${x - 9}" y="44" width="18" height="10" fill="#fff6c9" stroke="${ink}"/><path d="M${x} 54l${x < 180 ? 60 : -60} 90h${x < 180 ? -44 : 44}z" fill="#fff6c9" fill-opacity=".13"/>`).join('')}`;
    const box = (x, y, w, h, l, sign, roof) => `<rect x="${x}" y="${y + (3 - l) * h * .18}" width="${w}" height="${h - (3 - l) * h * .18}" fill="#e9e2d0" stroke="${ink}" stroke-width="2"/><rect x="${x - 3}" y="${y + (3 - l) * h * .18 - 7}" width="${w + 6}" height="8" fill="${roof}" stroke="${ink}" stroke-width="2"/>${win(x + 6, y + h - 26, Math.floor((w - 10) / 9), lit || l >= 2)}${l >= 2 ? win(x + 6, y + h - 40, Math.floor((w - 10) / 9), true) : ''}<rect x="${x + w / 2 - 5}" y="${y + h - 13}" width="10" height="13" fill="${ink}"/><text x="${x + w / 2}" y="${y + (3 - l) * h * .18 - .5}" text-anchor="middle" font-size="6.5" font-weight="900" fill="#fff" font-family="sans-serif">${sign}</text>`;
    const gym = l => box(14, 150, 62, 70, l, 'GYM', '#3a4a52');
    const shop = l => box(284, 150, 62, 70, l, 'PRO SHOP', C);
    const conc = l => `<rect x="${146 - l * 6}" y="244" width="${68 + l * 12}" height="${14 + l * 3}" fill="#e9e2d0" stroke="${ink}" stroke-width="2"/><path d="M${142 - l * 6} 244h${76 + l * 12}l-5-9h-${66 + l * 12}z" fill="#c8102e" stroke="${ink}" stroke-width="2"/>${Array.from({ length: 3 + l * 2 }, (_, i) => `<rect x="${146 - l * 6 + i * 12}" y="235.5" width="6" height="8" fill="#fff" fill-opacity=".85"/>`).join('')}`;
    const crowd = Math.min(40, Math.floor((S.fans || 0) / 60)), ppl = cxLv('stands') ? Array.from({ length: crowd }, (_, i) => `<circle cx="${128 + (i * 37 % 104)}" cy="${139 - (i % 3) * 7}" r="1.8" fill="${i % 4 ? '#f4efe2' : C}"/>`).join('') : '';
    return `<svg viewBox="0 0 360 280" width="100%" role="img" aria-label="Your complex">
      <defs><linearGradient id="cxsky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0b1220"/><stop offset=".55" stop-color="#1c2b45"/><stop offset="1" stop-color="#3b3350"/></linearGradient></defs>
      <rect width="360" height="280" fill="url(#cxsky)"/>${[[30, 22], [88, 40], [150, 16], [214, 34], [276, 20], [330, 46], [58, 62], [300, 70]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="1" fill="#fff" fill-opacity=".7"/>`).join('')}
      <path d="M0 120q60-34 120-12t120-10 120 8v174H0z" fill="#16261c"/><rect y="138" width="360" height="142" fill="#1f3a26"/>
      <path d="M0 262h360v18H0z" fill="#2b3035"/><path d="M0 271h360" stroke="#f2b705" stroke-dasharray="12 10"/>
      ${part('stands', 104, 104, 152, 38, 'SEATING', stands)}${ppl}${part('field', 96, 150, 168, 78, 'FIELD LOT', field)}${part('gym', 14, 150, 62, 70, 'GYM', gym)}${part('shop', 284, 150, 62, 70, 'PRO SHOP', shop)}${part('conc', 146, 240, 68, 18, 'FOOD', conc)}
    </svg>`;
  }
  /* ---------- The marker, in 3D ----------
     The gear room shows the marker as a metal model on a turntable: it turns by itself, and a drag spins it. The 3D code
     is fetched only when the gear room is open. A device that cannot draw it keeps the flat drawing. */
  const mk3 = { mod: null, busy: false, bad: false, r: null, sig: '', raf: 0, ang: -0.5, drag: null, rest: 0, last: 0 };
  function mk3Mount() {
    const host = document.getElementById('mk3d');
    if (!host) { if (mk3.raf) { cancelAnimationFrame(mk3.raf); mk3.raf = 0; } return; }
    if (mk3.bad || !window.WebGLRenderingContext) return;
    if (!mk3.mod) {
      if (mk3.busy) return; mk3.busy = true;
      Promise.all([import('./vendor/three.module.min.js'), import('./marker3d.js?v=1798903825'), import('./shoe3d.js?v=1798903825'), import('./mask3d.js?v=1798903825'), import('./uni3d.js?v=1798903825')])
        .then(m => { mk3.mod = { T: m[0], build: (T, o) => (o.kind === 'shoe' ? m[2].buildShoe : o.kind === 'mask' ? m[3].buildMask : o.kind === 'kit' ? m[4].buildUni : m[1].buildMarker)(T, o), studio: m[1].studio }; mk3.busy = false; mk3Mount(); })
        .catch(() => { mk3.bad = true; mk3.busy = false; });
      return;
    }
    const T = mk3.mod.T, wear = host.dataset.wear || '', m = wear ? null : S.markers.find(x => String(x.id) === host.dataset.mk); if (!m && !wear) return;
    try {
      if (!mk3.r) {
        const r = new T.WebGLRenderer({ antialias: true, alpha: true }); r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); r.setClearColor(0x000000, 0);
        r.toneMapping = T.ACESFilmicToneMapping; r.toneMappingExposure = 1.05;
        const scene = new T.Scene(); scene.environment = mk3.mod.studio(T, r);
        const key = new T.DirectionalLight(0xffffff, 1.6); key.position.set(-6, 14, 10); scene.add(key);
        const rim = new T.DirectionalLight(0xffffff, 0.9); rim.position.set(8, 4, -12); scene.add(rim); mk3.rim = rim;
        const table = new T.Mesh(new T.CylinderGeometry(9.5, 10, 0.5, 64), new T.MeshStandardMaterial({ color: 0x15181c, metalness: 0.9, roughness: 0.35 })); table.position.y = -7.4; scene.add(table);
        const ring = new T.Mesh(new T.TorusGeometry(9.2, 0.09, 8, 96), new T.MeshBasicMaterial({ color: 0xffffff })); ring.rotation.x = Math.PI / 2; ring.position.y = -7.12; scene.add(ring); mk3.ring = ring;
        const cam = new T.PerspectiveCamera(26, 2, 1, 200); mk3.r = r; mk3.scene = scene; mk3.cam = cam; mk3.group = null; mk3.pivot = new T.Group(); scene.add(mk3.pivot);
        const el = r.domElement; el.style.touchAction = 'pan-y'; el.style.cursor = 'grab'; el.setAttribute('role', 'img');
        el.addEventListener('pointerdown', e => { mk3.drag = e.clientX; try { el.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } });
        el.addEventListener('pointermove', e => { if (mk3.drag == null) return; mk3.ang += (e.clientX - mk3.drag) * 0.012; mk3.drag = e.clientX; });
        const end = () => { mk3.drag = null; mk3.rest = Date.now() + 2500; }; el.addEventListener('pointerup', end); el.addEventListener('pointercancel', end);
      }
      const el = mk3.r.domElement; if (el.parentNode !== host) { host.textContent = ''; host.appendChild(el); host.classList.add('on3d'); }
      const ix = k => Math.max(0, PB.CATALOG[k].findIndex(x => x.id === m[k]));
      el.setAttribute('aria-label', (wear ? 'The team ' + WORN[wear].one : 'The marker') + ' in 3D. Drag to turn it.');
      const o = wear ? wearModel(wear, host.dataset.sel || '') : { bi: Math.max(0, PB.CATALOG.body.findIndex(x => x.id === m.model)), b: ix('barrel'), f: ix('feeder'), t: ix('trigger'), k: ix('tank'), s: PB.SCOPE_ON ? ix('scope') : 0, color: S.color, sel: host.dataset.sel || '' };
      const sig = JSON.stringify(o);
      if (sig !== mk3.sig) {
        if (mk3.group) { mk3.pivot.remove(mk3.group); mk3.group.traverse(x => { if (x.geometry) x.geometry.dispose(); if (x.material) { if (x.material.map) x.material.map.dispose(); if (x.material.bumpMap) x.material.bumpMap.dispose(); x.material.dispose(); } }); }
        mk3.group = mk3.mod.build(T, o); mk3.pivot.add(mk3.group); mk3.sig = sig;
        mk3.rim.color.set(S.color); mk3.ring.material.color.set(S.color);
        mk3.wide = !wear; mk3.len = mk3.group.userData.view || mk3.group.userData.size.x; { const sw = mk3.group.userData.sway; if (sw && mk3.was !== 'sway') mk3.ang = -0.5; mk3.was = sw ? 'sway' : ''; }      // the mask always starts facing you
      }
      const w = Math.max(240, Math.round(host.clientWidth || 360)), h = Math.round(Math.min(420, Math.max(210, w * 0.6)));
      if (mk3.w !== w) { mk3.w = w; mk3.r.setSize(w, h, false); el.style.width = '100%'; el.style.height = 'auto'; el.style.display = 'block'; mk3.cam.aspect = w / h; mk3.cam.updateProjectionMatrix(); }
      if (!mk3.raf) { const loop = ts => { mk3.raf = requestAnimationFrame(loop); if (!document.getElementById('mk3d')) { cancelAnimationFrame(mk3.raf); mk3.raf = 0; return; }
        const dt = Math.min(0.1, mk3.last ? (ts - mk3.last) / 1000 : 0.016); mk3.last = ts; const sw = mk3.group && mk3.group.userData.sway;
        if (mk3.drag == null && Date.now() > mk3.rest) { if (sw) { mk3.ang = ((mk3.ang + 5) % (Math.PI * 2) + Math.PI * 2) % (Math.PI * 2) - 5; if (mk3.ang > sw[1]) mk3.dir = -1; else if (mk3.ang < sw[0]) mk3.dir = 1; } mk3.ang += dt * 0.35 * (sw ? mk3.dir || 1 : 1); }
        mk3.pivot.rotation.y = mk3.ang; const d = (mk3.len || 26) * (mk3.wide ? 2.38 / mk3.cam.aspect : mk3.was === 'sway' ? 1.38 : 1.28); mk3.cam.position.set(0, d * 0.16, d); mk3.cam.lookAt(0, -1.6, 0); mk3.r.render(mk3.scene, mk3.cam); }; mk3.last = 0; mk3.raf = requestAnimationFrame(loop); }
    } catch (e) { mk3.bad = true; }
  }

  /* ---------- The complex, in 3D ----------
     The Complex page shows the same model the 3D game puts round your home field, and the rooms inside it (rooms.js).
     The 3D code is fetched only when that page is opened. A device that cannot draw it keeps the flat picture. */
  const ROOMS = [
    { k: 'out', n: 'Grounds', ok: () => true },
    { k: 'locker', n: 'Lockers', t: 'Locker room', ok: () => cxLv('field') > 0, why: 'Opens with the practice field' },
    { k: 'gym', n: 'Gym', t: 'Gym', ok: () => cxLv('gym') > 0, why: 'Opens when you build the weight shed' },
    { k: 'office', n: 'Office', t: 'Coach\'s office', ok: () => staffOpen(), why: 'Win the State Cup' },
    { k: 'trophy', n: 'Trophies', t: 'Trophy room', ok: () => true }
  ];
  /* The film (1/1/27): the last point of the last match, for the screen in the locker room. A watched or simulated match hands
     over its frames here; a 3D match writes its own as it is played (arena.js). Kept on this device only, never in the save. */
  const FILM = 'paintball-manager-film', filmCh = v => String.fromCharCode(40 + Math.round(PB.clamp(v, 0, 1) * 80));
  const filmGet = () => { try { const f = JSON.parse(localStorage.getItem(FILM) || 'null'); return f && f.v === 1 && f.slot === String(PBStore.slot) && Array.isArray(f.fr) && Array.isArray(f.bk) ? f : null; } catch (e) { return null; } };
  const filmPack = (n, field, frames, dt) => ({ v: 1, slot: String(PBStore.slot), n, dt, bk: PB.bunkers(field && field.len ? field : null, n).map(b => [+b.x.toFixed(3), +b.y.toFixed(3), b.kind | 0]), fr: frames.map(f => f.pos.map((p, i) => filmCh(p[0]) + filmCh(p[1]) + (f.alive[i] ? 'a' : 'x')).join('')) });
  function filmSave(m, opp, t) {
    const P = m.points[m.points.length - 1], three = filmGet(); let f = P && P.frames && P.frames.length > 3 ? filmPack(t.n, t.field, P.frames, 0.5) : three && three.fresh ? three : null;
    try { if (!f) { localStorage.removeItem(FILM); return; } delete f.fresh; f.cap = (m.won ? 'WON ' : 'LOST ') + m.score[0] + '–' + m.score[1] + '  v ' + opp.name; localStorage.setItem(FILM, JSON.stringify(f)); } catch (e) { /* no room: no film */ }
  }
  // The other channel: a made-up point between two even sides, as a video game.
  let tvGame = null; const filmGame = () => { if (tvGame) return tvGame; const r = PB.rng(77), side = () => Array.from({ length: 5 }, () => ({ spd: 70, acc: 55, sta: 70, tw: 60, com: 60 })); let P = null; for (let i = 0; i < 12; i++) { const q = PB.simulatePoint(side(), side(), 'flank', 'rush', r); if (!P || q.frames.length > P.frames.length) P = q; } tvGame = Object.assign(filmPack(5, null, P.frames, 0.5), { game: 1, cap: 'PAINT BLASTER' }); return tvGame; };
  const tvNow = () => ui.tv === 'game' || (!ui.tv && !filmGet()) ? 'game' : 'film';
  const roomNow = () => ROOMS.find(r => r.k === ui.cxRoom) || ROOMS[0], roomShown = () => roomNow().ok() ? roomNow().k : 'out';
  // Every title there is, smallest to biggest. The place in this list is the trophy's rank: its size, metal and shape.
  const TROPHY_ORDER = ['T0', 'town', 'T1', 'tri', 'T2', 'gate', 'border', 'T3', 'coast', 'T4', 'conti', 'champs', 'T5'];
  const titleName = id => /^T\d$/.test(id) ? PB.TIERS[+id[1]].name : (stepBy(id) || { name: id }).name;
  const titleCount = id => /^T\d$/.test(id) ? (S.trophies || [])[+id[1]] || 0 : (S.steps || {})[id] || 0;
  const ORD = ['1st', '2nd', '3rd', '4th', '5th'];
  // One case for each season: its record and what was won in it. Titles from before seasons were written down share a case.
  function trophyCases() {
    const log = S.tlog || {}, hist = lg() ? S.lgHist || [] : (S.cups || []).map(c => ({ yr: c.s, w: c.w, l: c.l, pos: 0 })), now = lg() ? lg().yr : S.season || 1, C = [], early = {};
    TROPHY_ORDER.forEach(id => { const n = titleCount(id) - Object.keys(log).reduce((a, y) => a + (log[y][id] || 0), 0); if (n > 0) early[id] = n; });
    if (Object.keys(early).length) C.push({ t: 'Earlier', s: '', won: early });
    const ys = Array.from(new Set(hist.map(h => h.yr).concat(Object.keys(log).map(Number), now))).sort((a, b) => a - b);
    ys.forEach(y => { const h = hist.find(q => q.yr === y); C.push({ t: 'Season ' + y, s: y === now ? (lg() ? lg().w + '–' + lg().l : (S.wins || 0) + '–' + (S.losses || 0)) + ' so far' : h && h.w != null ? h.w + '–' + h.l + (h.pos ? ' · ' + ORD[h.pos - 1] : '') : '', won: log[y] || {} }); });
    return C.slice(-9);
  }
  const caseCups = c => TROPHY_ORDER.reduce((a, id, i) => a.concat(Array(Math.min(15, c.won[id] || 0)).fill(i)), []);
  const bestTitle = () => TROPHY_ORDER.reduce((a, id, i) => titleCount(id) > 0 ? i : a, -1);
  const officeScreen = () => { const L = S.last && !S.last.scrim ? S.last : null; return L ? [(L.won ? 'WON ' : 'LOST ') + L.score[0] + '–' + L.score[1], 'v ' + L.opp, 'All time ' + (S.wins || 0) + '–' + (S.losses || 0)] : [(S.wins || 0) + '–' + (S.losses || 0), 'All-time record', lg() ? DIV_NAME[lg().div] + ' League' : S.name]; };
  const cx3 = { mod: null, busy: false, bad: false, r: null, sig: '', raf: 0, ang: 0.7, drag: null, rest: 0, last: 0, yaw: 0, dir: 1, goal: null, face: '', room: null, view: '' };
  const gymBoss = () => { const c = S.crew && S.crew.trainer, l = (S.staff && S.staff.trainer) || 0; return l > 0 ? { n: (c && c.n) || 'Trainer', lv: l } : null; };   // the athletic trainer runs the gym
  const cx3Sig = v => JSON.stringify([v, S.color, S.name].concat(v === 'locker' ? [S.kit, S.gear, S.markers, S.players.map(p => [p.id, p.name, p.num]), tvNow(), (filmGet() || {}).cap] : v === 'gym' ? [cxLv('gym'), gymBoss(), S.kit, S.players.map(p => [p.id, p.name, p.num, !!p.inj])] : v === 'trophy' ? [CUPS.map(c => cupCount(c[0])), trophyWalls()]
    : [S.cx && S.cx.lv, cxJobs().map(j => j.k), Math.floor((S.fans || 0) / 20), S.sponsors, S.cx && S.cx.surface, v === 'office' ? [officeScreen(), bestTitle()] : 0]));
  const cx3Drop = () => { const G = cx3.group; if (cx3.shots) { cx3.shots.end(); cx3.shots = null; } if (cx3.got && cx3.got.drop) cx3.got.drop(); cx3.got = null; if (!G) return; if (G.parent) G.parent.remove(G); G.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.userData.own && o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); cx3.group = null; };
  const OFFICE_AT = [0, 8.2, 32];
  /* The two walls of the trophy room that show numbers: the team's on one, his own 3D record on the other. */
  function trophyWalls() {
    const y = yours(), a = y.all, b = S.pb || {}, games = (S.wins || 0) + (S.losses || 0), cr = p => p.car || {}, top = S.players.slice().sort((p, q) => (cr(q).tags || 0) - (cr(p).tags || 0))[0], n = v => Math.round(v).toLocaleString('en-US');
    let run = 0; (S.form || []).slice().reverse().every(x => x && ++run); const sc = Math.round(PB.teamScore(S));
    return [{ head: S.name, big: [(S.wins || 0) + '–' + (S.losses || 0), 'All-time record', games ? Math.round((S.wins || 0) / games * 100) + ' wins in every 100' : ''], rows: [['Team rating', n(sc)], ['Titles won', n(CUPS.reduce((t, c) => t + cupCount(c[0]), 0))], ['Fans', n(S.fans || 0)], ['Wins in a row', n(run)], [lg() ? DIV_NAME[lg().div] + ' League' : 'Players', lg() ? lg().w + '–' + lg().l : n(S.players.length)], ['Most tags: ' + lastName(top.name), n(cr(top).tags || 0)]] },
      { head: 'You, in 3D', big: [kdr(a), 'KDR: tags for each time out', a.pts ? n(a.pts) + ' points played' : 'Play a match in 3D'], rows: [['Tags', n(a.tags)], ['Times out', n(a.outs)], ['Matches won', n(a.w) + ' of ' + n(a.m)], ['KDR v computer', kdr(y.c)], ['KDR v people', kdr(y.p)]].concat(['tg', 'call', 'beat'].map(k => [PRAC[k].b, b[k] || '–'])) }];
  }
  // The jobs for the gear camera: the real shoe, mask, markers and jerseys from the Gear room's own models.
  function lockerShots(M) {
    const T = M.T, face = { back: PB.kitOf(S) }, ix = (m, k) => Math.max(0, PB.CATALOG[k].findIndex(x => x.id === m[k])), J = [];
    J.push({ key: 'shoe', w: 360, h: 268, rx: 0.3, build: () => { const g = new T.Group(); [-1, 1].forEach(s => { const x = M.gear[1](T, wearModel('shoe', '')), q = new T.Group(); q.add(x); q.rotation.y = -1.25 - s * 0.16; q.position.x = s * 4.6; g.add(q); }); return g; } });
    J.push({ key: 'mask', w: 300, h: 300, ry: -0.72, build: () => M.gear[2](T, wearModel('mask', '')) });
    const seen = {}; S.players.forEach(p => { const m = mkOf(p), k = gunKey(p); if (!m || seen[k]) return; seen[k] = 1; J.push({ key: 'gun' + k, w: 420, h: 292, ry: 0.35, rx: 0.12, build: () => M.gear[0](T, { bi: Math.max(0, PB.CATALOG.body.findIndex(x => x.id === m.model)), b: ix(m, 'barrel'), f: ix(m, 'feeder'), t: ix(m, 'trigger'), k: ix(m, 'tank'), s: 0, color: S.color, sel: '' }) }); });
    S.players.forEach(p => J.push({ key: 'jersey' + p.id, w: 420, h: 480, ry: Math.PI, hide: ['stand'], build: () => M.gear[3](T, Object.assign(wearModel('kit', 'jersey'), { num: p.num || 1, name: lastName(p.name) })) }));
    void face; return J;
  }
  const gunKey = p => { const m = mkOf(p); return m ? [m.model].concat(PB.PART_SLOTS.map(k => m[k])).join('') : ''; };
  /* Pictures of each building at each level, for the cards: the same models as the big picture, taken one at a time while
     nothing else is going on, and kept until the page is closed. */
  const bld = { pics: new Map(), want: [], t: 0 };
  const bldSig = (k, l) => [k, k === 'gym' ? Math.min(l, 18) : Math.min(l, 9), S.color, S.name, k === 'field' ? (S.cx && S.cx.surface) || '' : ''].join('|');
  const bldImg = (k, l, cls) => { const g = bldSig(k, l), u = bld.pics.get(g); if (!u && !bld.want.some(w => w[2] === g)) bld.want.push([k, l, g]); return `<span class="shot ${cls || ''}" data-shot="${esc(g)}" ${u ? `style="background-image:url(${u})"` : ''}></span>`; };
  function bldTake(k, l) {
    const M = cx3.mod, T = M.T, r = cx3.r, W = 28, L = 38.2, big = Math.min(l, 3), inside = k === 'gym' && l > 0, stage = inside ? cx3.inside : cx3.scene, cam = new T.PerspectiveCamera(inside ? 60 : 38, 1.6, 0.1, 500); let G, got = null;
    if (inside) { got = M.room(T, M.kit, 'gym', { color: S.color, name: S.name, gym: l, trainer: null, players: [], best: -1 }); G = got.g; cam.rotation.order = 'YXZ'; cam.position.set(got.cam.at[0], got.cam.at[1], got.cam.at[2]); cam.rotation.set(got.cam.pitch, 0, 0); }
    else { const fld = k === 'field' || k === 'stands'; G = M.build(T, M.kit, { W, L, lv: { [k]: l, field: k === 'field' ? l : 0 }, jobs: {}, color: S.color, name: S.name, fans: 1e5, surface: S.cx && S.cx.surface, field: fld && (k !== 'field' || l > 0), sponsors: [] });
      if (!l) { const at = { field: [0, 0], stands: [18, 0], conc: [25, 28], shop: [-25, 28], gym: [-26, -29] }[k], n = k === 'field' ? 12 : 6; if (k === 'field') M.kit.bx(G, W, 0.08, L, M.kit.tm('noise', 0x9a7f58, 4), 0, 0, 0); else M.kit.bx(G, n, 0.06, n * 0.7, M.kit.tm('noise', 0x9a7f58, 2), at[0], 0.03, at[1]); [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(c => M.kit.bx(G, 0.14, 1.2, 0.14, 0xf2b705, at[0] + c[0] * (k === 'field' ? W : n) / 2, 0.6, at[1] + c[1] * (k === 'field' ? L : n * 0.7) / 2)); }
      const V = { field: [[0, 0, 1], [17, 21, 33]], stands: l < 2 ? [[19, 1.5, 0], [2, 8, 15]] : l < 3 ? [[6, 2, 0], [-26, 17, 30]] : [[0, 3, 0], [26, 32, 50]], conc: big < 2 ? [[25, 1.3, 28], [20, 3.6, 20]] : big < 3 ? [[25, 1.6, 28], [19, 5, 17]] : [[32, 1.6, 26], [22, 9, 8]], shop: big < 2 ? [[-25, 1.4, 28], [-20, 3.6, 20]] : big < 3 ? [[-25, 1.8, 28], [-17, 5.5, 15]] : [[-27, 3, 28], [-16, 8, 8]], gym: [[-26, 1, -29], [-20, 4, -20]] }[k]; cam.position.set(V[1][0], V[1][1], V[1][2]); cam.lookAt(V[0][0], V[0][1], V[0][2]); }
    M.kit.weld(G); const main = cx3.group, was = main && main.parent; if (was) was.remove(main); stage.add(G); const amb = cx3.hemi.intensity; cx3.hemi.intensity = inside ? got.cam.amb || 1.15 : 1.15; const pr = r.getPixelRatio(); r.setPixelRatio(1); r.setSize(480, 300, false); r.shadowMap.needsUpdate = true; cam.updateProjectionMatrix(); r.render(stage, cam); const url = r.domElement.toDataURL('image/jpeg', 0.86);
    stage.remove(G); G.traverse(o => { if (o.geometry) o.geometry.dispose(); if (o.userData.own && o.material) { if (o.material.map) o.material.map.dispose(); o.material.dispose(); } }); if (was) was.add(main); cx3.hemi.intensity = amb; r.setPixelRatio(pr); r.setSize(cx3.w, cx3.hh, false); r.shadowMap.needsUpdate = true; return url;
  }
  function bldNext() {
    const x = bld.want.shift(); if (!x) return; if (x[2] !== bldSig(x[0], x[1])) return;
    let u = ''; try { u = bldTake(x[0], x[1]); } catch (e) { return; } bld.pics.set(x[2], u); document.querySelectorAll('[data-shot]').forEach(e => { if (e.dataset.shot === x[2]) { e.style.backgroundImage = 'url(' + u + ')'; e.classList.add('in'); } });
  }
  function cx3Mount() {
    const host = document.getElementById('cx3d');
    if (!host) { if (cx3.raf) { cancelAnimationFrame(cx3.raf); cx3.raf = 0; } return; }
    if (cx3.bad || !window.WebGLRenderingContext) return;
    if (!cx3.mod) {
      if (cx3.busy) return; cx3.busy = true;
      Promise.all([import('./vendor/three.module.min.js'), import('./kit3d.js?v=1798903825'), import('./stadium.js?v=1798903825'), import('./rooms.js?v=1798903825'), import('./figure3d.js?v=1798903825'), import('./marker3d.js?v=1798903825'), import('./shoe3d.js?v=1798903825'), import('./mask3d.js?v=1798903825'), import('./uni3d.js?v=1798903825'), document.fonts ? document.fonts.load('400 40px Bungee').catch(() => 0) : 0])
        .then(m => { cx3.mod = { T: m[0], kit: m[1].makeKit(m[0]), build: m[2].buildComplex, room: m[3].buildRoom, shoot: m[3].gearShots, figs: m[4].makeFigures(m[0], PB), studio: m[5].studio, gear: [m[5].buildMarker, m[6].buildShoe, m[7].buildMask, m[8].buildUni] }; cx3.busy = false; cx3Mount(); })
        .catch(() => { cx3.bad = true; cx3.busy = false; render(); });
      return;
    }
    const T = cx3.mod.T, kit = cx3.mod.kit, v = host.dataset.room || roomShown();
    try {
      if (!cx3.r) {
        const r = new T.WebGLRenderer({ antialias: true }); r.setPixelRatio(Math.min(2, window.devicePixelRatio || 1)); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFShadowMap; r.shadowMap.autoUpdate = false;
        const scene = new T.Scene(); scene.background = new T.Color(0xbfe3f7); scene.fog = new T.Fog(0xbfe3f7, 120, 320);
        scene.add(new T.HemisphereLight(0xffffff, 0x54714f, 1.45)); const sun = new T.DirectionalLight(0xfff4dc, 2.3); sun.position.set(-45, 80, 40); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.03;
        const sc = sun.shadow.camera; sc.left = -60; sc.right = 60; sc.top = 60; sc.bottom = -60; sc.near = 1; sc.far = 260; sc.updateProjectionMatrix(); scene.add(sun); scene.add(sun.target);
        const gt = kit.tex('grass').clone(); gt.needsUpdate = true; gt.repeat.set(60, 60); const ground = new T.Mesh(new T.PlaneGeometry(420, 420), new T.MeshLambertMaterial({ map: gt, color: 0x4f9648 })); ground.rotation.x = -Math.PI / 2; ground.position.y = -0.06; ground.receiveShadow = true; scene.add(ground);
        const inside = new T.Scene(); inside.background = new T.Color(0x15181b); inside.add(cx3.hemi = new T.HemisphereLight(0xffffff, 0x8a7a68, 1.15));   // the rooms with no window
        const cam = new T.PerspectiveCamera(40, 1.6, 0.1, 700); cam.rotation.order = 'YXZ'; cx3.r = r; cx3.scene = scene; cx3.inside = inside; cx3.cam = cam; cx3.group = null;
        const el = r.domElement; el.style.touchAction = 'pan-y'; el.setAttribute('aria-label', 'Your complex in 3D. Drag to look round.');
        el.addEventListener('pointerdown', e => { cx3.drag = e.clientX; cx3.from = e.clientX; cx3.goal = null; try { el.setPointerCapture(e.pointerId); } catch (x) { /* fine */ } });
        el.addEventListener('pointermove', e => { if (cx3.drag == null) return; const dx = e.clientX - cx3.drag; cx3.drag = e.clientX; if (cx3.room) { const c = cx3.aim || cx3.room; cx3.yaw = PB.clamp(cx3.yaw - dx * 0.005, c.yaw - c.range, c.yaw + c.range); } else cx3.ang -= dx * 0.008; });
        const end = () => { cx3.drag = null; cx3.rest = Date.now() + 6000; }; el.addEventListener('pointercancel', end);
        el.addEventListener('pointerup', e => { const tap = cx3.from != null && Math.abs(e.clientX - cx3.from) < 7; end(); const H = cx3.got && cx3.got.hits; if (!tap || !H || cx3.view !== 'locker') return;      // a tap on a locker walks up to it
          const b = el.getBoundingClientRect(), x = (e.clientX - b.left) / b.width * 2 - 1, y = 1 - (e.clientY - b.top) / b.height * 2; let best = null; H.forEach(h => { const p = new T.Vector3(h.x, h.y, h.z).project(cx3.cam); if (p.z > 1) return; const d = Math.hypot((p.x - x) * 1.25, (p.y - y) * 0.6); if (d < 0.3 && (!best || d < best.d)) best = { d, h }; });
          const q = best && S.players[best.h.i]; if (q) { ui.cxLock = q.id; cx3.goSpot = true; render(); } });
      }
      const el = cx3.r.domElement; if (el.parentNode !== host) { host.textContent = ''; host.appendChild(el); host.classList.add('on3d'); }
      const sig = cx3Sig(v);
      if (sig !== cx3.sig) {
        cx3Drop(); const W = 28, L = 38.2, outside = v === 'out' || v === 'office'; let grp = new T.Group(), room = null;
        if (outside) {
          const built = cxLv('field') > 0;
          grp = cx3.mod.build(T, kit, { W, L, lv: (S.cx && S.cx.lv) || {}, jobs: cxJobs().reduce((a, j) => { a[j.k] = true; return a; }, {}), color: S.color, name: S.name, fans: S.fans || 0, surface: S.cx && S.cx.surface, field: built, box: v === 'out' && cxLv('stands') > 1,
            sponsors: (S.sponsors || []).map(id => sponsorOf(id).name).filter(Boolean) });
          if (!built) { kit.bx(grp, W, 0.08, L, kit.tm('noise', 0x9a7f58, 4), 0, 0, 0); [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(c => kit.bx(grp, 0.2, 1.4, 0.2, 0xf2b705, c[0] * W / 2, 0.7, c[1] * L / 2)); }
        }
        if (v !== 'out') {
          const K0 = PB.kitOf(S);
          const got = cx3.got = cx3.mod.room(T, kit, v, { color: S.color, name: S.name, gym: cxLv('gym'), trainer: gymBoss(), best: bestTitle(), screen: v === 'office' ? officeScreen() : [], figs: cx3.mod.figs, kit: K0, film: v !== 'locker' ? null : tvNow() === 'game' ? filmGame() : filmGet(),
            players: S.players.map(p => ({ id: p.id, n: lastName(p.name), num: p.num || 1, hurt: !!p.inj, gun: gunKey(p) })), jersey: (c, w, h, p) => PB.jerseyDraw(c, w, h, K0, { back: true, num: p.num, name: p.n }),
            cups: v === 'trophy' ? CUPS.map(c => ({ src: 'img/cups/' + c[0] + '.webp', t: cupName(c[0]), n: cupCount(c[0]), h: c[2], ar: CUP_AR[c[0]] || 0.6 })) : [], walls: v === 'trophy' ? trophyWalls() : [] });
          if (v === 'locker') { const put = got.put; cx3.shots = cx3.mod.shoot(T, cx3.mod.studio, lockerShots(cx3.mod), (k, c) => put(k, c)); }
          room = Object.assign({}, got.cam); if (v === 'office') { got.g.position.set(OFFICE_AT[0], OFFICE_AT[1], OFFICE_AT[2]); room.at = room.at.map((a, i) => a + OFFICE_AT[i]); }
          grp.add(got.g);
        }
        kit.weld(grp); cx3.stage = v === 'out' || v === 'office' ? cx3.scene : cx3.inside; cx3.stage.add(grp); cx3.group = grp; cx3.sig = sig; cx3.r.shadowMap.needsUpdate = true;
        if (cx3.hemi) cx3.hemi.intensity = (room && room.amb) || 1.15;
        if (cx3.view !== v && room) { cx3.yaw = room.yaw; cx3.pit = room.pitch; cx3.pos = room.at.slice(); cx3.aim = null; cx3.goal = null; cx3.dir = 1; cx3.rest = Date.now() + 2500; }
        cx3.view = v; cx3.room = room; { const n = cxLv('stands'), q = Math.min(3, n) * 8 + Math.min(6, Math.max(0, n - 3)) * 1.5; cx3.R = 44 + q; cx3.H = 22 + q * 0.62; }
      }
      // walk to a place in the room: a player's locker, the screen, one wall of the trophy room, or back to the door
      if (cx3.goSpot && cx3.room && cx3.room.spots) { const P = cx3.room.spots, i = v === 'locker' ? (ui.cxLock === 'tv' ? 'tv' : S.players.findIndex(p => p.id === ui.cxLock)) : ui.cxWall, a = P[i] || null; cx3.aim = a; cx3.goal = (a || cx3.room).yaw; cx3.rest = Date.now() + 9000; } cx3.goSpot = false;
      if (cx3.face && !cx3.room) { const A = { conc: 0.7, shop: -0.7, gym: -2.45, field: 0.35, stands: -1.1 }[cx3.face]; if (A != null) { cx3.goal = A; cx3.rest = Date.now() + 8000; } } cx3.face = '';
      const w = Math.max(240, Math.round(host.clientWidth || 360)), h = Math.round(w * (deskOn ? 0.6 : 0.78)); if (cx3.w !== w || cx3.hh !== h) { cx3.w = w; cx3.hh = h; cx3.r.setSize(w, h, false); el.style.width = '100%'; el.style.height = 'auto'; el.style.display = 'block'; cx3.cam.aspect = w / h; }
      if (!cx3.raf) { const loop = ts => { cx3.raf = requestAnimationFrame(loop); if (!document.getElementById('cx3d')) { cancelAnimationFrame(cx3.raf); cx3.raf = 0; return; }
        const dt = Math.min(0.1, cx3.last ? (ts - cx3.last) / 1000 : 0.016), c = cx3.room, cam = cx3.cam, idle = cx3.drag == null && Date.now() > cx3.rest; cx3.last = ts;
        const fov = c ? c.fov : 40; if (cam.fov !== fov || cx3.asp !== cam.aspect) { cam.fov = fov; cx3.asp = cam.aspect; cam.updateProjectionMatrix(); }
        if (c) {
          if (cx3.goal != null) { cx3.yaw += (cx3.goal - cx3.yaw) * Math.min(1, dt * 4); if (Math.abs(cx3.goal - cx3.yaw) < 0.005) cx3.goal = null; }
          else if (idle && !cx3.aim) { cx3.yaw += cx3.dir * dt * 0.05; if (Math.abs(cx3.yaw) > Math.min(0.5, c.range * 0.8)) cx3.dir = cx3.yaw > 0 ? -1 : 1; }
          const a = cx3.aim || c, e = Math.min(1, dt * 3.2); cx3.pos = cx3.pos.map((q, i) => q + (a.at[i] - q) * e); cx3.pit += (a.pitch - cx3.pit) * e;
          cam.position.set(cx3.pos[0], cx3.pos[1], cx3.pos[2]); cam.rotation.set(cx3.pit, -cx3.yaw, 0);
        } else {
          if (cx3.goal != null) { let g = (cx3.goal - cx3.ang) % (Math.PI * 2); if (g > Math.PI) g -= Math.PI * 2; if (g < -Math.PI) g += Math.PI * 2; cx3.ang += g * Math.min(1, dt * 3); if (Math.abs(g) < 0.01) cx3.goal = null; }
          else if (idle) cx3.ang += dt * 0.1;
          cam.position.set(Math.sin(cx3.ang) * cx3.R, cx3.H, Math.cos(cx3.ang) * cx3.R); cam.lookAt(0, 3, 0);
        }
        if (cx3.got && cx3.got.tick) cx3.got.tick(dt, (cx3.clock = (cx3.clock || 0) + dt), cam.position, cx3.yaw);
        cx3.r.render(cx3.stage, cam); cx3.n = (cx3.n || 0) + 1;
        if (cx3.shots) { if (cx3.n % 4 === 0) { try { if (!cx3.shots.step()) cx3.shots = null; } catch (x) { cx3.shots.end(); cx3.shots = null; } } }      // one picture at a time, so the room never stops
        else if (bld.want.length && ts - bld.t > 260 && cx3.drag == null) { bldNext(); bld.t = performance.now(); } }; cx3.last = 0; cx3.raf = requestAnimationFrame(loop); }
    } catch (e) { cx3.bad = true; }
  }
  /* The trophy room (12/31). The three cases and the thirteen trophies are pictures made for this game in Blender; a
     trophy is put on its shelf when he wins it, so the room is always his own. A garage shelf at first, an oak case from
     the State Cup, and a dark case with a place kept for the World Cup once the big ones start to fall. */
  const CUPS = [['t0', .553, .7], ['town', .358, .869], ['t1', .601, .735], ['tri', .454, .796], ['t2', .447, .824], ['gate', .422, .77], ['border', .403, .754], ['t3', .613, .997], ['coast', .431, .671], ['t4', .696, 1.019], ['conti', .454, .799], ['champs', .383, .751], ['t5', .837, 1.355]];   // career order; width and height in shelf units
  const CASES = [
    { name: 'garage shelf', y: [67.97], x: [24.21, 41.4, 58.6, 75.79], unit: 43.16, spots: { t0: 0, town: 1, t1: 2, tri: 3 } },
    { name: 'oak case', y: [49.46, 83.06], x: [15.5, 29.3, 43.1, 56.9, 70.7, 84.5], unit: 29.57, spots: { t2: 0, gate: 1, border: 2, t3: 3, coast: 4, t4: 5, t0: 6, town: 7, t1: 8, tri: 9, conti: 10, champs: 11 } },
    { name: 'champions\' case', y: [49.5, 80.16], x: [11.3, 22.9, 34.5, 65.5, 77.1, 88.7], unit: 26.97, mid: [50, 77.4], spots: { t2: 0, t3: 1, coast: 2, t4: 3, conti: 4, champs: 5, t0: 6, town: 7, t1: 8, tri: 9, gate: 10, border: 11 } }];
  const cupCount = k => /^t\d$/.test(k) ? (S.trophies || [])[+k[1]] || 0 : (S.steps || {})[k] || 0;
  const cupName = k => /^t\d$/.test(k) ? PB.TIERS[+k[1]].name : stepBy(k).name;
  const CUP_AR = { t0: .79, town: .412, t1: .817, tri: .57, t2: .543, gate: .548, border: .534, t3: .615, coast: .643, t4: .683, conti: .568, champs: .511, t5: .618 };   // how wide each picture is for its height
  const inSeason = c => k => c.won[k.replace(/^t(\d)$/, 'T$1')] || 0;   // the seasons are kept in S.tlog by T0 to T5
  const cupsWon = () => CUPS.filter(c => cupCount(c[0]) > 0);
  const caseOf = list => { const top = Math.max(-1, ...list.map(c => CUPS.indexOf(c))); return top >= 9 ? 2 : top >= 4 ? 1 : 0; };
  const cupPic = (c, css, drop) => `<img class="cup${drop ? ' drop' : ''}" src="img/cups/${c[0]}.webp" alt="${esc(cupName(c[0]))} trophy" style="${css}">`;
  // The whole room, for a wide screen: each trophy stands on its own place on the shelf.
  function caseArt(k, drop, list) {
    const c = CASES[k], put = q => { const i = c.spots[q[0]], at = q[0] === 't5' ? c.mid : i == null ? null : [c.x[i % c.x.length], c.y[Math.floor(i / c.x.length)]]; if (!at) return '';
      return cupPic(q, `left:${at[0]}%;top:${(at[1] + 1).toFixed(2)}%;width:${(q[1] * c.unit / 2 * (q[0] === 't5' ? 1.4 : 1.06)).toFixed(2)}%`, drop === q[0]); };
    return `<div class="caseart"><img class="casebg" src="img/case-${k}.jpg" alt="">${k ? `<div class="casesign" style="top:${k === 1 ? 8.5 : 12.15}%">${esc(S.name)}</div>` : `<div class="casecard">${esc(S.name)}</div>`}${(list || cupsWon()).map(put).join('')}</div>`;
  }
  // The same trophies as lit shelves one above the other, for a phone.
  function shelfArt(k, list, drop, cls) {
    const w = 100 / Math.max(list.length, 3);
    return `<div class="shelfart ${cls || ''}" style="background-image:url(img/shelf-${k}.jpg)">${list.map(c => `<span style="width:${w}%">${cupPic(c, `height:${(c[2] * (cls !== 'tall' ? 76 : c[0] === 't5' ? 66 : 84)).toFixed(1)}%`, drop === c[0])}</span>`).join('')}</div>`;
  }
  function caseShelves(k, drop, list) {
    const won = (list || cupsWon()).slice().reverse(), big = won.filter(c => c[0] === 't5'), rest = won.filter(c => c[0] !== 't5'), rows = [];
    for (let i = 0; i < rest.length; i += 3) rows.push(rest.slice(i, i + 3));
    return `<div class="casephone c${k}"><div class="casesign">${esc(S.name)}</div>${big.length ? shelfArt(k, big, drop, 'tall') : ''}${(rows.length ? rows : [[]]).map(r => shelfArt(k, r, drop)).join('')}</div>`;
  }
  const caseShow = (k, drop, list) => deskOn ? caseArt(k, drop, list) : caseShelves(k, drop, list);
  /* One trophy room (12/31): the shelf on HQ and the Trophies door at the Complex both open this. All of them, or one
     season with its record; the name plates; and the cards of players who retired from the team. */
  const caseFrame = () => `<div class="caseframe">${caseShow(caseOf(cupsWon()), '', cupsWon())}</div>`;
  /* The trophy room is a 3D room you look round (his call, 1/1/27: no seasons, no trophy card, and the wall itself is the
     scoreboard). A device that cannot draw it gets the wall and the shelves as flat pictures. */
  const no3d = () => cx3.bad || !window.WebGLRenderingContext;
  const wallBtns = () => `<div class="roomgo">${[['', 'Trophies'], ['team', 'Team wall'], ['me', 'My wall']].map(x => `<button data-act="cx-wall" data-k="${x[0]}" aria-pressed="${(ui.cxWall || '') === x[0]}">${x[1]}</button>`).join('')}</div>`;
  const trophyRoom = doors => { const A = window.PBAuth; if (A && A.enabled && A.user() && !board.state && !ui.boardAsked) { ui.boardAsked = 1; setTimeout(boardLoad, 0); }
    return no3d() ? `${doors ? `<div class="cxstage">${doors}</div>` : ''}${youWall()}${caseFrame()}` : `<div class="cxstage"><div class="site" id="cx3d" data-room="trophy"><div class="roomflat">…</div></div>${doors || ''}</div>${wallBtns()}`; };
  function viewTrophies() {
    return `<div class="roomhead"><button class="btn small ghost" data-act="room" data-k="">‹ HQ</button><h2>Trophy room</h2><span class="tag gold">${cupsWon().length} of ${CUPS.length}</span></div>${trophyRoom('')}${retiredCards()}`;
  }
  // The day he wins a new one: it drops onto its place, once, the next time he is at HQ. Never between rounds.
  function newCupCard() {
    const k = S.newCup, c = CUPS.find(x => x[0] === k); if (!c || S.tour || !cupCount(k)) return '';
    const won = cupsWon(), now = caseOf(won), before = cupCount(k) === 1 ? caseOf(won.filter(x => x !== c)) : now;
    return `<div class="cupnew" role="dialog" aria-label="New trophy"><div class="cupbox2"><div class="eyebrow">${cupCount(k) === 1 ? 'New for the case' : 'Won again · ×' + cupCount(k)}</div><h2>${esc(cupName(k))}</h2>
      <div class="caseframe">${deskOn ? caseArt(now, k) : shelfArt(now, [c], k, 'tall')}</div>${now > before ? `<div><b>You moved up to ${now === 1 ? 'an oak case' : 'the champions\' case'}.</b>${now === 2 && !cupCount('t5') ? ' The big spot in the middle is for the World Cup.' : ''}</div>` : ''}
      <button class="btn go wide" data-act="cup-ok">Done</button></div></div>`;
  }
  const shortK = n => n >= 1e6 ? '$' + (n / 1e6).toFixed(1) + 'M' : n >= 1e4 ? '$' + Math.round(n / 1e3) + 'k' : money(n);
const foodTag = x => { const q = foodSay(x); return `<span class="say ${q.c}">${q.n}</span> <small>${q.d}</small>`; };
  const foodLine = x => { const up = x.d - FOOD[x.k].c; return `<b>${Math.round(foodOdds(x) * 100)}</b> in 100 buy · ${up >= 0 ? 'you keep $' + up.toFixed(2) + ' each' : '<b style="color:var(--bad)">you lose $' + (-up).toFixed(2) + ' each</b>'}`; };
  const foodMood = m => { const h = foodHappy(m), f = foodFans(); return `<div class="row"><span><b>${h} in 100</b> fans like your menu</span><b class="${f < 0 ? 'bad' : ''}" style="${f < 0 ? 'color:var(--bad)' : ''}">${f ? (f > 0 ? '+' : '−') + Math.abs(f) + ' fans a week' : ''}</b></div><div class="moodbar"><i style="width:${h}%;background:${h >= 65 ? 'var(--good)' : h >= 45 ? 'var(--gold)' : 'var(--bad)'}"></i></div>`; };
  // The season plan: one row for each spot he has.
  const planPart = T => { const L = plans(), W = planWeek(), base = PB.ageSave(S.staff.trainer, cxLv('gym')), pct = v => Math.round(v * 100);
    const extra = W.hurt.filter(id => !L.some(x => x.id === id)).map(byId), rehab = p => `🩹 Rehab: ${esc(p.inj.n.toLowerCase())}, ${wks(p.inj.w)}. ${pct(PB.PLAN.rehab)}% chance to heal a week sooner.`;
    const row = (x, i) => { const p = byId(x.id), on = W.on.includes(x), need = x.k === 'age' ? PB.PLAN.full : planLeft(p, x.k), w = x.k === 'age' ? Math.min(need, p.yng || 0) : (p.pgw || {})[x.k] || 0, c = x.k === 'age' ? 0 : capOf(p, x.k);
      const line = p.inj ? rehab(p) + ' His plan waits.' : !on ? 'Waits while he treats a hurt player.' : x.k === 'age' ? `Odds to keep each point at his birthday: <b>${pct(PB.planSave(base, p.yng))}%</b>, up to ${pct(PB.planSave(base, 99))}%` : `Limit <b>${c}</b> to <b>${c + 1}</b> · week ${w} of ${need}`;
      return `<div class="dish"><div class="row"><select class="planwho" data-i="${i}" aria-label="Player in spot ${i + 1}">${S.players.map(q => `<option value="${q.id}" ${q.id === p.id ? 'selected' : ''}>${esc(q.name)}, ${ageOf(q)}</option>`).join('')}</select></div>
        <div class="planseg">${['spd', 'sta', 'age'].map(k => `<button data-act="plan-set" data-i="${i}" data-k="${k}" aria-pressed="${k === x.k}" ${planOk(p, k) ? '' : 'disabled'}>${PLAN_NAME[k]}</button>`).join('')}</div>
        <small>${line}</small>${p.inj ? '' : `<div class="bbar"><i style="width:${Math.round(w / need * 100)}%"></i></div>`}</div>`; };
    return `<div class="gate"><div class="row"><span class="eyebrow">Season plan${info('plan')}</span><span class="muted">${L.length} spot${L.length === 1 ? '' : 's'}</span></div>${extra.map(p => `<div class="dish"><b>${esc(p.name)}</b><small>${rehab(p)}</small></div>`).join('')}${L.map(row).join('')}
      ${L.some(x => x.me) ? `<button class="btn small ghost" data-act="plan-auto">Let ${esc(first(T.n))} pick them all</button>` : ''}</div>`; };
  // The trainer and what he does today, on the gym's card.
  const bossPart = () => { const T = gymBoss(), D = PB.STAFF.trainer; return `<div class="gate"><div class="eyebrow">Run by</div>` + (T ? `<div class="row"><b>${esc(T.n)}</b><span class="muted">Athletic trainer · level ${T.lv}</span></div>${D.fx(T.lv).map(f => `<div class="row"><span>${f.l}</span><b>${f.v}</b></div>`).join('')}</div>${planPart(T)}<div>`
    : `<div class="row"><span>No athletic trainer yet</span><button class="btn small go" data-tab="hq">Hire one</button></div>`) + '</div>'; };
  // Who came: the open days every week, and each tournament he hosted.
  const gatePart = () => { const G = ((S.cx && S.cx.gate) || []).slice().reverse(), n = v => v.toLocaleString('en-US'), L = (S.cx && S.cx.crowd) || 0;
    return `<div class="gate"><div class="eyebrow">Attendance</div><div class="row"><span>This week</span><b>about ${n(crowd())}</b></div>${L ? `<div class="row"><span>Last week</span><b>${n(L)}</b></div>` : ''}
      ${G.length ? G.slice(0, 5).map(q => `<div class="row"><span>You hosted · week ${q.w}</span><b>${n(q.c)} of ${n(q.s)} seats${q.want > q.s ? ' · full, ' + n(q.want - q.s) + ' turned away' : ''}</b></div>`).join('') : `<div class="row"><span>Hosting a tournament</span><b>${n(PB.hostSeats(cxLv('stands')))} seats to fill</b></div>`}</div>`; };
  const CX_ICON = {
    field: '<path d="M3 9h26v15H3z" fill="#3a9a4e"/><path d="M16 9v15M3 9h26v15H3z"/><path d="M8 13h3v3H8zM21 17h3v3h-3z" fill="#f2b705"/>',
    stands: '<path d="M4 26V19h7v-5h7V9h10v17z" fill="#b9c3cb"/><path d="M4 19h7M11 14h7M18 9h10"/>',
    conc: '<path d="M6 14h20v12H6z" fill="#f4efe2"/><path d="M4 14l3-7h18l3 7z" fill="#c8102e"/><path d="M12 7l-1 7M20 7l1 7"/>',
    gym: '<path d="M11 16h10" /><path d="M7 9h4v14H7zM21 9h4v14h-4z" fill="#5b646b"/><path d="M3 12h4v8H3zM25 12h4v8h-4z" fill="#9aa4ac"/>',
    shop: '<path d="M11 6l5 3 5-3 7 5-3 5-3-1v12H10V15l-3 1-3-5z" fill="#1b7fd4"/>'
  };
  function viewComplex() {
    const open = cxOpen(), jobs = cxJobs(), crew = cxCrew(), rm = roomNow(), v = rm.k, inRoom = v !== 'out', shown = roomShown();
    const sel = CX[ui.cxSel] ? ui.cxSel : (jobs[0] ? jobs[0].k : CX_ORDER.find(k => !cxWhyNot(k)) || 'field');
    const flatOnly = cx3.bad || !window.WebGLRenderingContext;
    const banner = ui.cxDone && !inRoom ? `<div class="banner" style="border-left-color:var(--good,#2e9e4f)"><div class="eyebrow">Built</div><div><b>${esc(ui.cxDone)}</b> is finished.</div></div>`
      : !open && !inRoom ? `<div class="banner"><div class="eyebrow">Not yet</div><div>${late() ? '🔒 Win the Tri-County Classic' : 'Win your first tournament'} and the land is yours to build on.</div></div>` : '';
    const pips = l => `<span class="pips" aria-hidden="true">${[1, 2, 3].map(i => `<i class="${i <= l ? 'on' : ''}"></i>`).join('')}</span>`, mark = l => l > 3 ? `<b class="lvtag">Level ${l}</b>` : pips(l);
    // The picture, with the doors into each room along the bottom of it.
    const weekly = (cx().sold || []).reduce((a, x) => a + x.m, 0), fansWk = cxFans() + foodFans(), bits = [fansWk ? (fansWk > 0 ? '+' : '−') + Math.abs(fansWk) + ' fans a week' : '', weekly && cxLv('conc') ? 'food made ' + money(weekly) + ' last week' : ''].filter(Boolean).join(' · ');
    const doors = `<div class="cxdoors">${ROOMS.map(r => `<button data-act="cx-room" data-k="${r.k}" aria-pressed="${r.k === v}" class="${r.ok() ? '' : 'shut'}">${r.ok() ? '' : '🔒 '}${r.n}</button>`).join('')}</div>`, art = v === 'office' && rm.ok();   // the office is the same room HQ opens
    const stage = v === 'trophy' ? trophyRoom(doors) : art ? `<div class="cxstage">${doors}</div>${viewOffice(true)}` : `<div class="cxstage"><div class="site" id="cx3d">${flatOnly && shown !== 'out' ? `<div class="roomflat">${rm.t}</div>` : flatOnly ? cxArt() : '<div class="roomflat">…</div>'}</div>${doors}</div>`;
    // One tile a building: what it is, how far it has got, what is next.
    const pic3 = !flatOnly, short = k => CX[k].name.replace('Concessions', 'Food').replace('Home turf', 'Field').replace('Seating', 'Seats').replace('Pro shop', 'Shop');
    const tile = k => { const l = cxLv(k), j = jobs.findIndex(x => x.k === k), can = !cxWhyNot(k);
      return `<button class="cxtile${k === sel ? ' on' : ''}${l ? '' : ' lot'}" data-act="cx-sel" data-k="${k}" aria-pressed="${k === sel}">${pic3 ? bldImg(k, l) : `<span class="shot icon"><svg viewBox="0 0 32 32" fill="none" stroke="#14171a" stroke-width="2" stroke-linejoin="round" aria-hidden="true">${CX_ICON[k]}</svg></span>`}<i class="lv">${l || '+'}</i>
        <b>${short(k)}</b><small class="${can ? 'can' : ''}">${j >= 0 ? `<span data-cxclock="${j}">${clock(jobs[j].to - Date.now())}</span>` : shortK(cxCost(k, l))}</small></button>`; };
    // The builders on one line: a hat each, and one more for hire.
    const hat = busy => `<svg class="bhat" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="24" r="10" fill="#e9b98f" stroke="#14171a" stroke-width="2"/><path d="M7 21a13 13 0 0 1 26 0z" fill="${busy ? '#f2b705' : '#c9ced3'}" stroke="#14171a" stroke-width="2"/><rect x="4" y="20" width="32" height="4" rx="2" fill="${busy ? '#f2b705' : '#c9ced3'}" stroke="#14171a" stroke-width="2"/><circle cx="16" cy="27" r="1.5" fill="#14171a"/><circle cx="24" cy="27" r="1.5" fill="#14171a"/></svg>`;
    const builders = open ? `<div class="cxcrew">${Array.from({ length: crew }, (_, i) => hat(!!jobs[i])).join('')}<span><b>${crew - jobs.length} of ${crew}</b> builder${crew === 1 ? '' : 's'} free</span>${crew < MAX_BUILDERS ? `<button class="btn small ghost" data-act="cx-hire" ${S.cash < BUILDER_COST[crew] ? 'disabled' : ''}>Hire · ${shortK(BUILDER_COST[crew])}</button>` : ''}</div>` : '';
    // The one card: the building that is picked.
    const foodPart = () => { const m = foodMenu(), cl = chefLv(), cc = chefCost(cl), last = (S.cx && S.cx.sold) || [];
      return `<div class="row"><span class="eyebrow">Menu${info('food')}</span><span class="muted">Crowd: <b>${crowd().toLocaleString('en-US')}</b> a week</span></div><div data-fmood>${foodMood(m)}</div>` + m.map((x, i) => { const w = last.find(q => q.k === x.k);
        return `<div class="dish"><div class="row"><button class="dishname" data-act="food-next" data-i="${i}" aria-label="Swap ${FOOD[x.k].n}">${FOOD[x.k].n} <span aria-hidden="true">⇄</span></button><b class="dishp" data-fp="${i}">$${x.d.toFixed(2)}</b></div>
          <input type="range" class="fprice" data-i="${i}" min="0.5" max="${foodTop(x.k)}" step="0.25" value="${x.d}" aria-label="${FOOD[x.k].n} price">
          <div data-ft="${i}">${foodTag(x)}</div><div class="row"><small data-fo="${i}">${foodLine(x)}</small>${w ? `<small>Last week at $${w.d.toFixed(2)}: sold ${w.n.toLocaleString('en-US')}, made <b>${money(w.m)}</b></small>` : ''}</div></div>`; }).join('')
        + (() => { const pay = c => m.reduce((a, x) => a + foodItemPay(x, c), 0), up = Math.round((pay(cl + 1) - pay(cl)) / 10) * 10, o = m.map(x => [x, Math.round(foodOdds(x, cl) * 100), Math.round(foodOdds(x, cl + 1) * 100)]).sort((a, b) => (b[2] - b[1]) - (a[2] - a[1]))[0];   // what the next level is worth at today's prices
          return `<div class="dish"><div class="row"><b>${chefName(cl)}</b><span class="muted">${cl ? 'Food is worth ' + Math.round(cl * CHEF_STEP * 100) + '% more to fans' : 'Better food: fans will pay more'}</span></div>
          <div class="row"><small>${cl ? 'Train him' : 'Hire one'}: ${o[2] > o[1] ? `${FOOD[o[0].k].n} goes from <b>${o[1]}</b> to <b>${o[2]}</b> in 100 at the same price.${up > 0 ? ` The whole menu makes about <b>${money(up)}</b> more a week.` : ''} Or charge ${Math.round(((1 + CHEF_STEP * (cl + 1)) / (1 + CHEF_STEP * cl) - 1) * 100)}% more and sell the same.` : 'your prices are so low that it changes little. Raise them to cash in.'}</small><button class="btn small ${S.cash >= cc ? 'go' : ''}" data-act="chef-hire" ${S.cash < cc ? 'disabled' : ''}>${cl ? 'Train' : 'Hire'} · ${money(cc)}</button></div></div>`; })(); };
    const turfPart = () => cx().turf ? `<div class="row"><b>Surface</b><span style="display:flex;gap:6px">${['grass', 'turf'].map(q => `<button class="btn small ${(cx().surface || 'grass') === q ? 'go' : ''}" data-act="cx-surface" data-s="${q}">${q === 'grass' ? 'Grass' : 'Turf'}</button>`).join('')}</span></div>`
      : `<div class="cxnext"><div><small>Upgrade</small><b>Turf</b><span>+${TURF_FANS} fans a week</span></div><button class="btn ${S.cash >= TURF_COST ? 'go' : ''}" data-act="cx-turf" ${S.cash < TURF_COST ? 'disabled' : ''}>${S.cash < TURF_COST ? 'Need ' : ''}${money(TURF_COST)}</button></div>`;
    // The card: what stands there now, what the next level looks like, and one button.
    const side = (k, l, next) => `<div class="cxside${next ? ' next' : ''}">${pic3 ? bldImg(k, l) : ''}<small>${next ? (cxLv(k) ? 'Next' : 'Build') + ' · Level ' + l : l ? 'Now · Level ' + l : 'Now'}</small><h3>${l ? (l > 3 && next ? cxName(k, l).replace(/ · Level.*/, '') : CX[k].lv[Math.min(3, l) - 1]) : 'Empty lot'}</h3>
      <ul>${(l ? (!next && k === 'field' && turfOn() ? '+' + cxFans() + ' fans a week' : CX[k].fx(l)) + (next && k === 'gym' && gymAdds(l) ? ' · Adds ' + gymAdds(l) : '') : CX[k].what).split(' · ').map(t => `<li>${t.charAt(0).toUpperCase() + t.slice(1)}</li>`).join('')}</ul></div>`;
    const card = k => { const l = cxLv(k), b = CX[k], why = cxWhyNot(k), j = jobs.findIndex(x => x.k === k);
      return `<div class="card cxcard"><div class="row"><h2>${b.name}</h2>${l ? `<span class="lvtag">Level ${l}</span>` : ''}</div>
        <div class="cxtwo">${side(k, l)}${side(k, l + 1, true)}</div>
        ${j >= 0 ? `<div class="cxwork"><div class="row"><b>Building</b><span data-cxclock="${j}">${clock(jobs[j].to - Date.now())}</span></div><div class="bbar"><i data-cxbar="${j}" style="width:${Math.max(3, Math.min(100, Math.round((Date.now() - jobs[j].at) / Math.max(1, jobs[j].to - jobs[j].at) * 100)))}%"></i></div></div>`
        : `<div><button class="btn cxgo ${why ? '' : 'go'}" data-act="cx-build" data-k="${k}" ${why ? 'disabled' : ''}>${why || 'Build · ' + money(cxCost(k, l))}</button><div class="cxtime">Takes ${span(cxMin(k, l))}${why && !/^Need/.test(why) ? ' · ' + money(cxCost(k, l)) : ''}</div></div>`}
        ${k === 'field' && l ? turfPart() : ''}${k === 'gym' && l ? bossPart() : ''}${k === 'stands' ? gatePart() : ''}${k === 'conc' && l ? foodPart() : ''}</div>`; };
    const lock = r => `<div class="lockbox"><b>🔒 ${r.t}</b><span>${r.why}</span></div>`;
    const below = !inRoom ? '' : !rm.ok() ? lock(rm) : v === 'trophy' ? retiredCards()
      : v === 'gym' ? card('gym')
      : v === 'locker' ? (() => { const p = byId(ui.cxLock), m = p && mkOf(p), pl = `<div class="lockers">${S.players.map(q => `<button data-act="cx-lock" data-id="${q.id}" aria-pressed="${q.id === ui.cxLock}"><b>${q.num || ''}</b>${esc(lastName(q.name))}</button>`).join('')}</div>`;
        return `<div class="roomgo"><button data-act="cx-lock" data-k="tv" aria-pressed="${ui.cxLock === 'tv'}">Lounge</button><button data-act="cx-tv" data-k="film" aria-pressed="${tvNow() === 'film'}">Last game's film</button><button data-act="cx-tv" data-k="game" aria-pressed="${tvNow() === 'game'}">Video game</button></div>
          <div class="card cxcard">${p ? `<div class="row"><div><h2>${esc(p.name)}</h2><div class="muted">${PB.SLOT_NAME[p.pref]} · ${m ? esc(mkName(m)) : 'rental marker'}</div></div><button class="btn small go" data-act="open-player" data-id="${p.id}">His card</button></div>` : `<div class="row"><h2>Lockers</h2><span class="muted">${S.players.length} of ${PB.MAX_ROSTER}</span></div>`}${pl}</div>`; })()
      : '';
    const head = `<div class="row"><h2>Complex${info('complex')}</h2><span class="tag line">${(n => n + (n === 1 ? ' level' : ' levels') + ' built')(CX_ORDER.reduce((a, k) => a + cxLv(k), 0))}</span></div>`;
    const grounds = `<div class="cxtiles">${CX_ORDER.map(tile).join('')}</div>${builders}${banner}${card(sel)}`, foot = bits && !inRoom ? `<div class="muted" style="text-align:center">${bits}</div>` : '';
    if (deskOn && (art || v === 'trophy')) return `${head}<div class="cxwide">${stage}${v === 'trophy' ? below : ''}</div>`;
    if (deskOn) return `${head}<div class="drow"><div class="dcol dmain">${stage}${foot}</div><div class="dcol dside">${inRoom ? below : grounds}</div></div>`;
    return `${head}${stage}${inRoom ? below : grounds}${foot}`;
  }

  // A season cup. Each season's cup gets its own metal and ribbon, so the case fills with different ones.
  function cupArt(n) {
    const metal = ['#d9a520', '#b8c2c8', '#c77b3b', '#7fd4c1', '#e2528a', '#8a6be0'][(n - 1) % 6], rib = ['#c8102e', '#1b7fd4', '#2e9e4f', '#7b3fe4', '#e06a00', '#222'][(n - 1) % 6];
    return `<svg viewBox="0 0 64 72" width="56" height="63" aria-hidden="true"><path d="M18 8h28v18a14 14 0 0 1-28 0z" fill="${metal}" stroke="#1a1a1a" stroke-width="2.5"/><path d="M18 12H9a9 9 0 0 0 10 12M46 12h9a9 9 0 0 1-10 12" fill="none" stroke="#1a1a1a" stroke-width="2.5"/><path d="M28 39h8v10h-8z" fill="${metal}" stroke="#1a1a1a" stroke-width="2.5"/><path d="M19 49h26v8H19z" fill="${rib}" stroke="#1a1a1a" stroke-width="2.5"/><path d="M14 57h36v8H14z" fill="#1a1a1a"/><text x="32" y="27" text-anchor="middle" font-size="14" font-weight="900" fill="#1a1a1a" font-family="sans-serif">${n}</text></svg>`;
  }
  // Play online (12/31): the door to Players, the list of who is online. Playing live spends no day, so it sits outside the day's choices.
  const mask = (x, flip, c) => `<g transform="translate(${x} 9)${flip ? ' scale(-1 1)' : ''}" stroke="#14171a" stroke-width="3" stroke-linejoin="round"><path d="M3 22C2 8 12 1 22 2c9 1 14 7 14 14l-2 4H10l-2 9z" fill="${c}"/><path d="M12 18h25l1 13H16c-4 0-6-7-4-13z" fill="#f2b705"/><path d="M14 31h24l3 8-9 9H21l-9-9z" fill="#14171a"/><path d="M27 38h9M26 43h7" stroke="#f4efe2" stroke-width="2"/><path d="M19 22h8" stroke="#fff" stroke-linecap="round"/></g>`;
  const ONLINE_PIC = `<svg class="onlinepic" viewBox="0 0 104 66" aria-hidden="true"><path fill="#1d5fd1" d="M0 0h58L46 66H0z"/><path fill="#e0245e" d="M58 0h46v66H46z"/><path d="M58 0L46 66" stroke="#14171a" stroke-width="4"/>${mask(5, false, '#fff')}${mask(99, true, '#fff')}</svg>`;
  const onlineBtn = () => { const n = onCount(); return `<button class="fanbtn liveplay" data-tab="play"><b>Play a live person</b><span>${canSignIn() ? '🔒 Sign in to play' : n ? '<i class="ondot"></i>' + n + ' online now' : 'See who is online'}</span></button>`; };
  function viewHQ() {
    if (ui.room === 'trophy') return viewTrophies();      // open during a tournament too: his own record hangs there
    if (ui.room === 'office' && staffOpen() && !S.tour) return viewOffice();
    const t = S.tour, tier = t ? tierOf(t) : PB.TIERS[S.unlocked];
    const next = t
      ? `<div class="eyebrow">${t.league ? (t.done ? 'League match played' : 'League match today') : t.done ? 'Tournament over' : 'Tournament in progress'}</div><h2>${t.league ? 'vs ' + esc(t.entrants[1].name) : esc(tier.name)}</h2>${t.done ? '<button class="btn go wide" data-act="finish">' + (t.side ? 'Back to the week' : 'Start the next week') + '</button><button class="btn ghost wide" data-tab="events">See the result</button>' : '<button class="btn go wide" data-tab="events">Go to your next match</button>'}`
      : lg() ? `<div class="eyebrow">Season ${lg().yr} · week ${lg().wk} of ${CAL.length} · ${DIV_NAME[lg().div]} League</div><h2>${lgKind() === 'L' ? 'League match vs ' + esc(lgRival().name) : CAL_NAME[lgKind()]}</h2><div class="muted">${['1st', '2nd', '3rd', '4th', '5th'][lgPos() - 1]} at ${lg().w}–${lg().l}. Top two go up.</div><button class="btn go wide" data-tab="events">${lgKind() === 'L' ? 'Go to the match' : 'See this week'}</button>`
      : `<div class="eyebrow">Tournament day</div><h2>${esc(tier.name)}</h2><div class="muted">${tier.size} teams · Entry ${money(feeFor(S.unlocked))} · Winner takes ${money(tier.prize)}</div><button class="btn go wide" data-tab="events">Pick a tournament</button>`;
    const trophies = S.trophies.map((n, i) => n ? `<span class="tag gold">${esc(PB.TIERS[i].name)} ×${n}</span>` : '').join('');
    const lineup = S.lineup.map((id, i) => { const p = byId(id); return `<button class="rowbtn" data-act="open-player" data-id="${p.id}"><span><span class="slot">${PB.SLOT_NAME[PB.SLOTS[i]]}</span> &nbsp;${esc(p.name)}</span><span class="tag ${p.pref === PB.SLOTS[i] ? 'you' : 'line'}">${p.pref === PB.SLOTS[i] ? 'In position' : 'Out of position'} ›</span></button>`; }).join('');
    // The HQ cards by name. The page runs in the order of the week (12/28): what the staff bring, the plan, practice,
    // then the day's result; money and the rest after. The 3D card is gone from HQ: 3D is offered at the match.
    const P = {
      news: `${stepCard1() || (S.ob || ui.tour >= 0) ? stepCard1() : (c => c ? '<div class="newsover"><div class="newsbox">' + c + '</div></div>' : '')(newsCard())}`,
      review: `${lg() && lgSpecialOpen() ? lgSpecialCard() : ''}`,
      lost: `${lostCard()}`,
      money: `${moneyCard()}`,
      books: `${booksCard()}`,
      pnl: `${pnlCard()}`,
      week: '',
      main: `${!t && weekOn() ? callsCard() : prepping() ? prepCard() : '<div class="card">' + next + '</div>'}`,
      desk: S.ob || ui.tour >= 0 || (!t && weekOn()) ? '' : staffDesk(true),
      live: S.ob || ui.tour >= 0 || (!t && weekOn()) ? '' : `<div class="liveline">${onlineBtn()}</div>`,      // the first week and tournaments have no Play an event card to hold it
      prac: `${t || weekOn() ? '' : pracCard()}`,
      three: `${S.ob || ui.tour >= 0 ? '' : '<div class="card soft"><div class="row"><div><div class="eyebrow">New · 3D</div><b>In the game</b></div><a class="btn small go" href="arena.html" style="text-decoration:none">Play</a></div></div>'}`,
      daylog: `${t || weekOn() ? '' : dayLogCard()}`,
      cup: `${S.ob || ui.tour >= 0 ? '' : newCupCard()}`,
      paper: `${S.ob || ui.tour >= 0 || (S.week || 1) < 2 ? '' : paperCard()}`,
      rank: `${S.ob || ui.tour >= 0 ? '' : rankCard()}`,
      save: `${S.ob || ui.tour >= 0 || lostCard() || deskOn ? '' : deviceCard()}`,
    };
    P.three = '';
    const order = ['cup', 'review', 'lost', 'desk', 'main', 'live', 'prac', 'daylog', 'paper', 'books', 'pnl', 'money', 'rank', 'save', 'news'];
    return deskOn ? deskHQ(P, next) : '\n      ' + order.map(k => P[k]).join('\n      ');
  }

  // Account screen (the person icon in the header): sign-in, saving, team colour, the lesson, starting over.
  function viewAccount() {
    return `<div class="row"><h2>Account</h2><button class="btn small ghost" data-tab="hq">Back to HQ</button></div>
      ${S.ob ? '' : achCard()}
      <div class="card soft"><div class="row"><div><div class="eyebrow">New · 3D</div><b>In the game</b></div><a class="btn small go" href="arena.html" style="text-decoration:none">Play</a></div></div>
      ${slotsCard()}
      ${acctCard()}
      ${signinCard()}
      ${own.rows ? '<div class="card soft"><div class="row"><div><div class="eyebrow">Owner</div><div>Who is playing, and for how long.</div></div><button class="btn small" data-tab="own">Owner\'s page</button></div></div>' : ''}
      ${saveCard()}
      ${appCard()}
      ${boxCard()}
      <button class="btn ghost small" data-act="news-all" style="align-self:center">What's new in the game</button>
      <div class="muted" style="text-align:center">Version ${esc((document.querySelector('meta[name=build]') || {}).content || '?')}</div>
      <div class="card soft"><div class="row"><div><div class="eyebrow">Privacy</div><div>Play time counting is <b>${(consent() || {}).track ? 'on' : 'off'}</b>.</div></div><div style="display:flex;gap:8px"><button class="btn small" data-act="track-toggle">Turn ${(consent() || {}).track ? 'off' : 'on'}</button><button class="btn small ghost" data-act="priv-toggle">${ui.privOpen ? 'Hide' : 'What is kept'}</button></div></div>${ui.privOpen ? PRIVACY : ''}${POLICY}</div>
      <div class="card soft"><div class="eyebrow">Team color</div><div class="swatches">${COLORS.map(c => `<button data-act="recolor" data-c="${c}" aria-pressed="${c === S.color}" aria-label="Team color ${COLOR_NAME[c]}" style="background:${c}"></button>`).join('')}</div></div>
      <div class="card soft" id="helpcard"><div class="row"><div><div class="eyebrow">Help buttons</div><div>The ? buttons are <b>${S.noHelp ? 'off' : 'on'}</b>.</div></div><button class="btn small ghost" data-act="help-toggle">Turn ${S.noHelp ? 'on' : 'off'}</button></div></div>
      <div class="card soft"><div class="row"><div><div class="eyebrow">Sound</div><div>${S.mute ? 'Off' : 'On'}</div></div><div style="display:flex;gap:8px">${S.mute ? '' : '<button class="btn small" data-act="sfx-test">Test</button>'}<button class="btn small ghost" data-act="mute">${S.mute ? 'Turn on' : 'Turn off'}</button></div></div><div class="muted">Plays when a part is fitted or something is bought. If Test is silent, turn the phone's volume up.</div></div>
      ${prepping() ? '<button class="btn ghost small" data-act="tour-start" style="align-self:center">Show the first-week lesson again</button>' : ''}`;
  }

  // Staff meeting: every hired staff member brings one idea, with a button that does it.
  function meetingIdeas() {
    if (!staffOpen()) return [];
    const skip = S.skipIdea && S.skipIdea.wk === (S.week || 1) ? S.skipIdea.k : [];
    return PB.staffMeeting(S).map((a, i) => ({ a, i })).filter(x => !skip.includes(x.a.role + '|' + x.a.text));
  }
  // The coach's office (12/30): the staff meeting as a room you walk into. One idea at a time; Not now puts it away for the week.
  function viewOffice(bare) {
    const L = meetingIdeas(), n = L.length, at = n ? Math.min(ui.ideaAt || 0, n - 1) : 0, x = L[at];
    const no = i => `<button class="btn ghost" data-act="advice-skip" data-i="${i}">Not now</button>`;
    const idea = !x ? '<div class="say">Nobody has anything for you right now.</div>' : `<div class="advice"><div class="row"><span><span class="tag you">${esc(x.a.role)}</span> <span class="who">${esc(x.a.who)}</span></span><span class="eyebrow">${at + 1} of ${n}</span></div>
      <div class="say">${esc(x.a.text)}</div>${x.a.opts ? x.a.opts.map((o, j) => `<div class="choice"><div>${esc(o.text)}</div><button class="btn small" data-act="advice" data-i="${x.i}" data-j="${j}">${esc(o.label)}</button></div>`).join('') : ''}
      <div class="yn">${!x.a.opts && x.a.act && x.a.label ? `<button class="btn go" data-act="advice" data-i="${x.i}">${esc(x.a.label)}</button>` : ''}${x.a.act || x.a.opts ? no(x.i) : ''}${n > 1 ? '<button class="btn ghost" data-act="idea-next">Next idea ›</button>' : ''}</div></div>`;
    const mood = S.moodLog ? `<div class="card soft"><div class="eyebrow">Last week in the locker room</div><div>${S.moodLog.map(m => '<b>' + esc(first(m.n)) + '</b> ' + (m.d > 0 ? '+' : '') + m.d + ' mood' + (m.unmet.length ? ' <span class="muted">(missing: ' + esc(m.unmet.join(', ').toLowerCase()) + ')</span>' : '')).join('<br>')}</div></div>` : '';
    const room = `<div class="office" data-tour="meeting"><img src="img/office.jpg" width="1480" height="710" alt="The coach at his desk, with the team field through the window">${idea}</div>${mood}`;
    return bare ? room : `<div class="roomhead"><button class="btn small ghost" data-act="room" data-k="">‹ HQ</button><h2>Coach's office</h2></div>${room}`;
  }

  // After a tournament loss: what money can buy to close the gap, with real prices and how far away each one is.
  function moneyCard() {
    const L = S.lostTo; if (!L || S.tour || (S.lossRun || 0) < 2) return '';
    const daily = S.players.reduce((s, p) => s + PB.payFor(p, S.unlocked), 0), opts = [];
    const order = ['m1', 'm2', 'm3', 'm4', 'm5'], rank = m => m ? Math.max(0, order.indexOf(m.model) + 1) : 0;
    const starters = S.lineup.map(byId), weakMk = starters.slice().sort((a, b) => rank(mkOf(a)) - rank(mkOf(b)))[0], it = PB.ITEM[order[rank(mkOf(weakMk))]];
    if (it) opts.push({ what: `${it.name} marker for ${first(weakMk.name)}`, why: itemBits(it), cost: PB.priceFor(it, S.staff.tech, sponsorDisc()), t: 'shop', sub: 'markers', go: 'Gear room' });
    const weak = starters.slice().sort((a, b) => PB.ovr(a) - PB.ovr(b))[0];
    const rec = S.players.length < PB.MAX_ROSTER ? S.market.filter(p => PB.ovr(p) > PB.ovr(weak)).sort((a, b) => PB.ovr(b) - PB.ovr(a))[0] : null;
    if (rec) opts.push({ what: `Sign ${rec.name}`, why: `Rated ${PB.ovr(rec)}. Your weakest starter, ${first(weak.name)}, is rated ${PB.ovr(weak)}`, cost: PB.recruitCost(rec), t: 'team', sub: 'recruits', go: 'Recruits' });
    if (staffOpen() && !hired('coach')) opts.push({ what: 'Hire a coach', why: 'Training days succeed more often, and he plans the week with you', cost: PB.STAFF_COST[0], t: 'team', sub: 'staff', go: 'Staff' });
    if (!opts.length) return '';
    const rows = opts.map(o => {
      const short = o.cost - S.cash, days = daily > 0 ? Math.ceil(short / daily) : 0;
      return `<div class="want"><div class="row"><b>${esc(o.what)}</b><span class="tag ${short <= 0 ? 'gold' : 'line'}">${money(o.cost)}</span></div>
        <div class="muted">${esc(o.why)}.</div>
        <div class="row"><span>${short <= 0 ? 'You can afford this now.' : `Short by <b>${money(short)}</b>: about ${days} day${days === 1 ? '' : 's'} of everyone working.`}</span><button class="btn small ${short <= 0 ? 'go' : 'ghost'}" data-act="money-go" data-t="${o.t}" data-sub="${o.sub}">${o.go}</button></div></div>`;
    }).join('');
    return `<div class="card"><div class="row"><div><div class="eyebrow">${S.lossRun} tournaments without a win</div><h2>What money can do</h2></div><button class="btn small ghost" data-act="money-hide">Hide</button></div>
      <div>${esc(L.name)} knocked you out. They are rated <b>${L.rating}</b> and you were rated <b>${L.mine}</b>. Training closes that gap one point at a time. Money closes it faster. You have <b>${money(S.cash)}</b>, and a day of everyone working brings in <b>${money(daily)}</b>.</div>
      ${rows}</div>`;
  }
  // Three plans for the week to pick from. They are not all good ideas: which one is right depends on the team's
  // health and money, and reading that is the player's job. A hired coach marks the one he would choose.
  const KEYSTAT = { F: 'spd', M: 'sta', B: 'acc' };
  function weekPlans() {
    const daily = S.players.reduce((s, p) => s + PB.payFor(p, S.unlocked), 0), all = j => { const o = {}; S.players.forEach(p => { o[p.id] = typeof j === 'function' ? j(p) : j; }); return o; };
    const stat = p => { const open = ['spd', 'acc', 'sta'].filter(k => p[k] < (capOf(p, k) || 97)).sort((a, b) => p[a] - p[b]); if (!open.length) return 'work'; const f = S.focus && S.focus[p.id]; if (f && open.includes(f)) return f; const sl = slotOf(p.id), key = sl >= 0 ? KEYSTAT[PB.SLOTS[sl]] : ''; return open.includes(key) ? key : open[0]; };   // never train a maxed stat
    const benchPay = S.players.filter(p => slotOf(p.id) < 0).reduce((s, p) => s + PB.payFor(p, S.unlocked), 0);
    const pool = [
      { k: 'work', name: 'Earn', big: '+' + moneyK(daily), small: 'a day, all work', plan: all('work') },
      { k: 'train', name: 'Train', big: '+stats', small: 'all train, no pay', plan: all(stat) },
      { k: 'split', name: 'Split', big: '+' + moneyK(benchPay), small: 'starters train', plan: all(p => slotOf(p.id) >= 0 ? stat(p) : 'work') },
      { k: 'rest', name: 'Rest', big: '+' + PB.ENERGY.rest, small: 'health, today', plan: all('rest') }
    ];
    const r = PB.rng(hashStr((S.gid || 'x') + ':' + (S.week || 1))), drop = Math.floor(r() * 3) + 1;   // Earn is always offered
    const trains = o => Object.keys(o.plan).some(id => o.plan[id] !== 'work' && o.plan[id] !== 'rest');
    const three = pool.filter((o, i) => i !== drop && !((o.k === 'train' || o.k === 'split') && (!trains(o) || openStage() < 1)));   // nothing left to train: no training plan
    let coach = '';
    if (S.staff.coach > 0) {
      const tired = S.lineup.some(id => byId(id).health < 60), poor = S.cash < PB.ITEM.m1.price;
      const want = tired ? ['rest', 'split', 'work'] : poor ? ['work', 'split'] : ['split', 'train', 'work'];
      coach = want.find(k => three.some(o => o.k === k)) || '';
    }
    return { three, coach, pool };
  }
  function planRow() {
    const { three, coach } = weekPlans();
    const on = o => S.players.every(p => (S.jobs[p.id] || 'work') === o.plan[p.id]);
    return `<div class="eyebrow">Plan for the week · pick one</div>
      <div class="planrow">${three.map(o => `<button class="planbtn" data-act="week-plan" data-k="${o.k}" aria-pressed="${on(o)}"><b>${o.name}</b><span class="pct">${o.big}</span><small>${o.small}</small>${coach === o.k ? '<span class="tag gold">Coach</span>' : ''}</button>`).join('')}</div>`;
  }
  // The next thing worth saving for: the cheapest marker body better than what the starters carry, else staff.
  function goalLine() {
    const order = ['m1', 'm2', 'm3', 'm4', 'm5'], rank = m => m ? Math.max(0, order.indexOf(m.model) + 1) : 0;
    const worst = Math.min.apply(null, S.lineup.map(id => rank(mkOf(byId(id)))));
    const it = PB.ITEM[order[worst]];
    if (!it) return '';
    const cost = PB.priceFor(it, S.staff.tech, sponsorDisc()), have = Math.min(S.cash, cost), ok = S.cash >= cost;
    return `<div class="goal"><div class="row"><span><b>Worth saving for:</b> ${esc(it.name)} marker</span><span class="tag ${ok ? 'gold' : 'line'}">${ok ? 'You can afford it' : money(S.cash) + ' of ' + money(cost)}</span></div>
      <span class="track"><span class="fill" style="width:${Math.round(have / cost * 100)}%"></span></span>
      <div class="muted">${itemBits(it)}. ${ok ? 'Buy it in the Gear room.' : 'Work days are how the team pays for it.'}</div></div>`;
  }
  /* ---- Team practice: once a week the whole team trains together. Play a drill until the lives run out; the farther you
     get the more points, with no top (12/30); or spin the wheel for fewer. Points fill each player's next +1 in that stat. The next point always
     costs more than the last, and much more once a stat is past what the team's division expects. ---- */
  const PRAC = { tg: { n: 'Snap shots', b: 'Shots', s: 'acc', title: 'Sharpshooter' }, call: { n: 'Call it out', b: 'Calls', s: 'spd', title: 'Field general' }, beat: { n: 'Rhythm run', b: 'Rhythm', s: 'sta', title: 'Iron lungs' } };
  const PRAC_CAP = [62, 68, 74, 80, 86, 92];
  // What a run is worth: 40 to start, 65 for clearing level 1, then the same again for every level after it.
  const PRAC_LV = { tg: 10, call: 14, beat: 10 }, pracBase = (k, lv) => 40 + 25 * Math.min(1, lv) + PRAC_LV[k] * Math.max(0, lv - 1);
  const pracCoach = base => Math.round(base * (1 + 0.1 * PB.eLv((S.staff && S.staff.coach) || 0)));
  const PRAC_WHEEL = [['acc', 40], ['sta', 55], ['spd', 45], ['acc', 70], ['sta', 35], ['spd', 60], ['acc', 50], ['spd', 80]];
  const STATN = { spd: 'SPD', acc: 'ACC', sta: 'STA' };
  const pracCap = () => PRAC_CAP[Math.min(PRAC_CAP.length - 1, lg() ? lg().div : S.unlocked)];
  const pracNeed = v => Math.round(30 * Math.pow(1.05, Math.max(0, v - 30))) * (v >= pracCap() ? 4 : 1);
  const pracReady = () => !!S && !S.ob && ui.tour < 0 && !S.tour && !(S.prac && S.prac.wk === (S.week || 1));
  function pracApply(stat, base) {
    const pts = pracCoach(base), ups = []; let near = null;
    S.players.forEach(p => {
      p.xp = p.xp || {}; const v0 = p[stat]; let x = (p.xp[stat] || 0) + pts;
      const need = () => Math.round(pracNeed(p[stat]) / potK(p, stat));          // near his limit, the same practice buys less
      const top = Math.min(97, capOf(p, stat) || 97);          // a drill stops at his limit, like everything else
      while (p[stat] < top && x >= need()) { x -= need(); p[stat]++; }
      p.xp[stat] = p[stat] >= top ? 0 : x;
      if (p[stat] > v0) ups.push({ n: first(p.name), a: v0, b: p[stat] });
      else if (p[stat] < top) { const left = pracNeed(p[stat]) - x; if (!near || left < near.left) near = { n: first(p.name), left }; }
    });
    if (!S.ob) S.prac = { wk: S.week || 1, stat, pts };      // the opening's two do not use up the week's practice
    return { pts, ups, near };
  }
  function pracCard() {
    if (!S || S.ob || ui.tour >= 0) return '';
    if (!pracReady()) return S.prac && S.prac.wk === (S.week || 1) ? `<div class="card soft"><div class="row"><div class="eyebrow">Team practice · done</div><span class="tag gold">+${S.prac.pts} ${STATN[S.prac.stat]}</span></div></div>` : '';
    const b = k => `<button class="planbtn" data-act="prac" data-k="${k}"><b style="font-size:14px">${PRAC[k].b}</b><small>${STATN[PRAC[k].s]}</small></button>`;
    return `<div class="card"><div class="row"><div class="eyebrow">Team practice</div><span class="tag gold">Go farther, earn more</span></div>
      <div class="planrow">${b('tg')}${b('call')}${b('beat')}</div>
      <button class="btn ghost wide" data-act="prac" data-k="spin">Spin instead · +${Math.min.apply(null, PRAC_WHEEL.map(w => w[1]))} to +${Math.max.apply(null, PRAC_WHEEL.map(w => w[1]))}</button></div>`;
  }
  let pracRun = null;
  function pracClose() { if (pracRun && pracRun.stop) pracRun.stop(); pracRun = null; const el = $('#prac'); if (el) el.remove(); }
  function pracResult(head, stat, base) {
    const r = pracApply(stat, base); save();
    const st = $('#prac-stage'); if (!st) return;
    const rows = r.ups.slice(0, 8).map(u => `<div class="row"><b>${esc(u.n)}</b><span class="tag you">${STATN[stat]} ${u.a} ▸ ${u.b}</span></div>`).join('');
    st.innerHTML = `<div class="pracres"><div class="eyebrow">${head}</div><div class="big">+${r.pts}</div><div class="eyebrow">${STATN[stat]} · whole team</div>
      <div class="praclist">${rows || (r.near ? `<div class="muted">Closest: ${esc(r.near.n)}, ${r.near.left} to go</div>` : '')}${r.ups.length > 8 ? `<div class="muted">+${r.ups.length - 8} more</div>` : ''}</div>
      <button class="btn go wide" data-act="prac-done">Done</button></div>`;
  }
  function pracOpen(k) {
    if (!(pracReady() || (S && S.ob === 'drill')) || !window.PBPractice || $('#prac')) return;
    const el = document.createElement('div'); el.id = 'prac';
    el.innerHTML = `<div class="prachead"><b>${k === 'spin' ? 'Spin' : PRAC[k].n}</b><button class="btn ghost small" data-act="prac-quit" aria-label="Close">✕</button></div><div id="prac-stage"></div>`;
    $('#app').appendChild(el);
    const st = $('#prac-stage'), o = { you: S.color, them: themColor(), mute: !!S.mute, pts: lv => pracCoach(pracBase(k, lv)) };
    if (k === 'spin') {
      const i = Math.floor(R() * PRAC_WHEEL.length), w = PRAC_WHEEL[i];
      pracRun = window.PBPractice.spin(st, PRAC_WHEEL.map(x => ({ label: STATN[x[0]] + ' ' + x[1] })), i, () => { pracRun = null; pracResult('Wheel', w[0], w[1]); }, S.color);
    } else {
      pracRun = window.PBPractice.play(k, st, o, (lv, info) => { pracRun = null;
        const n = k === 'tg' ? info.hits + ' tagged' : k === 'call' ? info.best + ' called' : info.got + ' on time';
        // Your best ever pays a part for every new level it reaches. This week's best is what the world sees.
        const score = Math.round(lv * 100), was = (S.pb || {})[k] || 0, top = score > was, up = Math.floor(score / 100) > Math.floor(was / 100), it = up ? giftPart(partTier(Math.floor(score / 100))) : null, wk = mini();
        if (top) S.pb = Object.assign({}, S.pb, { [k]: score });
        if (score > (wk[k] || 0)) S.mini = Object.assign({}, wk, { [k]: score });
        pracResult(`Level ${info.level} · ${n}<br>Score ${score} · ${top ? 'new best!' : 'best ' + was}${it ? '<br>🎁 ' + esc(it.name) + ' · in your gear bag' : ''}`, PRAC[k].s, pracBase(k, lv) * (S.ob ? 2 : 1));
        if (score >= CROWN_MIN && board.state !== 'loading') setTimeout(boardLoad, 0);      // did that run take a crown?
      });
    }
  }
  /* Team is where a day is spent (12/28, Tray: "the do is the plan"). One card: today, three picture buttons that are the
     whole team's day, and the players underneath so one of them can be set differently. The coach's word sits on the
     player it is about. No week to plan: press a button and the day is gone. */
  const DAYLONG = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  const JOBWORD = { work: 'Work', rest: 'Rest', train: 'Train', spd: 'Speed', acc: 'Accuracy', sta: 'Stamina' };
  // What a player needs today, at a glance: on the field, on the by-hand list and at the top of the Team page.
  const dayFlag = p => p.inj ? { c: 'down', t: p.inj.n + ' (' + wks(p.inj.w) + ')', pic: '🩹' } : p.health < 60 ? { c: 'down', t: 'Needs rest', pic: '😴' } : ['spd', 'acc', 'sta'].every(k => p[k] >= (capOf(p, k) || 97)) ? { c: 'full', t: 'At his best', pic: '★' } : { c: 'up', t: 'Fine', pic: '✓' };
  /* From your staff (1/1). Everything that used to be a yellow tab or a New for you button is said by the person whose job
     it is: money, sponsors and what has opened by the team manager, gear and partners by the gear specialist, and so on.
     One card a person. What needs him is on a button; a choice opens under the cards. The coach keeps his own card. */
  const DESK = { mgr: ['Team manager', '#7a4bc2', '<rect x="5" y="4" width="14" height="17" rx="2"/><path d="M9 4V2.500h6V4M8.500 10h7M8.500 14h7"/>'], tech: ['Gear specialist', '#1d6fd1', '<path d="M14.500 6.500a4.200 4.200 0 0 1 5.500-3l-3 3 .8 2.200 2.200.8 3-3a4.200 4.200 0 0 1-5.800 5.200L8.500 20.500a2.100 2.100 0 0 1-3-3L14 9a4 4 0 0 1 .5-2.500z" transform="translate(-2 0)"/>'],
    scout: ['Scout', '#0f766e', '<circle cx="7" cy="15" r="4"/><circle cx="17" cy="15" r="4"/><path d="M11 14h2M5 11.500 7 5h2.500v6M19 11.500 17 5h-2.500v6"/>'], pit: ['Pit crew', '#b45309', '<path d="M12 3c4 5 6 8 6 11a6 6 0 0 1-12 0c0-3 2-6 6-11z"/>'],
    trainer: ['Athletic trainer', '#b91c1c', '<path d="M12 5v14M5 12h14"/>'], coach: ['Coach', '#17703c', '<path d="M4 10h10a5 5 0 1 1-4.600 7H4zM14 10V6h4"/>'], team: ['Locker room', '#4b5563', '<circle cx="12" cy="8" r="4"/><path d="M4.500 21a7.500 7.500 0 0 1 15 0"/>'] };
  const OPEN_BY = { labs: 'tech', shoe: 'tech', labmask: 'tech', labmark: 'tech', labscope: 'mgr' };
  function staffNews() {
    const at = {}, put = (k, self) => (k = self || hired(k) ? k : 'mgr', at[k]) || (at[k] = { k, info: [], go: [], ask: null });
    openedNew().filter(x => !x.here()).slice(0, 4).forEach(x => { const c = put(OPEN_BY[x.k] || 'mgr'); c.go.push(x); });
    if (S.tour) return Object.values(at);
    meetingIdeas().forEach(x => { const k = x.a.role === 'Locker room' ? 'team' : Object.keys(DESK).find(q => (PB.STAFF[q] || {}).name === x.a.role) || 'mgr';
      if (k === 'coach' && S.staff.coach > 0 && prepping()) return;      // he has his own card on a day with a plan
      if (!x.a.act && !x.a.opts && !x.a.warn) return;      // nothing to decide: no card
      const c = put(k, true); if (!c.ask) c.ask = x; });
    if (S.weekPay) put('mgr').info.push('Sponsors paid ' + money(S.weekPay) + ' this week.');
    if ((S.staffUp || []).length) put('mgr').info.push('Moved up: ' + S.staffUp.join(', ') + '.');
    if ((S.fit || []).length) put('trainer').info.push('Fit again: ' + S.fit.join(', ') + '.');
    (Array.isArray(S.labDone) ? S.labDone : []).filter(x => PB.LABS[x.k]).forEach(x => { const c = put('tech'); if (!c.hot) c.hot = PB.LABS[x.k].what + ' v' + x.lv + ' is ready'; c.info.push(PB.LABS[x.k].what + ' v' + x.lv + ' is ready: ' + (LAB_GAIN[x.f] || PB.LABS[x.k].gain) + '.'); });
    if (S.labDry) { const c = put('tech'); c.hot = 'The Lab did no work'; c.info.push('The Lab did no work: not enough cash after wages.'); }
    return Object.keys(DESK).map(k => at[k]).filter(Boolean).sort((a, b) => (b.ask ? 2 : b.go.length ? 1 : 0) - (a.ask ? 2 : a.go.length ? 1 : 0));
  }
  function staffDesk(alone) {
    if (!S || S.ob || match || prepLesson()) return '';
    const said = ui.deskNote ? `<div class="dkdone" role="status">${esc(ui.deskNote)}</div>` : '', L = staffNews(); if (!L.length) return said && (alone ? `<div class="calls" id="staffdesk">${said}</div>` : `<div id="staffdesk">${said}</div>`);
    const open = L.find(c => c.k === ui.desk);
    const pic = k => `<span class="dkpic" style="background:${DESK[k][1]}"><svg aria-hidden="true" viewBox="0 0 24 24" width="28" height="28" fill="none" stroke="#fff" stroke-width="2.200" stroke-linecap="round" stroke-linejoin="round">${DESK[k][2]}</svg></span>`;
    const name = c => hired(c.k) || c.k === 'team' || c.ask ? DESK[c.k][0] : 'Front office', need = c => (c.ask ? 1 : 0) + c.go.length;
    // The few words on the card: what it is about, never the whole speech.
    const about = c => { if (c.hot) return c.hot; const a = c.ask && c.ask.a, x = a && a.act; if (!a) return c.go.length ? c.go[0].name : c.info[0];
      if (!x || x.type === 'paywage') return x ? 'A wage was missed' : a.warn ? 'A warning' : 'Has a word for you';
      return { sponsor: 'Sponsor offer', sponsorswap: 'Better sponsor offer', fit: S.bag[x.part] > 0 ? 'A part to fit' : 'Gear worth buying', gear: 'Gear worth buying', givemk: 'A marker to hand out', slot: 'A lineup change', enter: 'Events to pick from', player: first(a.who) + ' needs you' }[x.type] || (x.type === 'sign' ? 'A player to sign' : x.type === 'rest' ? first(a.who) + ' needs rest' : x.type === 'staffup' ? 'Ready to move up' : x.sub === 'recruits' ? 'A player to sign' : x.sub === 'staff' ? 'Needs better staff' : x.tab === 'lab' ? 'Research to start' : x.tab === 'events' ? 'An event to enter' : 'Has an idea'); };
    const card = c => `<button class="dk${need(c) ? ' ask' : ''}" data-act="desk" data-k="${c.k}" data-desk="${c.k}" aria-expanded="${open === c}">${pic(c.k)}<span><b>${name(c)}</b><span>${esc(about(c))}</span></span>${need(c) ? `<i aria-label="${need(c)} waiting">${need(c)}</i>` : ''}</button>`;
    const x = open && open.ask, idea = !x ? '' : `<div class="dksay">${esc(x.a.text)}</div>${x.a.opts ? x.a.opts.map((o, j) => `<div class="choice"><div>${esc(o.text)}</div><button class="btn small go" data-act="advice" data-i="${x.i}" data-j="${j}">${esc(o.label)}</button></div>`).join('') : ''}
      <div class="yn">${!x.a.opts && x.a.act && x.a.label ? `<button class="btn go" data-act="advice" data-i="${x.i}">${esc(x.a.label)}</button>` : ''}<button class="btn ghost" data-act="advice-skip" data-i="${x.i}">Not now</button></div>`;
    const panel = !open ? '' : `<div class="dkopen"><div class="row"><b>${name(open)}</b><span>${esc(x ? x.a.who : '')}</span></div>${idea}${open.go.length ? `<div class="dkgo">${open.go.map(q => `<button class="btn small" ${q.go}>${q.name} ›</button>`).join('')}</div>` : ''}${open.info.length ? `<div>${open.info.map(esc).join('<br>')}</div>` : ''}</div>`;
    const ask = L.filter(need).length, body = `<div class="callsec"><h3>From your staff</h3><span>${ask ? ask + (ask === 1 ? ' needs' : ' need') + ' you' : 'All quiet'}</span></div><div class="dkgrid">${L.map(card).join('')}</div>${said}${panel}`;
    return alone ? `<div class="calls" id="staffdesk">${body}</div>` : `<div id="staffdesk">${body}</div>`;
  }
  function coachWord(p) {
    if (!(S.staff.coach > 0)) return null;
    if (p.inj || p.health < 60) return { j: 'rest', w: 'Rest him' };
    const wants = moodOn() ? p.wants || [] : [];
    if (wants.includes('rest') && !(p.rested > 0) && S.day >= 4) return { j: 'rest', w: 'He asked for a day off' };
    if (wants.includes('improve') && !PB.wantStatus(S, p, 'improve').ok) { const k = ['spd', 'acc', 'sta'].filter(q => p[q] < 97).sort((a, b) => potK(p, b) - potK(p, a) || p[a] - p[b])[0]; if (k) return { j: k, w: 'Train ' + STAT_LONG[k].toLowerCase() }; }
    const open = ['spd', 'acc', 'sta'].filter(k => p[k] < 97 && potK(p, k) >= 0.5).sort((a, b) => potK(p, b) - potK(p, a) || p[a] - p[b]);
    if (!open.length) return { j: 'work', w: 'Near his limit' };
    const sl = slotOf(p.id), key = sl >= 0 ? KEYSTAT[PB.SLOTS[sl]] : '', k = open.includes(key) ? key : open[0];
    return { j: k, w: 'Train ' + STAT_LONG[k].toLowerCase() };
  }
  // His own cap for a stat (his call 12/30: "we need to see the ratio"). Staff lift it a little, and a player who has
  // crept past it carries it with him. Before staff open there are no caps, so there is nothing to show.
  const capOf = (p, k) => potOn() ? (pot(p), Math.max(Math.round(p[k]), Math.min(97, Math.round(PB.potCeil(p, k, S.staff))))) : null;
  const bestBar = (p, k) => { const top = capOf(p, k) || 97; return p[k] >= top ? 100 : Math.max(6, Math.min(95, Math.round((p[k] - 20) / Math.max(1, top - 20) * 100))); };
  const isMax = (p, k) => Math.round(p[k]) >= Math.min(97, capOf(p, k) || 97);      // gold on the Team list, so he can scan for it (his ask 1/1/27: colour only, no word)
  const statOf = (p, k) => { const c = capOf(p, k), n = Math.round(p[k]); return c ? `<span class="rat">${n}<em>/${c}</em></span>` : n; };
  const setJob = (p, j) => { const was = S.jobs[p.id] || 'work'; if (j === 'rest' && was !== 'rest') S.jobBack[p.id] = was; S.jobs[p.id] = j; };
  const needsRest = p => dayFlag(p).c === 'down' && S.jobs[p.id] !== 'rest';
  const flagChip = (p, cls, word) => { const f = dayFlag(p); return `<button class="chip ${cls != null ? cls : f.c === 'down' ? 'down' : ''} flagbtn" data-act="day-pick" data-id="${p.id}">${esc(first(p.name))} · ${word || f.pic + ' ' + f.t}</button>`; };
  // HQ is where you work from (12/30): every choice waiting on you, in one place, and gone once it is made.
  // The team's day, the staff's ideas and the weekly fan event. Adverts and faces run by themselves, so they stay off it.
  function callsCard() {
    const sat = !prepping(), left = PB.PREP_DAYS + 1 - S.day, L = lg(), rest = sat ? 0 : S.players.filter(needsRest).length, ideas = meetingIdeas().filter(x => x.a.act || x.a.opts).length;
    const fanFree = fansOn() && FANEV.some(e => !fanEvWhy(e)), fanDone = S.fanEvWk === (S.week || 0);
    const end = L ? (lgKind() === 'L' ? 'vs ' + esc(lgRival().name) : esc(CAL_NAME[lgKind()])) : 'Tournament day';
    // Two groups (12/30: "make it clear of the options you have to spend the day"): what is free, then what uses the day. Every card that uses days says how many.
    const card = (k, pic, name, say, btn, lock, uses) => !deskOn && !lock && (k === 'fans' || k === 'event') && ui.fold !== k ? `<button class="callbar" data-act="fold" data-k="${k}" aria-expanded="false"><img src="img/hq-${pic}.jpg" alt=""><span><b>${name}</b><span>${say}${uses ? ' · ' + uses.toLowerCase() : ''}</span></span><i aria-hidden="true">+</i></button>` : `<div class="call${lock ? ' locked' : ''}" data-call="${k}"><div class="callpic"><img src="img/hq-${pic}.jpg" alt="">${uses && !lock ? `<span class="tag gold">${uses}</span>` : ''}</div><div class="callin"><div><h3>${name}</h3><div>${say}</div></div>${lock ? `<div class="calllock">${LOCK_SVG}</div>` : btn}</div></div>`;
    const staff = staffOpen(), fans = fansOn(), rung = k => { const w = LADDER.find(r => r.k === k).when; return w; };
    const fanDo = `<div class="dayquick">${FANEV.map(e => { const why = fanEvWhy(e); return `<button class="fanbtn" data-act="fanev" data-k="${e.k}" ${why ? 'disabled' : ''}><b>${e.n}</b><span>${why || '+' + fanEvFans(e) + ' fans' + (fanEvCost(e) ? ' · ' + money(fanEvCost(e)) : '')}</span></button>`; }).join('')}</div>`;
    // Choosing is doing (12/30): a tap on Coach, Train, Work or Rest plays the day. Tired players he has rested stay resting.
    // Picks made one by one on Team are played with My picks. Train is the last stat he picked for each player.
    const job = p => S.jobs[p.id] || 'work', every = f => S.players.every(p => f(job(p))), lock = openStage() < 1;
    const payAll = S.players.reduce((a, p) => a + (job(p) === 'rest' && dayFlag(p).c === 'down' ? 0 : PB.payFor(p, S.unlocked)), 0);
    const pay = S.players.filter(p => job(p) === 'work').reduce((a, p) => a + PB.payFor(p, S.unlocked), 0), nr = S.players.filter(p => job(p) === 'rest').length, nt = S.players.filter(p => job(p) !== 'rest' && job(p) !== 'work').length;
    const plan = [pay ? '+' + money(pay) : '', nt ? nt + ' train' : '', nr ? nr + ' rest' : ''].filter(Boolean).join(' · '), mixed = !every(j => j === 'work') && !every(j => j === 'rest') && !every(j => j !== 'work' && j !== 'rest');
    const quick = [['train', 'Train', 'last picks'], ['work', 'Work', '+' + money(payAll)], ['rest', 'Rest', '+' + PB.ENERGY.rest + ' health']];
    const mini = !lock && pracReady() ? `<div class="mini"><span>Train with a mini-game · bonus</span><div class="quickrow">${['tg', 'call', 'beat'].map(k => `<button class="tall" data-act="day-mini" data-go="${k}">${PRAC[k].b}<small>${STAT_LONG[PRAC[k].s]}</small></button>`).join('')}</div></div>` : '';
    const dayDo = `<div class="dayquick">${rest && !(S.staff.coach > 0) ? `<button class="tall resttired" data-act="day-rest">Rest ${rest === 1 ? esc(first(S.players.find(needsRest).name)) : 'the ' + rest + ' tired ones'} first<small>free</small></button>` : ''}<div class="quickgrid">${quick.map(([k, l, sub]) => `<button class="tall" data-act="day-go" data-k="${k}"${lock && (k === 'coach' || k === 'train') ? ' disabled' : ''}>${l}<small>${sub}</small></button>`).join('')}</div>${mixed ? `<button class="tall picks" data-act="runday">My picks<small>${plan}</small></button>` : ''}${mini}<button class="bylink" data-tab="team">Player by player ›</button></div>`;
    // What there is to play in the days left, the biggest prize first. Entering is done on Events, where the division is picked.
    const evs = sat ? [] : TSTEPS.filter(x => !stepWhy(x)).map(x => ({ n: x.name, d: x.days, w: stepPrize(x) }))
      .concat(PB.TIERS.map((x, i) => sideOpen(i) && (i === 0 || majorOpen(i)) && DAY_COST[i] <= daysLeft() ? { n: x.name, d: DAY_COST[i], w: sidePrize(i, evN()) } : null).filter(Boolean)).sort((a, b) => b.w - a.w)
      .concat(openStage() < 3 ? [] : !hostWhy() ? [{ n: 'Host your own', d: HOST_DAYS }] : [{ n: 'Challenge a team', d: CHAL_DAYS }]).slice(0, 3);   // the three highest he can enter (12/30)
    const dn = n => n + ' day' + (n === 1 ? '' : 's');
    const evDo = `<div class="dayquick">${evs.map(x => `<button class="fanbtn" data-tab="events"><b>${esc(x.n)}</b><span>${dn(x.d)}${x.w ? ' · win ' + money(x.w) : ''}</span></button>`).join('')}${onlineBtn()}<button class="bylink" data-tab="events">All events ›</button></div>`;
    // One coach (12/30): his plan for the day and the staff's ideas are the same card.
    const coached = S.staff.coach > 0 && !sat && !lock, cw = coached ? S.players.map(p => ({ p, c: coachWord(p) })) : [], who = f => cw.filter(x => x.c && f(x.c.j)).map(x => esc(first(x.p.name)));
    const say = [['rest', who(j => j === 'rest')], ['train', who(j => j !== 'rest' && j !== 'work')], ['work', who(j => j === 'work')]].filter(x => x[1].length)
      .map(([k, n], i, all) => `${k === 'rest' ? 'Rest' : k === 'train' ? 'Train' : 'Send'} ${n.length === S.players.length ? 'everyone' : n.length <= 2 ? n.join(' and ') : (i && i === all.length - 1 ? 'the other ' : '') + n.length}${k === 'work' ? ' to work' : ''}`).join(', ').replace(/, (\w)/g, (m, c) => ', ' + c.toLowerCase());
    const coachIdea = meetingIdeas().some(x => x.a.role === 'Coach' && x.a.act && x.a.act.type === 'slot');
    const walk = `<button class="btn ${coached ? 'ghost' : ideas ? 'go' : 'ghost'}" data-act="room" data-k="office">Walk in<small>${coachIdea ? 'lineup change · free' : ideas ? ideas + ' idea' + (ideas === 1 ? '' : 's') + ' · free' : 'nothing new'}</small></button>`;
    // The space beside the coach: what yesterday did, or on a fresh week, who does what in his plan.
    const names = f => cw.filter(x => x.c && x.c.j === f).map(x => esc(first(x.p.name))).join(', ');
    const planList = coached ? `<div class="recap"><b class="rh">His plan</b>${[['rest', 'Rest'], ['spd', 'Speed'], ['acc', 'Accuracy'], ['sta', 'Stamina'], ['work', 'Work']].map(([k, l]) => names(k) ? `<span><b>${l}</b> ${names(k)}</span>` : '').join('')}</div>` : '';
    const side = dayLogCard(true) || (deskOn ? planList : '');
    const free = staff && !coached ? (side && !sat ? `<div class="toprow">${side}</div>` : '') : `<div class="toprow${side ? ' two' : ''}"><div class="coachcard${staff ? '' : ' locked'}" data-call="staff"><img src="img/hq-coach.jpg" alt=""><div><h3>${coached ? 'Coach' : 'Staff meeting'}</h3><div class="csay">${!staff ? rung('t3') : coached ? `“${say}.”` : ideas ? `${ideas} idea${ideas === 1 ? '' : 's'} for you` : 'Nothing new today'}</div>
      ${staff ? `<div class="cbtns">${coached ? '<button class="btn go" data-act="day-go" data-k="coach">Follow his plan<small>uses 1 day</small></button>' : ''}${walk}</div>` : ''}</div>${staff ? '' : `<span class="calllock">${LOCK_SVG}</span>`}</div>${side}</div>`;
    const day = DAYLONG[S.day - 1];
    return `<div class="calls" id="todayhq"><div class="callhead"><div><h2>${sat ? 'Game day' : 'Today is ' + day}</h2><div>${sat ? 'Saturday · ' + end : left + ' day' + (left === 1 ? '' : 's') + ' to game day · ' + end}</div></div></div>
      ${sat ? '' : free + staffDesk()}
      ${sat ? `<div class="callgrid one">${card('play', 'cup', 'Play', L && lgKind() === 'L' ? end : 'Pick your event', '<button class="btn go" data-tab="events">' + (L && lgKind() === 'L' ? 'Go to the match' : 'See the events') + '</button>' + onlineBtn())}</div>${staff ? '' : free}${staffDesk()}`
        : `<div class="callsec"><h3>${coached ? 'Or your way' : 'Spend ' + day}</h3><span>Pick one</span></div><div class="callgrid${fans && !fanFree ? ' two' : ''}">${card('team', 'field', 'Team day', rest ? `<b>${rest} player${rest === 1 ? ' needs' : 's need'} rest</b>` : 'Tap one and the day is played', dayDo, false, 'Uses 1 day')}
        ${fans && !fanFree ? '' : card('fans', 'fans', 'Fan event', !fans ? rung('fans') : fanDone ? 'Done for this week' : fanFree ? 'Once a week' : 'Not today', fanFree ? fanDo : '<button class="btn ghost" disabled>' + (fanDone ? 'Done' : 'Not today') + '</button>', !fans, 'Uses 1 day')}
        ${card('event', 'cup', 'Play an event', evs.length ? 'Win prize money' : 'Play somebody online', evDo, false, 'Uses ' + ([...new Set(evs.map(x => x.d))].sort().filter((x, i, a) => i === 0 || i === a.length - 1).join('–') || '1') + (evs.some(x => x.d > 1) || !evs.length ? ' days' : ' day'))}</div>`}</div>`;
  }
  function teamDay() {
    if (S.ob) return '';
    // One list, in one place, every day of the week (his call 12/31). When there is no day to spend it is the same list, to read only.
    const on = weekOn() && !S.tour && prepping(), L = lg(), wk = L ? L.wk : (S.week || 1), end = L ? (lgKind() === 'L' ? 'League match vs ' + esc(lgRival().name) : CAL_NAME[lgKind()]) : 'Tournament day';
    const left = PB.PREP_DAYS + 1 - S.day, lock = openStage() < 1, hasCoach = S.staff.coach > 0;
    const job = p => S.jobs[p.id] || 'work';
    const row = p => { const f = dayFlag(p), cw = on ? coachWord(p) : null, j = on ? job(p) : '';
      const cell = (k, v, say, bar, cls, off) => `<button class="tcell${cw && cw.j === k ? ' coach' : ''}${cls ? ' ' + cls : ''}" data-act="job" data-id="${p.id}" data-j="${k}" aria-pressed="${j === k}" aria-label="${esc(first(p.name))}: ${say}"${off || !on ? ' disabled' : ''}>${v}${bar == null ? '' : `<i><u style="width:${bar}%"></u></i>`}</button>`;
      return `<div class="trow${ui.sqSel === p.id ? ' on' : ''}"><button class="tname" data-act="open-player" data-id="${p.id}"><b class="nm"><span>${starName(p)}</span><i class="ag" aria-label="age ${ageOf(p)}">${ageOf(p)}</i></b><small>${p.inj ? '🩹 hurt' : PB.SLOT_NAME[p.pref]}${moodOn() ? ' ' + moodFace(p, 15) : ''}</small>${spotNote(p)}</button>${cell('work', fitNum(moneyK(PB.payFor(p, S.unlocked))), 'work')}${['spd', 'acc', 'sta'].map(k => cell(k, statOf(p, k), 'train ' + STAT_LONG[k].toLowerCase() + ', now ' + Math.round(p[k]) + (capOf(p, k) ? ' of ' + capOf(p, k) : '') + (isMax(p, k) ? ', at his limit' : ''), bestBar(p, k), isMax(p, k) ? 'max' : '', lock || p[k] >= 97)).join('')}${cell('rest', Math.round(p.health), 'rest, health ' + Math.round(p.health), Math.round(p.health), 'hp' + (f.c === 'down' ? ' low' : ''))}</div>`; };
    const all = (k, name, off) => `<button class="tall${k === 'coach' ? ' gold' : ''}" data-act="day-all" data-k="${k}"${off || !on ? ' disabled' : ''}>${off ? '🔒 ' : ''}${name}</button>`;
    const pay = S.players.filter(p => job(p) === 'work').reduce((a, p) => a + PB.payFor(p, S.unlocked), 0), nr = S.players.filter(p => job(p) === 'rest').length, nt = S.players.filter(p => job(p) !== 'rest' && job(p) !== 'work').length;
    const sum = [pay ? '+' + money(pay) : '', nt ? nt + ' train' : '', nr ? nr + ' rest' : ''].filter(Boolean).join(' · ');
    const drill = on && nt && pracReady() ? (ui.dayTrain ? `<div class="planrow">${['tg', 'call', 'beat'].map(k => `<button class="planbtn" data-act="day-drill" data-go="${k}"><b style="font-size:14px">${PRAC[k].b}</b><small>play the drill</small></button>`).join('')}</div>` : `<button class="btn ghost wide" data-act="drill-open">Run it with a drill · bonus</button>`) : '';
    const head = on ? `<div class="row"><div><div class="eyebrow">Week ${wk} · ${left} day${left === 1 ? '' : 's'} left</div><h2>Today is ${DAYLONG[S.day - 1]}</h2></div><span class="tag gold">Sat · ${end}</span></div>`
      : `<div class="row"><div><div class="eyebrow">Week ${wk}</div><h2>${S.tour ? esc(S.tour.league ? 'League match' : tierOf(S.tour).name) : prepping() ? 'Your team' : 'Today is Saturday'}</h2></div>${S.tour || prepping() ? '' : `<span class="tag gold">${end}</span>`}</div>`;
    const foot = on ? `<button class="btn go wide trun" data-act="runday">Run ${DAYLONG[S.day - 1]}<small>${sum}</small></button>${drill}<button class="bylink skipweek" data-act="runweek">Skip to Saturday · ${left} day${left === 1 ? '' : 's'} as set</button>` : S.tour || !prepping() ? `<button class="btn go wide trun" data-tab="events">${S.tour ? 'Go to the match' : L && lgKind() === 'L' ? 'Go to the match' : 'See the events'}<small>Work and training start again Monday</small></button>` : '';
    return `<div class="card" id="teamday">${head}
      <div class="tallrow"><span>Everyone:</span>${hasCoach ? all('coach', 'Coach', lock) : ''}${all('train', 'Train', lock)}${all('work', 'Work')}${all('rest', 'Rest')}</div>
      ${sizeSeg('onlist')}
      <div class="tgrid"><div class="trow thead"><span>Player, age</span><span>Work</span><span>Speed</span><span>Acc</span><span>Stam</span><span>Rest</span></div>${bySpot(row)}</div>
      <div class="tkey"><b class="st">★</b>Starts in ${sqN()} v ${sqN()}</div>
      ${lock ? '<div class="muted">🔒 Win your first match to open training.</div>' : hasCoach && on ? '<div class="tkey"><i></i>What the coach would do</div>' : ''}
      ${foot}</div>${on ? dayLogCard() : ''}`;
  }
  // Set everyone at once. Nothing runs until he taps Run, so a mistake costs nothing.
  function dayAll(k) {
    if (!prepping() || (openStage() < 1 && (k === 'train' || k === 'coach'))) return;
    const o = weekPlans().pool.find(x => x.k === k);
    S.players.forEach(p => { const c = k === 'coach' && coachWord(p), j = k === 'coach' ? c && c.j : o && o.plan[p.id]; if (j) setJob(p, j); });
  }
  // From HQ: set everyone and play the day in one tap. A tired player he has already rested is left resting.
  function dayGo(k, drill) {
    if (!prepping() || (openStage() < 1 && (k === 'train' || k === 'coach')) || (drill && !pracReady())) return;
    const keep = S.players.filter(p => S.jobs[p.id] === 'rest' && dayFlag(p).c === 'down');
    dayAll(k); keep.forEach(p => { S.jobs[p.id] = 'rest'; });
    runDays(1); ui.dayTrain = false; save(); render(); $('#view').scrollTop = 0;
    if (drill) pracOpen(drill);
  }
  function dayDrill(go) {
    if (!prepping() || !pracReady()) return;
    runDays(1); ui.dayTrain = false; save(); render(); pracOpen(go); return true;
  }
  function prepCard() {
    const left = PB.PREP_DAYS + 1 - S.day;
    // Fewer clicks (12/28): a player who is fine and on the plan is folded away; the ones who need a decision are shown.
    // The first week and the lesson show everyone, so the buttons the lesson points at are on the page.
    const row = p => { const sl = slotOf(p.id);
      return `<div class="job"><div class="row"><button class="namebtn" data-act="open-player" data-id="${p.id}">${esc(p.name)} ›</button><span class="muted">${sl >= 0 ? PB.SLOT_NAME[PB.SLOTS[sl]] : 'Bench'} · ${esc(p.job.n)}</span></div>${meters(p)}${flag(p)}${jobSeg(p)}</div>`; };
    const all = (S.week || 1) < 2 || ui.tour >= 0 || !!ui.prepAll, need = S.players.filter(p => all || flag(p)), fine = S.players.filter(p => !need.includes(p));
    const rows = need.map(row).join('') + (fine.length ? `<details class="restrows"${ui.prepOpen ? ' open' : ''}><summary>${need.length ? 'Everyone else' : 'Everyone'} is fine · ${fine.length} on the plan</summary>${fine.map(row).join('')}</details>` : '');
    return `<div class="card" data-tour="prep">
      <div class="row"><div><div class="eyebrow">Prep week</div><h2>Day ${S.day} of ${PB.PREP_DAYS}</h2></div><span class="tag gold">${left} day${left === 1 ? '' : 's'} to ${lg() ? (lgKind() === 'L' ? 'the league match' : lgKind() === 'G' ? 'finals day' : 'the weekend') : openStage() < 3 ? 'match day' : 'the tournament'}</span></div>
      ${all ? '<div class="muted">Pick a plan, then run the day.</div>' : ''}
      ${planRow()}
      ${(S.week || 1) > 1 ? goalLine() : ''}
      ${rows}
      <button class="btn go wide" data-act="runday">Run day ${S.day}</button>
      ${left > 1 ? `<button class="btn ghost wide" data-act="runweek">Run all ${left} days like this</button>` : ''}</div>`;
  }
  function dayLogCard(small) {
    const L = S.dayLog; if (!L) return '';
    // Fewer words (12/28): one total for the money, then only what changed, grouped. No line per player.
    const names = f => L.rows.filter(f).map(r => esc(first(r.n))).join(', ');
    const cash = L.rows.reduce((t, r) => t + (r.cash || 0), 0), out = [];
    if (cash) out.push('Earned <b>' + money(cash) + '</b>');
    ['spd', 'acc', 'sta'].forEach(k => { const w = L.rows.filter(r => r[k]).map(r => esc(first(r.n)) + ' +' + r[k]).join(', '); if (w) out.push('<b>' + STAT_LONG[k] + '</b> ' + w); });
    if (names(r => r.raise)) out.push('<b>Raise</b> ' + names(r => r.raise));
    if (names(r => r.rest)) out.push('<b>Rested</b> ' + names(r => r.rest));
    if (names(r => r.miss && !r.top)) out.push('<b>No gain yet</b> ' + names(r => r.miss && !r.top));
    const top = L.rows.filter(r => r.top).map(r => esc(first(r.n)) + ' (' + r.top + ')').join(', ');
    if (top) out.push('<b>' + (S.staff.coach > 0 ? 'Coach: near his limit' : 'Near his limit') + '</b> ' + top);
    const when = esc(L.label.replace(/^Day (\d)$/, (m, n) => DAYLONG[n - 1] || m));
    if (small) return `<div class="recap" data-tour="daylog"><b class="rh">${when}</b>${(L.note ? [esc(L.note)] : []).concat(out).map(x => `<span>${x}</span>`).join('')}</div>`;   // HQ: beside the coach, never a card of its own (12/30: "too much dead prime space")
    return `<div class="card soft" data-tour="daylog"><div class="eyebrow">${esc(L.label.replace(/^Day (\d)$/, (m, n) => DAYLONG[n - 1] || m))}</div>${L.note ? `<div><b>${esc(L.note)}</b></div>` : ''}${out.map(x => '<div>' + x + '</div>').join('')}</div>`;
  }
  function runDays(n) {
    if (!prepping()) return;
    if (ui.tour >= 0) { ui.tour = -1; S.tut = true; }      // running a day is the end of the first-week lesson
    const from = S.day, rows = {};
    for (let d = 0; d < n && S.day <= PB.PREP_DAYS; d++) {
      S.players.forEach(p => {
        if (cxRest()) p.health = Math.min(100, p.health + cxRest());
        const r = rows[p.id] || (rows[p.id] = { n: p.name, cash: 0, spd: 0, acc: 0, sta: 0, miss: 0, raise: 0, rest: 0 });
        let j = S.jobs[p.id] || 'work'; if (p[j] >= 97) j = S.jobs[p.id] = 'work';      // nothing left to train there: back to work, not a wasted day
        if (j === 'rest') { p.health = Math.min(100, p.health + PB.ENERGY.rest); p.rested = (p.rested || 0) + 1; r.rest++; if (p.inj) p.inj.r = (p.inj.r || 0) + 1; S.jobs[p.id] = S.jobBack[p.id] || 'work'; return; }
        if (j === 'work') {
          const pay = PB.payFor(p, S.unlocked); S.cash += pay; r.cash += pay; p.job.d++; tally('work', pay); book('in', 'Day jobs', p.name, pay);
          p.health = Math.max(0, p.health + PB.energyCost(p, 'work'));
          if (p.job.dip > 0) p.job.dip--;
          if (p.job.d % PB.RAISE_EVERY === 0 && p.job.r < PB.AUTO_RAISES) { p.job.r++; r.raise++; }   // only the first two come from just turning up
          return;
        }
        p.health = Math.max(0, p.health + PB.energyCost(p, 'train')); p.trn = (p.trn || 0) + 1;
        if (p[j] < 97 && R() < trainOdds(p, j)) { p[j]++; r[j]++; } else { r.miss++; if (potK(p, j) <= 0.34) r.top = STAT_LONG[j]; }
      });
      S.day++;
    }
    if (S.day > from) agentDay();
    const to = S.day - 1;
    S.dayLog = { label: from === to ? 'Day ' + from : 'Days ' + from + '–' + to, rows: S.players.map(p => rows[p.id]) };
  }

  // Career numbers, kept from every real match he has played.
  const car = p => Object.assign({ m: 0, w: 0, pts: 0, tags: 0, outs: 0, surv: 0, t: 0, tw: 0 }, p.car || {});
  const ratioOf = c => c.outs ? c.tags / c.outs : c.tags;
  function playerCard(p, role) {
    const c = car(p);
    if (!c.pts) return `<div class="bcard"><div class="bhead"><span>Player card</span><span>${esc(S.name)}</span></div><div class="muted" style="padding:10px 12px">No matches yet.</div></div>`;
    const cell = (k, v) => `<div class="cell"><span>${k}</span><b>${v}</b></div>`;
    const played = S.players.filter(q => car(q).pts > 0), avg = played.reduce((s, q) => s + car(q).tags, 0) / Math.max(1, played.reduce((s, q) => s + car(q).outs, 0));
    const r = ratioOf(c), rank = played.slice().sort((a, b) => ratioOf(car(b)) - ratioOf(car(a))).indexOf(p) + 1;
    const verdict = played.length < 2 ? '' : r >= avg * 1.15 ? 'Pulling more than his weight.' : r <= avg * 0.85 ? 'Behind the rest of the team.' : 'Right around the team average.';
    return `<div class="bcard"><div class="bhead"><span>Player card</span><span>${esc(S.name)}</span></div>
      <div class="statgrid" style="grid-template-columns:repeat(4,1fr);padding:10px 12px 0">${cell('Matches', c.m)}${cell('Wins', c.w)}${cell('Tags', c.tags)}${cell('Tagged out', c.outs)}${cell('Tag ratio', r.toFixed(2))}${cell('Survived', Math.round(c.surv / c.pts * 100) + '%')}${cell('Events', c.t)}${cell('Titles', c.tw)}</div>
      ${c.mvp ? `<div class="bmvp"><b>★ MVP ${c.mvp === 1 ? 'once' : c.mvp + ' times'}</b> ${Object.keys(c.mv || {}).map(k => esc(k) + (c.mv[k] > 1 ? ' ×' + c.mv[k] : '')).join(' · ')}</div>` : ''}
      <div class="muted" style="padding:8px 12px 10px"><b>Tag ratio</b>: players he tagged for each time he was tagged out. ${played.length > 1 ? `#${rank} of ${played.length} on the team. ${verdict} ` : ''}Fronts get tagged out more than Backs.</div></div>`;
  }
  function pRow(p) {
    const sl = slotOf(p.id), role = sl >= 0 ? PB.SLOTS[sl] : null, m = mkOf(p), eff = PB.effective(p, role, S.gear, m, S.staff.tech);
    return `<button class="card pcard" data-act="open-player" data-id="${p.id}">
      <span class="row"><span><span class="slot">${role ? PB.SLOT_NAME[role] : (S.lineup5 && S.lineup5.includes(p.id) && S.players.length >= 5 ? 'Bench · 5-player ' + PB.SLOT_NAME[PB.rolesFor(5)[S.lineup5.indexOf(p.id)]] : 'Bench')}</span><br><span class="pname">${esc(p.name)}</span></span><span class="ovr">${PB.rating([eff])}</span></span>
      <span class="row"><span class="muted">${STAT.spd} ${eff.spd} · ${STAT.acc} ${eff.acc} · ${STAT.sta} ${eff.sta}</span><span class="muted">${m ? esc(PB.ITEM[m.model].name) : 'Rental'} ›</span></span>
      ${car(p).pts ? `<span class="muted">${car(p).m} matches · ${car(p).tags} tags · tagged out ${car(p).outs} · ratio <b>${ratioOf(car(p)).toFixed(2)}</b></span>` : ''}
      ${meters(p)}</button>`;
  }

  // The 5-player lineup lives on the Team screen once there are five players: tap a spot, then tap who plays it.
  function fiveCard() {
    const L = five();
    if (!L) return `<div class="card soft"><div class="eyebrow">5-player lineup</div><div class="muted">Sign ${5 - S.players.length} more player${5 - S.players.length === 1 ? '' : 's'} to enter 5-player tournaments.</div></div>`;
    const roles = PB.rolesFor(5), sel = ui.pick5;
    const rows = L.map((id, i) => `<button class="rowbtn" data-act="five-pick" data-i="${i}" aria-pressed="${sel === i}"><span><span class="slot">${PB.SLOT_NAME[roles[i]]}</span> &nbsp;${esc(byId(id).name)}</span><span class="tag ${byId(id).pref === roles[i] ? 'you' : 'line'}">${sel === i ? 'Pick below' : 'Change ›'}</span></button>`).join('');
    const pick = sel != null && sel >= 0 ? `<div class="pick"><div class="eyebrow">Who plays ${PB.SLOT_NAME[roles[sel]]}?</div>${S.players.filter(p => p.id !== L[sel]).map(p => `<button data-act="five-set" data-id="${p.id}"><span><b>${esc(p.name)}</b><br><span class="muted">Best at ${PB.SLOT_NAME[p.pref]} · rated ${PB.ovr(p)}</span></span><span class="muted">${L.includes(p.id) ? 'swap spots' : 'off the bench'}</span></button>`).join('')}</div>` : '';
    return `<div class="card"><div class="row"><div><div class="eyebrow">5-player lineup</div><h3>Rating ${teamRating(5)}</h3></div></div>${rows}${pick}</div>`;
  }
  // A player's look: his own choice once it has been set (p.look), otherwise worked out from his id and name as before.
  const SKINS = ['#f6d3b3', '#eabf95', '#d29c6c', '#b07a4c', '#8a5a36', '#5f3d24'], HAIRS = ['#1b1b1b', '#3a2718', '#6b4423', '#a4672b', '#d9b25f', '#8c8c8c', '#b23a2e'], HAIR_STYLES = 5;
  function lookOf(p) {
    if (p.look) return p.look;
    const h = hashStr('look:' + (S.gid || '') + ':' + p.id + ':' + p.name);
    return { sk: h % SKINS.length, hc: (h >>> 4) % HAIRS.length, st: ((h >>> 13) ^ (h >>> 3) ^ p.id) % HAIR_STYLES };
  }
  // Every name on a team and in its recruit lists is one of a kind. A clash gets a fresh name; the look he had is kept.
  const sameName = (a, b) => String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
  function uniqueNames(list, others) {
    const taken = (others || []).map(x => x.name);
    (list || []).forEach(q => { let n = 0; while (taken.some(t => sameName(t, q.name)) && n++ < 40) { if (S && !q.look) q.look = lookOf(q); q.name = PB.genPlayer(R, 40, 0).name; } taken.push(q.name); });
  }
  // Name and look, on his own card: he is yours to play, so he is yours to name.
  function lookCard(p) {
    if (ui.lookId !== p.id) return `<button class="btn small ghost" data-act="look-open" data-id="${p.id}" style="align-self:flex-start">Change name and look</button>`;
    const L = lookOf(p), sw = (k, arr, cur) => `<div class="swatches">${arr.map((c, i) => `<button data-act="look-set" data-id="${p.id}" data-k="${k}" data-i="${i}" aria-pressed="${cur === i}" aria-label="${k === 'sk' ? 'Skin' : 'Hair colour'} ${i + 1}" style="background:${c}"></button>`).join('')}</div>`;
    return `<div class="card" id="lookcard"><div class="row"><div class="eyebrow">Name and look</div><button class="btn small ghost" data-act="look-open" data-id="0">Done</button></div>
      <div style="display:flex;gap:12px;align-items:center"><div style="width:96px;flex:none">${figDrawn(p, 96)}</div><div style="flex:1;min-width:0"><div class="shoerow"><label for="p-name">Name<input type="text" id="p-name" maxlength="18" value="${esc(p.name)}" autocomplete="off"></label><button class="btn small" data-act="look-name" data-id="${p.id}">Save</button></div>${ui.lookErr ? '<div style="color:var(--bad)">' + esc(ui.lookErr) + '</div>' : ''}</div></div>
      <div class="eyebrow">Skin</div>${sw('sk', SKINS, L.sk)}<div class="eyebrow">Hair</div>${sw('hc', HAIRS, L.hc)}
      <div class="seg" style="grid-template-columns:repeat(${HAIR_STYLES},1fr)">${Array.from({ length: HAIR_STYLES }, (_, i) => `<button data-act="look-set" data-id="${p.id}" data-k="st" data-i="${i}" aria-pressed="${L.st === i}">Cut ${i + 1}</button>`).join('')}</div></div>`;
  }
  /* ---------- The squad on the field: every player drawn as a person, standing in his spot with his marker ---------- */
  // His look comes from his id, so he looks the same every time. The marker in his hands follows what he carries.
  function figure(p, w, field) {
    const h = Math.round(w * 92 / 60), sig = figSig(p) + (field ? 'f' : ''), url = fig3.pics.get(sig);
    if (url && field) return `<span class="figf" style="width:${w}px;height:${h}px"><img src="${url}" alt="" draggable="false"></span>`;
    if (url) return `<img class="fig3" src="${url}" width="${w}" height="${h}" alt="" draggable="false">`;
    if (fig3.bad || !window.WebGLRenderingContext) return figDrawn(p, w);
    return `<span class="fig3" data-fig="${p.id}" data-w="${w}"${field ? ' data-f="1"' : ''} style="width:${w}px;height:${h}px"></span>`;
  }
  /* His picture is the player from the 3D match (figure3d.js) in the team's uniform, with his own name and number. Each
     one is photographed once, kept until something he wears changes, and the 3D is put away again. A device that cannot
     do 3D keeps the drawing. A mask hides the face, so skin and hair show only where he picks them. */
  const fig3 = { pics: new Map(), mod: null, busy: false, bad: false, r: null, raf: 0, off: 0 };
  const FIG_METAL = ['#8d979f', '#aab1b8', '#c9ced3', '#59626b', '#2b3036', '#e7c14b'];       // by how good his marker is
  const figSig = p => JSON.stringify([PB.kitOf(S), S.name, p.num || 0, lastName(p.name), PB.gunTier(mkOf(p))]);
  const figWho = id => S.players.concat(S.retired || []).find(p => String(p.id) === id);
  function fig3Start() {
    const T = fig3.mod.T;
    if (!fig3.r) {
      const r = fig3.r = new T.WebGLRenderer({ antialias: true, alpha: true, preserveDrawingBuffer: true }); r.setPixelRatio(1); r.setClearColor(0x000000, 0); r.shadowMap.enabled = true; r.shadowMap.type = T.PCFSoftShadowMap;
      const sc = fig3.scene = new T.Scene(); sc.add(new T.HemisphereLight(0xffffff, 0x6a7a70, 2.4));
      const key = new T.DirectionalLight(0xfff4dc, 2.7); key.position.set(3, 5, -5); sc.add(key); const rim = new T.DirectionalLight(0xffffff, 1.6); rim.position.set(-4, 4, 4); sc.add(rim);
      const c = fig3.cam = new T.PerspectiveCamera(20.5, 300 / 460, 0.1, 30); c.position.set(-0.06, 1.2, -5.35); c.lookAt(-0.06, 0.9, 0);
      // The same man from the field's own camera and in its own sun: feet 42 hundredths across the picture and 93 down.
      const s2 = fig3.scene2 = new T.Scene(), t = fig3.mod.K.TILT, up = [0, Math.cos(t), -Math.sin(t)], H = 1.95, at = [0.08 * H, up[1] * 0.43 * H, up[2] * 0.43 * H]; s2.add(new T.HemisphereLight(0xffffff, 0x5c7350, 1.9));
      const sun = new T.DirectionalLight(0xfff1d6, 2.7); sun.position.set(-4.5, 10, 6.5); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); Object.assign(sun.shadow.camera, { left: -2.4, right: 2.4, top: 2.4, bottom: -2.4, near: 1, far: 30 }); sun.shadow.bias = -0.0006; sun.shadow.normalBias = 0.02; sun.shadow.radius = 4; s2.add(sun);
      const fl = new T.Mesh(new T.PlaneGeometry(12, 12), new T.ShadowMaterial({ opacity: 0.42 })); fl.rotation.x = -Math.PI / 2; fl.receiveShadow = true; s2.add(fl);
      const c2 = fig3.cam2 = new T.PerspectiveCamera(2 * Math.atan(H / 2 / 16) * 180 / Math.PI, 1, 1, 60); c2.position.set(at[0], at[1] + Math.sin(t) * 16, at[2] + Math.cos(t) * 16); c2.lookAt(at[0], at[1], at[2]);
    }
    return fig3.r;
  }
  function fig3Shoot(p, field) {
    const r = fig3Start();
    const f = fig3.mod.F.build(PB.kitOf(S), { chest: S.name, num: p.num || 1, name: lastName(p.name), metal: FIG_METAL[PB.gunTier(mkOf(p))] }, 2);
    const sc = field ? fig3.scene2 : fig3.scene; r.setSize(field ? 420 : 300, field ? 420 : 460, false); f.body.castShadow = !!field; f.body.rotation.y = field ? Math.PI + 0.55 : 0.55; sc.add(f.body); r.render(sc, field ? fig3.cam2 : fig3.cam); const url = r.domElement.toDataURL('image/png'); sc.remove(f.body); f.dispose();
    if (fig3.r.getContext().isContextLost()) throw new Error('lost');
    return url;
  }
  const fig3Fail = () => { fig3.bad = true; fig3.busy = false; document.querySelectorAll('[data-fig]').forEach(e => { const p = S && figWho(e.dataset.fig); if (p) e.outerHTML = figDrawn(p, +e.dataset.w); }); const f = document.querySelector('.sqfield.r3'); if (f && S) { f.classList.remove('r3'); f.insertAdjacentHTML('afterbegin', fldArt()); } };
  /* The field behind them (field3d.js): one picture for each size of match, each Home turf level, each seating level and
     the team's colours. Kept like the players' pictures; a new one is taken only when one of those changes. */
  const fld = { pics: new Map() };
  const SPOTS = { 3: [[50, 40], [24, 60], [75, 80]], 5: [[26, 37], [74, 37], [50, 58], [25, 80], [75, 80]], 7: [[27, 36], [73, 36], [17, 58], [50, 58], [83, 58], [30, 80], [70, 80]], 10: [[16, 35], [50, 35], [84, 35], [17, 57], [50, 57], [83, 57], [13, 80], [38, 80], [63, 80], [88, 80]] };
  const fldSig = () => { const k = PB.kitOf(S); return JSON.stringify([sqN(), Math.min(3, cxLv('field')), Math.min(3, cxLv('stands')), S.color, k.c2, S.name]); };
  const fldAsp = e => Math.round(20 * e.clientWidth / Math.max(1, e.clientHeight)) / 20;
  const fldDue = () => { const e = document.querySelector('.sqfield.r3'); if (!e || !e.clientWidth) return null; const q = fld.pics.get(fldSig()); return q && q.asp === fldAsp(e) ? null : e; };
  function fldShoot() {
    const e = fldDue(), r = fig3Start(), asp = fldAsp(e), k = PB.kitOf(S), n = sqN(), h = 460 * Math.min(2, Math.max(1.5, window.devicePixelRatio || 1)); if (!fig3.field) fig3.field = fig3.mod.K.makeField(fig3.mod.T, PB);
    const b = fig3.field.build({ lv: Math.min(3, cxLv('field')), seats: Math.min(3, cxLv('stands')), c1: S.color, c2: k.c2, name: S.name, asp, spots: SPOTS[n] });
    r.setSize(Math.round(h * asp), Math.round(h), false); r.render(b.scene, b.cam); const url = r.domElement.toDataURL('image/jpeg', 0.88); b.free(); if (r.getContext().isContextLost()) throw new Error('lost');
    if (fld.pics.size > 7) fld.pics.clear(); fld.pics.set(fldSig(), { asp, url }); e.style.backgroundImage = 'url(' + url + ')';
  }
  /* The front page photo (1/1): his own players, in the uniform of the day. mood: 'cup' (the trophy he just won, held up),
     'gold' (a league title: a plain gold cup), 'win', 'loss' or 'team'. Taken once for each front page. Until it is ready,
     and on a device that cannot do 3D, the paper shows its set picture. */
  const shots = new Map(), shotSig = q => JSON.stringify([q.mood, q.cup, q.seed, q.who.map(figSig)]);
  let shotAsk = null;
  const pic1 = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
  function shotTake(q, bg, cup) {
    const T = fig3.mod.T, r = fig3Start(), W = deskOn ? 1400 : 900, H = Math.round(W * 0.5), sc = new T.Scene(), made = [], bin = [], hash = n => { const v = Math.sin(q.seed * 12.9 + n * 78.2) * 43758.5; return v - Math.floor(v); };
    sc.add(new T.HemisphereLight(0xffffff, 0x6a7a70, 2.1)); const key = new T.DirectionalLight(0xfff4dc, 3); key.position.set(3, 6, -6); sc.add(key); const rim = new T.DirectionalLight(0xffffff, 2.2); rim.position.set(-4, 4, 5); sc.add(rim);
    const won = q.mood === 'cup' || q.mood === 'gold', AT = q.who.length % 2 ? [[0, -0.55], [-0.86, 0], [0.86, 0.05], [-1.62, 0.5], [1.62, 0.55]] : [[-0.45, -0.5], [0.45, 0], [-1.3, 0.1], [1.3, 0.15]], cx = AT[0][0];
    q.who.forEach((p, i) => {
      const a = won ? (i ? ['cheer', 'cheerL', 'cheer', 'cheerL'][i - 1] : 'lift') : q.mood === 'win' ? (i ? ['cheer', 'hips', 'cheerL', 'down'][Math.floor(hash(i) * 4)] : 'cheer') : q.mood === 'loss' ? (hash(i) > 0.6 ? 'hips' : 'down') : i % 2 ? 'hips' : i ? 'down' : 'hips';
      const f = fig3.mod.F.build(PB.kitOf(S), { chest: S.name, num: p.num || 1, name: lastName(p.name), arms: a }, 2), sad = q.mood === 'loss';
      f.still({ lean: sad ? -0.14 : won || q.mood === 'win' ? 0.05 : 0, head: sad ? -0.42 : won && i === 0 ? 0.16 : 0.03, wide: 0.1 + 0.05 * hash(i + 9), tL: 0.08 * hash(i + 3), tR: -0.06, sR: -0.05, twist: (hash(i + 5) - 0.5) * 0.3 });
      f.body.position.set(AT[i][0], 0, AT[i][1]); f.body.rotation.y = -AT[i][0] * 0.16 + (hash(i + 20) - 0.5) * 0.2; sc.add(f.body); made.push(f);
    });
    if (q.mood === 'cup' && cup) {
      const c = CUPS.find(x => x[0] === q.cup), h = Math.max(0.5, Math.min(0.8, (c ? c[2] : 0.8) * 0.66)), t = new T.Texture(cup); t.colorSpace = T.SRGBColorSpace; t.needsUpdate = true;
      const m = new T.Mesh(new T.PlaneGeometry(h * cup.width / cup.height, h), new T.MeshBasicMaterial({ map: t, transparent: true })); m.rotation.y = Math.PI; m.position.set(cx, 1.97 + h / 2, -0.62); sc.add(m); bin.push(t, m.geometry, m.material);
    } else if (won) {
      const g = new T.LatheGeometry([[0, 0], [0.13, 0], [0.13, 0.05], [0.05, 0.09], [0.03, 0.2], [0.06, 0.25], [0.15, 0.34], [0.19, 0.5], [0.2, 0.6], [0.17, 0.6], [0.14, 0.45]].map(p => new T.Vector2(p[0], p[1])), 28), m = new T.MeshPhongMaterial({ color: 0xa87d16, specular: 0x999999, shininess: 60, side: T.DoubleSide }), c = new T.Mesh(g, m); c.position.set(cx, 1.96, -0.66); sc.add(c);
      const hg = new T.TorusGeometry(0.1, 0.017, 8, 20); [-1, 1].forEach(x => { const e = new T.Mesh(hg, m); e.position.set(cx + x * 0.2, 2.4, -0.66); sc.add(e); }); bin.push(g, hg, m);
    }
    const top = won ? 3.05 : q.mood === 'win' ? 2.55 : 2.25, low = won ? 0.45 : 0.5, D = 7.2, cam = new T.PerspectiveCamera(2 * Math.atan((top - low) / 2 / (D - 0.5)) * 180 / Math.PI, W / H, 0.1, 40); cam.position.set(0, 1.1, -D); cam.lookAt(0, (top + low) / 2, 0);
    r.setSize(W, H, false); r.render(sc, cam);
    const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d'), lo = document.createElement('canvas'); lo.width = 120; lo.height = 67;
    { const k = Math.max(120 / bg.width, 67 / bg.height), w = bg.width * k, h = bg.height * k; lo.getContext('2d').drawImage(bg, (120 - w) / 2, (67 - h) / 2, w, h); }      // drawn small, then large: out of focus, on every browser
    x.imageSmoothingQuality = 'high'; x.drawImage(lo, 0, 0, W, H); { const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(255,255,255,.34)'); g.addColorStop(0.6, 'rgba(255,255,255,.12)'); g.addColorStop(1, 'rgba(0,0,0,.35)'); x.fillStyle = g; x.fillRect(0, 0, W, H); }
    const bits = (n, o) => { if (!won) return; for (let i = 0; i < n; i++) { x.save(); x.translate(hash(i + o) * W, hash(i + o + 300) * H * 0.85); x.rotate(hash(i + o + 600) * 6.3); x.fillStyle = ['#fff', '#f2b705', '#14171a', S.color][i % 4]; const z = W * (0.005 + 0.006 * hash(i + o + 900)); x.fillRect(-z, -z / 2, z * 2, z); x.restore(); } };
    bits(70, 0); x.drawImage(r.domElement, 0, 0, W, H); bits(26, 2000);
    made.forEach(f => f.dispose()); bin.forEach(b => b.dispose()); if (r.getContext().isContextLost()) throw new Error('lost');
    return c.toDataURL('image/jpeg', 0.86);
  }
  function shotMount() {
    const e = document.querySelector('img[data-shot]'), q = shotAsk; if (!e || !q) return false;
    const sig = shotSig(q); e.removeAttribute('data-shot');
    Promise.all([pic1(q.mood === 'loss' || q.mood === 'team' ? 'img/hq-field.jpg' : 'img/hq-fans.jpg'), q.mood === 'cup' ? pic1('img/cups/' + q.cup + '.webp').catch(() => null) : null]).then(([bg, cup]) => {
      if (!S || shotSig(q) !== sig) return; if (!shots.has(sig)) { if (shots.size > 3) shots.clear(); shots.set(sig, shotTake(q, bg, cup)); }
      const i = document.querySelector('#paper figure img'); if (i) i.src = shots.get(sig); clearTimeout(fig3.off); fig3.off = setTimeout(fig3Away, 4000);
    }).catch(() => { /* the set picture stays */ });
    return true;
  }
  const fig3Away = () => { if (fig3.r) { fig3.r.dispose(); fig3.r.forceContextLoss(); fig3.r = null; } };      // a phone allows only a few 3D pictures at once
  function fig3Mount() {
    if (fig3.raf || fig3.bad || !S || !(document.querySelector('[data-fig]') || document.querySelector('img[data-shot]') || fldDue())) return;
    if (!fig3.mod) {
      if (fig3.busy) return; fig3.busy = true;
      Promise.all([import('./vendor/three.module.min.js'), import('./figure3d.js?v=1798903825'), import('./field3d.js?v=1798903825'), document.fonts ? document.fonts.load('400 40px Bungee').catch(() => 0) : 0]).then(m => { fig3.mod = { T: m[0], F: m[1].makeFigures(m[0], PB), K: m[2] }; fig3.busy = false; fig3Mount(); }).catch(fig3Fail);
      return;
    }
    clearTimeout(fig3.off);
    const one = () => {      // one a frame, so a tap is never held up
      fig3.raf = 0; const e = S && document.querySelector('[data-fig]'); if (!e && S && fldDue()) { try { fldShoot(); } catch (err) { fig3Away(); return fig3Fail(); } fig3.raf = requestAnimationFrame(one); return; } if (!e) { if (S) shotMount(); fig3.off = setTimeout(fig3Away, 4000); return; }
      const p = figWho(e.dataset.fig); if (!p) { e.removeAttribute('data-fig'); return fig3Mount(); }
      try {
        const fd = !!e.dataset.f, sig = figSig(p) + (fd ? 'f' : ''); if (!fig3.pics.has(sig)) { if (fig3.pics.size > 90) fig3.pics.clear(); fig3.pics.set(sig, fig3Shoot(p, fd)); }
        document.querySelectorAll(`[data-fig="${p.id}"]`).forEach(x => { if (!!x.dataset.f === fd) x.outerHTML = figure(p, +x.dataset.w, fd); });
      } catch (err) { fig3Away(); return fig3Fail(); }
      fig3.raf = requestAnimationFrame(one);
    };
    fig3.raf = requestAnimationFrame(one);
  }
  function figDrawn(p, w) {
    const L = lookOf(p), skin = SKINS[L.sk], hair = HAIRS[L.hc], style = L.st;
    const C = S.color, ink = '#14171a', m = mkOf(p);
    const bi = m ? Math.max(0, PB.CATALOG.body.findIndex(x => x.id === m.model)) : 0, br = m ? Math.max(0, PB.CATALOG.barrel.findIndex(x => x.id === m.barrel)) : 0;
    const metal = !m ? '#8d949a' : ['#aab1b8', '#c9ced3', '#6f7780', '#2b3036', '#e7c14b'][Math.min(4, bi)], len = 15 + (m ? 3 + br * 3 : 0);
    const hairArt = style === 0 ? `<path d="M20 15q10-13 20 0v-4q-10-10-20 0z" fill="${hair}"/>`
      : style === 1 ? `<path d="M19 16l2-9 4 5 3-7 3 7 4-6 2 6 3-4 1 8q-11-8-22 0z" fill="${hair}"/>`
      : style === 2 ? `<path d="M18 30q-3-22 12-23 15 1 12 23l-3-12q-9-7-18 0z" fill="${hair}"/>`
      : style === 3 ? `<path d="M19 15q11-14 22 0l5 1v3H19z" fill="${C}" stroke="${ink}" stroke-width="1.5"/>`
      : `<path d="M20 14q10-9 20 0v-2q-10-7-20 0z" fill="${hair}"/>`;
    return `<svg viewBox="0 0 60 92" width="${w}" height="${Math.round(w * 92 / 60)}" aria-hidden="true">
      <ellipse cx="30" cy="88" rx="17" ry="3.5" fill="#000" opacity=".25"/>
      <path d="M22 62h7v22h-8zM31 62h7l1 22h-8z" fill="#2b3035" stroke="${ink}" stroke-width="1.5"/><path d="M19 84h11v4H18zM30 84h11l1 4H30z" fill="${ink}"/>
      <path d="M17 36q13-7 26 0l3 12-5 2v14H19V50l-5-2z" fill="${C}" stroke="${ink}" stroke-width="2"/>
      <text x="30" y="56" text-anchor="middle" font-size="11" font-weight="900" fill="#fff" stroke="${ink}" stroke-width=".4" font-family="sans-serif">${(p.id * 7 + 3) % 99 + 1}</text>
      <rect x="26" y="29" width="8" height="8" fill="${skin}" stroke="${ink}" stroke-width="1.2"/>
      <ellipse cx="30" cy="20" rx="11" ry="12" fill="${skin}" stroke="${ink}" stroke-width="2"/>${hairArt}
      <circle cx="26" cy="21" r="1.5" fill="${ink}"/><circle cx="34" cy="21" r="1.5" fill="${ink}"/><path d="M26 27q4 3 8 0" fill="none" stroke="${ink}" stroke-width="1.4" stroke-linecap="round"/>
      <path d="M14 46l8 6 12-1" fill="none" stroke="${skin}" stroke-width="5" stroke-linecap="round"/><path d="M46 46l-6 6" fill="none" stroke="${skin}" stroke-width="5" stroke-linecap="round"/>
      <g transform="rotate(-8 30 52)"><rect x="${30 - len}" y="48" width="${len}" height="3" fill="${metal}" stroke="${ink}" stroke-width="1"/><rect x="28" y="46" width="15" height="7" rx="2" fill="${metal}" stroke="${ink}" stroke-width="1.3"/><path d="M33 53l-2 8h4l2-8z" fill="${ink}"/><ellipse cx="38" cy="43" rx="5" ry="4" fill="${m ? C : '#555'}" stroke="${ink}" stroke-width="1.2"/><rect x="43" y="48" width="9" height="4" rx="2" fill="#3a4046" stroke="${ink}" stroke-width="1"/></g>
    </svg>`;
  }
  // Which lineup the field shows: 3 or 5 players. It follows the tournament in progress unless he flips it.
  const sqSizes = () => PB.SIZES.filter(n => S.players.length >= n);
  const sqN = () => { const ok = sqSizes(); return ok.indexOf(ui.sqN) >= 0 ? ui.sqN : ok.indexOf(fmtN()) >= 0 ? fmtN() : 3; };
  const sqIds = () => lineupFor(sqN());
  // The match-size buttons. On a phone they sit over the list and over the field, so the change is always in view.
  const sizeSeg = cls => { const n = sqN(), sizes = sqSizes(); return sizes.length > 1 ? `<div class="seg sqseg ${cls}" style="grid-template-columns:repeat(${sizes.length},1fr)">${sizes.map(k => `<button data-act="sq-n" data-n="${k}" aria-pressed="${n === k}">${sizes.length > 2 ? k + ' v ' + k : k + '-player lineup'}${fmtN() === k && S.tour ? '<small>this tournament</small>' : ''}</button>`).join('')}</div>` : ''; };
  // The field as a drawing, for a device that cannot do 3D.
  function fldArt() {
    const C = S.color, ink = '#14171a';
    // The field behind them: mown stripes, boundary, the centre line up top, and inflatable bunkers.
    const bunk = (x, y, kind, col) => kind === 'dorito' ? `<path d="M${x} ${y - 20}l22 38h-44z" fill="${col}" stroke="${ink}" stroke-width="2.5"/>` : kind === 'can' ? `<ellipse cx="${x}" cy="${y}" rx="17" ry="20" fill="${col}" stroke="${ink}" stroke-width="2.5"/><path d="M${x - 17} ${y - 4}h34" stroke="${ink}" stroke-opacity=".35" stroke-width="2"/>` : kind === 'brick' ? `<rect x="${x - 28}" y="${y - 13}" width="56" height="26" rx="5" fill="${col}" stroke="${ink}" stroke-width="2.5"/>` : `<rect x="${x - 34}" y="${y - 7}" width="68" height="14" rx="7" fill="${col}" stroke="${ink}" stroke-width="2.5"/>`;
    const splat = (x, y, r, col) => `<g fill="${col}" fill-opacity=".85"><circle cx="${x}" cy="${y}" r="${r}"/><circle cx="${x + r * 1.1}" cy="${y - r * 0.5}" r="${r * 0.42}"/><circle cx="${x - r * 0.9}" cy="${y + r * 0.8}" r="${r * 0.36}"/><circle cx="${x + r * 0.3}" cy="${y + r * 1.3}" r="${r * 0.28}"/></g>`;
    // The home field grows with the complex: a backyard with pallets and barrels, then a marked practice field,
    // then a tournament field in team colours, then a showcase field with banners and lights. Seating adds a crowd.
    const fl = Math.min(3, cxLv('field')), sl = Math.min(3, cxLv('stands')), foe = '#3d4650', mid = '#f4efe2', P1 = '#ff5fa2', P2 = '#35c2ff', P3 = '#ffe14d', Y = '#f2b705', wood = '#a9753f', drum = '#4f7fb0';
    const junk = (x, y, kind) => kind === 'pallet' ? `<rect x="${x - 26}" y="${y - 12}" width="52" height="24" fill="${wood}" stroke="${ink}" stroke-width="2.5"/><path d="M${x - 26} ${y - 4}h52M${x - 26} ${y + 4}h52" stroke="${ink}" stroke-opacity=".5" stroke-width="1.5"/>`
      : kind === 'tires' ? `<circle cx="${x - 9}" cy="${y}" r="13" fill="#2b2f33" stroke="${ink}" stroke-width="2.5"/><circle cx="${x - 9}" cy="${y}" r="5" fill="#5d8a4a"/><circle cx="${x + 12}" cy="${y + 3}" r="12" fill="#2b2f33" stroke="${ink}" stroke-width="2.5"/><circle cx="${x + 12}" cy="${y + 3}" r="4.5" fill="#5d8a4a"/>`
      : kind === 'spool' ? `<circle cx="${x}" cy="${y}" r="19" fill="${wood}" stroke="${ink}" stroke-width="2.5"/><circle cx="${x}" cy="${y}" r="6" fill="#6b4a26" stroke="${ink}" stroke-width="1.5"/>`
      : `<ellipse cx="${x}" cy="${y}" rx="14" ry="17" fill="${drum}" stroke="${ink}" stroke-width="2.5"/><path d="M${x - 14} ${y - 5}h28M${x - 14} ${y + 5}h28" stroke="${ink}" stroke-opacity=".4" stroke-width="1.5"/>`;
    const spots = [[150, 30, 'snake'], [52, 76, 'can'], [250, 90, 'dorito'], [128, 152, 'brick'], [232, 196, 'can'], [170, 262, 'dorito'], [52, 300, 'brick'], [150, 346, 'snake']];
    const yard = ['pallet', 'drum', 'tires', 'pallet', 'spool', 'drum', 'pallet', 'tires'];
    const cols = fl >= 2 ? [foe, foe, mid, Y, mid, Y, C, C] : spots.map(() => Y);
    const crowd = sl ? [0, 1].map(side => Array.from({ length: [0, 7, 12, 17][sl] }, (_, k) => { const y = 70 + k * (300 / [1, 7, 12, 17][sl]) + 8, x = side ? 293 : 7; return `<circle cx="${x}" cy="${y}" r="4" fill="${[C, mid, P3, P2][k % 4]}" stroke="${ink}" stroke-width="1"/>`; }).join('')).join('') : '';
    const art = `<svg class="sqart" viewBox="0 0 300 420" preserveAspectRatio="none" aria-hidden="true">
      ${fl === 0 ? `<ellipse cx="80" cy="120" rx="46" ry="22" fill="#b79a4a" fill-opacity=".35"/><ellipse cx="215" cy="250" rx="52" ry="26" fill="#b79a4a" fill-opacity=".35"/><ellipse cx="120" cy="350" rx="40" ry="18" fill="#6b5a2c" fill-opacity=".3"/>`
        : [0, 1, 2, 3, 4, 5, 6].map(i => `<rect x="0" y="${i * 60}" width="300" height="30" fill="#fff" fill-opacity=".05"/>`).join('')}
      ${fl >= 2 ? `<rect x="14" y="10" width="272" height="44" fill="${foe}" fill-opacity=".55"/><rect x="14" y="352" width="272" height="58" fill="${C}" fill-opacity=".8"/><path d="M14 352h272" stroke="#f4efe2" stroke-width="2.5"/>` : ''}
      ${fl === 0 ? `<rect x="14" y="10" width="272" height="400" rx="6" fill="none" stroke="#e8662a" stroke-opacity=".8" stroke-width="2" stroke-dasharray="3 10"/><path d="M14 54h272M14 352h272" stroke="#e8662a" stroke-opacity=".7" stroke-width="2" stroke-dasharray="3 10"/>`
        : `<rect x="14" y="10" width="272" height="400" rx="6" fill="none" stroke="#f4efe2" stroke-opacity=".8" stroke-width="2.5"/><path d="M14 54h272" stroke="#f4efe2" stroke-opacity=".7" stroke-width="2" stroke-dasharray="8 6"/>${fl === 1 ? '<path d="M14 352h272" stroke="#f4efe2" stroke-opacity=".7" stroke-width="2" stroke-dasharray="8 6"/>' : ''}`}
      ${fl === 0 ? `<path d="M2 0v420M298 0v420" stroke="${wood}" stroke-width="4"/><path d="M0 40h4M0 120h4M0 200h4M0 280h4M0 360h4M296 40h4M296 120h4M296 200h4M296 280h4M296 360h4" stroke="${ink}" stroke-width="3"/>`
        : sl ? '' : `<path d="M4 0v420M296 0v420" stroke="${ink}" stroke-opacity=".45" stroke-width="3" stroke-dasharray="2 9"/>`}
      ${sl ? `<rect x="0" y="62" width="13" height="318" fill="#8f979e" stroke="${ink}" stroke-width="1.5"/><rect x="287" y="62" width="13" height="318" fill="#8f979e" stroke="${ink}" stroke-width="1.5"/>${crowd}` : ''}
      ${fl >= 3 ? `<circle cx="150" cy="205" r="34" fill="none" stroke="#f4efe2" stroke-opacity=".5" stroke-width="2"/><path d="M150 183l6 14 15 1-12 10 4 15-13-8-13 8 4-15-12-10 15-1z" fill="${C}" fill-opacity=".75" stroke="#f4efe2" stroke-opacity=".6" stroke-width="1.5"/>
        <rect x="14" y="2" width="84" height="8" fill="${C}" stroke="${ink}" stroke-width="1.5"/><rect x="108" y="2" width="84" height="8" fill="${Y}" stroke="${ink}" stroke-width="1.5"/><rect x="202" y="2" width="84" height="8" fill="${C}" stroke="${ink}" stroke-width="1.5"/>
        ${[[18, 14], [282, 14], [18, 406], [282, 406]].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="16" fill="#fff8d0" fill-opacity=".28"/><circle cx="${x}" cy="${y}" r="4.5" fill="#fff8d0" stroke="${ink}" stroke-width="1.5"/>`).join('')}` : ''}
      ${splat(96, 118, 7, P1)}${splat(206, 132, 5, P2)}${splat(84, 236, 6, P3)}${fl ? splat(228, 300, 6, P1) + splat(140, 322, 4, P2) + splat(262, 232, 4, P3) : ''}
      ${spots.map(([x, y, k], n) => fl === 0 ? junk(x, y, yard[n]) : bunk(x, y, k, cols[n])).join('')}
      ${splat(240, 190, 4, P1)}${splat(120, 150, 4, P2)}${splat(176, 268, 3.5, P1)}${splat(60, 298, 4, P3)}
    </svg>`;
    return `${art}<span class="sqtag" style="top:14px">Their end</span>${fl >= 2 ? `<span class="sqhome">${esc(S.name)}</span>` : ''}`;
  }
  function squadField() {
    const n = sqN(), ids = sqIds(), roles = PB.rolesFor(n), at = id => ids.indexOf(id), sel = ui.sqSel && byId(ui.sqSel) ? ui.sqSel : 0, C = S.color, ink = '#14171a';
    const real = !fig3.bad && !!window.WebGLRenderingContext, spot = SPOTS[n], W0 = { 3: 74, 5: 62, 7: 54, 10: 47 }[n], wAt = y => Math.round(W0 * (0.84 + (y - 35) * 0.0065));      // farther up the field is smaller
    const badge = dayFlag;
    const who = (p, i) => { const role = i >= 0 ? roles[i] : null, eff = PB.effective(p, role, S.gear, mkOf(p), S.staff.tech), best = PB.SLOT_NAME[bestSpot(p)];
      return `<button class="sqp${p.id === sel ? ' on' : ''}" data-act="sq-tap" data-id="${p.id}" ${i >= 0 ? `style="left:${spot[i][0]}%;top:calc(${spot[i][1]}% - ${Math.round(wAt(spot[i][1]) * 1.43) + 2}px);z-index:${spot[i][1]}"` : ''} aria-pressed="${p.id === sel}" aria-label="${esc(p.name)}${role ? ', ' + PB.SLOT_NAME[role] : ', bench'}, ${badge(p).t}"><span class="sqflag ${badge(p).c}" title="${badge(p).t}">${badge(p).pic}</span>${figure(p, i >= 0 ? wAt(spot[i][1]) : 50, i >= 0)}<span class="sqn">${esc(first(p.name))}</span><span class="sqr">${role ? PB.SLOT_NAME[role] + ' · ' : ''}${PB.ovr(eff)}</span><span class="sqr ${role && p.pref !== role ? 'off' : ''}"${role && p.pref === role ? ' hidden' : ''}>${role && p.pref === role ? '' : role && !S.ob ? 'Learning ' + PB.spotPlayed(p, role) + '/' + PB.LEARN : 'Best: ' + best}</span></button>`; };
    const pickN = sizeSeg('');
    const bench = S.players.filter(p => at(p.id) < 0), sp = sel ? byId(sel) : null;
    const fl = Math.min(3, cxLv('field')), pic = real && fld.pics.get(fldSig());
    const fname = ['Backyard', 'Practice field', 'Tournament field', 'Showcase field'][fl];
    const fnote = fl < 3 ? `${fname}. Upgrade Home turf at the Complex and this field changes with it.` : `${fname}. As good as it gets.`;
    return `${pickN}<div class="squad"><div class="sqfield${n >= 7 ? ' many' : ''}${real ? ' r3' : ''}"${pic ? ` style="background-image:url(${pic.url})"` : ''}>${real ? '' : fldArt()}${ids.map((id, i) => who(byId(id), i)).join('')}</div>
      <div class="sqnote">${fnote}</div><div class="sqbench"><span class="eyebrow" style="color:#f4efe2">Bench${bench.length ? '' : ' · empty'}</span>${bench.length ? `<div class="sqrow">${bench.map(p => who(p, -1)).join('')}</div>` : '<div class="muted" style="color:#c9ced3">Sign a player under Recruit and he waits here.</div>'}</div></div>
      ${sp ? `<div class="sqbar"><div class="row"><div><b>${esc(first(sp.name))}</b> <span class="chip ${dayFlag(sp).c === 'down' ? 'down' : dayFlag(sp).c === 'up' ? 'up' : ''}">${dayFlag(sp).pic} ${dayFlag(sp).t}</span></div><div style="display:flex;gap:8px"><button class="btn small go" data-act="open-player" data-id="${sp.id}">Card</button><button class="btn small ghost" data-act="sq-tap" data-id="${sp.id}">✕</button></div></div>
        <div class="spots">${PB.SLOTS.map(r => { const v = PB.ovr(PB.effective(sp, r, S.gear, mkOf(sp), S.staff.tech)), n = PB.spotPlayed(sp, r); return `<span><b>${v}</b>${PB.SLOT_NAME[r]}<small>${r === sp.pref ? 'his spot' : n + '/' + PB.LEARN + ' learned'}</small></span>`; }).join('')}</div>
        <div class="muted">Tap another player to swap their spots. ${PB.LEARN} matches at a new spot make it his own.</div></div>` : '<p class="muted" style="margin:0">Tap two players to swap their spots.</p>'}`;
  }
  function viewTeam() {
    const h = viewTeamPhone();
    if (!deskOn) return h;
    // Computer: the tabs on top, the lineup on the left, the free agents in two columns on the right. Other pages: cards in columns.
    const a = h.indexOf('<div class="row"><h2>Lineup'), b = h.indexOf('<span id="teamend">');
    if (a < 0 || b < 0) { const k = h.indexOf('</div>') + 6; return h.charAt(1) === 'd' && h.indexOf('<div class="seg') === 0 ? h.slice(0, k) + '<div class="dauto">' + h.slice(k) + '</div>' : h; }
    const t = h.indexOf('<div class="card" id="teamday">');
    if (t >= 0 && h.indexOf('tgrid') > 0) return `${h.slice(0, t)}<div class="drow teamrow"><div class="dcol dmain">${h.slice(t, a)}</div><div class="dcol dside">${h.slice(a, b)}</div></div>`;
    return h;
  }
  function viewTeamPhone() {
    if (ui.player && byId(ui.player)) return viewPlayer(byId(ui.player));
    const seg = `<div class="seg teamseg" style="grid-template-columns:repeat(5,1fr)">${[['players', 'Players'], ['recruits', 'Recruit'], ['careers', 'Careers'], ['staff', 'Staff'], ['sponsors', 'Sponsors']].map(([k, l]) => `<button data-act="team-tab" data-k="${k}" aria-pressed="${ui.teamTab === k}">${l}</button>`).join('')}</div>`;
    if (ui.teamTab === 'recruits') return seg + viewRecruit();
    if (ui.teamTab === 'careers') return seg + viewCareers();
    if (ui.teamTab === 'staff') return seg + viewStaff();
    if (ui.teamTab === 'sponsors') return seg + viewSponsors() + fansCard();
    const bench = S.players.filter(p => slotOf(p.id) < 0);
    return `${seg}${teamDay()}<div class="row"><h2>Lineup</h2><span class="tag">Rating ${teamRating(sqN())}</span></div>
      ${squadField()}
      ${five() ? '' : fiveCard()}
      <span id="teamend"></span>`;
  }

  /* ---- Top players (12/31): everyone in the world at one spot, ranked. Your players, the free agents and the 168 on computer
     teams. Ranked inside a spot only: a Front runs at the guns and is tagged more, so his tag ratio is not a Back's. ---- */
  const TOP_MIN = 5, TOP_N = 10;
  function topRows(pos) {
    const mine = S.players.filter(p => p.pref === pos).map(p => ({ p, me: 1, id: p.id, team: S.name, color: S.color, age: ageOf(p), c: car(p), fame: PB.fame(car(p), lg() ? lg().div : 0, p.soc) }));
    const free = (S.market || []).filter(p => p.pref === pos).map(p => ({ p, fa: 1, id: p.id, team: 'Free agent', color: '#fff', age: ageOf(p), c: car(p), fame: 0 }));
    const cpu = []; PB.WORLD.forEach(t => t.players.forEach(p => { if (p.pref === pos) { const c = worldCar(p); cpu.push({ p, id: 'w' + p.wid, team: t.name, div: t.div, color: t.color, age: p.age, c, fame: PB.fame(c, t.div, 0) }); } }));
    return mine.concat(free, cpu);
  }
  function viewTop() {
    const pos = PB.SLOTS.includes(ui.topPos) ? ui.topPos : 'F', by = ui.topBy || 'ovr', rk = r => r.c.m >= TOP_MIN;
    const val = { ovr: r => PB.ovr(r.p), kd: r => rk(r) ? ratioOf(r.c) : -1, fame: r => r.fame }[by], txt = r => by === 'kd' ? (rk(r) ? val(r).toFixed(2) : '–') : by === 'fame' ? val(r).toLocaleString('en-US') : val(r);
    const all = topRows(pos).sort((a, b) => val(b) - val(a) || PB.ovr(b.p) - PB.ovr(a.p)), open = !!ui.topAll;
    const pick = (act, cur, list) => `<div class="seg" style="grid-template-columns:repeat(3,1fr)">${list.map(([v, l]) => `<button data-act="${act}" data-k="${v}" aria-pressed="${cur === v}">${l}</button>`).join('')}</div>`;
    const stat = (l, v) => `<div><small>${l}</small><b>${v}</b></div>`;
    const end = r => r.me ? `<button class="btn small" data-act="open-player" data-id="${r.id}">His card</button>` : r.fa ? `<button class="btn small go" data-act="top-sign" data-id="${r.id}">See his offer</button>` : '<span class="muted">🔒 Signing him opens with contracts.</span>';
    const row = (r, i) => `<details class="agent tprow${r.me ? ' me' : ''}"><summary><span class="lbrank">${i + 1}</span><span class="lbdot" style="background:${/^#[0-9a-f]{3,6}$/i.test(r.color) ? r.color : '#888'}"></span><span class="pname"><b>${esc(r.p.name)}</b><small>${esc(r.team)}${r.div != null ? ' · ' + DIV_NAME[r.div] : ''} · age ${r.age}${r.c.mvp ? ' · MVP ×' + r.c.mvp : ''}</small></span><span class="ovr">${txt(r)}</span></summary>
      <div class="tpstats">${stat('Speed', Math.round(r.p.spd)) + stat('Accuracy', Math.round(r.p.acc)) + stat('Stamina', Math.round(r.p.sta)) + stat('Fame', r.fame.toLocaleString('en-US')) + stat('Matches', r.c.m) + stat('Wins', r.c.w) + stat('Tags', r.c.tags) + stat('Tag ratio', r.c.m ? ratioOf(r.c).toFixed(2) : '–')}</div>${end(r)}</details>`;
    const shown = all.map((r, i) => open || i < TOP_N || r.me ? row(r, i) : '').join('');
    const say = { ovr: 'Skill, without gear.', kd: `Tags for each time tagged out. ${TOP_MIN} matches to be ranked.`, fame: 'Tags, wins and titles. Worth more in a higher division.' }[by];
    return `<div class="card" id="topcard">${pick('top-pos', pos, PB.SLOTS.map(k => [k, PB.SLOT_NAME[k]]))}${pick('top-by', by, [['ovr', 'Rating'], ['kd', 'Tag ratio'], ['fame', 'Fame']])}
      <div class="muted">${say}</div>${shown}<button class="btn small ghost" data-act="top-all" style="align-self:flex-start">${open ? 'Top ' + TOP_N : 'See all ' + all.length}</button></div>`;
  }
  // Recruit (12/31): everything about finding players. Free agents to sign today, and who is out there. Contract offers come here later.
  function viewRecruit() {
    const k = ui.recTab === 'top' ? 'top' : 'free';
    return `<div class="seg recseg" style="grid-template-columns:1fr 1fr">${[['free', 'Free agents'], ['top', 'Top players']].map(([v, l]) => `<button data-act="rec-tab" data-k="${v}" aria-pressed="${k === v}">${l}</button>`).join('')}</div>${k === 'top' ? viewTop() : `<div id="recruits">${shopPlayers()}</div>`}`;
  }
  const topBtn = () => '<button class="btn ghost wide" data-act="top-go">🏅 Top players in the world</button>';
  // Everything about one player on one screen.
  // Who steps in if this starter leaves: a bench player who likes that spot, else the best one on the bench.
  function subFor(p) {
    const sl = slotOf(p.id); if (sl < 0) return null;
    const bench = S.players.filter(q => slotOf(q.id) < 0 && q.id !== p.id);
    return bench.sort((a, b) => (b.pref === PB.SLOTS[sl]) - (a.pref === PB.SLOTS[sl]) || PB.ovr(b) - PB.ovr(a))[0] || null;
  }
  // Auto equip: the best gear nobody is using, judged by this player's rating in his own position. First the best
  // spare marker (his old one goes back on the rack), then any spare parts in the bag that make his marker better.
  // Nothing is bought. With go=false it only reports what would change.
  function autoEquip(p, go) {
    const sl = slotOf(p.id), role = sl >= 0 ? PB.SLOTS[sl] : null;
    const rate = (mk) => { const e = PB.effective(p, role, S.gear, mk, S.staff.tech); return (e.spd + e.acc + e.sta) / 3 + (e.fp || 0) * 1.5; };
    const changes = []; let m = mkOf(p);
    let best = null; S.markers.filter(x => !x.pid).forEach(x => { const r = rate(x); if (r > rate(m) + 0.05 && (!best || r > best.r)) best = { x, r }; });
    if (best) { changes.push(mkName(best.x)); if (go) { if (m) m.pid = 0; best.x.pid = p.id; } m = best.x; }
    if (m) {
      const trial = Object.assign({}, m);
      PB.PART_SLOTS.forEach(k => {
        let top = null; PB.CATALOG[k].forEach(it => { if (!(S.bag[it.id] > 0) || it.id === trial[k]) return; const r = rate(Object.assign({}, trial, { [k]: it.id })); if (r > rate(trial) + 0.05 && (!top || r > top.r)) top = { it, r }; });
        if (top) { changes.push(top.it.name); trial[k] = top.it.id; if (go) fitPart(m, k, top.it); }
      });
    }
    return changes;
  }
  // Everyone who has retired from this team, newest first.
  const retiredCards = () => { const L = (S.retired || []).slice().reverse(); return !L.length ? '' : `<div class="card cxcard" id="retired"><div class="eyebrow">Retired players</div><div class="retwall">${L.map(p => { const c = car(p); return `<div class="retcard"><div class="retart" style="background:linear-gradient(165deg,${S.color} 0%,${S.color} 38%,#14171a 100%)">${figure(p, 84)}</div><b>${esc(p.name)}</b><small>${p.num ? '#' + p.num + ' · ' : ''}${PB.SLOT_NAME[p.pref]}</small><small>${c.m} matches · ${c.tags} tags</small><small>${c.tw} ${c.tw === 1 ? 'title' : 'titles'}</small></div>`; }).join('')}</div></div>`; };
  function viewPlayer(p) {
    const sl = slotOf(p.id), role = sl >= 0 ? PB.SLOTS[sl] : null, m = mkOf(p), eff = PB.effective(p, role, S.gear, m, S.staff.tech), ms = PB.markerStats(m);
    let week = '';
    if (prepping()) {
      week = `<div class="card"><div class="eyebrow">This week · day ${S.day} of ${PB.PREP_DAYS}</div>${jobSeg(p)}
</div>`;
    }
    { const at0 = PB.fieldOf(p.job);
      week += `<div class="card soft" id="car-${p.id}"><div class="row"><div style="min-width:0"><div class="eyebrow">Career · ${PB.FIELDS[at0.f].name}</div><b>${esc(p.job.n)}</b> <span class="muted">· ${money(PB.payFor(p, S.unlocked))} a day · ${-PB.energyCost(p, 'work')} energy</span></div><button class="btn small ghost" data-act="career-open" data-id="${p.id}" style="flex:none">${ui.carOpen === p.id ? 'Close' : 'Careers'}</button></div>${ui.carOpen === p.id ? careerCard(p, 1) : ''}</div>`; }
    const ml = PB.moodLevel(p.mood), hl = PB.healthLevel(p.health), fd = PB.formDelta(p);
    const wants = (p.wants || []).map(k => { const w = PB.wantStatus(S, p, k); return `<div class="want"><div class="row"><b>${PB.WANT_NAME[k]}</b><span class="tag ${w.ok ? 'you' : 'line'}">${w.ok ? 'Met' : 'Not met'}</span></div><div class="muted">${esc(w.note)}</div></div>`; }).join('');
    const DO = {
      play: 'Put him in the lineup: on the Team field, tap him, then tap the starter he replaces.', pos: 'Move him to ' + PB.SLOT_NAME[p.pref] + ': on the Team field, tap him, then tap the player in that spot.', win: 'Win matches. Nothing to set for him here.',
      gear: 'Give him a better marker: tap Pick a marker below, or buy one in the Gear room.', train: 'Hire a better coach, or send yours on a course.', improve: 'Train him ' + PB.IMPROVE.days + ' days this week.', lux: 'Pick First class at the top of Events.',
      stage: 'Enter the biggest tournament you have unlocked.', rest: 'Give him a Rest day this week.'
    };
    const wantHelp = (p.wants || []).map(k => { const w = PB.wantStatus(S, p, k); return `<div class="want"><div class="row"><b>${PB.WANT_NAME[k]}</b><span class="chip ${w.ok ? 'up' : 'down'}">${w.ok ? '✓ Met' : '✗ Not met'}</span></div><div class="muted">${esc(w.note)}</div>${w.ok ? '' : '<div><b>What to do:</b> ' + DO[k] + '</div>'}</div>`; }).join('');
    const well = moodOn() ? `<div class="card"><div class="eyebrow" style="display:flex;align-items:center;gap:8px">Mood ${moodFace(p, 26)}</div>
      ${ml.train !== 1 ? '<div class="muted">Training works ' + (ml.train > 1 ? 'better' : 'worse') + ' for him right now.</div>' : ''}${wantHelp}</div>` : '';
    const picker = ui.pickMk ? `<div class="pick">${S.markers.map(x => { const o = x.pid ? byId(x.pid) : null; return `<button data-act="p-marker" data-id="${p.id}" data-mk="${x.id}"><span><b>${esc(mkName(x))}</b><br><span class="muted">${mkSummary(x)}</span></span><span class="muted">${x.pid === p.id ? 'carrying' : o ? 'swap with ' + esc(first(o.name)) : 'in the gear bag'}</span></button>`; }).join('')}${m ? `<button data-act="p-marker" data-id="${p.id}" data-mk="0"><span><b>No marker</b><br><span class="muted">Use a rental and put this one in the gear bag</span></span><span class="muted">rental</span></button>` : ''}</div>` : '';
    const gear = `<div class="card"><div class="row"><div><div class="eyebrow">Carrying</div><h3>${m ? esc(mkName(m)) : 'Rental marker'}</h3></div><button class="btn small ghost" data-act="p-pickmk">${ui.pickMk ? 'Close' : 'Pick a marker'}</button></div>
      ${picker}
      ${m ? markerArt(m, '') : ''}
      <div class="muted">${m ? mkSummary(m) : 'No upgrades · ' + lb(PB.STOCK_WT) + ' carried'}</div>
      ${(() => { const c = autoEquip(p, false); return `<button class="btn small ${c.length ? 'go' : ''}" data-act="p-auto" data-id="${p.id}" style="justify-self:start" ${c.length ? '' : 'disabled'}>Equip best unused</button><div class="muted">${c.length ? 'Would equip: ' + esc(c.join(', ')) + '. Nothing is bought.' : 'Already carrying the best unused gear.'}</div>`; })()}
      ${m ? '<div class="muted">' + PB.PART_SLOTS.map(k => PB.SLOT_LABEL[k] + ': <b>' + esc(PB.ITEM[m[k]].name) + '</b>').join('<br>') + '</div>' : ''}
      <div class="muted">Wears: <b>${esc(shoeName())}</b> shoes, <b>${esc(wearName('mask'))}</b> mask.</div>
      <button class="btn small ghost" data-act="go-shop" data-mk="${m ? m.id : 0}" style="align-self:flex-start">${m ? 'Upgrade this marker in the Gear room ›' : 'Buy him a marker in the Gear room ›'}</button></div>`;
    const sub = subFor(p), armed = ui.armed === 'rel' + p.id, ov = PB.ovr(p), tier = ov >= 85 ? { c: 't3', n: 'Legend' } : ov >= 70 ? { c: 't2', n: 'Star' } : ov >= 55 ? { c: 't1', n: 'Pro' } : { c: 't0', n: 'Rookie' };
    const release = `<div class="card soft"><div class="eyebrow">Release</div>
      ${S.players.length <= fmtN() ? '<div class="muted">You need ' + (fmtN() > 3 ? fmtN() + ' players for this tournament' : 'three players') + '. Sign a replacement from Recruits on the Team tab first.</div>'
        : `<div class="muted">${sl >= 0 ? esc(first(sub.name)) + ' comes off the bench to play ' + PB.SLOT_NAME[role] + '.' : 'He is on the bench, so the lineup does not change.'} His marker goes back to the gear bag.</div>
          <button class="btn small ${armed ? '' : 'ghost'}" data-act="release" data-id="${p.id}" style="align-self:flex-start">${armed ? 'Tap again to release ' + esc(first(p.name)) : 'Release ' + esc(first(p.name)) + ' from the team'}</button>`}</div>`;
    return `<button class="btn small ghost" data-act="close-player" style="align-self:flex-start">‹ All players</button>
      <div class="card pcard ${tier.c}"><div class="pc-art" style="background:linear-gradient(165deg,${S.color} 0%,${S.color} 38%,#14171a 100%)"><span class="pc-team">${esc(S.name)}</span><span class="pc-tier">${tier.n}</span><span class="big pc-ovr">${PB.rating([eff])}</span>${figure(p, 150)}<button class="pc-edit" data-act="look-open" data-id="${ui.lookId === p.id ? 0 : p.id}">✎ Name and look</button></div>
        <div class="row"><div><span class="slot">${role ? PB.SLOT_NAME[role] : 'Bench'}</span><br><span class="pname" style="font-size:21px">${esc(p.name)}</span> <button class="numbtn" data-act="num-open" aria-label="Change his number">#${p.num || ''}</button>${info('pcard')}</div></div>
        ${ui.numOpen ? `<div class="numrow"><label for="num-in">His number, 1 to 99<input type="number" id="num-in" min="1" max="99" inputmode="numeric" value="${p.num || ''}"></label><button class="btn small go" data-act="num-save">Save</button></div><div class="muted">If a teammate already wears it, they swap.</div>` : ''}
        <div>${ageTag(p)} ${prefTag(p)} ${learnTag(p)} ${jobTag(p)}</div>
        ${statRows(p, eff)}

        ${meters(p)}
        <div class="muted"><b>${hl.name}</b>${fd === 0 ? '' : ': <b>' + (fd > 0 ? '+' : '') + fd + '</b> on every stat (' + [moodOn() && ml.d ? 'mood' : '', hl.d ? 'health' : ''].filter(Boolean).join(' and ') + ')'}${injOn() && !p.inj ? ' · injury risk ' + Math.max(1, Math.round(PB.injuryRisk(p, injCare()) * 100)) + '% a match' : ''}</div>
        ${p.inj ? `<div class="chip down" style="white-space:normal;text-align:left"><b>${esc(p.inj.n)}</b>: ${STAT_LONG[p.inj.k]} −${PB.INJ.pen} for ${wks(p.inj.w)}. ${PB.INJ.restDays} Rest days in a week heal a week more${p.inj.r ? ' (' + p.inj.r + ' so far)' : ''}. Playing on it can make it worse.</div>` : ''}
</div>
      ${ui.lookId === p.id ? lookCard(p) : ''}
      ${playerCard(p, role)}
      ${well}${week}${gear}${release}`;
  }

  /* ---- Staff are people. Each seat holds one person with a name and a level; the recruits list is who is looking for
     work this week. He gets better with paid weeks on the job, or at once on a course. No level is the last one. ---- */
  const SEATS = PB.STAFF_ORDER.filter(k => k !== 'field'), crewOf = k => (S.crew && S.crew[k]) || null;
  const fxRows = (k, lv) => '<div class="fx">' + PB.STAFF[k].fx(lv).map(r => `<div class="fxrow"><span>${r.l}</span><span class="track"><span class="fill" style="width:${Math.round(Math.max(0.03, Math.min(1, r.f)) * 100)}%"></span></span><b>${r.v}</b></div>`).join('') + '</div>';
  function viewStaff() {
    if (!staffOpen()) return `<h2>Staff</h2><div class="card soft"><div class="eyebrow">Locked</div><div>Staff can be hired once you win the <b>State Cup</b>.</div></div>`;
    const seats = SEATS.map(k => {
      const d = PB.STAFF[k], c = crewOf(k), lv = hired(k), cost = PB.staffCost(k, lv), off = lv > 0 && !S.staff[k], armed = ui.armed === 'go' + k;
      if (!c || !lv) return `<div class="card soft"><div class="row"><h3>${d.name}</h3><span class="tag line">Seat is empty</span></div><div class="muted">${d.blurb}</div>
        <button class="btn wide" data-act="hire" data-k="${k}" ${S.cash < cost ? 'disabled' : ''}>Hire a ${d.levels[0].toLowerCase()} · ${money(cost)}</button></div>`;
      const left = PB.staffXpNeed(lv) - (c.xp || 0);
      return `<div class="card"><div class="row"><span class="pname">${esc(c.n)}</span><span class="ovr">${lv}</span></div>
        <div><span class="tag you">${d.name}</span> <span class="tag line">${PB.staffTitle(k, lv)} · ${money(wageOf(lv))}/week</span></div>
        ${off ? '<div><span class="tag you">Sitting out this week: not paid</span></div>' : ''}
        ${fxRows(k, lv)}
        <div class="muted">Level ${lv + 1} in ${wks(Math.max(1, left))}, or a course now.</div>
        <div class="staffbtns"><button class="btn ${S.cash >= cost ? 'go' : ''}" data-act="hire" data-k="${k}" ${S.cash < cost ? 'disabled' : ''}>Course · ${moneyK(cost)}</button><button class="btn ghost" data-act="staff-go" data-k="${k}">${armed ? 'Tap again' + (k === 'mgr' ? ': sponsors leave too' : '') : 'Let go'}</button></div></div>`;
    }).join('');
    const f = PB.STAFF.field, flv = hired('field'), fmax = flv >= f.cost.length, fcost = fmax ? 0 : f.cost[flv];
    const field = `<div class="card"><div class="row"><h3>${f.name}</h3><span class="pips">${f.cost.map((_, i) => `<i class="${i < flv ? 'on' : ''}"></i>`).join('')}</span></div>
      ${flv > 0 && !S.staff.field ? '<div><span class="tag you">Closed this week: not paid</span></div>' : ''}
      <div class="muted"><b>${flv ? f.levels[flv - 1] + ' · ' + money(wageOf(flv)) + ' a week' : 'No home field'}</b><br>${flv ? f.now(flv) : f.blurb}${fmax ? '' : '<br><b>Next: ' + f.levels[flv] + ' · ' + money(wageOf(flv + 1)) + ' a week.</b> ' + f.now(flv + 1)}</div>
      <button class="btn wide" data-act="hire" data-k="field" ${fmax || S.cash < fcost ? 'disabled' : ''}>${fmax ? 'Fully upgraded' : (flv ? 'Upgrade' : 'Get one') + ' · ' + money(fcost)}</button></div>`;
    if (!S.staffMarket) S.staffMarket = PB.genStaffMarket(R, Math.max(S.unlocked || 0, S.lg ? S.lg.div : 0) + (S.season || 1) - 1, 4);   // a team that already had staff sees recruits straight away
    const mk = S.staffMarket;
    const recruits = mk.length ? mk.map(c => {
      const d = PB.STAFF[c.k], fee = PB.staffFee(c.k, c.lv), cur = crewOf(c.k), have = hired(c.k);
      return `<div class="card">
        <div class="row"><span class="pname">${esc(c.n)}</span><span class="ovr">${c.lv}</span></div>
        <div><span class="tag you">${d.name}</span> <span class="tag line">${PB.staffTitle(c.k, c.lv)} · ${money(wageOf(c.lv))}/week</span></div>
        ${fxRows(c.k, c.lv)}
        <div class="muted">${cur && have ? (c.lv > have ? 'Better than ' : c.lv === have ? 'The same level as ' : 'Not as good as ') + esc(cur.n) + ' (level ' + have + ').' : 'That seat is empty.'}</div>
        <button class="btn wide ${S.cash >= fee && c.lv > have ? 'go' : ''}" data-act="staff-sign" data-id="${c.id}" ${S.cash < fee ? 'disabled' : ''}>Sign · ${money(fee)}</button></div>`;
    }).join('') : '<p class="muted" style="margin:0">Nobody is looking for work this week.</p>';
    return `<div class="row"><h2>Your staff${info('staff')}</h2><span class="tag line">Wages ${money(wageBill())}/week</span></div><div class="staffgrid">${seats}${field}</div>
      <div id="staffrecruits"><h2>Staff recruits</h2><div class="staffgrid">${recruits}</div></div>`;
  }


  // Last week's money in one line, with the breakdown one tap away. Shown once there are wages to think about.
  // Profit and loss statement for the week just finished: revenue and expenses by category, and under each one
  // who or what the money was. Older saves have totals only.
  /* ---- The books: a profit and loss statement over three periods, and a balance sheet as of now.
     Money you spend on things you keep (gear, buildings, partner versions) is not an expense: it leaves the profit
     alone and shows up on the balance sheet. That is the difference between this and the weekly card below. ---- */
  const BK_REV = ['Day jobs', 'Prize money', 'Sponsors', 'Merchandise', 'Complex', 'Hosting', 'Achievements'];
  const BK_COGS = ['Food cost', 'Entry fees', 'Travel', 'Paint', 'Hosting'];                                   // cost of goods sold: what it cost to earn that revenue (the food, getting into events, putting your own event on)
  const BK_EXP = ['Staff wages', 'Player signings', 'Player careers', 'Hiring and upgrades', 'Advertising'];   // what it cost to run the team whether or not anything was earned
  const BK_NAME = { 'in:Complex': 'Food stands', 'out:Complex': 'Buildings', 'out:Food cost': 'Food', 'out:Hosting': 'Hosting costs', 'out:Hiring and upgrades': 'Hiring & upgrades', 'out:Gear partners': 'Research' };
  const bkName = (d, c) => BK_NAME[d + ':' + c] || c;
  // One week's items as the four numbers of a profit and loss statement, plus what was bought to keep and what gear was sold.
  const bkWeek = items => { const s = f => (items || []).filter(f).reduce((a, x) => a + x.v, 0);
    const rev = s(x => x.d === 'in' && x.c !== 'Gear sold'), cogs = s(x => x.d === 'out' && BK_COGS.includes(x.c)), cap = s(x => x.d === 'out' && BK_CAP.includes(x.c)), exp = s(x => x.d === 'out') - cogs - cap, sold = s(x => x.d === 'in' && x.c === 'Gear sold');
    return { rev, cogs, gross: rev - cogs, exp, net: rev - cogs - exp, cap, sold }; };
  const BK_CAP = ['Markers and parts', WEAR, 'Complex', 'Gear partners', 'Merchandise setup'];
  const bkSum = (items, d, c) => (items || []).filter(x => x.d === d && x.c === c).reduce((a, x) => a + x.v, 0);
  // Season to date, kept by category. Added to when a week closes; starts again with each season.
  function booksAdd(items) {
    if (!items) return; const B = S.books || (S.books = { ytd: {}, wks: 0 });
    items.forEach(x => { const k = x.d + ':' + x.c; B.ytd[k] = (B.ytd[k] || 0) + x.v; }); B.wks = (B.wks || 0) + 1;
  }
  const bkYtd = (d, c) => ((S.books && S.books.ytd) || {})[d + ':' + c] || 0;
  // What is owned and owed right now. Each line says how it is valued.
  function balance() {
    const tech = S.staff.tech, dc = sponsorDisc(), sell = id => PB.ITEM[id] && PB.ITEM[id].price > 0 ? PB.sellFor(PB.ITEM[id], tech, dc) : 0;
    const gear = S.markers.reduce((a, m) => a + sell(m.model) + PB.PART_SLOTS.reduce((b, k) => b + (m[k] !== PB.STOCK[k] ? sell(m[k]) : 0), 0), 0) + Object.keys(S.bag || {}).reduce((a, id) => a + (S.bag[id] > 0 ? sell(id) * S.bag[id] : 0), 0);
    const upTo = (arr, lv) => arr.slice(0, lv).reduce((a, v) => a + v, 0), sumF = (f, lv) => { let t = 0; for (let i = 0; i < lv; i++) t += f(i); return t; };
    const team = upTo(PB.GEAR_COST, S.gear.cleats) + upTo(PB.GEAR_COST, S.gear.mask) + ['grip', 'sup', 'glare', 'fog', 'air', 'jersey', 'pants', 'pads'].reduce((a, k) => a + upTo((PB.SHOE[k] || PB.MASK[k] || PB.UNI[k]).map(x => x.cost), (S.gear[k] || 0) + 1), 0);
    const build = CX_ORDER.reduce((a, k) => { const l = cxLv(k), o = Math.min(l, ((S.cx && S.cx.old) || {})[k] || 0); return a + upTo(CX_OLD[k], o) + sumF(i => cxCost(k, i), l) - sumF(i => cxCost(k, i), o); }, 0)
      + (() => { const n = cxCrew(), o = Math.min(n, (S.cx && S.cx.oldCrew) || 0); return upTo(CX_OLD.crew, o) + upTo(BUILDER_COST, n) - upTo(BUILDER_COST, o); })() + (S.cx && S.cx.turf === 'paid' ? TURF_COST : 0) + (() => { const n = chefLv(), o = Math.min(n, (S.cx && S.cx.chefOld) || 0); return sumF(chefOldCost, o) + sumF(chefCost, n) - sumF(chefCost, o); })() + upTo(MERCH.map(m => m.cost), (S.merch || 0) + 1);
    const labs = PB.LAB_ORDER.reduce((a, k) => { const v = PB.labVer(S.gear, k), o = (S.gear.projs || {})[k]; return a + sumF(PB.labCost, v) + Math.round(PB.labCost(v) * Math.min(1, (o && o.d) || 0)); }, 0);
    const held = S.tour && S.tour.host && !S.tour.done ? S.tour.host.plan.purse : 0;
    const A = [{ l: 'Cash', v: S.cash, how: '' }, { l: 'Markers and parts', v: gear, how: 'what they would sell for today' }, { l: WEAR, v: team, how: 'at cost' }, { l: 'Complex', v: build, how: 'at cost' }, { l: 'Research', v: labs, how: 'at the steady price' }, { l: 'Purse set aside', v: held, how: 'yours again if you win' }].filter(x => x.v || x.l === 'Cash');
    const due = wageBill(), ads = S.ads ? adCost(S.ads) : 0;
    const Li = [{ l: 'Wages due next payday', v: due }, { l: 'Adverts ordered', v: ads }, { l: 'Research this week', v: labBill() }].filter(x => x.v);
    const ta = A.reduce((a, x) => a + x.v, 0), tl = Li.reduce((a, x) => a + x.v, 0);
    return { A, L: Li, ta, tl, net: ta - tl };
  }
  // What can be spent this week without missing a wage, an advert bill or the next entry fee.
  const safeSpend = () => Math.max(0, S.cash - wageBill() - (S.ads ? adCost(S.ads) : 0) - labBill() - (lg() ? 0 : feeFor(S.unlocked, 3)));
  function booksCard() {
    if (S.ob || ui.tour >= 0 || (S.week || 1) < 2) return '';
    if (pnlCard()) return '';   // the week's profit and loss carries the Books button (Tray, 12/28: drop "Safe to spend")
    return `<div class="card"><div class="row"><h2>Money</h2><button class="btn small" data-act="books" data-k="pl">Finance</button></div></div>`;
  }
  function viewFin() {
    if ((S.week || 1) < 2) return `<h2>Finance</h2>${lockBox('The books', 'Week 2')}`;
    if (!ui.books) ui.books = 'pl';
    return viewBooks();
  }
  function viewBooks() {
    const tabs = `<div class="seg" style="grid-template-columns:repeat(3,1fr)">${[['pl', 'Profit'], ['lob', 'By business'], ['bs', 'Balance']].map(([k, l]) => `<button data-act="books" data-k="${k}" aria-pressed="${ui.books === k}">${l}</button>`).join('')}</div>`;
    const head = `<button class="btn small ghost" data-act="books" data-k="" style="align-self:flex-start">‹ HQ</button><div class="row"><h2>The books${info('books')}</h2><span class="tag line">Week ${S.week || 1}</span></div>${tabs}`;
    const m = v => v ? moneyK(v) : '<span class="muted">–</span>';
    if (ui.books === 'bs') {
      const b = balance(), row = x => `<div class="bkrow two"><span>${x.l}${x.how ? `<small>${x.how}</small>` : ''}</span><b>${money(x.v)}</b></div>`;
      return `${head}<div class="card bk"><div class="eyebrow">What you own</div>${b.A.map(row).join('')}<div class="bkrow two tot"><span>Total</span><b>${money(b.ta)}</b></div>
        <div class="eyebrow">What you owe</div>${b.L.length ? b.L.map(row).join('') : '<div class="muted">Nothing.</div>'}${b.L.length ? `<div class="bkrow two tot"><span>Total</span><b>${money(b.tl)}</b></div>` : ''}
        <div class="bkrow two net"><span>Team net worth</span><b>${money(b.net)}</b></div></div>`;
    }
    if (ui.books === 'lob') {
      // Profit by line of business (Tray 12/28: "what's making money and what's losing money by decision"). Each line is what it
      // brought in less what it took to earn it; what the whole team shares comes off at the bottom. It ties to the week's net profit.
      const P = ['a', 'b', 'y'].includes(ui.lobP) ? ui.lobP : ((S.wk || {}).items || []).length ? 'a' : 'b', now = (S.wk || {}).items || [], lastW = (S.pnl || {}).items || [], ytd = (S.books && S.books.ytd) || {};
      const amt = (d, c) => P === 'a' ? bkSum(now, d, c) : P === 'b' ? bkSum(lastW, d, c) : bkYtd(d, c) + bkSum(now, d, c);
      const cats = d => { const o = []; (P === 'b' ? lastW : now).forEach(x => { if (x.d === d && !o.includes(x.c)) o.push(x.c); }); if (P === 'y') Object.keys(ytd).forEach(k => { const [dd, c] = k.split(':'); if (dd === d && !o.includes(c)) o.push(c); }); return o; };
      const LOB = [{ n: 'Tournaments', r: ['Prize money'], c: ['Entry fees', 'Travel', 'Paint'], how: 'less entry, travel, paint' }, { n: 'Day jobs', r: ['Day jobs'], c: ['Player careers'] }, { n: 'Sponsors', r: ['Sponsors'], c: [] },
        { n: 'Merchandise', r: ['Merchandise'], c: ['Advertising'], how: 'less adverts' }, { n: 'Food stands', r: ['Complex'], c: ['Food cost'] }, { n: 'Hosting', r: ['Hosting', 'Entry fees'], c: ['Hosting'] }];
      const usedR = [].concat(...LOB.map(l => l.r)), usedC = [].concat(...LOB.map(l => l.c)), sum = (d, list) => list.reduce((a, c) => a + amt(d, c), 0);
      const lines = LOB.map(l => ({ n: l.n, how: l.how, rev: sum('in', l.r), cost: sum('out', l.c) })).filter(l => l.rev || l.cost);
      const otherR = sum('in', cats('in').filter(c => c !== 'Gear sold' && !usedR.includes(c))); if (otherR) lines.push({ n: 'Achievements, other', rev: otherR, cost: 0 });
      const shared = cats('out').filter(c => !BK_CAP.includes(c) && !usedC.includes(c)).map(c => ({ c, v: amt('out', c) })).filter(x => x.v);
      const seg = lines.reduce((a, l) => a + l.rev - l.cost, 0), sh = shared.reduce((a, x) => a + x.v, 0), net = seg - sh;
      const sg = v => (v < 0 ? '−' : '') + moneyK(Math.abs(v)), best = lines.slice().sort((a, b) => (b.rev - b.cost) - (a.rev - a.cost))[0], worst = lines.filter(l => l.rev - l.cost < 0).sort((a, b) => (a.rev - a.cost) - (b.rev - b.cost))[0];
      return `${head}<div class="seg" style="grid-template-columns:repeat(3,1fr)">${[['a', 'This week'], ['b', 'Last week'], ['y', lg() ? 'Season' : 'To date']].map(([k, l]) => `<button data-act="lob-p" data-k="${k}" aria-pressed="${P === k}">${l}</button>`).join('')}</div>
        <div class="card bk"><div class="bkrow headrow"><span></span><b>In</b><b>Cost</b><b>Profit</b></div>
        ${lines.length ? lines.map(l => `<div class="bkrow"><span>${l.n}${l.how ? `<small>${l.how}</small>` : ''}</span><b>${m(l.rev)}</b><b>${m(l.cost)}</b><b${l.rev - l.cost < 0 ? ' class="over"' : ''}>${sg(l.rev - l.cost)}</b></div>`).join('') : '<div class="muted">Nothing yet.</div>'}
        <div class="bkrow sub"><span>From the businesses</span><b></b><b></b><b${seg < 0 ? ' class="over"' : ''}>${sg(seg)}</b></div>
        <div class="eyebrow">Shared by the whole team</div>${shared.length ? shared.map(x => `<div class="bkrow"><span>${esc(bkName('out', x.c))}</span><b></b><b>${m(x.v)}</b><b class="over">−${moneyK(x.v)}</b></div>`).join('') : '<div class="muted">Nothing.</div>'}
        <div class="bkrow net"><span>${net >= 0 ? 'Net profit' : 'Net loss'}</span><b></b><b></b><b${net < 0 ? ' class="over"' : ''}>${sg(net)}</b></div></div>
        ${lines.length ? `<div class="card soft"><div><b>Best:</b> ${best.n}, ${sg(best.rev - best.cost)}.</div>${worst ? `<div><b>Losing money:</b> ${worst.n}, ${sg(worst.rev - worst.cost)}.</div>` : ''}${sh > seg && sh ? '<div><b>The shared costs are bigger than everything the businesses made.</b></div>' : ''}</div>` : ''}`;
    }
    const now = (S.wk || {}).items || [], lastW = (S.pnl || {}).items || [];
    const line = (d, c) => { const a = bkSum(now, d, c), b = bkSum(lastW, d, c), y = bkYtd(d, c) + a; return a || b || y ? { c, a, b, y } : null; };
    const sec = (d, cats) => cats.map(c => line(d, c)).filter(Boolean), tot = rows => ({ a: rows.reduce((s, r) => s + r.a, 0), b: rows.reduce((s, r) => s + r.b, 0), y: rows.reduce((s, r) => s + r.y, 0) });
    const rev = sec('in', BK_REV), cogs = sec('out', BK_COGS), exp = sec('out', BK_EXP), cap = sec('out', BK_CAP), sold = sec('in', ['Gear sold']), R0 = tot(rev), G0 = tot(cogs), E0 = tot(exp), C0 = tot(cap), S0 = tot(sold);
    const row = (l, r, cls, sign) => `<div class="bkrow ${cls || ''}"><span>${esc(l)}</span>${['a', 'b', 'y'].map(k => `<b${sign && r[k] < 0 ? ' class="over"' : ''}>${sign ? (r[k] < 0 ? '−' : '') + (r[k] ? moneyK(Math.abs(r[k])) : '0') : m(r[k])}</b>`).join('')}</div>`;
    const diff = (x, y2) => ({ a: x.a - y2.a, b: x.b - y2.b, y: x.y - y2.y }), none = '<div class="muted">Nothing yet.</div>';
    const gross = diff(R0, G0), prof = diff(gross, E0), cashCh = diff({ a: prof.a + S0.a, b: prof.b + S0.b, y: prof.y + S0.y }, C0);
    return `${head}<div class="card bk"><div class="bkrow headrow"><span></span><b>This week</b><b>Last week</b><b>${lg() ? 'Season' : 'To date'}</b></div>
      <div class="eyebrow">Revenue</div>${rev.map(r => row(bkName('in', r.c), r)).join('') || none}${row('Total revenue', R0, 'tot')}
      <div class="eyebrow">Cost of goods sold</div>${cogs.map(r => row(bkName('out', r.c), r)).join('') || none}${row('Total COGS', G0, 'tot')}
      ${row('Gross profit', gross, 'sub', true)}
      <div class="eyebrow">Expenses</div>${exp.map(r => row(bkName('out', r.c), r)).join('') || none}${row('Total expenses', E0, 'tot')}
      ${row('Net profit', prof, 'net', true)}
      <div class="eyebrow">Bought to keep · on the balance sheet</div>${cap.map(r => row(bkName('out', r.c), r)).join('') || none}${sold.length ? row('Gear sold', S0) : ''}
      ${row('Change in cash', cashCh, 'net', true)}</div>`;
  }
  function pnlCard() {
    const p = S.pnl; if (!p || S.tour) return '';
    const it = p.items || null, w = it ? bkWeek(it) : null;
    const inn = it ? w.rev : p.work + p.prize + p.ach + p.spon + (p.merch || 0), out = it ? w.cogs + w.exp : p.wage + p.fee + p.buys, net = inn - out;
    const row = (l, v) => v ? `<div class="row"><span class="muted">${l}</span><span>${money(v)}</span></div>` : '';
    const group = (d, pick) => { const cats = []; it.filter(x => x.d === d && pick(x.c)).forEach(x => { if (!cats.includes(x.c)) cats.push(x.c); });
      return cats.map(c => { const rows = it.filter(x => x.d === d && x.c === c).sort((a, b) => b.v - a.v), tot = rows.reduce((a, x) => a + x.v, 0);
        return `<div class="row"><b>${esc(bkName(d, c))}</b><b>${money(tot)}</b></div>` + rows.map(x => `<div class="row pnlrow"><span class="muted">${esc(x.l)}</span><span class="muted">${money(x.v)}</span></div>`).join(''); }).join(''); };
    const isCogs = c => BK_COGS.includes(c), isCap = c => BK_CAP.includes(c);
    const detail = !ui.pnlOpen ? '' : it
      ? `<div class="eyebrow">Revenue · ${money(w.rev)}</div>${group('in', c => c !== 'Gear sold') || '<div class="muted">Nothing came in.</div>'}
        ${w.cogs ? `<div class="eyebrow">Cost of goods sold · ${money(w.cogs)}</div>${group('out', isCogs)}` : ''}
        <div class="eyebrow">Expenses · ${money(w.exp)}</div>${group('out', c => !isCogs(c) && !isCap(c)) || '<div class="muted">Nothing went out.</div>'}
        <div class="row" style="border-top:2px solid var(--ink);padding-top:8px"><b>${net >= 0 ? 'Net profit' : 'Net loss'}</b><b style="color:${net >= 0 ? 'inherit' : 'var(--bad)'}">${money(Math.abs(net))}</b></div>
        ${w.cap || w.sold ? `<div class="eyebrow">Bought to keep · not in the profit${w.cap ? ' · ' + money(w.cap) : ''}</div>${group('out', isCap)}${group('in', c => c === 'Gear sold')}` : ''}`
      : '<div class="eyebrow">Revenue</div>' + row('Day jobs', p.work) + row('Prize money', p.prize) + row('Sponsors', p.spon) + row('Merchandise', p.merch) + row('Achievements', p.ach) + '<div class="eyebrow">Expenses</div>' + row('Staff wages', p.wage) + row('Entry fees', p.fee) + row('Gear, players and staff fees', p.buys) + '<div class="muted">Line-by-line detail starts with next week\'s statement.</div>';
    const top = it ? `Revenue ${money(w.rev)}${w.cogs ? ' · COGS ' + money(w.cogs) : ''} · Expenses ${money(w.exp)}` : `Revenue ${money(inn)} · Expenses ${money(out)}`;
    const line = (l, v, c) => `<div class="mfig"${c ? ` style="color:${c}"` : ''}><span>${l}</span><b>${money(v)}</b></div>`;
    return `<div class="card" id="pnlcard"><div class="mbar"><div class="mname"><h2>Money</h2><span>${p.week ? 'Week ' + p.week : 'Last week'}</span></div>${line('Revenue', it ? w.rev : inn)}${line('Cost of goods', it ? w.cogs : p.fee)}${line('Expenses', it ? w.exp : out - p.fee)}${line(net >= 0 ? 'Net profit' : 'Net loss', Math.abs(net), net >= 0 ? 'var(--good, #1b7a3a)' : 'var(--bad)')}
      <div class="mbtn"><button class="btn small ghost" data-act="pnl-toggle">${ui.pnlOpen ? 'Hide' : 'Detail'}</button><button class="btn small" data-act="books" data-k="pl">Finance</button></div></div>
      ${p.out && p.out.length ? `<div><span class="tag you">Not paid this week</span> ${esc(p.out.join(', '))}. They sit out until next payday.</div>` : ''}
      ${detail}</div>`;
  }
  function viewSponsors() {
    if (!staffOpen()) return `<h2>Sponsors</h2><div class="card soft"><div class="eyebrow">Locked</div><div>Sponsors come with a team manager. Staff can be hired once you win the <b>State Cup</b>.</div></div>`;
    const slots = S.staff.mgr, used = S.sponsors.length;
    return `<div class="row"><h2>Sponsors${info('sponsors')}</h2><span class="tag ${slots ? 'gold' : 'line'}">${used} of ${slots} signed</span></div>
      ${slots ? '' : '<p class="muted" style="margin:0"><b>Hire a team manager under Staff to sign any.</b></p>'}` + PB.SPONSORS.map(sp => {
      const on = S.sponsors.includes(sp.id), ok = S.trophies[sp.tier] > 0, room = used < slots;
      return `<div class="card ${ok ? '' : 'soft'}"><div class="row"><h3>${esc(sp.name)}</h3>${on ? '<span class="tag you">Signed</span>' : ok ? '<span class="tag gold">Wants in</span>' : '<span class="tag line">Locked</span>'}</div>
        <div class="muted">${sp.pay ? 'Pays <b>' + money(sp.pay) + '</b> every week.' : 'Takes <b>' + Math.round(sp.disc * 100) + '% off</b> every marker and part.'}<br>${ok ? 'You won the ' + esc(PB.TIERS[sp.tier].name) + '.' : 'Win the ' + esc(PB.TIERS[sp.tier].name) + ' to unlock.'}</div>
        <button class="btn wide ${on ? 'ghost' : ''}" data-act="sponsor" data-id="${sp.id}" ${on || (ok && room) ? '' : 'disabled'}>${on ? 'Drop this sponsor' : !ok ? 'Not yet' : room ? 'Sign the deal' : 'No open slot'}</button></div>`;
    }).join('') + scopeSponsor();
  }
  // The scope company. Signed here, like a sponsor, but it takes no slot and pays nothing: it opens scope research in the Lab.
  function scopeSponsor() {
    const on = signed('scope'), ok = labOpen('scope');
    return `<div class="card ${ok ? '' : 'soft'}" id="sp-scope"><div class="row"><h3>${esc(PB.LABS.scope.name)}</h3>${on ? '<span class="tag you">Signed</span>' : ok ? '<span class="tag gold">Wants in</span>' : '<span class="tag line">Locked</span>'}</div>
      <div class="muted">Unlocks <b>scope research</b>.${ok ? '' : '<br>' + esc(labWhen('scope'))}</div>
      ${on ? '<button class="btn wide ghost" data-tab="lab">The Lab</button>' : `<button class="btn wide" data-act="scope-sign" ${ok ? '' : 'disabled'}>${ok ? 'Sign the deal' : 'Not yet'}</button>`}</div>`;
  }

  /* ---------- Marker builder: one marker, always in view, with what every part would change ---------- */
  // The marker, drawn from its parts. Every barrel, feeder, trigger and tank has its own shape, and every marker
  // model its own body, so fitting a part changes what you see.
  function markerArt(m, sel) {
    const ix = k => Math.max(0, PB.CATALOG[k].findIndex(x => x.id === m[k])), bi = Math.max(0, PB.CATALOG.body.findIndex(x => x.id === m.model));
    const hot = k => sel === k ? 'stroke="var(--you)" stroke-width="3.5"' : 'stroke="#0b0d0f" stroke-width="1.6"';
    const METAL = ['#aab1b8', '#c9ced3', '#6f7780', '#2b3036', '#e7c14b'];
    const b = ix('barrel'), f = ix('feeder'), t = ix('trigger'), k = ix('tank');
    // Barrel: longer, slimmer, ported or two-tone as it gets better
    const bl = [96, 108, 142, 124, 134][b], bx = 152 - bl, bcol = ['#9aa1a8', '#c9ced3', '#8e969e', '#2b3036', '#e7c14b'][b], bh = [12, 11, 10, 9, 9][b];
    let barrel = `<rect x="${bx}" y="${55 - bh / 2}" width="${bl}" height="${bh}" rx="3" fill="${bcol}" ${hot('barrel')}/>`;
    if (b === 1 || b === 4) barrel += `<rect x="${bx + bl * 0.55}" y="${55 - bh / 2 - 1.5}" width="${bl * 0.45}" height="${bh + 3}" rx="3" fill="${b === 4 ? '#2b3036' : '#7b838b'}" stroke="#0b0d0f" stroke-width="1.2"/>`;
    if (b >= 2) barrel += [0, 1, 2, 3, 4].slice(0, b === 2 ? 5 : 4).map(i => `<circle cx="${bx + 10 + i * 9}" cy="55" r="1.7" fill="#0b0d0f"/>`).join('');
    if (b === 3) barrel += `<path d="M${bx + 50} ${55 - bh / 2} l10 ${bh} M${bx + 66} ${55 - bh / 2} l10 ${bh} M${bx + 82} ${55 - bh / 2} l10 ${bh}" stroke="#565d65" stroke-width="1.4"/>`;
    // Feeder: round gravity hopper up to a low, sharp pro loader
    const feeder = [
      `<ellipse cx="196" cy="22" rx="30" ry="15" fill="#3b4148" ${hot('feeder')}/><rect x="186" y="6" width="20" height="5" rx="2" fill="#6f7780"/>`,
      `<ellipse cx="196" cy="21" rx="35" ry="16" fill="#4a525b" ${hot('feeder')}/><circle cx="210" cy="24" r="5" fill="#e7c14b" stroke="#0b0d0f"/><rect x="184" y="4" width="24" height="5" rx="2" fill="#8e969e"/>`,
      `<path d="M160 34 L166 8 L224 6 L234 22 L226 36 Z" fill="#2b3036" ${hot('feeder')}/><circle cx="200" cy="22" r="8" fill="none" stroke="#e7c14b" stroke-width="2.5"/><circle cx="200" cy="22" r="2.5" fill="#e7c14b"/>`,
      `<path d="M162 34 L170 14 L222 12 L232 26 L226 36 Z" fill="#c9ced3" ${hot('feeder')}/><path d="M176 20 H222" stroke="#0b0d0f" stroke-width="1.5"/><circle cx="184" cy="27" r="3" fill="var(--you)"/>`,
      `<path d="M158 35 L172 12 L230 14 L240 28 L230 36 Z" fill="#14171a" ${hot('feeder')}/><path d="M176 17 L226 19" stroke="#e7c14b" stroke-width="2.5"/><path d="M180 26 L222 27" stroke="#e7c14b" stroke-width="1.5"/>`
    ][f];
    // Body: each model has its own colour, cut-outs and stripe
    const BODY = [['#5b6168', '#3b4148'], ['#4b5a48', '#2e3a2c'], ['#1f4f8a', '#143660'], ['#b9c0c7', '#8e969e'], ['#7a1f1f', '#4d1212'], ['#14171a', '#e7c14b']][bi];
    let body = `<path d="M150 42 H236 Q244 42 244 50 V62 Q244 70 236 70 H150 Q146 70 146 66 V46 Q146 42 150 42 Z" fill="${BODY[0]}" stroke="#0b0d0f" stroke-width="1.6"/><rect x="150" y="62" width="92" height="5" rx="2" fill="${BODY[1]}"/>`;
    for (let i = 0; i < Math.min(5, bi + 1); i++) body += `<rect x="${158 + i * 9}" y="47" width="5" height="10" rx="1.5" fill="${BODY[1]}"/>`;
    body += `<text x="222" y="59" text-anchor="end" font-family="Barlow Condensed, Arial Narrow, sans-serif" font-weight="700" font-size="9.5" fill="${bi === 3 ? '#14171a' : '#fff'}" letter-spacing=".04em">${esc(PB.ITEM[m.model].name.toUpperCase())}</text>`;
    const grip = `<path d="M206 70 L230 70 L238 110 L216 110 Z" fill="#14171a" stroke="#0b0d0f" stroke-width="1.6"/><path d="M212 80 l14 0 M214 88 l14 0 M216 96 l14 0" stroke="#3b4148" stroke-width="2"/>`;
    // Trigger: single blade, roller, long two-finger switch, magnetic blade
    const trigger = [
      `<path d="M190 70 L199 70 L198 84 Q192 86 190 80 Z" fill="#8e969e" ${hot('trigger')}/>`,
      `<path d="M188 70 L199 70 L198 86 Q190 89 188 81 Z" fill="#c9ced3" ${hot('trigger')}/><circle cx="193" cy="78" r="2.4" fill="#0b0d0f"/>`,
      `<path d="M178 70 L199 70 L198 88 Q184 94 180 84 Z" fill="#e7c14b" ${hot('trigger')}/><path d="M184 76 q7 4 12 0" stroke="#0b0d0f" stroke-width="1.5" fill="none"/>`,
      `<path d="M176 70 L199 70 L198 90 Q182 97 178 85 Z" fill="var(--you)" ${hot('trigger')}/><circle cx="188" cy="80" r="3" fill="#fff" stroke="#0b0d0f"/>`
    ][t];
    const guard = `<path d="M172 70 Q170 100 204 98" fill="none" stroke="#0b0d0f" stroke-width="2.2"/>`;
    // Tank: big steel bottle down to a short carbon one
    const tk = [[78, 28, '#8e969e'], [70, 25, '#c9ced3'], [70, 23, '#1d2126'], [48, 22, '#1d2126'], [62, 20, '#14171a']][k];
    let tank = `<g transform="rotate(16 240 72)"><rect x="240" y="${84 - tk[1] / 2}" width="${tk[0]}" height="${tk[1]}" rx="${tk[1] / 2}" fill="${tk[2]}" ${hot('tank')}/>`;
    if (k >= 2) tank += [0, 1, 2, 3].slice(0, k === 3 ? 2 : 4).map(i => `<path d="M${256 + i * 12} ${84 - tk[1] / 2 + 2} l8 ${tk[1] - 4}" stroke="#4a525b" stroke-width="1.6"/>`).join('');
    if (k === 4) tank += `<rect x="${240 + tk[0] - 20}" y="${84 - tk[1] / 2}" width="7" height="${tk[1]}" fill="#e7c14b"/>`;
    if (k === 1) tank += `<rect x="252" y="${84 - tk[1] / 2}" width="5" height="${tk[1]}" fill="#8e969e"/>`;
    tank += `<rect x="234" y="79" width="10" height="10" rx="2" fill="#6f7780" stroke="#0b0d0f"/></g>`;
    // Scope: a small window, a short tube, a long tube, on a rail over the barrel
    const sn = PB.SCOPE_ON ? ix('scope') : 0, sw = [0, 22, 36, 54, 40][sn], sx = 146 - sw;
    const scope = !sn ? '' : `<rect x="${sx + sw / 2 - 7}" y="42" width="14" height="8" fill="#2b3036" stroke="#0b0d0f"/>` + (sn === 1 ? `<rect x="${sx}" y="24" width="22" height="19" rx="4" fill="#14171a" ${hot('scope')}/><rect x="${sx + 5}" y="28" width="12" height="10" rx="2" fill="#4a525b"/><circle cx="${sx + 11}" cy="33" r="2" fill="#ff3b30"/>`
      : `<rect x="${sx}" y="30" width="${sw}" height="11" rx="3" fill="#14171a" ${hot('scope')}/><rect x="${sx - 5}" y="26" width="13" height="19" rx="3" fill="#2b3036" stroke="#0b0d0f"/><rect x="${sx + sw - 8}" y="28" width="10" height="15" rx="3" fill="#2b3036" stroke="#0b0d0f"/>`);
    return `<svg viewBox="0 0 320 124" role="img" aria-label="The marker with its barrel, feeder, trigger and air tank" style="height:112px;width:auto;max-width:100%;display:block;margin:0 auto">
      ${tank}${barrel}<path d="M170 44 L176 32 L216 32 L222 44 Z" fill="#14171a"/>${feeder}${body}${grip}${guard}${trigger}${scope}</svg>`;
  }

  function partDelta(m, k, x) {
    const now = PB.markerStats(m), then = PB.markerStats(Object.assign({}, m, { [k]: x.id })), tech = 0, out = [];
    const chip = (v, good, text) => { if (v) out.push(`<span class="chip ${good ? 'up' : 'down'}">${text}</span>`); };
    const sign = v => (v > 0 ? '+' : '') + v;
    chip(then.acc - now.acc, then.acc > now.acc, sign(then.acc - now.acc) + ' ACC');
    chip(then.rof - now.rof, then.rof > now.rof, sign(then.rof - now.rof) + '% FIRE');
    chip(Math.round((then.run - now.run) * 100), then.run > now.run, sign(Math.round((then.run - now.run) * 100)) + ' RUN');
    chip(then.sta - now.sta, then.sta > now.sta, sign(then.sta - now.sta) + ' STA');
    const dw = Math.round((then.wt - now.wt) * 10) / 10;
    chip(dw, dw < 0, sign(dw) + ' lb');
    chip(then.spd - now.spd, then.spd > now.spd, sign(then.spd - now.spd) + ' SPD');
    return out.join(' ') || '<span class="chip">no change</span>';
  }

  // Sounds are built in the browser (no sound files) and played the way music is, so a phone's silent switch
  // does not mute them: an impact wrench when a part goes on, a chime when something is bought.
  const SFX = {};
  function sfxClip(kind) {
    if (SFX[kind]) return SFX[kind];
    const rate = 22050, dur = kind === 'bolt' ? 0.6 : 0.3, n = Math.floor(rate * dur), buf = new Float32Array(n);
    const tone = (at, f, d, vol, shape) => { const a = Math.floor(at * rate), len = Math.floor(d * rate); for (let i = 0; i < len && a + i < n; i++) { const t = i / rate, ph = 2 * Math.PI * f * Math.pow(0.6, t / d) * t; const w = shape === 'square' ? (Math.sin(ph) > 0 ? 1 : -1) : shape === 'noise' ? Math.sin(ph) * 0.4 + (((i * 9301 + 49297) % 233280) / 116640 - 1) * 0.6 : Math.sin(ph); buf[a + i] += w * vol * Math.exp(-6 * t / d); } };
    // A part going on: metal on metal. A hard clank (a struck steel bar: partials that are not in tune with each
    // other, dying fast, with a click of noise on the strike), then a smaller latch click as it seats. No melody.
    const metal = (at, f0, d, vol) => { const a = Math.floor(at * rate), len = Math.floor(d * rate), P = [[1, 1], [2.76, 0.85], [5.4, 0.3], [8.93, 0.08]]; let sd = 12345 + Math.floor(f0), lp = 0;
      for (let i = 0; i < len && a + i < n; i++) { const t = i / rate; let w = 0; for (const [r, g] of P) w += g * Math.sin(2 * Math.PI * f0 * r * t) * Math.exp(-t * (9 + r * 5) / (d * 2.2));
        sd = (sd * 1103515245 + 12345) & 0x7fffffff; lp += (((sd / 0x7fffffff) * 2 - 1) - lp) * 0.18; w += lp * 2.2 * Math.exp(-t * 90);   // the strike: a dull thud, not a tick
        buf[a + i] += w * vol * 0.36; } };
    // Fitting a part: an impact wrench, like a tyre change. A motor whine with the hammer rattling inside it,
    // one long burst and one short one to snug it up.
    const wrench = (at, d, vol) => { const a = Math.floor(at * rate), len = Math.floor(d * rate); let sd = 4321, lp = 0, ph = 0;
      for (let i = 0; i < len && a + i < n; i++) { const t = i / rate, u = t / d;
        const hz = 34 - 8 * u, k = (t * hz) % 1, hit = Math.exp(-k * 9);                      // the hammer: about 30 knocks a second, slowing as it tightens
        ph += 2 * Math.PI * (150 + 60 * (1 - u)) / rate; const motor = (ph / Math.PI % 2) - 1;   // the motor: a rough buzz that drops as it loads up
        sd = (sd * 1103515245 + 12345) & 0x7fffffff; lp += (((sd / 0x7fffffff) * 2 - 1) - lp) * 0.45;
        const env = Math.min(1, t * 60) * Math.min(1, (d - t) * 30);
        buf[a + i] += (motor * 0.22 + lp * 0.9 * hit + Math.sin(2 * Math.PI * 620 * t) * 0.25 * hit) * env * vol * 1.05; } };
    if (kind === 'bolt') { wrench(0, 0.34, 1); wrench(0.42, 0.14, 0.9); }
    else { tone(0, 780, 0.1, 0.5, 'sine'); tone(0.1, 1170, 0.18, 0.5, 'sine'); }
    const bytes = new Uint8Array(44 + n * 2), v = new DataView(bytes.buffer), str = (o, t) => { for (let i = 0; i < t.length; i++) bytes[o + i] = t.charCodeAt(i); };
    str(0, 'RIFF'); v.setUint32(4, 36 + n * 2, true); str(8, 'WAVEfmt '); v.setUint32(16, 16, true); v.setUint16(20, 1, true); v.setUint16(22, 1, true); v.setUint32(24, rate, true); v.setUint32(28, rate * 2, true); v.setUint16(32, 2, true); v.setUint16(34, 16, true); str(36, 'data'); v.setUint32(40, n * 2, true);
    for (let i = 0; i < n; i++) v.setInt16(44 + i * 2, Math.max(-1, Math.min(1, buf[i])) * 32000, true);
    let bin = ''; for (let i = 0; i < bytes.length; i++) bin += String.fromCharCode(bytes[i]);
    return (SFX[kind] = 'data:audio/wav;base64,' + btoa(bin));
  }
  function sfx(kind) {
    if (!S || S.mute || typeof Audio === 'undefined') return;
    try { const a = new Audio(sfxClip(kind === 'bolt' ? 'bolt' : 'cash')); a.volume = 1; const pr = a.play(); if (pr && pr.catch) pr.catch(() => {}); } catch (e) { /* no sound on this device */ }
  }

  // The gear room is a maintenance bay: the rack of markers across the top, the one on the bench drawn from its
  // parts, and one row of part types. Tap a type and only those parts show.
  const bayMk = () => S.markers.find(x => x.id === (ui.marker || ui.bayMk)) || S.markers[0] || null;
  // Who carries this marker: starters first in lineup order, then the bench. A swap names the marker coming back.
  function givePanel(m, owner, rackLabel) {
    const row = q => { const qm = mkOf(q), i = slotOf(q.id), has = qm && qm.id === m.id;
      return `<button data-act="mk-assign" data-id="${q.id}" ${has ? 'disabled' : ''}><span><span class="postag">${PB.SLOT_NAME[i >= 0 ? PB.SLOTS[i] : q.pref]}</span> <b>${esc(q.name)}</b></span><span class="muted">${has ? 'has it now' : qm ? 'swap for ' + esc(mkName(qm)) : 'has a rental'}</span></button>`; };
    const st = S.players.filter(q => slotOf(q.id) >= 0).sort((a, b) => slotOf(a.id) - slotOf(b.id)), bn = S.players.filter(q => slotOf(q.id) < 0);
    return `<div class="pick who"><div class="eyebrow">Who carries ${esc(mkName(m))}?</div><div class="picksub">Starters</div>${st.map(row).join('')}${bn.length ? '<div class="picksub">Bench</div>' + bn.map(row).join('') : ''}${owner ? `<button data-act="mk-assign" data-id="0"><span><b>${rackLabel}</b></span><span class="muted">nobody carries it</span></button>` : ''}</div>`;
  }
  function viewBay(m) {
    const seg = ui.baySeg === 'new' || !m ? 'new' : ui.mkSlot;
    // The markers are a carousel: one card at a time, swipe it or use the arrows. The last stop is the shop for a new one.
    const N = S.markers.length, at = seg === 'new' || !m ? N : S.markers.findIndex(x => x.id === m.id);
    const stop = k => k < N ? `data-act="bay-mk" data-id="${S.markers[k].id}"` : 'data-act="bay-seg" data-k="new"';
    const cm = at < N ? S.markers[at] : null, co = cm && cm.pid ? byId(cm.pid) : null;
    const rack = `<div class="car" data-swipe="1"><button class="carnav" id="car-prev" ${at > 0 ? stop(at - 1) : 'disabled'} aria-label="Previous marker">‹</button>
      <div class="carmid"><b>${cm ? esc(mkName(cm)) : 'New marker'}</b><small>${cm ? (co ? esc(co.name) + ' · ' + PB.SLOT_NAME[slotOf(co.id) >= 0 ? PB.SLOTS[slotOf(co.id)] : co.pref] : 'On the rack') + ' · ' + (at + 1) + ' of ' + N : 'Buy one for the rack'}</small>
      <div class="cardots">${S.markers.map((x, k) => `<button ${stop(k)} aria-pressed="${k === at}" aria-label="${esc(mkName(x))}"></button>`).join('')}<button ${stop(N)} class="plus" aria-pressed="${at === N}" aria-label="New marker">+</button></div></div>
      <button class="carnav" id="car-next" ${at < N ? stop(at + 1) : 'disabled'} aria-label="Next marker">›</button></div>`;
    // One tab for each piece of gear. What the team wears needs no marker, so a new team can dress itself.
    const ver = k => !rung('tg') ? 'locked' : labJob(k) ? 'in the lab' : PB.labVer(S.gear, k) ? 'v' + PB.labVer(S.gear, k) : 'standard';
    const page = (k, n, sm, on) => `<button data-act="bay-seg" data-k="${k}" aria-pressed="${on}">${n}<small>${sm}</small></button>`;
    const pages = on => `<div class="seg gearseg">${page(N ? '' : 'new', 'Markers', N + ' on rack', !on)}${Object.keys(WEARS).map(k => page(k, WEARS[k], ver(k), on === k)).join('')}${page('paint', 'Paint', paintOn() ? PB.PAINT[paintNow()].n.toLowerCase() : 'locked', on === 'paint')}</div>`;
    const head = `<div class="row"><h2 style="color:inherit">Gear room</h2>${ui.marker ? '<button class="btn small ghost" data-act="mk-close">Done</button>' : ''}</div>`;
    // Every tab stands in the same frame (1/1/27, his call: they should all feel like Markers). On a computer: the piece on the left, its parts on the right.
    const frame = (main, side, end) => deskOn ? `<div class="bay"><div class="drow"><div class="dcol dmain">${main}${end || ''}</div><div class="dcol dside">${side}</div></div></div>` : `<div class="bay">${main}${side}${end || ''}</div>`;
    if (wearing()) { const q = ui.baySeg, h = head + pages(q); if (!rung('tg')) return frame(h + lockBox(WEARS[q], LADDER.find(r => r.k === 'tg').when), ''); const v = viewWear(q); return frame(h + gearBoss(q) + v.top, v.side, v.end); }
    if (ui.baySeg === 'paint') return frame(head + pages('paint') + gearBoss('paint'), shopPaint());
    const top = head + pages(false) + gearBoss('') + rack;
    if (seg === 'new') {
      const full = S.markers.length >= PB.MAX_MARKERS;
      return frame(top, `<div class="muted">A new marker comes with four stock parts and goes on the rack until you hand it to a player.</div>` + PB.CATALOG.body.map(it => { const cost = PB.priceFor(it, S.staff.tech, sponsorDisc());
        return `<div class="bayrow"><div><b>${esc(it.name)}</b><div class="muted">${itemBits(it)}</div></div><button class="btn small" data-act="buy-marker" data-model="${it.id}" ${full || S.cash < cost ? 'disabled' : ''}>${full ? 'Rack is full' : 'Buy · ' + money(cost)}</button></div>`; }).join(''));
    }
    const s = PB.markerStats(m), owner = m.pid ? byId(m.pid) : null, giving = ui.giveMk === m.id;
    if (owner && S.staff.tech) s.rof = Math.round((s.rof + 2 * PB.eLv(S.staff.tech)) * 10) / 10;
    const cell = (label, val) => `<div class="cell"><span>${label}</span><b>${val}</b></div>`;
    const give = giving ? givePanel(m, owner, 'Put it on the rack') : '';
    const bench = `<div class="bench${ui.carDir ? ' slide' + ui.carDir : ''}" data-swipe="1"><div class="row"><div><b>${esc(mkName(m))}</b><div class="muted">${owner ? 'Carried by ' + esc(owner.name) : 'On the rack, nobody is using it'}</div></div><button class="btn small ghost" data-act="mk-give" data-id="${m.id}">${giving ? 'Close' : owner ? 'Reassign' : 'Give'}</button></div>
      ${give}<div class="mk3d" id="mk3d" data-mk="${m.id}" data-sel="${seg}">${markerArt(m, seg)}</div>
      <div class="statgrid">${cell('Accuracy', '+' + s.acc)}${cell('Fire rate', '+' + s.rof + '%')}${cell('On the run', '+' + Math.round(s.run * 100))}${cell('Stamina', '+' + s.sta)}${cell('Speed', (s.spd > 0 ? '+' : '') + s.spd)}</div>
      ${!giving ? `<button class="btn small ghost" data-act="mk-sell" data-id="${m.id}" style="justify-self:start">${ui.armed === 'sellmk' + m.id ? 'Tap again to sell' : 'Sell for ' + money(PB.sellFor(PB.ITEM[m.model], S.staff.tech, sponsorDisc())) + (owner ? ' · ' + esc(first(owner.name)) + ' gets a rental' : '')}</button>` : ''}</div>`;
    ui.carDir = '';   // slide in once, not on every redraw
    const tabs = `<div class="seg" style="grid-template-columns:repeat(5,1fr)">${PB.PART_SLOTS.map(x => `<button data-act="mk-slot" data-k="${x}" aria-pressed="${seg === x}">${x === 'tank' ? 'Tank' : PB.SLOT_LABEL[x]}<small>${m[x] === PB.STOCK[x] ? 'stock' : 'upgraded'}</small></button>`).join('')}${PB.SCOPE_ON ? '' : '<button disabled class="soon">Scope<small>🔒 soon</small></button>'}</div>`;
    let list;
    {
      const cur = PB.ITEM[m[seg]];
      list = PB.CATALOG[seg].map(x => {
        const fitted = x.id === cur.id, stock = x.id === PB.STOCK[seg], have = S.bag[x.id] > 0, cost = PB.priceFor(x, S.staff.tech, sponsorDisc());
        const btn = fitted ? '<span class="tag you">Fitted</span>'
          : (stock || have) ? `<button class="btn small go" data-act="mk-fit" data-part="${x.id}">Fit${have ? ' · have ' + S.bag[x.id] : ''}</button>`
          : `<button class="btn small" data-act="mk-fit" data-part="${x.id}" ${S.cash < cost ? 'disabled' : ''}>${money(cost)}</button>`;
        return `<div class="bayrow${fitted ? ' on' : ''}"><div><b>${esc(x.name)}</b><div>${fitted ? '<span class="muted">' + itemBits(x) + '</span>' : seg === 'scope' ? '<span class="muted">' + itemBits(x) + '</span>' : partDelta(m, seg, x)}</div>${have && !fitted ? `<button class="linkbtn" data-act="sell-part" data-part="${x.id}">Sell a spare for ${money(PB.sellFor(x, S.staff.tech, sponsorDisc()))}</button>` : ''}</div>${btn}</div>`;
      }).join('');
    }
    if (seg === 'scope') list += `<div class="card"><div class="row"><b>Crosshair in the scope</b>${info('scope')}</div><div class="rets">${PB.RETICLES.map((r, i) => `<button data-act="scope-ret" data-i="${i}" aria-pressed="${(S.reticle | 0) === i}"><svg viewBox="-60 -60 120 120" aria-hidden="true">${r.d}</svg>${r.n}</button>`).join('')}</div></div>`;
    list += labLink(seg === 'scope' ? 'scope' : 'mark');
    return frame(top + bench, tabs + list);
  }
  function viewMarker(m) { return viewBay(m); }

  function partsPanel(m) {
    return PB.PART_SLOTS.map(k => {
      const it = PB.ITEM[m[k]], picking = ui.slotPick === k + m.id;
      let opts = '';
      if (picking) {
        const spare = PB.CATALOG[k].filter(x => x.id !== it.id && (x.id === PB.STOCK[k] || S.bag[x.id] > 0));
        opts = `<div class="pick" style="grid-column:1/-1">${spare.map(x => `<button data-act="install" data-mk="${m.id}" data-k="${k}" data-part="${x.id}"><span><b>${esc(x.name)}</b><br><span class="muted">${itemBits(x)}</span></span><span class="muted">${x.id === PB.STOCK[k] ? 'stock' : '×' + S.bag[x.id] + ' in bag'}</span></button>`).join('') || `<span class="muted">Nothing else to fit here. Buy a ${PB.SLOT_LABEL[k].toLowerCase()} in the Shop.</span>`}</div>`;
      }
      return `<div class="part"><div><span class="eyebrow">${PB.SLOT_LABEL[k]}</span><br><b>${esc(it.name)}</b><div class="muted">${itemBits(it)}</div></div>
        <button class="btn small ghost" data-act="slot-pick" data-k="${k + m.id}">${picking ? 'Close' : 'Swap'}</button>${opts}</div>`;
    }).join('');
  }

  // The Gear room: every piece of equipment is bought, upgraded and handed out here. Run by the gear specialist.
  function viewShop() { return viewBay(bayMk()); }

  function shopMarkers() {
    const mine = S.markers.map(m => {
      const open = ui.openMk === m.id, giving = ui.giveMk === m.id, owner = m.pid ? byId(m.pid) : null, sl = owner ? slotOf(owner.id) : -1;
      const parts = open ? partsPanel(m) : '';
      const give = giving ? givePanel(m, owner, 'Put it in the gear bag') : '';
      const sell = true ? `<button class="btn small ghost" data-act="mk-sell" data-id="${m.id}" style="align-self:flex-start">${ui.armed === 'sellmk' + m.id ? 'Tap again to sell' : 'Sell for ' + money(PB.sellFor(PB.ITEM[m.model], S.staff.tech, sponsorDisc())) + ' (parts go to the bag)'}</button>` : '';
      return `<div class="card"><div><h3>${esc(mkName(m))}</h3><div class="muted">${owner ? 'Carried by <b>' + esc(owner.name) + '</b> · ' + PB.SLOT_NAME[sl >= 0 ? PB.SLOTS[sl] : owner.pref] : 'In the gear bag, nobody is using it'}<br>${mkSummary(m)}</div></div>
        <div style="display:grid;grid-template-columns:1fr 1fr;gap:8px"><button class="btn small" data-act="mk-build" data-id="${m.id}">Upgrade parts</button><button class="btn small ghost" data-act="mk-give" data-id="${m.id}">${giving ? 'Close' : 'Give to a player'}</button></div>${give}${sell}</div>`;
    }).join('');
    const full = S.markers.length >= PB.MAX_MARKERS;
    const store = PB.CATALOG.body.map(it => `<div class="card soft"><div class="row"><h3>${esc(it.name)}</h3><span class="tag line">${lb(it.wt)}</span></div>
      <div class="muted">${itemBits(it)}</div>
      <button class="btn wide" data-act="buy-marker" data-model="${it.id}" ${full || S.cash < PB.priceFor(it, S.staff.tech, sponsorDisc()) ? 'disabled' : ''}>${full ? 'Gear bag is full' : 'Buy · ' + money(PB.priceFor(it, S.staff.tech, sponsorDisc()))}</button></div>`).join('');
    return `<h2>Your markers</h2><p class="muted" style="margin:0">Open a marker to upgrade its parts, or hand it to a player. Every pound lighter than a stock setup (${lb(PB.STOCK_WT)}) is +${PB.SPEED_PER_LB} Speed, every pound heavier is -${PB.SPEED_PER_LB}.</p>${mine}
      <h2>Buy a marker</h2><p class="muted" style="margin:0">Every marker, even the best one, comes with four stock parts: barrel, feeder, trigger and air tank. Those are upgraded separately. A new marker goes in the gear bag until you give it to a player.</p>${store}`;
  }

  function shopParts() {
    const spare = Object.keys(S.bag).filter(id => S.bag[id] > 0 && PB.ITEM[id]);
    const bag = spare.length ? spare.map(id => { const it = PB.ITEM[id]; return `<div class="part"><div><span class="eyebrow">${PB.SLOT_LABEL[it.slot]} · ×${S.bag[id]}</span><br><b>${esc(it.name)}</b><div class="muted">${itemBits(it)}</div></div><button class="btn small ghost" data-act="sell-part" data-part="${id}">Sell ${money(PB.sellFor(it, S.staff.tech, sponsorDisc()))}</button></div>`; }).join('')
      : '<div class="muted">No spare parts. Parts you buy land here until you fit them to a marker.</div>';
    const store = PB.PART_SLOTS.map(k => `<h2>${PB.SLOT_LABEL[k]}s</h2>` + PB.CATALOG[k].filter(it => it.price > 0).map(it => `<div class="card soft"><div class="row"><h3>${esc(it.name)}</h3>${S.bag[it.id] > 0 ? `<span class="tag you">×${S.bag[it.id]} in bag</span>` : ''}</div>
      <div class="muted">${itemBits(it)}</div>
      <button class="btn wide" data-act="buy-part" data-part="${it.id}" ${S.cash < PB.priceFor(it, S.staff.tech, sponsorDisc()) ? 'disabled' : ''}>Buy · ${money(PB.priceFor(it, S.staff.tech, sponsorDisc()))}</button></div>`).join('')).join('');
    return `<div class="card"><div class="eyebrow">Gear bag</div>${bag}
      <button class="btn small ghost" data-act="shop-tab" data-k="markers" style="align-self:flex-start">Fit these to a marker</button></div>${store}`;
  }

  /* ---- How the team looks, and the four gear partners. The look is free and changes nothing in play. The partners are
     where money turns into better gear past the top of the shop: one project at a time for each piece, each version a little better. ---- */
  const labJob = k => { const o = (S.gear.projs || {})[k]; return o && !o.off ? o : null; }, labPay = v => PB.labPay(v, S.staff.tech), labTime = v => PB.labTime(v, S.staff.tech);   // each piece has its own lab, so all four can run at once
  const labLv = k => PB.labLv(S.gear, k), labTier = k => Math.min(PB.TIERS.length - 1, PB.LABS[k].tier + (late() ? (k === 'shoe' || k === 'mask' ? 1 : 2) : 0));
  // New teams: the uniform partner comes with the Tri-County Classic and the shoe partner with the State Cup (his call 12/30),
  // and the mask partner with the Regional Major (12/31).
  const labOpen = k => PB.labVer(S.gear, k) > 0 || (k === 'kit' && late() ? stepPast(stepBy('tri')) : won(labTier(k)) || inDiv(labTier(k) + 1));
  const labWin = k => k === 'kit' && late() ? stepBy('tri').name : PB.TIERS[labTier(k)].name;
  const labWhen = k => k !== 'mark' && k !== 'scope' ? 'Opens when you win the ' + labWin(k) + '.' : labTier(k) === 0 ? 'Opens when you win the ' + PB.TIERS[0].name + '.' : DIV_NAME[labTier(k) + 1] ? 'Opens in the ' + DIV_NAME[labTier(k) + 1] + ' League.' : 'Opens when you win the ' + PB.TIERS[labTier(k)].name + '.';
  const lastName = n => String(n).split(' ').slice(1).join(' ') || String(n);
  // Every player wears a number. Kept on the player; nobody on the team shares one.
  function ensureNums() {
    if (!S || !S.players) return; const used = {};
    S.players.forEach(p => { if (p.num >= 1 && p.num <= 99 && !used[p.num]) used[p.num] = 1; else p.num = 0; });
    S.players.forEach(p => { if (p.num) return; let h = 7; String(p.name).split('').forEach(ch => { h = (h * 31 + ch.charCodeAt(0)) >>> 0; }); let v = 2 + h % 97; while (used[v]) v = v >= 99 ? 1 : v + 1; p.num = v; used[v] = 1; });
  }
  const swatchRow = (act, cur, extra) => `<div class="swatches">${PB.KIT_COLORS.map(c => `<button data-act="${act}" data-c="${c}" ${extra || ''} aria-pressed="${String(cur).toLowerCase() === c}" aria-label="Colour ${c}" style="background:${c}"></button>`).join('')}</div>`;
  // The flat uniform, front and back, for a device that cannot draw the 3D one.
  function kitFlat() {
    const p0 = wearer();
    return `<div class="kitpair"><canvas data-kit="front" width="300" height="340" data-num="${p0.num || 1}"></canvas><canvas data-kit="back" width="300" height="340" data-num="${p0.num || 1}" data-name="${esc(lastName(p0.name))}"></canvas></div>`;
  }
  /* ---------- What the whole team wears: uniform, shoes and masks ----------
     Each works like the marker: the piece on the turntable, a row of part tabs, and the parts of the open tab. One set
     for the whole team. Shop parts come first; the best parts, research, the design and selling it to fans open once
     that piece's partner is signed. WORN says what differs between the pieces; everything below it is shared.
     `main` is the slot that lives in S.gear under its old name and is bought with the old `gear` button. */
  const LAB_GAIN = { kit: 'new patterns and +5% merchandise', jersey: 'easier in heat and cold', pants: 'less trouble in the rain', pads: 'fewer upper-body injuries', shoe: '+1 Speed for everyone', grip: 'more grip in the mud', sup: 'fewer leg injuries', mask: '+1 Stamina for everyone', glare: 'better aim on clear days', fog: 'better aim in cold and rain', air: 'cooler heads in the heat', scope: 'every scope lighter, clearer and quicker' };
  const WEARS = { kit: 'Uniform', shoe: 'Shoes', mask: 'Masks' }, wearing = () => !!WEARS[ui.baySeg];   // the tabs for what the whole team wears
  const share = v => (v * 100).toFixed(v > 0 && v < 0.095 ? 1 : 0).replace(/\.0$/, '') + '%';
  const WORN = {
    kit: { one: 'uniform', T: PB.UNI, main: '', slots: { jersey: 'Jersey', pants: 'Pants', pads: 'Padding' }, rnd: ['kit', 'jersey', 'pants', 'pads'], free: 'colours', styles: PB.KIT_CUTS, cut: 'Neck', c2: 'Second colour', c3: 'Pants',
      what: (s, x) => s === 'jersey' ? (x.v ? `Takes away ${share(x.v)} of the heat and cold` : 'Hot in summer, cold in winter') : s === 'pants' ? (x.v ? `Takes away ${share(x.v)} of the rain and mud` : 'Soaks through in the rain') : (x.v ? `Stops ${share(x.v)} of upper-body injuries` : 'Nothing between him and the ground'),
      cells: () => [['Heat, cold', 'jersey'], ['Rain', 'pants'], ['Injuries', 'pads']].map(c => [c[0], (PB.uniFx(S.gear, c[1]) ? '−' : '') + share(PB.uniFx(S.gear, c[1]))]).concat([['Merch', '+' + labLv('kit') * 5 + '%']]) },
    shoe: { one: 'shoe', T: PB.SHOE, main: 'cleats', base: PB.SHOE.sole, stat: 'Speed', slots: { cleats: 'Sole', grip: 'Spikes', sup: 'Support' }, rnd: ['shoe', 'grip', 'sup'], free: 'laces', styles: PB.SHOE_STYLES, cut: 'Cut', c1: 'Upper', c2: 'Trim',
      what: (s, x, i) => s === 'cleats' ? `${i ? '+' + i * PB.GEAR_STEP + ' Speed' : 'Heavy and slow'} · ${x.oz} oz` : s === 'grip' ? (x.v ? `Takes away ${share(x.v)} of the mud` : 'Slides in the mud') : (x.v ? `Stops ${share(x.v)} of leg injuries` : 'No help for ankles'),
      cells: () => [['Speed', '+' + (S.gear.cleats * PB.GEAR_STEP + labLv('shoe'))], ['Weight', PB.SHOE.sole[S.gear.cleats].oz + ' oz'], ['Mud grip', share(PB.shoeGrip(S.gear))], ['Injuries', (PB.shoeSup(S.gear) ? '−' : '') + share(PB.shoeSup(S.gear))]] },
    mask: { one: 'mask', T: PB.MASK, main: 'mask', base: PB.MASK.weight, stat: 'Stamina', slots: { mask: 'Weight', glare: 'Lens', fog: 'Anti-fog', air: 'Airflow' }, rnd: ['mask', 'glare', 'fog', 'air'], free: 'colours', styles: PB.MASK_STYLES, cut: 'Shape', c1: 'Shell', c2: 'Trim',
      what: (s, x, i) => s === 'mask' ? `${i ? '+' + i * PB.GEAR_STEP + ' Stamina' : 'Heavy on the neck'} · ${x.oz} oz` : s === 'glare' ? (x.v ? `Aim ${share(x.v)} better on clear days` : 'Glare on clear days') : s === 'fog' ? (x.v ? `Stops ${share(x.v)} of the fog in cold and rain` : 'Fogs up in cold and rain') : (x.v ? `Takes away ${share(x.v)} of the heat` : 'Hot and stuffy'),
      cells: () => [['Stamina', '+' + (S.gear.mask * PB.GEAR_STEP + labLv('mask'))], ['Clear aim', '+' + share(PB.maskFx(S.gear, 'glare'))], ['Fog', (PB.maskFx(S.gear, 'fog') ? '−' : '') + share(PB.maskFx(S.gear, 'fog'))], ['Heat', (PB.maskFx(S.gear, 'air') ? '−' : '') + share(PB.maskFx(S.gear, 'air'))]] }
  };
  const signed = q => !!(S.gear.deal && S.gear.deal[q]), brand = q => PB.LABS[q].name.split(' ')[0];
  const wornKit = q => q === 'kit' ? PB.kitOf(S) : PB.kitOf(S)[q];      // the uniform's own look sits at the top of S.kit, where it always has
  const wearName = q => wornKit(q).name || (q === 'kit' ? PB.UNI.jersey[S.gear.jersey || 0].n : WORN[q].base[S.gear[WORN[q].main]].n), shoeName = () => wearName('shoe');
  const wearStep = (q, k, to) => WORN[q].T[k].slice((S.gear[k] || 0) + 1, to + 1).reduce((a, x) => a + x.cost, 0);   // going straight to a better one costs the same as one at a time
  // The arrows go from player to player, starters first, as they go from marker to marker. It is one set for the whole team,
  // so what changes is whose name and number are on it and what it does for him.
  const wearers = () => S.players.filter(p => slotOf(p.id) >= 0).sort((a, b) => slotOf(a.id) - slotOf(b.id)).concat(S.players.filter(p => slotOf(p.id) < 0));
  const wearer = () => byId(ui.wearer) || wearSig(ui.baySeg) || wearers()[0];      // starts on the man whose name is sold to fans
  const wearModel = (q, sel) => { const a = PB.kitOf(S), k = a[q], G = S.gear;
    if (q === 'kit') { const p = wearer(); return { kind: q, st: a.st, pat: a.pat, c1: a.c1, c2: a.c2, c3: a.c3, seed: a.seed, jersey: G.jersey || 0, pants: G.pants || 0, pads: G.pads || 0, num: p.num || 1, name: lastName(p.name), chest: S.name, sel, color: S.color, fill: PB.kitFill, text: PB.kitText }; }
    return q === 'shoe' ? { kind: q, st: k.st, c1: k.c1, c2: k.c2, c3: k.c3, lace: k.lace, sole: G.cleats, grip: G.grip || 0, sup: G.sup || 0, sel, color: S.color }
      : { kind: q, st: k.st, c1: k.c1, c2: k.c2, lens: PB.LENS[a.lens].c, weight: G.mask, glare: G.glare || 0, fog: G.fog || 0, air: G.air || 0, sel, color: S.color }; };
  const wearSlot = q => { const s = (ui.wearSlot || {})[q]; return s === 'look' || WORN[q].slots[s] ? s : Object.keys(WORN[q].slots)[0]; };
  function viewWear(q) {
    const w = WORN[q], slot = wearSlot(q), on = signed(q), ver = PB.labVer(S.gear, q), cell = c => `<div class="cell"><span>${c[0]}</span><b>${c[1]}</b></div>`;
    const W = wearers(), me = wearer(), at = W.indexOf(me), N = W.length, go = k => `data-act="bay-wearer" data-id="${W[k].id}"`, role = slotOf(me.id) >= 0 ? PB.SLOTS[slotOf(me.id)] : me.pref, eff = PB.effective(me, role, S.gear, mkOf(me), S.staff.tech);
    const rack = `<div class="car" data-swipe="1"><button class="carnav" id="car-prev" ${at > 0 ? go(at - 1) : 'disabled'} aria-label="Previous player">‹</button>
      <div class="carmid"><b>${esc(me.name)}</b><small>${PB.SLOT_NAME[role]} · ${at + 1} of ${N}</small>
      <div class="cardots">${W.map((x, k) => `<button ${go(k)} aria-pressed="${k === at}" aria-label="${esc(x.name)}"></button>`).join('')}</div></div>
      <button class="carnav" id="car-next" ${at < N - 1 ? go(at + 1) : 'disabled'} aria-label="Next player">›</button></div>`;
    const his = q === 'kit' ? ['Number', '#' + (me.num || 1)] : q === 'shoe' ? ['His speed', eff.spd] : ['His stam.', eff.sta];
    const bench = `<div class="bench${ui.carDir ? ' slide' + ui.carDir : ''}" data-swipe="1"><div class="row"><div><b>${esc(wearName(q))}</b>${info(q)}<div class="muted">The whole team wears it</div></div>${on ? `<span class="tag gold">${esc(brand(q))} · v${ver}</span>` : '<span class="tag">Off the shelf</span>'}</div>
      <div class="mk3d" id="mk3d" data-wear="${q}" data-sel="${slot === 'cleats' ? 'sole' : slot === 'mask' ? 'weight' : slot}">${q === 'shoe' ? '<canvas data-kit="shoe" width="440" height="230" style="max-width:280px;margin:0 auto"></canvas>' : q === 'kit' ? kitFlat() : maskArt()}</div>
      <div class="statgrid">${w.cells().concat([his]).map(cell).join('')}</div>${q === 'kit' ? '<div style="display:flex;gap:8px"><button class="btn small ghost" data-act="kit-turn" data-i="0">Front</button><button class="btn small ghost" data-act="kit-turn" data-i="1">Back</button></div>' : ''}</div>`;
    ui.carDir = '';
    const names = Object.keys(w.slots).map(k => [k, w.slots[k]]).concat([['look', 'Look']]);
    const tabs = `<div class="seg ${names.length > 4 ? 'gearseg' : ''}" ${names.length > 4 ? '' : 'style="grid-template-columns:repeat(4,1fr)"'}>${names.map(x => `<button data-act="${q}-slot" data-k="${x[0]}" aria-pressed="${slot === x[0]}">${x[1]}<small>${x[0] === 'look' ? (on ? 'yours' : w.free) : (S.gear[x[0]] || 0) > 0 ? 'upgraded' : 'stock'}</small></button>`).join('')}</div>`;
    return { top: rack + bench, side: tabs + (slot === 'look' ? wearLook(q, on) : wearParts(q, slot, on)) + labLink(q), end: wearSell(q, ver, on) };
  }
  const WEAR_CHIP = { jersey: ['−', 'heat, cold'], pants: ['−', 'rain'], pads: ['−', 'body injuries'], grip: ['−', 'mud'], sup: ['−', 'leg injuries'], glare: ['+', 'clear aim'], fog: ['−', 'fog'], air: ['−', 'heat'] };
  function wearDelta(slot, x, was, steps, stat) {
    const chip = (good, text) => `<span class="chip ${good ? 'up' : 'down'}">${text}</span>`, c = WEAR_CHIP[slot];
    if (c) return chip(1, c[0] + share(x.v - (was.v || 0)) + ' ' + c[1]);
    return chip(1, '+' + steps * PB.GEAR_STEP + ' ' + stat) + (x.oz < was.oz ? ' ' + chip(1, '−' + (was.oz - x.oz) + ' oz') : '');
  }
  function wearParts(q, slot, on) {
    const w = WORN[q], now = S.gear[slot] || 0, main = slot === w.main;
    return (main ? w.base : w.T[slot]).map((x, i) => {
      if (i < now) return '';      // what he has already passed is not worth a row
      const cost = main ? PB.GEAR_COST.slice(now, i).reduce((a, v) => a + v, 0) : wearStep(q, slot, i);
      const btn = i === now ? '<span class="tag you">Fitted</span>' : x.own && !on ? '<span class="tag">🔒 Partner</span>'
        : `<button class="btn small" ${main ? `data-act="gear" data-k="${slot}"` : `data-act="${q}-buy" data-k="${slot}"`} data-i="${i}" ${S.cash < cost ? 'disabled' : ''}>${money(cost)}</button>`;
      return `<div class="bayrow${i === now ? ' on' : ''}"><div><b>${x.n}</b>${x.own ? ' <span class="tag gold">' + esc(brand(q)) + ' only</span>' : ''}<div>${i === now ? '<span class="muted">' + w.what(slot, x, i) + '</span>' : wearDelta(slot, x, (main ? w.base : w.T[slot])[now], i - now, q === 'shoe' ? 'SPD' : 'STA')}</div></div>${btn}</div>`;
    }).join('');
  }
  function wearSell(q, ver, on) {
    if (!on) return '';
    const p = wearSig(q), out = !!(S.gear.sig && S.gear.sig[q]), open = ui.sigOpen === q, need = ver < 1 ? 'Finish one version in the Lab' : !fansOn() ? 'Win some fans' : !(S.merch > 0) ? 'Open a merch table, on Team under Sponsors' : '';
    if (need) return lockBox('Sell it to fans', need);
    const list = S.players.slice().sort((a, b) => (b.soc || 0) - (a.soc || 0));
    return `<div class="card" id="${q}sell"><div class="row"><div><div class="eyebrow">Sold to fans${info('sell')}</div><b>${out ? money(wearPay(q)) + ' a week' : 'Not on sale yet'}</b></div>${out ? `<button class="btn small ghost" data-act="${q}-sigopen">${open ? 'Close' : 'Change name'}</button>` : ''}</div>
      ${out ? `<div class="muted">${p ? esc(wearName(q)) + ' · ' + esc(p.name) + ' #' + (p.num || '') : 'The player on it has left. Pick a new name.'}</div>` : ''}
      ${!out || open || !p ? `<div class="eyebrow">Whose name goes on it?</div><div class="fgrid">${list.map(x => `<button class="btn small ${p && p.id === x.id ? 'go' : 'ghost'}" data-act="${q}-sig" data-id="${x.id}"><b>${esc(first(x.name))} #${x.num || ''}</b><small>${money(wearEarn(q, x))} a week</small></button>`).join('')}</div>` : ''}</div>`;
  }
  function wearLook(q, on) {
    const a = PB.kitOf(S), k = wornKit(q), w = WORN[q];
    const free = q === 'kit' ? `<div class="eyebrow">Pattern</div>
      <div class="fgrid four">${PB.KIT_PATS.map(x => { const lock = x.lv > labLv('kit'); return `<button class="btn small ${k.pat === x.k ? 'go' : 'ghost'}" data-act="kit-pat" data-k="${x.k}" ${lock ? 'disabled' : ''}><b>${x.n}</b><small>${lock ? 'Design +' + x.lv : '&nbsp;'}</small></button>`; }).join('')}</div>
      <div class="eyebrow">Second colour</div>${swatchRow('kit-c2', k.c2)}` : q === 'shoe' ? `<div class="eyebrow">Laces</div><div class="fgrid four">${PB.SHOE_LACES.map((n, i) => `<button class="btn small ${k.lace === i ? 'go' : 'ghost'}" data-act="shoe-lace" data-i="${i}"><b>${n}</b></button>`).join('')}</div>${swatchRow('shoe-c', k.c3, 'data-w="c3"')}`
      : `<div class="eyebrow">Lens</div><div class="swatches">${PB.LENS.map((l, i) => `<button data-act="kit-lens" data-i="${i}" aria-pressed="${a.lens === i}" aria-label="${l.n} lens" style="background:${l.c}"></button>`).join('')}</div>
        ${on ? '' : `<div class="fgrid two"><button class="btn small ${a.shell ? 'ghost' : 'go'}" data-act="kit-shell" data-i="0"><b>Black mask</b></button><button class="btn small ${a.shell ? 'go' : 'ghost'}" data-act="kit-shell" data-i="1"><b>Team colour mask</b></button></div>`}`;
    if (!on) return `<div class="card">${free}</div>${lockBox('Your own design', 'Sign the ' + w.one + ' partner')}`;
    return `<div class="card"><div class="shoerow"><label for="${q}-name">Name it<input type="text" id="${q}-name" maxlength="18" value="${esc(k.name)}" placeholder="${esc(first(S.name))} One" autocomplete="off" style="color:#14171a;background:#fff"></label><button class="btn small" data-act="${q}-name">Save</button></div>
      ${ui.wearErr === q ? '<div style="color:var(--bad)">Pick another name.</div>' : ''}
      <div class="eyebrow">${w.cut}</div><div class="fgrid four">${w.styles.map((n, i) => `<button class="btn small ${k.st === i ? 'go' : 'ghost'}" data-act="${q}-st" data-i="${i}"><b>${n}</b></button>`).join('')}</div>
      ${q === 'kit' ? `<div class="eyebrow">${w.c3}</div>${swatchRow('kit-c', k.c3, 'data-w="c3"')}` : `<div class="eyebrow">${w.c1}</div>${swatchRow(q + '-c', k.c1, 'data-w="c1"')}<div class="eyebrow">${w.c2}</div>${swatchRow(q + '-c', k.c2, 'data-w="c2"')}`}${free}</div>`;
  }
  // The flat mask, for a device that cannot draw the 3D one.
  function maskArt() {
    const a = PB.kitOf(S), k = a.mask;
    return `<svg viewBox="0 0 200 130" role="img" aria-label="The team mask" style="max-width:240px;margin:0 auto;display:block"><path d="M45 22 Q100 4 155 22 L160 66 Q150 104 118 120 L82 120 Q50 104 40 66 Z" fill="${k.c1}" stroke="#5a636c" stroke-width="2"/><path d="M52 32 Q100 16 148 32 L150 60 Q124 68 108 60 L100 52 L92 60 Q76 68 50 60 Z" fill="${PB.LENS[a.lens].c}" stroke="${k.c2}" stroke-width="4"/>${[0, 1, 2].map(i => `<path d="M${80 + i * 2} ${80 + i * 11} H${120 - i * 2}" stroke="${k.c2}" stroke-width="4"/>`).join('')}</svg>`;
  }
  /* ---------- The gear specialist runs the Gear room (1/1/27) ----------
     He stands at the top of every tab with one pick for that tab and a button that does it. Level 1 knows the shop.
     Level 2 reads the weather at the next event. Level 3 knows the partner's parts and which research pays.
     A pick is the most wins for the money that still leaves the next entry fee. WINS is what one whole unit of each
     thing was worth per 100 even 3 v 3 matches, by weather, over 9,000 simulated matches a step; `all` counts always. */
  const WINS = { spd: { all: 0.23 }, sta: { all: 0.2 }, acc: { all: 0.55 }, grip: { rain: 5.5 }, pants: { rain: 6 }, glare: { clear: 84 }, fog: { cold: 8.4, rain: 2.4 }, air: { hot: 3.4 }, jersey: { cold: 7, hot: 3 }, sup: { all: 2 }, pads: { all: 3 } };
  const WX_BASE = { clear: 0.45, rain: 0.15, wind: 0.15, hot: 0.125, cold: 0.125 };
  function nextEvent() {
    if (S.tour && S.tour.field) return { wx: S.tour.field.wx || 'clear', n: S.tour.league ? 'league night' : 'this event' };
    const i = S.lg ? S.lg.div : S.unlocked; return { wx: fieldOf(i).wx || 'clear', n: S.lg ? 'league night' : 'the ' + PB.TIERS[i].name };
  }
  const winsOf = (k, d, wx) => { const t = WINS[k]; if (t.all) return t.all * d; return d * Object.keys(t).reduce((a, w) => a + t[w] * (wx ? 0.35 * WX_BASE[w] + (w === wx ? 0.65 : 0) : WX_BASE[w]), 0); };
  const gearFx = (k, G) => PB.SHOE[k] ? (k === 'grip' ? PB.shoeGrip(G) : PB.shoeSup(G)) : PB.MASK[k] ? PB.maskFx(G, k) : PB.uniFx(G, k);
  function wearPick(q, lv) {
    const w = WORN[q], on = signed(q), ev = nextEvent(), wx = lv >= 2 ? ev.wx : '', budget = S.cash - PB.feeFor(S, S.unlocked), list = [];
    Object.keys(w.slots).forEach(s => {
      const now = S.gear[s] || 0, main = s === w.main, next = (main ? w.base : w.T[s])[now + 1]; if (!next || (next.own && (!on || lv < 3))) return;
      const cost = main ? PB.GEAR_COST[now] : next.cost, key = main ? (q === 'shoe' ? 'spd' : 'sta') : s, d = main ? PB.GEAR_STEP : gearFx(s, Object.assign({}, S.gear, { [s]: now + 1 })) - gearFx(s, S.gear);
      list.push({ gain: winsOf(key, d, wx), cost, name: next.n.toLowerCase(), why: w.what(s, next, now + 1), wet: !!(wx && WINS[key][wx]), slot: s, attr: main ? `data-act="gear" data-k="${s}" data-i="${now + 1}"` : `data-act="${q}-buy" data-k="${s}" data-i="${now + 1}"` });
    });
    const best = a => a.slice().sort((x, y) => y.gain / y.cost - x.gain / x.cost)[0], can = best(list.filter(x => x.cost <= budget)), p = can || best(list);
    if (!p) return lv < 3 && on ? { say: 'I have nothing better for you in the shop. Send me on a course and I can do more.', btn: 'Train him', attr: 'data-act="boss-staff"' } : { say: 'The shop has nothing better. The next step up is the Lab.', btn: 'The Lab', attr: 'data-tab="lab"' };
    const sky = lv >= 2 && p.wet ? `${PB.WX[wx].name === 'Hot' ? 'Heat' : PB.WX[wx].name === 'Clear' ? 'Clear skies' : PB.WX[wx].name} at ${ev.n}. ` : '';
    return can ? { say: `${sky}I want the ${p.name}.`, why: p.why, btn: money(p.cost), attr: p.attr, go: 1 } : { say: `${sky}Save ${money(p.cost)} for the ${p.name}.`, why: p.why + '. That still leaves the next entry fee.' };
  }
  function markPick(lv) {
    const a = PB.markerPick(S), budget = S.cash - PB.feeFor(S, S.unlocked), cap = t => t.replace(/^./, c => c.toUpperCase());
    if (a && a.act && a.cost == null) return { say: a.text, btn: a.label, attr: 'data-act="boss-mark"', go: 1 };                     // something he already owns, doing nothing
    if (a && a.cost != null) return a.can ? { say: 'I want ' + a.text.split(': ')[0] + '.', why: cap(a.text.split(': ').slice(1).join(': ')), btn: money(a.cost), attr: 'data-act="boss-mark"', go: 1 } : { say: `Save ${money(a.cost)} for ${a.text.split(': ')[0]}.`, why: cap(a.text.split(': ').slice(1).join(': ')) };
    return { say: 'Every marker your starters carry is fully built.' };
  }
  function paintPick() {
    const k = paintNow(), up = k === 'prac' ? 'std' : k === 'std' ? 'trn' : '', budget = S.cash - PB.feeFor(S, S.unlocked), P = up && PB.PAINT[up];
    if (!up) return { say: 'Best paint there is. Keep it stocked.' };
    if (S.paint[up] > 0) return { say: `We have ${P.n.toLowerCase()} paint sitting here. Shoot it.`, why: P.says, btn: 'Use it', attr: `data-act="paint-use" data-k="${up}"`, go: 1 };
    return budget >= P.price * 3 ? { say: `I want ${P.n.toLowerCase()} paint.`, why: P.says, btn: money(P.price), attr: `data-act="boss-paint" data-k="${up}"`, go: 1 } : { say: `${PB.PAINT[k].n} paint will do until there is more in the bank.` };
  }
  function gearBoss(t) {
    if (!staffOpen() || (t === 'lab' && !PB.LAB_ORDER.some(labOpen)) || (WORN[t] && !rung('tg')) || (t === 'paint' && !paintOn())) return '';
    const lv = S.staff.tech || 0, c = (S.crew && S.crew.tech) || null;
    if (!lv) return hired('tech') ? `<div class="card" id="gearboss"><div class="eyebrow">${t === 'lab' ? 'The Lab' : 'Gear room'}</div><b>${esc((c && c.n) || 'Your gear specialist')} is sitting out until his wage is paid.</b><button class="btn small" data-act="boss-staff">Go to staff</button></div>`
      : `<div class="card" id="gearboss"><div class="eyebrow">${t === 'lab' ? 'The Lab' : 'Gear room'}</div><b>Nobody is running this room.</b><div class="muted">A gear specialist tells you what to ${t === 'lab' ? 'research' : 'buy'} and makes research cheaper.</div><button class="btn small go" data-act="boss-staff">Hire one</button></div>`;
    const p = WORN[t] ? wearPick(t, lv) : t === 'paint' ? paintPick() : t === 'lab' ? labPick(lv) : markPick(lv), learn = lv < 2 ? 'Level 2: weather' : lv < 3 ? 'Level 3: research' : 'Research −' + Math.round(100 * PB.labOff(lv)) + '%';
    return `<div class="card" id="gearboss"><div class="row"><div><div class="eyebrow">Run by ${esc((c && c.n) || 'your gear specialist')}</div><span class="muted">Gear specialist · level ${lv}</span></div><span class="tag ${lv >= 3 ? 'gold' : ''}">${learn}</span></div>
      <div class="row"><div><b>“${esc(p.say)}”</b>${p.why ? `<div class="muted">${esc(p.why)}</div>` : ''}</div>${p.btn ? `<button class="btn small ${p.go ? 'go' : ''}" id="bossgo" ${p.attr}>${esc(p.btn)}</button>` : ''}</div></div>`;
  }
  /* ---------- The Lab (1/1/27): everything research and development ----------
     His call: research is its own part of the game, so it gets its own page and the Gear room goes back to being a shop.
     Partners sign here, each lab is pointed at one thing, and one weekly amount pays for all of it (S.rd). A project is
     { f: what it works on, d: how much of the next version is done, off: stopped }. Numbers are in PB.labPace. */
  const labReady = k => k === 'mark' ? labOpen(k) : signed(k), labRuns = () => PB.LAB_ORDER.filter(k => labReady(k) && labJob(k));
  const labRate = k => { const v = PB.labVer(S.gear, k); return labPay(v) / labTime(v); }, labSteady = () => labRuns().reduce((a, k) => a + labRate(k), 0);
  const labBill = () => labRuns().length ? S.rd || 0 : 0, labPaceNow = () => PB.labPace(S.rd || 0, labSteady());
  const labLeft = (k, pace) => { const o = labJob(k); return !o ? 0 : o.d >= 1 ? 1 : pace > 0 ? Math.max(1, Math.ceil((1 - o.d) * labTime(PB.labVer(S.gear, k)) / pace - 1e-9)) : 0; };
  const labStep = (v, up) => { const L = PB.LAB_STEPS; return up > 0 ? L.find(x => x > v) || v : L.slice().reverse().find(x => x < v) || 0; };
  const labFair = () => { const n = labSteady(); return PB.LAB_STEPS.find(x => x >= n * 0.98) || 0; };
  const LAB_TRACK = { kit: 'Design', shoe: 'Speed', mask: 'Weight', mark: 'Accuracy', scope: 'Quality' }, labTracks = k => k === 'mark' || k === 'scope' ? [k] : WORN[k].rnd;
  const trackName = (k, f) => f === k ? LAB_TRACK[k] : WORN[k].slots[f], trackGain = (k, f) => LAB_GAIN[f] || PB.LABS[k].gain;
  const whenShort = k => labWhen(k).replace(/^Opens (when you )?/, '').replace(/\.$/, '');
  // A week in the Lab. Wages come first: if the money is not there for both, nobody works and nothing is charged.
  function labWeek() {
    S.labDone = []; S.labDry = 0;
    const run = labRuns(), bill = labBill(), pay = bill > 0 && S.cash >= bill + wageBill(), pace = pay ? labPaceNow() : 0;
    if (bill > 0 && !pay) S.labDry = 1;
    if (pay) { S.cash -= bill; book('out', 'Gear partners', 'The Lab', bill); }
    run.forEach(k => {
      const o = labJob(k); o.d += pace / labTime(PB.labVer(S.gear, k));
      for (let n = 0; o.d >= 1 - 1e-9 && n < 40; n++) {      // money left over goes into the next version
        const v = PB.labVer(S.gear, k); o.d = Math.max(0, o.d - 1) * labPay(v) / labPay(v + 1);
        S.gear.lab = Object.assign({}, S.gear.lab, { [o.f]: labLv(o.f) + 1 });
        const was = S.labDone.find(x => x.k === k); if (was) was.lv = v + 1; else S.labDone.push({ k, f: o.f, lv: v + 1 });
      }
    });
  }
  // The way in from a piece of gear: one line that says what its lab is doing.
  function labLink(k) {
    const o = labJob(k), ver = PB.labVer(S.gear, k), left = o && labReady(k) ? labLeft(k, labPaceNow()) : 0;
    const say = !labOpen(k) ? '🔒 Opens: ' + whenShort(k) : !labReady(k) ? brand(k) + ' wants to sign' : o ? trackName(k, o.f) + (left ? ' · ' + wks(left) + ' left' : ' · no money set') : 'Nothing running';
    return `<button class="bayrow lablink" data-tab="lab"><span><b>Research${ver ? ' · v' + ver : ''}</b><span class="muted">${esc(say)}</span></span><b>The Lab ›</b></button>`;
  }
  // What the specialist would research next: most wins for the money, judged on a whole season's weather.
  function labPick(lv) {
    const un = PB.LAB_ORDER.find(k => labOpen(k) && !labReady(k));
    if (un === 'scope') return { say: `${brand(un)} wants to sign with us, and it costs nothing. Say yes.`, btn: 'Sponsors', attr: 'data-act="new-go" data-k="sponsors"', go: 1 };
    if (un) return { say: `${brand(un)} wants to sign with us, and it costs nothing. Say yes.`, btn: 'Sign', attr: `data-act="${un}-sign"`, go: 1 };
    if (lv < 3) return { say: 'Send me on a course and I can pick the research too.', btn: 'Train him', attr: 'data-act="boss-staff"' };
    const list = []; PB.LAB_ORDER.filter(k => labReady(k) && !labJob(k)).forEach(k => labTracks(k).forEach(f => { if (f === 'scope') return;      // it helps his aim, not the computer's sums
      const design = f === 'kit', cash = design ? Math.round(merchBase() * PB.LAB_MERCH / (1 + PB.LAB_MERCH * labLv('kit')) / 10) * 10 : 0; if (design && !cash) return;
      const up = Object.assign({}, S.gear, { lab: Object.assign({}, S.gear.lab, { [f]: labLv(f) + 1 }) });
      list.push({ k, f, gain: (design ? cash / 50 : f === k ? winsOf({ shoe: 'spd', mask: 'sta', mark: 'acc' }[k], 1) : winsOf(f, gearFx(f, up) - gearFx(f, S.gear))) / labPay(PB.labVer(S.gear, k)), why: design ? `About ${money(cash)} more a week from fans` : trackGain(k, f).replace(/^./, c => c.toUpperCase()) }); }));
    const p = list.sort((a, b) => b.gain - a.gain)[0];
    if (labRuns().length && !S.rd) return { say: 'The labs are set. They need money to start.', btn: money(labFair()) + ' a week', attr: 'data-act="rd-fair"', go: 1 };
    if (p) return { say: `I want ${{ kit: 'uniform', shoe: 'shoe', mask: 'mask', mark: 'marker' }[p.k]} research: ${trackName(p.k, p.f).toLowerCase()}.`, why: p.why, btn: 'Start', attr: `data-act="rd-on" data-k="${p.k}" data-f="${p.f}"`, go: 1 };
    return { say: labReady('scope') && !labJob('scope') ? 'Every other lab is working. Scopes are your call.' : 'Every lab is working.' };
  }
  // What a dollar buys, drawn: the line climbs fast, then flattens. The dot is where he is now.
  function labCurve() {
    const st = labSteady(), W = 300, H = 92, top = PB.labPace(4, 1), X = r => 8 + (W - 16) * Math.min(4, r) / 4, Y = r => H - 8 - (H - 22) * PB.labPace(Math.min(4, r), 1) / top, r = st ? (S.rd || 0) / st : 0;
    let p = ''; for (let i = 0; i <= 40; i++) { const t = i * i / 400; p += (i ? 'L' : 'M') + X(t).toFixed(1) + ' ' + Y(t).toFixed(1); }
    return `<svg class="labcurve" viewBox="0 0 ${W} ${H}" role="img" aria-label="More money, more speed, a little less each time"><path d="M${X(1)} ${H - 8}V${Y(1)}" class="st"/><text x="${X(1) + 5}" y="${H - 12}">steady</text><path d="${p}" class="ln"/>${st ? `<circle cx="${X(r)}" cy="${Y(r)}" r="7"/>` : ''}</svg>`;
  }
  function labDial() {
    const run = labRuns(), rd = S.rd || 0, pace = labPaceNow(), fair = labFair(), word = !run.length ? 'Pick something to work on' : !rd ? 'No money, no progress' : pace < 0.7 ? 'Slow and cheap' : pace < 1.4 ? 'Steady' : pace < 2.2 ? 'Fast' : 'Flat out';
    return `<div class="labdial"><div class="row"><span class="eyebrow">Spend a week</span><b class="labword">${word}</b></div>
      <div class="labset"><button data-act="rd" data-d="-1" aria-label="Spend less" ${rd ? '' : 'disabled'}>−</button><b class="num" id="rdnow">${money(rd)}</b><button data-act="rd" data-d="1" aria-label="Spend more">+</button></div>
      <div class="labhow">Tap a part below to research it. <mark>Yellow</mark> is being researched, and all the yellow ones share this money. Tap it again to stop.</div>
      ${labCurve()}${run.length && rd !== fair ? `<button class="btn small labfair" data-act="rd-fair">Steady · ${money(fair)}</button>` : ''}
      ${S.labDry ? '<div class="labwarn">Last week there was not enough cash after wages, so nobody worked and nothing was charged.</div>' : run.length && rd && S.cash < rd + wageBill() ? '<div class="labwarn">Not enough cash for this and wages yet.</div>' : ''}</div>`;
  }
  const SCOPE_ART = `<svg viewBox="0 0 260 110" role="img" aria-label="A scope"><g stroke="#0b0d0f" stroke-width="2"><rect x="92" y="74" width="14" height="18" fill="#2b3036"/><rect x="152" y="74" width="14" height="18" fill="#2b3036"/><rect x="72" y="90" width="114" height="9" rx="2" fill="#3b424a"/><rect x="60" y="38" width="140" height="34" rx="5" fill="#2b3036"/><path d="M66 38 48 26H20v58h28l18-12z" fill="#3b424a"/><path d="M194 38l14-8h30v50h-30l-14-8z" fill="#3b424a"/><rect x="118" y="20" width="24" height="18" rx="3" fill="#aab1b8"/><rect x="14" y="28" width="8" height="54" rx="3" fill="#8fc4ea"/><rect x="236" y="33" width="7" height="44" rx="3" fill="#8fc4ea"/></g><path d="M78 46h62" stroke="#aab1b8" stroke-width="3" stroke-linecap="round"/></svg>`;
  const labPic = k => k === 'kit' ? '<canvas data-kit="front" width="300" height="340"></canvas>' : k === 'shoe' ? '<canvas data-kit="shoe" width="440" height="230"></canvas>' : k === 'mask' ? maskArt() : k === 'scope' ? SCOPE_ART : markerArt(S.markers[0] || PB.newMarker(0, 0, 'm1'), '');
  function labPiece(k) {
    const L = PB.LABS[k], ver = PB.labVer(S.gear, k), open = labOpen(k), ready = labReady(k), o = labJob(k), kept = (S.gear.projs || {})[k], d = Math.min(1, (kept && kept.d) || 0), left = labLeft(k, labPaceNow());
    const top = `<div class="labpic">${labPic(k)}</div><div class="row"><div><h3>${L.what}</h3><span class="muted">${esc(L.name)}</span></div>${ready ? `<span class="tag gold">v${ver}</span>` : ''}</div>`;
    if (!open) return `<div class="labcard locked" id="lab-${k}">${top}<div class="lablock">${LOCK_SVG}<span>Opens: ${esc(whenShort(k))}</span></div></div>`;
    if (!ready && k === 'scope') return `<div class="labcard offer" id="lab-scope">${top}<div>They want to build for your team only.</div><button class="btn wide go" data-act="new-go" data-k="sponsors">Sign on the Sponsors page</button></div>`;
    if (!ready) return `<div class="labcard offer" id="lab-${k}">${top}<div>They want to build for your team only.</div><button class="btn wide go" data-act="${k}-sign">Sign · free</button></div>`;
    return `<div class="labcard${o ? ' on' : ''}" id="lab-${k}">${top}
      <div class="labtracks">${labTracks(k).map(f => `<button data-act="rd-on" data-k="${k}" data-f="${f}" aria-pressed="${!!(o && o.f === f)}">${trackName(k, f)}<small>${o && o.f === f ? (S.rd || o.d >= 1 ? 'Researching' : 'Needs money') : labLv(f) ? '+' + labLv(f) : 'new'}</small></button>`).join('')}</div>
      ${o || d ? `<div class="labbar" role="img" aria-label="${Math.round(d * 100)} percent done"><i style="width:${Math.round(d * 100)}%"></i></div>` : ''}
      <div class="row"><span>${o ? esc(trackGain(k, o.f).replace(/^./, c => c.toUpperCase())) : 'Tap one to research it'}</span>${o ? `<b class="labweeks">${left ? (d >= 1 ? 'Ready this week' : 'About ' + wks(left)) : 'Waiting'}</b>` : ''}</div></div>`;
  }
  function viewLab() {
    const any = PB.LAB_ORDER.some(labReady);
    return `<div class="labpage"><div class="row"><h2>The Lab${info('labs')}</h2><span class="labtag">Research &amp; development</span></div>${gearBoss('lab')}${any ? labDial() : ''}<div class="labgrid">${PB.LAB_ORDER.map(labPiece).join('')}</div></div>`;
  }
  // Draw every uniform and shoe picture on the page. Runs after each render; a page with none costs nothing.
  function kitMount() {
    const list = document.querySelectorAll('canvas[data-kit]'); if (!list.length) return;
    const k = PB.kitOf(S);
    list.forEach(c => { const x = c.getContext && c.getContext('2d'); if (!x) return; const t = c.dataset.kit;
      if (t === 'shoe') PB.shoeDraw(x, c.width, c.height, k.shoe);
      else PB.jerseyDraw(x, c.width, c.height, k, t === 'back' ? { back: true, num: c.dataset.num, name: c.dataset.name } : { chest: S.name, num: c.dataset.num || (byId(S.lineup[0]) || {}).num }); });
  }

  // Free agents: a whole new group every day (his call 12/30). Only a free helper stays until he is signed.
  function agentDay() {
    if (S.ob) return;
    const l = PB.genMarket(R, S.unlocked, S.nextId, S.staff.scout).map(limitPlayer); S.nextId += l.length;
    S.market = (S.market || []).filter(q => q.free).concat(l); uniqueNames(S.market, S.players);
  }
  function letGo(id) {
    const who = byId(id), sub = who && subFor(who); if (!who || S.players.length <= fmtN() || (slotOf(id) >= 0 && !sub)) return false;
    S.lineup5 = null; if (slotOf(id) >= 0) S.lineup[slotOf(id)] = sub.id;
    S.players = S.players.filter(p => p.id !== id); delete S.jobBack[id]; delete S.jobs[id]; S.markers.forEach(m => { if (m.pid === id) m.pid = 0; });
    if (ui.player === id) ui.player = 0; return true;
  }
  function staffLift(k) {
    const D0 = PB.STAFF[k]; if (!D0 || !staffOpen()) return false;
    const lv = hired(k), cost = PB.staffCost(k, lv); if (S.cash < cost || (k === 'field' && lv >= D0.cost.length)) return false;
    S.cash -= cost; if (!S.hired) S.hired = Object.assign({}, S.staff); if (!S.crew) S.crew = {};
    if (k !== 'field') { if (!S.crew[k] || !lv) S.crew[k] = { n: PB.staffName(R), lv: 0, xp: 0 }; S.crew[k].lv = lv + 1; S.crew[k].xp = 0; }
    S.hired[k] = lv + 1; S.staff[k] = lv + 1; if (k === 'field' || lv) inPaper('level', D0.name, 'Now level ' + (lv + 1) + '.'); else inPaper('staff', S.crew[k].n, 'Joins as ' + D0.name.toLowerCase() + '.'); book('out', 'Hiring and upgrades', k === 'field' ? D0.name : S.crew[k].n + ' · ' + D0.name, cost);
    return true;
  }
  function signAgent(id) {
    const p = S.market.find(q => q.id === id), cost = p && !p.free ? PB.recruitCost(p) : 0;
    if (!p || S.players.length >= PB.MAX_ROSTER || S.cash < cost) return false;
    S.cash -= cost; book('out', 'Player signings', p.name, cost); S.players.push(p); inPaper('sign', p.name, 'New signing: ' + PB.SLOT_NAME[p.pref] + ', age ' + ageOf(p) + ', rated ' + PB.ovr(p) + '.'); S.market = S.market.filter(q => q !== p); const spare = S.markers.find(m => !m.pid); if (spare) spare.pid = p.id; return true;
  }
  // The roster is full: pick who makes room, weakest first, and do both in one go.
  function swapPick(p, cost) {
    const out = ui.swapOut && byId(ui.swapOut);
    const row = q => `<button class="swrow" data-act="swap-out" data-id="${q.id}" aria-pressed="${ui.swapOut === q.id}"><span><b>${esc(q.name)}</b><small>${PB.SLOT_NAME[q.pref]} · age ${ageOf(q)}${slotOf(q.id) >= 0 ? ' · starts' : ''}</small></span><span>${Math.round(q.spd)}</span><span>${Math.round(q.acc)}</span><span>${Math.round(q.sta)}</span></button>`;
    return `<div class="swap"><div class="swrow swhead"><span>Who makes room?</span><span>Spd</span><span>Acc</span><span>Sta</span></div>${S.players.slice().sort((a, b) => PB.ovr(a) - PB.ovr(b)).map(row).join('')}
      <button class="btn go wide" data-act="swap-go" data-id="${p.id}" ${out && S.cash >= cost ? '' : 'disabled'}>${out ? 'Release ' + esc(out.name) + ',<br>sign ' + esc(p.name) + (cost ? ' · ' + money(cost) : '') : 'Tap a player above'}</button><button class="btn ghost wide" data-act="swap-open" data-id="0">Never mind</button></div>`;
  }
  function shopPlayers() {
    const full = S.players.length >= PB.MAX_ROSTER, sc = S.staff.scout || 0;
    // Slim rows at the bottom (12/28): a face, a rating, his best spot. Tap one for the whole card.
    const market = S.market.map(p => {
      const cost = p.free ? 0 : PB.recruitCost(p);
      const act = full && ui.swap === p.id ? swapPick(p, cost) : full ? `<button class="btn wide" data-act="swap-open" data-id="${p.id}" ${S.cash < cost ? 'disabled' : ''}>Pick who makes room${cost ? ' · ' + money(cost) : ''}</button>` : `<button class="btn wide" data-act="sign" data-id="${p.id}" ${S.cash < cost ? 'disabled' : ''}>${p.free ? 'Sign · free' : 'Sign · ' + money(cost)}</button>`;
      return `<details class="agent fa"${(ui.shut || {})[p.id] ? '' : ' open'} data-id="${p.id}"><summary>${moodFace(p, 24)}<span class="pname">${esc(p.name)}</span>${p.free ? '<span class="tag gold">Helper · free</span>' : `<span class="tag line">${PB.SLOT_NAME[p.pref]} · age ${ageOf(p)}</span>`}<span class="ovr">${PB.ovr(p)}</span></summary>
        <div>${ageTag(p)} ${jobTag(p)}</div>${recruitRows(p)}
        ${act}</details>`;
    });
    const scout = sc >= 3 ? '' : !staffOpen() ? '<span>🔒 A scout finds more. Win the State Cup to hire staff.</span>' : `<span>${sc ? 'A better scout finds more, up to six.' : 'A scout finds more, and tells you their limits and what they want.'}</span><button class="btn small" data-act="team-tab" data-k="staff">${sc ? 'Staff' : 'Hire a scout'}</button>`;
    return `<h2>Free agents${info('agents')}</h2><div class="card soft agnote"><div class="row"><b>New players every day</b><span class="tag ${full ? 'out' : 'line'}">Roster ${S.players.length} of ${PB.MAX_ROSTER}</span></div>${scout ? `<div class="row">${scout}</div>` : ''}</div>${market.length ? market.join('') : '<p class="muted" style="margin:0">Everyone has been signed. New players come tomorrow.</p>'}`;
  }


  /* ---------- The season ----------
     Once a team has won the Backyard Brawl it joins a league. A season is twelve weeks on a set calendar:
     eight league matches against the same four rivals (each one twice), three weeks that are something else
     (training camp, sponsor day, tryouts), and finals week. The league table is ranked by win rate.
     The three grand tournaments (Regional Major, National Championship, World Cup) are invite only: finish in
     the top two and you are invited to the one above your division in finals week. The top two also go up a
     division. Backyard Brawl, County Open and State Cup stay open, on any week that is not a league match. */
  const CAL = ['L', 'L', 'C', 'L', 'L', 'S', 'L', 'L', 'T', 'L', 'L', 'G'], GRAND = 3;
  const CAL_NAME = { L: 'League match', C: 'Training camp', S: 'Sponsor day', T: 'Tryouts', G: 'Finals week' };
  const DIV_NAME = ['Backyard', 'County', 'State', 'Regional', 'National', 'World'];
  const LG_WIN = 0.2, LG_LOSS = 0.05, LG_PRIZE = [3, 1.5, 0.5, 0, 0];
  // The old tests cover the tournament rules from before seasons. They set this key to keep running those rules;
  // nothing in the game sets it.
  let CLASSIC = false; try { CLASSIC = localStorage.getItem('paintball-manager-classic') === '1'; } catch (e) { /* no storage */ }
  const lg = () => (S && S.lg) || null;
  const lgKind = () => lg() ? CAL[Math.min(CAL.length, lg().wk) - 1] : '';
  const lgMatchNo = () => CAL.slice(0, lg().wk).filter(k => k === 'L').length;       // 1..8 on a league week
  const lgPay = () => Math.round(PB.TIERS[lg().div].prize * LG_WIN / 10) * 10;
  // The grand tournament the top two are invited to: the lowest one they have never won, up to the one above their
  // division. (It used to be only the one above, which left a team that joined in a high division with no way to
  // ever play the Regional Major or the Nationals.)
  const lgGrand = () => { const up = Math.min(PB.TIERS.length - 1, lg().div + 1); if (up < GRAND) return null; for (let i = GRAND; i < up; i++) if (!((S.trophies || [])[i] > 0)) return i; return up; };
  // Why a grand tournament is shut, in one line: what gets you in and where you stand.
  function lgWhy(i) {
    const L = lg(), g0 = lgGrand(), pos = ['1st', '2nd', '3rd', '4th', '5th'][lgPos() - 1];
    if (g0 == null) return 'Invites start in the State League.';
    if (i > g0) return 'Win the ' + esc(PB.TIERS[g0].name) + ' first.';
    if (i < g0) return 'Your next invite is the ' + esc(PB.TIERS[g0].name) + '.';
    const cup = esc(PB.TIERS[GRAND - 1].name);
    if (lgKind() === 'G') return 'You finished ' + pos + ' with no ' + cup + ' win. Next season: top two, or win the ' + cup + '.';
    if (L.wild) return '<b>You are in:</b> you won the ' + cup + '. Invites go out in week ' + CAL.length + '.';
    return 'Two ways in: top two in the league (you are <b>' + pos + '</b>, ' + L.w + '–' + L.l + '), or win the ' + cup + '. Invites: week ' + CAL.length + '.';
  }
  // The four teams of a division, always the same four.
  const lgRivals = div => PB.WORLD.filter(t => t.div === div).map(t => { const e = PB.worldTeam(t.i, 5); return { name: t.name, style: t.style, players: e.players, drop: e.drop, rating: PB.worldTeam(t.i, 3).rating, world: t.i, w: 0, l: 0 }; });
  /* What the world's players have done since this team started: S.world.st[wid] = [matches, wins, points, tags, outs], on top of
     the past each one was made with. Their matches are played in the real match sim, so a tag means the same for everyone. */
  const worldCar = p => { const a = ((S.world || {}).st || {})[p.wid] || [0, 0, 0, 0, 0], v = ((S.world || {}).mvp || {})[p.wid] || [0, 0], c = p.car; return { mvp: v[0], mf: v[1], m: c.m + a[0], w: c.w + a[1], pts: c.pts + a[2], tags: c.tags + a[3], outs: c.outs + a[4], tw: c.tw }; };
  function worldNote(team, from, won, points) {      // team: the players as they stood; from: where they start in the match's numbering
    const st = (S.world = S.world || { st: {} }).st;
    team.forEach((q, k) => { if (q.wid == null) return; const i = from + k, a = st[q.wid] || (st[q.wid] = [0, 0, 0, 0, 0]);
      a[0]++; if (won) a[1]++; points.forEach(pt => { a[2]++; a[3] += pt.outs.filter(o => o.by === i).length; if (pt.outs.some(o => o.who === i)) a[4]++; }); });
  }
  function worldPlay(i, j) {
    const a = PB.worldTeam(i, 5, Math.floor(R() * 3)), b = PB.worldTeam(j, 5, Math.floor(R() * 3)), m = PB.simulateMatch(a.players, b.players, PB.oppPlan(R, a.style), PB.oppPlan(R, b.style), R, { dropA: a.drop, dropB: b.drop });
    worldNote(a.players, 0, m.won, m.points); worldNote(b.players, 5, !m.won, m.points); return m.won;
  }
  /* ---- The MVP of every tournament, every week (1/1/27). Yours comes from the final as it was played. The tournaments you
     skip play their final in the real match sim, between two world teams of that strength. The grand ones are only held in
     finals week. S.mvp = { now: this week's so far, wk: last finished week, run: who is on a streak }. ---- */
  const mvpBook = () => S.mvp || (S.mvp = { now: [], wk: null, run: {} });
  function mvpAward(row, q) {         // q: your player, or a world player with a wid. A local side's player is only a name.
    const B = mvpBook(), wk = S.week || 1, key = row.me ? 'p' + q.id : q.wid != null ? 'w' + q.wid : '';
    if (key) { const r = B.run[key]; B.run[key] = { w: wk, n: !r || r.w < wk - 1 ? 1 : r.w === wk ? r.n : r.n + 1 }; row.s = B.run[key].n; }
    const fame = PB.mvpPay('fame', row.t, row.lg, row.s);
    if (row.me) {
      const c = q.car || (q.car = {}), f = PB.mvpPay('fans', row.t, row.lg, row.s);
      c.mvp = (c.mvp || 0) + 1; c.mf = (c.mf || 0) + fame; if (!c.mv) c.mv = {}; c.mv[row.e] = (c.mv[row.e] || 0) + 1;
      if (fansOn()) { addFans(f); q.soc = Math.round((q.soc || 0) + f * 6); row.f = f; }
    } else if (q.wid != null) { if (!S.world) S.world = { st: {} }; const M = S.world.mvp || (S.world.mvp = {}), a = M[q.wid] || (M[q.wid] = [0, 0]); a[0]++; a[1] += fame; }
    B.now.push(row);
  }
  // Your tournament or league match is over. fin: the two teams of the final if you were not in it, the winner's name is t.champ.
  function mvpTour(t, ids, m, lv, opp, tier, fin) {
    if (S.ob || t.host || t.friendly || t.single) return;
    const pts = (lv.p3 || []).concat(m.points), n = ids.length;
    rivalMatch(t, ids, m, pts, opp);
    if (!t.done) return;
    const row = { e: t.league ? DIV_NAME[t.tier] + ' League' : tier.name, t: t.tier }; if (t.league) row.lg = 1;
    if (!fin) {
      const b = PB.mvpOf(pts, n); row.k = b.k;
      if (b.side === 0) { const p = byId(ids[b.at]); Object.assign(row, { me: 1, n: p.name, tm: S.name }); mvpAward(row, p); }
      else { const q = opp.players[b.at]; Object.assign(row, { n: q.name, tm: opp.name }); mvpAward(row, q); }
      return;
    }
    const x = fin[0].name === t.champ ? 0 : 1; let r = null;
    for (let k = 0; k < 8 && !(r && (r.won ? 0 : 1) === x); k++) r = PB.simulateMatch(fin[0].players, fin[1].players, PB.oppPlan(R, fin[0].style), PB.oppPlan(R, fin[1].style), R, { dropA: fin[0].drop, dropB: fin[1].drop, mode: tourMode() });
    const same = (r.won ? 0 : 1) === x, b = PB.mvpOf(r.points, n, same ? undefined : x), T = fin[b.side];
    if (same) { const z = t.rounds[t.rounds.length - 1].res[0]; z.sa = r.score[0]; z.sb = r.score[1]; }
    Object.assign(row, { k: b.k, n: T.players[b.at].name, tm: T.name }); mvpAward(row, T.players[b.at]);
  }
  // The week is over: every other tournament names its MVP, and the list goes to the paper.
  function mvpWeek() {
    if (S.ob) return;
    const B = mvpBook(), wk = S.week || 1, grand = CAL[((lg() ? lg().wk : wk) - 1) % CAL.length] === 'G';
    const all = []; PB.TIERS.forEach((x, i) => { if (i < GRAND || grand) all.push({ e: x.name, t: i, n: i < 2 ? 3 : 5 }); }); TSTEPS.forEach(x => all.push({ e: x.name, t: x.after, n: x.n, mode: PB.MODES[x.mode] ? x.mode : null }));
    all.forEach(ev => {
      if (B.now.some(r => r.e === ev.e)) return;
      const i = Math.floor(R() * 4), j = (i + 1 + Math.floor(R() * 3)) % 4, two = [i, j].map(k => PB.worldTeam(ev.t * 4 + k, ev.n, Math.floor(R() * 3)));
      const r = PB.simulateMatch(two[0].players, two[1].players, PB.oppPlan(R, two[0].style), PB.oppPlan(R, two[1].style), R, { dropA: two[0].drop, dropB: two[1].drop, mode: ev.mode });
      const b = PB.mvpOf(r.points, ev.n), q = two[b.side].players[b.at]; mvpAward({ e: ev.e, t: ev.t, k: b.k, n: q.name, tm: two[b.side].name }, q);
    });
    B.wk = { w: wk, l: B.now }; B.now = [];
    Object.keys(B.run).forEach(k => { if (B.run[k].w < wk) delete B.run[k]; });
    const V = S.riv; if (V && V.on && wk - V.on.w >= CAL.length) delete V.on;       // a season without meeting: the story is over
  }
  /* Rivalries: lose twice to a world team with the same player the best on the field, and the paper makes it a story. The
     rematch draws extra fans, twice as many for a win, and a win settles it. S.riv = { c: times by player, on, done }. */
  function rivalMatch(t, ids, m, pts, opp) {
    const V = S.riv || (S.riv = { c: {} }), on = V.on, wk = S.week || 1, w = opp.world;
    if (w == null) return;
    if (on && PB.worldPlayer(on.wid).team === w) {
      const f = PB.MVP.rival[PB.clamp(t.tier, 0, 5)] * (m.won ? 2 : 1); addFans(f);
      if (m.won) { V.done = { wid: on.wid, w: wk, f: fansOn() ? f : 0 }; delete V.c[on.wid]; delete V.on; } else { on.l++; on.w = wk; }
      return;
    }
    if (m.won) return;
    const b = PB.mvpOf(pts, ids.length), q = b.side === 1 ? opp.players[b.at] : null; if (!q || q.wid == null) return;
    V.c[q.wid] = (V.c[q.wid] || 0) + 1;
    if (!on && V.c[q.wid] >= 2) V.on = { wid: q.wid, me: ids[PB.mvpOf(pts, ids.length, 0).at], l: V.c[q.wid], w: wk };
  }
  // How many weeks until the league brings that team round again. null: not on the calendar.
  function rivalNext(team) {
    const L = lg(); if (!L) return null;
    let no = CAL.slice(0, L.wk - 1).filter(k => k === 'L').length;
    for (let w = L.wk; w <= CAL.length; w++) if (CAL[w - 1] === 'L') { if (L.res[no] == null && L.rivals[L.sched[no]].world === team) return w - L.wk; no++; }
    return null;
  }
  // Every division you are not in plays its own league matches on the same calendar.
  function worldWeek() {
    const L = lg(), w = (L ? L.wk : S.week || 1) - 1; if (CAL[w % CAL.length] !== 'L') return;
    const o = [[0, 1, 2, 3], [0, 2, 1, 3], [0, 3, 1, 2]][w % 3];
    for (let d = 0; d < 6; d++) if (!L || d !== L.div) { worldPlay(d * 4 + o[0], d * 4 + o[1]); worldPlay(d * 4 + o[2], d * 4 + o[3]); }
  }
  function lgStart(yr) {
    const div = Math.min(PB.TIERS.length - 1, S.unlocked);
    const rivals = lgRivals(div);
    let order = [0, 1, 2, 3]; for (let i = 3; i > 0; i--) { const j = Math.floor(R() * (i + 1)), t = order[i]; order[i] = order[j]; order[j] = t; }
    S.lg = { yr: yr || 1, div, wk: 1, rivals, sched: order.concat(order.slice(1), order[0]), w: 0, l: 0, sp: null, invite: null, champ: 0, res: [] };
  }
  const lgTable = () => { const L = lg(), rate = t => t.w + t.l ? t.w / (t.w + t.l) : 0;
    return [{ name: S.name, w: L.w, l: L.l, you: true }].concat(L.rivals.map(r => ({ name: r.name, w: r.w, l: r.l, rating: r.rating }))).sort((a, b) => rate(b) - rate(a) || b.w - a.w || (b.you ? 1 : 0) - (a.you ? 1 : 0)); };
  const lgPos = () => lgTable().findIndex(t => t.you) + 1;
  const lgRival = () => { const L = lg(); return L.rivals[L.sched[lgMatchNo() - 1]]; };
  // The opponent for this week's league match, in the size being played.
  const lgOpp = n => {
    return PB.worldTeam(lgRival().world, n); };
  function lgEnter(n) {
    const L = lg(); n = PB.SIZES.indexOf(n) >= 0 ? n : 3;
    if (!L || lgKind() !== 'L' || S.tour || prepping() || sizeWhy(n) || !lineupFor(n)) return;
    S.tour = { tier: L.div, n, league: true, field: fieldOf(L.div), round: 0, entrants: [{ you: true }, lgOpp(n)], rounds: [], done: false, result: null, champ: '' };
    S.last = null; S.dayLog = null; rollRound();
  }
  // The other league results this week: two of the three rivals who are not playing you meet, the third sits out.
  function lgOthers() {
    const L = lg(), me = L.sched[lgMatchNo() - 1], rest = [0, 1, 2, 3].filter(i => i !== me), k = (lgMatchNo() - 1) % 3, a = L.rivals[rest[k]], b = L.rivals[rest[(k + 1) % 3]];
    if (worldPlay(a.world, b.world)) { a.w++; b.l++; } else { b.w++; a.l++; }
  }
  // The week has ended. Move the calendar on, hand out the invite before finals week, wrap the season after it.
  function lgAdvance() {
    if (!CLASSIC && !(lg() && lgKind() === 'L' && lg().res[lgMatchNo() - 1] == null)) worldWeek();
    if (!S.lg) { if (!CLASSIC && (S.trophies[0] || 0) > 0) { lgStart(1); ui.lgNew = 1; } return; }
    const L = S.lg; if (lgKind() === 'L' && L.res[lgMatchNo() - 1] == null) return;      // a league match still to play (a tournament from before the league was finishing)
    // Winning the County Open is a way into the State League, any week of the season. The old season stops there and a
    // State one starts; in the last week the season wraps as usual first.
    if ((S.trophies[1] || 0) > 0 && L.div < 2) {
      S.unlocked = Math.max(S.unlocked, 2); if (!L.told) cheer('State League!', ['Winning the County Open gets you in.'], '⬆️');
      if (L.wk < CAL.length) { S.lgHist = (S.lgHist || []).concat({ yr: L.yr, div: L.div, pos: lgPos(), w: L.w, l: L.l }).slice(-12); lgStart(L.yr); return; }
    }
    L.wk++; L.sp = null; L.try = null;
    if (L.wk === CAL.length) L.invite = lgPos() <= 2 || L.wild ? lgGrand() : null;   // top two, or the wild card: the biggest open tournament won this season
    if (L.wk > CAL.length) lgWrap();
  }
  function lgWrap() {
    const L = S.lg, pos = lgPos(), cash = Math.round(PB.TIERS[L.div].prize * LG_PRIZE[pos - 1] / 10) * 10, promo = !!(pos <= 2 || L.champ) && L.div < PB.TIERS.length - 1;
    if (cash) { S.cash += cash; tally('prize', cash); book('in', 'Prize money', DIV_NAME[L.div] + ' League, finished ' + ['1st', '2nd', '3rd', '4th', '5th'][pos - 1], cash); }
    if (promo) S.unlocked = Math.max(S.unlocked, L.div + 1);
    S.lgLast = { yr: L.yr, div: L.div, pos, w: L.w, l: L.l, cash, promo, champ: L.champ };
    if (promo) cheer('Promoted!', ['Up to the ' + DIV_NAME[L.div + 1] + ' League', 'Finished ' + ['1st', '2nd', '3rd', '4th', '5th'][pos - 1] + ' at ' + L.w + '–' + L.l], '⬆️');
    else if (pos === 1) cheer('League winners!', [DIV_NAME[L.div] + ' League', L.w + '–' + L.l], '🥇');
    S.lgHist = (S.lgHist || []).concat({ yr: L.yr, div: L.div, pos, w: L.w, l: L.l }).slice(-12);
    S.books = { ytd: {}, wks: 0 };
    birthdays(); planNew(false);   // a new season: the trainer plans it again round whatever he was told to keep
    lgStart(L.yr + 1);
  }
  // The three weeks that are not a match. Each is one choice. Taking it uses the whole week; running a normal
  // week instead is always allowed, and the offer is gone once a day has been run.
  const lgSpecialOpen = () => { const L = lg(); return !!L && 'CST'.indexOf(lgKind()) >= 0 && !L.sp; };   // open all week, until it is picked
  const campGain = () => 4 + (cxLv('gym') > 0 ? 1 : 0);   // camp comes once a season, so it is worth several ordinary weeks
  function lgTryouts() { const L = lg(); if (!L.try) { const tier = PB.TIERS[L.div]; L.try = [0, 1, 2].map(i => { const p = PB.genPlayer(R, tier.rating - 6 + i * 2, S.nextId + i); p.health = 100; return limitPlayer(p); }); S.nextId += 3; uniqueNames(L.try, S.players.concat(S.market || [])); } return L.try; }
  function lgSpecial(pick) {
    const L = lg(), k = lgKind(); if (!lgSpecialOpen()) return;
    if (k === 'C') {
      if (pick === 'rest') { S.players.forEach(p => { p.health = 100; if (moodOn()) p.mood = PB.clamp(p.mood + 6, 0, 100); }); L.sp = { k, pick, note: 'Everyone is back to full health.' }; }
      else if (['spd', 'acc', 'sta'].indexOf(pick) >= 0) { const g = campGain(); S.players.forEach(p => { ['spd', 'acc', 'sta'].forEach(s => { p[s] = Math.max(p[s], Math.min(97, capOf(p, s) || 97, p[s] + (s === pick ? g : 1))); }); }); L.sp = { k, pick, note: 'Up to +' + g + ' ' + STAT_LONG[pick] + ' and +1 in the other two. Nobody goes past his limit.' }; }
      else return;
    } else if (k === 'S') {
      if (pick === 'fans') { const n = Math.round(Math.max(150 * (L.div + 1), (S.fans || 0) * 0.08)); addFans(n); L.sp = { k, pick, note: n.toLocaleString('en-US') + ' new fans.' }; }
      else if (pick === 'cash') { const c = Math.round(Math.max(PB.workPay(S.unlocked) * 8, sponsorPay() * 2) / 10) * 10; S.cash += c; tally('work', c); book('in', 'Sponsors', 'Sponsor day', c); L.sp = { k, pick, note: money(c) + ' from the shoot.' }; }
      else return;
    } else if (k === 'T') {
      const p = lgTryouts().find(q => q.id === +pick); if (!p || S.players.length >= PB.MAX_ROSTER) return;
      S.players.push(p); inPaper('sign', p.name, 'Made the team at tryouts.'); L.try = null; L.sp = { k, pick: p.id, note: p.name + ' joined the team.' };
    } else return;
    if (k === 'C') inPaper('special', 'Training camp', L.sp.note); if (k === 'S') inPaper('special', 'Sponsor day', L.sp.note);
  }
  function lgStrip() {
    const L = lg(); let m = 0;
    return `<div class="calrow">${CAL.map((k, i) => { const wk = i + 1, past = wk < L.wk, now = wk === L.wk; let res = ''; if (k === 'L') { res = L.res[m] == null ? '' : (L.res[m] ? 'W' : 'L'); m++; }
      return `<span class="cal ${now ? 'now' : past ? 'past' : ''} ${res === 'W' ? 'w' : res === 'L' ? 'l' : ''}" title="Week ${wk}: ${CAL_NAME[k]}"><b>${k === 'L' ? (res || '•') : k === 'C' ? 'Camp' : k === 'S' ? 'Spon' : k === 'T' ? 'Try' : 'Final'}</b><small>${wk}</small></span>`; }).join('')}</div>`;
  }
  function lgStandings() {
    const T = lgTable();
    return `<div class="rank head" style="grid-template-columns:24px 1fr 52px 52px"><span>#</span><span>Team</span><span>W–L</span><span>Win %</span></div>` + T.map((t, i) => `<div class="rank ${t.you ? 'me' : ''}" style="grid-template-columns:24px 1fr 52px 52px"><span>${i + 1}</span><span>${esc(t.name)}${t.you ? ' (you)' : ''}${i < 2 ? ' <span class="tag gold" style="font-size:10px;padding:1px 5px">Up</span>' : ''}</span><span>${t.w}–${t.l}</span><span>${t.w + t.l ? Math.round(t.w / (t.w + t.l) * 100) + '%' : '—'}</span></div>`).join('');
  }
  function lgSpecialCard() {
    const L = lg(), k = lgKind(), opt = (act, title, sub, dis) => `<button class="rowbtn" data-act="lg-sp" data-k="${act}" ${dis ? 'disabled' : ''}><span><b>${title}</b><br><span class="muted">${sub}</span></span><span class="tag ${dis ? 'line' : 'you'}">${dis ? dis : 'Choose'}</span></button>`;
    if (L.sp) return `<div class="banner" style="border-left-color:var(--gold)"><div class="eyebrow">${CAL_NAME[k]} · done</div><div>${esc(L.sp.note)}</div></div>`;
    if (!lgSpecialOpen()) return '';
    const g = campGain(), body = k === 'C'
      ? opt('spd', 'Speed camp', 'Every player +' + g + ' Speed, +1 the rest') + opt('acc', 'Shooting camp', 'Every player +' + g + ' Accuracy, +1 the rest') + opt('sta', 'Fitness camp', 'Every player +' + g + ' Stamina, +1 the rest') + opt('rest', 'Rest week', 'Everyone back to full health')
      : k === 'S' ? opt('fans', 'Autograph day', 'About ' + Math.round(Math.max(150 * (L.div + 1), (S.fans || 0) * 0.08)).toLocaleString('en-US') + ' new fans') + opt('cash', 'Product shoot', money(Math.round(Math.max(PB.workPay(S.unlocked) * 8, sponsorPay() * 2) / 10) * 10) + ' today')
      : lgTryouts().map(p => `<button class="rowbtn" data-act="lg-sp" data-k="${p.id}" ${S.players.length >= PB.MAX_ROSTER ? 'disabled' : ''}><span><b>${esc(p.name)}</b> · ${PB.SLOT_NAME[p.pref]} · age ${ageOf(p)}<br><span class="muted">Speed ${p.spd} · Accuracy ${p.acc} · Stamina ${p.sta}</span>${potOn() ? '<br><span class="muted">' + esc(scoutSays(p)) + '</span>' : ''}</span><span class="tag ${S.players.length >= PB.MAX_ROSTER ? 'line' : 'you'}">${S.players.length >= PB.MAX_ROSTER ? 'Roster full' : 'Sign free'}</span></button>`).join('');
    const why = k === 'C' ? 'The team goes to camp.' + (cxLv('gym') > 0 ? ' Your gym adds +1.' : '') : k === 'S' ? 'Your sponsors want the team for a day.' : 'Three players showed up to try out. Sign one for free.';
    return `<div class="card" style="border-color:var(--gold)"><div class="row"><div class="eyebrow">This week · ${CAL_NAME[k]}</div><span class="tag gold">Pick one</span></div><div>${why}</div>${body}</div>`;
  }
  function lgCard() {      // the season, at the top of the Tournaments tab
    const L = lg(), k = lgKind(), prep = prepping(), five5 = rung('t2') && S.players.length >= 5, pos = lgPos();
    let week = '';
    if (k === 'L') { const r = lgRival(), o3 = lgOpp(3);
      week = `<div class="card" style="border-color:var(--you)"><div class="row"><div><div class="eyebrow">League match ${lgMatchNo()} of 8</div><h3>vs ${esc(r.name)}</h3></div><span class="tag gold">${money(lgPay())} to win</span></div>
        <div class="muted">Their record ${r.w}–${r.l} · Strength ${o3.rating} · yours ${teamRating()} · at ${fieldLine(fieldOf(L.div))}</div>
        <button class="btn go wide" data-act="lg-enter" data-n="${evN()}" ${ui.tour >= 0 ? 'disabled' : ''}>${prep ? 'Run to Friday and play · ' + evN() + ' v ' + evN() : 'Play the league match · ' + evN() + ' v ' + evN()}</button></div>`; }
    else if (k === 'G') week = L.invite != null
      ? `<div class="card" style="border-color:var(--gold)"><div class="eyebrow">Finals week · you are invited</div><h3>${esc(PB.TIERS[L.invite].name)}</h3><div>${pos <= 2 ? 'You finished the league in the top two.' : 'Your ' + esc(PB.TIERS[GRAND - 1].name) + ' win this season is your way in.'} Your invitation is below. Win it and you go up a division for certain.</div></div>`
      : `<div class="card soft"><div class="eyebrow">Finals week</div><div>${L.div + 1 < GRAND ? 'Grand tournaments start at the State division. Finish in the top two to move up.' : 'No invitation this season. The top two in the league get one, and so does a ' + esc(PB.TIERS[GRAND - 1].name) + ' winner.'} You finished <b>${['1st', '2nd', '3rd', '4th', '5th'][pos - 1]}</b>. Enter an open tournament, or end the week.</div></div>`;
    else week = lgSpecialCard();
    const end = k !== 'L' && !S.tour ? `<button class="btn wide" data-act="week-end" ${prep ? 'disabled' : ''}>${prep ? 'Finish the week on HQ first' : 'End the week without a tournament'}</button>` : '';
    return `<div class="row"><h2>Season ${L.yr}${info('league')}</h2><span class="tag you">${DIV_NAME[L.div]} League</span></div>
      <div class="muted">Week ${L.wk} of ${CAL.length} · ${CAL_NAME[k]} · you are <b>${['1st', '2nd', '3rd', '4th', '5th'][pos - 1]}</b> at ${L.w}–${L.l}.${L.wild ? ' <b>You hold a wild card.</b>' : ''}</div>
      ${lgStrip()}${week}${end}`;
  }
  /* ---- Hosting. Once a season, on a weekend with no league match, you run your own tournament at your complex: who is
     invited, how many, the purse, the referees, the field, the tickets. Your team plays in it. The crowd is limited by
     your seating, so the complex is what makes hosting pay. ---- */
  const tierOf = t => t.step && stepBy(t.step) ? Object.assign({}, PB.TIERS[t.tier], { name: stepBy(t.step).name, size: stepBy(t.step).size, rating: stepBy(t.step).rating, fee: stepBy(t.step).fee, prize: stepBy(t.step).prize }) : t.host ? Object.assign({}, PB.TIERS[t.tier], { name: t.host.name, size: t.host.size, fee: 0, prize: 0 }) : PB.TIERS[t.tier];
  const hostName = () => first(S.name) + ' Invitational';
  const hostCtx = () => ({ tier: PB.clamp(lg() ? lg().div : S.unlocked, 0, PB.TIERS.length - 1), fans: S.fans || 0, stands: cxLv('stands'), conc: cxLv('conc'), head: foodHead() });
  const hostUsed = () => lg() ? !!lg().hosted : !!S.hostWk && (S.week || 1) - S.hostWk < 8;
  const hostWhy = () => !cxLv('field') ? 'Build a field at your complex first' : prepping() && daysLeft() < HOST_DAYS ? 'Needs ' + HOST_DAYS + ' free days' : !prepping() && lg() && lgKind() === 'L' ? 'Not on a league weekend' : lg() && lgKind() === 'G' && lg().invite != null ? 'You are invited to a grand tournament' : hostUsed() ? (lg() ? 'One a season, and this season\'s is done' : 'Wait a few weeks before the next one') : '';
  function hostCard() {
    if (!cxOpen()) return '';
    const why = hostWhy();
    if (!cxLv('field') || hostUsed()) return `<div class="card soft"><div class="row"><h3>Host your own</h3><span class="tag line">${hostUsed() ? 'Done' : 'Locked'}</span></div><div class="muted">${why}.</div></div>`;
    const c = PB.hostPick(ui.host), p = PB.hostPlan(c, hostCtx()), H = PB.HOST, T = PB.TIERS[hostCtx().tier], need = p.cost + p.purse;
    const opt = (k, label) => `<div class="hostrow"><span class="eyebrow">${label}</span><div class="hostopts n${H[k].length}">${H[k].map((o, i) => {
      const alt = PB.hostPlan(Object.assign({}, c, { [k]: i }), hostCtx());
      const sub = k === 'purse' ? moneyK(alt.purse) : k === 'refs' || k === 'prep' ? (o.k ? moneyK(Math.round(T.prize * o.k / 10) * 10) : 'free') : k === 'inv' ? 'rated ' + PB.TIERS[alt.tier].rating : k === 'size' ? '' : '';
      return `<button data-act="host-set" data-k="${k}" data-v="${i}" aria-pressed="${c[k] === i}"><b>${o.n}</b>${sub ? `<small>${sub}</small>` : ''}</button>`; }).join('')}</div></div>`;
    const go = n => { const poor = S.cash < need;
      return `<button class="btn ${why || poor ? '' : 'go'} wide" data-act="host-go" data-n="${n}" ${why || poor ? 'disabled' : ''}>${poor ? 'Need ' + moneyK(need) : 'Host it · ' + n + ' v ' + n}</button>`; };
    return `<div class="card" id="hostcard"><div class="row"><div><div class="eyebrow">Host your own · once a season</div><h3>${esc(hostName())}${info('host')}</h3></div><span class="stars" aria-label="${p.stars} of 5 stars">${'★'.repeat(p.stars)}<i>${'★'.repeat(5 - p.stars)}</i></span></div>
      ${opt('size', 'Teams')}${opt('inv', 'Invite')}${opt('purse', 'Purse')}${opt('refs', 'Referees')}${opt('prep', 'Field')}${opt('tix', 'Tickets')}
      <div class="hostsum"><div><span>Crowd</span><b>${p.crowd.toLocaleString('en-US')}</b><small>${p.want > p.seats ? 'full: ' + p.seats.toLocaleString('en-US') + ' seats' : 'of ' + p.seats.toLocaleString('en-US') + ' seats'}</small></div><div><span>Pay now</span><b>${moneyK(need)}</b><small>${moneyK(p.purse)} is the purse</small></div><div><span>Comes in</span><b>${moneyK(p.take)}</b><small>+${p.fans} fans</small></div></div>
      ${why ? '<div class="muted"><b>' + why + '.</b></div>' : ''}
      ${go(evN())}</div>`;
  }
  // Challenge a team off the leaderboard: one free day, the computer runs their side, nothing but pride at stake.
  // The server keeps a team's name and rating, not its players, so the squad is built to that team's strength.
  // Changed his mind before a ball is fired: a side event he entered (not one he is hosting) can be backed out of.
  const canBack = t => !!t && !!t.side && !t.host && !t.done && !t.live && t.round === 0 && !(t.rounds || []).some(r => r && r.played);
  function withdraw() {
    const t = S.tour; if (!canBack(t)) return;
    if (!t.friendly) { const f = t.step ? stepFee(stepBy(t.step)) : feeFor(t.tier, t.n); if (f) { S.cash += f; tally('fee', -f); book('in', 'Entry fees', tierOf(t).name + ' (backed out)', f); } }
    undoTrip(t);
    S.tour = null; S.last = null;
  }
  // Thirteen in a row: each major, then the steps that follow it.
  const ORDER = []; PB.TIERS.forEach((t, i) => { ORDER.push(i); TSTEPS.forEach(x => { if (x.after === i) ORDER.push(x.id); }); });
  function stepCard(st) {
    const why = stepWhy(st), shut = !stepOpen(st), w = (S.steps || {})[st.id] || 0;
    return `<div class="card ${shut ? 'soft' : ''}" data-step="${st.id}">
      <div class="row"><h3><span class="tnum">${ORDER.indexOf(st.id) + 1}</span>${esc(st.name)}</h3>${shut ? '' : `<span class="tag you">${st.days} day${st.days === 1 ? '' : 's'}</span>`}${w ? `<span class="tag gold">Won ×${w}</span>` : ''}</div>
      ${shut ? '' : `<div><span class="tag">${st.n} v ${st.n}</span> <span class="tag">Strength ${st.rating}</span> <span class="tag line">${MAP_NAME[st.map]}</span> ${modeTag(st.mode)}${tripStep(st) ? ` <span class="tag line">Travel ${money(tripStep(st).c)}</span>` : ''}</div>`}
      <button class="btn ${why ? '' : 'go'} wide" data-act="step" data-id="${st.id}" ${why ? 'disabled' : ''}>${why || 'Enter · ' + money(stepFee(st)) + ' · win ' + money(stepPrize(st))}</button></div>`;
  }
  function enterStep(id) {
    const st = stepBy(id); if (!st || S.tour || stepWhy(st) || !lineupFor(st.n)) return;
    const trip = tripStep(st), fee = stepFee(st); S.cash -= fee; tally('fee', fee); book('out', 'Entry fees', st.name, fee);
    const tier = Object.assign({}, PB.TIERS[st.after], { rating: st.rating, size: st.size }), f = fieldOf(st.after); f.map = st.map; if (st.map === 'warehouse' || st.map === 'arena') f.wx = 'clear';
    S.tour = { tier: st.after, step: id, n: st.n, field: f, round: 0, entrants: [{ you: true }].concat(PB.genOpponents(R, tier, st.size - 1, st.n)), rounds: [], done: false, result: null, champ: '', side: st.days, d0: S.day, sp: stepPrize(st) };
    payTrip(S.tour, trip, st.name);
    S.last = null; S.dayLog = null; rollRound();
  }
  function chalGo(k) {
    const r = playRows().find(x => keyOf(x) === k), n = evN(); if (!r || S.tour || daysLeft() < CHAL_DAYS || !lineupFor(n)) return;
    let ti = 0; PB.TIERS.forEach((t, i) => { if (Math.abs(t.rating - r.rating) < Math.abs(PB.TIERS[ti].rating - r.rating)) ti = i; });
    const opp = r.world != null ? PB.worldTeam(r.world, n) : PB.genOpponents(R, PB.TIERS[ti], 1, n)[0]; opp.name = r.name;
    if (r.world == null) { delete opp.world; opp.players.forEach(q => { delete q.wid; }); }      // another person's team: its players are stand-ins
    S.tour = { tier: ti, n, field: Object.assign({}, PB.FIELD0), round: 0, entrants: [{ you: true }, opp], rounds: [], done: false, result: null, champ: '', friendly: true, side: CHAL_DAYS, d0: S.day };
    S.last = null; S.dayLog = null; rollRound();
  }
  function hostGo(n) {
    const wasPrep = prepping(); n = PB.SIZES.indexOf(n) >= 0 ? n : 3; if (hostWhy() || S.tour || sizeWhy(n) || !lineupFor(n)) return;
    const c = PB.hostPick(ui.host), p = PB.hostPlan(c, hostCtx()), need = p.cost + p.purse; if (S.cash < need) return;
    S.cash -= need; tally('fee', need); if (p.cost) book('out', 'Hosting', 'Referees, field and visiting teams', p.cost); book('out', 'Hosting', 'Purse set aside', p.purse);
    const tier = Object.assign({}, PB.TIERS[p.tier], { size: p.size });
    S.tour = { tier: p.tier, n, field: Object.assign({}, PB.FIELD0), round: 0, entrants: [{ you: true }].concat(PB.genOpponents(R, tier, p.size - 1, n)), rounds: [], done: false, result: null, champ: '', host: { name: hostName(), size: p.size, c, plan: p } };
    if (wasPrep) { S.tour.side = HOST_DAYS; S.tour.d0 = S.day; }
    if (lg()) lg().hosted = 1; S.hostWk = S.week || 1; inPaper('host', hostName(), S.name + ' hosted ' + p.size + ' teams at home.'); S.last = null; S.dayLog = null;
    rollRound();
  }
  // The event is over: the money comes in, the fans go home happy, and the purse comes back if your own team won it.
  function hostSettle(t, won) {
    const p = t.host.plan, back = won ? p.purse : 0;
    S.cash += p.take + back; tally('prize', p.take + back);
    if (p.entry) book('in', 'Hosting', 'Entry fees · ' + (p.size - 1) + ' teams', p.entry);
    if (p.gate) book('in', 'Hosting', 'Tickets · crowd of ' + p.crowd.toLocaleString('en-US'), p.gate);
    if (p.food) book('in', 'Hosting', 'Food stands', p.food);
    if (back) book('in', 'Hosting', 'Purse: your team won it', back);
    addFans(p.fans); cx().gate = ((S.cx && S.cx.gate) || []).concat({ w: S.week || 1, c: p.crowd, s: p.seats, want: p.want }).slice(-8); t.host.won = won; S.hosted = (S.hosted || 0) + 1; if (won) S.hostWins = (S.hostWins || 0) + 1;
  }
  function hostReport(t) {
    const p = t.host.plan, won = t.host.won, net = p.take + (won ? 0 : -p.purse) - p.cost;
    const row = (l, v, neg) => v ? `<div class="row"><span class="muted">${l}</span><span>${neg ? '−' : ''}${money(v)}</span></div>` : '';
    return `<div class="card"><div class="row"><div class="eyebrow">Host's report</div><span class="stars">${'★'.repeat(p.stars)}<i>${'★'.repeat(5 - p.stars)}</i></span></div>
      <div><b>${p.crowd.toLocaleString('en-US')}</b> came to watch${p.want > p.seats ? ', and more were turned away: every seat was taken' : ''}. <b>+${p.fans} fans.</b></div>
      ${row('Entry fees', p.entry)}${row('Tickets', p.gate)}${row('Food stands', p.food)}${row('Referees, field and teams', p.cost, true)}${won ? '' : row('Purse paid to ' + esc(t.champ || 'the winners'), p.purse, true)}
      <div class="row" style="border-top:2px solid var(--ink);padding-top:8px"><b>${net >= 0 ? 'The event made' : 'The event lost'}</b><b style="color:${net >= 0 ? 'inherit' : 'var(--bad)'}">${money(Math.abs(net))}</b></div>
      ${won ? '<div class="muted">Your team won it, so the purse stayed home.</div>' : ''}</div>`;
  }

  function viewEvents() {
    const h = viewEventsPhone();
    if (!deskOn || S.tour) return h;
    // Computer: the season and league on the left, the tournaments in two columns on the right.
    const i = h.indexOf('<h2>Tournaments'); if (i < 0) return h;
    const t = h.slice(i), j = t.indexOf('<div class="card');
    return `<div class="drow"><div class="dcol dmain">${h.slice(0, i)}</div><div class="dcol dside">${j < 0 ? t : t.slice(0, j) + '<div class="dlist">' + t.slice(j) + '</div>'}</div></div>`;
  }
  function viewEventsPhone() {
    if (S.tour) return viewTour();
    if (openStage() < 3) return singleCard();
    const rating = teamRating(), prep = prepping(), left = PB.PREP_DAYS + 1 - S.day;
    const L = lg(), kind = lgKind();
    // An invite handed out under the old rule (always the tournament above your division) is put right: the lowest one never won.
    if (L && kind === 'G' && L.invite != null && !L.champ && !S.tour) { const g0 = lgGrand(); if (g0 != null && g0 < L.invite) { L.invite = g0; save(); } }
    const nSel = evN();
    // One team size for the week, picked once. Every entry button below is for that size.
    const sizes = `<div class="hostrow sizepick"><span class="eyebrow">Size for league, hosting, challenges</span><div class="hostopts n4">${PB.SIZES.map(k => { const why = sizeWhy(k); return `<button data-act="ev-n" data-n="${k}" aria-pressed="${nSel === k}" ${why ? 'disabled' : ''}><b>${k} v ${k}</b>${why ? `<small>${why}</small>` : ''}</button>`; }).join('')}</div></div>`;
    const cap = (L ? '' : 'Win one to unlock the next. ') + (prep ? '<b>' + left + ' day' + (left === 1 ? '' : 's') + ' free this week.</b> A tournament uses days.' : '');
    return (L ? lgCard() : '') + `<h2>Tournaments${info('tourn')}</h2>${cap ? '<p class="muted" style="margin:0">' + cap + '</p>' : ''}` + (S.unlocked >= TRIP_FROM ? travelCard() : '') + PB.TIERS.map((t, i) => {

      const grand = L && i >= GRAND, invited = L && kind === 'G' && L.invite === i, side = prep && sideOpen(i), cost = DAY_COST[i] || 0, shut = !side && (prep || (L && (kind === 'L' || (grand && !invited))));
      const gated = i > 0 && i < GRAND && !majorOpen(i), locked = gated || (L ? (grand ? !invited : i > S.unlocked) : i > S.unlocked);
      const few = side && cost > left, win = n => (side ? sidePrize(i, n) : prizeOf(i, n));
      const btn = n => { const need = feeFor(i, n) + tripCost(tripMajor(i, n)), poor = S.cash < need, no = sizeWhy(n);
        return `<button class="btn ${locked || no ? '' : 'go'}" data-act="enter" data-i="${i}" data-n="${n}" ${locked || poor || shut || few || no ? 'disabled' : ''}><b>${n} v ${n}</b><small>${no ? no : poor ? 'need ' + money(need) : 'win ' + money(win(n))}</small></button>`; };
      const door = shut ? `<button class="btn wide" disabled>${prep ? (grand ? 'Finals week only' : 'Not open to you yet') : 'Not this week'}</button>` : few ? `<button class="btn wide" disabled>Needs ${cost} free days</button>` : `<div class="eyebrow">Enter which division?</div><div class="doors">${PB.SIZES.map(btn).join('')}</div>`;
      return `<div class="card ${locked ? 'soft' : ''}">
        <div class="row"><h3><span class="tnum">${ORDER.indexOf(i) + 1}</span>${esc(t.name)}</h3>${!locked && cost && prep ? `<span class="tag you">${cost} day${cost === 1 ? '' : 's'}</span>` : ''}${invited ? '<span class="tag gold">Invited</span>' : grand ? '<span class="tag line">Invite only</span>' : S.trophies[i] ? `<span class="tag gold">Won ×${S.trophies[i]}</span>` : locked ? '<span class="tag line">Locked</span>' : ''}</div>
        <div class="muted">${t.size} teams · Strength ${t.rating} · ${feeFor(i, nSel) ? 'Entry ' + money(feeFor(i, nSel)) : 'Free entry'}${tripMajor(i, nSel) ? ' · Travel ' + money(tripMajor(i, nSel).c) : ''}</div>
        ${locked ? '' : '<div class="muted">This week at ' + fieldLine(fieldOf(i)) + '</div>'}
        ${L && i === GRAND - 1 && lgGrand() != null ? (L.wild ? '<div><span class="tag gold">Wild card won this season</span></div>' : '<div><span class="tag gold">Wild card</span> Win it this season and you are invited to the ' + esc(PB.TIERS[lgGrand()].name) + '.</div>') : ''}
        ${locked && grand ? '<div>' + lgWhy(i) + '</div>' : ''}
        ${locked ? `<button class="btn wide" disabled>${gated ? 'Win the ' + esc(TSTEPS.filter(x => x.after === i - 1 && !stepPast(x))[0].name) + ' first' : grand ? 'Invite only' : L ? 'Reach the ' + DIV_NAME[i] + ' League first' : 'Win ' + esc(PB.TIERS[i - 1].name) + ' first'}</button>` : door}</div>`
    + TSTEPS.filter(x => x.after === i).map(stepCard).join('');
    }).join('') + (S.unlocked >= TRIP_FROM ? '' : travelCard()) + sizes + hostCard() + playCard();
  }

  function lastCard() {
    const L = S.last; if (!L) return '';
    const grew = L.growth.length ? L.growth.map(g => `${esc(first(g.name))} +1 ${STAT_LONG[g.stat]}`).join(' · ') : 'No stat gains this time';
    return `<div class="banner" style="border-left-color:${L.won ? 'var(--gold)' : 'var(--bad)'}">
      <div class="eyebrow" style="color:#aab1b5">${esc(L.round)} · last match</div>
      <h2>${L.won ? 'Won' : 'Lost'} ${L.score[0]}–${L.score[1]} vs ${esc(L.opp)}</h2>
      <div>You played ${PB.PLAN_INFO[L.plan].name}. They played ${PB.PLAN_INFO[L.oppPlan].name}.</div>
      ${L.odds != null ? '<div>You went in with a ' + L.odds + '% chance to win.</div>' : ''}
      <div>${L.cash ? 'Earned ' + money(L.cash) + '. ' : ''}${grew}.</div>${hurtLines(L)}</div>`;
  }

  function viewTour() {
    const t = S.tour, tier = tierOf(t);
    const played = t.rounds.map(r => `<div class="eyebrow" style="margin-top:6px">${r.name}</div>` + r.res.map(m => {
      const aw = m.sa > m.sb;
      return `<div class="m"><span class="${aw ? 'w' : ''} ${m.you ? 'me' : ''}">${esc(m.a)}</span><span class="num">${m.sa}–${m.sb}</span><span class="${aw ? '' : 'w'}" style="text-align:right">${esc(m.b)}</span></div>`;
    }).join('')).join('');
    if (t.done && t.league) {
      const won = t.result === 'lgwin';
      return `<div class="eyebrow">${DIV_NAME[t.tier]} League · match ${lgMatchNo()} of 8</div>
        <div class="title">${won ? '<em>League win</em>' : 'League loss'}</div>
        ${lastCard()}
        <div class="card soft"><div class="eyebrow">Season standings · ranked by win rate</div>${lgStandings()}</div>
        <button class="btn go wide" data-act="finish">${t.side ? 'Back to the week' : 'Back to HQ'}</button>`;
    }
    if (t.done && t.single) return `<div class="title">${t.result === 'champ' ? 'You <em>won!</em>' : 'So close.'}</div>${S.last ? `<div class="obbig">${S.last.score[0]}–${S.last.score[1]}${S.last.cash ? ' · ' + money(S.last.cash) : ''}</div>` : ''}<button class="btn go wide startbtn" data-act="finish">Next</button>`;
    if (t.done) {
      const champ = t.result === 'champ';
      const unlockedNew = champ && t.tier < PB.TIERS.length - 1 && S.trophies[t.tier] === 1;
      return `<div class="eyebrow">${esc(tier.name)}</div>
        <div class="title">${champ ? '<em>Champions!</em>' : 'Out in the ' + esc(t.result.toLowerCase())}</div>
        ${t.host ? hostReport(t) : ''}${t.wild != null ? '<div class="card" style="border-color:var(--gold)"><div class="eyebrow">Wild card</div><div>That win is your invitation to the <b>' + esc(PB.TIERS[t.wild].name) + '</b> in finals week, wherever you finish in the league.</div></div>' : ''}
        ${champ && t.host ? '<p style="margin:0">You won your own tournament.</p>' : champ ? `<p style="margin:0">${money(t.paid != null ? t.paid : prizeOf(t.tier, t.n))} prize money is in the bank.${unlockedNew ? ' <b>' + esc(PB.TIERS[t.tier + 1].name) + '</b> is now unlocked.' : ''}${t.tier === PB.TIERS.length - 1 ? ' You won the biggest event in paintball.' : ''}</p>${t.cup ? `<div class="card" style="border-color:var(--gold)"><div class="cup">${cupArt(t.cup)}</div><div class="eyebrow" style="text-align:center">Season ${t.cup} champions</div><div style="text-align:center">The cup is in your trophy case. <b>Season ${t.cup + 1}</b> starts now: every team is better and the prize money is bigger.</div></div>` : ''}` : `<p style="margin:0">${esc(t.champ)} took the title. Upgrade, train, and come back.</p>`}
        ${lastCard()}
        <div class="card soft"><div class="eyebrow">Bracket</div><div class="bracket">${played}</div></div>
        <button class="btn go wide" data-act="finish">${t.side ? 'Back to the week' : 'Back to HQ'}</button>`;
    }
    const opp = t.entrants[1], rn = t.league ? 'League match' : PB.roundName(tier.size, t.round), mine = teamRating();
    const upcoming = [];
    for (let i = 2; i < t.entrants.length; i += 2) upcoming.push(`<div class="m"><span>${esc(t.entrants[i].name)}</span><span class="muted">vs</span><span style="text-align:right">${esc(t.entrants[i + 1].name)}</span></div>`);
    const odds = matchOdds(), bestPlan = ['rush', 'hold', 'flank'].sort((a, b) => odds[b] - odds[a])[0];
    const title = titleOdds(odds[S.plan]);
    const ranked = t.entrants.map((e, i) => ({ name: i ? e.name : S.name, rating: i ? e.rating : mine, title: title[i], you: !i, next: i === 1 })).sort((a, b) => b.rating - a.rating || b.title - a.title);
    const rankings = `<div class="rank head"><span>#</span><span>Team</span><span>Rating</span><span>Win title</span></div>` + ranked.map((r, i) => `<div class="rank ${r.you ? 'me' : ''}"><span>${i + 1}</span><span>${esc(r.name)}${r.you ? ' (you)' : r.next ? ' · next' : ''}</span><span>${r.rating}</span><span>${pct(r.title)}</span></div>`).join('');
    // One glance: who you play, what they like to do, three plans with a win chance each. Everything else is one tap away.
    const plans = ['rush', 'hold', 'flank'].map(k => {
      const p = PB.PLAN_INFO[k];
      return `<button class="planbtn" data-act="plan" data-k="${k}" aria-pressed="${S.plan === k}"><b>${p.name}</b><span class="pct">${pct(odds[k])}</span><small>beats ${PB.PLAN_INFO[p.beats].name}</small>${k === bestPlan ? '<span class="tag gold">Best</span>' : ''}</button>`;
    }).join('');
    const habit = t.report ? `Scout says they will <b>${PB.PLAN_INFO[t.report].name}</b>.` : `They usually <b>${PB.PLAN_INFO[opp.style].name}</b>.`;
    const fld = tourField(), tips = fld ? PB.fieldTraits(fld).map(k => FIELD_TIP[k]).concat(wxOf(fld).tip).filter(Boolean) : [];
    const more = ui.tourMore ? `
      ${fld ? `<div class="card soft"><div class="eyebrow">The field · ${esc(fld.name)}${fld.wx && fld.wx !== 'clear' ? ' · ' + wxOf(fld).name : ''}</div>${tips.length ? tips.map(x => '<div>' + x + '</div>').join('') : '<div>A plain field on a clear day. Nothing here favors one plan.</div>'}<div class="muted">The win chances on each plan already count the field.</div></div>` : ''}
      <div class="card soft"><div class="eyebrow">${esc(opp.name)}</div>
        ${opp.players.map((p, i) => `<div class="row" style="align-items:flex-start"><span style="flex:0 0 96px"><span class="eyebrow">${PB.SLOT_NAME[PB.rolesFor(opp.players.length)[i]]}</span><br>${esc(first(p.name))}</span><span style="flex:1">${statRows(p, null, { them: true })}</span></div>`).join('')}
        ${t.report ? '<div class="muted">Your scout is right about ' + Math.round(t.q * 100) + '% of the time.</div>' : ''}</div>
      <div class="card soft"><div class="eyebrow">Team rankings · ${t.entrants.length} teams left</div>${rankings}</div>
      <div class="card soft"><div class="eyebrow">Bracket</div><div class="bracket">${played}${upcoming.length ? '<div class="eyebrow" style="margin-top:6px">Also this round</div>' + upcoming.join('') : ''}</div></div>` : '';
    return `<div class="row"><div><div class="eyebrow">${t.league ? DIV_NAME[t.tier] + ' League · match ' + lgMatchNo() + ' of 8' : esc(tier.name)} · ${t.n > 3 ? t.n + ' v ' + t.n + ' · ' : ''}${t.league ? 'week ' + lg().wk : rn}</div><h2>vs ${esc(opp.name)}</h2></div><span class="tag gold">${t.host ? 'Your event · crowd of ' + t.host.plan.crowd.toLocaleString('en-US') : money(t.league ? lgPay() : prizeOf(t.tier, t.n)) + ' to win'}</span></div>
      ${t.rounds.length && S.last ? `<div class="muted">Last round: ${S.last.won ? 'won' : 'lost'} ${S.last.score[0]}–${S.last.score[1]} vs ${esc(S.last.opp)}${S.last.cash ? ', earned ' + money(S.last.cash) : ''}.</div>` : ''}
      <div class="card">
        <div class="versus"><div><div class="eyebrow">You</div><div class="big">${mine}</div></div><div class="vs">vs</div><div><div class="eyebrow">Them</div><div class="big" style="color:var(--them)">${opp.rating}</div></div></div>
        ${fld ? '<div class="muted">Field: ' + fieldLine(fld) + '</div>' : ''}
        ${tourMode() ? '<div style="text-align:center">' + modeTag(tourMode()) + ' ' + PB.MODES[tourMode()].line + '</div>' : ''}
        ${paintLine()}
        <div style="text-align:center">${habit}</div>
        <div class="eyebrow" style="text-align:center">Pick your plan</div>
        <div class="planrow">${plans}</div>
        ${t.live
          ? `${fmtN() <= 5 ? `<button class="btn go wide" data-act="coach">Continue the match · ${t.live.sa}–${t.live.sb}</button>` : `<div class="muted" style="text-align:center">${t.live.sa}–${t.live.sb} so far</div>`}<button class="btn wide" data-act="sim">Sim the rest on ${PB.PLAN_INFO[S.plan].name}</button>`
          : `<button class="btn go wide" data-act="sim">Sim it · ${pct(odds[S.plan])} to win</button>${fmtN() <= 5 ? '<button class="btn wide" data-act="coach">Coach it or play it · set the break, take over a player</button>' : ''}`}
        ${!S.ob ? '<button class="btn wide" data-act="play3d">Play it in 3D · first person</button>' : ''}
        ${canBack(t) ? `<button class="btn ghost wide" data-act="withdraw">Back out · ${t.friendly ? 'nothing lost' : (t.trip ? 'entry and travel back' : 'entry fee back')}, day${t.side === 1 ? '' : 's'} kept</button>` : ''}
      </div>
      <button class="btn ghost small" data-act="tour-more" style="align-self:center">${ui.tourMore ? 'Hide details' : 'Scouting, rankings and bracket'}</button>${more}`;
  }

  function viewMatch() {
    return `<div class="score"><span class="t">${esc(S.name)}</span><span class="n"><span class="a" id="sa">0</span>–<span class="b" id="sb">0</span></span><span class="t">${esc(match.opp.name)}</span></div>
      <div id="youtut" hidden></div>
      <div class="fieldwrap"><canvas id="field" role="img" aria-label="Paintball field showing the match"></canvas></div>
      <div id="ticker" aria-live="polite"></div>
      <div id="mctl" style="display:grid;grid-template-columns:1fr 1fr;gap:10px">
        <button class="btn ghost" data-act="speed" id="spd">Speed ×1</button>
        <button class="btn" data-act="skip">Skip to result</button>
      </div>${S.ob && (S.obn || 1) === 1 ? obOther() : ''}`;
  }

  /* ---------- First login: a practice match, meet the team, one free signing ---------- */
  /* The first four matches (1/1, his order). Opening the link starts match 1 by itself. Then one thing at a time:
       match 1, watched    a mini-game      pick a color
       match 2, watched    a mini-game      pick a name
       match 3, played in 3D     match 4, played in 3D     save your team (sign in)
     Hardly any words. S.ob is the step, S.obn the match. The two watched ones are practice; the two he plays are his first real
     matches. They are easy on purpose: MATCH.easy in arena.js. Until he picks, the team has a stand-in color and name. */
  const ROOKIES = () => { const n = Math.min(3, S.obn || 1), v = [8, 12, 10][n - 1]; return { name: ['The Rookies', 'The Newbies', 'The Rookies'][n - 1], style: 'hold', rating: v, drop: PB.FATIGUE, players: [['Rookie Ray', 'Rookie Jo', 'Rookie Max'], ['Newbie Lou', 'Newbie Dee', 'Newbie Art'], ['Rookie Ray', 'Rookie Jo', 'Rookie Max']][n - 1].map(q => ({ name: q, spd: v, acc: v, sta: v, rof: 1, run: 0.3, fp: 0 })) }; };
  const OB_DRILL = { 1: { k: 'tg', say: 'Tap them when they pop up.' }, 2: { k: 'beat', say: 'Tap each one on the line.' } };

  const OB_LABEL = ['Best player', 'Best earner', 'All-rounder'];
  function obCandidates() {
    const taken = S.players.map(p => first(p.name)), out = [];
    [[47, 0], [36, 9], [41, 4]].forEach(([lvl, job], i) => {
      let p; do { p = PB.genPlayer(R, lvl, 4 + i); } while (taken.includes(first(p.name)));
      const off = lvl - PB.ovr(p); ['spd', 'acc', 'sta'].forEach(k => { p[k] = PB.clamp(p[k] + off, 20, 97); });   // land on the level this slot is meant to show
      taken.push(first(p.name)); p.job = PB.makeJob(job + Math.floor(R() * 3)); out.push(p);
    });
    return out;
  }
  const obOther = () => `<div class="oblinks"><button class="bylink" data-act="have-team">I already have a team</button><a class="bylink" href="privacy.html">Privacy</a></div>`;
  const obWarn = () => keeps ? '' : '<div class="card" id="nokeep" style="border-color:var(--bad)"><div><b>This browser is not saving.</b> Your team will be gone when you close it. To keep it, open the link in Safari or Chrome, not a private window.</div></div>';
  function viewObMatch() {      // seen after a loss, or when he comes back part-way: the first time a match starts by itself
    return `<div class="title">Match <em>${S.obn || 1}.</em></div><img class="startpic" src="img/hq-field.jpg" alt="">
      ${S.obLost ? '<div class="obbig">So close. Go again.</div>' : ''}
      <button class="btn go wide startbtn" data-act="ob-play">Play</button>
      <button class="btn ghost small" data-act="ob-skip" style="align-self:center">Skip</button>${obOther()}`;
  }
  function viewObDrill() {
    const d = OB_DRILL[S.obn || 1];
    return `<div class="title">Get <em>better.</em></div>${obWarn()}
      <div class="obbig">${d.say}</div>
      <div class="obgain"><b>+</b><span>${STAT_LONG[PRAC[d.k].s]}<small>whole team</small></span></div>
      <button class="btn go wide startbtn" data-act="prac" data-k="${d.k}">Play</button>
      <button class="btn ghost small" data-act="ob-next" style="align-self:center">Skip</button>`;
  }
  const viewObColor = () => `<div class="title">Pick your <em>color.</em></div>
      <div class="obcolors">${COLORS.map(c => `<button data-act="ob-color" data-c="${c}" aria-label="${COLOR_NAME[c]}" style="background:${c}"></button>`).join('')}</div>`;
  const viewObName = () => `<div class="title">Name your <em>team.</em></div>
      <input type="text" id="team-name" class="obname" maxlength="18" placeholder="Team name" aria-label="Team name" value="${esc(ui.setupName)}" autocomplete="off">
      ${ui.nameErr ? '<div role="alert" class="obbig" style="color:var(--bad)">Not that one. Try another.</div>' : ''}
      <button class="btn go wide startbtn" data-act="ob-name">Go</button>`;
  function viewObField() {
    const on = S.tour && S.tour.live, sc = on && on.sa + on.sb ? ' · ' + on.sa + '–' + on.sb : '';
    return `<div class="title">${S.obn >= 4 ? 'You <em>won!</em>' : 'Now <em>you play.</em>'}</div>
      <img class="startpic tall" src="img/first3d.jpg" alt="Your view from the field">
      <div class="obbig">${S.obLost ? 'So close. Go again.' : S.obn >= 4 ? 'One more.' : 'Tag all three.'}</div>
      <button class="btn go wide startbtn" data-act="ob-field">Play${sc}</button>
      <button class="btn ghost small" data-act="ob-sim" style="align-self:center">Watch it instead</button>`;
  }
  // After match 4. The one place that asks: how to save the team, and whether play time may be counted (off until a yes).
  function viewObSave() {
    const c = consent() || {}, a = ui.askedCount, yn = (v, l) => `<button class="btn" data-act="ob-count" data-v="${v}" aria-pressed="${a === v}">${l}</button>`;
    return `<div class="title">You <em>won!</em></div>${obWarn()}
      <div class="obbig">Save ${esc(S.name)}?</div>
      ${canSignIn() ? `${window.PBAuth.google ? '<button class="btn go wide" data-act="ob-google">Continue with Google</button>' : ''}<button class="btn wide" data-act="ob-user">Use a username</button><div class="muted" style="text-align:center">A username needs no email.</div>` : ''}
      <button class="btn ghost wide" data-act="ob-later">${canSignIn() ? 'Later' : 'Keep playing'}</button>
      <div class="card soft" id="countask"><div><b>Can we count how long you play and which screens you use?</b> It helps make the game better.</div><div class="yn" style="display:grid;grid-template-columns:1fr 1fr;gap:10px">${yn('1', 'Yes')}${yn('0', 'No thanks')}</div></div>
      <div class="muted" style="text-align:center">Under 13? Do this with a parent. <a href="privacy.html" style="color:inherit;font-weight:700">Privacy</a></div>`;
  }
  // On to the next step. A lost match is simply played again.
  function obGo(step, n) { S.ob = step; S.obn = n; S.obLost = 0; save(); go('hq'); if (step === 'match') obPlay(); }
  function obNext() { const n = S.obn || 1; if (S.ob === 'drill') obGo(n >= 2 ? 'name' : 'color', n); }
  function obField() {
    if (!keeps) { obSim(); return; }      // the 3D page is handed the match through the browser's storage
    if (!S.tour) { S.tour = { tier: 0, n: 3, field: Object.assign({}, PB.FIELD0), round: 0, entrants: [{ you: true }, ROOKIES()], rounds: [], done: false, result: null, champ: '', friendly: true, single: true, first: S.obn >= 4 ? 2 : 1 }; S.last = null; rollRound(); }
    play3d();
  }
  function obSim() { S.tour = null; S.ob = 'match'; save(); obPlay(); }
  // The opening is over: a fourth player joins, and HQ opens. He has played it all, so there is no tour.
  function obDone() {
    const p = (S.obPick || [])[0]; if (p) { S.players.push(p); S.obHi = first(p.name); }
    ['obPick', 'ob', 'obn', 'obLost'].forEach(k => delete S[k]); S.tour = null; S.last = null; S.tut = true; ui.tour = -1;
    if (p) cheer(S.obHi + ' joined your team', ['Your fourth player. Free.'], '🤝'); delete S.obHi; save(); go('hq');
  }
  function obPlay() {
    if (match || !S || S.ob !== 'match') return;
    const n = S.obn || 1, opp = ROOKIES(), plan = 'flank', m = PB.simulateMatch(lineupStats(), opp.players, plan, 'hold', R, { dropA: PB.FATIGUE, dropB: PB.FATIGUE });
    const names = S.lineup.map(id => first(byId(id).name)).concat(opp.players.map(p => p.name.split(' ')[1]));
    S.plan = plan; S.obLost = m.won ? 0 : 1;       // booked before the animation, so a reload moves on instead of replaying
    if (m.won) { S.ob = n >= 4 ? 'save' : n === 3 ? 'field' : 'drill'; if (n >= 3) S.wins++; if (n === 3) S.obn = 4; }
    S.last = { opp: opp.name, score: m.score, won: m.won, cash: 0, growth: [], round: 'Practice', plan, oppPlan: 'hold', scrim: true };
    save();
    startPlayback(m, opp, names);
  }
  function viewObPick() {
    return `<div class="title">Your first <em>signing.</em></div>
      <div class="obbig">Pick a free player.</div>
      ${(S.obPick || []).map((p, i) => `<button class="obcardp" data-act="ob-pick" data-id="${p.id}"><span><span class="tag gold">${OB_LABEL[i]}</span><b>${esc(p.name)}</b></span>${statRows(p, null)}</button>`).join('')}`;
  }

  /* ---------- First-time tour ---------- */
  const TOUR = [
    { tab: 'hq', sel: '[data-tour=work]', title: 'Work earns money', text: () => 'You have five days before each tournament, and every day each player does one thing. <b>Work</b> pays the amount on the button, every day. Money is how you buy better markers (the first one is ' + money(PB.ITEM.m1.price) + '), sign players and hire staff. Without it the team stays where it is.' },
    { tab: 'hq', sel: '[data-tour=train]', title: 'Training raises a stat', text: () => openStage() < 1 ? 'These are locked for now. <b>Win your first match</b> and training opens: each day a player trains, one of his stats can go up by 1.' : 'Tap <b>SPD</b>, <b>ACC</b> or <b>STA</b> and that stat goes up by 1 when the day is run. A % next to it means it might not work that day. A training day pays nothing.' },
    { tab: 'hq', sel: '[data-tour=rest]', title: 'Rest brings health back', text: () => 'Work, training and matches wear a player down, and a tired player plays worse. <b>Rest</b> gives back ' + PB.ENERGY.rest + ' health. It lasts one day, then he goes back to what he was doing. Watch the green Health bar.' },
    { tab: 'hq', sel: '[data-act=runday]', title: 'Run day makes it happen', text: () => 'Nothing changes until you tap <b>Run day</b>. That plays one day for the whole team: workers get paid, trainers improve, resters recover. For your first week, leave everyone on Work so you have money to spend. Tap Run day to try it.' }
  ];
  // One short tip the first time a screen is seen, so nothing is taught before it is needed.
  const TIPS = {
    daylog: { sel: '[data-tour=daylog]', title: 'That was one day', text: 'What the team earned and whose stat went up. Your money is top right.' },
    team: { sel: '#view', title: 'Team', text: 'Tap a number to train it. Tap Work or Rest to change a player\'s day. Tap a name to open his card. On the field, tap two players to swap spots. Recruit, Staff and Sponsors are along the top.' },
    shop: { sel: '#view', title: 'Gear room', text: 'All equipment lives here. Buy a marker, or open one to change its barrel, feeder, trigger and tank. Lighter gear is faster, heavier gear hits harder.' },
    staff: { sel: '#view', title: 'You can hire staff now', text: 'Go to Team, then Staff. Each one costs a hiring fee plus a wage every week, so hire what you can keep paying. Miss a wage and that person sits out the week.' },
    mood: { sel: '#view', title: 'Your manager brought something new', text: 'Players now have a <b>mood</b>. Each one plays for two or three things besides money. Meet them and he plays better; ignore them and he plays worse. Tap any player to see what he wants.' },
    events: { sel: '#view', title: 'Events', text: 'When prep week is done, enter a tournament here. Before each match you see your chance to win and pick Rush, Hold or Flank, then tap Sim it.' }
  };
  // A gold dot on a tab says where to go. This carries it through: on the screen itself, the one thing to tap
  // next gets the same gold mark, so the dot never leaves the player guessing.
  function paintHot(ideas) {
    document.querySelectorAll('.hot').forEach(e => e.classList.remove('hot'));
    if (!S || match || S.ob) return;
    const mark = sel => { const el = [...document.querySelectorAll('#view ' + sel)].find(e => !e.disabled); if (el) el.classList.add('hot'); return !!el; };
    const lesson = ui.tour >= 0 && prepping() && tab === 'hq';
    if (tab === 'hq') {
      if (lesson) return;
      // Never the skip or run-day buttons (12/30): on a prep day the only thing to point at is a player who needs rest,
      // or, for a new team, its next match. Nothing to recommend, no dot.
      if (prepping()) { if (weekOn() ? !(S.players.some(needsRest) && (mark('.coachcard [data-act=day-go]') || mark('#todayhq [data-act=day-rest]'))) && openStage() < 3 : openStage() < 3) mark('[data-tab=events]'); }
      else if (S.tour && S.tour.done) mark('[data-act=finish]');
      else mark('[data-tab=events]');
    } else if (tab === 'events') {
      if (!S.tour && openStage() < 3) mark('[data-act=single]');
      else if (S.tour) mark(S.tour.done ? '[data-act=finish]' : '[data-act=sim]');
      else if (!prepping()) { const ok = [...document.querySelectorAll('#view [data-act=enter][data-n="3"]')].filter(e => !e.disabled); if (ok.length) ok[ok.length - 1].classList.add('hot'); }
    } else if (tab === 'team') {
      const a = ideas.map(x => x.act).find(x => ['slot', 'sponsor', 'sponsorswap'].includes(x.type));
      if (!a) return;
      const sub = a.type === 'goto' ? a.sub : a.type.indexOf('sponsor') === 0 ? 'sponsors' : 'players';
      if (ui.player) { if (a.type === 'slot' && ui.player === a.id) mark(`[data-act=p-slot][data-slot="${a.slot}"]`); return; }
      if (ui.teamTab !== sub) { mark(`[data-act=team-tab][data-k=${sub}]`); return; }
      if (sub === 'players') mark(`[data-act=sq-tap][data-id="${a.id}"]`);
      else if (sub === 'recruits') mark('[data-act=sign]');
      else mark(`[data-act=sponsor][data-id="${a.add || a.id}"]`);
    } else if (tab === 'lab') { mark('.labcard [data-act$="-sign"]');
    } else if (tab === 'shop') {
      const a = ideas.map(x => x.act).find(x => x.type === 'fit' && S.bag[x.part] > 0);
      if (!a) return;
      const st = ui.shopTab === 'players' ? 'markers' : ui.shopTab;
      if (a.type === 'gear') { if (ui.marker) return; if (st !== 'gear') mark('[data-act=shop-tab][data-k=gear]'); else mark(`[data-act=gear][data-k=${a.k}]`); return; }
      if (ui.marker === a.mk) { if (ui.mkSlot !== a.k) mark(`[data-act=mk-slot][data-k=${a.k}]`); else mark(`[data-act=mk-fit][data-part=${a.part}]`); }
      else if (!ui.marker) { if (st !== 'markers') mark('[data-act=shop-tab][data-k=markers]'); else mark(`[data-act=mk-build][data-id="${a.mk}"]`); }
    }
  }
  /* The newer sections. Each has one short tip the first time it is opened, and until then HQ says it is open and
     takes him there. open(): is it available yet. here(): is he looking at it. go: the button that takes him. */
  const OPENED = [
    { k: 'cx', name: 'Complex', open: () => cxOpen(), here: () => tab === 'cx', go: 'data-tab="cx"', title: 'Your complex', text: 'Build your home ground here. Each building earns money or helps the team every week.' },
    { k: 'careers', name: 'Careers', open: () => (S.week || 1) >= 2 && rung('w5'), here: () => tab === 'team' && ui.teamTab === 'careers' && !ui.player, go: 'data-act="new-go" data-k="careers"', title: 'Careers', text: 'A better job pays more every work day. Promotions cost money once.' },
    { k: 'sponsors', name: 'Sponsors and fans', open: () => (S.trophies || []).some(n => n > 0), here: () => tab === 'team' && ui.teamTab === 'sponsors' && !ui.player, go: 'data-act="new-go" data-k="sponsors"', title: 'Sponsors and fans', text: 'Sponsors pay you every week. Fans buy merchandise and fill your stands.' },
    { k: 'rd', name: 'The Lab', open: () => PB.LAB_ORDER.some(labOpen), here: () => tab === 'lab', go: 'data-tab="lab"', title: 'The Lab', text: 'Build gear nobody else has. Sign a partner, pick what to work on, and set what you spend a week.' },
    { k: 'shoe', name: 'A shoe partner', open: () => labOpen('shoe') && !signed('shoe'), here: () => tab === 'lab', go: 'data-act="new-go" data-k="shoe"', title: 'A shoe partner', text: 'A company wants to build shoes for your team only.' },
    { k: 'labmask', name: 'A mask partner', open: () => labOpen('mask') && !signed('mask'), here: () => tab === 'lab', go: 'data-act="new-go" data-k="labmask"', title: 'A mask partner', text: 'A company wants to build masks for your team only.' },
    { k: 'labmark', name: 'A marker partner', open: () => labOpen('mark'), here: () => tab === 'lab', go: 'data-act="new-go" data-k="labmark"', title: 'A marker partner', text: 'Every version is more Accuracy for everyone.' },
    { k: 'labscope', name: 'A scope sponsor', open: () => labOpen('scope') && !signed('scope'), here: () => tab === 'team' && ui.teamTab === 'sponsors' && !ui.player, go: 'data-act="new-go" data-k="sponsors"', title: 'A scope sponsor', text: 'Sign them here and scope research opens in the Lab.' },
    { k: 'books', name: 'The books', open: () => (S.week || 1) >= 2, here: () => tab === 'fin', go: 'data-act="books" data-k="pl"', title: 'The books', text: 'Where the money came from and where it went: this week, last week and the season.' },
    { k: 'league', name: 'The league', open: () => !!S.lg, here: () => tab === 'events', go: 'data-tab="events"', title: 'The league', text: 'A match every week on a set schedule. Finish in the top two to move up.' }
  ];
  const openedNew = () => S && S.seen && !S.ob ? OPENED.filter(x => !S.seen[x.k] && x.open()) : [];
  const prepLesson = () => ui.tour >= 0;
  function tipFor() {
    if (!S || match || S.ob || !S.seen) return '';
    const fresh = openedNew().find(x => x.here()); if (fresh && !ui.player && !ui.marker) return 'new:' + fresh.k;
    if (staffOpen() && !S.seen.staff && !S.tour && !ui.player && !ui.marker) return 'staff';
    if (moodOn() && !S.seen.mood && !ui.player && !ui.marker) return 'mood';
    const k = tab === 'hq' ? (S.dayLog && !S.tour ? 'daylog' : '') : (ui.player || ui.marker ? '' : tab);
    return k && TIPS[k] && !S.seen[k] ? k : '';
  }
  function paintTour() {
    const box = $('#tour'); if (!box) return;
    document.querySelectorAll('.tour-hl').forEach(e => e.classList.remove('tour-hl'));
    const on = S && !match && !S.ob && ui.tour >= 0 && ui.tour < TOUR.length && prepping() && tab === 'hq';
    const tip = on ? '' : tipFor();
    box.hidden = !on && !tip;
    if (box.hidden) return;
    let sel;
    if (on) {
      const st = TOUR[ui.tour], last = ui.tour === TOUR.length - 1; sel = st.sel;
      box.innerHTML = `<div class="row"><span class="eyebrow" style="color:#aab1b5">Your first week · ${ui.tour + 1} of ${TOUR.length}</span><button class="tourskip" data-act="tour-skip">Skip</button></div>
        <b>${st.title}</b><div>${st.text()}</div>
        <div style="display:grid;grid-template-columns:1fr 2fr;gap:8px">${ui.tour ? '<button class="btn small ghost" data-act="tour-back" style="color:#fff;border-color:#fff">Back</button>' : '<span></span>'}<button class="btn small go" data-act="tour-next">${last ? 'Got it' : 'Next'}</button></div>`;
    } else {
      const t = tip.indexOf('new:') === 0 ? Object.assign({ sel: '#view' }, OPENED.find(x => x.k === tip.slice(4))) : tip === 'events' && openStage() < 3 ? { sel: '#view', title: 'Events', text: 'Play single matches here. Before each one you see your chance to win and pick Rush, Hold or Flank, then tap Sim it. Three wins and tournaments open.' } : TIPS[tip]; sel = t.sel;
      box.innerHTML = `<b>${t.title}</b><div>${t.text}</div><button class="btn small go" data-act="tip-ok" data-k="${tip}">Got it</button>`;
    }
    const targets = document.querySelectorAll(sel);
    targets.forEach(el => el.classList.add('tour-hl'));
    if (targets[0] && sel !== '#view') intoView(targets[0], 'center');
  }
  function tourTo(i) {
    if (i >= TOUR.length || i < 0) { ui.tour = -1; S.tut = true; save(); go('hq'); return; }
    ui.tour = i;
    go('hq');
  }

  // The week on HQ: five days, what each went on, and what is open to put in the free ones.
  /* The do is the plan (12/28, Tray): no planning step. Train, work, enter an event: each one spends days, and the
     week runs along the top of every page so he always sees what is left and what is coming. */
  const DAYN = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri'];
  function dayBoxes() {
    const t = S.tour, D = PB.PREP_DAYS, ev = S.wkEv || {}, L = lg();
    const box = i => { const d = i + 1, now = !t && d === S.day, busy = t && t.side && d >= t.d0 && d < t.d0 + t.side, past = d < S.day || (t && !t.side);
      return `<div class="daybox${now ? ' now' : busy ? ' ev' : past ? ' past' : ''}"><small>${DAYN[i] || 'Day ' + d}</small><b>${ev[d] ? esc(ev[d]) : busy ? (t.single ? 'Match' : t.friendly ? 'Challenge' : t.host ? 'Hosting' : esc(PB.TIERS[t.tier].name)) : now ? 'Today' : past ? 'Done' : 'Free'}</b></div>`; };
    const end = L ? (lgKind() === 'L' ? 'League match' : CAL_NAME[lgKind()]) : 'Tournament day';
    return `<div class="daystrip">${Array.from({ length: D }, (_, i) => box(i)).join('')}<div class="daybox fix"><small>Sat</small><b>${end}</b></div></div>`;
  }
  const weekOn = () => !!S && !S.ob && ui.tour < 0 && (S.week || 1) >= 2;
  function dayBar() { return weekOn() ? `<div class="daybar" id="daybar">${dayBoxes()}</div>` : ''; }   // the top of the pages where a day gets spent: Team, Events, Complex. HQ has the card; Gear spends no days
  function weekStrip() {
    if (!weekOn()) return '';
    const left = daysLeft(), D = PB.PREP_DAYS, pick = ui.could;
    const chip = (x, i) => (sideOpen(i) && DAY_COST[i] <= left ? `<button class="chipbtn${pick === i ? ' on' : ''}" data-act="could" data-i="${i}">${esc(x.name)} · ${DAY_COST[i]} day${DAY_COST[i] === 1 ? '' : 's'}</button>` : '');
    const could = left ? PB.TIERS.map(chip).join('') + (!hostWhy() ? `<button class="chipbtn" data-tab="events">Host · ${HOST_DAYS} days</button>` : '') + `<button class="chipbtn" data-tab="events">Challenge · ${CHAL_DAYS} day</button>` : '';
    const door = n => { const no = sizeWhy(n), poor = S.cash < feeFor(pick, n);
      return `<button class="btn ${no || poor ? '' : 'go'}" data-act="enter" data-i="${pick}" data-n="${n}" ${no || poor ? 'disabled' : ''}><b>${n} v ${n}</b><small>${no ? no : poor ? 'need ' + money(feeFor(pick, n)) : 'win ' + money(sidePrize(pick, n))}</small></button>`; };
    const doors = left && pick != null && sideOpen(pick) && DAY_COST[pick] <= left ? `<div class="eyebrow">${esc(PB.TIERS[pick].name)}: enter which division?</div><div class="doors">${PB.SIZES.map(door).join('')}</div>` : '';
    return `<div class="card" id="weekstrip"><div class="row"><div><div class="eyebrow">Your week</div><b>${left} of ${D} days free</b></div></div>
      ${dayBoxes()}
      ${could ? '<div class="could"><span class="eyebrow">Today you could</span>' + could + '</div>' : ''}${doors}</div>`;
  }
  /* Computer layout (12/28). On a screen 1000 px or wider the menu runs down the left and each page is laid out in
     columns. The cards are the same ones a phone shows: only where they sit changes. Matches, the first-week lesson
     and the sign-up pages keep the phone column. */
  let deskOn = false;
  const deskWide = () => { try { return !!(window.matchMedia && window.matchMedia('(min-width:1000px)').matches); } catch (e) { return false; } };
  const LOCK_SVG = '<svg aria-hidden="true" width="28" height="28" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.500" stroke-linecap="round"><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></svg>';
  // A box that is not open yet: it sits in its place, greyed, with a padlock and what opens it.
  const lockBox = (name, when) => `<div class="lockbox" role="group" aria-label="${esc(name)}, locked">${LOCK_SVG}<b>${esc(name)}</b><span>Opens: ${esc(when.charAt(0).toLowerCase() + when.slice(1))}</span></div>`;
  function deskHQ(P, next) {
    const prep = !S.tour && (prepping() || weekOn());
    return `${P.cup}${P.review}${P.lost}${P.desk}${prep ? P.main : `<div class="card hero">${next}</div>`}${P.live}${P.prac}${P.daylog}${P.paper}${P.books}${P.pnl}${P.money}${P.rank}${P.save}${P.news}`;
  }

  // Fans sit beside the cash on every page, with what last week did to them.
  function paintFans() {
    const el = $('#fans'); if (!el) return;
    el.hidden = !S || !!match || !!S.ob; if (el.hidden) return;
    const d = S.fanD; el.innerHTML = fansOn() ? `<b>${(S.fans || 0).toLocaleString('en-US')}</b> fans${d == null ? '' : ` <span class="${d < 0 ? 'down' : 'up'}">${d < 0 ? '−' : '+'}${Math.abs(d).toLocaleString('en-US')}</span>`}` : '🔒 fans';
    const v = $('#sidesave'); if (v) { v.hidden = !deskOn || !(canSignIn() || needsBackup()); v.innerHTML = v.hidden ? '' : `<b>${needsBackup() ? 'Back up your team. It is saved' : 'Saved'} on this computer only</b>${canSignIn() ? '<button class="btn small go" data-tab="acct">Sign in</button>' : ''}<button class="bylink" data-act="backup">Get a backup code</button>${needsBackup() ? '<button class="bylink" data-act="backup-later">Later</button>' : ''}${ui.bkMsg ? '<small>' + esc(ui.bkMsg) + '</small>' : ''}`; }
    const n = ACH.filter(a => S.ach && S.ach[a.k] != null).length, h = $('#achline'); if (h) { h.hidden = false; h.innerHTML = `Achievements<b>${n}/${ACH.length}</b>`; }
  }
  // A new version while the game is open: a ribbon, never a forced reload. Looks when he comes back to the page, at most every 10 minutes.
  const upd = { t: 0 };
  function updCheck() {
    const m = document.querySelector('meta[name=build]'), now = Date.now();
    if (!m || typeof fetch !== 'function' || !/^https?:$/.test(location.protocol) || document.hidden || now - upd.t < 6e5) return;
    upd.t = now;
    fetch('index.html?u=' + now, { cache: 'no-store' }).then(r => r.ok ? r.text() : '').then(x => { const n = (x.match(/name="build" content="(\d+)"/) || [])[1]; if (+n > +m.content) { upd.on = true; paintUpd(); } }).catch(() => { /* offline */ });
  }
  const paintUpd = () => { const el = $('#upd'); if (el) el.hidden = !upd.on || !S || !!match || !!S.ob; };
  if (typeof fetch === 'function') { document.addEventListener('visibilitychange', updCheck); setInterval(updCheck, 6e5); setTimeout(updCheck, 4000); }
  function render() {
    realLimits(); ageAll();
    paintUpd(); noSide(); if (tab !== 'hq') ui.room = ''; { const f = $('#fans'), h = $('#achline'), v = $('#sidesave'); if (f) f.hidden = true; if (h) h.hidden = true; if (v) v.hidden = true; }
    if (S && !match) { youTake(); arenaReturn(); }
    if (LV()) setTimeout(LV().sync, 0);      // who is on: follows the switch, the sign-in and the team slot
    const view = $('#view');
    deskOn = deskWide() && !!S && !match && !S.ob && !ui.handed && !(ui.tour >= 0);
    document.body.classList.toggle('desk', deskOn); view.setAttribute('data-dtab', deskOn ? ((tab === 'team' && ui.player) || tab === 'fin' || (tab === 'hq' && ui.room) || (tab === 'events' && S.tour) ? 'page' : tab) : '');
    if (ui.handed) { $('#tabs').hidden = true; const me1 = $('#me'); if (me1) me1.hidden = true; $('#cash').style.visibility = 'hidden'; view.innerHTML = `<div class="title">You're <em>signed in</em>.</div><div class="card"><div><b>Go back to the Paintball app.</b> It signs in by itself in a few seconds.</div><div class="muted">You can close this window.</div></div>`; return; }
    if (S && !consent()) { const c = { v: OK_V, t: new Date().toISOString(), track: false }; okMem = keeps ? null : c; try { localStorage.setItem(OK_KEY, JSON.stringify(c)); } catch (e) { /* ignore */ } }      // a team that came from an account or a code: counting starts off here too
    PB.setSeason(S ? S.season || 1 : 1);
    if (S && !S.lg && !S.ob && !CLASSIC && S.trophies && S.trophies[0] > 0) { lgStart(1); ui.lgNew = 1; S.t = Date.now(); saveLocal(); cloudPush(); }   // a team from before seasons existed joins the league now
    useNote(); useClock();
    if (S && cxTick()) { S.t = Date.now(); saveLocal(); cloudPush(); }
    cxClock();
    const tn = $('#team-name'), lc = $('#load-code');   // keep anything being typed across a redraw
    if (tn) ui.setupName = tn.value;
    const bt = $('#box-text'); if (bt) box.text = bt.value;
    if (lc) ui.loadText = lc.value;
    const an = $('#acct-name'), aw = $('#acct-pw');
    if (an) acct.name = an.value;
    if (aw) acct.pw = aw.value;
    document.documentElement.style.setProperty('--you', S ? S.color : ui.setupColor);
    document.documentElement.style.setProperty('--them', themColor());
    document.documentElement.style.setProperty('--them-light', themLight());
    $('#tabs').hidden = !S || !!match || !!S.ob;
    if (!S) { $('#tname').textContent = 'Paintball manager'; $('#trec').textContent = '3 v 3 tournament team'; $('#cash').style.visibility = 'hidden'; view.innerHTML = tab === 'own' && own.rows ? viewOwner() : viewSetup(); paintTour(); return; }
    $('#tname').textContent = S.name;
    $('#trec').textContent = `${lg() ? DIV_NAME[lg().div] + ' · ' : ''}Rating ${teamRating()} · ${S.wins}–${S.losses}`;
    $('#top').setAttribute('data-div', lg() ? String(lg().div) : ''); $('#app').setAttribute('data-div', lg() ? String(lg().div) : '');     // each league has its own look, richer as he climbs (12/28): no words needed
    $('#cash').style.visibility = 'visible';
    $('#cash').textContent = money(S.cash); paintFans();
    const ideas = S.tour ? [] : PB.staffMeeting(S).filter(a => a.act);
    // A dot means something free is waiting: a spare marker to hand out or a part already in the bag. Buying is the
    // player's call, so having cash never lights a tab.
    const free = a => a.act.type === 'givemk' || (a.act.type === 'fit' && S.bag[a.act.part] > 0);
    const dots = {
      hq: prepping() && weekOn() && S.players.some(needsRest),
      team: ideas.some(a => ['slot', 'sponsor', 'sponsorswap'].includes(a.act.type)),
      shop: ideas.some(free),
      events: (!S.tour && (S.day > PB.PREP_DAYS || openStage() < 3)) || (S.tour && !S.tour.done),
      lab: PB.LAB_ORDER.some(k => labOpen(k) && !labReady(k)),
      cx: !!ui.cxDone
    };
    const me = $('#me'); if (me) { me.hidden = !S || !!match || !!S.ob; me.classList.toggle('dot', !!(window.PBAuth && window.PBAuth.enabled && !window.PBAuth.user())); me.setAttribute('aria-current', String(tab === 'acct')); }
    document.querySelectorAll('#tabs button').forEach(b => { const tro = tab === 'hq' && ui.room === 'trophy'; b.setAttribute('aria-current', String(b.dataset.k === 'trophy' ? tro : b.dataset.tab === tab && !tro)); b.classList.toggle('dot', !!dots[b.dataset.tab] && b.dataset.tab !== tab); });
    const bm = ui.marker ? S.markers.find(x => x.id === ui.marker) : null;
    if (!bm) ui.marker = 0;
    view.innerHTML = match ? viewMatch() : S.ob === 'match' ? viewObMatch() : S.ob === 'drill' ? viewObDrill() : S.ob === 'color' ? viewObColor() : S.ob === 'name' ? viewObName() : S.ob === 'field' ? viewObField() : S.ob === 'save' ? viewObSave() : S.ob === 'pick' ? viewObPick() : bm ? viewMarker(bm) : tab === 'play' ? viewPlay() : tab === 'team' ? viewTeam() : tab === 'shop' ? (openStage() < 2 ? `<h2>Gear room</h2><div class="card soft lockbox"><div class="eyebrow">🔒 Locked</div><div><b>Win ${2 - openStage()} more match${2 - openStage() === 1 ? '' : 'es'}</b> to open the Gear room. A free marker comes with it.</div></div>` : viewShop()) : tab === 'events' ? dayBar() + viewEvents() : tab === 'acct' ? viewAccount() : tab === 'cx' ? viewComplex() : tab === 'own' ? viewOwner() : tab === 'fin' ? viewFin() : tab === 'lab' ? viewLab() : viewHQ();
    paintTour();
    paintHot(ideas);
    paintToast(); paintPop();
    cx3Mount(); kitMount(); mk3Mount(); fig3Mount();
  }
  function fitPart(m, k, it) {
    if (!m || !it || it.slot !== k || m[k] === it.id) return false;
    const stock = it.id === PB.STOCK[k];
    if (!stock && !(S.bag[it.id] > 0)) {            // not owned yet: buy it
      const cost = PB.priceFor(it, S.staff.tech, sponsorDisc());
      if (S.cash < cost) return false;
      S.cash -= cost; S.bag[it.id] = (S.bag[it.id] || 0) + 1; book('out', 'Markers and parts', it.name, cost);
    }
    if (!stock) S.bag[it.id]--;
    if (m[k] !== PB.STOCK[k]) S.bag[m[k]] = (S.bag[m[k]] || 0) + 1;   // the old part goes back in the bag
    m[k] = it.id;
    return true;
  }
  function doAdvice(a) {
    const x = a && a.act; if (!x) return; const was = JSON.stringify(S); doAct(a, x);
    if (!ui.deskNote && tab === 'hq' && x.type !== 'goto' && x.type !== 'player') ui.deskNote = JSON.stringify(S) === was ? 'That cannot be done right now.' : 'Done.';      // never a button that does nothing
  }
  function doAct(a, x) {
    if (x.type === 'jobs') Object.keys(x.plan).forEach(id => { S.jobs[id] = x.plan[id]; if (x.back) S.jobBack[id] = x.back[id]; });
    else if (x.type === 'slot') { const j = slotOf(x.id); if (j !== x.slot) { if (j >= 0) S.lineup[j] = S.lineup[x.slot]; S.lineup[x.slot] = x.id; } }
    else if (x.type === 'givemk') { const m = S.markers.find(q => q.id === x.mk), cur = S.markers.find(q => q.pid === x.pid); if (m && !m.pid) { if (cur) cur.pid = 0; m.pid = x.pid; } }
    else if (x.type === 'fit') fitPart(S.markers.find(q => q.id === x.mk), x.k, PB.ITEM[x.part]);
    else if (x.type === 'gear') { const lv = S.gear[x.k], cost = PB.GEAR_COST[lv]; if (lv < PB.GEAR_COST.length && S.cash >= cost) { S.cash -= cost; S.gear[x.k]++; book('out', WEAR, PB.GEAR[x.k].levels[S.gear[x.k]], cost); } }
    else if (x.type === 'sponsor') { const sp = PB.SPONSORS.find(q => q.id === x.id); if (sp && S.trophies[sp.tier] > 0 && !S.sponsors.includes(sp.id) && S.sponsors.length < S.staff.mgr) { S.sponsors.push(sp.id); sponsorNews(sp.id); } }
    else if (x.type === 'sponsorswap') { const at = S.sponsors.indexOf(x.drop); if (at >= 0 && !S.sponsors.includes(x.add)) { S.sponsors.splice(at, 1, x.add); sponsorNews(x.add); } }
    else if (x.type === 'player') { ui.player = x.id; ui.teamTab = 'players'; ui.pickMk = false; tab = 'team'; }
    else if (x.type === 'paywage') { const lv = hired(x.k), w = wageOf(lv); if (lv && !S.staff[x.k] && S.cash >= w) { S.cash -= w; S.staff[x.k] = lv; tally('back', w); book('out', 'Staff wages', PB.STAFF[x.k].name + ' (paid late)', w); } }
    else if (x.type === 'enter') { const why = enterWhy(x.tier, evN()); if (why) { ui.deskNote = why; return; } enter(x.tier, evN()); if (S.tour) { tab = 'events'; ui.room = ''; } }
    else if (x.type === 'sign') { const p = S.market.find(q => q.id === x.id); if (signAgent(x.id)) ui.deskNote = p.name + ' signed.'; else ui.deskNote = S.players.length >= PB.MAX_ROSTER ? 'Your roster is full.' : 'Not enough cash.'; return; }
    else if (x.type === 'rest') { const p = byId(x.id); if (p) { setJob(p, 'rest'); ui.deskNote = first(p.name) + ' rests today.'; } return; }
    else if (x.type === 'staffup') { ui.deskNote = staffLift(x.k) ? PB.STAFF[x.k].name + ' moved up a level.' : 'Not enough cash.'; return; }
    else if (x.type === 'goto') { go(x.tab); if (x.sub) { ui.teamTab = x.sub; if (x.sub === 'recruits') ui.recTab = 'free'; render(); } }
  }
  function go(t) {
    if (S && S.tour && S.tour.done && !match && t !== 'events') { closeTour(); save(); }
    tab = t; ui.books = ''; ui.room = ''; ui.deskNote = ''; ui.ideaAt = 0; ui.pickSlot = -1; ui.armed = ''; ui.giveMk = 0; ui.player = 0; ui.pickMk = false; ui.slotPick = ''; ui.marker = 0; ui.pick5 = -1; if (t !== 'team') ui.teamTab = 'players'; render(); $('#view').scrollTop = 0; }

  /* ---------- Actions ---------- */
  // Why he cannot enter this event today, or '' if he can. The scout asks this before he recommends one (1/1).
  function enterWhy(i, n) {
    if (S.tour) return 'You are already in an event.'; if (openStage() < 3) return 'Tournaments are not open yet.';
    const side = prepping() && sideOpen(i) ? DAY_COST[i] : 0;
    if (prepping() && !side) return 'That one is played on a Saturday.'; if (prepping() && side > daysLeft()) return 'Not enough days left this week.';
    if (i > 0 && i < GRAND && !majorOpen(i)) return 'Win the smaller events before it first.';
    if (!side) { if (lg()) { const k = lgKind(); if (k === 'L') return 'Today is a league match.'; if (i >= GRAND ? !(k === 'G' && lg().invite === i) : i > S.unlocked) return 'You are not invited yet.'; }
      else if (i > S.unlocked) return 'Not open yet.'; }
    if (S.cash < feeFor(i, n) + tripCost(tripMajor(i, n))) return 'Not enough cash for the entry fee and the trip.';
    return sizeWhy(n) || (lineupFor(n) ? '' : 'Your lineup is not full.');
  }
  PB.canEnter = i => !!S && !enterWhy(i, evN());
  PB.enterDays = i => prepping() && sideOpen(i) ? DAY_COST[i] : 0;
  function enter(i, n) {
    const tier = PB.TIERS[i]; n = PB.SIZES.indexOf(n) >= 0 ? n : 3;
    if (enterWhy(i, n)) return;
    const side = prepping() && sideOpen(i) ? DAY_COST[i] : 0, trip = tripMajor(i, n);          // side: played on free days this week; the week goes on afterwards
    S.cash -= feeFor(i, n); tally('fee', feeFor(i, n)); book('out', 'Entry fees', tier.name, feeFor(i, n));
    S.tour = { tier: i, n, field: fieldOf(i), round: 0, entrants: [{ you: true }].concat(PB.genOpponents(R, tier, tier.size - 1, n)), rounds: [], done: false, result: null, champ: '' };
    if (TIER_MAP[i]) S.tour.field.map = TIER_MAP[i];
    if (side) { S.tour.side = side; S.tour.sp = sidePrize(i, n); S.tour.d0 = S.day; }
    payTrip(S.tour, trip, tier.name);
    S.last = null; S.dayLog = null; S.lastTier = i;
    rollRound();
  }
  // Decide what the next opponent will really play, and what the scout thinks they will play.
  function rollRound() {
    const t = S.tour; if (!t || t.done) return;
    t.oppPlan = PB.oppPlan(R, t.entrants[1].style);
    t.q = PB.scoutAcc(S.staff.scout);
    t.report = PB.scoutReport(R, t.oppPlan, t.q);
  }

  function runBracketRound(F, name, rounds) {
    const res = [], next = [];
    for (let i = 0; i < F.length; i += 2) {
      const aw = PB.quickWin(F[i].rating, F[i + 1].rating, R), close = R() < 0.5;
      res.push({ a: F[i].name, b: F[i + 1].name, sa: aw ? 2 : (close ? 1 : 0), sb: aw ? (close ? 1 : 0) : 2 });
      next.push(aw ? F[i] : F[i + 1]);
    }
    if (res.length) rounds.push({ name, res });
    return next;
  }

  // A match is played one point at a time, so the plan can change between points. The score so far is kept with
  // the tournament (t.live), so reloading in the middle cannot replay a lost point.
  // full = Sim it: the whole match on one plan, no stops. Otherwise Coach it: stop after every point for his call.
  function simMatch(full) {
    const t = S.tour; if (!t || t.done || match) return;
    const opp = t.entrants[1];
    if (!t.live) t.live = { sa: 0, sb: 0, k: 0, odds: Math.round(matchOdds()[S.plan] * 100), lastOpp: null };
    const names = lineupIds().map(id => first(byId(id).name)).concat(opp.players.map(p => first(p.name)));
    const m = { points: [], score: [t.live.sa, t.live.sb], won: false, live: !full, shown: [t.live.sa, t.live.sb] };
    const setup = !full && !t.live.cur;          // a fresh coached point: the coach sets it up before the horn
    if (!setup) livePoint(m, opp, full);
    if (full) while (!decided(m)) livePoint(m, opp, true);
    startPlayback(m, opp, names, setup);
  }
  /* ---- A real match played in 3D. The manager hands the match to the 3D page (arena.html): who is playing, their
     stats, the score so far. The 3D page never touches the save; it writes only a result, and this file books that
     result like any other match. A match id ties the two together, so an old result can never land on a new match. ---- */
  const A_MATCH = 'paintball-arena-match', A_RESULT = 'paintball-arena-result';
  function play3d() {
    const t = S.tour; if (!t || t.done || match || (S.ob && S.ob !== 'field')) return;
    const opp = t.entrants[1];
    if (!t.live) t.live = { sa: 0, sb: 0, k: 0, odds: Math.round(matchOdds()[S.plan] * 100), lastOpp: null };
    const lv = t.live, ids = lineupIds(), mine = lineupStats();
    lv.cur = null; lv.mid = Date.now().toString(36) + Math.floor(R() * 1e9).toString(36);
    const pack = { v: 1, ret: S.reticle | 0, easy: t.single && openStage() < 3 ? openStage() : null, first: t.first | 0, mid: lv.mid, team: S.name, color: S.color, them: themColor(), mute: !!S.mute, plan: S.plan, sa: lv.sa, sb: lv.sb, k: lv.k, need: 2, more: !t.league && !t.single && t.entrants.length > 2,
      label: t.first ? 'Match ' + (t.first + 2) : t.league ? 'League match' : PB.roundName(tierOf(t).size, t.round),
      mine: ids.map((id, i) => ({ n: first(byId(id).name), st: mine[i], air: PB.airHold(mkOf(byId(id))), gun: PB.gunTier(mkOf(byId(id))), scope: PB.scopeOf(mkOf(byId(id)), S.gear), num: byId(id).num | 0, ln: lastName(byId(id).name) })),
      opp: { name: opp.name, style: opp.style, rating: opp.rating, plan: lv.k === 0 || !lv.lastOpp ? (t.oppPlan || null) : null, last: lv.lastOpp || null, players: opp.players.map(p => ({ n: first(p.name), st: p })) },
      paint: paintOn() ? { use: S.paint.use, left: S.paint[S.paint.use] | 0, fire: fireNow() } : null,
      opts: Object.assign(fatigue(opp), { openA: opensSet() ? opens().slice() : null }) };
    try { localStorage.removeItem(A_RESULT); localStorage.setItem(A_MATCH, JSON.stringify(pack)); } catch (e) { return; }
    save();
    window.location.href = 'arena.html?m=1';
  }
  // Back from the 3D page: book whatever points were played. A finished match is booked; a match left part-way keeps its score.
  function arenaReturn() {
    let r = null; try { const raw = localStorage.getItem(A_RESULT); if (!raw) return false; r = JSON.parse(raw); } catch (e) { return false; }
    const t = S && S.tour, lv = t && t.live;
    if (!r || !t || t.done || match || !lv || !lv.mid || r.mid !== lv.mid) return false;
    try { localStorage.removeItem(A_RESULT); localStorage.removeItem(A_MATCH); } catch (e) { /* ignore */ }
    const opp = t.entrants[1], m = { points: [], score: [lv.sa, lv.sb], won: false, live: true, shown: [lv.sa, lv.sb] }, ok = n => n === (n | 0) && n >= 0 && n < fmtN() * 2;
    (Array.isArray(r.points) ? r.points : []).slice(0, 3).forEach(p => {
      if (decided(m) || !p) return;
      const w = p.w ? 0 : 1;
      m.points.push({ winner: w, frames: [], shots: [], outs: (Array.isArray(p.outs) ? p.outs : []).filter(o => o && ok(o.who) && ok(o.by)).map(o => ({ t: 0, who: o.who, by: o.by })) });
      if (p.me === (p.me | 0) && p.me >= 0 && p.me < fmtN()) { { const s2 = p.me2 === (p.me2 | 0) && p.me2 >= 0 && p.me2 < fmtN() && p.me2 !== p.me ? p.me2 : null; youPoint(p.me, m.points[m.points.length - 1].outs, fmtN(), s2, p.from | 0); } lv.me = 1; }
      usePaint(p.pg, Math.min(50000, p.used | 0));
      m.score[w]++; lv.sa = m.score[0]; lv.sb = m.score[1]; lv.k++; if (PB.PLANS[p.opp]) lv.lastOpp = p.opp;
    });
    delete lv.mid;
    if (decided(m)) { m.won = m.score[0] > m.score[1]; bookMatch(m, opp);
      if (S.ob === 'field') { if (m.won) { if (S.obn >= 4) S.ob = 'save'; else S.obn = 4; } S.obLost = m.won ? 0 : 1; S.tour = null; S.last = null; ui.pops = []; tab = 'hq'; save(); return true; } }
    else { lv.p3 = (lv.p3 || []).concat(m.points.map(p => ({ winner: p.winner, outs: p.outs }))); save(); }   // left part-way: keep these points for the players' records
    tab = S.ob ? 'hq' : 'events';
    // "Next match" on the 3D page: a win with another round to play goes straight into it. Anything he should read first (a pop-up) keeps him here.
    if (/[?&]next=1/.test(location.search)) { try { history.replaceState(null, '', location.pathname); } catch (e) { /* ignore */ }
      if (S.tour && !S.tour.done && !match && !(ui.pops && ui.pops.length)) { save(); play3d(); } }
    return true;
  }
  window.addEventListener('pageshow', e => { if (e.persisted && S) render(); });   // coming back with the browser's Back button
  // Money that has to fit a narrow card: $9,950 stays as it is, $52,581 becomes $52.6k, $1,240,000 becomes $1.24m.
  // Text that always fits its box: --c is how many digits wide it is, and .fit in index.html makes the letters smaller to suit.
  const fitNum = t => `<span class="fit" style="--c:${[...String(t)].reduce((a, c) => a + (c === ',' || c === '.' ? 0.5 : 1), 0)}">${t}</span>`;
  const moneyK = n => Math.abs(n) >= 1e6 ? '$' + (n / 1e6).toFixed(2) + 'm' : Math.abs(n) >= 1e4 ? '$' + (n / 1e3).toFixed(1) + 'k' : money(n);
  // Bring something into view by scrolling the page up or down only. The browser's own scrollIntoView also slides
  // the screen sideways when anything pokes past the edge, which pushed the money off the top of the screen.
  function intoView(el, where) {
    const v = document.getElementById('view'); if (!el || !v || !el.getBoundingClientRect) return;
    const r = el.getBoundingClientRect(), vr = v.getBoundingClientRect();
    v.scrollTop += where === 'start' ? r.top - vr.top - 8 : r.top - vr.top - (v.clientHeight - r.height) / 2;
    noSide();
  }
  // Redraw without the page moving: the card he tapped stays where it was on the screen.
  function stayPut(id) { const at = () => { const e = document.getElementById(id); return e ? e.getBoundingClientRect().top : null; }, y = at(); save(); render(); const z = at(), v = $('#view'); if (y != null && z != null) v.scrollTop += z - y; noSide(); }
  function noSide() { const v = document.getElementById('view'); if (v && v.scrollLeft) v.scrollLeft = 0; const de = document.documentElement; if (de.scrollLeft) de.scrollLeft = 0; if (document.body.scrollLeft) document.body.scrollLeft = 0; if (window.scrollX || window.scrollY) window.scrollTo(0, 0); }
  window.addEventListener('scroll', noSide, { passive: true });
  const decided = m => m.score[0] >= 2 || m.score[1] >= 2;
  // Opening spots the coach has set, per team size. null for a slot means "where the plan sends him".
  const opens = () => { const n = fmtN(); S.opens = S.opens || {}; const a = S.opens[n]; return Array.isArray(a) && a.length === n ? a : (S.opens[n] = Array.from({ length: n }, () => null)); };
  const opensSet = () => opens().some(Boolean);
  // How many calls he gets in one point: one, and a second once the coach is a former division player or better.
  const callsPer = () => rung('win1') ? 1 + ((S.staff.coach || 0) >= 2 ? 1 : 0) : 0;
  // The flag game a point is (or was), wherever it is in its life: still running, finished, or the set-up screen.
  const flagOf = P => P && P.X && P.X.fl ? { mode: P.X.fl.mode, base: P.X.fl.base, log: P.X.fl.log } : P && P.mode ? { mode: P.mode, base: P.base, log: P.flags || [] } : null;
  const indexPt = pt => { pt.byTick = {}; pt.shots.forEach(x => (pt.byTick[x.t] = pt.byTick[x.t] || []).push(x)); pt.outsAt = {}; pt.outs.forEach(o => (pt.outsAt[o.t] = pt.outsAt[o.t] || []).push(o)); };
  // One live point. Its dice (seed), the opponent's plan and any calls already made are saved before it is played,
  // so reloading in the middle replays the very same point instead of dealing a new one.
  // auto = no stops (Sim it, Skip to result). Otherwise it stops for the coach's call and returns with pt.X set.
  function livePoint(m, opp, auto, you) {
    const t = S.tour, lv = t.live;
    if (!lv.cur) {
      const oppPlan = lv.k === 0 || !lv.lastOpp ? (t.oppPlan || PB.oppPlan(R, opp.style)) : (R() < 0.7 ? lv.lastOpp : PB.oppPlan(R, opp.style));   // most teams stick with what they came to play
      lv.cur = { seed: Math.floor(R() * 4294967296), opp: oppPlan, plan: S.plan, calls: [], auto: !!auto, opens: auto ? null : opens().slice(), you: auto || you == null ? null : you, pg: paintNow(), pf: fireNow() };
      save();
    }
    const cur = lv.cur; if (auto) cur.auto = true;
    const rng = PB.rng(cur.seed), X = PB.pointInitK(lineupStats(), opp.players, cur.plan, cur.opp, Object.assign(fatigue(opp), { openA: cur.opens || null, paintA: paintHit(cur.pg, cur.pf) }), lv.k);
    const pt = { X, rng, planA: cur.plan, planB: cur.opp, frames: X.frames, shots: X.shots, outs: X.outs, winner: -1, said: [], asks: 0, seen: 0 };
    m.points.push(pt);
    runLive(m, opp, pt);
  }
  // Run the point on from where it stands. Stops at the next moment for a call unless one is already on file.
  function runLive(m, opp, pt) {
    const lv = S.tour.live, cur = lv.cur, X = pt.X;
    if (cur.auto) { X.ps.forEach(p => { p.you = false; }); pt.you = null; }     // skipped: he plays himself again
    else if (cur.you != null && X.ps[cur.you]) { pt.you = cur.you; X.ps[cur.you].you = true; PB.youLoad(X, cur.you); indexPt(pt); return; }   // you play him: the point runs one tick at a time
    for (;;) {
      const stop = cur.auto || pt.asks >= callsPer() ? null : pt.asks === 0 ? (x => x.outs.length > 0 || x.t >= 10) : (x => x.outs.length > pt.seen);
      const paused = PB.pointRun(X, pt.rng, stop);
      if (!paused) break;
      pt.seen = X.outs.length;
      const c = cur.calls[pt.asks];
      if (c === undefined) { indexPt(pt); pt.waiting = true; return; }     // wait for the coach
      applyCall(pt, c);
    }
    endLive(m, opp, pt);
  }
  function endLive(m, opp, pt) {
    const lv = S.tour.live, cur = lv.cur, X = pt.X;
    const res = PB.pointEnd(X, pt.rng);
    pt.winner = res.winner; pt.reason = res.reason; pt.left = res.left; pt.mode = res.mode; pt.flags = res.flags; pt.base = res.base; pt.waiting = false; pt.X = null; indexPt(pt);
    m.score[pt.winner]++; usePaint(cur.pg, pt.shots.filter(x => x.from < X.n).length * PB.PAINT_BURST * (PB.FIRE[cur.pf] || PB.FIRE.norm).use);
    lv.sa = m.score[0]; lv.sb = m.score[1]; lv.k++; lv.lastOpp = cur.opp; lv.cur = null;
    if (decided(m)) { m.won = m.score[0] > m.score[1]; bookMatch(m, opp); } else save();
  }
  // c = [slot, kind] or null for "no call". Says what happened so the ticker can tell him.
  function applyCall(pt, c) {
    pt.asks++;
    if (!c) { pt.said.push({ t: pt.X.t, text: 'No call. They play on.' }); return; }
    const who = first(byId(lineupIds()[c[0]]).name), r = PB.pointOrder(pt.X, 0, c[0], c[1], pt.rng);
    pt.said.push({ t: pt.X.t, text: r.ok ? ({ push: who + ' pushes up!', hold: who + ' digs in.', cover: who + ' lays down cover fire.' })[c[1]] : who + " didn't hear the call." });
  }
  /* ---- You play one of your players. Tap a bunker and he runs to it; tap an opponent and he leans out and shoots;
     tuck in and nobody in front of his bunker can hit him. Everyone else plays as usual. ---- */
  const YOU_MS = 520;
  const youOn = P => P && P.you != null && P.X ? P.X.ps[P.you] : null;
  function youTick(M, P) {            // one tick of the point, with your orders applied first
    const X = P.X, me = X.ps[P.you];
    if (me.alive) {
      if (me.aim != null && !X.ps[me.aim].alive) { me.aim = null; me.out = 0; }
      if (me.aim != null && !me.moving) { const side = PB.youSide(X, P.you); if (!side && me.out) setTicker('No line on him now. Tucked in.'); me.out = side; if (!side) me.aim = null; }
    }
    const was = me.alive, b0 = me.balls, r0 = me.reload, n0 = (X.notes || []).length;
    const paused = PB.pointRun(X, P.rng, () => true);
    if (was && !me.alive) { P.youOut = true; tutEnd(false); youPanel(); }
    else if (was) {
      if ((X.notes || []).length > n0) setTicker('Your team is covering your run.');
      if (b0 > 0 && me.balls === 0) setTicker(me.pods > 0 || me.reload > 0 ? 'Hopper empty! Tuck in to reload.' : 'Out of paint. Run, hide, or draw their fire.');
      if (r0 > 0 && me.reload === 0) setTicker('Reloaded. ' + me.pods + (me.pods === 1 ? ' pod' : ' pods') + ' left.');
      else if (!r0 && me.reload > 0) setTicker('Reloading… stay tucked in.');
      youPaint(me);
    }
    if (paused) indexPt(P); else endLive(M.m, M.opp, P);
  }
  const youPaintText = me => me.reload > 0 ? 'Reloading…' : 'Paint ' + '●'.repeat(Math.max(0, me.balls)) + '○'.repeat(Math.max(0, PB.YOU.hopper - me.balls)) + ' · ' + me.pods + (me.pods === 1 ? ' pod' : ' pods');
  function youPaint(me) { const el = $('#you-paint'); if (el) el.textContent = youPaintText(me); const rb = $('#you-reload'); if (rb) rb.disabled = !(me.pods > 0) || me.balls >= PB.YOU.hopper || me.reload > 0; }
  function youReload() {
    const M = match, P = M && M.m.points[M.pt], me = youOn(P); if (!me || !me.alive) return;
    if (PB.youReload(P.X, P.you)) { setTicker('Reloading… stay tucked in.'); youPaint(me); draw(); }
  }
  /* ---- The lesson: the first time you play a player, the point stops and walks you through shoot, tuck in, run. ---- */
  const TUT_KEY = 'paintball-manager-youtut';
  const tutSeen = () => { try { return localStorage.getItem(TUT_KEY) === '1'; } catch (e) { return true; } };
  function tutEnd(done) { const M = match; if (M) M.tut = null; const el = $('#youtut'); if (el) el.hidden = true; if (done) { try { localStorage.setItem(TUT_KEY, '1'); } catch (e) { /* ignore */ } } }
  function tutShow(M, step, text, btn) {
    const el = $('#youtut'); if (!el) return;
    el.hidden = false;
    el.innerHTML = `<div class="row"><div class="eyebrow">Lesson · ${step} of 4${M.tut && M.tut.hold ? ' · the point is paused' : ''}</div><button class="tourskip" data-act="tut-skip">Skip</button></div><div>${text}</div>${btn ? '<button class="btn small" data-act="tut-ok" style="justify-self:start">Got it</button>' : ''}`;
    el.scrollIntoView && $('#view') && ($('#view').scrollTop = 0);
  }
  const youSees = (X, i) => { const me = X.ps[i]; if (me.moving) return 0; let n = 0; X.ps.forEach((g, gi) => { if (g.team === me.team || !g.alive) return; const k = me.aim; me.aim = gi; if (PB.youSide(X, i)) n++; me.aim = k; }); return n; };
  // Called every frame while you play. Returns true while the point should stand still.
  function tutStep(M, P) {
    const me = youOn(P); if (!me || !me.alive) return false;
    const X = P.X, T = M.tut;
    if (!T) {
      if (M.tutOff || tutSeen() || me.moving || X.t < 2) return false;
      M.tut = { s: 1, hold: true };
      tutShow(M, 1, youSees(X, P.you) ? 'The white ring is <b>you</b>. You are tucked in behind your bunker, so nobody in front can hit you. A <b>dashed ring</b> marks an opponent you can hit from here. <b>Tap one.</b>'
        : 'The white ring is <b>you</b>. You are tucked in, so nobody in front can hit you. Nobody is in sight from here, so <b>tap a bunker further up</b> to run to it.');
      return true;
    }
    if (T.s === 1) {
      if (me.moving) { T.s = 4; T.hold = false; T.until = performance.now() + 9000; tutShow(M, 4, 'You are <b>running</b>, and in the open until you get there. When you arrive, tap a dashed-ring opponent to shoot, and tap your own bunker to tuck in. That is the whole game.', true); tutEnd2(M); return false; }
      if (me.aim != null) { T.s = 2; T.hold = false; T.t0 = X.t; tutShow(M, 2, 'You are <b>leaning out and shooting</b>. Each burst uses paint: the dots under you. The longer you stay out, the easier you are to hit.'); return false; }
      return true;
    }
    if (T.s === 2) {
      if (!me.out && me.aim == null) { T.s = 3; T.hold = true; tutShow(M, 3, 'Tucked in and safe again. An empty hopper reloads by itself while you are tucked in. Now <b>tap another bunker</b> and you run to it. A teammate behind you will fill the one you leave.'); return true; }
      if (!T.hold && X.t >= T.t0 + 2) { T.hold = true; tutShow(M, 2, 'That is long enough out there. <b>Tap your own bunker</b> to tuck back in.'); }
      return T.hold;
    }
    if (T.s === 3) {
      if (me.moving) { T.s = 4; T.hold = false; T.until = performance.now() + 9000; tutShow(M, 4, 'You are <b>running</b>, and in the open until you get there. Your team covers you if they can. Run, lean out, tuck in: that is the whole game.', true); tutEnd2(M); return false; }
      return true;
    }
    if (T.s === 4 && performance.now() > T.until) tutEnd(true);
    return false;
  }
  function tutEnd2() { try { localStorage.setItem(TUT_KEY, '1'); } catch (e) { /* ignore */ } }
  function youPanel() {
    const M = match, ctl = $('#mctl'); if (!M || !ctl) return;
    const P = M.m.points[M.pt], me = youOn(P), ids = lineupIds();
    ctl.style.display = 'grid'; ctl.style.gridTemplateColumns = '1fr';
    if (!me || !me.alive) { ctl.style.gridTemplateColumns = '1fr 1fr'; ctl.innerHTML = `<button class="btn ghost" data-act="speed" id="spd">Speed ×${M.speed}</button><button class="btn" data-act="skip">Skip to result</button>`; return; }
    M.speed = 1;
    ctl.innerHTML = `<div class="banner" style="border-left-color:var(--gold)"><div class="eyebrow">You are ${esc(first(byId(ids[P.you]).name))} · ${PB.SLOT_NAME[PB.rolesFor(ids.length)[P.you]]}</div>
        <div>Tap a <b>bunker</b> to run there. Tap a <b>ringed opponent</b> to lean out and shoot. Tap <b>your own bunker</b> to tuck in: nobody in front can hit you.</div></div>
      <div id="you-paint" class="eyebrow" style="text-align:center;font-size:13px">${youPaintText(me)}</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><button class="btn go" data-act="you-tuck">Tuck in</button><button class="btn" data-act="you-reload" id="you-reload">Reload</button></div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><button class="btn ghost small" data-act="tut-again">Show the lesson</button><button class="btn ghost small" data-act="skip">Skip the point</button></div>`;
    youPaint(me);
  }
  // A tap on the field while you play: an opponent to shoot at, or a bunker to run to (your own bunker tucks you in).
  function youTap(x, y) {
    const M = match; if (!M || M.phase !== 'play') return;
    const P = M.m.points[M.pt], me = youOn(P); if (!me || !me.alive) return;
    const X = P.X, asp = PB.GEO.asp;
    let foe = -1, fd = 0.075; X.ps.forEach((g, gi) => { if (g.team !== 1 || !g.alive) return; const d = Math.hypot(g.x - x, (g.y - y) * asp); if (d < fd) { fd = d; foe = gi; } });
    if (foe >= 0) {
      if (me.balls === 0) { setTicker(me.reload > 0 ? 'Reloading… stay tucked in.' : me.pods > 0 ? 'Hopper empty. Tuck in to reload.' : 'Out of paint.'); return; }
      me.aim = foe;
      if (!me.moving) { const side = PB.youSide(X, P.you); if (side) { me.out = side; setTicker('Out and shooting at ' + M.names[foe] + '.'); } else { me.out = 0; me.aim = null; setTicker('No line on ' + M.names[foe] + ' from here. Move to another bunker.'); } }
      else setTicker('Shooting at ' + M.names[foe] + ' on the run.');
      draw(); return;
    }
    let bk = null, bd = 0.085; X.bk.forEach(q => { const d = Math.hypot(q.x - x, (q.y - y) * asp); if (d < bd) { bd = d; bk = q; } });
    if (!bk) return;
    const mine = !me.moving && Math.hypot(bk.x - me.x, bk.y - me.y) < PB.LOS.own && bk.y <= me.y;
    if (mine) { youTuck(); return; }
    const fill = PB.youRun(X, P.you, bk); me.aim = null; setTicker(fill >= 0 ? 'Running. ' + M.names[fill] + ' fills your bunker.' : 'Running. You are in the open until you get there.'); draw();
  }
  function youTuck() {
    const M = match, P = M && M.m.points[M.pt], me = youOn(P); if (!me || !me.alive || me.moving) return;
    me.out = 0; me.aim = null; setTicker('Tucked in.'); draw();
  }
  function youGo() {
    const M = match; if (!M || M.phase !== 'coach') return;
    const slot = M.openWho || 0;
    livePoint(M.m, M.opp, false, slot);
    M.pt = M.m.points.length - 1; M.tick = 0; M.frac = 0; M.splats = []; M.phase = 'intro'; M.timer = 800; M.last = 0; M.speed = 1; M.banner = 'Point ' + (M.pt + 1 + (M.m.shown ? M.m.shown[0] + M.m.shown[1] : 0));
    youPanel(); setTicker('10 seconds… go! You are ' + M.names[slot] + '.');
    requestAnimationFrame(loop);
  }
  // Skip to result: finish the point in hand with no more calls, then play out the rest of the match the same way.
  function finishLive() {
    const M = match; if (!M || !M.m.live) return;
    const last = M.m.points[M.m.points.length - 1];
    if (last && last.X && S.tour && S.tour.live && S.tour.live.cur) { S.tour.live.cur.auto = true; last.waiting = false; runLive(M.m, M.opp, last); }
    while (!decided(M.m)) livePoint(M.m, M.opp, true);
  }
  /* The Sunday Splat (12/30): the front page is the last event he finished. Every fact on it happened: the rounds, the
     scores, and the star, who is the player with the most tags across the event. Kept small, one edition at a time. */
  /* The week's news (1/1): anything worth a line in The Sunday Splat calls inPaper(kind, headline, line) when it happens.
     The paper prints this week's and last week's, the biggest kind first. Same kind and headline twice is one line. */
  const PAPER_RANK = ['retire', 'sign', 'sponsor', 'partner', 'host', 'built', 'special', 'fans', 'staff', 'gone', 'level'];
  const paperOut = (k, h) => { S.wkNews = (S.wkNews || []).filter(x => !(x.k === k && x.h === h)); };
  const inPaper = (k, h, d) => { paperOut(k, h); S.wkNews = S.wkNews.concat({ k, h: String(h).slice(0, 60), d: String(d).slice(0, 110), wk: S.week || 1 }).slice(-24); };
  const sponsorNews = id => { const q = PB.SPONSORS.find(x => x.id === id); if (q) inPaper('sponsor', q.name, 'The new sponsor' + (q.pay ? ', ' + money(q.pay) + ' a week.' : '.')); };
  function paperNote(t, ids, m, lv, opp, rn, tier) {
    const g = t.pn || (t.pn = { r: [], tg: {} });
    g.r.push({ n: rn, o: opp.name, a: m.score[0], b: m.score[1], w: m.won ? 1 : 0 });
    ids.forEach((id, i) => { const k = (lv.p3 || []).concat(m.points).reduce((x, pt) => x + pt.outs.filter(o => o.by === i).length, 0); if (k) g.tg[id] = (g.tg[id] || 0) + k; });
    if (!t.done) return;
    S.lgLast = null;      // the season's front page has had its week
    const best = Object.keys(g.tg).sort((x, y) => g.tg[y] - g.tg[x])[0], p = best && byId(+best);
    S.paper = { wk: S.week || 1, k: t.league ? 'league' : t.single ? 'single' : t.friendly ? 'friendly' : t.host ? 'host' : t.step ? 'step' : 'major', ev: t.league ? DIV_NAME[t.tier] + ' League' : t.single ? 'Single match' : t.friendly ? 'Challenge' : tier.name, ti: t.tier, won: m.won ? 1 : 0, fin: rn, r: g.r.slice(-4), star: p ? { id: p.id, n: first(p.name), k: g.tg[best] } : null, champ: m.won ? '' : t.champ || '', c: m.won && !t.single && !t.friendly && !t.league ? t.step || (t.host ? 'gold' : 'T' + t.tier) : '' };
  }
  function paperHead(P) {
    const L = P.r[P.r.length - 1], one = Math.abs(L.a - L.b) === 1;
    if (P.k === 'major' && P.won) return ['Backyard Kings!', 'County Champs!', 'Best in the State!', 'Rulers of the Region!', 'National Champs!', 'Champions of the World!'][P.ti] || 'Champions!';
    if (P.won && (P.k === 'step' || P.k === 'host')) return 'Champions!';
    if (P.won) return L.b === 0 ? 'Shutout!' : one ? 'Won It by One' : 'A Big Win';
    if (P.k === 'major' || P.k === 'step' || P.k === 'host') return /^final$/i.test(P.fin) ? 'So Close' : 'Out in the ' + P.fin;
    return one ? 'Lost by One' : 'A Rough Day';
  }
  // Last week's MVPs: yours first, then streaks, then the biggest tournaments. Three on the page, the rest behind a tap.
  function paperMvps() {
    const B = S.mvp, l = B && (B.now.length ? B.now : B.wk && B.wk.l); if (!l || !l.length) return '';
    const s = l.slice().sort((a, b) => (b.me || 0) - (a.me || 0) || (b.s > 1 ? b.s : 0) - (a.s > 1 ? a.s : 0) || b.t - a.t);
    const row = r => `<p${r.me ? ' class="mine"' : ''}><b>${esc(r.n)}</b>${r.me ? ' ★' : ''}<br>${esc(r.e)}${r.me ? '' : ' · ' + esc(r.tm)}${r.s > 1 ? ` · <b>${r.s} weeks running</b>` : ''}${r.f ? ` · +${r.f} fans` : ''}</p>`;
    return `<div class="pmvp"><h3>${l === B.now ? 'MVP This Week' : 'MVPs of the Week'}</h3><div class="pmvps">${s.slice(0, 3).map(row).join('')}</div>${s.length > 3 ? `<details><summary>All ${s.length}</summary><div class="pmvps">${s.slice(3).map(row).join('')}</div></details>` : ''}</div>`;
  }
  function paperRival() {
    const V = S.riv; if (!V) return '';
    if (V.on) {
      const q = PB.worldPlayer(V.on.wid), tm = PB.WORLD[q.team].name, me = byId(V.on.me), k = rivalNext(q.team);
      return `<div class="priv"><h3>${k === 0 ? 'Rematch This Saturday!' : 'Rivals'}</h3><p><b>${esc(me ? me.name : S.name)} vs ${esc(q.name)}</b></p><p>${esc(q.name)} and ${esc(tm)} have beaten us ${V.on.l} times. ${k === 0 ? 'Extra fans are coming to see it.' : k ? 'They meet again in ' + k + ' week' + (k === 1 ? '' : 's') + '.' : 'The next meeting will draw a crowd.'}</p></div>`;
    }
    if (V.done && (S.week || 1) - V.done.w <= 1) { const q = PB.worldPlayer(V.done.wid); return `<div class="priv"><h3>Rivalry Settled!</h3><p>${esc(S.name)} beat <b>${esc(q.name)}</b> and ${esc(PB.WORLD[q.team].name)} at last.${V.done.f ? ' ' + V.done.f + ' new fans saw it.' : ''}</p></div>`; }
    return '';
  }
  function paperCard() {
    const P = S.paper, big = P && P.won && (P.k === 'major' || P.k === 'step' || P.k === 'host');
    const pic = !P ? 'field' : big ? 'cup' : P.won ? 'fans' : 'coach', L = P && P.r[P.r.length - 1];
    const line = g => `${g.w ? 'Beat' : 'Lost to'} ${esc(g.o)} <span class="nb">${g.a}–${g.b}</span>`;
    const cap = !P ? '' : big ? 'The trophy comes home.' : P.won ? 'The crowd got its money\'s worth.' : P.champ ? esc(P.champ) + ' won it.' : 'Back to work on Monday.';
    // Inside the paper: him and his team. Every line is a fact from the save.
    const z = S.lgLast, nth = n => ['1st', '2nd', '3rd', '4th', '5th'][n - 1], zh = z && (z.pos === 1 ? (z.div > 4 ? 'Kings of the World League!' : DIV_NAME[z.div] + ' League Champions!') : z.promo ? 'Going Up!' : 'Season ' + z.yr + ' Is Over');
    const lead = z ? `<p><b>${nth(z.pos)} in the ${DIV_NAME[z.div]} League</b><br>${esc(S.name)} finished <span class="nb">${z.w}–${z.l}</span>.</p><p>${z.promo ? '<b>Promoted.</b> Next stop, the ' + DIV_NAME[Math.min(5, z.div + 1)] + ' League.' : 'They stay in the ' + DIV_NAME[z.div] + ' League.'}${z.cash ? ' The prize is ' + money(z.cash) + '.' : ''}</p><p>Season ${z.yr + 1} starts now.</p>`
      : P ? P.r.slice(deskOn ? -3 : -2).map(g => `<p><b>${esc(g.n)}</b><br>${line(g)}</p>`).join('') : '<p>Play an event and make the front page.</p>';
    // His own MVP of the week if he has one (S.mvp), or the star of the last event: the most tags (P.star).
    const mv = S.mvp ? ((S.mvp.now || []).concat((S.mvp.wk || {}).l || [])).find(r => r.me && S.players.some(p => p.name === r.n)) : null, mvp = mv && S.players.find(p => p.name === mv.n);
    const hit = mvp || P && P.star && S.players.find(p => P.star.id ? p.id === P.star.id : first(p.name) === P.star.n), star = hit || S.players.slice().sort((a, b) => PB.ovr(b) - PB.ovr(a))[0], isStar = !!hit, sc = carOf(star);
    const L2 = lg(), me = yours().all;
    const col = (h, b) => `<div class="pcol"><h3>${h}</h3>${b}</div>`;
    // Short news from the team: who is hurt, tired, happiest and youngest. Three lines at most.
    const hurt = S.players.filter(p => p.inj), worn = S.players.filter(p => !p.inj && p.health < 60), glad = S.players.filter(p => !worn.includes(p) && !p.inj).sort((a, b) => b.mood - a.mood)[0], kid = S.players.slice().sort((a, b) => ageOf(a) - ageOf(b))[0], N = p => `<b>${esc(first(p.name))}</b>`;
    const notes = [hurt.length ? `${N(hurt[0])} is out for ${wks(hurt[0].inj.w)}.` : '', worn.length ? `${worn.slice(0, 2).map(N).join(' and ')} ${worn.length > 1 ? 'need' : 'needs'} rest.` : '', glad && glad.mood >= 60 ? `${N(glad)} is the happiest on the team.` : '', kid !== glad || glad.mood < 60 ? `At ${ageOf(kid)}, ${N(kid)} is the youngest.` : `${N(kid)}, ${ageOf(kid)}, is also the youngest.`].filter(Boolean).slice(0, 3);
    const sat = S.tour ? '' : L2 && lgKind() === 'L' ? `<b>${esc(S.name)} vs ${esc(lgRival().name)}</b>${lgRival().w + lgRival().l ? '<br>They are ' + lgRival().w + '–' + lgRival().l + ' this season.' : '<br>' + (L2.w + L2.l ? 'League match ' + (L2.w + L2.l + 1) : 'The first league match') + ' of the season.'}` : L2 ? '<b>' + esc(CAL_NAME[lgKind()]) + '</b>' : 'A tournament is open.';
    const side = col(mvp ? 'MVP' : isStar ? 'Star of the Event' : 'Player to Watch', `<div class="pstar">${figure(star, deskOn ? 104 : 84)}<div><b class="pn">${esc(star.name)}</b><p>${PB.SLOT_NAME[star.pref]}, age ${ageOf(star)}, rated ${PB.ovr(star)}.</p>${mvp ? `<p><b>${esc(mv.e)}</b>${mv.s > 1 ? ', ' + mv.s + ' weeks running' : ''}.${sc.mvp > 1 ? ' MVP number ' + sc.mvp + '.' : ''}</p>` : isStar ? `<p><b>${P.star.k} tag${P.star.k === 1 ? '' : 's'}</b> at the ${z ? 'last event' : P.k === 'single' || P.k === 'friendly' ? 'last match' : esc(P.ev)}.</p>` : ''}${sc.tags ? `<p>${sc.tags} tags in ${sc.m} match${sc.m === 1 ? '' : 'es'} for ${esc(S.name)}.</p>` : ''}</div></div>`)
      + (sat ? col('This Saturday', `<p>${sat}</p>`) : '') + col('Around the Team', notes.map(x => `<p>${x}</p>`).join(''));
    // Big numbers along the foot, each one from the save.
    const gp = S.wins + S.losses, cups = CUPS.reduce((a, c) => a + cupCount(c[0]), 0);
    const nums = [[S.wins + '–' + S.losses, 'Record'], gp ? [Math.round(100 * S.wins / gp) + '%', 'Won'] : 0, [teamRating(), 'Team rating'], [cups, cups === 1 ? 'Trophy' : 'Trophies'], fansOn() ? [(S.fans || 0).toLocaleString('en-US'), 'Fans' + (S.fanD ? ' (' + (S.fanD > 0 ? '+' : '−') + Math.abs(S.fanD).toLocaleString('en-US') + ')' : '')] : 0, me.pts ? [kdr(me), 'Your KDR'] : L2 && L2.w + L2.l ? [nth(lgPos()), 'In the league'] : 0].filter(Boolean);
    // The whole week in short: signings, sponsors, the Lab, the builders, fan events. A quiet week says what is in the works.
    const wk = S.week || 1, labs = (Array.isArray(S.labDone) ? S.labDone : []).filter(x => PB.LABS[x.k]).map(x => ({ k: 'partner', h: `${PB.LABS[x.k].what} v${x.lv} is out`, d: 'From the Lab: ' + (LAB_GAIN[x.f] || PB.LABS[x.k].gain) + '.' }));
    const ups = (S.staffUp || []).map(x => ({ k: 'level', h: x.split(' · ')[0], d: 'Moves up: ' + (x.split(' · ')[1] || '') + '.' }));
    const going = (S.gear ? PB.LAB_ORDER.filter(k => labJob(k) && S.rd > 0).map(k => ({ h: `${PB.LABS[k].what} v${PB.labVer(S.gear, k) + 1}`, d: 'In the works at the Lab.' })) : []).concat(cxJobs().map(x => ({ h: cxName(x.k, x.lv), d: 'Going up at the Complex.' })));
    const done = labs.concat((S.wkNews || []).filter(x => x.wk >= wk - 1), ups).sort((a, b) => PAPER_RANK.indexOf(a.k) - PAPER_RANK.indexOf(b.k)), room = deskOn ? 6 : 5;
    const fresh = (done.length ? done.concat(done.length < 3 ? going : []) : going).slice(0, room);
    const news = fresh.length ? `<div class="pnew"><h3>${done.length ? 'Also This Week' : 'In the Works'}</h3><div class="pgrid n${Math.min(3, fresh.length)}">${fresh.map(x => `<p><b>${esc(x.h)}</b><br>${esc(x.d)}</p>`).join('')}</div></div>` : '';
    // The photo: his own team. Who stands in it: the MVP in the middle, then the best of the rest.
    const mood = z ? (z.pos === 1 ? 'gold' : z.promo ? 'win' : 'team') : !P ? 'team' : big ? (P.k === 'host' || P.c === 'gold' ? 'gold' : 'cup') : P.won ? 'win' : 'loss';
    const cupK = mood === 'cup' ? (P.c ? P.c.replace(/^T/, 't') : P.k === 'major' ? 't' + P.ti : (CUPS.find(c => cupName(c[0]) === P.ev) || ['t0'])[0]) : '';
    shotAsk = { mood, cup: cupK, seed: (z ? z.yr * 7 : P ? P.wk : 1), who: [star].concat(S.players.filter(p => p !== star).sort((a, b) => PB.ovr(b) - PB.ovr(a))).slice(0, 5) };
    const shot = shots.get(shotSig(shotAsk));
    const ph = z ? (z.pos === 1 || z.promo ? 'cup' : 'field') : pic;
    return `<section class="paper" id="paper" aria-label="The Sunday Splat, your last event"><div class="pmast">The Sunday Splat</div><div class="pline"><span>${z ? 'Season ' + z.yr + ' final' : P ? 'Week ' + P.wk : 'First edition'}</span><span>All the news about ${esc(S.name)}</span><span>${z ? DIV_NAME[z.div] + ' League' : P ? esc(P.ev) : 'Coming soon'}</span></div>
      <h2>${z ? esc(zh) : P ? esc(paperHead(P)) : 'Who Is ' + esc(S.name) + '?'}</h2><div class="pbody"><div class="pmain"><figure><img src="${shot || 'img/hq-' + ph + '.jpg'}" alt=""${shot || fig3.bad || !window.WebGLRenderingContext ? '' : ' data-shot'}>${cap && !z ? `<figcaption>${cap}</figcaption>` : ''}</figure><div class="plead${z ? ' long' : ''}">${lead}</div></div><div class="pside">${side}</div></div>
      ${paperRival()}${paperMvps()}${news}<div class="pnums">${nums.map(x => `<div><b>${x[0]}</b><span>${x[1]}</span></div>`).join('')}</div></section>`;
  }
  function bookMatch(m, opp) {
    const t = S.tour, lv = t.live || {}; delete t.live;
    if (lv.me) { const c = you('c'); c.m++; if (m.won) c.w++; youPut('c', c); }      // he played at least one point of it himself
    const tier = tierOf(t), E = t.entrants, oddsIn = lv.odds || 0, oppPlan = lv.lastOpp;
    const rn = t.league ? 'League match' : PB.roundName(tier.size, t.round);
    const ids = lineupIds().slice(), prize = t.single ? 150 : t.host || t.friendly ? 0 : Math.max(prizeOf(t.tier, t.n), t.sp || 0);   // at your own event the money is the gate, not a prize

    // Book the result first, so a reload mid-animation cannot replay the match.
    const round = { name: rn, res: [{ a: S.name, b: opp.name, sa: m.score[0], sb: m.score[1], you: true }] };
    const others = [];
    const rest = runBracketRound(E.slice(2), rn, others);
    if (others.length) round.res = round.res.concat(others[0].res);
    t.rounds.push(round);
    let cash = 0, fin = null;
    if (t.league) {         // one match, no bracket: it goes on the league table
      const L = lg(), rv = lgRival(); L.res[lgMatchNo() - 1] = m.won ? 1 : 0;
      if (m.won) { S.wins++; L.w++; rv.l++; addFans((t.tier + 1) * 4 * cxWinFans()); cash += lgPay(); S.lossRun = 0; }
      else { S.losses++; L.l++; rv.w++; addFans(-Math.ceil((S.fans || 0) * 0.02)); cash += Math.round(PB.TIERS[t.tier].prize * LG_LOSS / 10) * 10; S.lossRun = (S.lossRun || 0) + 1; }
      lgOthers(); t.done = true; t.result = m.won ? 'lgwin' : 'lgloss';
    } else if (m.won) {
      S.wins++; addFans((t.tier + 1) * 4 * cxWinFans()); cash += Math.round(prize * PB.MATCH_BONUS);
      if (E.length === 2) {
        cash += prize; t.paid = prize; t.done = true; t.result = 'champ'; S.stuck = null; if (t.n === 5) S.won5 = 1; if (!t.host && !t.friendly && !t.step) { S.trophies[t.tier]++; S.newCup = 't' + t.tier; }
        if (!t.host && !t.friendly && !t.single) { const y = lg() ? lg().yr : S.season || 1, id = t.step || 'T' + t.tier; if (!S.tlog) S.tlog = {}; if (!S.tlog[y]) S.tlog[y] = {}; S.tlog[y][id] = (S.tlog[y][id] || 0) + 1; }   // the trophy room: what was won in which season
        cheer(t.friendly ? 'You won!' : 'Champions!', [t.single ? 'You beat ' + esc(opp.name) : t.friendly ? 'Challenge: ' + esc(opp.name) : esc(tier.name), t.single ? money(prize) + ' for the win' : t.friendly ? 'Bragging rights.' : t.host ? 'You won your own tournament.' : money(prize) + ' prize money'], '🏆'); addFans((t.tier + 1) * 40 * cxWinFans()); S.lostTo = null; S.lossRun = 0;
        if (t.step) { const st = stepBy(t.step), first1 = !stepWon(st.id), nx = TSTEPS.find(x => x.needs === st.id) || PB.TIERS[st.after + 1]; if (!S.steps) S.steps = {}; S.steps[st.id] = (S.steps[st.id] || 0) + 1; S.newCup = st.id;
          if (first1 && nx) cheer('Unlocked', [esc(nx.name), 'You can enter it now.'], '🔓'); }
        else if (t.host || t.friendly) { /* your own event or a challenge: no trophy for the case, no door opened */ }
        else if (t.tier === PB.TIERS.length - 1) { const z = S.s0 || { w: 0, l: 0, wk: 1 }; S.cups = (S.cups || []).concat({ s: S.season || 1, w: S.wins - z.w, l: S.losses - z.l, wk: S.week || 1, n: t.n }); t.cup = S.season || 1; S.season = (S.season || 1) + 1; S.s0 = { w: S.wins, l: S.losses, wk: S.week || 1 }; }
        if (t.host || t.friendly || t.step) { /* nothing */ }
        else if (lg() && t.tier === 1 && lg().div < 2) { lg().told = 1; cheer('State League!', ['Winning the County Open gets you in.', 'You start there next week.'], '⬆️'); }
        else if (lg()) { if (t.tier >= GRAND) lg().champ = 1; else if (t.tier === GRAND - 1 && lgGrand() != null && !lg().wild) { lg().wild = 1; t.wild = lgGrand(); cheer('Wild card!', ['You are invited to the ' + esc(PB.TIERS[t.wild].name), 'in finals week, wherever you finish in the league.'], '🎟️'); } }      // with the league on, divisions move you up, and a grand title makes it certain
        else S.unlocked = Math.min(PB.TIERS.length - 1, Math.max(S.unlocked, t.tier + 1));
      } else { t.entrants = [E[0]].concat(rest); t.round++; rollRound(); }
    } else {
      S.losses++; addFans(-Math.ceil((S.fans || 0) * 0.02)); t.done = true; t.result = rn;
      S.lostTo = { name: opp.name, rating: opp.rating, mine: teamRating(), tier: t.tier }; S.lossRun = (S.lossRun || 0) + 1;
      if (!t.host && !(t.friendly && !t.single)) { const key = t.single ? 'single' : t.step || 'T' + t.tier; S.stuck = S.stuck && S.stuck.k === key ? { k: key, n: S.stuck.n + 1 } : { k: key, n: 1 };
        if (S.stuck.n >= 3 && !(S.helped || {})[key]) { const hp = PB.genPlayer(R, Math.max(opp.rating, t.step ? stepBy(t.step).rating : tier.rating) + 6, S.nextId++); hp.free = 1; hp.health = 100; limitPlayer(hp); S.market.unshift(hp); uniqueNames(S.market, S.players); (S.helped = S.helped || {})[key] = 1;
          cheer('A helper', [esc(hp.name) + ' saw you play and wants to join.', 'He is free. Find him on the Team page, under Recruit.'], '🤝'); } }
      if (E.length === 2) cash += Math.round(prize * PB.RUNNER_UP);
      let F = [opp].concat(rest), r = t.round + 1;
      while (F.length > 1) { if (F.length === 2) fin = F; F = runBracketRound(F, PB.roundName(tier.size, r), t.rounds); r++; }
      t.champ = F[0].name;
    }
    if (t.host && t.done) hostSettle(t, t.result === 'champ');
    mvpTour(t, ids, m, lv, opp, tier, fin);
    paperNote(t, ids, m, lv, opp, rn, tier);
    S.cash += cash; tally('prize', cash); book('in', 'Prize money', t.league ? 'League match' : tier.name, cash);
    worldNote(opp.players, ids.length, !m.won, (lv.p3 || []).concat(m.points));
    ids.forEach((id, i) => {
      const c = byId(id).car || (byId(id).car = {});
      ['m', 'w', 'pts', 'tags', 'outs', 'surv', 't', 'tw'].forEach(k => { if (!c[k]) c[k] = 0; });
      c.m++; if (m.won) c.w++;
      (lv.p3 || []).concat(m.points).forEach(pt => { c.pts++; c.tags += pt.outs.filter(o => o.by === i).length; if (pt.outs.some(o => o.who === i)) c.outs++; else c.surv++; });
      if (t.done && !t.league) { c.t++; if (t.result === 'champ') c.tw++; }
    });
    S.form = (S.form || []).concat(m.won ? 1 : 0).slice(-6);
    const growth = [], hurt = [], saved = [], padded = [], rolesN = PB.rolesFor(t.n);
    ids.forEach((id, slot) => {
      const p = byId(id); p.pw = S.week || 1; p.pr = rolesN[slot]; if (PB.playSpot(p, rolesN[slot])) cheer(first(p.name) + ' plays ' + PB.SLOT_NAME[p.pref] + ' now', ['He is at home there. It is his main spot.'], '🎯');          // he played this week, in this spot: that is what playing time means
      if (injOn()) {                             // rolled on the energy he went in with
        if (p.inj) { if (p.inj.w < PB.INJ.max && R() < PB.INJ.worse) { p.inj.w++; hurt.push({ name: p.name, n: p.inj.n, w: p.inj.w, worse: 1 }); } }
        else if (R() < PB.injuryRisk(p, injCare())) { const j = PB.injure(R), sup = PB.shoeSup(S.gear), pad = PB.uniFx(S.gear, 'pads');
          if (j.k === 'spd' && sup > 0 && R() < sup) saved.push(first(p.name));      // ankles, knees and hamstrings: the shoe held
          else if (j.k !== 'spd' && pad > 0 && R() < pad) padded.push(first(p.name));   // shoulders, arms, ribs and back: the padding held
          else { p.inj = j; hurt.push({ name: p.name, n: j.n, w: j.w, k: j.k }); } }
      }
      p.health = Math.max(0, p.health + PB.energyCost(p, 'match'));
      if (moodOn()) p.mood = PB.clamp(p.mood + (m.won ? 2 : -1), 0, 100);
      if (R() < (m.won ? 0.6 : 0.35) + 0.1 * PB.eLv(S.staff.coach)) { const k = ['spd', 'acc', 'sta'][Math.floor(R() * 3)]; if (p[k] < 97 && R() < potK(p, k)) { p[k]++; growth.push({ name: p.name, stat: k }); } }
    });
    rebuyPaint();
    filmSave(m, opp, t);
    S.last = { opp: opp.name, score: m.score, won: m.won, cash, growth, round: rn, plan: S.plan, oppPlan, odds: oddsIn, hurt, saved, padded };
    save();
  }

  // Wrap up a finished tournament: pay sponsors, bring in new free agents, start the next prep week.
  function closeTour() {
    if (!S.tour || !S.tour.done) return;
    if (S.tour.side) {                      // a side event: it used up its days and the week carries on
      const t = S.tour; if (!S.wkEv) S.wkEv = {}; for (let k = 0; k < t.side; k++) S.wkEv[t.d0 + k] = t.single ? 'Match' : t.friendly ? 'Challenge' : t.host ? 'Hosting' : tierOf(t).name;
      agentDay();
      S.day = Math.min(PB.PREP_DAYS + 1, t.d0 + t.side); S.tour = null; S.dayLog = null; return;
    }
    weekWrap(S.tour.result === 'champ' || S.tour.result === 'lgwin');
  }
  // A week with no tournament: only allowed once the league is on, on a week that is not a league match.
  function endWeek() { if (!lg() || lgKind() === 'L' || S.tour || prepping()) return; weekWrap(false); go('hq'); }
  function weekWrap(good) {
    S.moodLog = PB.weekMood(S, good); moodOff(); mvpWeek();
    S.tour = null; S.last = null; S.day = 1; S.dayLog = null; S.week = (S.week || 1) + 1; S.wkEv = null;
    S.weekPay = sponsorPay(); S.cash += S.weekPay;
    S.sponsors.forEach(id => book('in', 'Sponsors', sponsorOf(id).name, sponsorOf(id).pay || 0));
    addFans(cxFans() + foodFans());
    if (S.ads) { const c = adCost(S.ads); if (S.cash >= c) { S.cash -= c; addFans(adFans(S.ads)); book('out', 'Advertising', ADS[S.ads].n, c); } else S.ads = 0; }   // adverts stop by themselves when the money is not there
    facesWeek();
    S.fanD = S.fan0 == null ? null : (S.fans || 0) - S.fan0; S.fan0 = S.fans || 0;   // the week's change in fans, shown beside the cash
    planRun();
    S.fit = S.players.filter(p => PB.healWeek(p, injCare(), R)).map(p => first(p.name));
    labWeek();
    const mp = merchPay(), food = cxConc(), merch = mp + food; S.cash += merch; book('in', 'Merchandise', (S.fans || 0).toLocaleString('en-US') + ' fans · ' + MERCH[S.merch || 0].name, mp - soldPay()); SOLD.forEach(q => book('in', 'Merchandise', wearName(q) + (wearSig(q) ? ' · ' + wearSig(q).name : ''), wearPay(q))); if (food) { const sales = foodSales(); book('in', 'Complex', CX.conc.lv[cxLv('conc') - 1], sales); book('out', 'Food cost', 'Ingredients', sales - food); }   // the books show sales and what the food cost; the bank gets the difference, as before
    if (cxLv('conc')) { cx().sold = foodMenu().map(x => ({ k: x.k, d: x.d, n: Math.round(foodUnits(x)), m: Math.round(foodItemPay(x)) })); cx().crowd = crowd(); }   // last week's till, dish by dish: how he finds the right price
    const pr = payroll(), k = S.wk || { work: 0, prize: 0, ach: 0, fee: 0, start: S.cash };
    staffWeek();
    const back = k.back || 0, inn = k.work + k.prize + k.ach + S.weekPay + merch, buys = Math.max(0, k.start + inn - k.fee - pr.paid - back - S.cash);
    S.pnl = { work: k.work, prize: k.prize, ach: k.ach, spon: S.weekPay, merch, wage: pr.paid + back, fee: k.fee, buys, out: pr.out, items: k.full ? (k.items || []) : null, week: (S.week || 2) - 1 };
    booksAdd(S.pnl.items);
    S.wk = { work: 0, prize: 0, ach: 0, fee: 0, start: S.cash, full: 1 };
    lgAdvance();
    S.market = (S.market || []).filter(q => q.free).concat(PB.genMarket(R, S.unlocked, S.nextId, S.staff.scout).map(limitPlayer)); S.nextId += 6; uniqueNames(S.market, S.players);
  }

  function finishTour() { closeTour(); go('hq'); }

  // Swipe the marker card left or right to move through the carousel.
  let sw = null;
  document.addEventListener('touchstart', e => { const t = e.target.closest && e.target.closest('[data-swipe]'); sw = t && e.touches.length === 1 ? { x: e.touches[0].clientX, y: e.touches[0].clientY } : null; }, { passive: true });
  document.addEventListener('touchend', e => {
    if (!sw) return; const c = e.changedTouches[0], dx = c.clientX - sw.x, dy = c.clientY - sw.y; sw = null;
    if (Math.abs(dx) < 45 || Math.abs(dx) < Math.abs(dy) * 1.5) return;
    const b = document.getElementById(dx < 0 ? 'car-next' : 'car-prev'); if (b && !b.disabled) b.click();
  }, { passive: true });
  document.addEventListener('click', e => {
    const b = e.target.closest('button'); if (!b || b.disabled) return;
    if (b.dataset.tab) { if (!S) { if (b.dataset.tab === 'own' && own.rows) { tab = 'own'; ownLoad(true); } else { tab = 'hq'; render(); } return; } if (S && !match) { go(b.dataset.tab); if (b.dataset.tab === 'acct') { slotsLoad(); boxLoad(); } if (b.dataset.tab === 'own') ownLoad(true); } return; }
    const act = b.dataset.act; if (!act) return;
    const d = b.dataset;
    if (act !== 'reset' && act !== 'release' && act !== 'mk-sell' && act !== 'load-go' && act !== 'acct-out' && act !== 'staff-go') ui.armed = '';
    switch (act) {
      case 'live-flip': LV().flip(); return;
      case 'live-ask': LV().choose(d.k); return;
      case 'live-offer': LV().offer(d.k); return;
      case 'board-cpu': board.cpu = !board.cpu; try { localStorage.setItem('paintball-manager-cpu', board.cpu ? '1' : '0'); } catch (e) { /* only for now */ } render(); return;
      case 'board-open': { const e = $('.lbtable'), y = e ? e.scrollTop : 0; ui.boardRow = ui.boardRow === d.k ? '' : d.k; render(); const f = $('.lbtable'); if (f) f.scrollTop = y; return; }
      case 'board-by': ui.boardBy = d.k; render(); return;
      case 'desk': ui.desk = ui.desk === d.k ? '' : d.k; ui.deskNote = ''; render(); return;
      case 'room': ui.room = d.k; ui.ideaAt = Math.max(0, d.k === 'office' ? meetingIdeas().findIndex(x => x.a.role === 'Coach' && x.a.act && x.a.act.type === 'slot') : 0); tab = 'hq'; render(); $('#view').scrollTop = 0; return;
      case 'cup-ok': S.newCup = null; break;
      case 'idea-next': { const n = meetingIdeas().length; ui.ideaAt = n ? ((ui.ideaAt || 0) + 1) % n : 0; render(); return; }
      case 'day-rest': S.players.filter(needsRest).forEach(p => setJob(p, 'rest')); break;
      case 'fold': ui.fold = d.k; render(); return;
      case 'day-go': dayGo(d.k); return;
      case 'day-mini': dayGo('train', d.go); return;
      case 'ach-open': ui.achOpen = true; go('acct'); return;
      case 'upd-go': save(); location.reload(); return;
      case 'acct-in': acctDo('in'); return;
      case 'acct-up': acctDo('up'); return;
      case 'acct-google': googleGo(); return;
      case 'lost-ok': if (window.PBAuth && window.PBAuth.clearLost) window.PBAuth.clearLost(); render(); return;
      case 'sg-toggle': ui.sgOpen = !ui.sgOpen; render(); return;
      case 'acct-out': if (ui.armed !== 'out') { ui.armed = 'out'; render(); return; } ui.armed = ''; window.PBAuth.signOut(); cloud.state = 'off'; cloud.remote = null; render(); return;
      case 'color': ui.setupName = ($('#team-name') || {}).value || ''; ui.setupColor = d.c; break;
      case 'have-team':      // the throwaway team of the opening makes way; nothing of his is lost, it has only practice matches
        if (S && S.ob) { match = null; S = null; PBStore.clearLocal(); } ui.haveTeam = true; render(); return;
      case 'name-go': { const v = ($('#team-name').value || '').trim().slice(0, 18); ui.setupName = v; if (!v || nameBad(v)) { ui.nameErr = v ? true : 2; render(); return; } ui.nameErr = false; S.name = v; S.color = ui.setupColor; delete S.unnamed; delete S.nameLater; break; }
      case 'name-later': S.nameLater = (S.wins || 0) + 2; ui.nameErr = false; break;
      case 'save-later': S.saveLater = (S.wins || 0) + 5; break;
      case 'save-user': S.saveLater = (S.wins || 0) + 5; ui.userOpen = true; save(); go('acct'); return;
      case 'user-open': ui.userOpen = true; render(); return;
      case 'ob-play': obPlay(); return;
      case 'ob-next': obNext(); return;
      case 'ob-color': S.color = ui.setupColor = d.c; obGo('match', 2); return;
      case 'ob-name': { const v = ($('#team-name').value || '').trim().slice(0, 18); ui.setupName = v; if (v && nameBad(v)) { ui.nameErr = true; render(); return; } ui.nameErr = false; if (v) { S.name = v; delete S.unnamed; } obGo('field', 3); return; }
      case 'ob-field': obField(); return;
      case 'ob-sim': obSim(); return;
      case 'ob-count': setConsent(d.v === '1'); ui.askedCount = d.v; render(); return;
      case 'ob-later': S.saveLater = (S.wins || 0) + 5; obDone(); return;
      case 'ob-user': ui.userOpen = true; S.saveLater = (S.wins || 0) + 5; obDone(); ui.pops = []; go('acct'); return;
      case 'ob-google': obDone(); ui.pops = []; googleGo(); return;
      case 'ob-skip': match = null; pracClose(); S.ob = 'pick'; S.obn = 0; S.obLost = 0; S.tour = null; S.last = null; save(); go('hq'); return;
      case 'ob-field': obField(); return;
      case 'ob-sim': S.obn = 3; S.tour = null; S.obLost = 0; S.ob = 'match'; save(); go('hq'); return;
      case 'ob-pick': {
        const p = (S.obPick || []).find(q => q.id === +d.id); if (!p || S.ob !== 'pick') return;
        S.players.push(p); delete S.obPick; delete S.ob; delete S.obn; delete S.obLost; S.last = null;
        save(); tourTo(0); return;
      }
      case 'money-hide': S.lostTo = null; break;
      case 'money-go': if (d.t === 'team') ui.teamTab = d.sub; else ui.shopTab = d.sub; go(d.t); if (d.t === 'team') { ui.teamTab = d.sub; if (d.sub === 'recruits') ui.recTab = 'free'; render(); } return;
      case 'five-pick': ui.pick5 = ui.pick5 === +d.i ? -1 : +d.i; render(); return;
      case 'five-set': { const L = five(), i = ui.pick5, id = +d.id; if (L && i >= 0) { const j = L.indexOf(id); if (j >= 0) L[j] = L[i]; L[i] = id; } ui.pick5 = -1; break; }
      case 'day-all': dayAll(d.k); break;
      case 'drill-open': ui.dayTrain = true; break;
      case 'day-drill': if (dayDrill(d.go)) return; break;
      case 'day-pick': ui.sqSel = +d.id; ui.player = null; ui.teamTab = 'players'; tab = 'team'; break;
      case 'week-plan': { const o = weekPlans().three.find(x => x.k === d.k); if (o) S.players.forEach(p => { const was = S.jobs[p.id] || 'work'; if (o.plan[p.id] === 'rest' && was !== 'rest') S.jobBack[p.id] = was; S.jobs[p.id] = o.plan[p.id]; }); break; }
      case 'pnl-toggle': ui.pnlOpen = !ui.pnlOpen; render(); return;
      case 'ach-toggle': ui.achOpen = !ui.achOpen; render(); return;
      case 'toast-ok': ui.toasts.shift(); render(); return;
      case 'info': ui.info = INFO[d.k] ? d.k : ''; render(); return;
      case 'lob-p': ui.lobP = d.k; break;
      case 'books': ui.books = ['pl', 'lob', 'bs'].indexOf(d.k) >= 0 ? d.k : ''; tab = ui.books ? 'fin' : 'hq'; render(); $('#view').scrollTop = 0; return;
      case 'pop-ok': if (ui.pops && ui.pops.length) ui.pops.shift(); else ui.info = ''; render(); return;
      case 'tour-more': ui.tourMore = !ui.tourMore; render(); return;
      case 'tip-ok': S.seen[String(d.k).replace(/^new:/, '')] = 1; save(); render(); return;
      case 'new-go': if (['shoe', 'labmask', 'labmark'].indexOf(d.k) >= 0) { tab = 'lab'; ui.books = ''; ui.player = 0; ui.marker = 0; } else { tab = 'team'; ui.books = ''; ui.player = 0; ui.teamTab = d.k; } render(); $('#view').scrollTop = 0; return;
      case 'tour-next': tourTo(ui.tour + 1); return;
      case 'tour-back': tourTo(ui.tour - 1); return;
      case 'tour-skip': tourTo(-1); return;
      case 'tour-start': tab = 'hq'; tourTo(0); return;
      case 'recolor': if (COLORS.includes(d.c)) S.color = d.c; break;
      case 'backup': doBackup(); return;
      case 'backup-later': S.bkSkip = S.week; break;
      case 'code-show': ui.codeOpen = !ui.codeOpen; break;
      case 'code-copy': {
        const ta = $('#save-code'), done = () => { b.textContent = 'Copied'; };
        try { navigator.clipboard.writeText(ta.value).then(done, () => { ta.focus(); ta.select(); b.textContent = 'Press and hold the code to copy'; }); }
        catch (err) { ta.focus(); ta.select(); b.textContent = 'Press and hold the code to copy'; }
        return;
      }
      case 'load-open': if ($('#team-name')) ui.setupName = $('#team-name').value; ui.loadOpen = !ui.loadOpen; ui.loadErr = ''; break;
      case 'load-go': {
        if ($('#team-name')) ui.setupName = $('#team-name').value;
        ui.loadText = $('#load-code').value;
        const L = decodeSave(ui.loadText);
        if (!L) { ui.loadErr = 'That code did not work. Copy the whole code, starting with PB1.'; ui.armed = ''; break; }
        if (S && ui.armed !== 'load') { ui.armed = 'load'; ui.loadErr = ''; break; }
        if (S) keepBackup(S);
        S = L; match = null; tab = 'hq'; ui.armed = ''; ui.loadOpen = false; ui.loadText = ''; ui.loadErr = '';
        break;
      }
      case 'start': {
        if (!consent()) setConsent(false);
        const name = window.__team || 'Paint Crew';      // __team: the tests name theirs at once
        S = PB.newGame(R, name, ui.setupColor); if (OPENING) S.open = 1; uniqueNames(S.players, []); uniqueNames(S.market, S.players); S.ok = consent(); newsMark(); S.tut = false; tab = 'hq'; ui.tour = -1; ui.obPlan = ''; ui.obStep = 0; S.seen = {}; S.ach = {}; S.hired = Object.assign({}, S.staff); S.wk = { work: 0, prize: 0, ach: 0, fee: 0, start: S.cash, full: 1 };
        S.ob = 'match'; S.obPick = obCandidates(); if (!window.__team) { S.unnamed = 1; S.obn = 1; save(); render(); obPlay(); return; } break;
      }
      case 'reset':
        if (ui.armed === 'reset') { S = null; match = null; ui = { pickSlot: -1, armed: '', setupColor: COLORS[0], setupName: '', openMk: 0, giveMk: 0, slotPick: '', shopTab: 'markers', codeOpen: false, loadOpen: false, loadText: '', loadErr: '', player: 0, teamTab: 'players', pickMk: false, marker: 0, mkSlot: 'barrel', meetOpen: null, tour: -1, obPlan: '', obStep: 0, toasts: [], achOpen: false }; PBStore.clearLocal(); if (cloud.state === 'on' && cloud.remote) { try { clearing = cloud.remote.clear().catch(() => {}); } catch (err) { /* ignore */ } } render(); return; }
        ui.armed = 'reset'; break;
      case 'pick': ui.pickSlot = ui.pickSlot === +d.slot ? -1 : +d.slot; break;
      case 'assign': {
        const id = +d.id, i = ui.pickSlot, j = slotOf(id);
        if (i >= 0 && j !== i) { if (j >= 0) S.lineup[j] = S.lineup[i]; S.lineup[i] = id; }
        ui.pickSlot = -1; break;
      }
      case 'job': { if (openStage() < 1 && d.j !== 'work' && d.j !== 'rest') return; const p = byId(+d.id); if (!p) return; setJob(p, d.j); if (d.j !== 'work' && d.j !== 'rest') { if (!S.focus) S.focus = {}; S.focus[p.id] = d.j; } break; }
      case 'runday': {
        const v = $('#view'), y0 = b.getBoundingClientRect().top;
        runDays(1); ui.dayTrain = false; save(); render();
        const nb = $('[data-act=runday]') || $('[data-act=runweek]');
        if (nb) v.scrollTop += nb.getBoundingClientRect().top - y0; else v.scrollTop = 0;   // week over: show the result from the top
        return;
      }
      case 'runweek': runDays(PB.PREP_DAYS); break;
      case 'shop-tab': ui.shopTab = d.k; ui.slotPick = ''; break;
      case 'mk-open': ui.openMk = ui.openMk === +d.id ? 0 : +d.id; ui.giveMk = 0; ui.slotPick = ''; break;
      case 'mk-give': ui.giveMk = ui.giveMk === +d.id ? 0 : +d.id; ui.openMk = 0; break;
      case 'mk-go': ui.openMk = +d.id; ui.giveMk = 0; ui.slotPick = ''; ui.shopTab = 'markers'; tab = 'shop'; ui.pickSlot = -1; if (wearing()) ui.baySeg = ''; break;
      case 'mk-assign': {
        const m = S.markers.find(x => x.id === ui.giveMk), pid = +d.id;
        if (m && m.pid !== pid) {
          const other = pid ? S.markers.find(x => x.pid === pid) : null;
          if (other) other.pid = m.pid;   // the two players trade markers
          m.pid = pid;
        }
        ui.giveMk = 0; break;
      }
      case 'slot-pick': ui.slotPick = ui.slotPick === d.k ? '' : d.k; break;
      case 'mk-build': ui.marker = +d.id; ui.mkSlot = 'barrel'; ui.pickMk = false; ui.giveMk = 0; ui.player = 0; ui.shopTab = 'markers'; tab = 'shop'; if (wearing()) ui.baySeg = ''; render(); $('#view').scrollTop = 0; return;
      case 'mk-close': ui.bayMk = ui.marker; ui.marker = 0; break;
      case 'sfx-test': sfx('bolt'); return;
      case 'own-load': ownLoad(true); return;
      case 'cx-sel': ui.cxSel = d.k; ui.cxDone = ''; ui.cxRoom = 'out'; cx3.face = d.k; break;
      case 'cx-surface': if (d.s === 'turf' && !cx().turf) return; cx().surface = d.s === 'turf' ? 'turf' : 'grass'; break;
      case 'cx-turf': if (!cxLv('field') || cx().turf || S.cash < TURF_COST) return; S.cash -= TURF_COST; book('out', 'Complex', 'Turf', TURF_COST); cx().turf = 'paid'; cx().surface = 'turf'; break;
      case 'cx-room': if (!ROOMS.some(r => r.k === d.k)) return; ui.cxRoom = d.k; ui.cxDone = ''; ui.cxLock = null; ui.cxWall = ''; if (d.k === 'gym') ui.cxSel = 'gym'; break;
      case 'plan-set': { const L = plans(), x = L[+d.i]; if (!x || !planOk(byId(x.id), d.k)) return; x.k = d.k; x.me = 1; break; }
      case 'plan-auto': if (!planOn()) return; planNew(true); break;
      case 'cx-wall': ui.cxWall = d.k; cx3.goSpot = true; break;
      case 'cx-lock': ui.cxLock = d.k ? 'tv' : ui.cxLock === +d.id ? null : +d.id; cx3.goSpot = true; break;
      case 'cx-tv': ui.tv = d.k === 'game' ? 'game' : 'film'; ui.cxLock = 'tv'; cx3.goSpot = true; break;
      case 'ads': { const i = +d.i; if (!ADS[i]) return; S.ads = i; break; }
      case 'kit-pat': { const x = PB.KIT_PATS.find(q => q.k === d.k); if (!x || x.lv > labLv('kit')) return; S.kit = Object.assign({}, S.kit, { pat: x.k }); break; }
      case 'kit-c2': if (PB.KIT_COLORS.indexOf(d.c) < 0) return; S.kit = Object.assign({}, S.kit, { c2: d.c }); break;
      case 'kit-lens': if (!PB.LENS[+d.i]) return; S.kit = Object.assign({}, S.kit, { lens: +d.i }); break;
      case 'kit-shell': S.kit = Object.assign({}, S.kit, { shell: +d.i ? 1 : 0 }); break;
      // Uniform, shoes and masks share these. The piece is the first word of the button's name.
      case 'kit-slot': case 'shoe-slot': case 'mask-slot': { const q = act.split('-')[0]; if (d.k !== 'look' && !WORN[q].slots[d.k]) return; ui.wearSlot = Object.assign({}, ui.wearSlot, { [q]: d.k }); break; }
      case 'kit-st': case 'shoe-st': case 'mask-st': { const q = act.split('-')[0]; if (!WORN[q].styles[+d.i] || !signed(q)) return; wearSet(q, { st: +d.i }); break; }
      case 'kit-c': case 'shoe-c': case 'mask-c': { const q = act.split('-')[0]; if (PB.KIT_COLORS.indexOf(d.c) < 0 || (q === 'kit' ? d.w !== 'c3' || !signed(q) : ['c1', 'c2'].indexOf(d.w) >= 0 ? !signed(q) : d.w !== 'c3' || q !== 'shoe')) return; wearSet(q, { [d.w]: d.c }); break; }
      case 'boss-staff': ui.teamTab = 'staff'; go('team'); return;
      case 'boss-mark': doAdvice(PB.markerPick(S)); sfx('bolt'); break;
      case 'boss-paint': if (!PB.PAINT[d.k] || !buyPaint(d.k, 1)) return; S.paint.use = d.k; break;
      case 'kit-turn': mk3.ang = +d.i ? Math.PI - 0.25 : -0.25; mk3.rest = Date.now() + 6000; return;
      case 'shoe-lace': if (!PB.SHOE_LACES[+d.i]) return; wearSet('shoe', { lace: +d.i }); break;
      case 'kit-sign': case 'shoe-sign': case 'mask-sign': { const q = act.split('-')[0]; if (!labOpen(q) || signed(q)) return; S.gear.deal = Object.assign({}, S.gear.deal, { [q]: 1 }); inPaper('partner', PB.LABS[q].name, 'They build for ' + S.name + ' only.'); cheer(PB.LABS[q].name + ' signed', ['They only build for your team now.', 'Partner parts, research and your own design are open.'], '🤝'); break; }
      case 'kit-sign': case 'shoe-sign': case 'mask-sign': case 'scope-sign': { const q = act.split('-')[0]; if (!labOpen(q) || signed(q)) return; S.gear.deal = Object.assign({}, S.gear.deal, { [q]: 1 }); cheer(PB.LABS[q].name + ' signed', ['They only build for your team now.', q === 'scope' ? 'Scope research is open in the Lab.' : 'Partner parts, research and your own design are open.'], '🤝'); break; }
      case 'kit-buy': case 'shoe-buy': case 'mask-buy': { const q = act.split('-')[0], L = d.k === WORN[q].main ? null : WORN[q].slots[d.k] && WORN[q].T[d.k], i = +d.i; if (!L || !L[i] || i <= (S.gear[d.k] || 0) || (L[i].own && !signed(q))) return;
        const cost = wearStep(q, d.k, i); if (S.cash < cost) return; S.cash -= cost; S.gear[d.k] = i; book('out', WEAR, L[i].n, cost); sfx('bolt'); break; }
      case 'kit-sig': case 'shoe-sig': case 'mask-sig': { const q = act.split('-')[0]; if (!byId(+d.id) || PB.labVer(S.gear, q) < 1 || !(S.merch > 0)) return; S.gear.sig = Object.assign({}, S.gear.sig, { [q]: +d.id }); ui.sigOpen = ''; ui.wearer = +d.id; sfx('cash'); break; }
      case 'kit-sigopen': case 'shoe-sigopen': case 'mask-sigopen': { const q = act.split('-')[0]; ui.sigOpen = ui.sigOpen === q ? '' : q; break; }
      case 'kit-name': case 'shoe-name': case 'mask-name': { const q = act.split('-')[0]; if (!signed(q)) return; const v = (($('#' + q + '-name') || {}).value || '').trim().slice(0, 18); if (v && nameBad(v)) { ui.wearErr = q; break; } ui.wearErr = ''; wearSet(q, { name: v }); break; }
      case 'look-open': ui.lookId = +d.id || 0; ui.lookErr = ''; render(); return;
      case 'look-set': { const q = byId(+d.id), i = +d.i; if (!q || !(i >= 0) || i >= (d.k === 'sk' ? SKINS.length : d.k === 'hc' ? HAIRS.length : d.k === 'st' ? HAIR_STYLES : 0)) return; q.look = Object.assign({}, lookOf(q), { [d.k]: i }); break; }
      case 'look-name': { const q = byId(+d.id); if (!q) return; const v = (($('#p-name') || {}).value || '').replace(/\s+/g, ' ').trim().slice(0, 18);
        if (v.length < 2) { ui.lookErr = 'A name needs at least two letters.'; render(); return; }
        if (nameBad(v)) { ui.lookErr = 'That name is not allowed. Pick another.'; render(); return; }
        if (S.players.concat(S.market || []).some(x => x.id !== q.id && sameName(x.name, v))) { ui.lookErr = 'Someone already has that name.'; render(); return; }
        if (!q.look) q.look = lookOf(q); q.name = v; ui.lookErr = ''; break; }
      case 'rd': S.rd = labStep(S.rd || 0, +d.d); break;
      case 'rd-fair': S.rd = labFair(); sfx('cash'); break;
      // Point a lab at something. Tapping what it is on already stops it; what is done so far is kept either way.
      case 'rd-on': { const k = d.k, f = d.f; if (!PB.LABS[k] || !labReady(k) || labTracks(k).indexOf(f) < 0) return; const o = (S.gear.projs || {})[k], same = labJob(k) && o.f === f;
        S.gear.projs = Object.assign({}, S.gear.projs, { [k]: Object.assign({ f, d: (o && o.d) || 0 }, same ? { off: 1 } : {}) }); break; }
      case 'face': { const id = +d.id, fs = faces(); if (!byId(id)) return; if (fs.includes(id)) S.faces = fs.filter(x => x !== id); else if (fs.length < FACES) S.faces = fs.concat(id); else return; break; }
      case 'fanev': { const e = FANEV.find(x => x.k === d.k); if (!e || fanEvWhy(e)) return; const c = fanEvCost(e), n = fanEvFans(e); S.cash -= c; if (c) book('out', 'Advertising', e.n, c); addFans(n);
        S.players.forEach(p => { p.health = Math.max(0, p.health - 2); if (e.mood && moodOn()) p.mood = PB.clamp(p.mood + e.mood, 0, 100); }); S.fanEvWk = S.week || 0; inPaper('fans', e.n, '+' + n + ' fans.');
        S.dayLog = { label: 'Day ' + S.day, rows: [], note: e.n + ': the whole team met the fans. +' + n + ' fans' + (e.mood && moodOn() ? ', and spirits are up.' : '.') }; S.day++; agentDay(); break; }
      case 'food-next': { const m = foodMenu(), i = +d.i; if (!m[i]) return; const ok = FOOD_ORDER.filter(k => (FOOD[k].lv || 1) <= cxLv('conc') && !m.some((x, j) => j !== i && x.k === k)); m[i].k = ok[(ok.indexOf(m[i].k) + 1) % ok.length]; m[i].d = FOOD[m[i].k].p; cx().menu = m; ui.cxSel = 'conc'; break; }
      case 'chef-hire': { const l = chefLv(), c = chefCost(l); if (!cxLv('conc') || S.cash < c) return; S.cash -= c; if (cx().chefOld == null) cx().chefOld = 0; cx().chef = l + 1; book('out', 'Complex', chefName(l + 1), c); ui.cxSel = 'conc'; break; }
      case 'cx-build': ui.cxSel = d.k; cxBuild(d.k); break;
      case 'cx-hire': { const n = cxCrew(), c = BUILDER_COST[n]; if (n >= MAX_BUILDERS || !cxOpen() || S.cash < c) return; S.cash -= c; book('out', 'Complex', 'Builder ' + (n + 1), c); cx().crew = n + 1; break; }
      case 'box-open': { const t = $('#box-text'); if (t) box.text = t.value; box.open = !box.open; box.msg = ''; if (box.open && box.mine == null) boxLoad(); break; }
      case 'box-send': boxSend(); return;
      case 'idea-st': ideaSet(d.id, { status: d.k }); return;
      case 'idea-rk': { const it = (own.ideas || []).find(x => String(x.id) === String(d.id)); if (it) ideaSet(d.id, { rank: (it.rank || 0) + (+d.d) }); return; }
      case 'idea-rp': { const el = $('#rp-' + d.id); ideaSet(d.id, { reply: el ? el.value.trim().slice(0, 400) : '' }); return; }
      case 'app-open': ui.appOpen = !ui.appOpen; break;
      case 'news-ok': newsMark(); ui.newsAll = false; break;
      case 'news-all': ui.newsAll = true; go('hq'); return;
      case 'track-toggle': setConsent(!(consent() || {}).track); break;
      case 'priv-toggle': ui.privOpen = !ui.privOpen; break;
      case 'career-promo': { const p = byId(+d.id), n = p ? PB.promo(p) : null, c = p ? PB.promoCost(p, S.unlocked) : 0; if (!p || !n || !rung('w5') || S.cash < c) return; S.cash -= c; book('out', 'Player careers', p.name + ' · ' + n.n, c); p.job = Object.assign({}, p.job, { f: n.f, l: n.l, n: n.n, m: n.m, x: n.x || 0 }); stayPut('car-' + d.id); return; }
      case 'career-open': ui.carOpen = ui.carOpen === +d.id ? 0 : +d.id; stayPut('car-' + d.id); return;
      case 'career-field': { const p = byId(+d.id), t = p ? PB.switchTo(p, d.k) : null, c = p ? PB.switchCost(p, S.unlocked) : 0; if (!p || !t || !rung('w5') || S.cash < c) return; S.cash -= c; book('out', 'Player careers', p.name + ' · moved to ' + PB.FIELDS[t.f].name, c); p.job = { f: t.f, l: t.l, n: t.n, m: t.m, r: p.job.r || 0, d: 0, dip: PB.CAREER_DIP }; ui.carOpen = 0; stayPut('car-' + d.id); return; }
      case 'rename-open': ui.renameOpen = !ui.renameOpen; ui.nameErr = false; break;
      case 'rename-go': { const v = ($('#rename-input').value || '').trim().slice(0, 18); if (!v) return; if (nameBad(v)) { ui.nameErr = true; break; } ui.nameErr = false; S.name = v; delete S.unnamed; ui.renameOpen = false; save(); break; }
      case 'slot-go': { const n = +d.n; if (n === PBStore.slot || match) return; if (S) save(); const leave = () => location.reload(); if (PBStore.setSlot(n)) (clearing || Promise.resolve()).then(leave, leave); return; }
      case 'mute': S.mute = !S.mute; if (!S.mute) sfx('bolt'); break;
      case 'help-toggle': S.noHelp = !S.noHelp; break;
      case 'merch': { const nx = MERCH[(S.merch || 0) + 1]; if (nx && S.cash >= nx.cost) { S.cash -= nx.cost; S.merch = (S.merch || 0) + 1; book('out', 'Merchandise setup', nx.name, nx.cost); sfx('cash'); } break; }
      case 'bay-mk': { const cur = bayMk(), a = cur && ui.baySeg !== 'new' ? S.markers.indexOf(cur) : S.markers.length, b2 = S.markers.findIndex(x => x.id === +d.id); ui.carDir = b2 > a ? 'L' : b2 < a ? 'R' : ''; } ui.bayMk = +d.id; if (ui.marker) ui.marker = +d.id; if (ui.baySeg === 'new') ui.baySeg = ''; ui.giveMk = 0; break;
      case 'bay-wearer': { const W = wearers(); ui.carDir = W.findIndex(p => p.id === +d.id) > W.indexOf(wearer()) ? 'L' : 'R'; ui.wearer = +d.id; } break;
      case 'bay-seg': ui.carDir = d.k === 'new' ? 'L' : ''; ui.baySeg = d.k; ui.giveMk = 0; break;
      case 'mk-slot': ui.mkSlot = d.k; ui.baySeg = ''; break;
      case 'scope-ret': if (!PB.RETICLES[+d.i]) return; S.reticle = +d.i; break;
      case 'mk-fit': if (fitPart(bayMk(), ui.mkSlot, PB.ITEM[d.part])) sfx('bolt'); break;
      case 'advice-skip': { const a = PB.staffMeeting(S)[+d.i]; if (a) { const wk = S.week || 1; if (!S.skipIdea || S.skipIdea.wk !== wk) S.skipIdea = { wk, k: [] }; S.skipIdea.k.push(a.role + '|' + a.text); save(); } render(); return; }
      case 'advice': { ui.deskNote = ''; let a = PB.staffMeeting(S)[+d.i]; if (a && a.opts && d.j != null) a = a.opts[+d.j]; doAdvice(a); if (a && a.act && a.act.type === 'goto') { save(); return; } if (a && a.act && a.act.type === 'player') { render(); $('#view').scrollTop = 0; return; } break; }
      case 'open-player': ui.player = +d.id; ui.carOpen = 0; ui.numOpen = false; ui.sqSel = 0; ui.teamTab = 'players'; ui.pickMk = false; ui.slotPick = ''; tab = 'team'; render(); $('#view').scrollTop = 0; return;
      case 'close-player': ui.player = 0; ui.pickMk = false; ui.slotPick = ''; ui.numOpen = false; break;
      case 'num-open': ui.numOpen = !ui.numOpen; break;
      case 'num-save': { const p = byId(ui.player), v = Math.round(+(($('#num-in') || {}).value)); if (!p || !(v >= 1 && v <= 99)) return; const o = S.players.find(x => x !== p && x.num === v); if (o) o.num = p.num; p.num = v; ui.numOpen = false; break; }
      case 'team-tab': ui.teamTab = d.k; break;
      case 'top-go': tab = 'team'; ui.books = ''; ui.room = ''; ui.player = 0; ui.teamTab = 'recruits'; ui.recTab = 'top'; render(); $('#view').scrollTop = 0; return;
      case 'rec-tab': ui.recTab = d.k; render(); return;
      case 'top-pos': ui.topPos = d.k; render(); return;
      case 'top-by': ui.topBy = d.k; render(); return;
      case 'top-all': ui.topAll = !ui.topAll; render(); return;
      case 'top-sign': ui.recTab = 'free'; if (ui.shut) delete ui.shut[d.id]; render(); intoView(document.querySelector('details.agent[data-id="' + d.id + '"]'), 'center'); return;
      case 'go-shop': ui.shopTab = 'markers'; ui.player = 0; ui.marker = 0; ui.giveMk = 0; if (+d.mk && S.markers.some(x => x.id === +d.mk)) { ui.bayMk = +d.mk; if (ui.baySeg === 'new' || wearing()) ui.baySeg = ''; } else if (d.mk === '0') ui.baySeg = 'new'; tab = 'shop'; render(); $('#view').scrollTop = 0; return;
      case 'p-pickmk': ui.pickMk = !ui.pickMk; ui.slotPick = ''; break;
      case 'sq-n': ui.sqN = +d.n; ui.sqSel = 0; break;
      case 'ev-n': { const n = +d.n; if (PB.SIZES.indexOf(n) < 0 || sizeWhy(n)) return; S.evN = n; break; }
      case 'sq-tap': {
        const id = +d.id, a = ui.sqSel && byId(ui.sqSel) ? ui.sqSel : 0;
        if (!a) { ui.sqSel = id; break; }
        if (a === id) { ui.sqSel = 0; break; }
        const L = sqIds(), ia = L.indexOf(a), ib = L.indexOf(id);    // the lineup the field is showing, 3 or 5
        if (ia >= 0 && ib >= 0) { L[ia] = id; L[ib] = a; }
        else if (ia >= 0) L[ia] = id;                  // the benched one comes on
        else if (ib >= 0) L[ib] = a;
        else { ui.sqSel = id; break; }                 // two bench players: just move the pick
        ui.sqSel = 0; break;
      }
      case 'p-slot': {
        const id = +d.id, i = +d.slot, j = slotOf(id);
        if (j !== i) { if (j >= 0) S.lineup[j] = S.lineup[i]; S.lineup[i] = id; }
        break;
      }
      case 'p-auto': { const q = byId(+d.id); if (q) autoEquip(q, true); ui.pickMk = false; break; }
      case 'p-marker': {
        const pid = +d.id, cur = S.markers.find(x => x.pid === pid), m = S.markers.find(x => x.id === +d.mk);
        if (!m) { if (cur) cur.pid = 0; }                       // go back to a rental
        else if (m.pid !== pid) { if (cur) cur.pid = m.pid; m.pid = pid; }   // take it; whoever had it gets this player's old one
        ui.pickMk = false; ui.slotPick = ''; break;
      }
      case 'hire': {            // an empty seat: hire a beginner. A filled one: send him on a course. The field: upgrade it.
        if (!staffLift(d.k)) return;
        break;
      }
      case 'staff-sign': {
        const c = (S.staffMarket || []).find(x => x.id === +d.id); if (!c || !PB.STAFF[c.k] || !staffOpen()) return;
        const fee = PB.staffFee(c.k, c.lv); if (S.cash < fee) return;
        S.cash -= fee; if (!S.hired) S.hired = Object.assign({}, S.staff); if (!S.crew) S.crew = {};
        S.crew[c.k] = { n: c.n, lv: c.lv, xp: 0 }; S.hired[c.k] = c.lv; S.staff[c.k] = c.lv; S.staffMarket = S.staffMarket.filter(x => x !== c); inPaper('staff', c.n, 'Joins as ' + PB.STAFF[c.k].name.toLowerCase() + ', level ' + c.lv + '.');
        if (c.k === 'mgr') S.sponsors = S.sponsors.slice(0, c.lv);
        book('out', 'Hiring and upgrades', c.n + ' · ' + PB.STAFF[c.k].name, fee); sfx('cash'); break;
      }
      case 'staff-go': {
        const k = d.k; if (!PB.STAFF[k] || k === 'field' || !hired(k)) return;
        if (ui.armed !== 'go' + k) { ui.armed = 'go' + k; render(); return; }
        ui.armed = ''; if (S.crew) delete S.crew[k]; S.hired[k] = 0; S.staff[k] = 0; if (k === 'mgr') { S.sponsors = []; moodOff(); }
        break;
      }
      case 'sponsor': {
        const sp = PB.SPONSORS.find(x => x.id === d.id), at = S.sponsors.indexOf(d.id);
        if (at >= 0) { S.sponsors.splice(at, 1); if (sp) paperOut('sponsor', sp.name); }
        else if (sp && S.trophies[sp.tier] > 0 && S.sponsors.length < S.staff.mgr) { S.sponsors.push(sp.id); sponsorNews(sp.id); }
        break;
      }
      case 'install': {
        const m = S.markers.find(x => x.id === +d.mk), k = d.k, it = PB.ITEM[d.part];
        if (m && it && it.slot === k && m[k] !== it.id && (it.id === PB.STOCK[k] || S.bag[it.id] > 0)) {
          if (it.id !== PB.STOCK[k]) S.bag[it.id]--;
          if (m[k] !== PB.STOCK[k]) S.bag[m[k]] = (S.bag[m[k]] || 0) + 1;   // the old part goes back in the bag
          m[k] = it.id;
        }
        ui.slotPick = ''; break;
      }
      case 'buy-part': {
        const it = PB.ITEM[d.part];
        const cost = it ? PB.priceFor(it, S.staff.tech, sponsorDisc()) : 0;
        if (it && it.slot !== 'body' && it.price > 0 && S.cash >= cost) { S.cash -= cost; S.bag[it.id] = (S.bag[it.id] || 0) + 1; book('out', 'Markers and parts', it.name, cost); }
        break;
      }
      case 'sell-part': {
        const it = PB.ITEM[d.part];
        if (it && S.bag[it.id] > 0) { S.bag[it.id]--; S.cash += PB.sellFor(it, S.staff.tech, sponsorDisc()); book('in', 'Gear sold', it.name, PB.sellFor(it, S.staff.tech, sponsorDisc())); }
        break;
      }
      case 'buy-marker': {
        const it = PB.ITEM[d.model];
        const cost = it ? PB.priceFor(it, S.staff.tech, sponsorDisc()) : 0;
        if (it && it.slot === 'body' && S.markers.length < PB.MAX_MARKERS && S.cash >= cost) {
          S.cash -= cost; book('out', 'Markers and parts', it.name, cost);
          const m = PB.newMarker(S.nextMk++, 0, it.id); S.markers.push(m); ui.openMk = 0; ui.giveMk = m.id; ui.bayMk = m.id; ui.baySeg = ''; if (ui.marker) ui.marker = m.id; sfx('cash');
        }
        break;
      }
      case 'mk-sell': {
        const id = +d.id, m = S.markers.find(x => x.id === id);
        if (ui.armed === 'sellmk' + id) {
          if (m) {
            const at = S.markers.indexOf(m);
            PB.PART_SLOTS.forEach(k => { if (m[k] !== PB.STOCK[k]) S.bag[m[k]] = (S.bag[m[k]] || 0) + 1; });
            S.cash += PB.sellFor(PB.ITEM[m.model], S.staff.tech, sponsorDisc()); book('in', 'Gear sold', PB.ITEM[m.model].name, PB.sellFor(PB.ITEM[m.model], S.staff.tech, sponsorDisc())); S.markers = S.markers.filter(x => x !== m);
            const nx = S.markers[Math.min(at, S.markers.length - 1)];      // stay where he was in the rack, on the next marker
            if (nx) { ui.bayMk = nx.id; if (ui.marker) ui.marker = nx.id; if (ui.openMk === id) ui.openMk = 0; } else ui.baySeg = 'new';
          }
          ui.armed = '';
        } else ui.armed = 'sellmk' + id;
        break;
      }
      case 'release': {
        const id = +d.id;
        if (ui.armed === 'rel' + id) { const p = byId(id); if (letGo(id)) { paperOut('sign', p.name); inPaper('gone', p.name, 'Leaves the team.'); } ui.armed = ''; } else ui.armed = 'rel' + id;
        break;
      }
      case 'swap-open': ui.swap = +d.id; ui.swapOut = 0; if (ui.swap && ui.shut) delete ui.shut[ui.swap]; break;
      case 'swap-out': ui.swapOut = +d.id; break;
      case 'swap-go': {
        const p = S.market.find(q => q.id === +d.id), cost = p && !p.free ? PB.recruitCost(p) : 0;
        if (p && ui.swapOut && S.cash >= cost && (o => letGo(o.id) && (inPaper('gone', o.name, 'Leaves the team.'), true))(byId(ui.swapOut))) { signAgent(p.id); ui.swap = ui.swapOut = 0; }
        break;
      }
      case 'gear': {
        const lv = S.gear[d.k], to = d.i ? +d.i : lv + 1, cost = PB.GEAR_COST.slice(lv, to).reduce((a, v) => a + v, 0);
        if (to > lv && to <= PB.GEAR_COST.length && S.cash >= cost) { S.cash -= cost; S.gear[d.k] = to; book('out', WEAR, (d.k === 'cleats' ? PB.SHOE.sole : PB.MASK.weight)[to].n, cost); sfx('bolt'); }
        break;
      }
      case 'sign': {
        signAgent(+d.id);
        break;
      }
      case 'enter': enter(+d.i, +d.n); if (S.tour && tab === 'hq') tab = 'events'; ui.could = null; break;
      case 'could': ui.could = ui.could === +d.i ? null : +d.i; break;
      case 'chal': chalGo(d.k); if (S.tour) tab = 'events'; break;
      case 'single': singleGo(); break;
      case 'single3d': singleGo(); save(); play3d(); return;
      case 'step': enterStep(d.id); break;
      case 'withdraw': withdraw(); break;
      case 'travel': S.travel = d.k === 'first' ? 'first' : 'eco'; break;
      case 'paint-go': go('shop'); ui.baySeg = 'paint'; break;
      case 'paint-use': if (!paintOn() || !PB.PAINT[d.k]) return; S.paint.use = d.k; rebuyPaint(); break;
      case 'paint-buy': if (!buyPaint(d.k, 1)) return; break;
      case 'paint-fire': if (!paintOn() || !PB.FIRE[d.k]) return; S.paint.fire = d.k; break;
      case 'paint-keep': if (!paintOn()) return; S.paint.keep = [0, 1, 3, 5].includes(+d.n) ? +d.n : 0; rebuyPaint(); break;
      case 'lg-enter': if (prepping()) runDays(PB.PREP_DAYS); lgEnter(+d.n); break;
      case 'host-set': if (!PB.HOST[d.k] || !PB.HOST[d.k][+d.v]) return; ui.host = Object.assign({}, PB.hostPick(ui.host), { [d.k]: +d.v }); break;
      case 'host-go': hostGo(+d.n); break;
      case 'lg-sp': lgSpecial(d.k); break;

      case 'week-end': endWeek(); save(); return;
      case 'plan': S.plan = d.k; break;
      case 'sim': simMatch(true); return;
      case 'coach': simMatch(false); return;
      case 'play3d': play3d(); return;
      case 'finish': finishTour(); save(); return;
      case 'speed': if (match && !(youOn(match.m.points[match.pt]) || {}).alive) { match.speed = match.speed === 1 ? 2 : match.speed === 2 ? 4 : 1; b.textContent = 'Speed ×' + match.speed; } return;
      case 'skip': if (match) { if (match.tut) tutEnd(false); finishLive(); endPlayback(); } return;
      case 'coach-plan': if (match && match.phase === 'coach') { S.plan = d.k; opens(); S.opens[fmtN()] = null; coachPanel(); draw(); } return;
      case 'open-who': if (match && match.phase === 'coach') { match.openWho = +d.i; coachPanel(); draw(); } return;
      case 'prac': pracOpen(d.k); return;
      case 'prac-quit': if (pracRun && pracRun.bank && pracRun.bank()) return; pracClose(); return;      // mid-run the X keeps the points
      case 'prac-done': pracClose(); if (S.ob === 'drill') obNext(); else render(); return;
      case 'coach-go': coachGo(); return;
      case 'you-go': youGo(); return;
      case 'you-tuck': youTuck(); return;
      case 'you-reload': youReload(); return;
      case 'tut-skip': if (match) match.tutOff = true; tutEnd(true); return;
      case 'tut-ok': tutEnd(true); return;
      case 'tut-again': try { localStorage.removeItem(TUT_KEY); } catch (e) { /* ignore */ } if (match) { match.tutOff = false; match.tut = null; } setTicker('The lesson starts as soon as you are behind a bunker.'); return;
      case 'call-who': if (match && match.phase === 'call') { match.callWho = +d.i; callPanel(); } return;
      case 'call-go': callGo(d.k || ''); return;
      case 'match-close': match = null; go(S.ob ? 'hq' : 'events'); return;
    }
    if (S) save();
    render();
  });

  // The build clock: runs only while something is being built. Ticks the countdown and finishes the build when it is due.
  let cxTimer = 0;
  function cxClock() {
    if (cxTimer || !(S && cxJobs().length)) return;
    cxTimer = setInterval(() => {
      const js = S ? cxJobs() : [];
      if (!js.length) { clearInterval(cxTimer); cxTimer = 0; return; }
      if (match) return;
      if (js.some(j => Date.now() >= j.to)) { render(); return; }
      js.forEach((j, i) => { const el = document.querySelector('[data-cxclock="' + i + '"]'); if (el) el.textContent = clock(j.to - Date.now());
        const br = document.querySelector('[data-cxbar="' + i + '"]'); if (br) br.style.width = Math.max(3, Math.min(100, Math.round((Date.now() - j.at) / Math.max(1, j.to - j.at) * 100))) + '%'; });
    }, 1000);
  }

  // The season plan: another player in this spot. If he already has one, the two trade.
  document.addEventListener('change', e => { const el = e.target; if (!el || !el.classList || !el.classList.contains('planwho') || !S) return;
    const L = plans(), x = L[+el.dataset.i], id = S.players.map(p => p.id).find(q => String(q) === el.value), y = L.find(q => q.id === id); if (!x || id == null || y === x) return;
    if (y) { const t = { id: x.id, k: x.k }; x.id = y.id; x.k = y.k; y.id = t.id; y.k = t.k; y.me = 1; } else { x.id = id; x.k = planPick(byId(id)); } x.me = 1; save(); render(); });
  // The food price slider: the numbers move with his thumb, and the price is saved when he lets go.
  document.addEventListener('input', e => { const el = e.target; if (!el || !el.classList || !el.classList.contains('fprice') || !S) return;
    const i = +el.dataset.i, m = foodMenu(); if (!m[i]) return; m[i].d = foodClamp(m[i].k, el.value); cx().menu = m;
    const p = document.querySelector('[data-fp="' + i + '"]'), o = document.querySelector('[data-fo="' + i + '"]'); if (p) p.textContent = '$' + m[i].d.toFixed(2); if (o) o.innerHTML = foodLine(m[i]); const t = document.querySelector('[data-ft="' + i + '"]'), h = document.querySelector('[data-fmood]'); if (t) t.innerHTML = foodTag(m[i]); if (h) h.innerHTML = foodMood(m); });
  document.addEventListener('change', e => { const el = e.target; if (el && el.classList && el.classList.contains('fprice') && S) save(); });
  document.addEventListener('change', e => { if (e.target && e.target.id === 'box-file' && e.target.files && e.target.files[0]) boxPick(e.target.files[0]); });

  /* ---------- Match playback ---------- */
  const TICK_MS = 320, COACH_MS = 680;   // a coached point is played slower, about half a minute, so there is time to read it

  function startPlayback(m, opp, names, setup) {
    m.points.forEach(p => {
      p.byTick = {}; p.shots.forEach(s => (p.byTick[s.t] = p.byTick[s.t] || []).push(s));
      p.outsAt = {}; p.outs.forEach(o => (p.outsAt[o.t] = p.outsAt[o.t] || []).push(o));
    });
    match = { m, opp, names, n: names.length / 2, pt: 0, tick: 0, frac: 0, phase: 'intro', timer: 900, speed: 1, score: m.shown ? m.shown.slice() : [0, 0], splats: [], last: 0, banner: 'Point ' + ((m.shown ? m.shown[0] + m.shown[1] : 0) + 1), field: tourField() };
    render();
    $('#view').scrollTop = 0;
    setTicker('10 seconds… go!');
    setScore();
    if (setup) { match.phase = 'coach'; match.banner = ''; coachPanel(); draw(); return; }
    if (youOn(m.points[m.points.length - 1])) youPanel();
    if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) { finishLive(); endPlayback(); return; }
    requestAnimationFrame(loop);
  }
  function setTicker(s) { const el = $('#ticker'); if (el) el.textContent = s; }
  function setScore() { const a = $('#sa'), b = $('#sb'); if (a) { a.textContent = match.score[0]; b.textContent = match.score[1]; } }

  function loop(ts) {
    const M = match; if (!M || M.phase === 'done') return;
    const dt = M.last ? Math.min(ts - M.last, 100) : 16; M.last = ts;
    const P = M.m.points[M.pt]; let L = P.frames.length;
    if (M.phase === 'intro') { M.timer -= dt * M.speed; if (M.timer <= 0) { M.phase = 'play'; M.banner = ''; } }
    else if (M.phase === 'play') {
      // You are playing: the next tick is worked out as this one finishes, unless the lesson is waiting for a tap.
      const stepYou = () => { if (!youOn(P) || M.tick < L - 1) return false; if (tutStep(M, P)) return true; youTick(M, P); L = P.frames.length; return false; };
      if (stepYou()) { draw(); requestAnimationFrame(loop); return; }
      M.frac += dt * M.speed / (P.you != null ? YOU_MS : M.m.live ? COACH_MS : TICK_MS);
      while (M.frac >= 1 && M.tick < L - 1) {
        M.frac -= 1; M.tick++;
        (P.outsAt[M.tick] || []).forEach(o => {
          const pos = P.frames[M.tick].pos[o.who];
          M.splats.push({ x: pos[0], y: pos[1], c: o.by < M.n ? S.color : themColor(), seed: o.who * 7 + M.tick });
          setTicker(P.you === o.who ? `${M.names[o.by]} tags you! You are out. Watch your team finish it.` : P.you === o.by ? `You tag ${M.names[o.who]}!` : `${M.names[o.by]} tags ${M.names[o.who]}!`);
        });
        flagOf(P) && flagOf(P).log.forEach(e => { if (e.t !== M.tick || e.k === 'hang') return; const mine = e.who >= 0 && e.who < M.n, nm = e.who >= 0 ? M.names[e.who] : '';
          setTicker(e.k === 'take' ? (mine ? `${nm} has the flag!` : `Their ${nm} has ${flagOf(P).mode === 'ctf2' ? 'YOUR flag' : 'the flag'}!`) : e.k === 'drop' ? `${nm} is out. The flag is down!` : 'The flag is back at its base.'); });
        (P.said || []).forEach(x => { if (x.t === M.tick - 1 && !x.shown) { x.shown = true; setTicker(x.text); } });
      }
      if (stepYou()) { M.frac = 0; draw(); requestAnimationFrame(loop); return; }
      if (M.tick >= L - 1 && P.waiting) { M.tick = L - 1; M.frac = 0; M.phase = 'call'; draw(); callPanel(); return; }   // mid-point: the coach's call
      if (M.tick >= L - 1) {
        M.tick = L - 1; M.frac = 0; M.phase = 'pause'; M.timer = 1300; if (P.you != null) { if (M.tut) tutEnd(false); youPanel(); }
        M.score[P.winner]++; setScore();
        const who = P.winner === 0 ? S.name : M.opp.name;
        M.banner = P.winner === 0 ? 'Your point' : 'Their point';
        setTicker(P.reason === 'flag' ? `${who} ${flagOf(P).mode === 'ctf2' ? 'bring the flag home' : 'hang the flag'}!` : P.reason === 'held' ? `Time! ${who} win it holding the flag.` : P.reason === 'time' ? `Time! ${who} win it with more players left.` : `${who} take the point.`);
      }
    } else if (M.phase === 'pause') {
      M.timer -= dt * M.speed;
      if (M.timer <= 0) {
        if (M.pt < M.m.points.length - 1) { M.pt++; M.tick = 0; M.frac = 0; M.splats = []; M.phase = 'intro'; M.timer = 800; M.banner = 'Point ' + (M.pt + 1); setTicker('10 seconds… go!'); }
        else if (M.m.live && !decided(M.m)) { M.phase = 'coach'; M.banner = ''; draw(); coachPanel(); return; }   // between points: the coach's call
        else { endPlayback(); return; }
      }
    }
    draw();
    requestAnimationFrame(loop);
  }

  // Between points the match waits for the coach: keep the plan or change it, then play the next point.
  function coachPre() {      // the line-up at the start box with the opening spots applied, for the set-up screen
    const M = match, X = PB.pointInitK(lineupStats(), M.opp.players, S.plan, 'hold', Object.assign(fatigue(M.opp), { openA: opens() }), 0);
    M.pre = { mode: X.fl ? X.fl.mode : null, base: X.fl ? X.fl.base : null, flags: [], frames: X.frames, shots: [], outs: [], byTick: {}, outsAt: {}, tgt: X.ps.slice(0, X.n).map(p => [p.tx, p.ty]), bk: X.bk };
  }
  function coachPanel() {
    const M = match, ctl = $('#mctl'); if (!M || !ctl) return;
    const P = M.m.points[M.m.points.length - 1], n = M.m.score[0] + M.m.score[1] + 1, ids = lineupIds(), roles = PB.rolesFor(ids.length);
    if (M.openWho == null || M.openWho >= ids.length) M.openWho = 0;
    coachPre(); M.splats = [];
    ctl.style.display = 'grid'; ctl.style.gridTemplateColumns = '1fr';
    ctl.innerHTML = `<div class="banner" style="border-left-color:var(--gold)"><div class="eyebrow">Set the break · ${M.m.score[0]}–${M.m.score[1]}</div>
        <div>${P ? 'They played <b>' + PB.PLAN_INFO[P.planB].name + '</b>. ' : ''}Pick a player, then tap the bunker he runs to. Yellow rings are yours to take.</div></div>
      <div class="planrow" style="grid-template-columns:repeat(${ids.length > 3 ? 3 : ids.length},1fr)">${ids.map((id, i) => `<button class="planbtn" data-act="open-who" data-i="${i}" aria-pressed="${i === M.openWho}"><b>${esc(first(byId(id).name))}</b><small>${PB.SLOT_NAME[roles[i]]}${opens()[i] ? ' · your spot' : ''}</small></button>`).join('')}</div>
      <div style="display:grid;grid-template-columns:1fr 1fr;gap:10px"><button class="btn go" data-act="coach-go">Coach point ${n}</button><button class="btn" data-act="you-go">Play as ${esc(first(byId(ids[M.openWho]).name))}</button></div>
      <div class="eyebrow" style="margin-top:2px">Or start from a plan${opensSet() ? ' (clears your spots)' : ''}</div>
      <div class="planrow">${['rush', 'hold', 'flank'].map(k => `<button class="planbtn" data-act="coach-plan" data-k="${k}" aria-pressed="${S.plan === k && !opensSet()}"><b>${PB.PLAN_INFO[k].name}</b><small>beats ${PB.PLAN_INFO[PB.PLAN_INFO[k].beats].name}</small></button>`).join('')}</div>`;
    setTicker('Point ' + n + ' is next. Set where each player runs.');
  }
  // A tap on the field while setting the break: the nearest bunker on his own side goes to the picked player.
  function coachTap(x, y) {
    const M = match; if (!M || M.phase !== 'coach' || !M.pre) return;
    let best = null, bd = 0.08;
    M.pre.bk.forEach(q => { if (!q.id || q.id === q.id.toUpperCase()) return; const d = Math.hypot(q.x - x, (q.y + 0.015 - y) * PB.GEO.asp); if (d < bd) { bd = d; best = q; } });
    if (!best) return;
    const o = opens(), other = o.indexOf(best.id);
    if (other >= 0 && other !== M.openWho) o[other] = o[M.openWho];       // two players trade spots
    o[M.openWho] = best.id; save(); coachPanel(); draw();
  }
  // In the middle of a point: one player, one order. Push, hold or cover, or let them play.
  function callPanel() {
    const M = match, ctl = $('#mctl'); if (!M || !ctl) return;
    const P = M.m.points[M.pt], X = P.X, ids = lineupIds();
    const mine = ids.map((id, i) => ({ i, p: byId(id), alive: X.ps[i].alive })), up = mine.filter(x => x.alive).length, them = X.ps.filter(q => q.team === 1 && q.alive).length;
    if (M.callWho == null || !mine[M.callWho] || !mine[M.callWho].alive) M.callWho = mine.find(x => x.alive).i;
    const why = up > them ? 'You are a player up.' : up < them ? 'You are a player down.' : P.outs.length ? 'One down each.' : 'Everyone is in position.';
    const left = callsPer() - P.asks;
    ctl.style.display = 'grid'; ctl.style.gridTemplateColumns = '1fr';
    ctl.innerHTML = `<div class="banner" style="border-left-color:var(--gold)"><div class="eyebrow">Time out · ${up} v ${them}${left > 1 ? ' · ' + left + ' calls left' : ''}</div><div>${why} One player, one order.</div></div>
      <div class="planrow" style="grid-template-columns:repeat(${mine.length > 3 ? 3 : mine.length},1fr)">${mine.map(x => `<button class="planbtn" data-act="call-who" data-i="${x.i}" aria-pressed="${x.i === M.callWho}" ${x.alive ? '' : 'disabled'}><b>${esc(first(x.p.name))}</b><small>${x.alive ? PB.SLOT_NAME[PB.rolesFor(ids.length)[x.i]] : 'Out'}</small></button>`).join('')}</div>
      <div class="planrow">${['push', 'hold', 'cover'].map(k => `<button class="planbtn" data-act="call-go" data-k="${k}"><b>${PB.CALL[k].name}</b><small>${PB.CALL[k].does}</small></button>`).join('')}</div>
      <button class="btn ghost wide" data-act="call-go" data-k="">No call, play on</button>`;
    setTicker('Time out. Your call.');
    const v = $('#view'); if (v) v.scrollTop = v.scrollHeight;      // bring the orders into reach; the field stays in view above
  }
  function callGo(kind) {
    const M = match, ctl = $('#mctl'); if (!M || M.phase !== 'call') return;
    const P = M.m.points[M.pt], lv = S.tour && S.tour.live; if (!P.X || !lv || !lv.cur) return;
    const c = kind ? [M.callWho, kind] : null;
    lv.cur.calls[P.asks] = c; save();                 // on file before it plays, so a reload cannot take it back
    P.waiting = false; applyCall(P, c);
    runLive(M.m, M.opp, P);
    M.phase = 'play'; M.last = 0;
    if (ctl) { ctl.style.gridTemplateColumns = '1fr 1fr'; ctl.innerHTML = `<button class="btn ghost" data-act="speed" id="spd">Speed ×${M.speed}</button><button class="btn" data-act="skip">Skip to result</button>`; }
    setTicker(P.said[P.said.length - 1].text); P.said[P.said.length - 1].shown = true;
    requestAnimationFrame(loop);
  }
  function coachGo() {
    const M = match, ctl = $('#mctl'); if (!M || M.phase !== 'coach') return;
    livePoint(M.m, M.opp);
    M.pt = M.m.points.length - 1; M.tick = 0; M.frac = 0; M.splats = []; M.phase = 'intro'; M.timer = 800; M.last = 0; M.banner = 'Point ' + (M.pt + 1 + (M.m.shown ? M.m.shown[0] + M.m.shown[1] : 0));
    if (ctl) { ctl.style.gridTemplateColumns = '1fr 1fr'; ctl.innerHTML = `<button class="btn ghost" data-act="speed" id="spd">Speed ×${M.speed}</button><button class="btn" data-act="skip">Skip to result</button>`; }
    setTicker('10 seconds… go!');
    requestAnimationFrame(loop);
  }

  function endPlayback() {
    const M = match; if (!M) return;
    M.phase = 'done'; M.pt = M.m.points.length - 1;
    const P = M.m.points[M.pt]; M.tick = P.frames.length - 1; M.frac = 0; M.banner = '';
    M.splats = P.outs.map(o => ({ x: P.frames[o.t].pos[o.who][0], y: P.frames[o.t].pos[o.who][1], c: o.by < M.n ? S.color : themColor(), seed: o.who * 7 + o.t }));
    M.score = M.m.score.slice(); setScore();
    const L = S.last;
    setTicker(L.won ? 'Match won!' : 'Match lost.');
    const grew = L.growth.length ? L.growth.map(g => `${esc(first(g.name))} +1 ${STAT_LONG[g.stat]}`).join(' · ') : 'No stat gains this time.';
    const ctl = $('#mctl');
    if (ctl && L.scrim) {
      ctl.style.display = 'grid'; ctl.style.gridTemplateColumns = '1fr';
      ctl.innerHTML = `<div class="title" style="text-align:center">${L.won ? 'You <em>won</em>' : 'They won'} ${L.score[0]}–${L.score[1]}</div><button class="btn go wide startbtn" data-act="match-close">${L.won ? 'Next' : 'Go again'}</button>`;
    } else if (ctl) {
      // The result sits on the field itself, so nothing is pushed below the screen and Continue is always in reach.
      ctl.style.display = 'none'; ctl.innerHTML = '';
      const wrap = $('.fieldwrap'); let over = $('#mover');
      if (wrap && !over) { over = document.createElement('div'); over.id = 'mover'; wrap.appendChild(over); }
      if (over) over.innerHTML = `<div class="mcard ${L.won ? 'won' : 'lost'}">
        <h2>${L.won ? 'You won' : 'You lost'} ${L.score[0]}–${L.score[1]}</h2>
        <div>You played ${PB.PLAN_INFO[L.plan].name}. They played ${PB.PLAN_INFO[L.oppPlan].name}. Your chance going in was ${L.odds}%.</div>
        <div>${L.cash ? 'Earned ' + money(L.cash) + '. ' : ''}${grew}</div>${hurtLines(L)}
        <button class="btn go wide" data-act="match-close">Continue</button></div>`;
    }
    $('#cash').textContent = money(S.cash);
    draw();
  }

  const SPL = [];
  function blob(ctx, x, y, r, seed, color) {
    const k = Math.abs(Math.round(seed)) % 16;
    if (!SPL[k]) { const s = PB.splatShape(k + 1), p = new Path2D(), n = s.out.length, mid = i => [(s.out[i % n][0] + s.out[(i + 1) % n][0]) / 2, (s.out[i % n][1] + s.out[(i + 1) % n][1]) / 2];
      p.moveTo(...mid(0)); for (let i = 1; i <= n; i++) p.quadraticCurveTo(s.out[i % n][0], s.out[i % n][1], ...mid(i)); p.closePath(); s.drops.forEach(d => { p.moveTo(d[0] + d[2], d[1]); p.arc(d[0], d[1], d[2], 0, 7); }); SPL[k] = p; }
    ctx.save(); ctx.translate(x, y); ctx.scale(r * 1.7, r * 1.7); ctx.fillStyle = color; ctx.fill(SPL[k]); ctx.restore();
  }

  function draw() {
    const M = match, c = $('#field'); if (!M || !c || !c.getContext) return;
    const ctx = c.getContext('2d'); if (!ctx) return;
    const W = c.clientWidth, H = c.clientHeight; if (!W) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    if (c.width !== Math.round(W * dpr)) { c.width = Math.round(W * dpr); c.height = Math.round(H * dpr); }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    const F = M.field || PB.FIELD0, plain = !M.field, u = W / 100, m = 12;
    // The field is drawn to size inside the canvas: a big field fills it, a small or narrow one sits inside a border.
    const pw = (W - 2 * m) * (plain ? 1 : Math.max(0.74, Math.min(1, F.wid / 1.14))), ph = (H - 2 * m) * (plain ? 1 : Math.max(0.68, Math.min(1, F.len / 1.28)));
    const ox = (W - pw) / 2, oy = (H - ph) / 2, fx = x => ox + x * pw, fy = y => oy + y * ph;
    const TURF = [['#2e7a4d', '#2a7147'], ['#3f6d3a', '#386434'], ['#8a6a45', '#80623f'], ['#b99c62', '#af935a'], ['#2f6f73', '#2a666a']][F.theme || 0];

    // Ground outside the field, then the turf
    ctx.fillStyle = plain ? TURF[1] : '#1c2420'; ctx.fillRect(0, 0, W, H);
    for (let i = 0; i < 10; i++) { ctx.fillStyle = i % 2 ? TURF[0] : TURF[1]; ctx.fillRect(ox - m / 2, oy - m / 2 + i * (ph + m) / 10, pw + m, (ph + m) / 10 + 1); }
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 2;
    ctx.strokeRect(ox - m / 2, oy - m / 2, pw + m, ph + m);
    ctx.setLineDash([6, 6]); ctx.beginPath(); ctx.moveTo(ox - m / 2, H / 2); ctx.lineTo(ox + pw + m / 2, H / 2); ctx.stroke(); ctx.setLineDash([]);
    ctx.fillStyle = 'rgba(255,255,255,.5)'; ctx.font = `400 ${3.6 * u}px Bungee, Arial Black, sans-serif`; ctx.textAlign = 'right'; ctx.textBaseline = 'bottom';
    ctx.fillText('50', ox + pw - 2, H / 2 - 2);

    // Bunkers: snake beams (left), cans and temples (center), doritos (right)
    const bks = [];   // every bunker drawn, in pixels, so paint can stop on them
    const bunker = (x, y, kind) => {
      ctx.fillStyle = '#f2b705'; ctx.strokeStyle = '#14171a'; ctx.lineWidth = 1.5; ctx.beginPath();
      const px = fx(x), py = fy(y), r = 3.7 * u; bks.push([px, py, r]);
      if (kind === 0) { ctx.rect(px - r * 1.3, py - r * 0.45, r * 2.6, r * 0.9); }
      else if (kind === 2) { ctx.moveTo(px, py - r); ctx.lineTo(px + r, py + r * 0.8); ctx.lineTo(px - r, py + r * 0.8); ctx.closePath(); }
      else if (kind === 1) { ctx.arc(px, py, r * 0.85, 0, 7); }
      else { ctx.rect(px - r * 0.8, py - r * 0.8, r * 1.6, r * 1.6); }
      ctx.fill(); ctx.stroke();
    };
    PB.bunkers(plain ? null : F, M.n).forEach(q => bunker(q.x, q.y, q.kind));   // the same list the match engine uses for line of sight
    ctx.fillStyle = '#f2b705'; ctx.strokeStyle = '#14171a';
    const beams = plain ? 5 : Math.max(3, Math.min(8, Math.round(5 * F.snake)));
    for (let i = 0; i < beams; i++) { const y0 = 0.5 - beams * 0.033 + 0.004 + i * 0.066; ctx.beginPath(); ctx.rect(fx(0.0), fy(y0), 2.4 * u, fy(y0 + 0.058) - fy(y0)); ctx.fill(); ctx.stroke(); }

    // Weather over the turf: rain streaks, wind lines, a warm or cold tint
    const wx = F.wx || 'clear';
    if (wx !== 'clear') {
      const tick = Math.floor((M.tick || 0) + (M.frac || 0) * 3), rr = PB.rng((F.seed || 1) + tick * 7919);
      if (wx === 'hot' || wx === 'cold') { ctx.fillStyle = wx === 'hot' ? 'rgba(255,150,40,.16)' : 'rgba(150,200,255,.22)'; ctx.fillRect(ox - m / 2, oy - m / 2, pw + m, ph + m); }
      if (wx === 'rain') { ctx.fillStyle = 'rgba(40,60,80,.18)'; ctx.fillRect(ox - m / 2, oy - m / 2, pw + m, ph + m); ctx.strokeStyle = 'rgba(210,230,255,.55)'; ctx.lineWidth = 1.2; ctx.beginPath(); for (let i = 0; i < 46; i++) { const x = ox + rr() * pw, y = oy + rr() * ph; ctx.moveTo(x, y); ctx.lineTo(x - 2.2 * u, y + 5 * u); } ctx.stroke(); }
      if (wx === 'wind') { ctx.strokeStyle = 'rgba(255,255,255,.4)'; ctx.lineWidth = 1.5; ctx.beginPath(); for (let i = 0; i < 12; i++) { const x = ox + rr() * pw * 0.8, y = oy + rr() * ph, w = (6 + rr() * 10) * u; ctx.moveTo(x, y); ctx.quadraticCurveTo(x + w / 2, y - 1.4 * u, x + w, y); } ctx.stroke(); }
      if (wx === 'cold') { ctx.fillStyle = 'rgba(255,255,255,.8)'; for (let i = 0; i < 30; i++) { ctx.beginPath(); ctx.arc(ox + rr() * pw, oy + rr() * ph, 0.7 * u, 0, 7); ctx.fill(); } }
    }

    const setup = M.phase === 'coach' && M.pre, P = setup ? M.pre : M.m.points[M.pt], L = P.frames.length, t0 = setup ? 0 : Math.min(M.tick, L - 1), t1 = setup ? 0 : Math.min(M.tick + 1, L - 1), f = M.phase === 'play' ? M.frac : 0;
    M.geo = { ox, oy, pw, ph };
    const A = P.frames[t0], B = P.frames[t1];
    const pos = i => [A.pos[i][0] + (B.pos[i][0] - A.pos[i][0]) * f, A.pos[i][1] + (B.pos[i][1] - A.pos[i][1]) * f];

    M.splats.forEach(s => blob(ctx, fx(s.x), fy(s.y), 5.5 * u, s.seed, s.c));
    // A flag game: each base is a ring on the turf in its team's colour.
    const FG = flagOf(P);
    if (FG) FG.base.forEach((b, tm) => { const col = tm === 0 ? S.color : themColor(); ctx.strokeStyle = '#14171a'; ctx.lineWidth = 4; ctx.beginPath(); ctx.arc(fx(b.x), fy(b.y), 4.4 * u, 0, 7); ctx.stroke();
      ctx.strokeStyle = col; ctx.lineWidth = 2.2; ctx.setLineDash([5, 3]); ctx.beginPath(); ctx.arc(fx(b.x), fy(b.y), 4.4 * u, 0, 7); ctx.stroke(); ctx.setLineDash([]); });
    // Setting the break: rings on the bunkers he can take, and a line from each player to where he will run.
    if (setup) {
      P.bk.forEach(q => { if (!q.id || q.id === q.id.toUpperCase()) return; ctx.strokeStyle = 'rgba(255,225,77,.95)'; ctx.lineWidth = 2; ctx.setLineDash([4, 3]); ctx.beginPath(); ctx.arc(fx(q.x), fy(q.y), 5 * u, 0, 7); ctx.stroke(); ctx.setLineDash([]); });
      P.tgt.forEach((tg, i) => { const a0 = P.frames[0].pos[i], on = i === M.openWho;
        ctx.strokeStyle = on ? '#fff' : 'rgba(255,255,255,.55)'; ctx.lineWidth = on ? 3 : 1.5; ctx.setLineDash(on ? [] : [5, 4]); ctx.beginPath(); ctx.moveTo(fx(a0[0]), fy(a0[1])); ctx.lineTo(fx(tg[0]), fy(tg[1])); ctx.stroke(); ctx.setLineDash([]);
        ctx.fillStyle = S.color; ctx.strokeStyle = '#fff'; ctx.lineWidth = on ? 3 : 1.5; ctx.beginPath(); ctx.arc(fx(tg[0]), fy(tg[1]), 2.6 * u, 0, 7); ctx.fill(); ctx.stroke();
        ctx.fillStyle = '#fff'; ctx.font = `700 ${2.8 * u}px "Barlow Condensed", Arial Narrow, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(M.names[i].charAt(0), fx(tg[0]), fy(tg[1]) + 0.5); });
    }

    // Paint in the air. Bunkers are solid in the match itself: a player only shoots at someone he has a clear line
    // to, leaning out of his bunker if he has to. Paint thrown at a hidden player, and any miss, splats on the
    // first bunker in its way.
    if (M.phase === 'play' && t1 > t0) (P.byTick[t1] || []).forEach(s => {
      const a = pos(s.from), b = pos(s.to), col = s.from < M.n ? S.color : themColor();
      let bx = b[0] + (s.p || 0), by = b[1];
      if (!s.hit && !s.blk) { const ang = ((s.from * 7 + s.to * 3 + t1 * 13) % 10) / 10 * Math.PI * 2; bx += Math.cos(ang) * 0.07; by += Math.sin(ang) * 0.07; bx = a[0] + (s.o || 0) + (bx - a[0] - (s.o || 0)) * 1.2; by = a[1] + (by - a[1]) * 1.2; }
      const ax = fx(a[0] + (s.o || 0)), ay = fy(a[1]), ex = fx(bx), ey = fy(by), dx = ex - ax, dy = ey - ay, len2 = dx * dx + dy * dy || 1;
      ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = 0.6;
      let stop = 1;
      if (!s.hit) bks.forEach(k => {
        const tt = ((k[0] - ax) * dx + (k[1] - ay) * dy) / len2; if (tt <= 0 || tt >= stop) return;
        const cx = ax + dx * tt, cy = ay + dy * tt, d2 = (cx - k[0]) * (cx - k[0]) + (cy - k[1]) * (cy - k[1]);
        if (d2 < k[2] * k[2]) stop = Math.max(0.05, tt - Math.sqrt(k[2] * k[2] - d2) / Math.sqrt(len2));
      });
      if (f >= stop && stop < 1) { blob(ctx, ax + dx * stop, ay + dy * stop, 3.2 * u, s.from * 31 + s.to * 7 + t1, col); return; }
      ctx.fillStyle = col; [0, 0.09, 0.18].forEach((lag, n) => { const ff = f - lag; if (ff <= 0 || ff >= stop) return; ctx.beginPath(); ctx.arc(ax + dx * ff, ay + dy * ff, (0.75 - n * 0.13) * u, 0, 7); ctx.fill(); ctx.stroke(); });
    });

    // Players, seen from above: shoulders in the team colour, a masked head, and a marker held out in front.
    // He faces whoever he is shooting at, leans out of his bunker to take the shot, pumps his legs when he runs,
    // and puts his hands up when he is out.
    const shotBy = {}; if (M.phase === 'play' && t1 > t0) (P.byTick[t1] || []).forEach(s => { if (!shotBy[s.from] || s.hit) shotBy[s.from] = s; });
    const kit2 = PB.kitOf(S).c2;                   // your uniform's second colour trims your players' shoulders
    const person = (px, py, ang, col, o) => {
      const r = 2.8 * u; ctx.save(); ctx.translate(px, py); ctx.rotate(ang); ctx.lineJoin = 'round'; ctx.lineCap = 'round';
      ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.ellipse(0.5 * u, 0.8 * u, r * 1.05, r * 0.8, 0, 0, 7); ctx.fill();
      ctx.strokeStyle = '#14171a'; ctx.lineWidth = 1.5;
      if (o.run) { const k = Math.sin(o.run) * r * 0.55; ctx.fillStyle = '#23282d'; [[-0.38, k], [0.38, -k]].forEach(([sx, sy]) => { ctx.beginPath(); ctx.ellipse(sx * r, sy - r * 0.1, r * 0.3, r * 0.5, 0, 0, 7); ctx.fill(); ctx.stroke(); }); }
      if (o.out) {   // hands up
        ctx.strokeStyle = '#14171a'; ctx.lineWidth = r * 0.5; ctx.beginPath(); ctx.moveTo(-r * 0.8, 0); ctx.lineTo(-r * 1.5, -r * 0.5); ctx.moveTo(r * 0.8, 0); ctx.lineTo(r * 1.5, -r * 0.5); ctx.stroke();
        ctx.strokeStyle = col; ctx.lineWidth = r * 0.32; ctx.beginPath(); ctx.moveTo(-r * 0.8, 0); ctx.lineTo(-r * 1.5, -r * 0.5); ctx.moveTo(r * 0.8, 0); ctx.lineTo(r * 1.5, -r * 0.5); ctx.stroke();
        ctx.strokeStyle = '#14171a'; ctx.lineWidth = 1.5;
      } else {       // marker out in front, held with both hands
        ctx.strokeStyle = '#14171a'; ctx.lineWidth = r * 0.46; ctx.beginPath(); ctx.moveTo(r * 0.25, -r * 0.3); ctx.lineTo(r * 0.25, -r * 1.75); ctx.stroke();
        ctx.strokeStyle = '#c9ced3'; ctx.lineWidth = r * 0.22; ctx.beginPath(); ctx.moveTo(r * 0.25, -r * 0.7); ctx.lineTo(r * 0.25, -r * 1.7); ctx.stroke();
        ctx.strokeStyle = '#14171a'; ctx.lineWidth = 1.5; ctx.fillStyle = '#23282d'; ctx.beginPath(); ctx.arc(r * 0.25, -r * 0.95, r * 0.26, 0, 7); ctx.fill();   // hopper
        ctx.strokeStyle = col; ctx.lineWidth = r * 0.34; ctx.beginPath(); ctx.moveTo(-r * 0.7, -r * 0.05); ctx.lineTo(r * 0.15, -r * 0.8); ctx.moveTo(r * 0.75, -r * 0.05); ctx.lineTo(r * 0.3, -r * 0.55); ctx.stroke();
        ctx.strokeStyle = '#14171a'; ctx.lineWidth = 1.5;
      }
      ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(0, 0, r, r * 0.62, 0, 0, 7); ctx.fill(); ctx.stroke();                     // shoulders
      ctx.strokeStyle = o.ring || 'rgba(255,255,255,.75)'; ctx.lineWidth = o.ring ? 1.6 : 1; ctx.beginPath(); ctx.ellipse(0, 0, r * 0.84, r * 0.46, 0, 0, 7); ctx.stroke();
      ctx.strokeStyle = '#14171a'; ctx.lineWidth = 1.5;
      ctx.fillStyle = '#23282d'; ctx.beginPath(); ctx.arc(0, -r * 0.08, r * 0.5, 0, 7); ctx.fill(); ctx.stroke();                     // mask and head
      ctx.fillStyle = '#9fd6ff'; ctx.beginPath(); ctx.ellipse(0, -r * 0.34, r * 0.34, r * 0.16, 0, 0, 7); ctx.fill();                 // lens, facing forward
      ctx.restore();
    };
    for (let i = 0; i < M.n * 2; i++) {
      const p = pos(i), out = !A.alive[i] || (!B.alive[i] && f > 0.85), mine = i < M.n, r = 3.1 * u, sh = out ? null : shotBy[i];
      const moved = Math.hypot(B.pos[i][0] - A.pos[i][0], B.pos[i][1] - A.pos[i][1]) > 0.004 && M.phase === 'play';
      // Lean out to the side he shoots from, and back in again, over the tick.
      const meY = !out && P.you === i && P.X ? P.X.ps[i] : null;
      let lean = sh && sh.o ? sh.o * Math.sin(Math.PI * f) : 0;
      if (meY) { const tg = meY.moving ? 0 : PB.spots(meY, P.X.bk)[0]; M.youLean = (M.youLean || 0) + (tg - (M.youLean || 0)) * 0.25; lean = M.youLean; }
      const px = fx(p[0] + lean), py = fy(p[1]);
      let ang = mine ? 0 : Math.PI;                                          // facing the far end
      if (sh) { const q = pos(sh.to); ang = Math.atan2(fx(q[0] + (sh.p || 0)) - px, -(fy(q[1]) - py)); }
      else if (moved && !out) ang = Math.atan2(fx(B.pos[i][0]) - fx(A.pos[i][0]), -(fy(B.pos[i][1]) - fy(A.pos[i][1])));
      // Turn smoothly toward where he is looking, never snap.
      M.face = M.face || []; if (M.face[i] == null || M.phase !== 'play') M.face[i] = ang;
      { let dA = ang - M.face[i]; while (dA > Math.PI) dA -= 2 * Math.PI; while (dA < -Math.PI) dA += 2 * Math.PI; M.face[i] += dA * 0.14; ang = M.face[i]; }
      if (meY) {   // you: a white ring under him, a line to where he is running, a ring on the man he is shooting at
        ctx.strokeStyle = '#fff'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(px, py, 4.6 * u, 0, 7); ctx.stroke();
        if (meY.moving) { ctx.setLineDash([5, 4]); ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(px, py); ctx.lineTo(fx(meY.tx), fy(meY.ty)); ctx.stroke(); ctx.setLineDash([]); ctx.beginPath(); ctx.arc(fx(meY.tx), fy(meY.ty), 2.2 * u, 0, 7); ctx.stroke(); }
        // Opponents he has a line on from where he sits get a dashed ring: those are the ones worth tapping.
        if (!meY.moving) P.X.ps.forEach((g, gi) => { if (g.team !== 1 || !g.alive || gi === meY.aim || !A.alive[gi]) return; const k = meY.aim; meY.aim = gi; const sd = PB.youSide(P.X, i); meY.aim = k; if (!sd) return;
          const q = pos(gi); ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.lineWidth = 2; ctx.setLineDash([4, 4]); ctx.beginPath(); ctx.arc(fx(q[0]), fy(q[1]), 5 * u, 0, 7); ctx.stroke(); ctx.setLineDash([]); });
        if (meY.aim != null && A.alive[meY.aim]) { const q = pos(meY.aim); ctx.strokeStyle = '#ffe14d'; ctx.lineWidth = 2.5; ctx.beginPath(); ctx.arc(fx(q[0]), fy(q[1]), 5 * u, 0, 7); ctx.stroke(); ctx.beginPath(); ctx.moveTo(fx(q[0]) - 7 * u, fy(q[1])); ctx.lineTo(fx(q[0]) - 3.4 * u, fy(q[1])); ctx.moveTo(fx(q[0]) + 3.4 * u, fy(q[1])); ctx.lineTo(fx(q[0]) + 7 * u, fy(q[1])); ctx.stroke(); }
      }
      ctx.globalAlpha = out ? 0.6 : 1;
      person(px, py, ang, out ? '#8b9196' : (mine ? S.color : themColor()), { out, run: moved && !out ? (M.tick + f) * 5 + i + 0.01 : 0, ring: mine && !out ? kit2 : '' });
      ctx.globalAlpha = 1;
      ctx.font = `700 ${2.9 * u}px "Barlow Condensed", Arial Narrow, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = mine ? 'top' : 'bottom';
      const label = out ? M.names[i] + ' · out' : meY ? (meY.moving ? 'YOU · running' : meY.reload > 0 ? 'YOU · reloading' : meY.balls === 0 ? 'YOU · empty' : meY.out ? 'YOU · out' : 'YOU · tucked') : M.names[i], ly = mine ? py + r + 3 : py - r - 3, tw = ctx.measureText(label).width;
      ctx.fillStyle = 'rgba(20,23,26,.55)'; ctx.fillRect(px - tw / 2 - 3, mine ? ly - 1 : ly - 3.2 * u, tw + 6, 3.4 * u);
      ctx.fillStyle = out ? 'rgba(255,255,255,.6)' : '#fff'; ctx.fillText(label, px, ly);
      if (meY && meY.balls != null) {   // paint left in the hopper, as dots under his name
        const n = PB.YOU.hopper, d = 1.5 * u, gap = 0.7 * u, w = n * d + (n - 1) * gap, y0 = ly + 3.6 * u;
        for (let k = 0; k < n; k++) { ctx.beginPath(); ctx.arc(px - w / 2 + d / 2 + k * (d + gap), y0, d / 2, 0, 7); ctx.fillStyle = k < meY.balls ? '#fff' : 'rgba(255,255,255,.25)'; ctx.fill(); }
      }

      // He has left his bunker to run a man down.
      const mv = !out && M.phase === 'play' && ((P.X && P.X.moves) || P.moves || []).find(v => v.who === i && M.tick >= v.t - 1 && M.tick < v.t + 5);
      if (mv) { ctx.font = `400 ${3.1 * u}px Bungee, Arial Black, sans-serif`; ctx.textBaseline = mine ? 'bottom' : 'top'; ctx.lineWidth = 3; ctx.strokeStyle = '#14171a'; ctx.fillStyle = '#f2b705';
        const my = mine ? py - r - 4 : py + r + 4; ctx.strokeText('PUSH!', px, my); ctx.fillText('PUSH!', px, my); }
    }

    // The flags: a pole and a pennant, standing at a base, lying where it fell, or over the shoulder of whoever has it.
    if (FG && A.fl) A.fl.forEach((a, fi) => { const b = (B.fl || A.fl)[fi], held = b[2] >= 0 && a[2] === b[2], jump = Math.hypot(b[0] - a[0], b[1] - a[1]) > 0.2 && !held;
      const x = fx(jump ? (f < 0.5 ? a[0] : b[0]) : a[0] + (b[0] - a[0]) * f) + (held ? 2.2 * u : 0), y = fy(jump ? (f < 0.5 ? a[1] : b[1]) : a[1] + (b[1] - a[1]) * f);
      const col = FG.mode === 'ctf2' ? (fi === 0 ? S.color : themColor()) : '#fff', h = 8.5 * u;   // the centre flag is white: gold would vanish among the bunkers
      ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = '#14171a'; ctx.lineWidth = 2.6; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h); ctx.stroke();
      ctx.strokeStyle = '#fff'; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x, y - h); ctx.stroke();
      ctx.fillStyle = col; ctx.strokeStyle = '#14171a'; ctx.lineWidth = 1.5; ctx.beginPath(); ctx.moveTo(x, y - h); ctx.lineTo(x + 5.6 * u, y - h + 1.9 * u); ctx.lineTo(x, y - h + 3.8 * u); ctx.closePath(); ctx.fill(); ctx.stroke(); });

    if (M.banner) {
      ctx.fillStyle = 'rgba(20,23,26,.72)'; ctx.fillRect(0, H / 2 - 9 * u, W, 18 * u);
      ctx.fillStyle = '#fff'; ctx.font = `400 ${8.5 * u}px Bungee, Arial Black, sans-serif`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillText(M.banner.toUpperCase(), W / 2, H / 2 + 2);
    }
  }
  const refit = () => { if (match) draw(); cx3Mount(); mk3Mount(); };
  const turned = () => { refit(); setTimeout(refit, 150); setTimeout(refit, 500); };   // a phone that has just been turned reports its old size for a moment
  window.addEventListener('resize', turned); window.addEventListener('orientationchange', turned);
  window.__match = () => match;   // read-only, for the automated checks
  document.addEventListener('pointerdown', e => {
    const c = e.target && e.target.id === 'field' ? e.target : null; if (!c || !match || match.phase !== 'play' || !match.geo) return;
    const r = c.getBoundingClientRect(), g = match.geo; youTap((e.clientX - r.left - g.ox) / g.pw, (e.clientY - r.top - g.oy) / g.ph);
  });
  document.addEventListener('click', e => {
    const c = e.target && e.target.id === 'field' ? e.target : null; if (!c || !match || match.phase !== 'coach' || !match.geo) return;
    const r = c.getBoundingClientRect(), g = match.geo; coachTap((e.clientX - r.left - g.ox) / g.pw, (e.clientY - r.top - g.oy) / g.ph);
  });

  /* ---------- Boot ---------- */
  function start(d) {
    S = (d && d.S && d.S.v === 1) ? migrate(d.S) : load();
    if (S) { const was = JSON.stringify(S.players.map(x => x.name)); uniqueNames(S.players, []); uniqueNames(S.market, S.players); if (S.lg && S.lg.try) uniqueNames(S.lg.try, S.players.concat(S.market || [])); if (was !== JSON.stringify(S.players.map(x => x.name))) saveLocal(); }   // two players with one name (seen 12/28): the later one gets a new name, same look
    baselineAch();
    if (S && S.tut === false && !S.ob) ui.tour = 0;      // a new team that has not finished the tour picks it up again
    if (d && d.tab) tab = d.tab;
    render();
    // A device that has never had the game: the link was the tap, so match 1 starts. Anyone signed in, signing in, or back after
    // starting over sees the Play button instead.
    const A = window.PBAuth;
    if (!S && OPENING && fresh && !(A && A.enabled && (A.user() || A.handoffPending() || A.lost())) && !/access_token|handoff=|error=/.test(location.hash + location.search)) { const b = document.querySelector('[data-act=start]'); if (b && !b.disabled) b.click(); }
  }
  // The folded-away players stay open or shut across redraws.
  try { document.addEventListener('toggle', e => { if (e.target && e.target.classList && e.target.classList.contains('restrows')) ui.prepOpen = e.target.open; else if (e.target && e.target.classList && e.target.classList.contains('fa') && e.target.isConnected) (ui.shut = ui.shut || {})[e.target.dataset.id] = !e.target.open; }, true); } catch (e) { /* ignore */ }
  // Crossing the computer width (a window dragged wider or narrower) redraws the page in the other layout.
  try { const mq = window.matchMedia && window.matchMedia('(min-width:1000px)'); if (mq && mq.addEventListener) mq.addEventListener('change', () => { if (!match) render(); }); } catch (e) { /* ignore */ }
  const hot = window.claude && window.claude.hot;
  if (hot && hot.snapshot) hot.snapshot(() => ({ S, tab }));
  if (hot && hot.ready) hot.ready(start); else start((hot && hot.data) || {});
  try { if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {}); } catch (e) { /* ignore */ }
  // Start-up sign-in steps. If this page is the browser window that Google sign-in opened from the Home Screen app,
  // it has just passed the sign-in to the app: say so and stop there. If this is the app waiting for one, collect it.
  if (window.PBAuth && window.PBAuth.enabled && window.PBAuth.onChange) window.PBAuth.onChange(now => {
    if (now && !match) { cloud.state = 'checking'; cloud.remote = null; cloud.failed = false; render(); cloudInit(); }   // a different account, or signed in from another tab: check that account's team
    else { cloud.state = 'off'; cloud.remote = null; if (!match) render(); }                                            // signed out, or mid-match: this device only until the next start, so nothing is written into the wrong account
  });
  if (window.PBAuth && window.PBAuth.enabled) window.PBAuth.finishRedirect().catch(e => { acct.err = window.PBAuth.friendly(e); }).then(r => {
    if (r && r.handed) { ui.handed = true; render(); return; }
    cloudInit();
    if (window.PBAuth.handoffPending()) window.PBAuth.pollHandoff(() => location.reload());
  });
  else cloudInit();
})();
