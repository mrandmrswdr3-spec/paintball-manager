const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const src=f=>fs.readFileSync(f,'utf8');
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const store={};let skew=0;
function boot(){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.matchMedia=()=>({matches:true});w.addEventListener('error',e=>errs.push(e.message));for(const k in store)w.localStorage.setItem(k,store[k]);w.HTMLMediaElement.prototype.play=()=>Promise.resolve();const real=w.Date.now.bind(w.Date);w.Date.now=()=>real()+skew;}});
  const w=dom.window,d=w.document;return {w,d,errs,click:s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()},has:s=>!!d.querySelector(s),text:()=>d.querySelector('#view').textContent,keep(){for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);store[k]=w.localStorage.getItem(k)}}};}
const deskSay=g=>{let o='';const n=g.d.querySelectorAll('#staffdesk .dk').length;for(let i=0;i<n;i++){const b=g.d.querySelectorAll('#staffdesk .dk')[i];if(b.getAttribute('aria-expanded')==='false')b.click();o+=g.d.querySelector('.dkopen').textContent+' '}return o};
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
const K='paintball-manager-v1';
let g=boot();const PB=g.w.PB;g.d.querySelector('#team-name').value='Lab Crew';g.click('[data-act=start]');
['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]'].forEach(s=>{if(g.has(s))g.click(s)});
const S=()=>JSON.parse(g.w.localStorage.getItem(K));
const reboot=st=>{store[K]=JSON.stringify(st);g=boot()};
const tips=()=>{for(let i=0;i<8;i++){['[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=tour-skip]'].forEach(s=>{const t=g.d.querySelector(s);if(t)t.click()})}};
const gearPage=seg=>{g.click('[data-tab=shop]');tips();g.click('[data-act=bay-seg][data-k='+(seg||'kit')+']');tips()};

// every piece of gear has its own tab and its own lab
const week=()=>{g.click('[data-tab=events]');tips();if(g.has('[data-act=lg-enter]')){g.click('[data-act=lg-enter][data-n="3"]');g.click('[data-act=sim]');if(g.has('[data-act=match-close]'))g.click('[data-act=match-close]');tips();g.click('[data-act=finish]')}else g.click('[data-act=week-end]');tips()};
// a save from before, with one project running and "Team gear" in the books
{let st=S();st.trophies=[1,1,1,1,0,0];st.cash=90000;st.week=9;st.day=2;st.gear={cleats:1,mask:0,deal:{shoe:1},lab:{kit:1},proj:{k:'shoe',f:'grip',w:2}};st.labDone={k:'kit',f:'kit',lv:1};
 st.wk=Object.assign({work:0,prize:0,ach:0,fee:0,start:st.cash},st.wk,{items:[{d:'out',c:'Team gear',l:'Turf sole',v:200}]});st.books={ytd:{'out:Team gear':500},wks:3};reboot(st);tips();
 g.click('[data-tab=hq]');tips();ok(/Uniform v1 is ready/.test(deskSay(g)),'an old finished project still shows');
 gearPage('shoe');g.click('[data-act=shoe-slot][data-k=grip]');tips();ok(/2 weeks left/.test(g.text()),'the project that was running carries over to the shoe lab');}
ok([...g.d.querySelectorAll('[data-act=bay-seg]')].filter(b=>b.closest('.gearseg')).map(b=>b.firstChild.textContent).join()==='Markers,Uniform,Shoes,Masks,Paint','five tabs: markers first, each piece beside it');
const c0=S().cash;
gearPage('kit');g.click('[data-act=kit-slot][data-k=look]');tips();g.click('[data-act=kit-lab][data-k=kit]');tips();gearPage('mask');g.click('[data-act=mask-sign]');tips();ok(!g.d.querySelector('[data-act=mask-lab][data-k=mask]').disabled,'the mask lab is free while shoes and uniform are busy');g.click('[data-act=mask-lab][data-k=mask]');tips();
g.click('[data-act=bay-seg]');tips();ok(g.has('[data-act=lab-go][data-k=mark]'),'the marker lab is on the Markers tab');g.click('[data-act=lab-go][data-k=mark]');tips();
{const s=S();ok(['kit','shoe','mask','mark'].every(k=>s.gear.projs[k])&&!s.gear.proj,'four labs at work at once');ok(s.cash===c0-1800-1200-1200,'each at its own price');ok((s.wk.items||[]).every(x=>x.c!=='Team gear')&&s.books.ytd['out:Uniform, shoes, masks']===500&&!('out:Team gear' in s.books.ytd),'the books dropped the old name and kept the money');
 g.d.querySelector('[data-act=lab-go][data-k=mark]').click();ok(S().cash===s.cash,'a busy lab cannot be paid twice');}
{let st=S();st.day=6;reboot(st);tips();week();const s=S();ok(s.gear.lab.kit===2&&s.gear.lab.mask===1&&s.gear.lab.mark===1&&s.gear.projs.shoe.w===1,'a week later three are done and the shoe has a week to go');
 g.click('[data-tab=hq]');tips();const ds=deskSay(g);ok(/Uniform v2 is ready/.test(ds)&&/Masks v1 is ready/.test(ds)&&/Markers v1 is ready/.test(ds),'HQ names all three');}
ok(!/Team gear/.test(g.text()),'no Team gear left on screen');
ok(g.errs.length===0,'no page errors '+g.errs.join(' | '));
