// The trainer's season plan: who runs it, how many spots, limits that rise for good, staying young, rehab first.
const fs=require('fs');let h=fs.readFileSync('lgtest.js','utf8');h=h.slice(0,h.indexOf("const S=()=>"));
eval(h+`
const S=()=>JSON.parse(g.w.localStorage.getItem(K));const reboot=st=>{store[K]=JSON.stringify(st);g=boot()};const PB=g.w.PB;
const tips=()=>{for(let i=0;i<10;i++)['[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=tour-skip]','[data-act=news-ok]','[data-act=pop-ok]'].forEach(s=>{const t=g.d.querySelector(s);if(t)t.click()})};
const open=()=>{tips();g.click('[data-tab=cx]');tips();g.click('[data-act=cx-room][data-k=gym]');tips()};
ok(PB.planNeed(0,1)===7&&PB.planNeed(0,3)===5&&PB.planNeed(0,50)===4&&PB.planNeed(2,3)===9,'weeks for a point: 7 with a new trainer, 5 at level 3, never under 4, two more for each point gained');
ok(Math.abs(PB.planSave(0.3,10)-0.75)<1e-9&&PB.planSave(0.3,0)===0.3&&PB.planSave(0.6,99)===0.9,'staying young: 30% to 75% over ten weeks, never past 90%');
ok(PB.potCeil({pot:{spd:70},up:{spd:2}},'spd',{})===72,'points gained lift the limit itself');
let st=S();st.open=0;st.ob=0;st.tut=true;st.trophies=[1,1,1,0,0,0];st.unlocked=3;st.cash=90000;st.fans=100;st.day=6;st.seen={daylog:1,team:1,shop:1,staff:1,mood:1,events:1,cx:1};
const base=st.players[0];while(st.players.length<8)st.players.push(Object.assign(JSON.parse(JSON.stringify(base)),{id:500+st.players.length,name:'Sub '+'ABCDEFGH'[st.players.length]+' Extra'}));
st.players.forEach((p,i)=>{p.age=24;p.spd=p.acc=p.sta=50;p.pot={spd:70,acc:70,sta:70};p.health=100;delete p.inj});st.players[1].age=32;
st.cx={v:2,lv:{field:3,gym:2},jobs:[],crew:1};st.hired=Object.assign(st.hired||{},{trainer:0});st.staff=Object.assign({},st.hired);reboot(st);open();
ok(!g.has('.planwho')&&/No athletic trainer yet/.test(g.text()),'no trainer, no plan');
st=S();st.hired.trainer=3;st.staff.trainer=3;st.crew={trainer:{n:'Dana Reed',lv:3,xp:0}};reboot(st);open();
ok(g.d.querySelectorAll('.planwho').length===3,'gym level 2: three spots, filled by the trainer');
const old=st.players[1].id;ok([...g.d.querySelectorAll('.planwho')].some(e=>+e.value===old),'the 32-year-old starter is one of them');
{const i=[...g.d.querySelectorAll('.planwho')].findIndex(e=>+e.value===old);ok(g.d.querySelector('[data-act=plan-set][data-i="'+i+'"][data-k=age]').getAttribute('aria-pressed')==='true','on Stay young');const j=i?0:1;ok(g.d.querySelector('[data-act=plan-set][data-i="'+j+'"][data-k=age]').disabled,'a 24-year-old cannot pick it')}
// his own choices
const sub=S().players[7].id;{const e=g.d.querySelector('.planwho[data-i="0"]');e.value=String(sub);e.dispatchEvent(new g.w.Event('change',{bubbles:true}))}
g.click('[data-act=plan-set][data-i="0"][data-k=sta]');ok(S().prog[0].id===sub&&S().prog[0].k==='sta'&&S().prog[0].me===1&&g.has('[data-act=plan-auto]'),'he can put another player in and choose the program');
{const a=S().prog.map(x=>x.id),e=g.d.querySelector('.planwho[data-i="1"]');e.value=String(a[0]);e.dispatchEvent(new g.w.Event('change',{bubbles:true}));const b=S().prog.map(x=>x.id);ok(b[0]===a[1]&&b[1]===a[0]&&new Set(b).size===3,'picking someone already in a spot trades them');}
g.click('[data-act=plan-auto]');ok(S().prog.every(x=>!x.me)&&!S().prog.some(x=>x.id===sub),'and hand it back to the trainer');
// weeks go by: a week with no match
const week=mod=>{const s=S();s.lg.wk=(s.lg.cal||'LLC').indexOf('S')+1||3;s.tour=null;s.day=7;if(mod)mod(s);reboot(s);tips();g.click('[data-tab=events]');tips();const w0=S().week||1;const b=g.d.querySelector('[data-act=week-end],[data-act=end-week],[data-act=lg-skip],[data-act=endweek]');if(!b)throw new Error('no end-week button: '+[...g.d.querySelectorAll('[data-act]')].map(x=>x.dataset.act).join(' '));b.click();tips();if((S().week||1)!==w0+1)throw new Error('the week did not close')};
const t=S().prog.find(x=>x.k!=='age'),pid=t.id,lim=()=>{const p=S().players.find(q=>q.id===pid);return [(p.up||{})[t.k]||0,(p.pgw||{})[t.k]||0]};
for(let i=0;i<4;i++)week();ok(lim().join()==='0,4','four weeks in: 4 of 5');week();ok(lim().join()==='1,0','the fifth week lifts his limit by 1');for(let i=0;i<6;i++)week();ok(lim().join()==='1,6','the next point needs seven');
ok(S().players.find(p=>p.id===old).yng===11,'the older player has 11 weeks of staying young');
// hurt players first
week(s=>{s.players[5].inj={n:'Sore knee',k:'spd',w:4};s.players[6].inj={n:'Sore knee',k:'spd',w:4}});open();
ok((g.text().match(/Rehab/g)||[]).length===2&&(g.text().match(/Waits while he treats/g)||[]).length===2,'two hurt players take spots, and the last two on the list wait');
ok(S().prog.length===3,'the plan itself is kept for when they heal');
// rehab helps, over many weeks
{let a=0;for(let i=0;i<12;i++){week(s=>{s.players.forEach(p=>delete p.inj);s.players[5].inj={n:'Sore knee',k:'spd',w:9}});a+=9-S().players[5].inj.w}ok(a>=14,'12 weeks of rehab took off '+a+' weeks')}
ok(g.errs.length===0,'no page errors '+g.errs.join('|'));
`);
