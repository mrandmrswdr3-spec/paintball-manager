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
{const p=PB.hostPlan({size:1,inv:1,purse:1,refs:1,prep:1,tix:1},{tier:3,fans:3000,stands:2,conc:2});
 ok(p.size===8&&p.tier===3&&p.stars===3&&p.crowd===800&&p.seats===800&&p.want>800&&p.cost===720&&p.purse===3900&&p.entry===5600&&p.gate===4000&&p.food===2400&&p.take===12000,'Regional, 8 league teams, standard everything, $5: a full house of 800, $12,000 in, $720 + $3,900 purse out');
 const q=PB.hostPlan({size:0,inv:0,purse:0,refs:0,prep:0,tix:0},{tier:3,fans:3000,stands:0,conc:0});ok(q.cost===0&&q.gate===0&&q.crowd===60&&q.stars===1&&q.tier===2,'the cheapest event: local clubs, volunteers, free tickets, standing room for 60');
 const b=PB.hostPlan({size:1,inv:2,purse:2,refs:2,prep:2,tix:2},{tier:3,fans:3000,stands:3,conc:3});ok(b.tier===4&&b.stars===5&&b.entry===0&&b.cost>5000&&b.crowd>p.crowd,'big names: stronger teams who are paid to come, five stars, a bigger crowd');
 ok(PB.hostPlan({tix:2},{tier:3,fans:3000,stands:3,conc:0}).crowd<PB.hostPlan({tix:0},{tier:3,fans:3000,stands:3,conc:0}).crowd,'dearer tickets, smaller crowd');
 ok(JSON.stringify(PB.hostPick({size:9,inv:'x'}))===JSON.stringify(PB.hostPick(null)),'bad choices fall back to the standard plan');}
// no field: locked
{let st=S();st.trophies=[1,1,1,0,0,0];st.unlocked=3;st.cash=40000;st.fans=3000;st.day=6;reboot(st);tips();
 let s=S();s.lg.wk=5;reboot(s);tips();g.click('[data-tab=events]');tips();
 ok(/Host your own/.test(g.text())&&/Build a field at your complex first/.test(g.text())&&!g.has('[data-act=host-go]'),'without a field at the complex, hosting is locked and says why');}
// with a complex: plan it on a weekend with no league match
{let st=S();st.cx={lv:{field:2,stands:2,conc:2},jobs:[],crew:1};st.lg.wk=5;st.day=6;st.cash=40000;reboot(st);tips();g.click('[data-tab=events]');tips();
 ok(g.has('#hostcard')&&g.d.querySelectorAll('[data-act=host-set]').length===17&&/Bayou Invitational/.test(g.text()),'the host card: six choices, seventeen options, named the Bayou Invitational');
 g.click('[data-act=host-set][data-k=size][data-v="1"]');tips();
 const div=S().lg.div,ctx={tier:div,fans:S().fans,stands:2,conc:2},plan=PB.hostPlan({size:1},ctx);
 ok(g.d.querySelector('#hostcard').textContent.includes(plan.crowd.toLocaleString('en-US'))&&g.d.querySelector('[data-act=host-set][data-k=size][data-v="1"]').getAttribute('aria-pressed')==='true','picking 8 teams updates the plan: crowd '+plan.crowd);
 const c0=S().cash;g.click('[data-act=host-go][data-n="3"]');tips();let s=S();Object.assign(plan,s.tour.host.plan);   // the stands now earn by his own menu
 ok(s.tour&&s.tour.host&&s.tour.host.size===8&&s.tour.entrants.length===8&&s.tour.tier===div&&c0-s.cash===plan.cost+plan.purse,'announced: 8 teams, '+(plan.cost+plan.purse)+' paid now (costs and the purse set aside)');
 ok(s.lg.hosted===1&&/Bayou Invitational/.test(g.text())&&/Your event · crowd of/.test(g.text()),'the match screen is your own event');
 ok((s.wk.items||[]).filter(i=>i.c==='Hosting'&&i.d==='out').reduce((t,i)=>t+i.v,0)===plan.cost+plan.purse,'costs are on the books under Hosting');
 // play it out: lose the first match
 const tr0=s.trophies.join(),f0=s.fans;force=0;
 let st2=S();st2.players.forEach(p=>{p.spd=20;p.acc=20;p.sta=20;p.health=0});st2.markers=[];reboot(st2);tips();g.click('[data-tab=events]');tips();
 g.click('[data-act=sim]');if(g.has('[data-act=match-close]'))g.click('[data-act=match-close]');tips();s=S();
 console.log('   dbg',JSON.stringify({done:s.tour.done,res:s.tour.result,won:s.tour.host.won,round:s.tour.round,last:s.last&&[s.last.won,s.last.score]}),g.errs.join('|')); ok(s.tour.done&&s.tour.result!=='champ'&&s.tour.host.won===false,'a team of 20s loses the first match of its own tournament');
 ok(s.cash===st2.cash+plan.take&&/Host's report/.test(g.text())&&/Purse paid to/.test(g.text()),'the gate, entry fees and food still come in: +$'+plan.take+', and the purse goes to the winners');
 ok(s.trophies.join()===tr0&&s.fans!==f0,'no trophy changes hands; the crowd moves the fans');
 g.click('[data-act=finish]');tips();g.click('[data-tab=events]');tips();
 ok((S().pnl.items||[]).some(i=>i.c==='Hosting'&&i.d==='in'),'the income is on last week\'s statement');}
// the same season: not again
{let st=S();st.lg.wk=5;st.day=6;reboot(st);tips();g.click('[data-tab=events]');tips();
 ok(/this season's is done/.test(g.text())&&!g.has('[data-act=host-go]'),'one a season');}
// win your own event: the purse comes back, and no trophy or unlock comes with it (the dice can still upset a 99 team on rental markers, so try again from the same morning; 12 tries failed by chance in a full run on 12/28, so 60)
{let st=S();delete st.lg.hosted;st.lg.wk=5;st.day=6;st.cash=40000;st.tour=null;st.players.forEach(p=>{p.spd=99;p.acc=99;p.sta=99;p.health=100;delete p.inj});const morning=JSON.stringify(st);
 let s=null,n=0,plan=null,c0=0,tr0='',un0=0,tries=0;
 while(tries++<60){reboot(JSON.parse(morning));tips();g.click('[data-tab=events]');tips();
  g.click('[data-act=host-set][data-k=size][data-v="0"]');tips();plan=PB.hostPlan({size:0},{tier:S().lg.div,fans:S().fans,stands:2,conc:2});
  c0=S().cash;tr0=S().trophies.join();un0=S().unlocked;g.click('[data-act=host-go][data-n="3"]');tips();plan=S().tour.host.plan;
  n=0;while(S().tour&&!S().tour.done&&n++<5){g.click('[data-act=sim]');if(g.has('[data-act=match-close]'))g.click('[data-act=match-close]');tips()}
  s=S();if(s.tour.result==='champ')break}
 ok(s.tour.done&&s.tour.result==='champ'&&s.tour.host.won===true&&n===2,'a team of 99s wins its own 4-team event in two matches (try '+tries+')');
 {const H=(s.wk.items||[]).filter(i=>i.c==='Hosting'),inn=H.filter(i=>i.d==='in').reduce((t,i)=>t+i.v,0),out=H.filter(i=>i.d==='out').reduce((t,i)=>t+i.v,0);
  ok(inn-out===plan.take-plan.cost&&H.some(i=>/your team won it/.test(i.l)),'the purse came back: the event made take minus costs, $'+(plan.take-plan.cost)+' (in '+inn+', out '+out+')');ok(s.cash-c0>=plan.take-plan.cost,'and the cash is there');}
 ok(s.trophies.join()===tr0&&s.unlocked===un0&&s.hostWins===1,'no trophy for the case and nothing unlocked; it counts as a hosted win');
 ok(/You won your own tournament/.test(g.text())&&/the purse stayed home/.test(g.text()),'the result screen says so');
 g.click('[data-act=finish]');tips();ok(!S().tour&&(S().week||1)>1,'and the week closes as usual');}
// league weekend: no hosting
{let st=S();delete st.lg.hosted;st.lg.wk=1;st.day=6;reboot(st);tips();g.click('[data-tab=events]');tips();
 ok(/Not on a league weekend/.test(g.text())&&[...g.d.querySelectorAll('[data-act=host-go]')].every(b=>b.disabled),'not on a league weekend');}
ok(g.errs.length===0,'no page errors '+g.errs.join(' | '));
