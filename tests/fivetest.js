const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
let html=fs.readFileSync('index.html','utf8').replace(/\.js\?v=\d+"/g,'.js"');for(const f of ['engine.js','advice.js','storage.js','game.js'])html=html.replace(`<script src="${f}"></script>`,()=>'<script>'+fs.readFileSync(f,'utf8')+'</script>');
const KEY='paintball-manager-v1';const errs=[];const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function mk(local){const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.localStorage.setItem('paintball-manager-classic','1');w.matchMedia=()=>({matches:true});w.Element.prototype.scrollIntoView=function(){};if(local)w.localStorage.setItem(KEY,local);w.addEventListener('error',e=>errs.push(e.message))}});return dom.window}
(async()=>{
 let w=mk(),d=w.document;const S=()=>JSON.parse(w.localStorage.getItem(KEY));
 await sleep(30);d.querySelector('#team-name').value='T';d.querySelector('[data-act=start]').click();d.querySelector('[data-act=ob-skip]').click();d.querySelector('[data-act=ob-pick]').click();d.querySelector('[data-act=tour-skip]').click();
 d.querySelector('[data-tab=hq]').click();if(!d.querySelector('[data-act=runweek]'))d.querySelector('[data-tab=team]').click();d.querySelector('[data-act=runweek]').click();d.querySelector('[data-tab=events]').click();
 const b5=d.querySelector('[data-act=ev-n][data-n="5"]');console.log('with 4 players, the 5 v 5 size:',b5.textContent,'| disabled',b5.disabled);if(!b5.disabled||!/needs 5 players/.test(b5.textContent))throw new Error('FAIL: 5 v 5 should be locked and say it needs 5 players');
 d.querySelector('[data-tab=team]').click();console.log('team screen note:',[...d.querySelectorAll('#view .card')].map(c=>c.textContent).find(t=>/5-player lineup/.test(t)).replace(/\s+/g,' '));
 // sign a fifth and sixth player
 let s=S();s.cash=3000;s.trophies[0]=1;s.trophies[1]=1;s.trophies[2]=1;s.unlocked=3;w=mk(JSON.stringify(s));d=w.document;await sleep(40);const click=x=>{const b=d.querySelector(x);if(!b)throw new Error('missing '+x);b.click()};
 click('[data-tab=team]');click('[data-act=team-tab][data-k=recruits]');click('[data-act=sign]');click('[data-act=sign]');click('[data-act=team-tab][data-k=players]');
 s=S();console.log('roster now',s.players.length,'(cap',w.PB.MAX_ROSTER+')');
 [...d.querySelectorAll('[data-act=team-tab]')].find(b=>b.dataset.k==='players').click();
 click('[data-act=sq-n][data-n="5"]');
 const onField=()=>[...d.querySelectorAll('.sqfield .sqp')].map(b=>b.getAttribute('aria-label'));
 console.log('5-player lineup on the field:',onField().join(' | '));if(onField().length!==5)throw new Error('FAIL: the field should show five players');
 const before=S().lineup5?S().lineup5.slice():null;const benchBtn=d.querySelector('.sqbench .sqp');if(!benchBtn)throw new Error('FAIL: no bench player to bring on');
 d.querySelectorAll('.sqfield .sqp')[1].click();d.querySelector('.sqbench .sqp').click();
 if(JSON.stringify(S().lineup5)===JSON.stringify(before))throw new Error('FAIL: tapping a starter then a bench player should change the 5-player lineup');
 s=S();console.log('lineup5 saved:',JSON.stringify(s.lineup5),'| five distinct:',new Set(s.lineup5).size===5,'| 3-player lineup untouched:',JSON.stringify(s.lineup));
 click('[data-tab=events]');click('[data-act=ev-n][data-n="5"]');const e5=d.querySelector('[data-act=enter][data-n="5"]');console.log('5-player button now:',e5.textContent,'| disabled',e5.disabled);
 const cash0=S().cash;e5.click();s=S();console.log('entered: n',s.tour.n,'| opponents have',s.tour.entrants[1].players.length,'players | header',d.querySelector('#view .eyebrow').textContent,'| odds',[...d.querySelectorAll('.planbtn .pct')].map(x=>x.textContent).join('/'));
 let g=0;while(d.querySelector('[data-act=sim]')&&g++<6){click('[data-act=sim]');click('[data-act=match-close]')}
 s=S();const five=s.lineup5.map(id=>s.players.find(p=>p.id===id));
 console.log('after the event: record',s.wins+'-'+s.losses,'| result',s.tour.result,'| cash change',s.cash-cash0,'(3-player top prize',w.PB.TIERS[0].prize+', 5-player',Math.round(w.PB.TIERS[0].prize*1.5)+')');
 console.log('career recorded for all five:',five.every(p=>p.car&&p.car.m>0),'|',five.map(p=>p.name.split(' ')[0]+' '+p.car.tags+'/'+p.car.outs).join(' '),'| sixth player untouched:',!s.players.find(p=>!s.lineup5.includes(p.id)).car,'| health',five.map(p=>p.health).join(','));
 click('[data-act=finish]');click('[data-tab=hq]');if(!d.querySelector('[data-act=runweek]'))click('[data-tab=team]');click('[data-act=runweek]');click('[data-tab=events]');click('[data-act=ev-n][data-n="3"]');click('[data-act=enter][data-n="3"]');s=S();console.log('then a 3-player event: n',s.tour.n,'opponents',s.tour.entrants[1].players.length);
 click('[data-act=sim]');click('[data-act=match-close]');
 console.log('errors',errs);process.exit(0)})().catch(e=>{console.log('FAIL',e.stack.split('\n').slice(0,3).join(' '),errs);process.exit(1)});
