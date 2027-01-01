const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
let html=fs.readFileSync('index.html','utf8').replace(/\.js\?v=\d+"/g,'.js"');for(const f of ['engine.js','advice.js','storage.js','game.js'])html=html.replace(`<script src="${f}"></script>`,()=>'<script>'+fs.readFileSync(f,'utf8')+'</script>');
const KEY='paintball-manager-v1';const errs=[];const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function mk(local){const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.localStorage.setItem('paintball-manager-classic','1');w.matchMedia=()=>({matches:true});w.Element.prototype.scrollIntoView=function(){};if(local)w.localStorage.setItem(KEY,local);w.addEventListener('error',e=>errs.push(e.message))}});return dom.window}
const week=(d)=>{const c=x=>{const b=d.querySelector(x);if(b&&!b.disabled){b.click();return true}};c('[data-tab=hq]');if(!d.querySelector('[data-act=runweek]'))c('[data-tab=team]');c('[data-act=runweek]');c('[data-tab=events]');c('[data-act=enter]');let g=0;while(d.querySelector('[data-act=sim]')&&g++<6){c('[data-act=sim]');c('[data-act=match-close]')}c('[data-act=finish]');c('[data-tab=hq]')};
(async()=>{
 let w=mk(),d=w.document;const S=()=>JSON.parse(w.localStorage.getItem(KEY));
 await sleep(30);d.querySelector('#team-name').value='T';d.querySelector('[data-act=start]').click();d.querySelector('[data-act=ob-skip]').click();d.querySelector('[data-act=ob-pick]').click();d.querySelector('[data-act=tour-skip]').click();
 const V=()=>d.querySelector('#view').textContent.replace(/\s+/g,' ');
 console.log('new team: staff meeting on HQ:',/Staff meeting/.test(V()),'| weekly money card:',/Last week/.test(V()));
 d.querySelector('[data-tab=team]').click();[...d.querySelectorAll('[data-act=team-tab]')].find(b=>b.dataset.k==='staff').click();console.log('staff tab:',V().slice(V().indexOf('Staff')+0,150),'| hire buttons:',d.querySelectorAll('[data-act=hire]').length);
 d.querySelector('[data-tab=shop]').click();console.log('gear room specialist card hidden:',!/gear specialist/i.test(V()));
 week(d);week(d);console.log('week 3 without backup: reminder shown:',/Back up your team/.test(d.querySelector('#sidesave').textContent));
 d.querySelector('[data-act=backup-later]').click();console.log('after Later:',/Back up your team/.test(d.querySelector('#sidesave').textContent));
 // unlock staff by winning the fourth tournament
 let s=S();s.trophies=[1,1,1,1,0,0];s.unlocked=4;s.cash=3000;s.bk=s.week;w=mk(JSON.stringify(s));d=w.document;await sleep(40);const V2=()=>d.querySelector('#view').textContent.replace(/\s+/g,' ');
 const tip=d.querySelector('#tour');console.log('after the 4th title: tip:',tip.hidden?'(none)':tip.querySelector('b').textContent,'| staff meeting back:',/Staff meeting/.test(V2()));
 d.querySelector('[data-act=tip-ok]').click();d.querySelector('[data-tab=team]').click();[...d.querySelectorAll('[data-act=team-tab]')].find(b=>b.dataset.k==='staff').click();
 const hire=k=>[...d.querySelectorAll('[data-act=hire]')].find(b=>b.dataset.k===k).click();hire('coach');hire('tech');hire('scout');
 s=JSON.parse(w.localStorage.getItem(KEY));console.log('hired three: cash',s.cash,'| hired',JSON.stringify(s.hired),'| working',JSON.stringify(s.staff),'| page says:',V2().match(/Wages \$[\d,]+\/week/)[0]);
 week(d);s=JSON.parse(w.localStorage.getItem(KEY));console.log('next week: wages paid',s.pnl.wage,'| working',JSON.stringify(s.staff),'| HQ line:',(V2().match(/In \$[\d,]+ · Out \$[\d,]+ · (Kept|Lost) \$[\d,]+/)||['MISSING'])[0]);
 d.querySelector('[data-act=pnl-toggle]').click();console.log('details:',V2().slice(V2().indexOf('Day jobs')-4,V2().indexOf('Day jobs')+160));
 // cannot pay: they sit out, no debt
 s.cash=70;s.tour=null;s.day=6;w=mk(JSON.stringify(s));d=w.document;await sleep(40);
 const c=x=>{const b=d.querySelector(x);if(b&&!b.disabled){b.click();return true}};c('[data-tab=events]');c('[data-act=enter]');let g=0;while(d.querySelector('[data-act=sim]')&&g++<6){c('[data-act=sim]');c('[data-act=match-close]')}
 s=JSON.parse(w.localStorage.getItem(KEY));const before=s.cash;c('[data-act=finish]');s=JSON.parse(w.localStorage.getItem(KEY));
 console.log('short on cash at payday: had',before,'-> now',s.cash,'(never negative:',s.cash>=0,')','| paid',s.pnl.wage,'| sitting out:',JSON.stringify(s.pnl.out),'| still under contract',JSON.stringify(s.hired),'| working',JSON.stringify(s.staff));
 c('[data-tab=hq]');console.log('HQ says:',(d.querySelector('#view').textContent.replace(/\s+/g,' ').match(/Not paid this week [^.]*\./)||['MISSING'])[0]);
 console.log('errors',errs);process.exit(0)})().catch(e=>{console.log('FAIL',e.stack.split('\n').slice(0,3).join(' '),errs);process.exit(1)});
