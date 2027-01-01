// Seasons: a World Cup title ends the season, puts a cup in the case, and makes the next season harder and richer.
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const src=f=>fs.readFileSync(f,'utf8');
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const store={};
function boot(){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.localStorage.setItem('paintball-manager-classic','1');w.matchMedia=()=>({matches:true});w.addEventListener('error',e=>errs.push(e.message));for(const k in store)w.localStorage.setItem(k,store[k]);w.HTMLMediaElement.prototype.play=()=>Promise.resolve();}});
  const w=dom.window,d=w.document;return {w,d,errs,click:s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()},has:s=>!!d.querySelector(s)};}
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
const K='paintball-manager-v1';
let g=boot();g.d.querySelector('#team-name').value='Kings';g.click('[data-act=start]');
['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]'].forEach(s=>{if(g.has(s))g.click(s)});
if(g.has('[data-act=runweek]'))g.click('[data-act=runweek]');
// make them world-beaters with every event open, as an old save that already holds one World Cup
const st=JSON.parse(g.w.localStorage.getItem(K));
st.players.forEach(p=>{p.spd=p.acc=p.sta=p.str=p.tw=p.com=99;p.health=100;p.mood=90});const best=k=>Object.values(g.w.PB.ITEM).filter(i=>i.slot===k).sort((x,y)=>y.price-x.price)[0].id;st.markers.forEach(m=>{m.model='m5';g.w.PB.PART_SLOTS.forEach(k=>m[k]=best(k))});st.unlocked=5;st.cash=900000;st.trophies=[1,1,1,1,1,1];delete st.season;delete st.cups;delete st.s0;
store[K]=JSON.stringify(st);
g=boot();
let S=()=>JSON.parse(g.w.localStorage.getItem(K));
ok(g.w.PB.season===2&&g.w.PB.TIERS[5].rating===96&&g.w.PB.TIERS[5].prize===42000,'old save with one World Cup opens in season 2: rating 96, prize $42,000');
g.click('[data-tab=cx]');g.click('[data-act=cx-room][data-k=trophy]');if(g.has?g.has('[data-act=cx-case]'):g.d.querySelector('[data-act=cx-case]'))g.click('[data-act=cx-case][data-i="0"]');ok(g.d.querySelector('.caseframe')&&/World Cup/.test(g.d.querySelector('#view').textContent),'the trophy case, at the Complex, shows the cup already won');g.click('[data-tab=hq]');
let tries=0,won=false,paidText='';
while(tries++<60&&!won){
  const cur=S();
  if(cur.cash<50000){cur.cash=900000;cur.t=Date.now()+1e6}
  g.click('[data-tab=events]');
  if(g.has('[data-act=finish]')){g.click('[data-act=finish]');continue}
  g.click('[data-tab=hq]');if(!g.has('[data-act=runweek]'))g.click('[data-tab=team]');if(g.has('[data-act=runweek]'))g.click('[data-act=runweek]');g.click('[data-tab=events]');
  if(g.has('[data-act=runweek]')||(!g.has('[data-act=enter]')&&!g.has('[data-act=sim]'))){g.click('[data-tab=hq]');if(!g.has('[data-act=runweek]'))g.click('[data-tab=team]');if(g.has('[data-act=runweek]'))g.click('[data-act=runweek]');g.click('[data-tab=events]')}
  if(!g.has('[data-act=sim]')){const b=[...g.d.querySelectorAll('[data-act=enter]')].filter(x=>!x.disabled).pop();if(!b){console.log(g.d.querySelector('#view').textContent.slice(0,500),[...g.d.querySelectorAll('button[data-act]')].map(x=>x.dataset.act+(x.disabled?'!':'')).join(' '));throw new Error('cannot enter')}b.click()}
  let n=0;while(g.has('[data-act=sim]')&&n++<6){g.click('[data-act=sim]');g.click('[data-act=match-close]')}
  const now=S();if(tries<8)console.log('try',tries,now.week,now.tour?[now.tour.tier,now.tour.done,now.tour.result,now.tour.round]:null,now.wins,now.losses,now.cash);if(now.tour&&now.tour.done&&now.tour.result==='champ'&&now.tour.tier===5){won=true;g.click('[data-tab=events]');paidText=g.d.querySelector('#view').textContent}
  else if(g.has('[data-act=finish]'))g.click('[data-act=finish]');
}
ok(won,'won the World Cup within '+tries+' tries at season-2 strength');
const a=S();
ok(a.season===3&&a.cups.length===2&&a.cups[1].s===2&&a.cups[1].w>=3,'season moved to 3 and a season-2 cup with its record is in the case');
ok(/\$42,000 prize money/.test(paidText)&&/Season 2 champions/.test(paidText)&&/Season 3/.test(paidText),'result screen shows the prize actually paid and announces season 3');
ok(g.w.PB.TIERS[5].rating===97&&g.w.PB.TIERS[5].prize===49000,'season 3 World Cup: rating 97, prize $49,000');
g.click('[data-act=finish]');g.click('[data-tab=hq]');
g.click('[data-tab=cx]');g.click('[data-act=cx-room][data-k=trophy]');{const T=[...g.d.querySelectorAll('[data-act=cx-case]')],i=T.findIndex(b=>b.textContent==='Season 2');ok(/Season 3/.test(g.d.querySelector('#view').textContent)&&i>=0,'the trophy room has a case for season 2 and season 3');T[i].click();ok(/World Cup/.test(g.d.querySelector('.plates').textContent),'the new World Cup is in the season 2 case')}g.click('[data-tab=hq]');
ok(a.ach&&a.ach.s2!=null,'Back to back achievement earned');
ok(!g.errs.length,'no page errors '+g.errs.join('|'));
