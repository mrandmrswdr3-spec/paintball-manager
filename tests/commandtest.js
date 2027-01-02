// HQ as the command centre (12/30): calls that can be made on the spot, the coach's office, Finance, fans by the cash, rankings.
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const src=f=>fs.readFileSync(f,'utf8');
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const store={};let skew=0;
function boot(){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.matchMedia=()=>({matches:true});w.addEventListener('error',e=>errs.push(e.message));for(const k in store)w.localStorage.setItem(k,store[k]);w.HTMLMediaElement.prototype.play=()=>Promise.resolve();const real=w.Date.now.bind(w.Date);w.Date.now=()=>real()+skew;}});
  const w=dom.window,d=w.document;return {w,d,errs,click:s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()},has:s=>!!d.querySelector(s),text:()=>d.querySelector('#view').textContent,keep(){for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);store[k]=w.localStorage.getItem(k)}}};}
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
const K='paintball-manager-v1';
let g=boot();const PB=g.w.PB;g.d.defaultView.__team='Ledger Lads';g.click('[data-act=start]');
['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]'].forEach(s=>{if(g.has(s))g.click(s)});
const S=()=>JSON.parse(g.w.localStorage.getItem(K));
const reboot=st=>{store[K]=JSON.stringify(st);g=boot()};
const tips=()=>{for(let i=0;i<8;i++){['[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=tour-skip]','[data-act=news-ok]'].forEach(s=>{const t=g.d.querySelector(s);if(t)t.click()})}};
const num=t=>+String(t).replace(/[^0-9.-]/g,'');
const rowOf=label=>[...g.d.querySelectorAll('.bkrow')].find(r=>r.querySelector('span')&&r.querySelector('span').textContent.trim().startsWith(label));
const cells=label=>{const r=rowOf(label);return r?[...r.querySelectorAll('b')].map(b=>b.textContent.trim()):null};

const base=o=>{const st=S();Object.assign(st,{week:5,day:2,tour:null,cash:50000,fans:900,fan0:900,trophies:[1,1,1,0,0,0],unlocked:2,wins:9,openSeen:3,moodSeen:1,hired:{coach:1,tech:1,scout:1,pit:0,mgr:1,trainer:0,field:0}},o||{});st.staff=Object.assign({},st.hired);st.players.forEach(p=>{p.health=100;p.inj=null});return st};
const hq=()=>{tips();g.click('[data-tab=hq]');tips()};
let st=base();st.players[0].health=25;st.players[1].health=30;reboot(st);hq();
ok(!g.has('[data-act=day-rest]')&&/Rest /.test(g.d.querySelector('.csay').textContent)&&!!g.d.querySelector('.coachcard .hot'),'with a coach, resting the tired is part of his plan, and the dot is on it');
st=base();st.hired.coach=st.staff.coach=0;st.players[0].health=25;st.players[1].health=30;reboot(st);hq();
ok(/2 players need rest/.test(g.text())&&g.has('.call [data-act=day-rest]'),'without one, a small button in Team day');
g.click('#todayhq [data-act=day-rest]');ok(st.players.slice(0,2).every(p=>S().jobs[p.id]==='rest')&&!g.has('[data-act=day-rest]'),'one tap rests both, without leaving HQ, and the call is gone');
ok(st.players.slice(2).every(p=>S().jobs[p.id]!=='rest'),'nobody else was changed');
// choosing is doing: one tap plays the day, and the ones he rested stay resting
{const h0=S().players.map(p=>p.health),c0=S().cash;g.click('.call [data-act=day-go][data-k=work]');const a=S();ok(a.day===3&&a.cash>c0,'Work plays the day: day 3, +$'+(a.cash-c0));ok(a.players[0].health>h0[0]&&a.players[1].health>h0[1],'the two he rested got their rest');ok(/Earned/.test(g.d.querySelector('#todayhq').textContent),'and the result is on HQ');}
{const x=base();x.focus={};x.players.forEach(p=>{x.focus[p.id]='sta';p.spd=p.acc=p.sta=40});reboot(x);hq();g.click('.call [data-act=day-go][data-k=train]');ok(S().players.every(p=>S().jobs[p.id]==='sta')&&S().day===3,'Train is the last stat he picked for each player');}
{const x=base();x.players.forEach((p,i)=>x.jobs[p.id]=i?'work':'spd');reboot(x);hq();ok(/My picks/.test(g.text()),'picks made one by one on Team show as My picks');g.click('.call .picks');ok(S().day===3&&S().jobs[x.players[0].id]==='spd','and play as he set them');hq();}
{reboot(base());hq();ok(g.d.querySelectorAll('[data-act=day-mini]').length===3,'three training mini-games on HQ');g.click('[data-act=day-mini][data-go=tg]');ok(S().day===3&&S().players.every(p=>!['work','rest'].includes(S().jobs[p.id])),'a mini-game is a training day');}
{const x=base();x.prac={wk:5,pts:80,stat:'acc'};reboot(x);hq();ok(!g.has('[data-act=day-mini]'),'one mini-game bonus a week');}
{reboot(base());hq();ok(!g.has('[data-act=runweek]'),'no Skip to Saturday bar on HQ');g.click('[data-tab=team]');g.click('[data-act=runweek]');hq();tips();ok(S().day===6&&/Game day/.test(g.text()),'Skip to Saturday lands on game day');}
{reboot(base());hq();const u=[...g.d.querySelectorAll('.callgrid .callpic .tag')].map(x=>x.textContent);ok(u.length===3&&u.every(x=>/^Uses [1-3](–[1-3])? days?$/.test(x)),'every way to spend the day says how many days it uses: '+u.join(', '));g.click('.call[data-call=event] .fanbtn');ok(/Tournaments/.test(g.text()),'an event row goes to Events');}
// the office
reboot(base());hq();g.click('[data-act=room][data-k=office]');ok(g.has('.office img')&&g.d.querySelectorAll('.advice').length<=1,'the office shows one idea at a time');
const n0=(g.d.querySelector('.advice .eyebrow')||{textContent:''}).textContent;if(g.has('[data-act=idea-next]')){g.click('[data-act=idea-next]');ok(g.d.querySelector('.advice .eyebrow').textContent!==n0,'Next idea moves on: '+n0+' to '+g.d.querySelector('.advice .eyebrow').textContent);}
let k=0;while(g.has('[data-act=advice-skip]')&&k++<15)g.click('[data-act=advice-skip]');ok(k<15,'Not now puts every idea away ('+k+')');
hq();ok(!g.has('.office')&&g.has('#todayhq'),'the HQ tab leaves the office');
// game day still has the coach
reboot(base({day:6}));hq();ok(/Game day/.test(g.text())&&!/Staff meeting/.test(g.text())&&g.has('.call [data-tab=events]')&&!g.has('[data-act=runday]'),'Saturday: the match, nothing to run, and no empty staff card');
ok(!g.has('.callweek'),'no day strip on HQ');
// fans
reboot(base());hq();ok(g.d.querySelectorAll('.call [data-act=fanev]').length===3,'the three fan events are right there');const f0=S().fans;g.click('.call [data-act=fanev]:not([disabled])');ok(S().fans>f0&&S().day===3,'a fan event from HQ: +'+(S().fans-f0)+' fans and a day used');tips();ok(!g.has('.call[data-call=fans]'),'and it is done for the week: the card goes');
ok(/900|9\d\d|1,\d{3}/.test(g.d.querySelector('#fans').textContent)&&!g.d.querySelector('#fans').hidden,'fans sit beside the cash');
{const x=base({fanD:-85});reboot(x);hq();ok(/−85/.test(g.d.querySelector('#fans .down').textContent),'a losing week shows a minus');}
{const x=base({trophies:[0,0,0,0,0,0],unlocked:0,fans:0,merch:0,lad:null});delete x.fanD;x.hired={coach:0,tech:0,scout:0,pit:0,mgr:0,trainer:0,field:0};x.staff=Object.assign({},x.hired);reboot(x);hq();ok(g.d.querySelectorAll('.call.locked,.coachcard.locked').length===2&&!g.has('[data-act=room][data-k=office]')&&!g.has('[data-act=fanev]'),'early on, staff and fans are locked with what opens them');}
// finance
reboot(base());hq();g.click('[data-tab=fin]');tips();ok(g.has('.bkrow')&&/The books/.test(g.text()),'Finance opens the books');g.click('[data-act=books][data-k=bs]');ok(g.d.querySelector('[data-tab=fin]').getAttribute('aria-current')==='true','and stays on Finance');
{const x=base({week:1});reboot(x);tips();g.click('[data-tab=fin]');ok(/Week 2|week 2/.test(g.text())&&!g.has('.bkrow'),'week one: Finance is locked until week 2');}
// one coach: his plan and his ideas are one card, and Team day has no second Coach button
{const x=base();x.players[0].health=25;reboot(x);hq();const c=g.d.querySelector('.coachcard');ok(/Rest /.test(c.textContent)&&/uses 1 day/.test(c.textContent)&&/free/.test(c.textContent)&&!g.has('.call [data-k=coach]'),'the coach says: '+c.querySelector('.csay').textContent);g.click('.coachcard [data-act=day-go]');ok(S().day===3&&S().players[0].health>25,'Follow his plan plays the day and rests the tired one');}
// the three highest events, best prize first
{reboot(base());hq();const w=[...g.d.querySelectorAll('.call[data-call=event] .fanbtn:not(.liveplay) span')].map(e=>+(e.textContent.match(/\$([\d,]+)/)||[0,'0'])[1].replace(/,/g,''));ok(w.length===3&&w.every((v,k)=>!k||w[k-1]>=v),'three events, biggest prize first: '+w.join(', '));}
// the newspaper prints what happened
{const x=base({paper:null});reboot(x);hq();ok(/Coming soon/.test(g.d.querySelector('#paper').textContent),'before the first event the paper waits for him');
 g.click('[data-tab=events]');tips();const b=[...g.d.querySelectorAll('[data-act=enter]')].find(e=>!e.disabled);b.click();tips();let q=0;while(g.has('[data-act=sim]')&&q++<6){g.click('[data-act=sim]');g.click('[data-act=match-close]')}
 const P=S().paper,l=S().last;ok(P&&P.r.length>=1&&P.r[P.r.length-1].o===l.opp&&P.r[P.r.length-1].a===l.score[0]&&P.r[P.r.length-1].b===l.score[1]&&!!P.won===!!l.won,'the last round in the paper is the match just played: '+JSON.stringify(P.r[P.r.length-1]));
 ok(!P.star||S().players.some(p=>p.name.startsWith(P.star.n)),'the star is one of his players: '+JSON.stringify(P.star));
 if(g.has('[data-act=finish]'))g.click('[data-act=finish]');hq();const h=g.d.querySelector('#paper').textContent;ok(h.includes(l.opp)&&h.includes(l.score[0]+'–'+l.score[1]),'and it is on HQ: '+g.d.querySelector('#paper h2').textContent);}
// the trophy room: what is on the shelf is what he won
{reboot(base({trophies:[0,0,0,0,0,0],unlocked:0,steps:{},lad:null}));hq();ok(!g.d.querySelector('#view .hqshelf')&&g.d.querySelector('#tabs .tro'),'no trophies on HQ: the room has its own place in the side bar');}
{reboot(base({trophies:[2,1,0,0,0,0],steps:{town:1}}));hq();g.click('#tabs .tro');ok(g.d.querySelectorAll('.caseart .cup').length===3&&/case-0/.test(g.d.querySelector('.casebg').src)&&/Won ×2/.test(g.text())&&g.d.querySelectorAll('.plate').length===13,'the room: the garage shelf, three trophies, thirteen plates');g.click('[data-act=room][data-k=""]');ok(g.has('#todayhq'),'and back to HQ');}
{const all={town:1,tri:1,gate:1,border:1,coast:1,conti:1,champs:1};reboot(base({trophies:[1,1,1,1,1,1],unlocked:5,steps:all}));hq();g.click('#tabs .tro');ok(g.d.querySelectorAll('.caseart .cup').length===13&&/case-2/.test(g.d.querySelector('.casebg').src),'all thirteen fit in the champions\' case');
 const left=[...g.d.querySelectorAll('.caseart .cup')].map(e=>e.style.left+e.style.top);ok(new Set(left).size===13,'each on its own spot');
 reboot(base({trophies:[1,1,1,1,0,0],unlocked:4,steps:{town:1,tri:1,gate:1,border:1,coast:1}}));hq();g.click('#tabs .tro');ok(g.d.querySelectorAll('.caseart .cup').length===9&&/case-1/.test(g.d.querySelector('.casebg').src),'the oak case holds the middle of the career');}
{reboot(base({trophies:[1,1,1,0,0,0],steps:{},newCup:'t2'}));hq();ok(g.d.querySelectorAll('.cupnew .cup.drop').length===1&&/State Cup/.test(g.d.querySelector('.cupnew').textContent)&&/oak case/.test(g.d.querySelector('.cupnew').textContent),'a new trophy drops in, and says he moved up to the oak case');g.click('[data-act=cup-ok]');ok(!g.has('.cupnew')&&!S().newCup,'once');}
{const x=base({trophies:[0,0,0,0,0,0],unlocked:0,steps:{}});x.players.forEach(p=>{p.spd=p.acc=p.sta=95});const keep=JSON.stringify(x);let won=false;for(let n=0;n<8&&!won;n++){reboot(JSON.parse(keep));hq();g.click('[data-tab=events]');tips();const b=[...g.d.querySelectorAll('[data-act=enter]')].find(e=>!e.disabled&&e.dataset.i==='0');b.click();tips();let q=0;while(g.has('[data-act=sim]')&&q++<6){g.click('[data-act=sim]');g.click('[data-act=match-close]')}won=S().trophies[0]>0;}
 ok(won&&S().newCup==='t0','winning the Backyard Brawl for real puts its trophy up next');if(g.has('[data-act=finish]'))g.click('[data-act=finish]');g.click('[data-tab=hq]');ok(g.has('.cupnew .cup.drop'),'and it drops in back at HQ');}
{// the paper is the week: real things done in the game are in it
reboot(base({wkNews:null,labDone:[{k:'mask',f:'mask',lv:2}],labDry:0,fanEvWk:0}));hq();const P=()=>g.d.querySelector('#paper').textContent;ok(/Masks v2 is out/.test(P()),'the paper reports what the Lab finished');
const fan=g.d.querySelector('[data-act=fanev]:not([disabled])');ok(!!fan,'a fan event to hold');const n=fan.querySelector('b').textContent;fan.click();tips();hq();ok(P().includes(n),'and the fan event he held: '+n)}
ok(g.errs.length===0,'no page errors '+g.errs.join(' | '));
