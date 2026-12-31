const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const src=f=>fs.readFileSync(f,'utf8');
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const store={};let skew=0;
function boot(){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.matchMedia=()=>({matches:true});w.addEventListener('error',e=>errs.push(e.message));for(const k in store)w.localStorage.setItem(k,store[k]);w.HTMLMediaElement.prototype.play=()=>Promise.resolve();const real=w.Date.now.bind(w.Date);w.Date.now=()=>real()+skew;}});
  const w=dom.window,d=w.document;return {w,d,errs,click:s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()},has:s=>!!d.querySelector(s),text:()=>d.querySelector('#view').textContent,keep(){for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);store[k]=w.localStorage.getItem(k)}}};}
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
const K='paintball-manager-v1';
let force=null;
let g=boot();const PB=g.w.PB;g.d.querySelector('#team-name').value='Bayou Bandits';g.click('[data-act=start]');
['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]'].forEach(s=>{if(g.has(s))g.click(s)});
const S=()=>JSON.parse(g.w.localStorage.getItem(K));
const reboot=st=>{store[K]=JSON.stringify(st);g=boot()};
const tips=()=>{for(let i=0;i<8;i++){['[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=tour-skip]'].forEach(s=>{const t=g.d.querySelector(s);if(t)t.click()})}};
const KIND=['L','L','C','L','L','S','L','L','T','L','L','G'];
// engine: the plan
const play=()=>{for(let i=0;i<60&&S().tour&&!S().tour.done;i++){tips();g.click('[data-tab=events]');tips();const b=g.d.querySelector('[data-act=sim]');if(!b)break;b.click();if(g.has('[data-act=match-close]'))g.click('[data-act=match-close]');tips();}};
// a team that has just won the Backyard Brawl: the Town Showdown is next, and the County Open waits for it
{let st=S();st.trophies=[1,0,0,0,0,0];st.unlocked=1;st.cash=40000;st.week=3;st.day=2;reboot(st);tips();st=S();st.day=2;st.week=3;st.players.forEach(p=>{p.spd=95;p.acc=95;p.sta=95;p.health=100});reboot(st);tips();
 g.click('[data-tab=events]');tips();
 ok(g.d.querySelectorAll('[data-step]').length===7&&g.d.querySelectorAll('.tnum').length===13,'Events lists thirteen tournaments: six majors and seven steps');
 ok([...g.d.querySelectorAll('.tnum')].map(x=>x.textContent).join()==='1,2,3,4,5,6,7,8,9,10,11,12,13','numbered one to thirteen in order');
 const town=g.d.querySelector('[data-act=step][data-id=town]');ok(town&&!town.disabled&&/Tire Yard/.test(town.closest('.card').textContent),'Town Showdown is open, at the Tire Yard');
 ok([...g.d.querySelectorAll('[data-act=enter][data-i="1"]')].length===0&&/Win the Town Showdown first/.test(g.text()),'the County Open waits for the Town Showdown');
 ok(g.d.querySelector('[data-act=step][data-id=tri]').disabled&&/Win the County Open first/.test(g.text()),'Tri-County waits for the County Open');
 const c=S().cash;town.click();tips();let t=S().tour;ok(t&&t.step==='town'&&t.side===1&&t.field.map==='tires'&&t.n===3&&t.entrants.length===4,'entering: a one-day event on the tire field, four teams');
 ok(/Town Showdown/.test(g.text()),'the match screen names it');
 let w=0;for(let k=0;k<12&&!(S().steps||{}).town;k++){play();if(S().tour){g.click('[data-tab=events]');tips();if(g.has('[data-act=finish]'))g.click('[data-act=finish]');tips();}
   if(!(S().steps||{}).town){let r=S();r.day=2;r.cash=40000;reboot(r);tips();g.click('[data-tab=events]');tips();g.click('[data-act=step][data-id=town]');tips();}}
 const s=S();ok(s.steps&&s.steps.town>=1&&s.trophies.join()==='1,0,0,0,0,0','winning it is recorded; it is not a trophy for the case');
 let r=S();r.tour=null;r.day=2;reboot(r);tips();g.click('[data-tab=events]');tips();
 ok(g.d.querySelectorAll('[data-act=enter][data-i="1"]').length>0&&!/Win the Town Showdown first/.test(g.text()),'and now the County Open can be entered');}
// a team already past it keeps what it had
{let st=S();st.steps={};st.trophies=[1,1,1,0,0,0];st.unlocked=3;st.tour=null;st.day=2;reboot(st);tips();g.click('[data-tab=events]');tips();
 ok(g.d.querySelectorAll('[data-act=enter][data-i="1"]').length>0&&g.d.querySelectorAll('[data-act=enter][data-i="2"]').length>0,'a team that already holds later trophies is not locked out of anything');}
ok(g.errs.length===0,'no page errors '+g.errs.join(' | '));
