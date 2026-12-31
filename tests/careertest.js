// Careers: two raises come from working, then pay only grows by investing; a course and a career change both pay off.
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const src=f=>fs.readFileSync(f,'utf8');
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const store={};
function boot(){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-classic','1');w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:false}));w.localStorage.setItem('paintball-manager-news','99');w.matchMedia=()=>({matches:true});w.addEventListener('error',e=>errs.push(e.message));for(const k in store)w.localStorage.setItem(k,store[k]);w.HTMLMediaElement.prototype.play=()=>Promise.resolve();}});
  const w=dom.window,d=w.document;return {w,d,errs,click:s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()},has:s=>!!d.querySelector(s),text:()=>d.querySelector('#view').textContent};}
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
const K='paintball-manager-v1';
let g=boot();g.d.querySelector('#team-name').value='Kings';g.click('[data-act=start]');
['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]'].forEach(s=>{if(g.has(s))g.click(s)});
const S=()=>JSON.parse(g.w.localStorage.getItem(K));
const PB=g.w.PB;
// work a player for a long time: raises stop at two
let st=S();const id=st.players[0].id;st.players.forEach(p=>{p.job.r=0;p.job.d=0});st.jobs=st.jobs||{};store[K]=JSON.stringify(st);g=boot();
for(let wk=0;wk<8;wk++){g.click('[data-tab=hq]');if(g.has('[data-act=plan-work]'))g.click('[data-act=plan-work]');let n=0;while(g.has('[data-act=runday]')&&n++<6)g.click('[data-act=runday]');g.click('[data-tab=team]');while(g.has('[data-act=runday]')&&n++<12)g.click('[data-act=runday]');
  g.click('[data-tab=events]');const b=[...g.d.querySelectorAll('[data-act=enter]')].filter(x=>!x.disabled)[0];if(b){b.click();let q=0;while(g.has('[data-act=sim]')&&q++<6){g.click('[data-act=sim]');g.click('[data-act=match-close]')}if(g.has('[data-act=finish]'))g.click('[data-act=finish]')}}
const worked=S().players.map(p=>[p.job.d,p.job.r]);
ok(worked.some(x=>x[0]>=15)&&worked.every(x=>x[1]<=2),'after weeks of work nobody is past 2 raises: '+JSON.stringify(worked));
// locked before 5 wins
st=S();st.wins=2;st.trophies=st.trophies.map(()=>0);st.lg=null;st.unlocked=0;if(st.lad)delete st.lad.w5;st.cash=50000;st.players[0].job={n:'Dog walker',m:0.6,r:2,d:10};store[K]=JSON.stringify(st);g=boot();
g.click('[data-tab=team]');g.click('[data-act=sq-tap][data-id="'+id+'"]');g.click('[data-act=open-player]');g.click('[data-act=career-go]');
ok(/Win the Backyard Brawl to promote players/.test(g.text())&&!g.has('[data-act=career-promo][data-id="'+id+'"]'),'careers are locked before the first trophy and say what opens them');
st=S();st.wins=5;st.trophies[0]=1;store[K]=JSON.stringify(st);g=boot();g.click('[data-tab=team]');g.click('[data-act=sq-tap][data-id="'+id+'"]');g.click('[data-act=open-player]');g.click('[data-act=career-go]');
ok(/Career · Sports/.test(g.text())&&g.d.querySelectorAll('.cstep').length===7&&g.d.querySelector('.cstep.at').textContent==='Dog walker','an old Dog walker lands in Sports, step 1 of 7');
let p0=S().players[0],pay0=g.w.PB.payFor(p0,S().unlocked);
g.click('[data-act=career-promo][data-id="'+id+'"]');
let p1=S().players[0];
ok(p1.job.n==='Lawn mowing'&&p1.job.l===1&&p1.job.r===2&&g.w.PB.payFor(p1,S().unlocked)>pay0,'a promotion moves him to Lawn mowing and lifts pay from '+pay0+' to '+g.w.PB.payFor(p1,S().unlocked));
g.click('[data-act=career-fields]');
const picks=[...g.d.querySelectorAll('[data-act=career-field]')].map(b=>b.dataset.k);
ok(picks.length===9&&picks.includes('medicine')&&picks.includes('law'),'nine other careers are offered, with medicine and law among them');
g.click('[data-act=career-field][data-k=medicine]');
let p2=S().players[0];
ok(p2.job.f==='medicine'&&p2.job.n==='Hospital volunteer'&&p2.job.r===2&&p2.job.dip===5,'picking Medicine starts him a step lower as a Hospital volunteer, raises kept, 5 learning days');
const full=q=>g.w.PB.payFor(Object.assign({},q,{job:Object.assign({},q.job,{dip:0})}),S().unlocked);
ok(g.w.PB.payFor(p2,S().unlocked)<full(p2),'pay is halved while he learns');
let n=0;st=S();st.cash=5000000;store[K]=JSON.stringify(st);g=boot();g.click('[data-tab=team]');g.click('[data-act=sq-tap][data-id="'+id+'"]');g.click('[data-act=open-player]');g.click('[data-act=career-go]');
while(g.has('[data-act=career-promo][data-id="'+id+'"]')&&n++<10)g.click('[data-act=career-promo][data-id="'+id+'"]');
let p3=S().players[0];
ok(/^Doctor ★/.test(p3.job.n)&&p3.job.x>=4&&/Extra training/.test(g.text()),'six promotions reach Doctor and extra training goes on past it');
ok(full(p3)>full(p1)*3,'a Doctor earns far more than he did mowing lawns: '+full(p3)+' against '+full(p1));
ok(/Player careers/.test(JSON.stringify(S().wk||{})+JSON.stringify(S().pnl||{})),'promotions and the move are booked in the profit and loss');
ok(Object.values(g.w.PB.FIELDS).every(F=>F.steps.length===7)&&Object.keys(g.w.PB.FIELDS).length===10,'ten fields, seven steps each');
ok(!g.errs.length,'no page errors '+g.errs.join('|'));
