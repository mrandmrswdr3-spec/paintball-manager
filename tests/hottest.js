const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
let html=fs.readFileSync('index.html','utf8').replace(/\.js\?v=\d+"/g,'.js"');for(const f of ['engine.js','advice.js','storage.js','game.js'])html=html.replace(`<script src="${f}"></script>`,()=>'<script>'+fs.readFileSync(f,'utf8')+'</script>');
const KEY='paintball-manager-v1';const errs=[];const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function mk(local){const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.localStorage.setItem('paintball-manager-classic','1');w.matchMedia=()=>({matches:true});w.Element.prototype.scrollIntoView=function(){};if(local)w.localStorage.setItem(KEY,local);w.addEventListener('error',e=>errs.push(e.message))}});return dom.window}
(async()=>{
 const w=mk(),d=w.document;const click=s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()};const S=()=>JSON.parse(w.localStorage.getItem(KEY));
 const hot=(D)=>{D=D||d;const e=[...D.querySelectorAll('.hot')];return e.length?e.map(x=>x.textContent.replace(/\s+/g,' ').trim().slice(0,28)).join(' + '):'(nothing)'};
 const dots=(D)=>[...(D||d).querySelectorAll('#tabs button.dot')].map(b=>b.textContent).join(',')||'none';
 await sleep(30);d.querySelector('#team-name').value='T';click('[data-act=start]');click('[data-act=ob-skip]');click('[data-act=ob-pick]');
 console.log('during the first-week lesson:',hot());click('[data-act=tour-skip]');
 console.log('HQ prep week -> marked:',hot(),'| dots:',dots());
 click('[data-act=runweek]');console.log('HQ after prep -> marked:',hot(),'| dots:',dots());
 click('[data-tab=events]');console.log('Events, no tournament -> marked:',hot());
 click('[data-act=enter]');console.log('Events, in tournament -> marked:',hot());
 let g=0;while(d.querySelector('[data-act=sim]')&&g++<6){click('[data-act=sim]');click('[data-act=match-close]')}
 console.log('Events, tournament over -> marked:',hot());
 // staff ideas: give cash and a gear specialist so the Gear and Team dots light up
 click('[data-act=finish]');const s=S();s.cash=4000;s.staff.tech=1;s.staff.coach=1;s.staff.scout=1;
 const w2=mk(JSON.stringify(s)),d2=w2.document;await sleep(40);
 console.log('with staff ideas, dots:',dots(d2));
 d2.querySelector('[data-tab=shop]').click();console.log('Gear room -> marked:',hot(d2));
 const hb=d2.querySelector('.hot');if(hb){hb.click();console.log('  next -> marked:',hot(d2));const h2=d2.querySelector('.hot');if(h2){h2.click();console.log('  next -> marked:',hot(d2))}}
 d2.querySelector('[data-tab=team]').click();console.log('Team -> marked:',hot(d2));
 const tb=d2.querySelector('.hot');if(tb){tb.click();console.log('  next -> marked:',hot(d2))}
 console.log('errors',errs);process.exit(0)})().catch(e=>{console.log('FAIL',e.stack.split('\n').slice(0,3).join(' '),errs);process.exit(1)});
