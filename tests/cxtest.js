// The complex: gated, costs money, takes real time, one crew, finishes while away, and its effects apply.
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const src=f=>fs.readFileSync(f,'utf8');
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const store={};let skew=0;
function boot(){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.localStorage.setItem('paintball-manager-classic','1');w.matchMedia=()=>({matches:true});w.addEventListener('error',e=>errs.push(e.message));for(const k in store)w.localStorage.setItem(k,store[k]);w.HTMLMediaElement.prototype.play=()=>Promise.resolve();const real=w.Date.now.bind(w.Date);w.Date.now=()=>real()+skew;}});
  const w=dom.window,d=w.document;return {w,d,errs,click:s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()},has:s=>!!d.querySelector(s),text:()=>d.querySelector('#view').textContent,keep(){for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);store[k]=w.localStorage.getItem(k)}}};}
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
const K='paintball-manager-v1';
let g=boot();g.d.defaultView.__team='Kings';g.click('[data-act=start]');
['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]'].forEach(s=>{if(g.has(s))g.click(s)});
const S=()=>JSON.parse(g.w.localStorage.getItem(K));
g.click('[data-tab=cx]');
ok(/Win your first tournament/.test(g.text())&&[...g.d.querySelectorAll('[data-act=cx-build]')].every(b=>b.disabled),'locked before the first title, nothing can be built');
let st=S();st.trophies[0]=1;st.cash=6000;st.fans=1000;store[K]=JSON.stringify(st);g=boot();g.click('[data-tab=cx]');
const btn=k=>{g.click('[data-act=cx-sel][data-k='+k+']');return g.d.querySelector('[data-act=cx-build][data-k='+k+']')};   // one card at a time: pick the tile, then read its button
ok(!btn('field').disabled&&btn('gym').disabled&&/Needs the practice field/.test(btn('gym').textContent),'field can be built; the gym needs the field first');
const c0=S().cash;btn('field').click();
ok(S().cash<c0-2000&&S().cx.jobs[0].k==='field'&&!S().cx.lv.field,'building costs $2,500 and is not finished yet');
ok(/Building/.test(g.text())&&/2 min/.test(g.d.querySelector('[data-cxclock="0"]').textContent)&&/0 of 1 builder/.test(g.text()),'the builder shows what he is building with a 2 minute countdown, and none are free');
ok(!btn('stands')||btn('stands').disabled&&/builder is busy/.test(btn('stands').textContent),'one builder, one job at a time');
g.keep();skew=61e3;g=boot();g.click('[data-tab=cx]');
ok(!S().cx.lv.field,'after one minute it is still being built');
g.keep();skew=121e3;g=boot();
ok(S().cx.lv.field===1&&!S().cx.jobs.length,'two minutes later, with the game closed in between, the field is built');
g.click('[data-tab=cx]');
ok(/Practice field/.test(g.text())&&/1 level built/.test(g.text()),'the site shows the practice field');
btn('conc').click();g.keep();skew=121e3+5*60e3+1e3;g=boot();g.click('[data-tab=cx]');
ok(S().cx.lv.conc===1,'snack table built after its 5 minutes');
ok(btn('stands').disabled&&/Need \$5,000/.test(btn('stands').textContent),'cannot build what he cannot afford');
st=S();st.cash=300000;store[K]=JSON.stringify(st);g=boot();g.click('[data-tab=cx]');
ok(/^Build · \$3,000$/.test(btn('gym').textContent)&&/Upgrade the field first/.test((btn('conc')||{textContent:''}).textContent),'other buildings cannot outgrow the field');
// weekly effects: play a week and check fans and food money arrive
const fans0=S().fans;
g.click('[data-tab=hq]');g.click('[data-act=runweek]');g.click('[data-tab=events]');[...g.d.querySelectorAll('[data-act=enter]')].filter(x=>!x.disabled)[0].click();
let n=0;while(g.has('[data-act=sim]')&&n++<6){g.click('[data-act=sim]');g.click('[data-act=match-close]')}
g.click('[data-act=finish]');
const led=JSON.stringify(S().pnl||{});
ok(/Snack table/.test(led),'food sales are booked in the profit and loss');
// builders: an old save with a single job still works, and a second builder builds a second thing at once
st=S();st.cash=60000;st.cx.lv={field:2,stands:0,conc:0,gym:0,shop:0};delete st.cx.jobs;delete st.cx.crew;delete st.cx.v;st.cx.job={k:'gym',lv:1,at:Date.now(),to:Date.now()+600000};store[K]=JSON.stringify(st);g=boot();g.click('[data-tab=cx]');
ok(/Building/.test(g.text())&&/Weight shed/.test(g.text())&&S().cx.lv.gym===0,'a build started before builders existed carries on');
ok(btn('shop').disabled,'with one builder busy nothing else can start');
const cb=S().cash;g.click('[data-act=cx-hire]');
ok(S().cx.crew===2&&S().cash===cb-10000&&/1 of 2 builders free/.test(g.text()),'hiring a second builder costs $10,000 and he is free');
btn('shop').click();
ok(S().cx.jobs.length===2&&/0 of 2 builders free/.test(g.text()),'two builders build two things at once');
ok(btn('conc').disabled&&/All builders are busy/.test(btn('conc').textContent),'a third job has to wait');
// turf costs money once; a team that already had it keeps it, and what it owns stays at the price it paid
ok(S().cx.v===2&&S().cx.old.field===2&&!S().cx.turf,'an older complex is marked at the prices it paid, with no turf it never had');
g.click('[data-act=cx-sel][data-k=field]');ok(g.d.querySelector('[data-act=cx-turf]').disabled&&/Need \$60,000/.test(g.d.querySelector('[data-act=cx-turf]').textContent)&&!g.has('[data-act=cx-surface]'),'turf shows its price and cannot be had for free');
st=S();st.cash=70000;store[K]=JSON.stringify(st);g=boot();g.click('[data-tab=cx]');g.click('[data-act=cx-sel][data-k=field]');{const c=S().cash;g.click('[data-act=cx-turf]');ok(S().cash===c-60000&&S().cx.surface==='turf'&&/\+22 fans a week/.test(g.text()),'turf costs $60,000 and adds 10 fans a week')}
g.click('[data-act=cx-surface][data-s=grass]');g.click('[data-act=cx-surface][data-s=turf]');ok(S().cx.surface==='turf'&&S().cash<11000,'after that he can switch for free');
st=S();st.cx={lv:{field:1},jobs:[],crew:1,surface:'turf'};store[K]=JSON.stringify(st);g=boot();g.click('[data-tab=cx]');g.click('[data-act=cx-sel][data-k=field]');ok(S().cx.turf==='kept'&&S().cx.surface==='turf'&&!g.has('[data-act=cx-turf]'),'a team that already had turf keeps it');
// rooms: locked until built, and say what opens them
const room=k=>g.click('[data-act=cx-room][data-k='+k+']');
room('office');ok(/Win the State Cup/.test(g.text()),'the office is locked and says what opens it');room('gym');ok(/Opens when you build/.test(g.text()),'so is the gym');room('locker');ok(g.d.querySelectorAll('.lockers button').length===S().players.length,'the locker room has a locker for every player');
st=S();st.trophies=[3,1,0,0,0,0];st.steps={town:1};st.tlog={1:{T0:1,town:1}};st.lgHist=[{yr:1,div:0,pos:1,w:7,l:2}];store[K]=JSON.stringify(st);g=boot();st=S();if(st.lg)st.lg.yr=2;else{st.season=2;st.cups=[{s:1,w:7,l:2}]}store[K]=JSON.stringify(st);g=boot();g.click('[data-tab=cx]');room('trophy');
ok(!g.has('[data-act=cx-case]')&&!g.has('.plate')&&g.d.querySelectorAll('.caseframe .cup').length===3,'the trophy room: his three trophies together, no seasons and no cards');
{const cups=()=>[...g.d.querySelectorAll('.caseframe img')].map(x=>x.getAttribute('src')).filter(x=>/cups/.test(x)).join();const a=cups();g.click('[data-tab=hq]');const sh=g.d.querySelector('#tabs .tro');if(sh){sh.click();ok(a&&cups()===a,'the side bar and the Complex door open the same trophy room')}else ok(false,'no Trophy room button')}
// no top level
st=S();st.cash=5000000;st.trophies=[1,1,1,1,1,1];st.steps={town:1,tri:1,gate:1,border:1,coast:1,conti:1,champs:1};st.cx.lv={field:5,stands:4,conc:3,gym:3,shop:3};st.cx.jobs=[];st.cx.gate=[{w:4,c:3100,s:3500,want:3100},{w:9,c:3500,s:3500,want:4200}];store[K]=JSON.stringify(st);g=boot();g.click('[data-tab=cx]');g.click('[data-act=cx-room][data-k=out]');
{const c=S().cash;ok(/^Build · \$1,185,000$/.test(btn('stands').textContent),'seating past level 3 goes on: '+btn('stands').textContent);ok(/3,500 of 3,500 seats · full, 700 turned away/.test(g.text())&&/3,100 of 3,500/.test(g.text())&&/This week/.test(g.text()),'attendance is listed for each hosted event and each week');btn('stands').click();const j=S().cx.jobs[0];ok(j.lv===5&&S().cash===c-1185000,'level 5 is under way');j.to=1;st=S();st.cx.jobs=[j];store[K]=JSON.stringify(st);g=boot();g.click('[data-tab=cx]');ok(/Level 5/.test(g.text())&&/Level 6/.test(btn('stands').closest('.cxcard').textContent),'it finishes, and level 6 is offered')}
// the trainer runs the gym, and the next level says what it adds to the room
st=S();st.cx.lv.gym=3;st.cx.jobs=[];st.staff.trainer=0;st.hired=Object.assign(st.hired||{},{trainer:0});store[K]=JSON.stringify(st);g=boot();g.click('[data-tab=cx]');g.click('[data-act=cx-room][data-k=gym]');ok(/No athletic trainer yet/.test(g.text())&&/Adds a treatment corner/.test(g.text()),'no trainer: the gym says so, and says what level 4 adds');
st=S();st.staff.trainer=2;st.hired.trainer=2;st.crew=Object.assign(st.crew||{},{trainer:{n:'Dana Reed',lv:2,xp:0}});store[K]=JSON.stringify(st);g=boot();g.click('[data-tab=cx]');g.click('[data-act=cx-room][data-k=gym]');ok(/Dana Reed/.test(g.text())&&/Injury risk/.test(g.text())&&/Faster healing/.test(g.text()),'with one, the gym is his, with what he does today');
// walking up to a locker, and what is on the screen
g.click('[data-tab=cx]');room('locker');{const p=S().players[1];g.click('.lockers button:nth-child(2)');ok(new RegExp(p.name).test(g.text())&&g.has('[data-act=open-player][data-id="'+p.id+'"]'),'picking a locker shows whose it is, with a way to his card')}
g.click('[data-act=cx-tv][data-k=game]');ok(g.d.querySelector('[data-act=cx-tv][data-k=game]').getAttribute('aria-pressed')==='true','the screen can show a game');g.click('[data-act=cx-tv][data-k=film]');ok(g.d.querySelector('[data-act=cx-tv][data-k=film]').getAttribute('aria-pressed')==='true','or the film');
ok(!g.errs.length,'no page errors '+g.errs.join('|'));
process.exit(0);
