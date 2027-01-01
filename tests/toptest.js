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
const st=t.world.st,ids=Object.keys(st).map(Number);ok(ids.length>0&&ids.every(w=>w>=56&&w<84),'the State players in this week\'s matches were credited ('+ids.length+')');
if(g.has('[data-act=finish]'))g.click('[data-act=finish]');tips(g);t=g.S();const k2=Object.keys(t.world.st).map(Number);
ok(new Set(k2.map(w=>Math.floor(w/28))).size===6&&k2.length>=100,'when the week ends the other divisions have played too ('+k2.length+' players)');
const tg=k2.reduce((x,w)=>x+t.world.st[w][3],0),pts=k2.reduce((x,w)=>x+t.world.st[w][2],0);ok(tg/pts>0.3&&tg/pts<1,'about the right number of tags a point ('+(tg/pts).toFixed(2)+')');
ok(JSON.stringify(t.world).length<6000,'the save grows by little ('+JSON.stringify(t.world).length+' letters)');
ok(!g.errs.length,'no page errors '+g.errs.join());process.exit(0);
