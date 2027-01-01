const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const src=f=>fs.readFileSync(f,'utf8');
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const store={};let skew=0;
function boot(){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.matchMedia=()=>({matches:true});w.addEventListener('error',e=>errs.push(e.message));for(const k in store)w.localStorage.setItem(k,store[k]);w.HTMLMediaElement.prototype.play=()=>Promise.resolve();const real=w.Date.now.bind(w.Date);w.Date.now=()=>real()+skew;}});
  const w=dom.window,d=w.document;return {w,d,errs,click:s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()},has:s=>!!d.querySelector(s),text:()=>d.querySelector('#view').textContent,keep(){for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);store[k]=w.localStorage.getItem(k)}}};}
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
const K='paintball-manager-v1';
let g=boot();const PB=g.w.PB;g.d.querySelector('#team-name').value='Boss Crew';g.click('[data-act=start]');
['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]'].forEach(s=>{if(g.has(s))g.click(s)});
const S=()=>JSON.parse(g.w.localStorage.getItem(K));
const reboot=st=>{store[K]=JSON.stringify(st);g=boot()};
const tips=()=>{for(let i=0;i<8;i++){['[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=tour-skip]'].forEach(s=>{const t=g.d.querySelector(s);if(t)t.click()})}};
const gearPage=seg=>{g.click('[data-tab=shop]');tips();g.click('[data-act=bay-seg][data-k='+(seg||'kit')+']');tips()};

// the gear specialist runs the Gear room
ok([0,1,2,5].every(v=>PB.labPay(v,0)===PB.labCost(v)&&PB.labTime(v,0)===PB.labWeeks(v)),'nobody hired: research costs and takes what it always did');
{let last=1e9,good=true;for(let l=0;l<40;l++){const c=PB.labPay(3,l);if(c>last||c<PB.labCost(3)*0.75)good=false;last=c}ok(good&&PB.labPay(3,9)<PB.labPay(3,3),'every level makes it cheaper, and never by more than a quarter');ok(PB.labTime(3,3)===1&&PB.labTime(3,2)===2&&PB.labTime(0,3)===1,'from level 3 a long project is a week sooner');}
const base=(lv,more)=>{const st=S();st.trophies=[1,1,1,1,1,1];st.steps={town:1,tri:1,gate:1,border:1};st.week=9;st.day=2;st.cash=90000;st.lg=null;st.tour=null;st.gear={cleats:0,mask:0,lab:{},projs:{},deal:{kit:1,shoe:1,mask:1}};st.hired=Object.assign({},st.hired,{tech:lv});st.staff=Object.assign({},st.staff,{tech:lv});st.crew=lv?{tech:{n:'Gus Hale',lv,xp:0}}:{};Object.assign(st,more||{});reboot(st);tips()};
const boss=k=>{g.click('[data-tab=shop]');tips();const b=g.d.querySelectorAll('.gearseg')[0].querySelectorAll('button')[['mark','kit','shoe','mask','paint'].indexOf(k)];b.click();tips();const c=g.d.querySelector('#gearboss');return c?c.textContent.replace(/\s+/g,' '):''};
base(0);ok(/Nobody is running this room/.test(boss('shoe')),'nobody hired: the room says so');g.click('[data-act=boss-staff]');tips();ok(/Gear specialist/.test(g.text()),'and the button goes to the staff page');
{const st=S();st.trophies=[0,0,0,0,0,0];st.steps={};st.unlocked=0;st.hired={};st.staff={coach:0,tech:0,scout:0,pit:0,mgr:0,trainer:0,field:0};reboot(st);tips();ok(boss('mark')==='','before staff open, a new team sees nothing of it');}
base(1);{const t=boss('shoe');ok(/Run by Gus Hale/.test(t)&&/level 1/.test(t)&&/Level 2: weather/.test(t),'his name, his level, and what he learns next');ok(!/research\./.test(t)&&!/Rain|Heat at|Cold at/.test(t),'a beginner does not talk weather or research');
 const c=S().cash,j=JSON.stringify(S().gear);g.click('#bossgo');tips();ok(S().cash<c&&JSON.stringify(S().gear)!==j,'his button buys it');}
// find a week with rain at the next event: level 1 says nothing, level 2 does
{const G2=()=>({cleats:2,mask:2,lab:{},projs:{},deal:{kit:1,shoe:1,mask:1}});const at=lv=>{for(let w=9;w<80;w++){base(lv,{week:w,gear:G2()});const t=boss('shoe');if(/Rain at/.test(t))return{w,t}}return null};const r=at(2);ok(r&&/(studs|spikes|claws)/i.test(r.t),'level 2: '+(r&&r.t.slice(0,170)));base(1,{week:r.w,gear:G2()});ok(!/Rain at/.test(boss('shoe')),'the same week, a beginner misses it');
 base(3,{week:r.w,gear:G2()});ok(/Rain at.*pants/.test(boss('kit')),'he covers the uniform too');}
// level 3: shop finished, he sends you to the Lab, and runs that too
{const full={cleats:4,mask:4,grip:3,sup:3,glare:3,fog:3,air:3,jersey:3,pants:3,pads:3,lab:{},projs:{},deal:{kit:1,shoe:1,mask:1}};base(3,{gear:full,fans:5000,merch:2});
 ok(/next step up is the Lab/.test(boss('shoe')),'the shop is finished: '+boss('shoe').slice(0,140));g.click('#bossgo');tips();ok(g.has('.labpage'),'his button opens the Lab');
 const say=()=>g.d.querySelector('#gearboss').textContent.replace(/\s+/g,' ');ok(/I want .* research/.test(say()),'in the Lab: '+say().slice(0,150));g.click('#bossgo');tips();ok(Object.keys(S().gear.projs).length===1,'started');
 ok(/need money/.test(say()),'then he asks for money');g.click('#bossgo');tips();ok(S().rd>0,'and sets a steady amount: $'+S().rd);for(let i=0;i<3;i++){g.click('#bossgo');tips()}ok(Object.keys(S().gear.projs).length===4&&/Every lab is working/.test(say()),'four labs at work, and he is happy');
 base(2,{gear:{cleats:4,mask:4,grip:2,sup:2,lab:{},projs:{},deal:{shoe:1}}});ok(/Send me on a course/.test(boss('shoe')),'level 2 with an empty shop asks for training');}
// short of money: he says what to save for and has no button
base(2,{cash:100});ok(/Save \$/.test(boss('mask'))&&!g.has('#bossgo'),'no money: he tells you what to save for');
base(2,{gear:{cleats:0,mask:0,deal:{}}});g.click('[data-tab=lab]');tips();ok(/wants to sign with us/.test(g.d.querySelector('#gearboss').textContent),'an unsigned partner comes first');g.click('#bossgo');tips();ok(S().gear.deal.kit===1,'and he can sign it');
// markers and paint
base(3);{const t=boss('mark');ok(/“/.test(t),'markers: '+t.slice(0,170));const b=JSON.stringify([S().markers,S().gear.projs]);if(g.has('#bossgo')&&!/Lab/.test(t)){g.click('#bossgo');tips();ok(JSON.stringify([S().markers,S().gear.projs])!==b,'and the button does it');}}
{const t=boss('paint');if(t){ok(/paint/i.test(t),'paint: '+t.slice(0,150));if(g.has('#bossgo')){g.click('#bossgo');tips();ok(S().paint.use!=='prac','and it is loaded');}}}
// his wage was missed
base(2);{const st=S();st.staff.tech=0;reboot(st);tips();ok(/sitting out until his wage is paid/.test(boss('kit')),'unpaid: he is sitting out');}
ok(g.errs.length===0,'no page errors '+g.errs.join(' | '));
