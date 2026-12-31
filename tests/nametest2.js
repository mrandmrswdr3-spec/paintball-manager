// Names are one of a kind, and a player can be renamed and given a new look from his card.
const fs=require('fs');let h=fs.readFileSync('lgtest.js','utf8');h=h.slice(0,h.indexOf("const S=()=>"));
eval(h+`
const S=()=>JSON.parse(g.w.localStorage.getItem(K));const reboot=st=>{store[K]=JSON.stringify(st);g=boot()};
const tips=()=>{for(let i=0;i<8;i++)['[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=tour-skip]','[data-act=news-ok]','[data-act=pop-ok]'].forEach(s=>{const t=g.d.querySelector(s);if(t)t.click()})};
let st=S();st.players[1].name=st.players[0].name;st.market[0].name=st.players[2].name;const fig0=null;reboot(st);tips();
let s=S();const names=s.players.concat(s.market).map(p=>p.name.toLowerCase());
ok(new Set(names).size===names.length,'a saved team with two players of one name, and a recruit sharing one, comes back with every name different');
ok(s.players[0].name===st.players[0].name&&s.players[1].name!==st.players[0].name&&!!s.players[1].look,'the first keeps his name; the second gets a new one and keeps the look he had');
const pid=s.players[0].id;g.click('[data-tab=team]');tips();g.click('[data-tab=hq]');tips();g.click('[data-act=open-player][data-id="'+pid+'"]');tips();
g.click('[data-act=look-open]');ok(g.has('#lookcard')&&g.has('#p-name'),'his card has a name and look editor');
const before=g.d.querySelector('#lookcard svg').outerHTML;
g.d.querySelector('#p-name').value=s.players[2].name;g.click('[data-act=look-name]');ok(/already has that name/.test(g.text())&&S().players[0].name===s.players[0].name,'a name someone else has is refused');
g.d.querySelector('#p-name').value='x';g.click('[data-act=look-name]');ok(/at least two letters/.test(g.text()),'so is a one-letter name');
g.d.querySelector('#p-name').value='Casey R';g.click('[data-act=look-name]');
ok(S().players[0].name==='Casey R'&&g.d.querySelector('#lookcard svg').outerHTML===before,'a new name is saved, and renaming does not change how he looks');
const L0=S().players[0].look;g.click('[data-act=look-set][data-k=sk][data-i="'+((L0.sk+1)%6)+'"]');g.click('[data-act=look-set][data-k=hc][data-i="'+((L0.hc+1)%7)+'"]');g.click('[data-act=look-set][data-k=st][data-i="'+((L0.st+1)%5)+'"]');
const L1=S().players[0].look;ok(L1.sk!==L0.sk&&L1.hc!==L0.hc&&L1.st!==L0.st&&g.d.querySelector('#lookcard svg').outerHTML!==before,'skin, hair colour and cut can each be changed, and the picture follows');
reboot(S());tips();ok(S().players[0].name==='Casey R'&&S().players[0].look.sk===L1.sk,'both are still there after a restart');
ok(g.errs.length===0,'no page errors '+g.errs.join('|'));
`);
