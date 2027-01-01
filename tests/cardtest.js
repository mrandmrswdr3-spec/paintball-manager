const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
let html=fs.readFileSync('index.html','utf8').replace(/\.js\?v=\d+"/g,'.js"');for(const f of ['engine.js','advice.js','storage.js','game.js'])html=html.replace(`<script src="${f}"></script>`,()=>'<script>'+fs.readFileSync(f,'utf8')+'</script>');
const KEY='paintball-manager-v1';const errs=[];const sleep=ms=>new Promise(r=>setTimeout(r,ms));
(async()=>{const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.localStorage.setItem('paintball-manager-classic','1');w.matchMedia=()=>({matches:true});w.Element.prototype.scrollIntoView=function(){};w.addEventListener('error',e=>errs.push(e.message))}});const w=dom.window,d=w.document;
 const click=s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()};const S=()=>JSON.parse(w.localStorage.getItem(KEY));
 await sleep(30);d.querySelector('#team-name').value='T';click('[data-act=start]');click('[data-act=ob-plan][data-k=flank]');click('[data-act=ob-play]');click('[data-act=match-close]');click('[data-act=ob-next]');click('[data-act=ob-pick]');click('[data-act=tour-skip]');
 console.log('practice match not counted:',S().players.every(p=>!p.car));
 click('.namebtn');console.log('card before any match:',d.querySelector('.bcard').textContent.replace(/\s+/g,' ').slice(0,80));
 let matches=0,pts=0,outsUs=0,tagsUs=0;
 for(let k=0;k<4;k++){click('[data-tab=hq]');if(!d.querySelector('[data-act=runweek]'))click('[data-tab=team]');if(d.querySelector('[data-act=runweek]'))click('[data-act=runweek]');click('[data-tab=events]');if(d.querySelector('[data-act=enter]'))click('[data-act=enter]');let g=0;while(d.querySelector('[data-act=sim]')&&g++<6){click('[data-act=sim]');matches++;click('[data-act=match-close]')}click('[data-tab=hq]');}
 const s=S();const cs=s.players.map(p=>p.car||{});
 console.log('matches played',matches,'| per player:',s.players.map(p=>p.name.split(' ')[0]+' '+JSON.stringify(p.car||'bench')).join(' | '));
 const st=s.players.filter(p=>p.car);console.log('checks: each starter matches =',st.map(p=>p.car.m).join(','),'(expect',matches+')','| wins == team wins:',st.every(p=>p.car.w===s.wins),s.wins,'| pts = surv+outs:',st.every(p=>p.car.pts===p.car.surv+p.car.outs));
 click('[data-tab=team]');void 0;
 click('[data-act=sq-tap]');click('[data-act=open-player]');console.log('card:',d.querySelector('.bcard').textContent.replace(/\s+/g,' ').slice(0,330));
 console.log('errors',errs);process.exit(0)})().catch(e=>{console.log('FAIL',e.stack.split('\n').slice(0,3).join(' '),errs);process.exit(1)});
