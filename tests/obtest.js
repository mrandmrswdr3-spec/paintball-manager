const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
let html=fs.readFileSync('index.html','utf8').replace(/\.js\?v=\d+"/g,'.js"');for(const f of ['engine.js','advice.js','storage.js','game.js'])html=html.replace(`<script src="${f}"></script>`,()=>'<script>'+fs.readFileSync(f,'utf8')+'</script>');
const KEY='paintball-manager-v1';const errs=[];const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function mk(local){const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.localStorage.setItem('paintball-manager-classic','1');w.matchMedia=()=>({matches:true});w.Element.prototype.scrollIntoView=function(){};if(local)w.localStorage.setItem(KEY,local);w.addEventListener('error',e=>errs.push(e.message))}});return dom.window}
const saved=w=>JSON.parse(w.localStorage.getItem(KEY));
(async()=>{
 const w=mk(),d=w.document;const click=s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()};const T=()=>d.querySelector('#view').textContent.replace(/\s+/g,' ');
 await sleep(30);d.querySelector('#team-name').value='Ob';click('[data-act=start]');await sleep(20);
 console.log('1 first screen is the practice match:',/First, play a match/.test(T()),'| tabs hidden',d.querySelector('#tabs').hidden,'| play disabled',d.querySelector('[data-act=ob-play]').disabled);
 console.log('  odds shown:',[...d.querySelectorAll('.plan .tag')].map(x=>x.textContent).join(' / '));
 click('[data-act=ob-plan][data-k=flank]');click('[data-act=ob-play]');await sleep(30);
 console.log('2 result:',d.querySelector('#mctl h2').textContent,'|',d.querySelector('#mctl .banner').textContent.replace(/\s+/g,' ').slice(12,110));
 let s=saved(w);console.log('  record untouched',s.wins,s.losses,'cash',s.cash,'health',s.players.map(p=>p.health).join(','),'ob',s.ob);
 click('[data-act=match-close]');await sleep(20);
 const heads=[];for(let i=0;i<1;i++){heads.push(d.querySelector('.title').textContent+' ['+d.querySelectorAll('#view .card').length+' cards]');click('[data-act=ob-next]');await sleep(10)}
 console.log('3 meet the team:',heads.join(' > '));
 console.log('4 pick screen:',/Pick one free player/.test(T()),'| candidates',[...d.querySelectorAll('[data-act=ob-pick]')].map(b=>b.textContent).join(' ; '));
 s=saved(w);console.log('  candidates ovr/job/pay:',s.obPick.map(p=>Math.round((p.spd+p.acc+p.nrv)/3)+' '+p.job.n+' x'+p.job.m).join(' | '));
 // reload here keeps the stage
 const w2=mk(w.localStorage.getItem(KEY));await sleep(40);console.log('  reload stays on pick:',/Pick one free player/.test(w2.document.querySelector('#view').textContent));
 d.querySelectorAll('[data-act=ob-pick]')[1].click();await sleep(30);
 s=saved(w);console.log('5 after pick: roster',s.players.length,'lineup',s.lineup.length,'ob',s.ob,'obPick',s.obPick,'| tabs shown',!d.querySelector('#tabs').hidden,'| tour',d.querySelector('#tour b').textContent);
 for(let i=0;i<7;i++){click('[data-act=tour-next]');await sleep(10)}
 click('[data-act=runweek]');await sleep(20);s=saved(w);console.log('6 week runs with 4 players: day',s.day,'cash',s.cash,'| team tab rows',(click('[data-tab=team]'),d.querySelectorAll('#view .rowbtn, #view .pcard').length));
 // losing path and skip path
 const w3=mk(),d3=w3.document;await sleep(30);d3.querySelector('#team-name').value='Skip';d3.querySelector('[data-act=start]').click();d3.querySelector('[data-act=ob-skip]').click();await sleep(10);
 console.log('7 skip goes to the free pick:',/Pick one free player/.test(d3.querySelector('#view').textContent));
 console.log('errors',errs);process.exit(0)})().catch(e=>{console.log('FAIL',e.stack.split('\n').slice(0,3).join(' '),errs);process.exit(1)});
