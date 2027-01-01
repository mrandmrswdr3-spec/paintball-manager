const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync('index.html','utf8').replace(/\.js\?v=\d+"/g,'.js"').replace('<script src="engine.js"></script>',()=>'<script>'+fs.readFileSync('engine.js','utf8')+'</script>').replace('<script src="game.js"></script>',()=>'<script>'+fs.readFileSync('game.js','utf8')+'</script>').replace('<script src="storage.js"></script>',()=>'<script>'+fs.readFileSync('storage.js','utf8')+'</script>').replace('<script src="advice.js"></script>',()=>'<script>'+fs.readFileSync('advice.js','utf8')+'</script>');
const errs=[];
const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.localStorage.setItem('paintball-manager-classic','1');w.matchMedia=()=>({matches:true});w.addEventListener('error',e=>errs.push(e.message))}});
const w=dom.window,d=w.document;
const click=sel=>{const b=typeof sel==='string'?d.querySelector(sel):sel;if(!b)throw new Error('missing '+sel);if(b.disabled)return false;b.click();return true};
d.querySelector('#team-name').value='Test <b>Team</b>';click('[data-act=color][data-c="#7b3fe4"]');click('[data-act=start]');click('[data-act=ob-skip]');click('[data-act=ob-pick]');click('[data-act=tour-skip]');
console.log('name shown:',d.querySelector('#tname').textContent,'| cash',d.querySelector('#cash').textContent);
let matches=0,tours=0,log=[],adv=0,stuck=0;const useCoach=false;
const S=()=>JSON.parse(w.localStorage.getItem('paintball-manager-v1'));
const fee=()=>w.PB.TIERS[S().unlocked].fee;
for(let n=0;n<400&&tours<200;n++){
  click('[data-tab=hq]');{const o=d.querySelector('[data-act=room][data-k=office]');if(o)o.click()}
  for(let q=0;q<8;q++){const ab=[...d.querySelectorAll('[data-act=advice]')].filter(b=>!/See|Pick|Hire/.test(b.textContent));if(!ab.length)break;const before=w.localStorage.getItem('paintball-manager-v1');ab[0].click();adv++;if(w.localStorage.getItem('paintball-manager-v1')===before){stuck++;break}}
  click('[data-tab=hq]');
  if(d.querySelector('[data-act=runweek]')&&!useCoach){
    if(!d.querySelector('[data-act=job]'))click('[data-tab=team]');
    const st=S();st.players.forEach(p=>{const starter=st.lineup.includes(p.id);const low=['spd','acc','nrv'].sort((a,b)=>p[a]-p[b])[0];click(`[data-act=job][data-id="${p.id}"][data-j=${starter?low:'work'}]`);if(p.health<55)click(`[data-act=job][data-id="${p.id}"][data-j=rest]`)});
    if(!d.querySelector('[data-act=runweek]'))click('[data-tab=hq]');
    const rw=d.querySelector('[data-act=runweek]');if(!rw)throw new Error('no runweek');rw.click();
    if(d.querySelector('[data-act=runday]'))throw new Error('week did not finish');
  }
  click('[data-tab=shop]');let g=0;
  while(g++<8&&S().cash>fee()+600){
    const st=S();const mk=st.markers.filter(m=>m.pid&&st.lineup.includes(m.pid));const m=mk[g%mk.length];
    const price=id=>w.PB.ITEM[id].price;
    if(!d.querySelector(`[data-act=bay-mk][data-id="${m.id}"]`))click('[data-act=bay-seg]');   // back from what the team wears to the markers
    click(`[data-act=bay-mk][data-id="${m.id}"]`);
    let done=false;
    for(const slot of w.PB.PART_SLOTS){click(`[data-act=mk-slot][data-k=${slot}]`);
      const bs=[...d.querySelectorAll('[data-act=mk-fit]:not([disabled])')].filter(b=>{const it=w.PB.ITEM[b.dataset.part];return price(m[slot])<it.price&&it.price<=S().cash-fee()});
      if(bs.length){const b=bs[bs.length-1-Math.floor(Math.random()*Math.min(3,bs.length))];const id=b.dataset.part;b.click();if(S().markers.find(x=>x.id===m.id)[slot]!==id)throw new Error('install failed');done=true;break}}
    if(done)continue;
    click('[data-act=bay-seg][data-k=new]');const bm=[...d.querySelectorAll('[data-act=buy-marker]:not([disabled])')].filter(b=>price(b.dataset.model)>price(m.model)&&price(b.dataset.model)<=S().cash-fee());
    if(bm.length){const b=bm[bm.length-1];const model=b.dataset.model;const pid=m.pid;b.click();click('[data-tab=hq]');click('[data-tab=team]');click(`[data-act=sq-tap][data-id="${pid}"]`);click(`[data-act=open-player][data-id="${pid}"]`);click('[data-act=p-pickmk]');const nmk=S().markers[S().markers.length-1].id;click(`[data-act=p-marker][data-mk="${nmk}"]`);click('[data-tab=shop]');const s2=S();const nm=s2.markers.find(x=>x.pid===pid);if(nm.model!==model)throw new Error('new marker not assigned');
      const old=s2.markers.find(x=>!x.pid);if(old){click(`[data-act=bay-mk][data-id="${old.id}"]`);click(`[data-act=mk-sell][data-id="${old.id}"]`);click(`[data-act=mk-sell][data-id="${old.id}"]`);if(S().markers.find(x=>x.id===old.id))throw new Error('old marker not sold')}}
    else{if(!d.querySelector(`[data-act=bay-mk][data-id="${m.id}"]`))click('[data-act=bay-seg]');click(`[data-act=bay-mk][data-id="${m.id}"]`);click('[data-act=bay-seg][data-k='+(g%2?'shoe':'mask')+']');const gb=d.querySelector('[data-act=gear]:not([disabled])');if(gb&&S().cash>fee()+2000)gb.click();else break}
  }
  if(S().cash>fee()+3000){click('[data-tab=team]');click('[data-act=team-tab][data-k=staff]');const hbs=[...d.querySelectorAll('[data-act=hire]:not([disabled])')];if(hbs.length)hbs[Math.floor(Math.random()*hbs.length)].click();click('[data-act=team-tab][data-k=sponsors]');const sb=[...d.querySelectorAll('[data-act=sponsor]:not([disabled])')].filter(b=>b.textContent.includes('Sign'));if(sb.length)sb[sb.length-1].click()}
  click('[data-tab=events]');
  const en=[...d.querySelectorAll('[data-act=enter]:not([disabled])')];if(!en.length)throw new Error('no enterable');
  en[en.length-1].click();tours++;
  while(d.querySelector('[data-act=sim]')){
    const st=S();const style=st.tour.report||st.tour.entrants[1].style;const counter={rush:'hold',hold:'flank',flank:'rush'}[style];
    click(`[data-act=plan][data-k=${counter}]`);click('[data-act=sim]');matches++;click('[data-act=match-close]');
  }
  const st=S();log.push(`${st.tour.tier}${st.tour.result==='champ'?'W':'l'}`);
  click('[data-act=finish]');
  if(S().trophies[5]>0)break;
}
console.log('advice taps',adv,'no-effect taps',stuck);const st=S();console.log('tournaments',tours,'matches',matches,'record',st.wins+'-'+st.losses,'cash',st.cash,'unlocked',st.unlocked,'trophies',st.trophies.join(','));
console.log(log.join(' '));
click('[data-tab=team]');click('[data-act=team-tab][data-k=recruits]');const sg=d.querySelector('[data-act=sign]:not([disabled])');if(sg){sg.click();
 click('[data-tab=hq]');click('[data-tab=team]');const bp=S().players.find(p=>!S().lineup.includes(p.id));(click(`[data-act=sq-tap][data-id=\"${bp.id}\"]`),click('[data-act=open-player]'));
 click('[data-act=close-player]');{const f0=S().lineup[0];click(`[data-act=sq-tap][data-id="${bp.id}"]`);click(`[data-act=sq-tap][data-id="${f0}"]`);}console.log('bench player now Front:',S().lineup[0]===bp.id);
 const benched=S().players.find(p=>!S().lineup.includes(p.id));(click(`[data-act=sq-tap][data-id=\"${benched.id}\"]`),click('[data-act=open-player]'));
 click('[data-act=release]');click('[data-act=release]');console.log('released',benched.id,'players',S().players.length,'markers',JSON.stringify(S().markers.map(m=>[m.id,m.pid,m.model])));
 click('[data-tab=team]');click('[data-act=team-tab][data-k=staff]');[...d.querySelectorAll('[data-act=hire]:not([disabled])')].forEach(b=>d.querySelector(`[data-act=hire][data-k=${b.dataset.k}]`).click());console.log('staff',JSON.stringify(S().staff),'sponsors',JSON.stringify(S().sponsors),'weekPay',S().weekPay)}
// old save migration
w.localStorage.setItem('paintball-manager-v1',JSON.stringify({v:1,name:'Old',color:'#e0245e',cash:500,players:[1,2,3].map(i=>({id:i,name:'P '+i,pref:'FMB'[i-1],spd:40,acc:40,nrv:40})),lineup:[1,2,3],gear:{marker:2,cleats:1,mask:0},unlocked:1,trophies:[1,0,0,0,0,0],wins:2,losses:1,plan:'hold',market:[],nextId:20,tour:null,last:null,day:2,jobs:{},dayLog:null,markers:[{id:1,pid:1,barrel:2,feeder:1,trigger:0,tank:3},{id:2,pid:2,barrel:0,feeder:0,trigger:0,tank:0},{id:3,pid:3,barrel:1,feeder:0,trigger:3,tank:0}],nextMk:4}));
const dom2=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w2){w2.matchMedia=()=>({matches:true});w2.localStorage.setItem('paintball-manager-v1',w.localStorage.getItem('paintball-manager-v1'));w2.addEventListener('error',e=>errs.push('mig:'+e.message))}});
console.log('migrated markers',dom2.window.localStorage.getItem('paintball-manager-v1').length>0, [...dom2.window.document.querySelectorAll('.job .muted')].map(e=>e.textContent).join(' | '));console.log('migrated view ok:',!!dom2.window.document.querySelector('[data-act=runday]'),'rating',dom2.window.document.querySelector('#trec').textContent);
console.log('errors:',errs.length?errs:'none');
