const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const src=f=>fs.readFileSync(f,'utf8');
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const store={};let skew=0;
function boot(){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.matchMedia=()=>({matches:true});w.addEventListener('error',e=>errs.push(e.message));for(const k in store)w.localStorage.setItem(k,store[k]);w.HTMLMediaElement.prototype.play=()=>Promise.resolve();const real=w.Date.now.bind(w.Date);w.Date.now=()=>real()+skew;}});
  const w=dom.window,d=w.document;return {w,d,errs,click:s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()},has:s=>!!d.querySelector(s),text:()=>d.querySelector('#view').textContent,keep(){for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);store[k]=w.localStorage.getItem(k)}}};}
const deskSay=g=>{let o='';const n=g.d.querySelectorAll('#staffdesk .dk').length;for(let i=0;i<n;i++){const b=g.d.querySelectorAll('#staffdesk .dk')[i];if(b.getAttribute('aria-expanded')==='false')b.click();o+=g.d.querySelector('.dkopen').textContent+' '}return o};
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
const K='paintball-manager-v1';
let g=boot();const PB=g.w.PB;g.d.defaultView.__team='Mask Crew';g.click('[data-act=start]');
['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]'].forEach(s=>{if(g.has(s))g.click(s)});
const S=()=>JSON.parse(g.w.localStorage.getItem(K));
const reboot=st=>{store[K]=JSON.stringify(st);g=boot()};
const tips=()=>{for(let i=0;i<8;i++){['[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=tour-skip]'].forEach(s=>{const t=g.d.querySelector(s);if(t)t.click()})}};
const gearPage=seg=>{g.click('[data-tab=shop]');tips();g.click('[data-act=bay-seg][data-k='+(seg||'kit')+']');tips()};
const lab=s=>{g.click('[data-tab=lab]');tips();if(s){g.click(s);tips()}};

// the rules
{const G0={cleats:0,mask:0},p={spd:50,acc:50,sta:50,pref:'F'},e0=PB.effective(p,'F',G0,null,0,{}),e1=PB.effective(p,'F',{cleats:0,mask:2,glare:1,fog:2,air:3},null,0,{});
 ok(!('glare' in e0)&&!('fog' in e0)&&!('air' in e0),'a stock mask changes nothing');
 ok(e1.sta===e0.sta+8&&e1.glare===0.015&&e1.fog===0.5&&e1.air===0.7,'weight is Stamina, the rest work in their own weather');
 ok(PB.maskFx({glare:3,lab:{glare:300}},'glare')<=0.07&&PB.maskFx({fog:3,lab:{fog:300}},'fog')<=1&&PB.maskFx({fog:3,lab:{fog:1}},'fog')>0.7,'research always helps and never passes the top');
 ok(!/protect|safer/i.test(JSON.stringify(PB.MASK)),'no mask is sold as safer than another');
 const T=()=>PB.rolesFor(3).map(x=>PB.effective({spd:55,acc:55,sta:55,pref:x},x,G0,null,0,{})),run=wx=>{const r=PB.rng(9),F=Object.assign({},PB.FIELD0,{wx});let s='';for(let i=0;i<60;i++)s+=PB.simulateMatch(T(),T(),'hold','rush',r,{field:F}).won?1:0;return s};
 ok(['clear','rain','wind','hot','cold'].every(w=>run(w)===run(w)),'the same seed plays the same match in every weather');}
// an old team
{let st=S();st.trophies=[1,1,1,0,0,0];st.gear={cleats:1,mask:3,deal:{shoe:1},lab:{mask:2}};st.cash=60000;st.week=9;st.day=2;reboot(st);tips();gearPage('mask');
 ok(S().gear.mask===3&&S().gear.deal.mask===1&&S().gear.deal.shoe===1&&/Clearcrest · v2/.test(g.text())&&/Stamina\+14/.test(g.text()),'an old team keeps its masks and versions, and counts as signed');}
// off the shelf, the offer, the partner
{let st=S();st.gear={cleats:0,mask:0};st.trophies=[1,1,0,0,0,0];st.lg=null;st.kit={};reboot(st);tips();gearPage('mask');let c=S().cash;
 g.click('[data-act=gear][data-k=mask][data-i="2"]');tips();ok(S().gear.mask===2&&S().cash===c-800,'straight to the light shell: $800');
 g.click('[data-act=mask-slot][data-k=fog]');tips();c=S().cash;g.click('[data-act=mask-buy][data-i="2"]');tips();ok(S().gear.fog===2&&S().cash===c-1500,'a coated pane: $1,500');
 ok(!g.has('[data-act=mask-buy][data-i="3"]')&&/Partner/.test(g.text())&&/Opens: win the State Cup/.test(g.text()),'the best part waits for the partner, and the padlock says when');
 st=S();st.trophies[2]=1;reboot(st);tips();lab('[data-act=mask-sign]');ok(S().gear.deal.mask===1,'signed');gearPage('mask');
 g.click('[data-act=mask-slot][data-k=air]');tips();g.click('[data-act=mask-buy][data-i="3"]');tips();ok(S().gear.air===3,'Clearcrest makes the ram intakes');
 lab('[data-act=rd-on][data-k=mask][data-f=air]');g.click('[data-act=rd-fair]');tips();ok(S().gear.projs.mask.f==='air','airflow research has started');gearPage('mask');
 g.click('[data-act=mask-slot][data-k=look]');tips();g.click('[data-act=mask-st][data-i="3"]');tips();g.click('[data-act=mask-c][data-w=c1][data-c="#ffffff"]');tips();g.d.querySelector('#mask-name').value='Splat Shield';g.click('[data-act=mask-name]');tips();
 const k=PB.kitOf(S()).mask;ok(k.st===3&&k.c1==='#ffffff'&&k.name==='Splat Shield'&&/Splat Shield/.test(g.text()),'a white jaw mask called Splat Shield');ok(PB.kitOf(S()).shoe.name==='','the shoe was left alone');}
// finished, sold, on the books
const week=()=>{g.click('[data-tab=events]');tips();if(g.has('[data-act=lg-enter]')){g.click('[data-act=lg-enter][data-n="3"]');g.click('[data-act=sim]');if(g.has('[data-act=match-close]'))g.click('[data-act=match-close]');tips();g.click('[data-act=finish]')}else g.click('[data-act=week-end]');tips()};
{let st=S();st.day=6;st.fans=5000;st.merch=2;st.gear.deal.shoe=1;st.gear.lab={shoe:1};st.gear.sig={shoe:st.players[0].id};reboot(st);tips();week();ok(S().gear.lab.air===1,'airflow v1 is done');g.click('[data-tab=hq]');tips();ok(/Masks v1 is ready: cooler heads in the heat/.test(deskSay(g)),'HQ says so');
 gearPage('mask');g.click('[data-act=mask-sig]');tips();ok(S().gear.sig.mask&&S().gear.sig.shoe&&/a week/.test(g.d.querySelector('#masksell').textContent),'on sale, and the shoe still is too');
 st=S();st.day=6;reboot(st);tips();week();const it=(S().pnl.items||[]).filter(x=>x.c==='Merchandise'&&x.d==='in');ok(it.length===3&&it.some(x=>/Splat Shield/.test(x.l)&&x.v>0),'merchandise, shoe and mask each have a line');}
ok(g.errs.length===0,'no page errors '+g.errs.join(' | '));
