const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const src=f=>fs.readFileSync(f,'utf8');
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const store={};let skew=0;
function boot(){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.matchMedia=()=>({matches:true});w.addEventListener('error',e=>errs.push(e.message));for(const k in store)w.localStorage.setItem(k,store[k]);w.HTMLMediaElement.prototype.play=()=>Promise.resolve();const real=w.Date.now.bind(w.Date);w.Date.now=()=>real()+skew;}});
  const w=dom.window,d=w.document;return {w,d,errs,click:s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()},has:s=>!!d.querySelector(s),text:()=>d.querySelector('#view').textContent,keep(){for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);store[k]=w.localStorage.getItem(k)}}};}
const deskSay=g=>{let o='';const n=g.d.querySelectorAll('#staffdesk .dk').length;for(let i=0;i<n;i++){const b=g.d.querySelectorAll('#staffdesk .dk')[i];if(b.getAttribute('aria-expanded')==='false')b.click();o+=g.d.querySelector('.dkopen').textContent+' '}return o};
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
const K='paintball-manager-v1';
let g=boot();const PB=g.w.PB;g.d.defaultView.__team='Lab Crew';g.click('[data-act=start]');
['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]'].forEach(s=>{if(g.has(s))g.click(s)});
const S=()=>JSON.parse(g.w.localStorage.getItem(K));
const reboot=st=>{store[K]=JSON.stringify(st);g=boot()};
const tips=()=>{for(let i=0;i<8;i++){['[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=tour-skip]'].forEach(s=>{const t=g.d.querySelector(s);if(t)t.click()})}};

const week=()=>{g.click('[data-tab=events]');tips();if(g.has('[data-act=lg-enter]')){g.click('[data-act=lg-enter][data-n="3"]');g.click('[data-act=sim]');if(g.has('[data-act=match-close]'))g.click('[data-act=match-close]');tips();g.click('[data-act=finish]')}else g.click('[data-act=week-end]');tips()};
const lab=s=>{g.click('[data-tab=lab]');tips();if(s){g.click(s);tips()}},on=(k,f)=>lab('[data-act=rd-on][data-k='+k+'][data-f='+f+']'),next=more=>{const st=Object.assign(S(),more||{});st.day=6;reboot(st);tips();week()};
// the numbers: steady is the old price at the old pace, and each dollar buys less than the one before
ok(PB.labPace(1200,1200)===1&&PB.labPace(0,1200)===0&&PB.labPace(500,0)===0,'steady money is the old price and the old pace');
{let last=1e9,good=true;for(let i=1;i<40;i++){const gain=PB.labPace(i,10)-PB.labPace(i-1,10);if(!(gain>0&&gain<last))good=false;last=gain}ok(good,'every extra dollar helps, and helps less than the last');}
ok(PB.LAB_STEPS.every((x,i,a)=>!i||x>a[i-1]),'the dial only climbs: '+PB.LAB_STEPS.slice(0,9).join(', ')+' ...');
// a save from before, one project running and already paid for, a budget and "Team gear" in the books
{let st=S();st.trophies=[1,1,1,1,0,0];st.cash=90000;st.week=9;st.day=2;st.gear={cleats:1,mask:0,deal:{shoe:1},lab:{kit:1},proj:{k:'shoe',f:'grip',w:2}};st.labDone={k:'kit',f:'kit',lv:1};st.budget={gear:500};delete st.rd;
 st.wk=Object.assign({work:0,prize:0,ach:0,fee:0,start:st.cash},st.wk,{items:[{d:'out',c:'Team gear',l:'Turf sole',v:200}]});st.books={ytd:{'out:Team gear':500},wks:3};reboot(st);tips();
 g.click('[data-tab=hq]');tips();ok(/Uniform v1 is ready/.test(deskSay(g)),'an old finished project still shows');
 lab();ok(g.d.querySelector('#rdnow').textContent==='$0'&&/Ready this week/.test(g.d.querySelector('#lab-shoe').textContent),'what he already paid for is ready this week, with no money set');
 next();ok(S().gear.lab.grip===1&&S().gear.projs.shoe.d===0&&!(S().pnl.items||[]).some(x=>x.c==='Gear partners')&&!('budget' in S()),'and it is done for free');}
ok([...(g.click('[data-tab=shop]'),tips(),g.d).querySelectorAll('[data-act=bay-seg]')].filter(b=>b.closest('.gearseg')).map(b=>b.firstChild.textContent).join()==='Markers,Uniform,Shoes,Masks,Paint','the Gear room keeps its five tabs');
{const all=['','kit','shoe','mask'].map(k=>{g.click('[data-tab=shop]');tips();const b=[...g.d.querySelectorAll('.gearseg [data-act=bay-seg]')].find(x=>x.dataset.k===k);b.click();tips();return !g.has('#view [data-act=rd-on]')&&!g.has('#view [data-act$="-sign"]')&&g.has('.lablink')});ok(all.every(Boolean),'no research and no signing left in the Gear room, only the way to the Lab');}
// everything at once, one amount
lab('[data-act=mask-sign]');on('kit','kit');on('shoe','sup');on('mask','air');on('mark','mark');g.click('[data-act=rd-fair]');tips();
{const ys=[...g.d.querySelectorAll('.labtracks [aria-pressed=true]')];ok(ys.length===4&&ys.every(b=>/Researching/.test(b.textContent))&&g.d.querySelectorAll('.labtracks [aria-pressed=false]').length>4&&/Yellow is being researched/.test(g.text()),'each yellow one says Researching, and a line explains it');}
{const s=S(),c=s.cash;ok(['kit','shoe','mask','mark'].every(k=>s.gear.projs[k]),'four labs at work at once');ok(s.rd===6000,'one steady amount for all four: $'+s.rd);
 next({cash:200000});const t=S(),it=(t.pnl.items||[]).filter(x=>x.c==='Gear partners');ok(it.length===1&&it[0].v===6000,'one line in the books, $6,000');ok(t.gear.lab.kit===2&&t.gear.lab.sup===1&&t.gear.lab.air===1&&t.gear.lab.mark===1,'a week later each has its next version');
 g.click('[data-tab=hq]');tips();ok(/Uniform v2 is ready/.test(deskSay(g))&&/Masks v1 is ready/.test(deskSay(g))&&/Markers v1 is ready/.test(deskSay(g)),'HQ names them');}
// stop, switch and keep what is done
{let st=S();st.gear.projs={shoe:{f:'sup',d:0.5}};reboot(st);tips();on('shoe','grip');ok(S().gear.projs.shoe.f==='grip'&&S().gear.projs.shoe.d===0.5,'switching keeps what is done');on('shoe','grip');ok(S().gear.projs.shoe.off===1,'tap it again to stop');
 const c=S().gear.projs.shoe.d;next({cash:50000});ok(S().gear.projs.shoe.d===c&&!(S().pnl.items||[]).some(x=>x.c==='Gear partners'),'nothing running, nothing charged');}
// slow is slower and cheaper, big money carries into the next version
{let st=S();st.gear.projs={shoe:{f:'shoe',d:0}};st.gear.lab={};next(Object.assign(st,{rd:250,cash:50000}));const d=S().gear.projs.shoe.d;ok(d>0.3&&d<0.5&&!S().gear.lab.shoe,'$250 on a $1,200 version does '+Math.round(d*100)+'% in a week');
 st=S();st.gear.projs={shoe:{f:'shoe',d:0}};next(Object.assign(st,{rd:20000,cash:300000}));const n=S().gear.lab.shoe;ok(n>=2&&n<=5&&S().gear.projs.shoe.d<1&&S().labDone.length===1&&S().labDone[0].lv===n,'$20,000 a week makes '+n+' versions in one go, not the '+Math.round(20000/1200)+' a straight line would pay for');}
// wages come first
{let st=S();st.gear.projs={shoe:{f:'shoe',d:0.2}};next(Object.assign(st,{rd:600000,cash:20000}));const s=S();ok(s.labDry===1&&s.gear.projs.shoe.d===0.2&&!(s.pnl.items||[]).some(x=>x.c==='Gear partners')&&s.cash>=0,'not enough after wages: no work, no charge');
 g.click('[data-tab=hq]');tips();ok(/The Lab did no work/.test(g.text()),'and HQ says so');}
{const s=S();ok(s.books.ytd['out:Uniform, shoes, masks']>=500&&!('out:Team gear' in s.books.ytd),'the books dropped the old name and kept the money');}
// the scope: shown padlocked in both rooms, not for sale, until a match can use it
const mkPage=s=>{g.click('[data-tab=shop]');tips();[...g.d.querySelectorAll('.gearseg [data-act=bay-seg]')].find(x=>x.dataset.k==='').click();tips();if(s){g.click('[data-act=mk-slot][data-k='+s+']');tips()}};
ok(!PB.SCOPE_ON&&PB.scopeOf({scope:'s3'},{lab:{scope:4}})===1,'no scope in a match yet');lab();ok(!g.has('[data-f=scope]')&&/Coming soon/.test(g.d.querySelector('#lab-scope').textContent),'the Lab shows it padlocked');mkPage();ok(!g.has('[data-act=mk-slot][data-k=scope]')&&g.has('.soon[disabled]'),'so does the Gear room, and nobody can pay for one');
ok(S().markers.every(m=>m.scope===undefined||m.scope==='s0'),'no marker has one');
ok([0,1,2,3,10,60].every((v,i,a)=>PB.scopeZoom('s0',v)===1&&PB.scopeZoom('s3',v)<=2.5&&(!i||PB.scopeZoom('s3',v)>PB.scopeZoom('s3',a[i-1]))),'long scope: '+[0,1,2,3,10].map(v=>PB.scopeZoom('s3',v)+'x').join(', ')+', never past 2.5x');
{const sp=()=>{g.click('[data-tab=team]');tips();g.click('[data-act=team-tab][data-k=sponsors]');tips()};
 const st0=S();st0.trophies=[1,1,1,1,1,1];st0.hired=Object.assign(st0.hired||{},{mgr:1});st0.staff=Object.assign({},st0.staff,{mgr:1});st0.sponsors=['s0'];reboot(st0);tips();(g.w||g.d.defaultView).PB.setScope(false);sp();ok(g.has('#sp-scope')&&g.has('#sp-scope button[disabled]')&&!S().gear.deal.scope,'the sponsor shows, and cannot be signed before scopes work');
 (g.w||g.d.defaultView).PB.setScope(true);lab();ok(g.has('#lab-scope.offer')&&!g.has('[data-f=scope]'),'no scope research until the sponsor is signed');g.click('#lab-scope [data-act=new-go]');tips();ok(g.has('[data-act=scope-sign]'),'the Lab sends him to the Sponsors page');
 g.click('[data-act=scope-sign]');tips();ok(S().gear.deal.scope===1&&S().sponsors.join()==='s0','signed, with no sponsor slot used');
 lab('[data-act=rd-on][data-k=scope][data-f=scope]');ok(S().gear.projs.scope.f==='scope'&&/2x to 2.1x/i.test(g.d.querySelector('#lab-scope').textContent),'switched on, the Lab researches it: '+g.d.querySelector('#lab-scope').textContent.match(/long scope[^A]*x/i)[0]);
 mkPage('scope');const c=S().cash;ok(g.d.querySelectorAll('[data-act=mk-fit]').length===3,'and the Gear room sells three');g.click('[data-act=mk-fit][data-part=s2]');tips();ok(S().markers.some(m=>m.scope==='s2')&&c-S().cash>=400&&c-S().cash<=500,'a short scope is fitted for $'+(c-S().cash));
 const PB2=(g.w||g.d.defaultView).PB,E=PB2;const m=S().markers.find(x=>x.scope==='s2');ok(PB2.scopeOf(m,S().gear)===1.5&&PB2.markerStats(m).spd<E.markerStats(Object.assign({},m,{scope:'s0'})).spd,'1.5x in the match pack, and its weight costs a little Speed');E.setScope(false);}
ok(g.errs.length===0,'no page errors '+g.errs.join(' | '));
