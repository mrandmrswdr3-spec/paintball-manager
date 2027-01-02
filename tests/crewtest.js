const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const src=f=>fs.readFileSync(f,'utf8');
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const store={};let skew=0;
function boot(){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.matchMedia=()=>({matches:true});w.addEventListener('error',e=>errs.push(e.message));for(const k in store)w.localStorage.setItem(k,store[k]);w.HTMLMediaElement.prototype.play=()=>Promise.resolve();const real=w.Date.now.bind(w.Date);w.Date.now=()=>real()+skew;}});
  const w=dom.window,d=w.document;return {w,d,errs,click:s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()},has:s=>!!d.querySelector(s),text:()=>d.querySelector('#view').textContent,keep(){for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);store[k]=w.localStorage.getItem(k)}}};}
const deskSay=g=>{let o='';const n=g.d.querySelectorAll('#staffdesk .dk').length;for(let i=0;i<n;i++){const b=g.d.querySelectorAll('#staffdesk .dk')[i];if(b.getAttribute('aria-expanded')==='false')b.click();o+=g.d.querySelector('.dkopen').textContent+' '}return o};
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
const K='paintball-manager-v1';
let g=boot();const PB=g.w.PB;g.d.defaultView.__team='Front Office';g.click('[data-act=start]');
['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]'].forEach(s=>{if(g.has(s))g.click(s)});
const S=()=>JSON.parse(g.w.localStorage.getItem(K));
const reboot=st=>{store[K]=JSON.stringify(st);g=boot()};
const tips=()=>{for(let i=0;i<8;i++){['[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=tour-skip]'].forEach(s=>{const t=g.d.querySelector(s);if(t)t.click()})}};
const staffPage=()=>{g.click('[data-tab=team]');tips();g.click('[data-act=team-tab][data-k=staff]');tips()};
// engine: levels never stop, and each is worth a little less past 3
{const e=PB.eLv;ok(e(0)===0&&e(1)===1&&e(3)===3&&e(4)>3.4&&e(4)<3.5&&e(10)>e(9)&&e(200)<6.0001&&e(200)>5.99,'a level is worth 1, 2, 3, then 3.45, 3.83 ... always more, never 6');
 ok(PB.staffCost('coach',0)===400&&PB.staffCost('coach',2)===5000&&PB.staffCost('coach',3)===12500&&PB.staffCost('coach',9)>PB.staffCost('coach',8),'a course costs 400, 1,500, 5,000, 12,500 and on up');
 ok(PB.staffTitle('coach',3)==='Former pro'&&PB.staffTitle('coach',5)==='Former pro ★★','titles go on past the third with stars');
 ok(PB.scoutAcc(3)===0.92&&PB.scoutAcc(8)>0.92&&PB.scoutAcc(80)<=0.99,'a scout past level 3 keeps getting closer to always right');
 // the old money loop: buy cheap with a level-3 specialist and a sponsor discount, sell for more
 let bad=0,n=0;[0,1,2,3,5,9].forEach(t=>[0,0.15].forEach(dc=>Object.keys(PB.ITEM).forEach(id=>{const it=PB.ITEM[id];if(!(it.price>0))return;n++;if(PB.sellFor(it,t,dc)>=PB.priceFor(it,t,dc))bad++})));
 ok(bad===0&&n>100,'nothing sells for as much as it costs, at any specialist level, with or without the sponsor discount ('+n+' checked)');
 const it=PB.ITEM[Object.keys(PB.ITEM).find(id=>PB.ITEM[id].price>=400)];ok(PB.sellFor(it,0)===Math.round(it.price*0.5),'with no specialist a part still sells for half');
 const mk=PB.genStaffMarket(PB.rng(3),4,4);ok(mk.length===4&&new Set(mk.map(c=>c.k)).size===4&&mk.every(c=>c.lv>=1&&c.lv<=3&&c.k!=='field'&&/ /.test(c.n)),'four people looking for work, each for a different seat: '+mk.map(c=>c.n+' ('+c.k+' '+c.lv+')').join(', '));}
// staff opens
{let st=S();st.trophies=[1,1,1,1,0,0];st.unlocked=4;st.cash=60000;st.day=1;reboot(st);tips();staffPage();
 ok(g.d.querySelectorAll('[data-act=hire]').length===7&&/Seat is empty/.test(g.text())&&/Athletic trainer/.test(g.text()),'six empty seats and the home field; one seat is the athletic trainer');
 g.click('[data-act=staff-find]');ok(g.d.querySelectorAll('[data-act=staff-sign]').length===4&&/looking for work/.test(g.text()),'four staff recruits are listed');
 const c0=S().cash;staffPage();g.click('[data-act=hire][data-k=coach]');tips();let s=S();
 const spent=x=>(x.wk.items||[]).filter(i=>i.c==='Hiring and upgrades').reduce((t,i)=>t+i.v,0);ok(spent(s)===400&&s.crew.coach&&/ /.test(s.crew.coach.n)&&s.crew.coach.lv===1&&s.hired.coach===1&&s.staff.coach===1,'hired a coach for $400: '+s.crew.coach.n+', level 1');
 ok(g.text().includes(s.crew.coach.n)&&/Volunteer parent/.test(g.text())&&/Course · \$1,500/.test(g.text()),'his card shows his name, his title and the next course');
 g.click('[data-act=hire][data-k=coach]');tips();g.click('[data-act=hire][data-k=coach]');tips();g.click('[data-act=hire][data-k=coach]');tips();s=S();
 ok(s.crew.coach.lv===4&&s.hired.coach===4&&spent(s)===400+1500+5000+12500,'three courses later he is level 4 (past the old top)');
 ok(/Former pro ★/.test(g.text())&&/Training\s*\+69%/.test(g.text())&&/Course · \$31\.3k/.test(g.text()),'level 4: Former pro ★, training +69%, next course $31.3k');
 ok(!/Fully upgraded/.test(g.text().replace(/Home field[\s\S]*/,'')),'no staff seat says fully upgraded');}
// sign a recruit: he takes the seat
{let st=S();st.staffMarket=[{id:11,k:'coach',n:'Dana Ruiz',lv:2},{id:12,k:'mgr',n:'Sam Okoro',lv:2},{id:13,k:'trainer',n:'Lee Park',lv:1},{id:14,k:'pit',n:'Jo Vance',lv:3}];st.cash=60000;reboot(st);tips();staffPage();g.click('[data-act=staff-find]');
 ok(/Not as good as .* \(level 4\)/.test(g.text())&&/That seat is empty/.test(g.text()),'each recruit is compared with who you have');
 const c0=S().cash;g.click('[data-act=staff-sign][data-id="12"]');tips();let s=S();
 ok(s.crew.mgr.n==='Sam Okoro'&&s.hired.mgr===2&&s.staff.mgr===2&&c0-s.cash<=PB.staffFee('mgr',2)&&c0-s.cash>=PB.staffFee('mgr',2)-600&&s.staffMarket.length===3,'signed Sam Okoro as team manager, level 2, for $'+PB.staffFee('mgr',2));
 g.click('[data-act=staff-sign][data-id="13"]');tips();ok(S().crew.trainer.n==='Lee Park'&&S().staff.trainer===1,'and Lee Park as athletic trainer');
 // sponsors, then a weaker manager: the extra sponsor leaves
 s=S();s.sponsors=['s0','s1'];s.staffMarket=[{id:21,k:'mgr',n:'New Guy',lv:1}];reboot(s);tips();staffPage();g.click('[data-act=staff-find]');g.click('[data-act=staff-sign][data-id="21"]');tips();
 ok(S().crew.mgr.n==='New Guy'&&S().sponsors.length===1,'a level 1 manager can only keep one sponsor');
 // let go: two taps
 tips();staffPage();g.click('[data-act=staff-go][data-k=mgr]');ok(S().crew.mgr&&/Tap again: sponsors leave too/.test(g.text()),'letting someone go takes a second tap');
 g.click('[data-act=staff-go][data-k=mgr]');tips();s=S();ok(!s.crew.mgr&&s.hired.mgr===0&&s.staff.mgr===0&&s.sponsors.length===0,'the manager is gone, and so are his sponsors');}
// weeks on the job: he moves up by himself, and the recruits change
{let st=S();st.crew.trainer.xp=PB.staffXpNeed(1)-1;st.day=6;st.cash=60000;const ids=(st.staffMarket||[]).map(c=>c.id).join();reboot(st);tips();
 g.click('[data-tab=events]');tips();const kind=S().lg.cal[S().lg.wk-1];
 if(kind==='L'){g.click('[data-act=lg-enter][data-n="3"]');g.click('[data-act=sim]');if(g.has('[data-act=match-close]'))g.click('[data-act=match-close]');tips();g.click('[data-act=finish]')}else g.click('[data-act=week-end]');tips();
 const s=S();ok(s.crew.trainer.lv===2&&s.crew.trainer.xp===0&&s.hired.trainer===2&&s.staff.trainer===2,'after enough paid weeks the trainer is level 2');
 ok(s.crew.coach.xp===1,'the coach has one more week behind him');
 g.click('[data-tab=hq]');tips();ok(/Moved up: Lee Park · athletic trainer level 2/.test(deskSay(g)),'HQ says who moved up');
 ok(s.staffMarket.length===4&&s.staffMarket.map(c=>c.id).join()!==ids,'new people are looking for work this week');
 ok(s.pnl.items.some(x=>x.c==='Staff wages'),'wages are on the books');}
// an old save with staff: everyone gets a name and keeps his level
{let st=S();delete st.crew;st.hired={coach:3,tech:2,scout:0,pit:1,mgr:1,field:2};st.staff=Object.assign({},st.hired);delete st.staffMarket;reboot(st);tips();staffPage();
 const s=S();ok(s.crew.coach.lv===3&&s.crew.tech.lv===2&&s.crew.pit.lv===1&&s.crew.mgr.lv===1&&!s.crew.scout&&!s.crew.field&&s.hired.trainer===0,'an older team keeps its staff, now with names: '+['coach','tech','pit','mgr'].map(k=>s.crew[k].n).join(', '));
 g.click('[data-act=staff-find]');ok(g.d.querySelectorAll('[data-act=staff-sign]').length===4,'and sees recruits straight away');
 staffPage();ok(/Fully upgraded|Upgrade · /.test(g.text()),'the home field is still a place with three steps');}
ok(g.errs.length===0,'no page errors '+g.errs.join(' | '));
