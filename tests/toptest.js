// The fixed world and the Top players page.
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const src=f=>fs.readFileSync(f,'utf8');const PB=require('./engine.js');
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};const K='paintball-manager-v1';
const all=[].concat(...PB.WORLD.map(t=>t.players));
ok(PB.WORLD.length===24&&all.length===168&&new Set(all.map(p=>p.name)).size===168&&all.every((p,i)=>p.wid===i&&PB.worldPlayer(i)===p),'24 teams, 168 players, no two with one name');
ok(all.every(p=>p.car.m>=2&&p.age>=18&&p.age<40&&[p.spd,p.acc,p.sta].every(v=>v>=20&&v<=97)),'everyone has a past, an age and sane skills');
[3,5,7,10].forEach(n=>ok(JSON.stringify(PB.worldTeam(9,n))===JSON.stringify(PB.worldTeam(9,n))&&PB.worldTeam(9,n).players.length===n,n+' a side: the same team every time'));
{const r=PB.rng(4);let real=0,bad=0;for(let i=0;i<300;i++)PB.genOpponents(r,PB.TIERS[i%6],3,3).forEach(o=>{const w=PB.WORLD.find(t=>t.name===o.name);if(w){real++;if(JSON.stringify(PB.worldTeam(w.i,3).players)!==JSON.stringify(o.players))bad++}});ok(real>300&&!bad,'a world name in a tournament is always that team ('+real+' met)')}
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
function boot(save){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){const L=w.localStorage;L.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:false}));L.setItem('paintball-manager-news','999');if(save)L.setItem(K,JSON.stringify(save));w.matchMedia=()=>({matches:true});w.addEventListener('error',e=>errs.push(e.message));w.HTMLMediaElement.prototype.play=()=>Promise.resolve();}});
  const w=dom.window,d=w.document;return{w,d,errs,S:()=>JSON.parse(w.localStorage.getItem(K)),has:s=>!!d.querySelector(s),click:s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()}}}
const tips=g=>{for(let i=0;i<12;i++)['ob-skip','ob-pick','tour-skip','tip-ok','toast-ok','pop-ok','news-ok','lg-ok'].forEach(a=>{const b=g.d.querySelector('[data-act='+a+']');if(b)b.click()})};
let g=boot();g.d.querySelector('#team-name').value='Mine';g.click('[data-act=start]');tips(g);let s=g.S();
// an older save, part-way through a season against made-up rivals
Object.assign(s,{ob:0,trophies:[1,1,0,0,0,0],unlocked:2,wins:12,losses:3,week:5,openSeen:3,moodSeen:1});
const fake=i=>({name:'Old '+i,style:'rush',players:PB.genOpponents(PB.rng(i),PB.TIERS[2],1,5)[0].players.map(p=>({name:p.name,spd:p.spd,acc:p.acc,sta:p.sta,rof:1,run:.4,fp:4})),drop:2,rating:60,w:i,l:1});
s.lg={yr:1,div:2,wk:2,rivals:[0,1,2,3].map(fake),sched:[0,1,2,3,1,2,3,0],w:1,l:0,sp:null,invite:null,champ:0,res:[1]};
g=boot(s);tips(g);g.click('[data-tab=team]');tips(g);
g.click('[data-act=team-tab][data-k=recruits]');ok(g.has('.agent')&&!g.has('#topcard'),'the Recruit tab opens on the free agents');g.click('[data-act=rec-tab][data-k=top]');
const rows=()=>[...g.d.querySelectorAll('.tprow')],num=r=>+r.querySelector('.ovr').textContent.replace(/,/g,''),nm=r=>r.querySelector('.pname b').textContent;
ok(rows().length>=10&&rows().slice(0,10).every((r,i,a)=>!i||num(a[i-1])>=num(r)),'the top ten Fronts, best first');
ok(/Signing him opens with contracts/.test(rows()[0].textContent),'a computer team\'s player has a padlock');
g.click('[data-act=top-by][data-k=kd]');ok(rows().slice(0,10).every((r,i,a)=>!i||num(a[i-1])>=num(r)),'sorted by tag ratio');
g.click('[data-act=top-by][data-k=fame]');ok(rows().slice(0,10).every((r,i,a)=>!i||num(a[i-1])>=num(r)),'sorted by fame');
g.click('[data-act=top-all]');const S1=g.S(),f=S1.players.filter(p=>p.pref==='F').length;
ok(rows().length===48+f+(S1.market||[]).filter(p=>p.pref==='F').length,'See all shows every Front: world, yours and free agents');
ok(g.d.querySelectorAll('.tprow.me').length===f,'yours are marked');
const fa=(S1.market||[])[0];g.click('[data-act=top-pos][data-k='+fa.pref+']');g.click('[data-act=top-sign][data-id="'+fa.id+'"]');ok(g.d.querySelector('details.agent[open][data-id="'+fa.id+'"]'),'a free agent opens on his offer');
// play the league match
g.click('[data-tab=events]');tips(g);ok(!/Old [0-3]/.test(g.d.querySelector('#view').textContent)&&/Gravel Gators|Tarp City|Neon Possums|Kneepad Kings/.test(g.d.querySelector('#view').textContent),'the old made-up rivals became the State four');
g.click('[data-act=lg-enter]');tips(g);
g.click('[data-act=sim]');if(g.has('[data-act=match-close]'))g.click('[data-act=match-close]');tips(g);
let t=g.S();ok(t.lg.res[1]!=null,'the league match was played');
PB.worldLoad(t.world);const moved=()=>{const base=[].concat(...PB.WORLD_DATA.map(x=>x[4]));return [].concat(...PB.WORLD.map(x=>x.players)).filter((p,i)=>p.car.m>base[i][5]).map(p=>p.wid)};
let ids=moved();ok(ids.length>0&&ids.every(w=>w>=56&&w<84),'the State players in this week\'s matches were credited ('+ids.length+')');
if(g.has('[data-act=finish]'))g.click('[data-act=finish]');tips(g);t=g.S();PB.worldLoad(t.world);ids=moved();
ok(new Set(ids.map(w=>Math.floor(w/28))).size===6&&ids.length>=100,'when the week ends the other divisions have played too ('+ids.length+' players)');
g.click('[data-tab=hq]');tips(g);g.click('.clublink');ok(g.has('#clubcard')&&/Gear/.test(g.d.querySelector('#clubcard').textContent)&&!/Money/.test(g.d.querySelector('#clubcard').textContent),'a rival opens its card from the standings; no scout, no money');
// version 149 saves kept only stats
{const o=g.S();o.world={st:{60:[5,3,12,9,7]}};const b=PB.WORLD_DATA[8][4][4];PB.worldLoad(o.world);const p=PB.worldPlayer(60);ok(p.car.m===b[5]+5&&p.car.tags===b[8]+9,'a 149 save keeps the stats it had added up')}
// to the last week, then the season turns over
t=g.S();t.lg.wk=12;t.lg.res=[1,1,1,1,1,1,1,1];t.lg.w=8;t.tour=null;t.day=6;t.t=Date.now()+9e5;const names0=JSON.stringify(t.world.pl),yr=t.lg.yr;g=boot(t);tips(g);g.click('[data-tab=events]');tips(g);
if(g.has('[data-act=week-end]:not([disabled])'))g.click('[data-act=week-end]');else{g.click('[data-tab=hq]');g.click('[data-act=runweek]');tips(g);g.click('[data-tab=events]');g.click('[data-act=week-end]')}tips(g);t=g.S();
ok(t.lg.yr===yr+1&&JSON.stringify(t.world.pl)!==names0,'a new season: the world is a year older');
PB.worldLoad(t.world);ok([0,1,2,3,4,5].every(d=>PB.worldDiv(d).length===4)&&t.lg.rivals.every(r=>PB.WORLD[r.world].div===t.lg.div&&PB.WORLD[r.world].name===r.name),'four clubs in every division, and your league is the four in yours');
ok(new Set([].concat(...PB.WORLD.map(x=>x.players)).map(p=>p.name)).size===168&&[].concat(...PB.WORLD.map(x=>x.players)).every((p,i)=>p.wid===i&&p.age<40),'still 168 players, no two alike, nobody over 39');
ok(t.wnews&&t.wnews.l.length>=2&&t.wnews.l.length<=4,'the paper has its lines: '+(t.wnews||{l:[]}).l.join(' '));
g.click('[data-tab=hq]');tips(g);ok(/Around the leagues/.test(g.d.querySelector('#view').textContent),'and prints them');
ok(JSON.stringify(t.world).length<14000,'the world takes '+JSON.stringify(t.world).length+' letters of the save');
// twenty seasons: nobody runs away with it, nobody is ruined
{PB.worldLoad(null);const r=PB.rng(77),form=()=>[0,1,2,3,4,5].map(d=>PB.worldDiv(d).reduce((a,x)=>a+PB.worldTeam(x.i,5).rating,0)/4),f0=form(),win={};let bad=0;
for(let y=0;y<20;y++){const T=[0,1,2,3,4,5].map(d=>PB.worldDiv(d).map(x=>x.i));for(let k=0;k<8;k++)T.forEach(c=>{const o=[[0,1,2,3],[0,2,1,3],[0,3,1,2]][k%3];PB.worldPlay(c[o[0]],c[o[1]],r);PB.worldPlay(c[o[2]],c[o[3]],r)});const z=PB.worldSeason(r);win[z.champ[5]]=(win[z.champ[5]]||0)+1;bad+=PB.WORLD.filter(x=>x.gear+x.staff+x.cx<x.div*3-4).length}
const f1=form();ok(f1.every((v,d)=>Math.abs(v-f0[d])<8),'twenty seasons on, every division is about as strong: '+f1.map(Math.round).join(' '));ok(Math.max(...Object.values(win))<=13&&Object.keys(win).length>=3,'the World title moves about: '+Object.values(win).join(', '));ok(bad<20,'clubs run down in twenty seasons: '+bad)}
ok(!g.errs.length,'no page errors '+g.errs.join());process.exit(0);
