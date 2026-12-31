const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const src=f=>fs.readFileSync(f,'utf8');
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const store={};let skew=0;
function boot(){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.matchMedia=()=>({matches:true});w.addEventListener('error',e=>errs.push(e.message));for(const k in store)w.localStorage.setItem(k,store[k]);w.HTMLMediaElement.prototype.play=()=>Promise.resolve();const real=w.Date.now.bind(w.Date);w.Date.now=()=>real()+skew;}});
  const w=dom.window,d=w.document;return {w,d,errs,click:s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()},has:s=>!!d.querySelector(s),text:()=>d.querySelector('#view').textContent,keep(){for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);store[k]=w.localStorage.getItem(k)}}};}
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
const K='paintball-manager-v1';
let g=boot();g.d.querySelector('#team-name').value='Cooks';g.click('[data-act=start]');
['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]'].forEach(s=>{if(g.has(s))g.click(s)});
const S=()=>JSON.parse(g.w.localStorage.getItem(K));
const reboot=st=>{store[K]=JSON.stringify(st);g=boot()};
const tips=()=>{for(let i=0;i<8;i++){['[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=tour-skip]'].forEach(s=>{const t=g.d.querySelector(s);if(t)t.click()})}};
const open=()=>{g.click('[data-tab=cx]');tips();const b=g.d.querySelector('[data-act=cx-sel][data-k=conc]');if(b)b.click();tips()};
const weekly=()=>{const m=/\$([\d,]+) a week/.exec(g.text());return m?+m[1].replace(/,/g,''):-1};
let st=S();st.trophies[0]=1;st.cash=60000;st.fans=1000;st.cx={lv:{field:2,stands:1,conc:1},jobs:[],crew:1};reboot(st);tips();open();
ok(g.d.querySelectorAll('[data-act=food-next]').length===2,'a snack table has 2 dishes');
ok(/Hot dog/.test(g.text())&&/Soda/.test(g.text()),'the starter menu is hot dog and soda');
ok(weekly()===150,'the starter menu at fair prices earns what the stand always did: $150 a week for 1,000 fans (got '+weekly()+')');
st=S();st.cx.lv.conc=2;reboot(st);tips();open();ok(g.d.querySelectorAll('[data-act=food-next]').length===3&&weekly()===300,'level 2: 3 dishes, $300 (got '+weekly()+')');
st=S();st.cx.lv.conc=3;reboot(st);tips();open();ok(g.d.querySelectorAll('[data-act=food-next]').length===4&&weekly()===500,'level 3: 4 dishes, $500 (got '+weekly()+')');
// a high price with no chef earns less; with a trained chef it earns more
g.click('[data-act=food-price][data-i="0"][data-p="2"]');tips();const hi0=weekly();ok(hi0<500,'a high price with no chef earns less ('+hi0+')');
ok(S().cx.menu[0].p===2,'the price is saved');
const paid=[];for(let i=0;i<3;i++){paid.push(g.d.querySelector('[data-act=chef-hire]').textContent.trim());g.click('[data-act=chef-hire]');tips()}
ok(S().cx.chef===3&&/Sous chef/.test(g.text()),'three hires make a sous chef');const hi3=weekly();ok(hi3>500,'with a sous chef the high price earns more than the old menu ('+hi3+')');
ok(paid.join(' | ')==='Hire · $1,500 | Train · $2,700 | Train · $4,900','the chef costs 1,500, then 2,700, then 4,900: '+paid.join(' | '));ok(S().cash<=60000-8000&&S().cash>=60000-9100,'and the money left the bank (cash '+S().cash+')');
// a low price brings fans
g.click('[data-act=food-price][data-i="1"][data-p="0"]');tips();ok(/· \+4 fans/.test(g.text()),'one low price brings 4 fans a week at 1,000 fans');
// swapping a dish: never two of the same, premium dishes appear at level 3
const names=()=>[...g.d.querySelectorAll('[data-act=food-next]')].map(b=>b.textContent.replace(/\s*·?\s*\$.*/,'').trim());
let seen=new Set(names());for(let i=0;i<12;i++){g.click('[data-act=food-next][data-i="3"]');tips();const n=names();ok(new Set(n).size===n.length,'no dish twice: '+n.join(', '));n.forEach(x=>seen.add(x))}
ok(seen.has('BBQ plate')&&seen.has('Burger')&&seen.has('Wings'),'the dearer dishes can be put on a food court menu');
st=S();st.cx.lv.conc=1;reboot(st);tips();open();ok(g.d.querySelectorAll('[data-act=food-next]').length===2&&!names().some(n=>/BBQ|Burger|Wings/.test(n)),'back at level 1 the menu is 2 dishes and nothing from the higher levels: '+names().join(', '));
ok(g.errs.length===0,'no page errors '+g.errs.join(' | '));
