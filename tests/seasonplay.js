// The league season from 150: growing rivals, one team to beat, home and away, the playoffs, what they pay, the trophy, and
// who goes up. Plays whole seasons by pressing the real buttons, with strong and weak teams.
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const src=f=>fs.readFileSync(f,'utf8');
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const K='paintball-manager-v1',store={};let skew=0;
function boot(){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:false}));w.localStorage.setItem('paintball-manager-news','999');for(const k in store)w.localStorage.setItem(k,store[k]);w.HTMLCanvasElement.prototype.getContext=()=>new Proxy({},{get:(t,k)=>k==='measureText'?()=>({width:10}):k==='createLinearGradient'||k==='createRadialGradient'?()=>({addColorStop(){}}):()=>{},set:()=>true});w.addEventListener('error',e=>errs.push(e.message))}});
  const w=dom.window,d=w.document;return {w,d,errs,click:s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);if(b.disabled)throw new Error('disabled '+s);b.click()},has:s=>!!d.querySelector(s),text:()=>d.querySelector('#view').textContent}}
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
let g=boot();const S=()=>JSON.parse(g.w.localStorage.getItem(K)),reboot=st=>{st.t=Date.now()+(skew+=1e6);store[K]=JSON.stringify(st);g=boot();tips()};
const tips=()=>{for(let i=0;i<8;i++){['[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=pop-ok]'].forEach(s=>{if(g.has(s))g.d.querySelector(s).click()})}};
const PB=()=>g.w.PB,CAL='LLCLLSLLTLLG';
g.d.querySelector('#team-name').value='Seasoners';g.click('[data-act=start]');['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]'].forEach(s=>{if(g.has(s))g.click(s)});
let st0=S();st0.trophies=[1,1,0,0,0,0];st0.unlocked=2;st0.week=3;st0.cash=20000;st0.wins=9;const fresh=JSON.stringify(st0);
const sim=()=>{g.click('[data-act=sim]');if(g.has('[data-act=skip]'))g.click('[data-act=skip]');if(g.has('[data-act=match-close]'))g.click('[data-act=match-close]');tips();g.click('[data-tab=events]');tips()};
const seen={title:0,final:0,semi:0,out:0,up:0,stay:0,home:0,away:0};
const need=()=>!(seen.title&&seen.final&&seen.semi&&seen.out&&seen.up&&seen.stay);
for(let run=0;run<30&&(run<3||need());run++){
  const lvl=[97,70,45,97,60,40,85][run%7];let st=JSON.parse(fresh);st.gid='run'+run;st.players.forEach(p=>{p.spd=p.acc=p.sta=lvl;p.health=100});reboot(st);
  const say=run<3?ok:(c,m)=>{if(!c)throw new Error('FAIL: '+m)};
  const L0=S().lg;say(L0.v===2&&L0.div===2,'run '+run+', skill '+lvl+': a State season');
  let guard=0,first={},boss=null,homes={};
  while(S().lg.yr===1&&S().lg.wk<12&&guard++<14){const L=S().lg,k=CAL[L.wk-1];g.click('[data-tab=hq]');tips();S().players.forEach(()=>{});
    {const s2=S();s2.players.forEach(p=>{p.health=100;p.inj=null});reboot(s2)}
    g.click('[data-act=runweek]');tips();g.click('[data-tab=events]');tips();
    if(k==='L'){const no=[...CAL].slice(0,L.wk).filter(x=>x==='L').length,i=L.sched[no-1];(homes[i]=homes[i]||[]).push(no%2?'H':'A');const c0=S().cash;
      const s3=S();s3.players.forEach(p=>{p.health=100;p.inj=null});reboot(s3);g.click('[data-tab=events]');g.click('[data-act=lg-enter]');const t=S().tour,r=t.entrants[1].rating;
      say(t.gnd===(no%2?'h':'a')&&g.has('.groundbar.'+(no%2?'home':'away')),'match '+no+': '+(no%2?'home':'away')+', '+t.field.name);
      if(first[i]!=null)say(r>first[i],'  met again, he is better: '+first[i]+' then '+r);else first[i]=r;
      const c1=S().cash;sim();const L2=S().lg;say(S().last.cash===(L2.res[no-1]?910:260),'  paid '+S().last.cash);g.click('[data-act=finish]');tips()}
    else g.click('[data-act=week-end]');tips()}
  say(Object.values(homes).every(v=>v.slice().sort().join('')==='AH'),'every rival once at home, once away');
  let L=S().lg;say(L.wk===12&&L.po,'finals week, and the playoffs are set');g.click('[data-tab=hq]');tips();
  if(L.po.in){const me=L.po.seeds.indexOf(-1);say(g.has('[data-act=po-enter]'),'you are seed '+(me+1)+': the playoffs are on HQ');
    const s4=S();s4.players.forEach(p=>{p.health=100;p.inj=null});reboot(s4);g.click('[data-act=runweek]');tips();g.click('[data-tab=events]');tips();
    say(g.d.querySelector('[data-act=week-end]').disabled&&[...g.d.querySelectorAll('[data-act=enter]')].every(b=>b.disabled),'nothing else on Saturday until they are played');
    g.click('[data-act=po-enter]');let t=S().tour;say(t.po&&t.entrants.length===4&&t.entrants[1].seed===4-me&&t.gnd===(me<2?'h':'a'),'semifinal: seed '+(me+1)+' v '+t.entrants[1].seed+', '+(me<2?'home':'away'));seen[me<2?'home':'away']++;
    const tr=JSON.stringify(S().trophies);sim();let round=0;while(!S().tour.done&&round++<3){t=S().tour;say(t.gnd===(t.entrants[0].seed<t.entrants[1].seed?'h':'a'),'final: seed '+t.entrants[1].seed+', '+t.gnd);sim()}
    L=S().lg;const won=S().lg.pocash,pl=L.po.place;say(L.po.done===1&&pl>=1,'played out: place '+pl+', champion '+L.po.champ+', paid '+won);
    say(won===(pl===1?1560*2+10400:pl===2?1560+3640:2080),'  the right money');say(JSON.stringify(S().trophies)===tr,'  no tournament trophy by mistake');
    if(pl===1){seen.title++;say(S().lgCups[2]===1&&S().newCup==='l2'&&S().tlog[1].L2===1,'  a State League trophy, in this season\'s log');say(S().lg.invite!=null,'  champions are invited to a grand tournament')}else seen[pl===2?'final':'semi']++;
    g.click('[data-act=finish]');tips();say(!S().tour&&S().day===6&&S().lg.wk===12,'it is still Saturday of finals week');
    if(pl===1){g.click('[data-tab=hq]');tips();say(g.has('.cupnew img[src*="l2.webp"]'),'  the trophy is shown');g.click('[data-act=cup-ok]');g.click('.hqshelf');say(g.has('.lgshelf img[src*="l2.webp"]')&&/State League/.test(g.text()),'  and stands on the league shelf');g.click('[data-act=room]')}
  }else{seen.out++;say(L.po.done&&L.po.champ,'fifth: the playoffs went on without you, '+L.po.champ+' won');g.click('[data-act=runweek]');tips()}
  const b4=S().lg,T=[{w:b4.w,l:b4.l,me:1}].concat(b4.rivals).sort((a,b)=>b.w/(b.w+b.l)-a.w/(a.w+a.l)||b.w-a.w||(b.me?1:0)-(a.me?1:0)),pos=T.findIndex(x=>x.me)+1;
  g.click('[data-tab=events]');tips();g.click('[data-act=week-end]');tips();const a=S(),up=pos===1||b4.po.place===1;
  say(a.lg.yr===2&&a.lg.div===(up?3:2)&&!!a.lgLast.promo===up,'season over, finished '+pos+(b4.po.place===1?', champions':'')+': '+(up?'up to Regional':'staying in State'));seen[up?'up':'stay']++;
  say(!g.errs.length,'no page errors '+g.errs.join('|'));
}
ok(!need(),'seen between them: '+JSON.stringify(seen));
// the gear that comes with a league title: won, given, swapped, taken back, handed back by leaving; and what it does
{const st=JSON.parse(fresh);st.lgCups=[1,0,1,0,0,0];st.newCup='l2';reboot(st);const P=i=>S().players[i],pb=PB();g.click('[data-tab=hq]');tips();
  ok(/Silver Spikes/.test(g.d.querySelector('.cupnew').textContent),'the day he wins the State League the Silver Spikes come with it');g.click('.cupnew [data-act=won-go]');
  ok(g.d.querySelectorAll('.wonbox').length===6&&g.d.querySelectorAll('.wonbox.locked').length===4&&g.d.querySelectorAll('.wonbox.open').length===1,'the Won tab: six pieces, four still locked, the new one open');
  const a=P(0).id,b=P(1).id,c0=S().cash;g.click('[data-act=won-give][data-k=l2][data-id="'+a+'"]');ok(P(0).won==='l2'&&S().cash===c0,'given, for nothing');
  g.click('[data-act=won-open][data-k=l0]');g.click('[data-act=won-give][data-k=l0][data-id="'+b+'"]');ok(P(1).won==='l0','a second piece to a second player');
  g.click('[data-act=won-open][data-k=l0]');g.click('[data-act=won-give][data-k=l0][data-id="'+a+'"]');ok(P(0).won==='l0'&&P(1).won==='l2','give his piece to another carrier and they swap: nobody has two');
  g.click('[data-act=won-open][data-k=l0]');g.click('[data-act=won-give][data-k=l0][data-id="'+a+'"]');ok(!P(0).won,'tap him again and it is taken back');
  {const s=S();s.players=s.players.filter(p=>p.id!==b);s.lineup=s.players.slice(0,3).map(p=>p.id);reboot(s);g.click('[data-tab=shop]');tips();g.click('[data-act=bay-seg][data-k=won]');ok(/Give it to a player/.test(g.d.querySelector('[data-act=won-open][data-k=l2]').textContent),'a player who leaves hands it back')}
  const p=Object.assign({},P(0),{won:undefined,health:100,age:22,inj:null}),w=k=>Object.assign({},p,{won:k}),gear={cleats:0,mask:0},eff=q=>pb.effective(q,p.pref,gear,null,0),e0=eff(p);
  ok(eff(w('l2')).spd===e0.spd+3&&eff(w('l0')).sta===e0.sta+3&&eff(w('l5')).acc===e0.acc+3&&3<pb.GEAR_STEP,'+3 Speed, Stamina or Accuracy: less than one step of bought gear');
  ok(eff(w('l1')).run>e0.run&&pb.airOf(w('l1'),null)>pb.airOf(p,null),'the Copper Tank keeps him shooting, in Sim and in 3D');ok(Math.abs(pb.injuryRisk(w('l3'),0)/pb.injuryRisk(p,0)-.5)<1e-9,'the Knee Pads halve the injury risk');
  ok(pb.energyCost(w('l4'),'match')>pb.energyCost(p,'match')&&pb.energyCost(w('l4'),'work')===pb.energyCost(p,'work'),'the Midnight Jersey saves energy in a match ('+pb.energyCost(p,'match')+' to '+pb.energyCost(w('l4'),'match')+') and nowhere else');
  ok(!g.errs.length,'no page errors')}
// a season from before 150 that is already in finals week gets its playoffs, and keeps the old way up
{const st=JSON.parse(fresh);reboot(st);const s=S();delete s.lg.v;s.lg.wk=12;s.lg.w=5;s.lg.l=3;s.lg.res=[1,1,1,1,1,0,0,0];s.lg.rivals.forEach((r,i)=>{r.w=i===0?6:2;r.l=i===0?0:4});reboot(s);ok(S().lg.po&&S().lg.po.in&&S().lg.po.seeds[1]===-1,'an old season in finals week: playoffs made, you are second');
  const q=S();q.lg.po={seeds:q.lg.po.seeds,in:1,done:1,champ:'X',place:3};q.day=6;reboot(q);g.click('[data-tab=events]');g.click('[data-act=week-end]');ok(S().lg.div===3,'and second place still goes up this once')}
process.exit(0);
