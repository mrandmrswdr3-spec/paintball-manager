const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
let html=fs.readFileSync('index.html','utf8').replace(/\.js\?v=\d+"/g,'.js"');for(const f of ['engine.js','advice.js','storage.js','game.js'])html=html.replace(`<script src="${f}"></script>`,()=>'<script>'+fs.readFileSync(f,'utf8')+'</script>');
const KEY='paintball-manager-v1';const errs=[];const PB=require('./advice.js');
const g=PB.newGame(PB.rng(+process.argv[2]||7),'Adv','#e0245e');g.staff={coach:2,tech:1,scout:2,pit:1,mgr:2,field:1};g.cash=2500;
g.players.push(Object.assign(PB.genPlayer(PB.rng(3),55,50),{pref:'M'}));   // a bench player better than a starter
const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.localStorage.setItem('paintball-manager-classic','1');w.matchMedia=()=>({matches:true});w.localStorage.setItem(KEY,JSON.stringify(g));w.addEventListener('error',e=>errs.push(e.message))}});
const w=dom.window,d=w.document;const S=()=>JSON.parse(w.localStorage.getItem(KEY));const click=s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()};
const seen={};let stuck=0,weeks=0;
console.log('first meeting:');[...d.querySelectorAll('.advice')].forEach(a=>console.log('  -',a.textContent.replace(/\s+/g,' ').trim().slice(0,170)));
const office=()=>{click('[data-tab=hq]');const b=d.querySelector('[data-act=room][data-k=office]');if(b)b.click()},ideas=()=>{office();const out=[];let n=0;do{const a=d.querySelector('.advice');if(a)out.push({t:a.textContent,ch:[...a.querySelectorAll('.choice')].map(c=>c.textContent)});const x=d.querySelector('[data-act=idea-next]');if(!x)break;x.click();n++}while(n<out.length+1&&n<12&&!/^1 of/.test((d.querySelector('.advice .eyebrow')||{textContent:'1 of'}).textContent));return out};
for(let n=0;n<45;n++){
  office();
  for(let q=0;q<30;q++){
    const ab=[...d.querySelectorAll('[data-act=advice]')].filter(b=>!/See|Pick|Hire|All work|All rest|Enter the/.test(b.textContent));if(!ab.length){const x=d.querySelector('[data-act=idea-next]');if(!x)break;x.click();continue}
    const before=w.localStorage.getItem(KEY);const label=ab[0].textContent.replace(/[\d$,·]+/g,'').trim();ab[0].click();
    if(w.localStorage.getItem(KEY)===before){stuck++;console.log('NO EFFECT:',label);break}seen[label]=(seen[label]||0)+1;
  }
  click('[data-tab=hq]');if(!d.querySelector('[data-act=runweek]'))click('[data-tab=team]');if(d.querySelector('[data-act=runweek]'))click('[data-act=runweek]');else if(d.querySelector('[data-act=runday]'))click('[data-act=runday]');
  click('[data-tab=events]');const en=[...d.querySelectorAll('[data-act=enter]:not([disabled])')];if(!en.length)throw new Error('cannot enter');
  // follow the scout: enter the tier he names if it is enterable
  const I1=ideas();const sc=I1.map(a=>a.t).find(t=>t.includes('I would enter the'));
  click('[data-tab=events]');let pickBtn=[...d.querySelectorAll('[data-act=enter]:not([disabled])')];
  let name=sc&&(sc.match(/I would enter the ([^.]+)\./)||[])[1];const ch=I1.flatMap(a=>a.ch).map(t=>t.match(/^(.+?): about (\d+)% to win it/)).filter(Boolean).map(m=>({n:m[1].trim(),p:+m[2]}));if(ch.length){const ok=ch.filter(c=>c.p>=20);const pick=(ok.length?ok:ch).sort((a,b)=>PB.TIERS.findIndex(t=>t.name===b.n)-PB.TIERS.findIndex(t=>t.name===a.n))[0];name=pick.n}click('[data-tab=events]');pickBtn=[...d.querySelectorAll('[data-act=enter]:not([disabled])')];const idx=PB.TIERS.findIndex(t=>t.name===name);
  const b=pickBtn.find(x=>+x.dataset.i===idx&&x.dataset.n==='3')||pickBtn.filter(x=>x.dataset.n==='3').pop()||pickBtn[pickBtn.length-1];b.click();weeks++;
  while(d.querySelector('[data-act=sim]')){const st=S();const style=st.tour.report||st.tour.entrants[1].style;const bestBtn=[...d.querySelectorAll('[data-act=plan]')].find(x=>/Best/.test(x.textContent));if(bestBtn)bestBtn.click();else click(`[data-act=plan][data-k=${{rush:'hold',hold:'flank',flank:'rush'}[style]}]`);click('[data-act=sim]');click('[data-act=match-close]')}
  click('[data-act=finish]');
}
const st=S();console.log('weeks',weeks,'record',st.wins+'-'+st.losses,'unlocked',st.unlocked,'trophies',st.trophies.join(','),'cash',st.cash,'sponsors',st.sponsors.join(','),'week#',st.week);
console.log('players:',st.players.map(p=>p.name.split(' ')[0]+' mood '+p.mood+' health '+p.health+' ['+p.wants.join('/')+']').join(' | '));console.log('advice used:',JSON.stringify(seen),'| no-effect taps:',stuck,'| errors:',errs);
