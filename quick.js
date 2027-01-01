/* Quick messages for Play a friend. Six ready-made lines and nothing else: nobody can type. Only the line's number
   (0 to 5) travels, inside the message the two devices already send each other, so no words go over the connection and
   nothing is stored. A number that is not on the list is thrown away. One every three seconds. Either player can hide
   the other's. Keep every line friendly: no teasing, nothing about who or where someone is. */
export const LINES = ['Good game', 'Nice shot', 'Ready?', 'Rematch?', 'One minute', 'Got to go'];
const GAP = 3, REPEAT = 1, KEY = 'paintball-pvp-quiet';

export function quick(secs, live) {
  let id = Math.floor(Math.random() * 1e6), last = null, at = -99, seen = null, hide = false, timer = 0; try { hide = sessionStorage.getItem(KEY) === '1'; } catch (e) { /* shown */ }
  const el = (tag, css, text) => { const e = document.createElement(tag); e.style.cssText = css; if (text) e.textContent = text; return e; }, FONT = '"Bungee","Arial Black",sans-serif';
  const btn = el('button', 'position:fixed;z-index:7;top:max(8px,env(safe-area-inset-top));left:calc(max(8px,env(safe-area-inset-left)) + 48px);width:42px;height:42px;border-radius:10px;border:3px solid #fff;background:rgba(20,23,26,.6);padding:0;display:grid;place-items:center;cursor:pointer');
  btn.type = 'button'; btn.id = 'q-btn'; btn.setAttribute('aria-label', 'Quick messages'); btn.innerHTML = '<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="2.5" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h16v11H11l-5 4v-4H4z"/></svg>';
  const list = el('div', 'position:fixed;z-index:7;top:calc(max(8px,env(safe-area-inset-top)) + 50px);left:max(8px,env(safe-area-inset-left));width:190px;display:grid;gap:5px;background:#f4efe2;border:3px solid #14171a;border-radius:10px;padding:7px'); list.id = 'q-list';
  const row = 'font:700 17px/1 "Barlow Condensed",sans-serif;text-align:left;border:2px solid #14171a;border-radius:8px;background:#fff;color:#14171a;padding:0 10px;height:38px;cursor:pointer';
  const note = el('div', 'position:fixed;z-index:7;left:50%;top:108px;transform:translateX(-50%);background:#f4efe2;color:#14171a;border:3px solid #14171a;border-radius:12px;padding:9px 16px;font:400 16px/1.2 ' + FONT + ';text-align:center;max-width:88vw;pointer-events:none'); note.id = 'q-note'; note.setAttribute('role', 'status');
  const show = on => { list.style.display = on ? 'grid' : 'none'; }, say = t => { note.textContent = t; note.style.display = 'block'; clearTimeout(timer); timer = setTimeout(() => { note.style.display = 'none'; }, 3500); };
  function send(k) { show(false); if (!Number.isInteger(k) || !LINES[k] || !live() || secs() - at < GAP) return false; at = secs(); last = [++id, k]; say('You: ' + LINES[k]); return true; }
  LINES.forEach((t, k) => { const b = el('button', row, (k + 1) + '  ' + t); b.type = 'button'; b.addEventListener('click', () => send(k)); list.append(b); });
  const mute = el('button', row + ';background:#14171a;color:#fff'); mute.type = 'button'; mute.id = 'q-mute'; const label = () => { mute.textContent = hide ? 'Show my friend’s' : 'Hide my friend’s'; }; label();
  const quiet = v => { hide = v; try { sessionStorage.setItem(KEY, v ? '1' : '0'); } catch (e) { /* this match only */ } label(); if (v) note.style.display = 'none'; };
  mute.addEventListener('click', () => { quiet(!hide); show(false); }); list.append(mute);
  btn.addEventListener('click', () => show(list.style.display === 'none')); show(false); note.style.display = 'none'; btn.style.display = 'none'; document.body.append(btn, list, note);
  window.addEventListener('keydown', e => { if (!e.repeat && /^[1-6]$/.test(e.key)) send(+e.key - 1); });
  // the same lines on the last screen, where a good game is said
  const end = el('div', 'display:grid;grid-template-columns:1fr 1fr;gap:8px'); [0, 3].forEach(k => { const b = el('button', '', LINES[k]); b.type = 'button'; b.className = 'btn'; b.addEventListener('click', () => send(k)); end.append(b); }); document.querySelector('#end .box').append(end);
  return {
    send, quiet, say,
    frame() { const d = live() ? 'grid' : 'none'; if (btn.style.display !== d) { btn.style.display = d; if (d === 'none') show(false); } },
    out() { return last && secs() - at < REPEAT ? last : undefined; },       // sent for a second, in case one is lost
    forget() { seen = null; },
    got(q) { if (!Array.isArray(q) || q.length !== 2 || !Number.isInteger(q[0]) || !Number.isInteger(q[1]) || q[1] < 0 || q[1] >= LINES.length || q[0] === seen) return; seen = q[0]; if (!hide) say('Friend: ' + LINES[q[1]]); },
    get shown() { return note.style.display === 'none' ? '' : note.textContent; }
  };
}
