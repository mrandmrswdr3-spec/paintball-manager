const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const src=f=>fs.readFileSync(f,'utf8');
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const store={};let skew=0;
function boot(){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.matchMedia=()=>({matches:true});w.addEventListener('error',e=>errs.push(e.message));for(const k in store)w.localStorage.setItem(k,store[k]);w.HTMLMediaElement.prototype.play=()=>Promise.resolve();const real=w.Date.now.bind(w.Date);w.Date.now=()=>real()+skew;}});
  const w=dom.window,d=w.document;return {w,d,errs,click:s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()},has:s=>!!d.querySelector(s),text:()=>d.querySelector('#view').textContent,keep(){for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);store[k]=w.localStorage.getItem(k)}}};}
const deskSay=g=>{let o='';const n=g.d.querySelectorAll('#staffdesk .dk').length;for(let i=0;i<n;i++){const b=g.d.querySelectorAll('#staffdesk .dk')[i];if(b.getAttribute('aria-expanded')==='false')b.click();o+=g.d.querySelector('.dkopen').textContent+' '}return o};
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
const K='paintball-manager-v1';
let g=boot();const PB=g.w.PB;g.d.defaultView.__team='Uni Crew';g.click('[data-act=start]');
['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]'].forEach(s=>{if(g.has(s))g.click(s)});
const S=()=>JSON.parse(g.w.localStorage.getItem(K));
const reboot=st=>{store[K]=JSON.stringify(st);g=boot()};
const tips=()=>{for(let i=0;i<8;i++){['[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=tour-skip]'].forEach(s=>{const t=g.d.querySelector(s);if(t)t.click()})}};
const gearPage=seg=>{g.click('[data-tab=shop]');tips();g.click('[data-act=bay-seg][data-k='+(seg||'kit')+']');tips()};
const lab=s=>{g.click('[data-tab=lab]');tips();if(s){g.click(s);tips()}};

// the rules
{const G0={cleats:0,mask:0},p={spd:50,acc:50,sta:50,pref:'F'},E=x=>PB.effective(p,'F',Object.assign({},G0,x),null,0,{}),near=(a,b)=>Math.abs(a-b)<1e-9;
 ok(!('warm' in E({}))&&!('grip' in E({}))&&!('air' in E({})),'stock clothes change nothing');
 ok(E({jersey:2}).warm===0.3&&E({jersey:2}).air===0.3&&E({pants:2}).grip===0.3,'the jersey is for heat and cold, pants for rain');
 ok(near(E({pants:2,grip:2}).grip,1-0.7*0.6)&&near(E({jersey:2,air:2}).air,1-0.7*0.5),'two parts against the same weather share what is left');
 ok(PB.uniFx({pads:3,lab:{pads:300}},'pads')<=1&&PB.uniFx({pads:3,lab:{pads:1}},'pads')>0.45,'research always helps and never passes everything');
 ok(E({grip:2}).grip===0.4&&E({air:3}).air===0.7,'shoes and masks alone are as before');}
// cool gear in the heat: never worse than none, for fit legs and for tired ones
{const wins=(sta,x)=>{const T=q=>PB.rolesFor(3).map(r=>PB.effective({spd:55,acc:55,sta,pref:r},r,Object.assign({cleats:0,mask:0},q),null,0,{})),F=Object.assign({},PB.FIELD0,{wx:'hot'}),r=PB.rng(21);let w=0;for(let i=0;i<4000;i++)if(PB.simulateMatch(T(x),T({}),'hold',['hold','rush','flank'][i%3],r,{field:F}).won)w++;return w/40};
 [25,55,90].forEach(s=>{const a=wins(s,{}),b=wins(s,{air:3,jersey:3});ok(b>a,'Stamina '+s+' in the heat: '+a.toFixed(1)+'% without, '+b.toFixed(1)+'% with');});}
// an old team with two uniform versions
{let st=S();st.trophies=[1,1,0,0,0,0];st.steps={town:1,tri:1};st.gear={cleats:1,mask:1,deal:{shoe:1},lab:{kit:2}};st.kit={pat:'chevron',c2:'#e7c14b'};st.cash=60000;st.week=9;st.day=2;reboot(st);tips();gearPage('kit');
 ok(S().gear.deal.kit===1&&/Kitforge · v2/.test(g.text())&&/Merch\+10%/.test(g.text())&&PB.kitOf(S()).pat==='chevron','keeps its versions and its pattern, and counts as signed');}
// off the shelf, the offer, the partner
{let st=S();st.gear={cleats:0,mask:0};st.trophies=[1,0,0,0,0,0];st.steps={town:1};st.lg=null;st.kit={};reboot(st);tips();gearPage('kit');let c=S().cash;
 ok(g.has('canvas[data-kit=front]')&&g.has('canvas[data-kit=back]'),'front and back, even with no 3D');
 g.click('[data-act=kit-buy][data-i="2"]');tips();ok(S().gear.jersey===2&&S().cash===c-1500,'an all-weather jersey: $1,500');
 ok(!g.has('[data-act=kit-buy][data-i="3"]')&&/Partner/.test(g.text()),'smart cloth waits for the partner');
 g.click('[data-act=kit-slot][data-k=look]');tips();ok(g.has('[data-act=kit-pat]')&&!g.has('[data-act=kit-st]')&&!g.has('#kit-name'),'patterns are free, your own cut and name are not');
 st=S();st.trophies[1]=1;st.steps.tri=1;reboot(st);tips();lab('[data-act=kit-sign]');ok(S().gear.deal.kit===1,'signed');gearPage('kit');
 g.click('[data-act=kit-slot][data-k=pads]');tips();g.click('[data-act=kit-buy][data-i="3"]');tips();ok(S().gear.pads===3,'full upper padding');
 lab('[data-act=rd-on][data-k=kit][data-f=pads]');g.click('[data-act=rd-fair]');tips();ok(S().gear.projs.kit.f==='pads','padding research has started');gearPage('kit');
 g.click('[data-act=kit-slot][data-k=look]');tips();g.click('[data-act=kit-st][data-i="2"]');tips();g.click('[data-act=kit-c][data-w=c3][data-c="#ffffff"]');tips();g.d.querySelector('#kit-name').value='Splat Home';g.click('[data-act=kit-name]');tips();
 const k=PB.kitOf(S());ok(k.st===2&&k.c3==='#ffffff'&&k.name==='Splat Home'&&k.shoe.name===''&&k.mask.name==='','a hooded uniform with white pants called Splat Home');}
// finished, sold under a number
const week=()=>{g.click('[data-tab=events]');tips();if(g.has('[data-act=lg-enter]')){g.click('[data-act=lg-enter][data-n="3"]');g.click('[data-act=sim]');if(g.has('[data-act=match-close]'))g.click('[data-act=match-close]');tips();g.click('[data-act=finish]')}else g.click('[data-act=week-end]');tips()};
{let st=S();st.day=6;st.fans=5000;st.merch=2;reboot(st);tips();week();ok(S().gear.lab.pads===1&&!S().gear.lab.kit,'padding v1 is done, and it is not a pattern');g.click('[data-tab=hq]');tips();ok(/Uniform v1 is ready: fewer upper-body injuries/.test(deskSay(g)),'HQ says so');
 gearPage('kit');const b=g.d.querySelector('[data-act=kit-sig]'),id=+b.dataset.id;b.click();tips();ok(S().gear.sig.kit===id&&g.d.querySelector('canvas[data-kit=back]').dataset.num===String(S().players.find(p=>p.id===id).num),'his number is on sale and on the back');
 st=S();st.day=6;reboot(st);tips();week();const it=(S().pnl.items||[]).filter(x=>x.c==='Merchandise'&&x.d==='in');ok(it.length===2&&it.some(x=>/Splat Home/.test(x.l)&&x.v>0),'its own line in the books');}
ok(g.errs.length===0,'no page errors '+g.errs.join(' | '));
