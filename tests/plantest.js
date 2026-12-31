const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
let html=fs.readFileSync('index.html','utf8').replace(/\.js\?v=\d+"/g,'.js"');for(const f of ['engine.js','advice.js','storage.js','game.js'])html=html.replace(`<script src="${f}"></script>`,()=>'<script>'+fs.readFileSync(f,'utf8')+'</script>');
const KEY='paintball-manager-v1';const errs=[];const sleep=ms=>new Promise(r=>setTimeout(r,ms));
function mk(local){const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.localStorage.setItem('paintball-manager-classic','1');w.matchMedia=()=>({matches:true});w.Element.prototype.scrollIntoView=function(){};if(local)w.localStorage.setItem(KEY,local);w.addEventListener('error',e=>errs.push(e.message))}});return dom.window}
(async()=>{
 let w=mk(),d=w.document;const S=()=>JSON.parse(w.localStorage.getItem(KEY));
 await sleep(30);d.querySelector('#team-name').value='T';d.querySelector('[data-act=start]').click();d.querySelector('[data-act=ob-skip]').click();d.querySelector('[data-act=ob-pick]').click();d.querySelector('[data-act=tour-skip]').click();
 const opts=()=>[...d.querySelectorAll('[data-act=week-plan]')].map(b=>b.textContent.replace(/\s+/g,' ').trim()+(b.getAttribute('aria-pressed')==='true'?' [ON]':''));
 console.log('week 1 options:',opts().join(' | '));
 const second=d.querySelectorAll('[data-act=week-plan]')[1];const key=second.dataset.k;second.click();
 console.log('picked',key,'-> jobs',JSON.stringify(S().jobs),'|',opts().join(' | '));
 const c0=S().cash,h0=S().players.map(p=>p.health);d.querySelector('[data-act=runday]').click();const s=S();
 console.log('after a day: cash',c0,'->',s.cash,'| health',h0.join(','),'->',s.players.map(p=>p.health).join(','),'| jobs now',JSON.stringify(s.jobs));
 // options vary by week, Earn always there, coach tag appears with a coach
 const seen={};for(let wk=2;wk<12;wk++){const t=JSON.parse(JSON.stringify(s));t.week=wk;t.day=1;t.staff.coach=1;t.players.forEach(p=>p.health=wk%2?50:100);const w2=mk(JSON.stringify(t));await sleep(15);const bs=[...w2.document.querySelectorAll('[data-act=week-plan]')];const ks=bs.map(b=>b.dataset.k).join(',');seen[ks]=(seen[ks]||0)+1;if(wk<5)console.log(' week',wk,(wk%2?'tired':'fresh')+':',bs.map(b=>b.dataset.k+(b.querySelector('.tag')?'(Coach)':'')).join(' '));}
 console.log('option sets over 10 weeks:',JSON.stringify(seen));
 console.log('errors',errs);process.exit(0)})().catch(e=>{console.log('FAIL',e.stack.split('\n').slice(0,3).join(' '),errs);process.exit(1)});
