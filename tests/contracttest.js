// Contracts and the off-season: who gets one, what a cut costs, the talks, offers from other teams, camp for new players.
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const src=f=>fs.readFileSync(f,'utf8');
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const store={};const K='paintball-manager-v1';
function boot(){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:false}));for(const k in store)w.localStorage.setItem(k,store[k]);w.scrollTo=()=>{};w.HTMLCanvasElement.prototype.getContext=()=>null;w.addEventListener('error',e=>errs.push(e.message))}});
  const w=dom.window,d=w.document;return {w,d,errs,click:s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()},has:s=>!!d.querySelector(s),text:()=>d.querySelector('#view').textContent}}
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
const S=()=>JSON.parse(g.w.localStorage.getItem(K));const reboot=st=>{g.w.close();store[K]=JSON.stringify(st);g=boot()};
const over=()=>{for(let i=0;i<8&&!g.has('[data-act=match-close]');i++)if(g.has('[data-act=skip]'))g.click('[data-act=skip]');g.click('[data-act=match-close]')};
const pops=[];const tips=()=>{for(let i=0;i<20;i++){const p=g.d.querySelector('#pop');if(p&&p.textContent.trim()&&pops[pops.length-1]!==p.textContent)pops.push(p.textContent);['[data-act=tip-ok]','[data-act=toast-ok]','[data-act=pop-ok]','[data-act=news-ok]'].forEach(s=>{const b=g.d.querySelector(s);if(b)b.click()})}};
let g=boot();g.d.querySelector('#team-name').value='Signers';g.click('[data-act=start]');['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]'].forEach(s=>{if(g.has(s))g.click(s)});
const E=g.w.PB,near=(a,b)=>Math.abs(a-b)<1e-6;
// the numbers
const P=(o,a)=>Object.assign({spd:o,acc:o,sta:o,age:a||28},{}),base={rating:64,ego:0,loyal:1,win:.5,mood:null,perks:.5,yrs:2,promise:0},need=(p,x)=>E.ctNeed(p,Object.assign({},base,x));
ok(need(P(80))>need(P(64))&&need(P(64))>need(P(55)),'better players ask for more: '+[80,64,55].map(o=>need(P(o)).toFixed(1)).join(', ')+'%');
ok(need(P(80),{ego:2})>need(P(80))*1.4,'a big ego asks for more than he is worth');
ok(need(P(80,21))<need(P(80,28))&&need(P(80,36))<need(P(80,28)),'unproven and fading players both cost less than one in his prime');
ok(need(P(80,21),{yrs:5})>need(P(80,21),{yrs:1})*1.3&&need(P(80,33),{yrs:5})<need(P(80,33),{yrs:1}),'a young player wants more for a long deal, an older one less');
ok(need(P(80),{win:1})<need(P(80),{win:0})&&need(P(80),{perks:1})<need(P(80),{perks:0}),'winning, and being good at what he cares about, make you cheaper');
ok(need(P(80),{promise:2})<need(P(80),{promise:1})&&need(P(80),{promise:1})<need(P(80)),'a promise is worth money, the one he wants more');
ok(need(P(80),{mood:20})>need(P(80),{mood:60})&&need(P(80),{mine:true,loyal:2})<need(P(80),{mine:true}),'unhappy costs more, loyal costs less');
{let bad=0;for(let n=.5;n<12;n+=.07)for(let u=0;u<=1;u+=.1){if(!E.ctTakes(E.ctSure(n),n,u))bad++;for(let c=.5;c<14;c+=.5){const f=E.ctFace(c,n);if(f===2&&!E.ctTakes(c,n,u))bad++;if(f===0&&E.ctTakes(c,n,u))bad++}}ok(!bad,'a smile always signs, a frown never does')}
const rec=(tags,outs,pref)=>Object.assign(P(70),{pref:pref||'M',car:{tags,outs,m:40}});ok(need(rec(150,100))>need(rec(88,100))+1&&need(rec(50,100))<need(rec(88,100))-.8,'tag ratio moves the price most: '+[150,88,50].map(x=>need(rec(x,100)).toFixed(1)).join(', ')+'%');
ok(Math.abs(E.kdRel(rec(92,100,'F'))-1)<.01&&Math.abs(E.kdRel(rec(110,100,'B'))-1)<.01&&E.kdRel(rec(2,0,'F'))<1.3,'a Front at 0.92 is as good as a Back at 1.10, and two lucky tags do not make a star');
ok(need(rec(150,100),{bonus:3})<need(rec(150,100))&&need(rec(150,100))-need(rec(150,100),{bonus:3})>need(rec(60,100))-need(rec(60,100),{bonus:3}),'a tag bonus buys down his cut, and a good player counts on it more');
ok(E.tagHit({pref:'F'},3,2)&&!E.tagHit({pref:'B'},3,2)&&!E.tagHit({pref:'F'},0,0),'3 tags and out twice earns it for a Front, not for a Back');
ok(E.ctMax(38)===2&&E.ctMax(39)===1&&E.ctMax(20)===5,'nobody signs past 40');
// below the State League: no contracts, no contract week
let st=S();st.open=0;st.ob=0;st.trophies[0]=1;st.unlocked=1;st.cash=90000;st.day=1;reboot(st);tips();g.click('[data-tab=events]');tips();
ok(S().lg.div===1&&!S().ct&&S().lg.cal==='LLLLSLLLLGTC'&&S().players.every(p=>!p.ct),'County League: no contracts, and the off-season is tryouts and camp');
// State League
let bid=900;const big=(s,n)=>{const b=s.players[0];while(s.players.length<n)s.players.push(Object.assign(JSON.parse(JSON.stringify(b)),{id:bid++,name:'Extra Man'+String.fromCharCode(65+s.players.length)}));return s};
st=S();delete st.lg;st.unlocked=2;st.trophies[2]=1;big(st,8);st.players.forEach(p=>{p.spd=p.acc=p.sta=66;p.health=100;p.mood=60;delete p.ct});reboot(st);tips();g.click('[data-tab=events]');g.click('[data-tab=hq]');const rest=()=>{const b=g.d.querySelector('[data-act=runday],[data-act=day-go][data-k=rest]');b.click();tips()};rest();st=S();
ok(st.lg.cal==='LLLLSLLLLGDTC'&&st.players.every(p=>p.ct&&p.ct.y>=1&&p.ct.y<=3&&p.ct.c>=.5),'State League: everyone has a contract of 1 to 3 seasons: '+st.players.map(p=>p.ct.y+'y '+p.ct.c+'%').join(', '));
const total=s=>s.players.reduce((a,p)=>a+p.ct.c,0);ok(total(st)<=34&&st.players.every(p=>p.ct.b===1),'the first contracts share '+total(st)+'% of the prizes');
// a league win pays them
st.day=6;st.players.forEach(p=>{p.spd=p.acc=p.sta=96;p.health=100});reboot(st);tips();g.click('[data-tab=events]');tips();{const c0=S().cash,h0=(S().wk||{}).ach||0;g.click('[data-act=lg-enter]');g.click('[data-act=sim]');over();tips();st=S();
const pd=st.tour.pd,sh=st.players.reduce((a,p)=>a+Math.round(st.last.cash*(pd[p.id]?p.ct.c+(E.tagHit(p,pd[p.id][0],pd[p.id][1])?p.ct.b:0):p.ct.c/2)/100),0);ok(Object.keys(pd).length===3&&st.players.length===8,'three played, five sat out');
ok(st.last.cash>0&&st.last.share===sh&&st.cash===c0+st.last.cash-sh+(st.wk.ach||0)-h0,'a '+st.last.cash+' prize: '+sh+' goes to the players and the team keeps the rest');
ok(st.players.every(p=>p.ct.paid>0)&&st.wk.items.some(x=>x.c==='Player share'&&x.v===sh),'each player\'s earnings are counted, and the books have a line for it');g.click('[data-tab=events]');ok(/Payday/.test(g.text())&&/Bench · 5, half pay/.test(g.text()),'the result page shows payday: who earned what, the bench at half')}
g.click('[data-act=finish]');tips();
// the season ends
const toFinals=mod=>{let s=S();s.lg.wk=s.lg.cal.indexOf('G')+1;s.lg.invite=null;s.lg.res=[1,1,1,1,1,1,1,1];s.lg.w=6;s.lg.l=2;s.day=6;s.tour=null;if(mod)mod(s);reboot(s);tips();pops.length=0;g.click('[data-tab=events]');tips();g.click('[data-act=week-end]');tips()};
let ids;toFinals(s=>{s.players.forEach((p,i)=>{p.spd=p.acc=p.sta=80;p.age=26;p.mood=60;p.ct={y:i<3?1:3,c:2,pr:'',wk:1}});ids=s.players.map(p=>p.id)});st=S();
ok(st.lg.yr===1&&st.lg.wk===11&&st.players.filter(p=>p.ct.y===0).length===3&&st.players.every(p=>p.age===27),'finals week ends: everyone is older, a season comes off each contract, 3 are up');
g.click('[data-tab=hq]');tips();ok(g.d.querySelectorAll('#dealscard [data-act=deal-open]').length===3&&g.d.querySelectorAll('.perks span').length===5,'HQ shows the three to talk to and the five things the team offers');
ok(![...g.d.querySelectorAll('[data-act=enter],[data-act=step],[data-act=chal],[data-act=host-go]')].length,'no events on HQ');g.click('[data-tab=events]');ok(/Off-season/.test(g.text())&&!g.has('[data-act=enter]')&&!g.has('[data-act=step]'),'and none on Events');
// talk: take his price
g.click('#dealscard [data-act=deal-open]');ok(g.has('#dealtable')&&g.d.querySelector('.dealface').dataset.face==='2','the table opens at his asking price, smiling');
{const r=()=>+g.d.querySelector('#relterm b').textContent.replace(/\D/g,''),two=r();g.click('[data-act=deal-y][data-v="4"]');ok(two>0&&Math.abs(r()-two*2)<=10,'the contract spells out what letting him go early costs: '+two+' for 2 seasons, '+r()+' for 4')}g.click('[data-act=deal-c][data-v="1"]');g.click('[data-act=deal-c][data-v="1"]');g.click('[data-act=deal-c][data-v="1"]');g.click('[data-act=deal-go]');tips();st=S();
ok(st.players.find(p=>p.id===ids[0]).ct.y===4&&g.d.querySelectorAll('#dealscard [data-act=deal-open]').length===2,'signed for 4 seasons, two left to talk to');
// lowball three times
g.click('#dealscard [data-act=deal-open]');for(let i=0;i<30;i++)g.click('[data-act=deal-c][data-v="-1"]');
{const q=S();const n=q.players.length;const lo=g.d.querySelector('.dealface').dataset.face;if(lo==='0'){g.click('[data-act=deal-go]');tips();ok(/2 offers left/.test(g.text()),'first low offer: no, 2 left');g.click('[data-act=deal-go]');tips();g.click('[data-act=deal-go]');tips();ok(S().players.length===n-1&&!S().players.some(p=>p.id===ids[1]),'third low offer: he walks')}else ok(false,'lowest cut should be a frown, was '+lo)}
// the last one unsigned: asked twice, then he leaves
g.click('[data-act=off-next]');tips();ok(S().lg.wk===11&&/Tap again/.test(g.text()),'moving on with a contract open asks once more');g.click('[data-act=off-next]');tips();st=S();
ok(st.lg.wk===12&&!st.players.some(p=>p.id===ids[2])&&st.players.length===6&&/Contracts ran out/.test(pops.join()),'then he leaves, and it says so');
// tryouts and camp
g.click('[data-tab=events]');g.click('[data-act=lg-sp]');st=S();const nu=st.players[st.players.length-1];ok(st.players.length===7&&nu.nw===1&&nu.ct&&nu.ct.y>=1,'a tryout signs a contract and is marked as new');
g.click('[data-act=off-next]');tips();ok(S().lg.wk===13,'on to camp');{let s=S();s.players.forEach(p=>{p.spd=p.acc=p.sta=50;p.pot={spd:95,acc:95,sta:95}});reboot(s);tips();g.click('[data-tab=events]');g.click('[data-act=lg-sp][data-k=acc]');s=S();const a=s.players.find(p=>p.id===nu.id),b=s.players[0];
ok(b.acc===54&&b.spd===51&&a.acc===56&&a.spd===52,'camp: +4 for the team, +6 for the new player');ok(!a.nw&&['F','M','B'].filter(r=>r!==a.pref).every(r=>a.sp[r]===3),'he has a 3-match start on the other spots, once')}
g.click('[data-act=off-next]');tips();st=S();ok(st.lg.yr===2&&st.lg.wk===1&&st.lg.cal==='LLLLSLLLLGDTC','the new season starts');
// unhappy: only a promise keeps him
toFinals(s=>{s.hired.mgr=1;s.staff.mgr=1;s.crew=Object.assign({},s.crew,{mgr:{n:'Pat Lee',lv:1,xp:0}});s.cash=90000;s.players.forEach((p,i)=>{p.ct={y:i?3:1,c:2,pr:'',wk:1};p.wants=['play','win'];p.mood=i?60:5})});
g.click('#dealscard [data-act=deal-open]');ok(g.d.querySelector('[data-act=deal-go]').disabled&&/only stay for a promise/.test(g.text()),'an unhappy player will not talk money alone');g.click('[data-act=deal-p][data-v=play]');ok(!g.d.querySelector('[data-act=deal-go]').disabled,'a promise opens the talk');
for(let i=0;i<30;i++)g.click('[data-act=deal-c][data-v="1"]');g.click('[data-act=deal-go]');tips();ok(S().players[0].ct.pr==='play','and he signs with it');
// broken promise
{let s=S();s.lg.wk=1;s.lg.res=[];s.day=6;s.week+=3;s.tour=null;s.players.forEach(p=>{p.mood=60;p.wants=[];p.pw=null});const q=s.players[0];q.ct.pr='gear';q.ct.wk=1;s.markers=s.markers.map(m=>Object.assign(m,{pid:m.pid===q.id?0:m.pid}));reboot(s);tips();pops.length=0;g.click('[data-tab=events]');g.click('[data-act=lg-enter]');g.click('[data-act=sim]');over();tips();g.click('[data-act=finish]');tips();s=S();
ok(s.players[0].ct.br===1&&/broken promise/i.test(pops.join()),'a broken promise is noticed and he says so')}
// offers from other teams
toFinals(s=>{s.players.forEach(p=>{p.ct={y:3,c:2,pr:'',wk:1};p.mood=60})});{let s=S();const [a,b]=s.players;s.lg.offers=[{id:a.id,team:'Rats',v:5000,go:0},{id:b.id,team:'Owls',v:7000,go:1}];reboot(s);tips();g.click('[data-tab=events]');const c=S().cash,n=s.players.length,m0=S().players[1].mood;g.click('[data-act=offer-yes]');tips();g.click('[data-act=offer-no][data-id="'+b.id+'"]');tips();s=S();
ok(s.cash===c+5000&&s.players.length===n-1&&s.wk.items.some(x=>x.c==='Player sales'&&x.v===5000),'sold: the money is in the bank and the books');const q=s.players.find(p=>p.id===b.id);ok(q&&q.mood===m0-15&&q.sour===1,'kept one who wanted to go: his mood drops and he will ask for more')}
{let n=0,m=0;for(let i=0;i<60;i++){toFinals(s=>{while(s.players.length>7)s.players.pop();big(s,7);s.players.forEach(p=>{p.ct={y:3,c:2,pr:'',wk:1}})});const o=S().lg.offers;n+=o.length;m=Math.max(m,o.length);if(o.some(x=>!(x.v>0)||!x.team))throw new Error('bad offer')}ok(n>10&&m<=2,'60 off-seasons: '+n+' offers, never more than '+m+' at once')}
// letting one go early costs money
{let s=S();s.lg.wk=2;s.lg.res=[1];s.day=1;s.cash=50000;big(s,7);s.players.forEach(p=>{p.ct={y:3,c:2,pr:'',wk:1}});reboot(s);tips();g.click('[data-tab=team]');tips();const id=s.players[6].id,x=g.d.querySelector('[data-act=open-player][data-id="'+id+'"]');x.click();ok(g.has('#ctcard')&&/3 seasons left/.test(g.d.querySelector('#ctcard').textContent),'his card shows the contract');const fee=Math.round(E.recruitCost(S().players[6])*.6/10)*10;g.click('[data-act=release]');g.click('[data-act=release]');tips();ok(fee>0&&S().cash===50000-fee&&!S().players.some(p=>p.id===id),'released early: '+fee+' to end his contract')}
// signing a free agent mid-season
{g.click('[data-tab=team]');tips();g.click('[data-act=team-tab][data-k=recruits]');const q=S().market[0];ok(q.car&&q.car.m>5&&/ratio/.test(g.d.querySelector('#recruits').textContent),'a free agent comes with a record: '+q.car.tags+' tags, out '+q.car.outs);const c=S().cash,n=S().players.length;g.click('[data-act=sign][data-id="'+q.id+'"]');tips();let s=S();const p=s.players.find(x=>x.id===q.id);ok(s.players.length===n+1&&p.ct.y===2&&p.nw===1&&s.wk.items.some(x=>x.c==='Player signings'&&x.v===E.recruitCost(p)),'a free agent signs for 2 seasons at his price, in one tap');
const q2=s.market[0];g.click('[data-act=deal-open][data-id="'+q2.id+'"]');ok(g.has('#dealtable'),'or you make your own offer');for(let i=0;i<10;i++)g.click('[data-act=deal-c][data-v="1"]');g.click('[data-act=deal-y][data-v="1"]');g.click('[data-act=deal-go]');tips();ok(S().players.find(x=>x.id===q2.id).ct.y===1,'and he signs it')}
// the 60% ceiling
{let s=S();s.players.forEach(p=>{p.ct.c=60/s.players.length;p.ct.b=0});reboot(s);tips();g.click('[data-tab=team]');g.click('[data-act=team-tab][data-k=recruits]');const n=S().players.length,b=g.d.querySelector('[data-act=sign]');b.click();tips();ok(S().players.length===n,'nobody signs once the players share 60%')}
// a save from the middle of an old season keeps its weeks and gets an off-season
{let s=S();delete s.ct;delete s.lg.cal;s.lg.wk=3;s.lg.res=[1,0];s.players.forEach(p=>{delete p.ct});reboot(s);tips();g.click('[data-tab=events]');tips();ok(g.d.querySelectorAll('.cal').length===15&&/camp/i.test(g.text()),'an old save carries on with its own calendar, plus the off-season')}
// twenty seasons where he never signs anyone
{let low=99;let s=S();delete s.lg;reboot(s);tips();for(let y=0;y<20;y++){toFinals(s=>{s.cash=90000});let k=0;while(S().lg.wk!==1&&k++<9){g.click('[data-act=off-next]');if(g.has('[data-act=off-next]')&&/Tap again/.test(g.text()))g.click('[data-act=off-next]');tips();g.click('[data-tab=events]')}const q=S();low=Math.min(low,q.players.length);if(q.lineup.some(id=>!q.players.some(p=>p.id===id)))throw new Error('hole in the lineup')}ok(low>=3,'20 off-seasons without signing anyone: never fewer than '+low+' players')}
ok(!g.errs.length,'no page errors '+g.errs.join('|'));process.exit(0);
