const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
let html=fs.readFileSync('index.html','utf8').replace(/\.js\?v=\d+"/g,'.js"');for(const f of ['engine.js','advice.js','storage.js','game.js'])html=html.replace(`<script src="${f}"></script>`,()=>'<script>'+fs.readFileSync(f,'utf8')+'</script>');
const KEY='paintball-manager-v1';const errs=[];const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function mk(local){const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.localStorage.setItem('paintball-manager-classic','1');w.matchMedia=()=>({matches:true});w.Element.prototype.scrollIntoView=function(){};if(local)w.localStorage.setItem(KEY,local);w.addEventListener('error',e=>errs.push(e.message))}});return dom.window}
(async()=>{
 const w=mk(),d=w.document;const click=s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()};const S=()=>JSON.parse(w.localStorage.getItem(KEY));
 const box=()=>{const t=d.querySelector('#tour');return t.hidden?'(none)':t.querySelector('b').textContent+' ['+d.querySelectorAll('.tour-hl').length+' lit]'};
 await sleep(30);d.querySelector('#team-name').value='T';click('[data-act=start]');click('[data-act=ob-skip]');click('[data-act=ob-pick]');await sleep(20);
 const steps=[];for(let i=0;i<4;i++){steps.push(box());if(i<3)click('[data-act=tour-next]')}
 console.log('first-week lesson:',steps.join(' > '));
 console.log('week 1 has no savings goal:',!d.querySelector('.goal'),'| no want chips on main page:',!d.querySelector('.wantline'));
 click('[data-act=runday]');await sleep(20);console.log('after Run day:',box(),'| tut done',S().tut,'| cash',S().cash);
 click('[data-act=tip-ok]');console.log('after Got it:',box());
 click('[data-tab=team]');console.log('first Team visit:',box());click('[data-act=tip-ok]');click('[data-tab=hq]');click('[data-tab=team]');console.log('second Team visit:',box());
 click('[data-tab=shop]');console.log('first Gear visit:',box());click('[data-tab=events]');console.log('first Events visit:',box());
 // lose a tournament, then HQ should explain money
 click('[data-tab=hq]');click('[data-act=runweek]');
 const s=S();s.tour=null;s.day=1;s.lostTo={name:'Splat Pack',rating:52,mine:44,tier:0};s.lossRun=2;s.week=3;s.cash=120;
 const w2=mk(JSON.stringify(s)),d2=w2.document;await sleep(40);
 const card=[...d2.querySelectorAll('#view .card')].find(c=>/What money can do/.test(c.textContent));
 console.log('money card:',card?card.textContent.replace(/\s+/g,' ').slice(0,420):'MISSING');
 const btn=card.querySelector('[data-act=money-go]');btn.click();await sleep(10);console.log('button goes to:',[...d2.querySelectorAll('#tabs button')].find(b=>b.getAttribute('aria-current')==='true').textContent);
 d2.querySelector('[data-tab=hq]').click();d2.querySelector('[data-act=money-hide]').click();await sleep(10);console.log('hidden after Hide:',!/What money can do/.test(d2.querySelector('#view').textContent));
 console.log('errors',errs);process.exit(0)})().catch(e=>{console.log('FAIL',e.stack.split('\n').slice(0,3).join(' '),errs);process.exit(1)});
