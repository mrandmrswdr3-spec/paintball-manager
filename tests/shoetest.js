const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const src=f=>fs.readFileSync(f,'utf8');
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const store={};let skew=0;
function boot(){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.matchMedia=()=>({matches:true});w.addEventListener('error',e=>errs.push(e.message));for(const k in store)w.localStorage.setItem(k,store[k]);w.HTMLMediaElement.prototype.play=()=>Promise.resolve();const real=w.Date.now.bind(w.Date);w.Date.now=()=>real()+skew;}});
  const w=dom.window,d=w.document;return {w,d,errs,click:s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()},has:s=>!!d.querySelector(s),text:()=>d.querySelector('#view').textContent,keep(){for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);store[k]=w.localStorage.getItem(k)}}};}
const deskSay=g=>{let o='';const n=g.d.querySelectorAll('#staffdesk .dk').length;for(let i=0;i<n;i++){const b=g.d.querySelectorAll('#staffdesk .dk')[i];if(b.getAttribute('aria-expanded')==='false')b.click();o+=g.d.querySelector('.dkopen').textContent+' '}return o};
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
const K='paintball-manager-v1';
let g=boot();const PB=g.w.PB;g.d.defaultView.__team='Shoe Crew';g.click('[data-act=start]');
['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]'].forEach(s=>{if(g.has(s))g.click(s)});
const S=()=>JSON.parse(g.w.localStorage.getItem(K));
const reboot=st=>{store[K]=JSON.stringify(st);g=boot()};
const tips=()=>{for(let i=0;i<8;i++){['[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=tour-skip]'].forEach(s=>{const t=g.d.querySelector(s);if(t)t.click()})}};
const gearPage=seg=>{g.click('[data-tab=shop]');tips();g.click('[data-act=bay-seg][data-k='+(seg||'kit')+']');tips()};
const lab=s=>{g.click('[data-tab=lab]');tips();if(s){g.click(s);tips()}};

// the rules
{const G0={cleats:0,mask:0},p={spd:50,acc:50,sta:50,pref:'F'};
 ok(PB.shoeGrip(G0)===0&&PB.shoeSup(G0)===0&&PB.effective(p,'F',G0,null,0,{}).grip===undefined,'a stock shoe changes nothing');
 ok(Math.abs(PB.shoeGrip({grip:3})-0.6)<1e-9&&PB.shoeGrip({grip:3,lab:{grip:200}})<=1&&PB.shoeSup({sup:3,lab:{sup:2}})>0.45,'parts and research add up and never pass everything');
 ok(PB.mudPace(50,0)===0.6+0.4*50/99&&PB.mudPace(50,0.5)>PB.mudPace(50,0)&&PB.mudPace(50,1)===1&&PB.mudPace(150,0.5)===PB.mudPace(150,0),'grip gives back what the mud took, and never more');}
// a save from before: speed kept, a finished version means signed
{let st=S();st.trophies=[1,1,0,0,0,0];st.gear={cleats:3,mask:1,lab:{shoe:2}};st.cash=60000;st.week=9;st.day=2;delete st.fans;reboot(st);tips();ok(S().gear.cleats===3&&S().gear.lab.shoe===2,'an old team keeps its shoe and its versions');gearPage('shoe');ok(/Turfhawk · v2/.test(g.text())&&/Speed\+14/.test(g.text()),'and shows it');lab();ok(g.has('[data-act=rd-on][data-k=shoe]')&&!g.has('[data-act=shoe-sign]'),'and counts as signed');}
// off the shelf, then the offer
{let st=S();st.gear={cleats:0,mask:0};st.trophies=[1,0,0,0,0,0];st.lg=null;reboot(st);tips();gearPage('shoe');let c=S().cash;
 g.click('[data-act=gear][data-k=cleats][data-i="3"]');tips();ok(S().gear.cleats===3&&S().cash===c-2300,'straight to the speed sole costs the same as one at a time');
 g.click('[data-act=shoe-slot][data-k=grip]');tips();c=S().cash;g.click('[data-act=shoe-buy][data-i="2"]');tips();ok(S().gear.grip===2&&S().cash===c-1500,'field spikes from flat: $1,500');
 ok(!g.has('[data-act=shoe-buy][data-i="3"]')&&/Partner/.test(g.text()),'the best spikes and research wait for the partner');
 lab();ok(!g.has('[data-act=shoe-sign]')&&g.has('#lab-shoe.locked'),'no offer before the County Open');
 st=S();st.trophies[1]=1;reboot(st);tips();lab();ok(g.has('[data-act=shoe-sign]'),'the offer comes with the win');g.click('[data-act=shoe-sign]');tips();ok(S().gear.deal.shoe===1,'signed');gearPage('shoe');
 g.click('[data-act=shoe-slot][data-k=grip]');tips();g.click('[data-act=shoe-buy][data-i="3"]');tips();ok(S().gear.grip===3,'the partner makes mud claws');
 c=S().cash;lab('[data-act=rd-on][data-k=shoe][data-f=grip]');g.click('[data-act=rd-fair]');tips();const s=S();ok(s.cash===c&&s.gear.projs.shoe.f==='grip'&&s.rd>=1200,'grip research has started');gearPage('shoe');ok(/Spikes · 1 week left/.test(g.text()),'and the shoe page says so');}
// finish it, then sell it with a name on
const week=()=>{g.click('[data-tab=events]');tips();if(g.has('[data-act=lg-enter]')){g.click('[data-act=lg-enter][data-n="3"]');g.click('[data-act=sim]');if(g.has('[data-act=match-close]'))g.click('[data-act=match-close]');tips();g.click('[data-act=finish]')}else g.click('[data-act=week-end]');tips()};
{let st=S();st.day=6;st.fans=5000;st.merch=2;reboot(st);tips();if(!S().lg)console.log('   no league yet');week();ok(S().gear.lab.grip===1&&!S().gear.lab.shoe,'a week later grip is better, speed is not');
 g.click('[data-tab=hq]');tips();ok(/Shoes v1 is ready: more grip in the mud/.test(deskSay(g)),'HQ says what got better');
 gearPage('shoe');const b=g.d.querySelector('[data-act=shoe-sig]'),id=+b.dataset.id;ok(b,'now it can go on sale');b.click();tips();ok(S().gear.sig.shoe===id&&/a week/.test(g.d.querySelector('#shoesell').textContent),'his name is on it');
 st=S();st.day=6;reboot(st);tips();week();const it=(S().pnl.items||[]).filter(x=>x.c==='Merchandise'&&x.d==='in');ok(it.length===2&&it.some(x=>x.v>0&&x.v<it[0].v&&/·/.test(x.l)),'the books show the shoe on its own line: '+it.map(x=>x.l+' $'+x.v).join(' | '));}
// rain, by simulation: the same teams, one in partner spikes
{const mk=g=>PB.rolesFor(3).map((r,i)=>PB.effective({spd:55,acc:55,sta:55,pref:r},r,g,null,0,{}));console.log('   grip in the team stats',mk({cleats:0,mask:0,grip:3})[0].grip);}
ok(g.errs.length===0,'no page errors '+g.errs.join(' | '));
