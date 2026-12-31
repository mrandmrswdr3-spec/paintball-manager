const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync('index.html','utf8').replace(/\.js\?v=\d+"/g,'.js"').replace('<script src="engine.js"></script>',()=>'<script>'+fs.readFileSync('engine.js','utf8')+'</script>').replace('<script src="game.js"></script>',()=>'<script>'+fs.readFileSync('game.js','utf8')+'</script>').replace('<script src="storage.js"></script>',()=>'<script>'+fs.readFileSync('storage.js','utf8')+'</script>').replace('<script src="advice.js"></script>',()=>'<script>'+fs.readFileSync('advice.js','utf8')+'</script>');
const KEY='paintball-manager-v1';const errs=[];
const PB=require('./engine.js');const g=PB.newGame(PB.rng(5),'Spons','#e0245e');g.cash=20000;g.trophies=[1,1,0,1,0,0];g.unlocked=4;g.day=6;
const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.localStorage.setItem('paintball-manager-classic','1');w.matchMedia=()=>({matches:true});w.localStorage.setItem(KEY,JSON.stringify(g));w.addEventListener('error',e=>errs.push(e.message))}});
const w=dom.window,d=w.document;const S=()=>JSON.parse(w.localStorage.getItem(KEY));const click=s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()};
click('[data-tab=team]');click('[data-act=team-tab][data-k=sponsors]');
console.log('no manager: sign buttons enabled =',[...d.querySelectorAll('[data-act=sponsor]:not([disabled])')].length);
click('[data-act=team-tab][data-k=staff]');click('[data-act=hire][data-k=mgr]');click('[data-act=hire][data-k=mgr]');click('[data-act=hire][data-k=pit]');click('[data-act=hire][data-k=field]');
click('[data-act=team-tab][data-k=sponsors]');click('[data-act=sponsor][data-id=s1]');click('[data-act=sponsor][data-id=s3]');
console.log('signed',S().sponsors,'| third blocked:',d.querySelector('[data-act=sponsor][data-id=s0]').disabled,'| cash',S().cash);
click('[data-tab=shop]');click('[data-act=bay-seg][data-k=new]');console.log('Meridian Pro price with 15% sponsor:',d.querySelector('[data-act=buy-marker][data-model=m5]').textContent);
click('[data-tab=events]');const fees=[...d.querySelectorAll('.card .muted')].map(e=>e.textContent.match(/Entry \$[\d,]+/)).filter(Boolean).map(m=>m[0]);console.log('fees with 20% manager cut:',fees.join(', '));
click('[data-act=enter][data-i="0"]');console.log('pit line:',d.querySelector('.card .muted:nth-of-type(3)')?.textContent);
while(d.querySelector('[data-act=sim]')){click('[data-act=sim]');click('[data-act=match-close]')}
const before=S().cash;click('[data-act=finish]');console.log('sponsor pay on new week:',S().weekPay,'cash +',S().cash-before,'| banner:',!!d.querySelector('.tag.gold'));
console.log('train chance at 80: none',PB.trainChance(80,0,0).toFixed(2),'field3',PB.trainChance(80,0,3).toFixed(2),'field3+coach3',PB.trainChance(80,3,3).toFixed(2));
console.log('errors',errs);
