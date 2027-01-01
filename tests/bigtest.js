const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const src=f=>fs.readFileSync(f,'utf8');
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const store={};let skew=0;
function boot(){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.matchMedia=()=>({matches:true});w.addEventListener('error',e=>errs.push(e.message));for(const k in store)w.localStorage.setItem(k,store[k]);w.HTMLMediaElement.prototype.play=()=>Promise.resolve();const real=w.Date.now.bind(w.Date);w.Date.now=()=>real()+skew;}});
  const w=dom.window,d=w.document;return {w,d,errs,click:s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()},has:s=>!!d.querySelector(s),text:()=>d.querySelector('#view').textContent,keep(){for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);store[k]=w.localStorage.getItem(k)}}};}
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
const K='paintball-manager-v1';
let g=boot();const PB=g.w.PB;g.d.querySelector('#team-name').value='Big Squad';g.click('[data-act=start]');
['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]'].forEach(s=>{if(g.has(s))g.click(s)});
const S=()=>JSON.parse(g.w.localStorage.getItem(K));
const reboot=st=>{store[K]=JSON.stringify(st);g=boot()};
const tips=()=>{for(let i=0;i<8;i++){['[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=tour-skip]','[data-act=news-ok]','[data-act=pop-ok]'].forEach(s=>{const t=g.d.querySelector(s);if(t)t.click()})}};
// engine
ok(PB.sizePay(3)===1&&PB.sizePay(5)===1.5&&PB.sizePay(7)===2&&PB.sizePay(10)===2.75,'bigger events pay and cost more: x1, x1.5, x2, x2.75');
{const st={week:8,lineup:[1,2,3],unlocked:1,players:[]},bench={id:9,pref:'F'};
 ok(PB.wantStatus(st,bench,'play').ok===false,'a player who has not played wants playing time');
 ok(PB.wantStatus(st,Object.assign({pw:8,pr:'F'},bench),'play').ok&&PB.wantStatus(st,Object.assign({pw:7,pr:'F'},bench),'play').ok&&!PB.wantStatus(st,Object.assign({pw:6,pr:'F'},bench),'play').ok,'playing this week or last week counts; two weeks ago does not');
 ok(PB.wantStatus(st,Object.assign({pw:8,pr:'F'},bench),'pos').ok&&!PB.wantStatus(st,Object.assign({pw:8,pr:'B'},bench),'pos').ok,'his position counts from the spot he actually played');}
{const o=PB.genOpponents(PB.rng(3),Object.assign({},PB.TIERS[3],{size:4}),3,3),p=PB.genOpponents(PB.rng(3),PB.TIERS[3],3,3);ok(o[0].players[0].fp===p[0].players[0].fp&&o[0].players[0].fp>0,'a hosted event\'s teams carry the markers of their level (fixed: they came with rentals)');}
// four players: only 3 v 3
g.click('[data-tab=events]');tips();
{const b=k=>g.d.querySelector('[data-act=ev-n][data-n="'+k+'"]');ok(b(3)&&!b(3).disabled&&b(5).disabled&&b(7).disabled&&b(10).disabled&&/needs 7 players/.test(b(7).textContent)&&/needs 10 players/.test(b(10).textContent),'with four players only 3 v 3 is open; the others say how many players they need');}
// ten players, State Cup won
{let st=S();const src=st.players.slice();let id=Math.max(...st.players.map(p=>p.id));const prefs=['F','M','B','F','M','B'];
 for(let i=0;st.players.length<10;i++){const o=JSON.parse(JSON.stringify(src[i%src.length]));o.id=++id;o.name='Extra Player'+i;o.pref=prefs[i%6];delete o.num;delete o.car;st.players.push(o)}
 st.nextId=id+1;st.trophies=[1,1,1,0,0,0];st.unlocked=2;st.cash=20000;st.day=6;st.players.forEach(p=>{p.health=90});reboot(st);tips();}
{let st=S();st.lg.wk=5;st.day=6;reboot(st);tips();g.click('[data-tab=events]');tips();
 const b=k=>g.d.querySelector('[data-act=ev-n][data-n="'+k+'"]');ok(!b(5).disabled&&!b(7).disabled&&!b(10).disabled,'with ten players and the State Cup won, every size is open');
 g.click('[data-act=ev-n][data-n="10"]');tips();ok(S().evN===10&&g.d.querySelectorAll('[data-act=enter][data-n="10"]').length>=1&&g.has('[data-act=enter][data-n="3"]'),'10 v 10 is picked for league and hosting; each tournament offers every division at the door');
 const fee3=Math.round(PB.TIERS[1].fee/10)*10,eb=g.d.querySelector('[data-act=enter][data-i="1"][data-n="10"]');
 ok(/10 v 10\s*win \$2,750/.test(eb.textContent)&&new RegExp('Entry \\$'+Math.round(PB.TIERS[1].fee*2.75/10)*10).test(eb.closest('.card').textContent),'County Open at 10 v 10: entry $'+Math.round(PB.TIERS[1].fee*2.75/10)*10+', $2,750 to win');
 const c0=S().cash,wk=S().week||1;eb.click();tips();let s=S();
 ok(s.tour&&s.tour.n===10&&s.tour.entrants[1].players.length===10&&s.lineup10&&s.lineup10.length===10&&new Set(s.lineup10).size===10,'entered: a ten-player lineup was built, and the other teams bring ten');
 ok(/10 v 10/.test(g.text())&&g.has('[data-act=sim]')&&!g.has('[data-act=coach]')&&g.has('[data-act=play3d]'),'the match screen says 10 v 10; it can be simmed or played in 3D (coaching stays 3 and 5 a side)');
 ok(/\d+%/.test(g.d.querySelector('[data-act=sim]').textContent),'a win chance is shown: '+g.d.querySelector('[data-act=sim]').textContent);
 const h0=s.players.map(p=>p.health);g.click('[data-act=sim]');if(g.has('[data-act=match-close]'))g.click('[data-act=match-close]');tips();s=S();
 ok(s.players.every(p=>p.pw===wk&&['F','M','B'].includes(p.pr)),'all ten played this week, each in a spot');
 ok(s.players.every((p,i)=>p.health<h0[i]),'all ten are a little more tired');
 ok(s.players.every(p=>p.car&&p.car.m===1),'all ten have the match on their record');
 const benchId=s.players.find(p=>!s.lineup.includes(p.id)).id;
 let n=0;while(S().tour&&!S().tour.done&&n++<5){g.click('[data-act=sim]');if(g.has('[data-act=match-close]'))g.click('[data-act=match-close]');tips()}
 g.click('[data-act=finish]');tips();
 // the squad field at 10
 g.click('[data-tab=team]');tips();ok(g.d.querySelectorAll('.sqseg:not(.onlist) [data-act=sq-n]').length===4,'the squad field offers 3, 5, 7 and 10');
 g.click('[data-act=sq-n][data-n="10"]');tips();ok(g.d.querySelectorAll('.sqfield .sqp').length===10&&g.d.querySelectorAll('.sqbench .sqp').length===0,'at 10 v 10 all ten stand on the field');
 g.click('[data-act=sq-n][data-n="7"]');tips();ok(g.d.querySelectorAll('.sqfield .sqp').length===7&&g.d.querySelectorAll('.sqbench .sqp').length===3&&S().lineup7.length===7,'at 7 v 7 seven are on the field and three on the bench');
 const before=S().lineup7.slice();g.d.querySelectorAll('.sqfield .sqp')[0].click();g.d.querySelector('.sqbench .sqp').click();tips();ok(JSON.stringify(S().lineup7)!==JSON.stringify(before)&&new Set(S().lineup7).size===7,'a starter and a bench player swap in the 7-player lineup');
 ok(JSON.stringify(S().lineup)===JSON.stringify(s.lineup),'the 3-player lineup is left alone');
 // playing time: the bench player who played is content
 g.click('[data-tab=team]');tips();g.click('[data-act=open-player][data-id="'+benchId+'"]');tips();
 const mgrOn=/Playing time/.test(g.text());if(mgrOn)ok(/Played (this|last) week/.test(g.text()),'a bench player who played in the 10 v 10 has his playing time met');else console.log('   (mood is off until a manager is hired: checked in the engine above)');}
// league match at 7 v 7: the rival brings seven, the same seven every time
{let st=S();st.lg.wk=1;st.day=6;st.tour=null;st.evN=7;reboot(st);tips();g.click('[data-tab=events]');tips();
 const b=g.d.querySelector('[data-act=lg-enter]');ok(b&&b.dataset.n==='7'&&/7 v 7/.test(b.textContent),'the league match button follows the size: 7 v 7');
 b.click();tips();const a=S().tour.entrants[1].players.map(p=>p.name+p.spd).join();ok(S().tour.n===7&&S().tour.entrants[1].players.length===7,'the rival brings seven');
 let s2=S();s2.tour=null;reboot(s2);tips();g.click('[data-tab=events]');tips();g.click('[data-act=lg-enter]');tips();ok(S().tour.entrants[1].players.map(p=>p.name+p.spd).join()===a,'and the same seven every time');
 g.click('[data-act=sim]');if(g.has('[data-act=match-close]'))g.click('[data-act=match-close]');tips();ok(S().tour.done&&/League (win|loss)/.test(g.text()),'the 7 v 7 league match is played and booked');}
ok(g.errs.filter(e=>!/navigation/i.test(e)).length===0,'no page errors '+g.errs.join(' | '));
