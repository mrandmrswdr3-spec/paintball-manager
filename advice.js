/* Staff meeting: each hired staff member looks at the team and brings an idea, often as two or three choices.
   Pure logic, no screen code: PB.staffMeeting(S) returns [{role, who, text, label?, act?, opts?: [{text, label, act}]}] for a saved game S.
   `act` describes what the button does; the screen code carries it out. Same state in, same advice out. */
(function (root) {
  'use strict';
  const PB = root.PB || (typeof require !== 'undefined' ? require('./engine.js') : null);
  const first = n => String(n).split(' ')[0];
  const money = n => '$' + Math.round(n).toLocaleString('en-US');
  const LONG = { spd: 'Speed', acc: 'Accuracy', sta: 'Stamina' };
  const KEY_STAT = { F: 'spd', M: 'sta', B: 'acc' };
  const byId = (S, id) => S.players.find(p => p.id === id);
  const mkOf = (S, p) => S.markers.find(m => m.pid === p.id) || null;
  const eff = (S, p, role, mk) => PB.effective(p, role, S.gear, mk === undefined ? mkOf(S, p) : mk, S.staff.tech);
  const score = st => (st.spd + st.acc + st.sta) / 3 + (st.fp || 0) * 1.5;
  const disc = S => S.sponsors.reduce((a, id) => a + ((PB.SPONSORS.find(x => x.id === id) || {}).disc || 0), 0);
  const price = (S, it) => PB.priceFor(it, S.staff.tech, disc(S));
  const prepping = S => !S.tour && S.day <= PB.PREP_DAYS;
  const benefit = sp => sp.pay ? money(sp.pay) + ' every week' : Math.round(sp.disc * 100) + '% off markers and parts';
  const worth = sp => sp.pay || sp.disc * 10000;
  PB.wageFor = (S, lv) => lv > 0 ? Math.round(PB.workPay(S.unlocked) * PB.staffWage(lv) / 10) * 10 : 0;
  PB.feeFor = (S, i) => Math.round(PB.TIERS[i].fee * (1 - 0.1 * PB.eLv(S.staff.mgr)) / 10) * 10;
  PB.teamScore = S => S.lineup.reduce((a, id, i) => a + score(eff(S, byId(S, id), PB.SLOTS[i])), 0) / S.lineup.length;

  // Turn a staff idea into two or three choices. They are not all good ideas: the staff member's own pick is
  // in there, but it is not marked and not always first. Same week, same order.
  function choices(S, out, lead, list) {
    const seen = {}, opts = list.filter(o => o && !seen[o.label + o.text] && (seen[o.label + o.text] = 1)).slice(0, 3);
    if (opts.length < 2) return null;
    const turn = ((S.week || 1) + out.role.length) % opts.length;
    return Object.assign(out, { text: lead, label: opts[0].label, act: opts[0].act, opts: opts.slice(turn).concat(opts.slice(0, turn)) });
  }

  function partEffect(now, next) {
    const b = [], d = k => (next[k] || 0) - (now[k] || 0);
    if (d('acc')) b.push('+' + d('acc') + ' Accuracy');
    if (d('rof')) b.push('+' + d('rof') + '% fire rate');
    if (d('run')) b.push('shoots better on the run');
    if (d('sta')) b.push('+' + d('sta') + ' Stamina');
    const w = Math.round(((now.wt || 0) - (next.wt || 0)) * 10) / 10;
    if (w > 0) b.push(w.toFixed(1) + ' lb lighter'); else if (w < 0) b.push((-w).toFixed(1) + ' lb heavier');
    return b.join(', ') || 'a small edge';
  }

  function coach(S) {
    const lv = S.staff.coach; if (!lv) return null;
    const who = PB.staffTitle('coach', lv), out = { role: 'Coach', who };
    const cur = S.lineup.map((id, i) => score(eff(S, byId(S, id), PB.SLOTS[i])));
    // 1. A bench player who would be clearly better in a starting spot.
    let best = null;
    S.players.forEach(q => {
      if (S.lineup.includes(q.id)) return;
      S.lineup.forEach((id, i) => { const g = score(eff(S, q, PB.SLOTS[i])) - cur[i]; if (g >= 2 && (!best || g > best.g)) best = { g, q, i, outP: byId(S, id) }; });
    });
    if (best) return Object.assign(out, { text: `Put ${best.q.name} at ${PB.SLOT_NAME[PB.SLOTS[best.i]]}. ${first(best.q.name)} rates ${Math.round(cur[best.i] + best.g)} there and ${first(best.outP.name)} rates ${Math.round(cur[best.i])}.`, label: 'Make the change', act: { type: 'slot', id: best.q.id, slot: best.i } });
    // 2. Two starters who would both be better off trading places.
    for (let i = 0; i < S.lineup.length; i++) for (let j = i + 1; j < S.lineup.length; j++) {
      const a = byId(S, S.lineup[i]), b = byId(S, S.lineup[j]);
      const g = score(eff(S, a, PB.SLOTS[j])) + score(eff(S, b, PB.SLOTS[i])) - cur[i] - cur[j];
      if (g >= 2) return Object.assign(out, { text: `${first(a.name)} and ${first(b.name)} are in each other's spots. Swap them: ${first(b.name)} to ${PB.SLOT_NAME[PB.SLOTS[i]]}, ${first(a.name)} to ${PB.SLOT_NAME[PB.SLOTS[j]]}.`, label: 'Swap them', act: { type: 'slot', id: b.id, slot: i } });
    }
    if (!prepping(S)) return Object.assign(out, { text: 'Lineup looks right to me. Practice plan comes at the start of the week.' });
    // 3. The practice plan. A better coach trains what each position needs most.
    const plan = {}, back = {}, lines = [];
    S.players.forEach(p => {
      const sl = S.lineup.indexOf(p.id), h = p.health == null ? 100 : p.health;
      if (sl < 0) { plan[p.id] = h < 40 ? 'rest' : 'work'; back[p.id] = 'work'; return; }
      const key = KEY_STAT[PB.SLOTS[sl]];
      let pick = null;
      ['spd', 'acc', 'sta'].forEach(k => { if (p[k] >= 97 || PB.potK(p, k, S.staff) < 0.34) return; const v = p[k] - (lv >= 2 && k === key ? 6 : 0); if (!pick || v < pick.v) pick = { k, v }; });
      const train = pick ? pick.k : 'work';
      back[p.id] = train;
      const owed = lv >= 2 && S.staff.mgr > 0 && (p.wants || []).includes('rest') && !(p.rested > 0);   // a better coach remembers who asked for a day off
      if (h < 60 || owed) { plan[p.id] = 'rest'; lines.push(`${first(p.name)} takes today off (${h < 60 ? 'health ' + h : 'he asked for a day'})`); return; }
      plan[p.id] = train;
      if (pick) lines.push(`${first(p.name)} trains ${LONG[pick.k]} (${p[pick.k]})`);
    });
    const bench = S.players.length > S.lineup.length ? ' The bench goes to work.' : '';
    const same = S.players.every(p => (S.jobs[p.id] || 'work') === plan[p.id]);
    if (same) return Object.assign(out, { text: `The week is set the way I would run it: ${lines.join(', ')}.${bench}` });
    const all = j => { const o = {}; S.players.forEach(p => { o[p.id] = j; }); return o; };
    const pay = S.players.reduce((a, p) => a + PB.payFor(p, S.unlocked), 0);
    const picked = choices(S, out, 'Three ways to run practice today. Your call.', [
      { text: `${lines.join(', ')}.${bench}`, label: 'Train like this', act: { type: 'jobs', plan, back } },
      { text: `Everyone works a shift. ${money(pay)} today, nobody improves.`, label: 'All work', act: { type: 'jobs', plan: all('work') } },
      { text: `Everyone takes the day off. +${PB.ENERGY.rest} health each, no pay, no training.`, label: 'All rest', act: { type: 'jobs', plan: all('rest') } }
    ]);
    if (picked) return picked;
    return Object.assign(out, { text: `My plan: ${lines.join(', ')}.${bench}`, label: "Use the coach's plan", act: { type: 'jobs', plan, back } });
  }

  // only: just the markers, and just his best idea with its gain and cost. The Gear room asks for that one.
  function tech(S, only) {
    const lv = S.staff.tech; if (!lv) return null;
    const out = { role: 'Gear specialist', who: PB.staffTitle('tech', lv) };
    const starters = S.lineup.map((id, i) => ({ p: byId(S, id), role: PB.SLOTS[i] }));
    // 1. A starter on a rental while a marker sits unused.
    const spare = S.markers.filter(m => !m.pid).sort((a, b) => PB.ITEM[b.model].price - PB.ITEM[a.model].price)[0];
    const bare = starters.find(x => !mkOf(S, x.p));
    if (spare && bare) return Object.assign(out, { text: `${bare.p.name} is shooting a rental while the ${PB.ITEM[spare.model].name} #${spare.id} sits in the gear bag.`, label: 'Hand it over', act: { type: 'givemk', mk: spare.id, pid: bare.p.id } });
    // 2. A better part already paid for and sitting in the bag.
    let fit = null;
    starters.forEach(x => {
      const m = mkOf(S, x.p); if (!m) return;
      PB.PART_SLOTS.forEach(k => PB.CATALOG[k].forEach(it => {
        const gain = it.price - PB.ITEM[m[k]].price;
        if (S.bag[it.id] > 0 && gain > 0 && (!fit || gain > fit.gain)) fit = { gain, m, k, it, p: x.p };
      }));
    });
    if (fit) return Object.assign(out, { text: `There is a ${fit.it.name} sitting in the gear bag. It belongs on ${first(fit.p.name)}'s marker.`, label: 'Fit it', act: { type: 'fit', mk: fit.m.id, k: fit.k, part: fit.it.id } });
    // 3. The best thing to buy with what is left after the next entry fee.
    const budget = S.cash - PB.feeFor(S, S.unlocked), cands = [];
    starters.forEach(x => {
      const m = mkOf(S, x.p); if (!m) return;
      const base = score(eff(S, x.p, x.role, m));
      PB.PART_SLOTS.forEach(k => {
        const now = PB.ITEM[m[k]];
        const next = PB.CATALOG[k].filter(it => it.price > now.price).sort((a, b) => a.price - b.price)[0];
        if (!next) return;
        const gain = score(eff(S, x.p, x.role, Object.assign({}, m, { [k]: next.id }))) - base;
        if (gain > 0) cands.push({ cost: price(S, next), gain, text: `a ${next.name} on ${first(x.p.name)}'s marker: ${partEffect(now, next)}`, label: 'Buy and fit', act: { type: 'fit', mk: m.id, k, part: next.id } });
      });
    });
    if (!only) Object.keys(PB.GEAR).forEach(k => {
      const g = PB.GEAR[k], glv = S.gear[k];
      if (glv >= PB.GEAR_COST.length) return;
      cands.push({ cost: PB.GEAR_COST[glv], gain: PB.GEAR_STEP * starters.length / 3, text: `${g.levels[glv + 1].toLowerCase()}: +${PB.GEAR_STEP} ${LONG[g.stat]} for everyone`, label: 'Buy', act: { type: 'gear', k } });
    });
    if (!cands.length) return Object.assign(out, { text: 'Every marker is fully built and the team gear is maxed. Nothing left for me to ask for.' });
    const afford = cands.filter(c => c.cost <= budget).sort((a, b) => b.gain / b.cost - a.gain / a.cost);
    const can = afford[0];
    if (only) { const c = can || cands.sort((a, b) => a.cost - b.cost)[0]; return Object.assign(out, { text: c.text, cost: c.cost, gain: c.gain, can: !!can, act: c.act, label: c.label }); }
    if (afford.length > 1) {
      const dear = afford.slice().sort((a, b) => b.cost - a.cost)[0], weak = afford[afford.length - 1];
      const opt = c => ({ text: `${money(c.cost)} for ${c.text}.`, label: `${c.label} · ${money(c.cost)}`, act: c.act });
      const picked = choices(S, out, `We have ${money(Math.max(0, budget))} after the entry fee. Here is what I could do with it.`, [opt(can), opt(dear), opt(weak)]);
      if (picked) return picked;
    }
    if (can) return Object.assign(out, { text: `I need ${money(can.cost)} for ${can.text}.`, label: `${can.label} · ${money(can.cost)}`, act: can.act });
    const cheap = cands.sort((a, b) => a.cost - b.cost)[0];
    return Object.assign(out, { text: `Nothing I can do with ${money(Math.max(0, budget))} left after the entry fee. Next on my list: ${money(cheap.cost)} for ${cheap.text}.` });
  }

  function scout(S) {
    const lv = S.staff.scout; if (!lv) return null;
    const out = { role: 'Scout', who: PB.staffTitle('scout', lv) };
    const mine = PB.teamScore(S);
    const chance = i => Math.pow(PB.ratingOdds(mine, PB.TIERS[i].rating), Math.log2(PB.TIERS[i].size));
    let rec = 0;
    for (let i = 0; i <= S.unlocked; i++) if (chance(i) >= 0.2) rec = i;
    const t = PB.TIERS[rec];
    let text = `I would enter the ${t.name}. The field is around ${t.rating}, we are ${Math.round(mine)}, and I make it about ${Math.round(chance(rec) * 100)}% to win the whole thing.`;
    if (rec < S.unlocked) text += ` The ${PB.TIERS[S.unlocked].name} is a long shot at ${Math.round(chance(S.unlocked) * 100)}%.`;
    // A free agent who would start for us, compared marker for marker.
    let tip = null;
    (S.market || []).forEach(q => S.lineup.forEach((id, i) => {
      const role = PB.SLOTS[i], a = score(eff(S, q, role, null)), b = score(eff(S, byId(S, id), role, null));
      if (a - b >= 3 && (!tip || a - b > tip.g)) tip = { g: a - b, q, i, a, b };
    }));
    const tipLine = tip && S.players.length < PB.MAX_ROSTER ? ` Also, free agent ${tip.q.name} would start at ${PB.SLOT_NAME[PB.SLOTS[tip.i]]} for us (${Math.round(tip.a)} against ${Math.round(tip.b)}) for ${money(PB.recruitCost(tip.q))}.` : '';
    // Only what he can really enter today (PB.canEnter, set by the game), and the man he can really sign.
    const can = i => !PB.canEnter || PB.canEnter(i), open = PB.TIERS.map((q, i) => i).filter(can).sort((i, j) => (chance(j) >= 0.2) - (chance(i) >= 0.2) || PB.TIERS[j].prize - PB.TIERS[i].prize), days = i => PB.enterDays ? PB.enterDays(i) : 0, sign = tipLine && S.cash >= PB.recruitCost(tip.q) ? { label: 'Sign ' + tip.q.name + ' · ' + money(PB.recruitCost(tip.q)), act: { type: 'sign', id: tip.q.id } } : null;
    // An invite to a big one (Regional Major and up) is always on the card, second in line, however long a shot it is.
    const withTop = L => { const t = L.filter(i => i >= 3).sort((i, j) => j - i)[0]; return t == null || L.indexOf(t) < 2 ? L : [L[0], t].concat(L.slice(1).filter(i => i !== t)); };
    if (!S.tour && (!prepping(S) || PB.canEnter)) {
      const ev = i => ({ text: `${PB.TIERS[i].name}: about ${Math.round(chance(i) * 100)}% to win it, ${money(PB.TIERS[i].prize)} to the winner, ${money(PB.feeFor(S, i))} to enter.${days(i) ? ' Uses ' + days(i) + ' day' + (days(i) === 1 ? '' : 's') + '.' : ''}`, label: 'Enter the ' + PB.TIERS[i].name, act: { type: 'enter', tier: i } });
      const picked = choices(S, out, `We rate ${Math.round(mine)}. ${PB.canEnter && sign ? 'Here is what I would look at.' : 'Here are the events I would look at.' + tipLine}`, (PB.canEnter ? (sign ? [Object.assign({ text: tipLine.replace(/^ Also, f/, 'F') }, sign)] : []).concat(withTop(open).map(ev)) : [ev(rec), rec < S.unlocked ? ev(S.unlocked) : null, rec > 0 ? ev(rec - 1) : null]).filter(o => o && (o.act.type === 'sign' || S.cash >= PB.feeFor(S, o.act.tier))));
      if (picked) return picked;
      if (PB.canEnter) { const o = open.map(ev)[0]; if (o && !tipLine) return Object.assign(out, o); }
    }
    if (PB.canEnter && tipLine) text = tipLine.replace(/^ Also, f/, 'F'); else if (PB.canEnter && !open.length) text = `We rate ${Math.round(mine)}. Nothing for me to enter today.`;
    if (sign) return Object.assign(out, { text: text + (PB.canEnter ? '' : tipLine) }, sign);
    if (tipLine) return Object.assign(out, { text: PB.canEnter ? text : text + tipLine, label: 'See recruits', act: { type: 'goto', tab: 'team', sub: 'recruits' } });
    return Object.assign(out, { text, label: prepping(S) || (PB.canEnter && !open.length) ? '' : 'Pick a tournament', act: prepping(S) || (PB.canEnter && !open.length) ? null : { type: 'goto', tab: 'events' } });
  }

  function manager(S) {
    const lv = S.staff.mgr; if (!lv) return null;
    const out = { role: 'Team manager', who: PB.staffTitle('mgr', lv) };
    const open = lv - S.sponsors.length;
    const ready = PB.SPONSORS.filter(sp => S.trophies[sp.tier] > 0 && !S.sponsors.includes(sp.id)).sort((a, b) => worth(b) - worth(a));
    if (ready.length > 1 && open > 0) {
      const picked = choices(S, out, `We have one open sponsor slot and ${ready.length} offers on the table.`, ready.slice(0, 3).map(sp => ({ text: `${sp.name}: ${benefit(sp)}.`, label: 'Sign ' + sp.name, act: { type: 'sponsor', id: sp.id } })));
      if (picked) return picked;
    }
    if (ready.length && open > 0) return Object.assign(out, { text: `${ready[0].name} wants in: ${benefit(ready[0])}. We have an open slot.`, label: 'Sign the deal', act: { type: 'sponsor', id: ready[0].id } });
    const signed = S.sponsors.map(id => PB.SPONSORS.find(x => x.id === id)).filter(Boolean).sort((a, b) => worth(a) - worth(b));
    if (ready.length && signed.length && worth(ready[0]) > worth(signed[0])) return Object.assign(out, { text: `I would drop ${signed[0].name} (${benefit(signed[0])}) and sign ${ready[0].name} (${benefit(ready[0])}).`, label: 'Make the switch', act: { type: 'sponsorswap', drop: signed[0].id, add: ready[0].id } });
    const fee = PB.feeFor(S, S.unlocked);
    if (S.cash < fee) return Object.assign(out, { warn: true, text: `We are ${money(fee - S.cash)} short of the ${PB.TIERS[S.unlocked].name} entry fee. Somebody needs to work this week.` });
    const next = PB.SPONSORS.find(sp => !(S.trophies[sp.tier] > 0));
    if (next) return Object.assign(out, { text: `Win the ${PB.TIERS[next.tier].name} and ${next.name} will offer ${benefit(next)}.${open > 0 ? '' : ' I would need a bigger role to sign another sponsor.'}` });
    return Object.assign(out, { text: 'Every sponsor in the sport has made us an offer. The books are in good shape.' });
  }

  function pit(S) {
    const lv = S.staff.pit; if (!lv) return null;
    const mine = PB.FATIGUE - lv, theirs = PB.FATIGUE - Math.min(3, Math.ceil(S.unlocked * 0.6)), t = PB.TIERS[S.unlocked];
    const text = mine <= theirs ? `Between points we lose ${mine} off every stat and ${t.name} teams lose ${theirs}. We are as fresh as anyone there.`
      : `Between points we lose ${mine} off every stat. Teams at the ${t.name} only lose ${theirs}. Their crews are better than ours.`;
    return { role: 'Pit crew', who: PB.staffTitle('pit', lv), text, label: mine <= theirs ? '' : S.cash >= PB.staffCost('pit', lv) ? 'Upgrade the crew · ' + money(PB.staffCost('pit', lv)) : 'See staff', act: mine <= theirs ? null : S.cash >= PB.staffCost('pit', lv) ? { type: 'staffup', k: 'pit' } : { type: 'goto', tab: 'team', sub: 'staff' } };
  }

  // The unhappiest (or most worn out) player says what is bothering him.
  const SAY = { improve: 'I came here to get better. Let me train.', lux: 'Economy again?', play: 'I did not join this team to sit on the bench.', pos: 'Put me where I play best.', win: 'I am tired of losing.', gear: 'I cannot keep up with this marker.', train: 'We do not practice like a real team.', stage: 'I want to play the big events.', rest: 'I need a day off.' };
  function locker(S) {
    const worn = S.players.filter(p => S.lineup.includes(p.id) && p.health != null && p.health < 40 && !(prepping(S) && (S.jobs || {})[p.id] === 'rest')).sort((a, b) => a.health - b.health)[0];
    if (worn) return { role: 'Locker room', who: worn.name, text: `"I am running on empty." ${first(worn.name)} is ${PB.healthLevel(worn.health).name.toLowerCase()} (health ${worn.health}) and plays ${-PB.healthLevel(worn.health).d} points worse. A rest day gives back ${PB.ENERGY.rest}.`, label: prepping(S) ? 'Rest ' + first(worn.name) + ' today' : 'See ' + first(worn.name), act: prepping(S) ? { type: 'rest', id: worn.id } : { type: 'player', id: worn.id } };
    let low = null;
    S.players.forEach(p => {
      if (p.mood == null || p.mood >= 60) return;
      const unmet = (p.wants || []).filter(k => !PB.wantStatus(S, p, k).ok);
      if (unmet.length && (!low || p.mood < low.p.mood)) low = { p, k: unmet[0] };
    });
    if (low) return { role: 'Locker room', who: low.p.name, text: `"${SAY[low.k]}" ${first(low.p.name)} cares about ${PB.WANT_NAME[low.k].toLowerCase()}. His mood is ${low.p.mood} (${PB.moodLevel(low.p.mood).name.toLowerCase()}).`, label: 'See ' + first(low.p.name), act: { type: 'player', id: low.p.id } };
    return null;
  }

  PB.markerPick = S => tech(S, true);
  PB.staffMeeting = function (S) {
    // A staff member only takes a line in the meeting when there is something to do, or a warning worth hearing.
    const items = [locker(S), coach(S), tech(S), scout(S), manager(S), pit(S)].filter(a => a && (a.act || a.warn));
    // Hired but unpaid this week: say so plainly, and let the owner pay the missed wage to bring them back today.
    const under = k => (S.hired && S.hired[k]) || 0;
    ['coach', 'tech', 'scout', 'mgr', 'pit'].filter(k => under(k) > 0 && !S.staff[k]).forEach(k => {
      const w = PB.wageFor(S, under(k)), can = S.cash >= w;
      items.push({ role: PB.STAFF[k].name, who: 'Sitting out', text: `${PB.STAFF[k].levels[under(k) - 1]} is still on the payroll but sat out this week because the wage was missed at the start of the week. ${can ? `Pay ${money(w)} and he is back at work today.` : `It takes ${money(w)} to bring him back, and we have ${money(S.cash)}.`}`, label: can ? 'Pay ' + money(w) : '', act: can ? { type: 'paywage', k } : null, warn: true });
    });
    return items;
  };

  if (typeof module !== 'undefined' && module.exports) module.exports = PB;
})(typeof window !== 'undefined' ? window : globalThis);
