// Innate limits: hidden ceilings, training that pays less near them, staff lift capped at 10%, the scout's guess, the coach's line.
const fs=require('fs');let h=fs.readFileSync('lgtest.js','utf8');h=h.slice(0,h.indexOf("const S=()=>"));
eval(h+`
const S=()=>JSON.parse(g.w.localStorage.getItem(K));const reboot=st=>{store[K]=JSON.stringify(st);g=boot()};const PB=g.w.PB;
const tips=()=>{for(let i=0;i<8;i++)['[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=tour-skip]','[data-act=news-ok]','[data-act=pop-ok]'].forEach(s=>{const t=g.d.querySelector(s);if(t)t.click()})};
// the rules
ok(Math.abs(PB.potLift(1)-0.02)<1e-9&&PB.potLift(3)<0.05&&PB.potLift(50)<=0.10&&PB.potLift(50)>0.0999,'staff lift: 2% at the first level, shrinking steps, never past 10%: '+[1,2,3,5,10,50].map(l=>(PB.potLift(l)*100).toFixed(1)).join(', '));
const pl={spd:60,acc:60,sta:60,pot:{spd:60,acc:90,sta:66}};
ok(PB.potK(pl,'acc',{})===1&&PB.potK(pl,'spd',{})===0.05&&PB.potK(pl,'sta',{})===0.5,'training is at full strength far from the ceiling, half strength six points away, and 5% (never zero) at it');
ok(Math.abs(PB.potK(pl,'spd',{trainer:50})-0.5)<0.01&&PB.potCeil(pl,'spd',{trainer:50})<=66.01&&PB.potK(pl,'spd',{coach:50})===0.05,'a world-class trainer lifts a 60 Speed ceiling to 66, and the coach does nothing for Speed');
ok(PB.potK(pl,'acc',{})===PB.potK({spd:60,acc:60,sta:60},'acc',{}),'a player with no ceilings yet trains as before');
const gs=[];for(let i=0;i<200;i++){const p={spd:50,acc:50,sta:50,pot:{spd:58+i%42,acc:70,sta:70}};const r=PB.potGuess(p,'spd',1,(i*37%100)/100);gs.push(r[0]<=p.pot.spd&&r[1]>=p.pot.spd&&r[0]>=50)}
ok(gs.every(Boolean),'the scout\\'s range always holds the true number');
const w=l=>{const r=PB.potGuess({spd:50,acc:50,sta:50,pot:{spd:75,acc:75,sta:75}},'spd',l,0.5);return r[1]-r[0]};
ok(w(1)>w(3)&&w(3)>w(8)&&w(8)>=4&&PB.potGuess(pl,'spd',0,0.5)===null,'a better scout gives a tighter range, and no scout gives none: '+[1,3,8].map(w).join(', '));
// in the game: off early, on once staff are open
ok(!g.d.querySelector('.scoutline')&&!S().players[0].pot,'a brand-new team has no limits in play');
let st=S();st.trophies=[1,1,0,0,0,0];st.unlocked=2;st.week=5;st.day=2;st.tut=true;st.cash=50000;st.hired=Object.assign(st.hired||{}, {scout:1,coach:1});st.staff=Object.assign({},st.hired);st.seen={daylog:1,team:1,shop:1,staff:1,mood:1,events:1,cx:1,careers:1,sponsors:1,labs:1,books:1,league:1};
st.players.forEach(p=>{p.spd=70;p.acc=40;p.sta=40;p.pot={spd:70,acc:95,sta:95};p.health=100});st.jobs={};st.players.forEach(p=>st.jobs[p.id]='spd');reboot(st);tips();
g.click('[data-tab=team]');tips();const t=g.text();
{g.click('[data-act=team-tab][data-k=recruits]');const sl=g.d.querySelector('.scoutline');const tx=sl?sl.textContent:'';ok(/Speed\\d+\\/\\d+–\\d+Accuracy\\d+\\/\\d+–\\d+Stamina\\d+\\/\\d+/.test(tx),'with a scout, a recruit card carries his guess: '+tx);g.click('[data-act=team-tab][data-k=players]');}
ok(!/9[0-9]\\b.*ceiling|ceiling|potential/i.test(t),'no jargon words for it anywhere');
ok([...g.d.querySelectorAll('#teamday .tcell[data-j=spd]')].every(x=>/^70\\/7\\d$/.test(x.textContent))&&[...g.d.querySelectorAll('#teamday .tcell[data-j=acc]')].every(x=>/^40\\/9\\d$/.test(x.textContent)),'each stat shows today over his own limit: '+[...g.d.querySelectorAll('#teamday .trow:nth-child(2) .tcell')].map(x=>x.textContent).join(' '));
g.click('[data-tab=team]');tips();let gains=0,n=0;for(let i=0;i<4;i++){const b=g.d.querySelector('[data-act=runday]');if(!b)break;const before=S().players.reduce((a,p)=>a+p.spd,0);b.click();tips();gains+=S().players.reduce((a,p)=>a+p.spd,0)-before;n++;const s2=S();s2.players.forEach(p=>{p.health=100});s2.jobs={};s2.players.forEach(p=>s2.jobs[p.id]='spd');if(i<3){s2.day=2;reboot(s2);tips()}}
ok(n>0&&gains<=2,'players at their Speed limit hardly gain from Speed training: '+gains+' points over '+n+' days for the whole team');
ok(/Coach: near his limit/.test(g.text()),'and the day results say so in the coach\\'s words');
ok(g.errs.length===0,'no page errors '+g.errs.join('|'));
`);
