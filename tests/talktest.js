// Home and away in the league, and league talk: each rival once at home and once away, the right field for each, and
// captains who only say what is true.
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const src=f=>fs.readFileSync(f,'utf8');
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const K='paintball-manager-v1',store={};let skew=0;
function boot(){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:false}));w.localStorage.setItem('paintball-manager-news','999');for(const k in store)w.localStorage.setItem(k,store[k]);w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:(t,k)=>k==='measureText'?()=>({width:10}):k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop(){}}):()=>{},set:()=>true});w.matchMedia=w.matchMedia||(()=>({matches:false,addEventListener(){}}));w.addEventListener('error',e=>errs.push(e.message))}});
  const w=dom.window,d=w.document;return {w,d,errs,click:s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()},has:s=>!!d.querySelector(s),text:()=>d.querySelector('#view').textContent}}
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
let g=boot();const S=()=>JSON.parse(g.w.localStorage.getItem(K)),reboot=st=>{st.t=Date.now()+(skew+=1000);store[K]=JSON.stringify(st);g=boot();tips()};
const tips=()=>{for(let i=0;i<6;i++){['[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=pop-ok]'].forEach(s=>{if(g.has(s))g.click(s)})}};
g.d.querySelector('#team-name').value='Talkers';g.click('[data-act=start]');['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]'].forEach(s=>{if(g.has(s))g.click(s)});
let st=S();st.trophies[0]=1;st.trophies[1]=1;st.unlocked=2;st.week=3;st.cash=20000;st.players.forEach(p=>{p.spd=p.acc=p.sta=80;p.health=100});reboot(st);
const CAL='LLCLLSLLTLLG',where={};let no=0,guard=0,replied=0;
while(S().lg.yr===1&&guard++<14){
  const L=S().lg,k=CAL[L.wk-1];g.click('[data-tab=hq]');tips();
  if(k!=='L'){ok(g.has('#talk'),'week '+L.wk+', no match: the last captain is still on the league card');g.click('[data-act=runweek]');tips();g.click('[data-tab=events]');g.click('[data-act=week-end]');tips();continue}
  no++;const home=no%2===1,r=L.rivals[L.sched[no-1]].name;(where[r]=where[r]||[]).push(home?'H':'A');
  ok(g.text().includes((home?'Home vs ':'Away at ')+r),'match '+no+': HQ says '+(home?'home':'away')+' against '+r);
  const said=g.d.querySelector('#talk').textContent;ok(said.includes(r)&&g.d.querySelectorAll('[data-act=talk]').length===3,'  their captain speaks, three replies');
  const first1=L.sched.indexOf(L.sched[no-1]),again=first1!==no-1;
  if(again)ok(L.res[first1]?/You beat us|You won the first|We remember|You talked big/.test(said):/We beat you|Same result|You lost at home/.test(said),'  second meeting: he has the first result right');
  if(!replied++){const b=JSON.stringify(Object.assign(S(),{t:0}));g.click('[data-act=talk][data-n="2"]');ok(g.d.querySelectorAll('#talk .said').length===3&&!g.has('[data-act=talk]'),'  one reply, one answer, then it is over');
    const a=S(),c=JSON.parse(b);ok(a.lg.rep.b1===2&&a.cash-a.wk.ach===c.cash-(c.wk.ach||0)&&JSON.stringify(a.players)===JSON.stringify(c.players),'  a reply changes no money and no player');reboot(S());ok(g.d.querySelectorAll('#talk .said').length===3,'  the reply is still there after a reload')}
  g.click('[data-act=runweek]');tips();g.click('[data-tab=events]');tips();ok(g.has('.tag.ground.'+(home?'home':'away')),'  the match card is marked');
  g.click('[data-act=lg-enter]');const t=S().tour;ok(t.gnd===(home?'h':'a')&&(home?t.field.home===1&&t.field.len===1:!t.field.home&&t.field.name.startsWith(r)),'  played on '+t.field.name);
  ok(g.has('.groundbar.'+(home?'home':'away')),'  the bar is over the match');
  g.click('[data-act=sim]');ok(g.has('.groundbar'),'  and over the match being played');if(g.has('[data-act=skip]'))g.click('[data-act=skip]');if(g.has('[data-act=match-close]'))g.click('[data-act=match-close]');tips();g.click('[data-tab=events]');tips();
  const L2=S().lg,w=L2.res[no-1],sc=L2.sc[no-1],post=g.d.querySelector('#talk').textContent;ok((sc[0]>sc[1])===!!w,'  score kept '+sc);
  if(!again){const m=post.match(/See you in week (\d+)/);let c=0,wk=0;const last=L2.sched.lastIndexOf(L2.sched[no-1]);[...CAL].forEach((x,i)=>{if(x==='L'&&++c===last+1)wk=i+1});ok(m&&+m[1]===wk,'  "see you in week '+wk+'" is the right week')}
  if(/One point/.test(post))ok(Math.abs(sc[0]-sc[1])===1,'  "one point" was one point');
  g.click('[data-act=finish]');tips();
}
ok(no===8&&Object.values(where).length===4&&Object.values(where).every(v=>v.slice().sort().join('')==='AH'),'every rival once at home and once away: '+JSON.stringify(where));
ok(!g.errs.length,'no page errors '+g.errs.join('|'));process.exit(0);
