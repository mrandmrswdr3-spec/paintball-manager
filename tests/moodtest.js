const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
let html=fs.readFileSync('index.html','utf8').replace(/\.js\?v=\d+"/g,'.js"');for(const f of ['engine.js','advice.js','storage.js','game.js'])html=html.replace(`<script src="${f}"></script>`,()=>'<script>'+fs.readFileSync(f,'utf8')+'</script>');
const KEY='paintball-manager-v1';const errs=[];const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function mk(local){const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.localStorage.setItem('paintball-manager-classic','1');w.matchMedia=()=>({matches:true});w.Element.prototype.scrollIntoView=function(){};if(local)w.localStorage.setItem(KEY,local);w.addEventListener('error',e=>errs.push(e.message))}});return dom.window}
(async()=>{
 const w=mk(),d=w.document;const click=s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()};const S=()=>JSON.parse(w.localStorage.getItem(KEY));const V=()=>d.querySelector('#view').textContent;
 await sleep(30);d.querySelector('#team-name').value='T';click('[data-act=start]');click('[data-act=ob-plan][data-k=flank]');click('[data-act=ob-play]');click('[data-act=match-close]');
 console.log('intro step 3:',d.querySelector('.title').textContent,'| mentions mood:',/mood/i.test(V()));
 click('[data-act=ob-next]');console.log('pick screen mentions wants:',/plays for|Time off|Winning/.test(V()));click('[data-act=ob-pick]');click('[data-act=tour-skip]');
 console.log('HQ shows Mood bar:',/Mood/.test(V()),'| Health bar:',/Health/.test(V()));
 click('.namebtn');console.log('player page mood section:',/Why his mood|plays for/.test(V()),'| health section:',/Health/.test(V()));
 // play three weeks with no manager: moods must stay 60
 for(let k=0;k<3;k++){click('[data-tab=hq]');if(!d.querySelector('[data-act=runweek]'))click('[data-tab=team]');if(d.querySelector('[data-act=runweek]'))click('[data-act=runweek]');click('[data-tab=events]');if(d.querySelector('[data-act=enter]'))click('[data-act=enter]');let g=0;while(d.querySelector('[data-act=sim]')&&g++<6){click('[data-act=sim]');click('[data-act=match-close]')}click('[data-tab=hq]');}
 let s=S();console.log('after 3 weeks without a manager: moods',s.players.map(p=>p.mood).join(','),'| week',s.week,'| health',s.players.map(p=>p.health).join(','));
 // hire a manager: mood switches on
 s.cash=5000;s.staff.mgr=0;s.trophies=[1,1,1,1,0,0];s.seen.staff=1;const w2=mk(JSON.stringify(s)),d2=w2.document;await sleep(40);
 d2.querySelector('[data-tab=team]').click();[...d2.querySelectorAll('[data-act=team-tab]')].find(b=>b.dataset.k==='staff').click();
 const hb=[...d2.querySelectorAll('[data-act=hire]')].find(b=>b.dataset.k==='mgr');hb.click();await sleep(10);
 const t=d2.querySelector('#tour');console.log('after hiring manager, tip:',t.hidden?'(none)':t.querySelector('b').textContent);
 d2.querySelector('[data-act=tip-ok]').click();d2.querySelector('[data-tab=hq]').click();console.log('HQ shows Mood bar now:',/Mood/.test(d2.querySelector('#view').textContent));
 d2.querySelector('[data-tab=team]').click();d2.querySelector('[data-act=open-player]').click();console.log('player page explains mood now:',/Why his mood/.test(d2.querySelector('#view').textContent));
 console.log('errors',errs);process.exit(0)})().catch(e=>{console.log('FAIL',e.stack.split('\n').slice(0,3).join(' '),errs);process.exit(1)});
