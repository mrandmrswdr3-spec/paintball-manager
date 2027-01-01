const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
let html=fs.readFileSync('index.html','utf8').replace(/\.js\?v=\d+"/g,'.js"');for(const f of ['engine.js','advice.js','storage.js','game.js'])html=html.replace(`<script src="${f}"></script>`,()=>'<script>'+fs.readFileSync(f,'utf8')+'</script>');
const KEY='paintball-manager-v1';const errs=[];const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function mk(local){const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.localStorage.setItem('paintball-manager-classic','1');w.matchMedia=()=>({matches:true});w.Element.prototype.scrollIntoView=function(){};if(local)w.localStorage.setItem(KEY,local);w.addEventListener('error',e=>errs.push(e.message))}});return dom.window}
(async()=>{
 let w=mk(),d=w.document;const S=()=>JSON.parse(w.localStorage.getItem(KEY));const click=x=>{const b=d.querySelector(x);if(!b)throw new Error('missing '+x);b.click()};
 const toast=()=>{const t=d.querySelector('#toast');return t.hidden?'(none)':t.textContent.replace(/\s+/g,' ').trim()};
 await sleep(30);d.querySelector('#team-name').value='T';click('[data-act=start]');click('[data-act=ob-plan][data-k=flank]');click('[data-act=ob-play]');click('[data-act=match-close]');click('[data-act=ob-next]');click('[data-act=ob-pick]');click('[data-act=tour-skip]');click('#me');
 console.log('after the practice win: earned',Object.keys(S().ach||{}).length,'| toast',toast(),'| Account card',[...d.querySelectorAll('#view .card')].find(c=>/Achievements/.test(c.textContent)).querySelector('h2').textContent);
 const c0=S().cash;let n=0;
 for(let k=0;k<5;k++){click('[data-tab=hq]');if(!d.querySelector('[data-act=runweek]'))click('[data-tab=team]');if(d.querySelector('[data-act=runweek]'))click('[data-act=runweek]');click('[data-tab=events]');if(d.querySelector('[data-act=enter]'))click('[data-act=enter]');let g=0;while(d.querySelector('[data-act=sim]')&&g++<6){click('[data-act=sim]');click('[data-act=match-close]');if(n===0&&toast()!=='(none)'){console.log('first pop-up:',toast());n=1}}click('[data-tab=hq]');}
 let s=S();console.log('after 5 weeks: record',s.wins+'-'+s.losses,'| earned',JSON.stringify(s.ach));
 let q=0;while(d.querySelector('#toast:not([hidden]) [data-act=toast-ok]')&&q++<30)click('[data-act=toast-ok]');console.log('pop-ups dismissed',q,'| now',toast());
 click('#me');click('[data-act=ach-toggle]');const rows=[...d.querySelectorAll('.ach')];console.log('list shows',rows.length,'| earned rows',rows.filter(r=>r.classList.contains('on')).length,'| sample locked:',rows.find(r=>!r.classList.contains('on')).textContent.replace(/\s+/g,' ').trim());
 // an older team gets credit quietly
 const old=JSON.parse(JSON.stringify(s));delete old.ach;old.cash=2000;const w2=mk(JSON.stringify(old));await sleep(40);const t2=w2.document.querySelector('#toast');
 w2.document.querySelector('[data-tab=team]').click();{const b=w2.document.querySelector('[data-act=runday]');if(b)b.click()}const s2=JSON.parse(w2.localStorage.getItem(KEY));
 console.log(JSON.stringify(s2.ach),'day',old.day,s2.day,'tour',!!s2.tour);console.log('older team: credited',Object.keys(s2.ach).length,'quietly | pop-up',t2.hidden?'(none)':'SHOWN','| cash unchanged by rewards:',s2.cash>=2000&&s2.cash<2200,s2.cash);
 console.log('errors',errs);process.exit(0)})().catch(e=>{console.log('FAIL',e.stack.split('\n').slice(0,3).join(' '),errs);process.exit(1)});
