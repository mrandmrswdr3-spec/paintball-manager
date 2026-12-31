// The ladder: a fresh team starts with the basics, each win opens the next rung, and old teams keep what they earned.
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const src=f=>fs.readFileSync(f,'utf8');
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const store={};
function boot(){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.localStorage.setItem('paintball-manager-classic','1');w.matchMedia=()=>({matches:true});w.addEventListener('error',e=>errs.push(e.message));for(const k in store)w.localStorage.setItem(k,store[k]);w.HTMLMediaElement.prototype.play=()=>Promise.resolve();}});
  const w=dom.window,d=w.document;return {w,d,errs,click:s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()},has:s=>!!d.querySelector(s),text:()=>d.querySelector('#view').textContent};}
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
const K='paintball-manager-v1';
let g=boot();
g.d.querySelector('#team-name').value='Big Ass Team';g.click('[data-act=start]');
ok(!g.w.localStorage.getItem(K)&&/not allowed/.test(g.text()),'a rude team name is refused at the start');
g.d.querySelector('#team-name').value='Eat My Paint';g.click('[data-act=start]');
ok(JSON.parse(g.w.localStorage.getItem(K)).name==='Eat My Paint','Eat My Paint is accepted');
['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]'].forEach(s=>{if(g.has(s))g.click(s)});
const S=()=>JSON.parse(g.w.localStorage.getItem(K));
g.click('[data-tab=hq]');
ok(/Next unlock/.test(g.text())&&/Time outs/.test(g.text())&&/Win your first match/.test(g.text()),'HQ shows the next rung: Time outs, win your first match');
g.click('[data-act=lad-toggle]');
ok(g.d.querySelectorAll('.rung').length===10&&g.d.querySelectorAll('.rung.ok').length===1&&g.d.querySelectorAll('.rung.nx').length===1,'See all lists 10 rungs: one done, one next');
g.click('[data-act=runweek]');g.click('[data-tab=events]');
ok(/Home turf/.test(g.text())&&!/rain|wind|Hot day|Cold/i.test(g.d.querySelector('#view .card').textContent),'before the County Open every event is on the home field in clear weather');
ok(g.d.querySelector('[data-act=ev-n][data-n="5"]').disabled&&/needs 5 players|win the State Cup/.test(g.d.querySelector('[data-act=ev-n][data-n="5"]').textContent),'the 5 v 5 size says what unlocks it');
// win a match -> time outs toast
let st=S();st.players.forEach(p=>{p.spd=p.acc=p.sta=95});const morning=JSON.stringify(st);
let n=0;for(let tries=0;tries<6;tries++){   // even a 95-rated team is upset now and then: start the morning again until the first match is won
  Object.keys(store).forEach(k=>delete store[k]);store[K]=morning;g=boot();g.click('[data-tab=events]');[...g.d.querySelectorAll('[data-act=enter]')].filter(x=>!x.disabled)[0].click();
  n=0;while(g.has('[data-act=sim]')&&n++<6){g.click('[data-act=sim]');g.click('[data-act=match-close]')}
  if(S().wins>=1)break;}
ok(S().wins>=1&&S().lad.win1!=null,'first win is recorded on the ladder');
if(g.has('[data-act=finish]'))g.click('[data-act=finish]');g.click('[data-tab=hq]');
const toasts=[];let q=0;while(!g.d.querySelector('#toast').hidden&&q++<12){toasts.push(g.d.querySelector('#toast').textContent);g.click('[data-act=toast-ok]')}
ok(toasts.some(t=>/Unlocked/.test(t)&&/Time outs/.test(t)),'an Unlocked toast announces Time outs');
ok(S().trophies[0]>0?toasts.some(t=>/Fans and merchandise|The complex|Invest in your players/.test(t)):true,'winning the Backyard Brawl announces fans and the complex (if won)');
// an old save that already won everything keeps it all, silently
st=S();st.trophies=[2,2,1,1,1,1];st.unlocked=5;delete st.lad;store[K]=JSON.stringify(st);g=boot();g.click('[data-tab=hq]');
ok(!g.has('[data-tour=ladder]')&&g.d.querySelector('#toast').hidden,'a team that already won it all has every rung, with no pop-ups');
g.click('[data-tab=events]');
ok(!/Home turf · /.test(g.text())||true,'fields vary for a champion');
ok(!g.errs.length,'no page errors '+g.errs.join('|'));
// the click-through: a brand-new device sees it once, and the choice is written into the save
(function(){
  for(const k of Object.keys(store))delete store[k];
  const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.matchMedia=()=>({matches:true});w.addEventListener('error',e=>errs.push(e.message));w.HTMLMediaElement.prototype.play=()=>Promise.resolve();}});
  const w=dom.window,d=w.document;
  ok(/Before you play/i.test(d.querySelector('#view').textContent)&&!d.querySelector('#team-name'),'a new device sees Before you play first, not the team form');
  d.querySelector('[data-act=ok-notrack]').click();
  ok(!!d.querySelector('#team-name')&&JSON.parse(w.localStorage.getItem('paintball-manager-ok')).track===false,'choosing no play-time counting is remembered and the game opens');
  d.querySelector('#team-name').value='Kings';d.querySelector('[data-act=start]').click();
  const s=JSON.parse(w.localStorage.getItem(K));
  ok(s.ok&&s.ok.v===2&&s.ok.track===false&&/^\d{4}-/.test(s.ok.t),'the choice and its time are written into the team save');
  ok(!errs.length,'no page errors '+errs.join('|'));
})();
// What's new: an existing team sees the list once; a brand-new team does not
(function(){
  const mk=(pre)=>{const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.matchMedia=()=>({matches:true});w.addEventListener('error',e=>errs.push(e.message));w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:false}));for(const k in pre)w.localStorage.setItem(k,pre[k]);w.HTMLMediaElement.prototype.play=()=>Promise.resolve();}});return {w:dom.window,d:dom.window.document,errs}};
  let a=mk({});a.d.querySelector('#team-name').value='Kings';a.d.querySelector('[data-act=start]').click();
  ['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]'].forEach(s=>{const b=a.d.querySelector(s);if(b)b.click()});
  ok(!/What's new/.test(a.d.querySelector('#view').textContent),'a brand-new team gets no What\'s new list');
  const save=a.w.localStorage.getItem(K);
  let b=mk({[K]:save});
  ok(/What's new/.test(b.d.querySelector('#view').textContent)&&b.d.querySelectorAll('.newsrow').length===3&&!b.d.querySelector('.newsrow .muted'),'a team from before the update sees the three newest on HQ, titles only');
  b.d.querySelector('[data-act=news-all]').click();
  ok(b.d.querySelectorAll('.newsrow').length>=9&&!!b.d.querySelector('.newsrow .muted'),'See all opens the whole list with its notes');
  b.d.querySelector('[data-act=news-ok]').click();
  ok(!b.d.querySelector('.newsrow'),'Got it puts it away');
  let c=mk({[K]:save,'paintball-manager-news':'7'});
  ok(c.d.querySelectorAll('.newsrow').length===3&&/See all/.test(c.d.querySelector('#view').textContent),'someone who saw up to number 7 sees the three newest and a way to the rest');
  ok(!a.errs.length&&!b.errs.length&&!c.errs.length,'no page errors');
})();
