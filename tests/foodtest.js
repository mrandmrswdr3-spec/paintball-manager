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
let st=S();st.trophies[0]=1;st.cash=60000;st.fans=1000;st.cx={lv:{field:2,stands:1,conc:1},jobs:[],crew:1};reboot(st);tips();open();
ok(g.d.querySelectorAll('[data-act=food-next]').length===2,'a snack table has 2 dishes');
ok(/Hot dog/.test(g.text())&&/Soda/.test(g.text()),'the starter menu is hot dog and soda');
const put=(i,v)=>{const e=g.d.querySelector('.fprice[data-i="'+i+'"]');e.value=v;e.dispatchEvent(new g.w.Event('input',{bubbles:true}));e.dispatchEvent(new g.w.Event('change',{bubbles:true}))};
const odds=i=>+g.d.querySelector('[data-fo="'+i+'"] b').textContent;
ok(/Crowd: 100 a week/.test(g.text()),'1,000 fans and bleachers bring a crowd of 100');
const o0=odds(0);put(0,8);const o1=odds(0);put(0,1.5);const o2=odds(0);ok(o1<o0&&o0<o2,'dearer means fewer buy: $8 '+o1+', $4 '+o0+', $1.50 '+o2+' in 100');
ok(S().cx.menu[0].d===1.5&&/\$1\.50/.test(g.d.querySelector('[data-fp="0"]').textContent),'the price is shown and saved');
put(0,999);ok(S().cx.menu[0].d===10,'the slider stops at its top');
// every dish has a best price inside the slider, not at an end: worked out from what the page shows
{const cost={'Hot dog':1,'Soda':0.4};[0,1].forEach(i=>{const e=g.d.querySelector('.fprice[data-i="'+i+'"]'),nm=g.d.querySelectorAll('[data-act=food-next]')[i].textContent.replace(/[^A-Za-z ]/g,'').trim();let best=0,at=0;for(let v=0.5;v<=+e.max;v+=0.25){put(i,v);const m=odds(i)*(v-cost[nm]);if(m>best){best=m;at=v}}put(i,at);const say=g.d.querySelector('[data-ft="'+i+'"]').textContent;ok(at>1&&at<+e.max-1&&/^Fair/.test(say),nm+': best near $'+at+', where fans say '+say)})}
st=S();st.cx.lv.stands=3;reboot(st);tips();open();ok(/Crowd: 160 a week/.test(g.text()),'a stadium brings more of the same fans');
// the three old prices carry over
st=S();st.cx.menu=[{k:'dog',p:2},{k:'soda',p:0}];reboot(st);tips();open();ok(/\$5\.25/.test(g.text())&&/\$2\.25/.test(g.text()),'old High and Low prices carry over as dollars');
{const a=odds(0);for(let i=0;i<3;i++){g.click('[data-act=chef-hire]');tips()}ok(S().cx.chef===3&&odds(0)>a,'three hires make a sous chef, and more people buy')}
st=S();st.cx.lv.conc=3;st.cx.lv.field=3;delete st.cx.menu;reboot(st);tips();open();ok(g.d.querySelectorAll('[data-act=food-next]').length===4,'level 3: 4 dishes');
// what fans say, good and bad, and what it does to the fan count
put(0,0.75);put(1,0.75);const f1=g.d.querySelector('[data-fmood]').textContent;put(0,9.5);put(1,7);const f2=g.d.querySelector('[data-fmood]').textContent;ok(/\+\d+ fans/.test(f1)&&/−\d+ fans/.test(f2),'bargains bring fans, rip-offs lose them: '+f1+' / '+f2);
// training always shows in the odds, at any level, at a fair price
[0,3,8,15,30].forEach(l=>{const q=S();q.cash=1e9;q.cx.chef=l;q.cx.menu=[{k:'dog',d:Math.round(4.4*(1+.06*l)*4)/4}];reboot(q);tips();open();const a=odds(0);g.click('[data-act=chef-hire]');tips();ok(S().cx.chef===l+1&&odds(0)>=a+(l<9?1:0),'chef '+l+' to '+(l+1)+': '+a+' to '+odds(0)+' in 100 at the same price')});
// swapping a dish: never two of the same, premium dishes appear at level 3
const names=()=>[...g.d.querySelectorAll('[data-act=food-next]')].map(b=>b.textContent.replace('⇄','').trim());
let seen=new Set(names());for(let i=0;i<12;i++){g.click('[data-act=food-next][data-i="3"]');tips();const n=names();ok(new Set(n).size===n.length,'no dish twice: '+n.join(', '));n.forEach(x=>seen.add(x))}
ok(seen.has('BBQ plate')&&seen.has('Burger')&&seen.has('Wings'),'the dearer dishes can be put on a food court menu');
st=S();st.cx.lv.conc=1;reboot(st);tips();open();ok(g.d.querySelectorAll('[data-act=food-next]').length===2&&!names().some(n=>/BBQ|Burger|Wings/.test(n)),'back at level 1 the menu is 2 dishes and nothing from the higher levels: '+names().join(', '));
ok(g.errs.length===0,'no page errors '+g.errs.join(' | '));
