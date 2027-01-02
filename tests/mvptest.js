// The MVP of every tournament each week, streaks, fans and fame, rivals, the paper and the player card.
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const src=f=>fs.readFileSync(f,'utf8');
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const store={};let skew=0;
function boot(){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.matchMedia=()=>({matches:true});w.addEventListener('error',e=>errs.push(e.message));for(const k in store)w.localStorage.setItem(k,store[k]);w.HTMLMediaElement.prototype.play=()=>Promise.resolve();const real=w.Date.now.bind(w.Date);w.Date.now=()=>real()+skew;}});
  const w=dom.window,d=w.document;return {w,d,errs,click:s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()},has:s=>!!d.querySelector(s),text:()=>d.querySelector('#view').textContent,keep(){for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);store[k]=w.localStorage.getItem(k)}}};}
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
const K='paintball-manager-v1';
let g=boot();g.d.defaultView.__team='Leaguers';g.click('[data-act=start]');
['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]'].forEach(s=>{if(g.has(s))g.click(s)});
const S=()=>JSON.parse(g.w.localStorage.getItem(K));
const reboot=st=>{store[K]=JSON.stringify(st);g=boot()};
const tips=()=>{for(let i=0;i<6;i++){const t=g.d.querySelector('[data-act=tip-ok]');if(t)t.click();const b=g.d.querySelector('#toast [data-act=toast-ok]');if(b)b.click()}};

const PB=g.w.PB;
// the score itself
{const pt=(winner,outs)=>({winner,outs:outs.map(([who,by])=>({who,by}))});
 let b=PB.mvpOf([pt(0,[[3,0],[4,0],[5,1],[0,3],[1,3]])],3);ok(b.i===0&&b.sc===25,'two tags and a point won beat one tag: '+JSON.stringify(b));
 b=PB.mvpOf([pt(0,[[3,0],[4,1],[5,2],[0,3],[1,3]])],3);ok(b.i===2&&b.sc===30,'the last one standing in a won point gets the big bonus');
 b=PB.mvpOf([pt(1,[[3,0],[0,4],[1,5],[2,5]])],3,0);ok(b.side===0&&b.at===0,'one team can be asked for alone');
 ok(PB.mvpPay('fans',5,0,1)>3*PB.mvpPay('fans',4,0,1)&&PB.mvpPay('fans',1,0,1)<PB.mvpPay('fans',2,0,1),'bigger events pay more, and the World Cup is the big jump');
 ok(PB.mvpPay('fans',5,0,2)===500&&PB.mvpPay('fans',5,0,5)===800&&PB.mvpPay('fans',5,0,50)===800,'a streak adds a quarter a week and stops at double');
 ok(PB.fame({tags:10,mf:150},0,0)===PB.fame({tags:10},0,0)+150,'an MVP adds to fame');}
const set=(st,v)=>st.players.forEach(p=>{p.spd=p.acc=p.sta=v;p.health=100;p.inj=null});
let st=S();st.trophies[0]=1;st.unlocked=2;st.cash=90000;st.day=1;st.fans=500;st.week=5;set(st,97);reboot(st);tips();
const L0=S().lg;ok(!S().mvp,'an old save with no MVPs loads');g.click('[data-tab=hq]');ok(!g.d.querySelector('.pmvp'),'and the paper simply leaves them out');
function week(v,f){let s=S();set(s,v);if(f)f(s);reboot(s);tips();g.click('[data-tab=team]');tips();if(g.has('[data-act=runweek]'))g.click('[data-act=runweek]');tips();
 s=S();set(s,v);reboot(s);tips();
 g.click('[data-tab=events]');tips();g.click('[data-act=lg-enter][data-n="3"]');const a=S();g.click('[data-act=sim]');const b=S();if(g.has('[data-act=match-close]'))g.click('[data-act=match-close]');tips();g.click('[data-act=finish]');tips();return {a,b,c:S()};}
const names=s=>s.mvp.wk.l.map(r=>r.e);
// a win in the league
let r,tries=0,base=S();do{reboot(JSON.parse(JSON.stringify(base)));r=week(97)}while(!(r.b.last.won&&r.b.mvp.now[0].me)&&++tries<15);
{const x=r.b.mvp.now[0],p=r.b.players.find(q=>q.name===x.n);ok(x.me&&x.lg&&p.car.mvp===1&&p.car.mf>0&&x.f>0&&p.soc>0,'your player is the league MVP: fans, followers and fame');
 const n=names(r.c);ok(n.length===new Set(n).size&&n.length===11,'the week ends with one MVP for each of the ten tournaments held, and the league: '+n.length);
 ok(!n.includes('World Cup'),'the grand ones wait for finals week');ok(r.c.mvp.now.length===0&&r.c.mvp.wk.w===5,'the new week starts a clean list');
 g.click('[data-tab=hq]');const t=g.d.querySelector('.pmvp').textContent;ok(t.includes(x.n)&&/MVPs of the Week/.test(t)&&g.d.querySelectorAll('.pmvps')[0].children.length===3&&/All 11/.test(t),'the paper leads with yours, three in view, the rest behind a tap');
 g.click('[data-tab=team]');g.click(`[data-act=open-player][data-id="${p.id}"]`);ok(/MVP once/.test(g.d.querySelector('.bmvp').textContent)&&/State League/.test(g.d.querySelector('.bmvp').textContent),'and it is on his player card');}
// streak
{const s=S(),B=s.mvp.wk.l[0],b0=S();tries=0;let q;do{reboot(JSON.parse(JSON.stringify(b0)));r=week(97,z=>{z.players.forEach(p=>z.mvp.run['p'+p.id]={w:z.week-1,n:2})});q=r.b.mvp.now[0]}while(!q.me&&++tries<15);
 ok(q.s===3&&q.f===PB.mvpPay('fans',2,1,3),'a third week in a row counts as three and pays more');g.click('[data-tab=hq]');ok(/3 weeks running/.test(g.d.querySelector('.pmvp').textContent),'and the paper says so');}
// missing a week ends it
{const z=S();z.lg.wk=1;z.lg.res=[];z.mvp.run={};z.players.forEach(p=>z.mvp.run['p'+p.id]={w:z.week-2,n:4});base=z;tries=0;do{reboot(JSON.parse(JSON.stringify(base)));r=week(97)}while(!r.b.mvp.now[0].me&&++tries<15);ok(r.b.mvp.now[0].s===1,'a week off ends a streak')}
// rivals
{const z=S();z.lg.wk=1;z.lg.res=[];z.riv={c:{}};z.lg.sched=[0,0,1,2,3,1,2,3];const tm=z.lg.rivals[0].world;for(let k=0;k<7;k++)z.riv.c[tm*7+k]=1;base=z;tries=0;
 do{reboot(JSON.parse(JSON.stringify(base)));r=week(1)}while(r.b.last.won&&++tries<15);
 const on=r.c.riv.on;ok(on&&on.l===2&&Math.floor(on.wid/7)===tm,'a second loss to the same star makes a rival');
 g.click('[data-tab=hq]');ok(/Rematch This Saturday/.test(g.d.querySelector('.priv').textContent)&&g.d.querySelector('.priv').textContent.includes(PB.worldPlayer(on.wid).name),'the paper hypes the rematch before it happens');
 const b0=S();
 {tries=0;do{reboot(JSON.parse(JSON.stringify(b0)));r=week(1)}while(r.b.last.won&&++tries<15);ok(r.b.riv.on.l===3,'losing again keeps it going')}
 tries=0;do{reboot(JSON.parse(JSON.stringify(b0)));r=week(97)}while(!r.b.last.won&&++tries<15);
 ok(!r.b.riv.on&&r.b.riv.done.f===PB.MVP.rival[2]*2&&r.b.riv.c[on.wid]==null,'a win settles it, with double the extra fans');g.click('[data-tab=hq]');ok(/Rivalry Settled/.test(g.d.querySelector('.priv').textContent),'and the paper says so');}
// a tournament you go out of early still has an MVP from its own final, and the bracket agrees with it
{const z=S();z.lg.wk=3;z.day=1;z.unlocked=2;z.steps={town:1};set(z,1);base=z;tries=0;let t;
 do{reboot(JSON.parse(JSON.stringify(base)));tips();g.click('[data-tab=events]');tips();const b=[...g.d.querySelectorAll('[data-act=enter][data-i="0"]')].find(x=>!x.disabled);b.click();tips();g.click('[data-act=sim]');t=S().tour}while(!(t&&t.done&&t.rounds.length===2)&&++tries<15);
 const x=S().mvp.now[0],f=t.rounds[1].res[0];ok(t.rounds.length===2&&x&&x.e==='Backyard Brawl'&&!x.me&&x.n,'out in the semifinal: the MVP comes from the final you missed: '+x.n);ok((f.sa>f.sb?f.a:f.b)===t.champ,'and the bracket still has the same winner');}
ok(!g.errs.length,'no errors '+g.errs.join('|'));console.log('ALL OK');process.exit(0);
