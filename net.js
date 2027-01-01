/* Live PvP: carrying small messages between two devices. Two ways, same interface:
     supabase  Supabase Realtime "broadcast" on the project the game already uses. Nothing is stored; no table is touched;
               no sign-in is needed, so a dropped sign-in cannot stop a match. The key is the public one from cloud.js.
     local     two windows of the same browser, no internet (add &via=local). For trying it out.
   Only numbers travel: where the players are, which way they face, and the number of a ready-made line (quick.js).
   No names, no text, nothing typed.
   Cost (checked 12/30/2026): a message counts once sent and once received. Free plan: 2 million a month and 100 a second.
   At 10 a second each way one match uses about 40 a second: about 14 hours of play a month, two matches at a time. */
const HOST = 'wss://drvzwixwoneqbtiozfmt.supabase.co', KEY = 'sb_publishable_gBJ5LzSMCS-PNMijI7Pgsg_7eAxKcr_';
export const RATE = 10;

// The private link's code: 12 letters and digits, picked at random by the browser (about 60 bits: nobody guesses it).
const ABC = 'abcdefghjkmnpqrstuvwxyz23456789';
export const newCode = () => Array.from(crypto.getRandomValues(new Uint32Array(12)), v => ABC[v % ABC.length]).join('');
export const goodCode = c => /^[a-z2-9]{12}$/.test(String(c || ''));

// open(code, { via, onMessage(data), onState('on' | 'off' | 'refused') }) gives { send(data), close() }
export function open(code, o) { return o.via === 'local' ? local(code, o) : supabase(code, o); }

function local(code, o) {
  const c = new BroadcastChannel('paintball-pvp-' + code); c.onmessage = e => o.onMessage(e.data);
  setTimeout(() => o.onState('on'), 0);
  return { send: d => c.postMessage(d), close: () => c.close() };
}

function supabase(code, o) {
  const topic = 'realtime:pvp-' + code, url = (o.host || HOST) + '/realtime/v1/websocket?apikey=' + KEY + '&vsn=1.0.0';
  let ws = null, up = false, ref = 0, beat = 0, again = 0, wait = 500, shut = false;
  const put = (t, event, payload) => { if (ws && ws.readyState === 1) ws.send(JSON.stringify({ topic: t, event, payload, ref: String(++ref), join_ref: '1' })); };
  const drop = () => { clearInterval(beat); if (up) o.onState('off'); up = false; if (shut) return; clearTimeout(again); again = setTimeout(dial, wait); wait = Math.min(8000, wait * 2); };   // try again, a little later each time
  function dial() {
    if (shut) return;
    const s = ws = new WebSocket(url);
    s.onopen = () => { put(topic, 'phx_join', { config: { private: false, broadcast: { self: false, ack: false }, presence: { enabled: false }, postgres_changes: [] } }); beat = setInterval(() => put('phoenix', 'heartbeat', {}), 20000); };
    s.onmessage = e => {
      if (s !== ws) return;
      let m; try { m = JSON.parse(e.data); } catch (er) { return; }
      if (!m || m.topic !== topic) return;
      if (m.event === 'broadcast') { if (m.payload && m.payload.event === 'm') o.onMessage(m.payload.payload); }
      else if (m.event === 'phx_reply' && !up && m.payload) { if (m.payload.status === 'ok') { up = true; wait = 500; o.onState('on'); } else { o.onState('refused'); s.close(); } }
      else if (m.event === 'phx_error' || m.event === 'phx_close') s.close();
    };
    s.onclose = () => { if (s === ws) { ws = null; drop(); } };
    s.onerror = () => { /* onclose follows */ };
  }
  dial();
  return { send: d => { if (up) put(topic, 'broadcast', { type: 'broadcast', event: 'm', payload: d }); }, close: () => { shut = true; clearTimeout(again); clearInterval(beat); if (ws) ws.close(); } };
}
