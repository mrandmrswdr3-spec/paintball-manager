const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const src=f=>fs.readFileSync(f,'utf8');
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const store={};let skew=0;
function boot(){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.matchMedia=()=>({matches:true});w.addEventListener('error',e=>errs.push(e.message));for(const k in store)w.localStorage.setItem(k,store[k]);w.HTMLMediaElement.prototype.play=()=>Promise.resolve();const real=w.Date.now.bind(w.Date);w.Date.now=()=>real()+skew;}});
  const w=dom.window,d=w.document;return {w,d,errs,click:s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()},has:s=>!!d.querySelector(s),text:()=>d.querySelector('#view').textContent,keep(){for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);store[k]=w.localStorage.getItem(k)}}};}
const deskSay=g=>{let o='';const n=g.d.querySelectorAll('#staffdesk .dk').length;for(let i=0;i<n;i++){const b=g.d.querySelectorAll('#staffdesk .dk')[i];if(b.getAttribute('aria-expanded')==='false')b.click();o+=g.d.querySelector('.dkopen').textContent+' '}return o};
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
const K='paintball-manager-v1';
let g=boot();const PB=g.w.PB;g.d.querySelector('#team-name').value='Kit Crew';g.click('[data-act=start]');
['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]'].forEach(s=>{if(g.has(s))g.click(s)});
const S=()=>JSON.parse(g.w.localStorage.getItem(K));
const reboot=st=>{store[K]=JSON.stringify(st);g=boot()};
const tips=()=>{for(let i=0;i<8;i++){['[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=tour-skip]'].forEach(s=>{const t=g.d.querySelector(s);if(t)t.click()})}};
const gearPage=seg=>{g.click('[data-tab=shop]');tips();g.click('[data-act=bay-seg][data-k='+(seg||'kit')+']');tips()};
// engine: partner versions add to the stat, with no last version
{const p={spd:50,acc:50,sta:50,pref:'F'};const a=PB.effective(p,'M',{cleats:0,mask:0},null,0,{}),b=PB.effective(p,'M',{cleats:0,mask:0,lab:{shoe:3,mask:2,mark:1}},null,0,{});
 ok(b.spd===a.spd+3&&b.sta===a.sta+2&&b.acc===a.acc+1,'partner gear: shoes +3 speed, masks +2 stamina, markers +1 accuracy');
 ok(PB.labCost(0)===1200&&PB.labCost(5)>PB.labCost(4)&&PB.labCost(30)>1e6&&PB.labWeeks(0)===1&&PB.labWeeks(40)===4,'each version costs more ('+[0,1,2,3,4,5].map(PB.labCost).join(', ')+'...) and takes 1 to 4 weeks');
 const k0=PB.kitOf({color:'#e2265b'});ok(k0.pat==='solid'&&k0.c2==='#ffffff'&&k0.shoe.st===0,'a save from before uniforms gets a plain kit');
 ok(PB.kitOf({color:'#ffffff'}).c2==='#14171a','a white team gets dark trim');
 ok(JSON.stringify(PB.kitFor('Chrono Kids','#2f7fe0'))===JSON.stringify(PB.kitFor('Chrono Kids','#2f7fe0'))&&PB.kitFor('A','#000000').pat!==undefined,'another team always gets the same made-up kit');}
// a brand-new team can reach Team gear without owning a marker
{let st=S();st.markers=[];st.players.forEach(p=>{});reboot(st);tips();}ok(S().markers.length===0,'a team with no marker on the rack');gearPage();
ok(g.d.querySelectorAll('canvas[data-kit]').length===2&&/Uniform/.test(g.text()),'the Gear room has a Uniform tab with the uniform, front and back');
g.click('[data-act=kit-slot][data-k=look]');tips();ok(g.d.querySelectorAll('[data-act=kit-pat]').length===8&&g.d.querySelectorAll('[data-act=kit-pat][disabled]').length===5,'eight patterns: three free, five that come with uniform versions');
g.click('[data-act=kit-pat][data-k=sash]');tips();ok(S().kit.pat==='sash','Sash is picked');
g.d.querySelector('[data-act=kit-pat][data-k=fade]').click();ok(S().kit.pat==='sash','a locked pattern cannot be picked');
g.click('[data-act=kit-c2][data-c="#e7c14b"]');tips();ok(S().kit.c2==='#e7c14b','gold is the second colour');
g.click('[data-act=bay-seg][data-k=mask]');tips();g.click('[data-act=mask-slot][data-k=look]');tips();g.click('[data-act=kit-lens][data-i="1"]');tips();g.click('[data-act=kit-shell][data-i="1"]');tips();ok(S().kit.lens===1&&S().kit.shell===1,'amber lens, team-colour mask');
g.click('[data-act=bay-seg][data-k=kit]');tips();ok(!g.has('[data-act=lab-go]')&&g.has('.lockbox')&&/Uniform partner/.test(g.text())&&/Opens: win the Backyard Brawl/.test(g.text()),'gear partners are one padlocked box for a new team, saying what opens it');
gearPage('shoe');ok(!g.has('[data-act=shoe-st]')&&!g.has('[data-act=shoe-sign]'),'no shoe designer before the shoe partner opens');
{const nums=S().players.map(p=>p.num);ok(nums.every(n=>n>=1&&n<=99)&&new Set(nums).size===nums.length,'every player has his own number: '+nums.join(', '));}
// win the Backyard Brawl: the uniform partner opens
{let st=S();st.trophies[0]=1;st.unlocked=1;st.cash=5000;st.day=6;reboot(st);tips();gearPage();
 g.click('[data-act=kit-sign]');tips();g.click('[data-act=kit-slot][data-k=look]');tips();const b=g.d.querySelector('[data-act=kit-lab][data-k=kit]');ok(b&&!b.disabled&&/\$1[.,]2/.test(b.textContent),'Kitforge will make uniform v1 for $1,200');
 const c0=S().cash;b.click();tips();const s=S();console.log('   cash',c0,'->',s.cash,'proj',JSON.stringify(s.gear.projs),'errs',g.errs.join('|'));ok(s.cash===c0-1200&&s.gear.projs.kit&&s.gear.projs.kit.w===1,'paid, and the project takes one week');
 ok(g.d.querySelectorAll('[data-act=kit-lab]').length===1&&g.has('[data-act=kit-lab][disabled]')&&/1 week left/.test(g.text()),'its own lab, and it is busy');
 ok((s.wk.items||[]).some(x=>x.c==='Gear partners'&&x.v===1200),'it is on the books as Gear partners');
 // close the week
 g.click('[data-tab=events]');tips();g.click('[data-act=lg-enter][data-n="3"]');g.click('[data-act=sim]');if(g.has('[data-act=match-close]'))g.click('[data-act=match-close]');tips();g.click('[data-act=finish]');tips();
 const s2=S();ok(s2.gear.lab&&s2.gear.lab.kit===1&&!s2.gear.projs.kit&&s2.labDone.length===1&&s2.labDone[0].k==='kit','a week later uniform v1 is done');
 g.click('[data-tab=hq]');tips();ok(/Uniform v1 is ready: new patterns and \+5% merchandise/.test(deskSay(g)),'HQ says so');
 gearPage();g.click('[data-act=kit-slot][data-k=look]');tips();ok(g.d.querySelectorAll('[data-act=kit-pat][disabled]').length===3,'v1 unlocked Stripes and Hoops');
 g.click('[data-act=kit-pat][data-k=stripes]');tips();ok(S().kit.pat==='stripes','Stripes is picked');}
// merchandise: +5% a version
{let st=S();st.fans=4000;st.merch=2;st.gear.lab={kit:0};st.day=6;st.cash=0;reboot(st);tips();g.click('[data-tab=team]');tips();const sp=[...g.d.querySelectorAll('button')].find(x=>/^sponsors/i.test(x.textContent.trim()));if(sp)sp.click();tips();
 const m0=+/\$([\d,]+) a week/.exec(g.text())[1].replace(/,/g,'');st=S();st.gear.lab={kit:4};reboot(st);tips();g.click('[data-tab=team]');tips();const sp2=[...g.d.querySelectorAll('button')].find(x=>/^sponsors/i.test(x.textContent.trim()));if(sp2)sp2.click();tips();
 const m4=+/\$([\d,]+) a week/.exec(g.text())[1].replace(/,/g,'');ok(Math.abs(m4/m0-1.2)<0.01,'uniform v4 sells 20% more merchandise ($'+m0+' to $'+m4+' a week)');}
// the shoe partner: opens with the County Open, and lets you create a shoe
{let st=S();st.trophies[1]=1;st.cash=9000;st.day=6;reboot(st);tips();gearPage('shoe');g.click('[data-act=shoe-sign]');tips();g.click('[data-act=shoe-slot][data-k=look]');tips();
 ok(g.has('[data-act=shoe-st]')&&g.d.querySelectorAll('canvas[data-kit=shoe]').length===1,'the shoe designer is there');
 g.click('[data-act=shoe-st][data-i="2"]');tips();g.click('[data-act=shoe-c][data-w=c1][data-c="#ffffff"]');tips();g.click('[data-act=shoe-c][data-w=c2][data-c="#e7c14b"]');tips();
 g.d.querySelector('#shoe-name').value='Bandit One';g.click('[data-act=shoe-name]');tips();
 const sh=S().kit.shoe;ok(sh.st===2&&sh.c1==='#ffffff'&&sh.c2==='#e7c14b'&&sh.name==='Bandit One','a white and gold high top called Bandit One');
 ok(S().kit.pat==='stripes'&&S().kit.c2==='#e7c14b','the uniform was left alone');
 g.click('[data-act=shoe-slot][data-k=cleats]');tips();const b=g.d.querySelector('[data-act=shoe-lab][data-k=shoe]');ok(b&&!b.disabled,'Turfhawk will build shoe v1');b.click();tips();
 let s=S();s.gear.projs.shoe.w=1;s.day=6;reboot(s);tips();g.click('[data-tab=events]');tips();
 const kind=['L','L','C','L','L','S','L','L','T','L','L','G'][S().lg.wk-1];
 if(kind==='L'){g.click('[data-act=lg-enter][data-n="3"]');g.click('[data-act=sim]');if(g.has('[data-act=match-close]'))g.click('[data-act=match-close]');tips();g.click('[data-act=finish]')}else g.click('[data-act=week-end]');tips();
 ok(S().gear.lab.shoe===1,'shoe v1 is done');gearPage('shoe');ok(/Turfhawk · v1/.test(g.text())&&/Speed\+1/.test(g.text()),'the shoe card shows +1 Speed from the partner');}
// a player's number can be changed; a teammate who wears it swaps
{const st=S(),a=st.players[0],b=st.players[1];g.click('[data-tab=team]');tips();g.click('[data-act=open-player][data-id="'+a.id+'"]');tips();
 ok(g.d.querySelector('[data-act=num-open]').textContent==='#'+a.num,'his card shows #'+a.num);
 g.click('[data-act=num-open]');tips();g.d.querySelector('#num-in').value=String(b.num);g.click('[data-act=num-save]');tips();
 const s2=S(),a2=s2.players.find(p=>p.id===a.id),b2=s2.players.find(p=>p.id===b.id);ok(a2.num===b.num&&b2.num===a.num,'he took #'+b.num+' and his teammate now wears #'+a.num);
 g.click('[data-act=num-open]');tips();g.d.querySelector('#num-in').value='140';g.click('[data-act=num-save]');tips();ok(S().players.find(p=>p.id===a.id).num===b.num,'a number past 99 is refused');
 const nums=S().players.map(p=>p.num);ok(new Set(nums).size===nums.length,'still nobody shares a number');}
ok(g.errs.length===0,'no page errors '+g.errs.join(' | '));
