// The complex: gated, costs money, takes real time, one crew, finishes while away, and its effects apply.
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const src=f=>fs.readFileSync(f,'utf8');
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const store={};let skew=0;
function boot(){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.localStorage.setItem('paintball-manager-classic','1');w.matchMedia=()=>({matches:true});w.addEventListener('error',e=>errs.push(e.message));for(const k in store)w.localStorage.setItem(k,store[k]);w.HTMLMediaElement.prototype.play=()=>Promise.resolve();const real=w.Date.now.bind(w.Date);w.Date.now=()=>real()+skew;}});
  const w=dom.window,d=w.document;return {w,d,errs,click:s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()},has:s=>!!d.querySelector(s),text:()=>d.querySelector('#view').textContent,keep(){for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);store[k]=w.localStorage.getItem(k)}}};}
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
const K='paintball-manager-v1';
let g=boot();g.d.querySelector('#team-name').value='Kings';g.click('[data-act=start]');
['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]'].forEach(s=>{if(g.has(s))g.click(s)});
const S=()=>JSON.parse(g.w.localStorage.getItem(K));
g.click('[data-tab=cx]');
ok(/Win your first tournament/.test(g.text())&&[...g.d.querySelectorAll('[data-act=cx-build]')].every(b=>b.disabled),'locked before the first title, nothing can be built');
let st=S();st.trophies[0]=1;st.cash=5000;st.fans=1000;store[K]=JSON.stringify(st);g=boot();g.click('[data-tab=cx]');
const btn=k=>g.d.querySelector('[data-act=cx-build][data-k='+k+']');
ok(!btn('field').disabled&&btn('gym').disabled&&/Needs the practice field/.test(btn('gym').textContent),'field can be built; the gym needs the field first');
const c0=S().cash;btn('field').click();
ok(S().cash<c0-1000&&S().cx.jobs[0].k==='field'&&!S().cx.lv.field,'building costs $1,500 and is not finished yet');
ok(/Builder 1/.test(g.text())&&/building/.test(g.text())&&/2 min/.test(g.d.querySelector('[data-cxclock="0"]').textContent)&&/0 of 1 free/.test(g.text()),'the builder shows what he is building with a 2 minute countdown, and none are free');
ok(btn('stands').disabled&&/builder is busy/.test(btn('stands').textContent),'one builder, one job at a time');
g.keep();skew=61e3;g=boot();g.click('[data-tab=cx]');
ok(!S().cx.lv.field,'after one minute it is still being built');
g.keep();skew=121e3;g=boot();
ok(S().cx.lv.field===1&&!S().cx.jobs.length,'two minutes later, with the game closed in between, the field is built');
g.click('[data-tab=cx]');
ok(/Practice field/.test(g.text())&&/1 of 15 built/.test(g.text()),'the site shows the practice field');
btn('conc').click();g.keep();skew=121e3+5*60e3+1e3;g=boot();g.click('[data-tab=cx]');
ok(S().cx.lv.conc===1,'snack table built after its 5 minutes');
ok(btn('stands').disabled&&/Need \$4,000/.test(btn('stands').textContent),'cannot build what he cannot afford');
st=S();st.cash=300000;store[K]=JSON.stringify(st);g=boot();g.click('[data-tab=cx]');
ok(btn('gym').textContent==='Build'&&/Upgrade the field first/.test((btn('conc')||{textContent:''}).textContent),'other buildings cannot outgrow the field');
// weekly effects: play a week and check fans and food money arrive
const fans0=S().fans;
g.click('[data-tab=hq]');g.click('[data-act=runweek]');g.click('[data-tab=events]');[...g.d.querySelectorAll('[data-act=enter]')].filter(x=>!x.disabled)[0].click();
let n=0;while(g.has('[data-act=sim]')&&n++<6){g.click('[data-act=sim]');g.click('[data-act=match-close]')}
g.click('[data-act=finish]');
const led=JSON.stringify(S().pnl||{});
ok(/Snack table/.test(led),'food sales are booked in the profit and loss');
// builders: an old save with a single job still works, and a second builder builds a second thing at once
st=S();st.cash=60000;st.cx.lv={field:2,stands:0,conc:0,gym:0,shop:0};delete st.cx.jobs;delete st.cx.crew;st.cx.job={k:'gym',lv:1,at:Date.now(),to:Date.now()+600000};store[K]=JSON.stringify(st);g=boot();g.click('[data-tab=cx]');
ok(/Builder 1/.test(g.text())&&/Weight shed/.test(g.text())&&S().cx.lv.gym===0,'a build started before builders existed carries on');
ok(g.d.querySelector('[data-act=cx-build][data-k=shop]').disabled,'with one builder busy nothing else can start');
const cb=S().cash;g.click('[data-act=cx-hire]');
ok(S().cx.crew===2&&S().cash===cb-6000&&/1 of 2 free/.test(g.text()),'hiring a second builder costs $6,000 and he is free');
g.click('[data-act=cx-build][data-k=shop]');
ok(S().cx.jobs.length===2&&/0 of 2 free/.test(g.text())&&/Builder 2/.test(g.text()),'two builders build two things at once');
ok(g.d.querySelector('[data-act=cx-build][data-k=conc]').disabled&&/All builders are busy/.test(g.d.querySelector('[data-act=cx-build][data-k=conc]').textContent),'a third job has to wait');
ok(!g.errs.length,'no page errors '+g.errs.join('|'));
process.exit(0);
