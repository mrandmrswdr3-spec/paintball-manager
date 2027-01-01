const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const src=f=>fs.readFileSync(f,'utf8');
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const store={};let skew=0;
function boot(){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.matchMedia=()=>({matches:true});w.addEventListener('error',e=>errs.push(e.message));for(const k in store)w.localStorage.setItem(k,store[k]);w.HTMLMediaElement.prototype.play=()=>Promise.resolve();const real=w.Date.now.bind(w.Date);w.Date.now=()=>real()+skew;}});
  const w=dom.window,d=w.document;return {w,d,errs,click:s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()},has:s=>!!d.querySelector(s),text:()=>d.querySelector('#view').textContent,keep(){for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);store[k]=w.localStorage.getItem(k)}}};}
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
const K='paintball-manager-v1';
let g=boot();g.d.querySelector('#team-name').value='Bayou Bandits';g.click('[data-act=start]');
['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]'].forEach(s=>{if(g.has(s))g.click(s)});
const S=()=>JSON.parse(g.w.localStorage.getItem(K));
const reboot=st=>{store[K]=JSON.stringify(st);g=boot()};
const tips=()=>{for(let i=0;i<8;i++){['[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=tour-skip]','[data-act=news-ok]'].forEach(s=>{const t=g.d.querySelector(s);if(t)t.click()})}};
const pop=()=>g.d.querySelector('#pop');
let st=S();st.trophies=[2,1,1,1,0,0];st.unlocked=4;st.cash=60000;st.fans=3000;st.merch=1;st.wins=30;st.day=2;st.cx={lv:{field:2,stands:2,conc:2,gym:1,shop:1},jobs:[],crew:1};
st.hired={coach:2,tech:1,scout:1,pit:0,mgr:2,trainer:0,field:1};st.staff=Object.assign({},st.hired);st.sponsors=['s0','s1'];reboot(st);tips();
// the word budget: explanations live behind the "?" now, so no screen may drift back into a page of text
const words=t=>t.replace(/\s+/g,' ').trim().split(' ').filter(Boolean).length;
const explaining=()=>{const v=g.d.querySelector('#view');let ex=0;v.querySelectorAll('.muted, p').forEach(e=>{if(!e.closest('button')&&!(e.parentElement.closest('.muted, p')))ex+=words(e.textContent)});return ex};
const seen={},budget=(label,max)=>{const n=explaining();g.d.querySelectorAll('#view [data-act=info]').forEach(b=>{seen[b.dataset.k]=1});ok(n<=max,label+': '+n+' explaining words (budget '+max+')')};
g.click('[data-tab=hq]');tips();budget('HQ',60);
g.click('[data-tab=team]');tips();budget('Team, players',40);
g.click('[data-act=team-tab][data-k=careers]');tips();budget('Team, careers',60);
g.click('[data-act=team-tab][data-k=staff]');tips();budget('Team, staff',130);
g.click('[data-act=team-tab][data-k=sponsors]');tips();budget('Team, sponsors and fans',90);
g.click('[data-tab=hq]');tips();g.click('[data-act=open-player][data-id="'+S().players[0].id+'"]');tips();budget('Player card',100);
g.click('[data-tab=shop]');tips();budget('Gear, markers',25);g.click('[data-act=bay-seg][data-k=gear]');tips();budget('Gear, team gear',70);
g.click('[data-tab=cx]');tips();budget('Complex',80);
{let s2=S();s2.day=6;s2.lg.wk=5;reboot(s2);tips();g.click('[data-tab=events]');tips();budget('Tournaments',135);}
// every "?" on those screens opens a card that says something, and closes again
const keys=Object.keys(seen);ok(keys.length>=10,'there are '+keys.length+' info buttons across the screens: '+keys.join(', '));
{g.click('[data-tab=events]');tips();ok(pop().hidden,'no pop-up until one is asked for');
 g.click('[data-act=info][data-k=tourn]');ok(!pop().hidden&&/How it works/.test(pop().textContent)&&/Tournaments/.test(pop().textContent)&&/invite only/.test(pop().textContent),'the Tournaments "?" opens a card with the rules');
 ok(!!pop().querySelector('[data-act=pop-ok]'),'it has a Got it button');g.click('[data-act=pop-ok]');ok(pop().hidden,'and closes');
 g.click('[data-act=info][data-k=host]');ok(/Your seating caps the crowd/.test(pop().textContent),'the hosting "?" explains hosting');g.click('[data-act=pop-ok]');
 g.click('[data-act=info][data-k=league]');ok(/wild card/.test(pop().textContent),'the league "?" explains the season');g.click('[data-act=pop-ok]');
 g.click('[data-tab=team]');tips();g.click('[data-act=team-tab][data-k=staff]');tips();g.click('[data-act=info][data-k=staff]');ok(/There is no top level/.test(pop().textContent),'the staff "?" explains staff');g.click('[data-act=pop-ok]');}
// a title is celebrated
{let st=S();st.lg.wk=5;st.day=6;st.tour=null;st.players.forEach(p=>{p.spd=99;p.acc=99;p.sta=99;p.health=100});const morning=JSON.stringify(st);let s=null,tries=0;
 while(tries++<15){reboot(JSON.parse(morning));tips();g.click('[data-tab=events]');tips();g.click('[data-act=enter][data-i="0"][data-n="3"]');tips();
  let n=0;while(S().tour&&!S().tour.done&&n++<5){g.click('[data-act=sim]');if(g.has('[data-act=match-close]'))g.click('[data-act=match-close]');tips()}
  s=S();if(s.tour.result==='champ')break}
 ok(s.tour.result==='champ','won the Backyard Brawl (try '+tries+')');
 ok(!pop().hidden&&/Champions!/.test(pop().textContent)&&/Backyard Brawl/.test(pop().textContent)&&/prize money/.test(pop().textContent),'a pop-up says Champions!, which tournament and the prize');
 ok(pop().querySelectorAll('.confetti i').length>=30,'with confetti');
 g.click('[data-act=pop-ok]');ok(pop().hidden,'Continue closes it');ok(/Champions!/.test(g.text()),'the tournament screen is underneath');}
// a promotion is celebrated
{let st=S();st.tour=null;st.lg.wk=10;st.lg.w=8;st.lg.l=0;st.lg.rivals.forEach(r=>{r.w=1;r.l=7});st.lg.invite=null;st.day=6;const d0=st.lg.div;reboot(st);tips();g.click('[data-tab=events]');tips();
 g.click('[data-act=week-end]');tips();for(let k=0;k<9&&g.has('[data-act=off-next]');k++){g.click('[data-act=off-next]');tips();g.click('[data-tab=events]')}const s=S();ok(s.lg.yr>=2&&s.lg.div===d0+1,'the season ended and the team went up a division');
 ok(!pop().hidden&&/Promoted!/.test(pop().textContent)&&/League/.test(pop().textContent),'a pop-up says Promoted! and where to');g.click('[data-act=pop-ok]');for(let k=0;k<4&&!pop().hidden;k++)g.click('[data-act=pop-ok]');ok(pop().hidden,'and closes');}
ok(g.errs.length===0,'no page errors '+g.errs.join(' | '));
