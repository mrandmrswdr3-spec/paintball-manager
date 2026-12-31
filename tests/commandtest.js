// HQ as the command centre (12/30): calls that can be made on the spot, the coach's office, Finance, fans by the cash, rankings.
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const src=f=>fs.readFileSync(f,'utf8');
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const store={};let skew=0;
function boot(){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.matchMedia=()=>({matches:true});w.addEventListener('error',e=>errs.push(e.message));for(const k in store)w.localStorage.setItem(k,store[k]);w.HTMLMediaElement.prototype.play=()=>Promise.resolve();const real=w.Date.now.bind(w.Date);w.Date.now=()=>real()+skew;}});
  const w=dom.window,d=w.document;return {w,d,errs,click:s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()},has:s=>!!d.querySelector(s),text:()=>d.querySelector('#view').textContent,keep(){for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);store[k]=w.localStorage.getItem(k)}}};}
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
const K='paintball-manager-v1';
let g=boot();const PB=g.w.PB;g.d.querySelector('#team-name').value='Ledger Lads';g.click('[data-act=start]');
['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]'].forEach(s=>{if(g.has(s))g.click(s)});
const S=()=>JSON.parse(g.w.localStorage.getItem(K));
const reboot=st=>{store[K]=JSON.stringify(st);g=boot()};
const tips=()=>{for(let i=0;i<8;i++){['[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=tour-skip]','[data-act=news-ok]'].forEach(s=>{const t=g.d.querySelector(s);if(t)t.click()})}};
const num=t=>+String(t).replace(/[^0-9.-]/g,'');
const rowOf=label=>[...g.d.querySelectorAll('.bkrow')].find(r=>r.querySelector('span')&&r.querySelector('span').textContent.trim().startsWith(label));
const cells=label=>{const r=rowOf(label);return r?[...r.querySelectorAll('b')].map(b=>b.textContent.trim()):null};

const base=o=>{const st=S();Object.assign(st,{week:5,day:2,tour:null,cash:50000,fans:900,fan0:900,trophies:[1,1,1,0,0,0],unlocked:2,wins:9,openSeen:3,moodSeen:1,hired:{coach:1,tech:1,scout:1,pit:0,mgr:1,trainer:0,field:0}},o||{});st.staff=Object.assign({},st.hired);st.players.forEach(p=>{p.health=100;p.inj=null});return st};
const hq=()=>{tips();g.click('[data-tab=hq]');tips()};
let st=base();st.players[0].health=25;st.players[1].health=30;reboot(st);hq();
ok(/2 players need rest/.test(g.text())&&/to make/.test(g.text()),'two tired players are a call to make');
g.click('.call [data-act=day-rest]');ok(st.players.slice(0,2).every(p=>S().jobs[p.id]==='rest')&&!g.has('[data-act=day-rest]'),'one tap rests both, without leaving HQ, and the call is gone');
ok(st.players.slice(2).every(p=>S().jobs[p.id]!=='rest'),'nobody else was changed');
g.click('.call [data-act=day-all][data-k=work]');ok(S().players.every(p=>S().jobs[p.id]==='work'),'everyone to work from HQ');
g.click('.call [data-act=day-all][data-k=train]');ok(S().players.every(p=>!['work','rest'].includes(S().jobs[p.id])),'everyone to train from HQ');
g.click('.call [data-act=day-all][data-k=coach]');ok(g.has('#todayhq'),'the coach plans the day and he is still on HQ');
// the office
reboot(base());hq();g.click('[data-act=room][data-k=office]');ok(g.has('.office img')&&g.d.querySelectorAll('.advice').length<=1,'the office shows one idea at a time');
const n0=(g.d.querySelector('.advice .eyebrow')||{textContent:''}).textContent;if(g.has('[data-act=idea-next]')){g.click('[data-act=idea-next]');ok(g.d.querySelector('.advice .eyebrow').textContent!==n0,'Next idea moves on: '+n0+' to '+g.d.querySelector('.advice .eyebrow').textContent);}
let k=0;while(g.has('[data-act=advice-skip]')&&k++<15)g.click('[data-act=advice-skip]');ok(k<15,'Not now puts every idea away ('+k+')');
hq();ok(!g.has('.office')&&g.has('#todayhq'),'the HQ tab leaves the office');
// game day still has the coach
reboot(base({day:6}));hq();ok(/Game day/.test(g.text())&&g.has('[data-act=room]')&&g.has('.call [data-tab=events]')&&!g.has('[data-act=runday]'),'Saturday: the match and the coach, nothing to run');
// fans
reboot(base());hq();g.click('[data-act=fan-pick]');const f0=S().fans;g.click('.fanpick [data-act=fanev]:not([disabled])');ok(S().fans>f0&&S().day===3,'a fan event from HQ: +'+(S().fans-f0)+' fans and a day used');tips();ok(/Done for this week/.test(g.text()),'and it is done for the week');
ok(/900|9\d\d|1,\d{3}/.test(g.d.querySelector('#fans').textContent)&&!g.d.querySelector('#fans').hidden,'fans sit beside the cash');
{const x=base({fanD:-85});reboot(x);hq();ok(/−85/.test(g.d.querySelector('#fans .down').textContent),'a losing week shows a minus');}
{const x=base({trophies:[0,0,0,0,0,0],unlocked:0,fans:0,merch:0,lad:null});delete x.fanD;x.hired={coach:0,tech:0,scout:0,pit:0,mgr:0,trainer:0,field:0};x.staff=Object.assign({},x.hired);reboot(x);hq();ok(g.d.querySelectorAll('.call.locked').length===2&&!g.has('[data-act=room]')&&!g.has('[data-act=fan-pick]'),'early on, staff and fans are locked with what opens them');}
// finance
reboot(base());hq();g.click('[data-tab=fin]');tips();ok(g.has('.bkrow')&&/The books/.test(g.text()),'Finance opens the books');g.click('[data-act=books][data-k=bs]');ok(g.d.querySelector('[data-tab=fin]').getAttribute('aria-current')==='true','and stays on Finance');
{const x=base({week:1});reboot(x);tips();g.click('[data-tab=fin]');ok(/Week 2|week 2/.test(g.text())&&!g.has('.bkrow'),'week one: Finance is locked until week 2');}
ok(g.errs.length===0,'no page errors '+g.errs.join(' | '));
