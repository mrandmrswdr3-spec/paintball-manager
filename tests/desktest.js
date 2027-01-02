// From your staff on HQ: every button a staff member offers does what it says, on the spot, and the panel holds only what is there.
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const src=f=>fs.readFileSync(f,'utf8');
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const store={};let skew=0;
function boot(){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.matchMedia=()=>({matches:true});w.addEventListener('error',e=>errs.push(e.message));for(const k in store)w.localStorage.setItem(k,store[k]);w.HTMLMediaElement.prototype.play=()=>Promise.resolve();const real=w.Date.now.bind(w.Date);w.Date.now=()=>real()+skew;}});
  const w=dom.window,d=w.document;return {w,d,errs,click:s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()},has:s=>!!d.querySelector(s),text:()=>d.querySelector('#view').textContent,keep(){for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);store[k]=w.localStorage.getItem(k)}}};}
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
const K='paintball-manager-v1';
let g=boot();g.d.defaultView.__team='Desk Lads';g.click('[data-act=start]');
const tips=()=>{for(let i=0;i<12;i++){const b=['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]','[data-act=tip-ok]','[data-act=toast-ok]','[data-act=pop-ok]','[data-act=news-ok]','[data-act=save-later]','[data-act=cup-ok]'].map(s=>g.d.querySelector(s)).find(Boolean);if(!b)return;b.click()}};tips();
const S=()=>JSON.parse(g.w.localStorage.getItem(K));let seed=S();
const load=mut=>{const s=JSON.parse(JSON.stringify(seed)),PB=g.w.PB;Object.assign(s,{wins:30,losses:9,cash:600000,fans:5000,week:9,day:6,trophies:[1,1,1,0,0,0],steps:{town:1,tri:1,gate:1,border:1},unlocked:3,staff:{coach:0,tech:0,scout:0,pit:0,mgr:0,trainer:0,field:0},hired:{coach:0,tech:0,scout:0,pit:0,mgr:0,trainer:0,field:0},crew:{},sponsors:[],tour:null,openSeen:3,moodSeen:1,seen:{team:1,shop:1,staff:1,mood:1,events:1,cx:1,careers:1,sponsors:1,fans:1,labs:1,books:1,league:1,fin:1,shoe:1,labmask:1,labmark:1,lab:1}});
  s.players.forEach(p=>{p.health=90;p.mood=80});mut(s);s.t=Date.now()+1e7*(++skew);for(const k in store)delete store[k];store[K]=JSON.stringify(s);g=boot();tips();g.click('[data-tab=hq]');tips()};
const open=k=>{const b=g.d.querySelector('.dk[data-desk='+k+']');if(!b)return null;if(b.getAttribute('aria-expanded')==='false')b.click();return g.d.querySelector('.dkopen')};
const have=(s,k,n=1)=>{s.staff[k]=n;s.hired[k]=n;if(k!=='field')s.crew[k]={n:'Pat Test',lv:n,xp:0}};
// the scout on a league Saturday: nothing he cannot do
load(s=>have(s,'scout',2));const L=S().lg;let kind=L?'league':'open';
{const p=open('scout'),bs=p?[...p.querySelectorAll('[data-act=advice]')].filter(b=>/^Enter/.test(b.textContent)):[];
 if(bs.length){const n=bs[0].textContent;bs[0].click();tips();ok(S().tour&&!S().tour.done&&g.d.querySelector('#tabs [data-tab=events]').getAttribute('aria-current')==='true','Saturday: '+n+' enters it and opens the event')}
 else ok(true,'a '+kind+' Saturday with no event to enter: the scout offers none')}
load(s=>{});seed=S();      // now he has a league to walk through
// every week of the season, and a team with no league: an Enter button always enters
const tried={};for(const lgOn of [1,0])for(const wk of lgOn?[1,3,6,12]:[1])for(const day of [1,6])for(const inv of wk===12?[4,5]:[5]){const set=()=>load(s=>{have(s,'scout',3);s.day=day;s.unlocked=5;s.trophies=[1,1,1,1,1,0];s.steps={town:1,tri:1,gate:1,border:1,coast:1,conti:1,champs:1};s.cash=9e6;s.market=[];s.players.forEach(p=>{p.spd=p.acc=p.sta=p.str=p.tw=p.com=95});if(!lgOn)s.lg=null;else if(s.lg){s.lg.wk=wk;s.lg.sp=1;s.lg.invite=inv}});
 set();const p=open('scout'),bs=p?[...p.querySelectorAll('[data-act=advice]')].map((x,i)=>i):[];for(const i of bs){set();const b=[...open('scout').querySelectorAll('[data-act=advice]')][i],n=b.textContent;if(!/^Enter/.test(n))continue;b.click();if(!S().tour)throw new Error('FAIL: week '+wk+' day '+day+': '+n+' did nothing');tried[n]=(tried[n]||0)+1}}
console.log('   tried',JSON.stringify(tried));ok(Object.keys(tried).some(k=>/World Cup/.test(k))&&Object.keys(tried).length>=3,'every Enter the scout offers goes in, the World Cup too');
// signing and resting on the spot
load(s=>{have(s,'scout',2);s.day=2;s.players.forEach(p=>{p.spd=p.acc=p.sta=40});s.market=(s.market||[]).slice(0,1).map(p=>Object.assign(p,{spd:90,acc:90,sta:90,str:90}))});
{const p=open('scout'),b=p&&[...p.querySelectorAll('[data-act=advice]')].find(x=>/^Sign /.test(x.textContent));if(S().market.length){ok(!!b,'a player who would start: a Sign button');const n=S().players.length;b.click();tips();ok(S().players.length===n+1&&/signed/.test(g.text()),'one tap signs him, and the card says so')}}
load(s=>{s.day=2;have(s,'scout',1);s.players[0].health=20;s.lineup=s.lineup||[];s.lineup[0]=s.players[0].id});
{const p=open('team');ok(p&&/Rest .* today/.test(p.textContent),'a worn out player: rest him from here');p.querySelector('[data-act=advice]').click();tips();ok(S().jobs[S().players[0].id]==='rest'&&/rests today/.test(g.text())&&!g.d.querySelector('.dk[data-desk=team]'),'done on the spot, and his card goes away')}
load(s=>{have(s,'pit',1);s.day=2;s.unlocked=5;s.trophies=[1,1,1,1,1,0]});
{const p=open('pit');if(p){const b=p.querySelector('[data-act=advice]');ok(/Upgrade the crew/.test(b.textContent),'the pit crew asks for its upgrade, with the price');b.click();tips();ok(S().staff.pit===2,'and gets it')}}
// only what is there
load(s=>{have(s,'mgr',1);s.day=6});ok(!/Staff meeting/.test(g.text())&&g.d.querySelectorAll('.callgrid.one .call').length===1,'Saturday: one Play card across, no second staff card');
load(s=>{s.day=2;s.fanEvWk=s.week});ok(!g.d.querySelector('.call[data-call=fans]')&&g.d.querySelector('.callgrid.two'),'the fan event is done: its card goes and the others spread out');
ok(g.errs.length===0,'no page errors '+g.errs.join(' | '));
