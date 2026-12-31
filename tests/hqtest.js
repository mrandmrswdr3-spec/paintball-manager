const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync('index.html','utf8').replace(/\.js\?v=\d+"/g,'.js"').replace('<script src="engine.js"></script>',()=>'<script>'+fs.readFileSync('engine.js','utf8')+'</script>').replace('<script src="game.js"></script>',()=>'<script>'+fs.readFileSync('game.js','utf8')+'</script>').replace('<script src="storage.js"></script>',()=>'<script>'+fs.readFileSync('storage.js','utf8')+'</script>').replace('<script src="advice.js"></script>',()=>'<script>'+fs.readFileSync('advice.js','utf8')+'</script>');
const KEY='paintball-manager-v1';const errs=[];
const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.localStorage.setItem('paintball-manager-classic','1');w.matchMedia=()=>({matches:true});w.addEventListener('error',e=>errs.push(e.message))}});
const w=dom.window,d=w.document;const S=()=>JSON.parse(w.localStorage.getItem(KEY));const click=s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()};
d.querySelector('#team-name').value='T';click('[data-act=start]');click('[data-act=ob-skip]');click('[data-act=ob-pick]');click('[data-act=tour-skip]');click('[data-act=runweek]');click('[data-tab=events]');click('[data-act=enter]');
while(d.querySelector('[data-act=sim]')){click('[data-act=sim]');click('[data-act=match-close]')}
console.log('tournament over, finish button shown:',!!d.querySelector('[data-act=finish]'));
click('[data-tab=hq]');
console.log('after tapping HQ tab -> tour still open:',!!S().tour,'| day',S().day,'| prep card:',!!d.querySelector('[data-act=runday]'),'| buttons on HQ:',[...d.querySelectorAll('#view button')].map(b=>b.textContent.trim().slice(0,28)).join(' | '));
console.log('errors',errs);
