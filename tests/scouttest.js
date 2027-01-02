// The scout only suggests tournaments that can really be entered, and the button enters them (his report 1/1/27: "I click on it and nothing happens").
const fs=require('fs');let h=fs.readFileSync('lgtest.js','utf8');h=h.slice(0,h.indexOf("const S=()=>"));
eval(h+`
const S=()=>JSON.parse(g.w.localStorage.getItem(K));const reboot=st=>{store[K]=JSON.stringify(st);g=boot()};
const tips=()=>{for(let i=0;i<10;i++)['[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=tour-skip]','[data-act=news-ok]','[data-act=pop-ok]'].forEach(s=>{const t=g.d.querySelector(s);if(t)t.click()})};
const base=mod=>{const s=S();['ob','obn','obPick','obLost'].forEach(k=>delete s[k]);Object.assign(s,{open:0,tut:true,tour:null,wins:80,losses:20,trophies:[2,2,2,1,1,1],steps:{town:1,tri:1,gate:1,border:1,coast:1,conti:1,champs:1},unlocked:5,cash:500000,fans:3000,week:30,day:6,skipIdea:null});s.players.forEach(p=>{p.spd=p.acc=p.sta=90;p.health=100;delete p.inj});s.hired=Object.assign(s.hired||{},{scout:3});s.staff=Object.assign(s.staff||{},{scout:3});mod(s);reboot(s);tips()};
const scout=()=>g.w.PB.staffMeeting(S()).find(a=>a.role==='Scout'),acts=a=>(a.opts||[a]).filter(o=>o.act&&o.act.type==='enter').map(o=>o.act.tier);
if(!S().lg){base(()=>{})}
[1,3,6,9,12].forEach(wk=>{base(s=>{s.lg.wk=wk;s.lg.div=4;s.lg.invite=null;s.lg.res=[];});const a=scout();if(!a)return;const t=acts(a);ok(t.every(i=>!g.w.PB.enterWhy(i)),'week '+wk+', no invite: '+(t.length?'suggests only what is open ('+t.join()+')':a.text.slice(0,70)));ok(!t.includes(5),'  and never the World Cup')});
base(s=>{s.lg.wk=12;s.lg.div=4;s.lg.invite=5;s.lg.champ=0;s.lg.res=[];});
{const a=scout(),t=acts(a);ok(t.includes(5),'finals week with an invite: the World Cup is suggested');g.click('[data-tab=hq]');tips();g.click('[data-act=room][data-k=office]');tips();
 for(let i=0;i<14&&![...g.d.querySelectorAll('.office button')].some(b=>/Enter the World Cup/.test(b.textContent));i++){const n=g.d.querySelector('[data-act=idea-next]');if(n)n.click()}
 const b=[...g.d.querySelectorAll('.office button')].find(b=>/Enter the World Cup/.test(b.textContent));ok(b,'the office has the button');b.click();ok(S().tour&&S().tour.tier===5,'and one tap enters the World Cup')}
ok(g.errs.length===0,'no page errors '+g.errs.join('|'));
`);
