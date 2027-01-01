const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync('index.html','utf8').replace(/\.js\?v=\d+"/g,'.js"').replace('<script src="engine.js"></script>',()=>'<script>'+fs.readFileSync('engine.js','utf8')+'</script>').replace('<script src="game.js"></script>',()=>'<script>'+fs.readFileSync('game.js','utf8')+'</script>').replace('<script src="storage.js"></script>',()=>'<script>'+fs.readFileSync('storage.js','utf8')+'</script>').replace('<script src="advice.js"></script>',()=>'<script>'+fs.readFileSync('advice.js','utf8')+'</script>');
const KEY='paintball-manager-v1';const errs=[];
const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.localStorage.setItem('paintball-manager-classic','1');w.matchMedia=()=>({matches:true});w.addEventListener('error',e=>errs.push(e.message))}});
const w=dom.window,d=w.document;const S=()=>JSON.parse(w.localStorage.getItem(KEY));const click=s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()};
d.querySelector('#team-name').value='T';click('[data-act=start]');click('[data-act=ob-skip]');click('[data-act=ob-pick]');click('[data-act=tour-skip]');
for(let wk=0;wk<2;wk++){click('[data-tab=hq]');if(!d.querySelector('[data-act=runweek]'))click('[data-tab=team]');click('[data-act=runweek]');click('[data-tab=events]');click('[data-act=enter]');
while(d.querySelector('[data-act=sim]')){click('[data-act=sim]');click('[data-act=match-close]')}
click('[data-tab=hq]');}
const s=S(),p=s.pnl;console.log('week',p.week,'items',JSON.stringify(p.items));
const inn=p.items.filter(x=>x.d==='in').reduce((a,x)=>a+x.v,0),out=p.items.filter(x=>x.d==='out').reduce((a,x)=>a+x.v,0);
console.log('ledger in',inn,'out',out,'| old totals in',p.work+p.prize+p.ach+p.spon,'out',p.wage+p.fee+p.buys);
console.log('errors',errs);
(()=>{const s2=S();console.log('fans after two weeks:',s2.fans,'| record',s2.wins+'-'+s2.losses,'| titles',s2.trophies.join(','));
 click('[data-tab=team]');click('[data-act=team-tab][data-k=sponsors]');const mb=d.querySelector('[data-act=merch]');console.log('fans card shown:',!!mb,mb?mb.textContent.trim():'');})();
