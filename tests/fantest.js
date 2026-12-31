const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const src=f=>fs.readFileSync(f,'utf8');
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const store={};let skew=0;
function boot(){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.matchMedia=()=>({matches:true});w.addEventListener('error',e=>errs.push(e.message));for(const k in store)w.localStorage.setItem(k,store[k]);w.HTMLMediaElement.prototype.play=()=>Promise.resolve();const real=w.Date.now.bind(w.Date);w.Date.now=()=>real()+skew;}});
  const w=dom.window,d=w.document;return {w,d,errs,click:s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()},has:s=>!!d.querySelector(s),text:()=>d.querySelector('#view').textContent,keep(){for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);store[k]=w.localStorage.getItem(k)}}};}
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
const K='paintball-manager-v1';
let g=boot();g.d.querySelector('#team-name').value='Crowd';g.click('[data-act=start]');
['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]'].forEach(s=>{if(g.has(s))g.click(s)});
const S=()=>JSON.parse(g.w.localStorage.getItem(K));
const reboot=st=>{store[K]=JSON.stringify(st);g=boot()};
const tips=()=>{for(let i=0;i<8;i++){['[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=tour-skip]'].forEach(s=>{const t=g.d.querySelector(s);if(t)t.click()})}};
const open=()=>{g.click('[data-tab=team]');tips();const b=[...g.d.querySelectorAll('button')].find(x=>/^sponsors/i.test(x.textContent.trim()));if(b)b.click();tips()};
let st=S();st.trophies[0]=1;st.trophies[1]=1;st.trophies[2]=1;st.unlocked=3;st.cash=20000;st.fans=500;st.day=1;st.cx={lv:{field:1,stands:0},jobs:[],crew:1};st.players.forEach(p=>{p.health=80});reboot(st);tips();open();
ok(g.d.querySelectorAll('[data-act=ads]').length===6&&g.d.querySelectorAll('[data-act=face]').length>=3&&g.d.querySelectorAll('[data-act=fanev]').length===3,'the fans card has adverts, faces of the team and three fan events');
g.click('[data-act=ads][data-i="2"]');tips();ok(S().ads===2&&/Radio spot/.test(g.text()),'a radio spot is ordered every week');
{const t=g.text().replace(/\s+/g,' '),per=[...t.matchAll(/\$([\d,]+) a fan/g)].map(m=>+m[1].replace(/,/g,''));ok(per.length===5&&per.every((v,i)=>i===0||v<per[i-1])&&/TV spot/.test(t)&&/Streaming deal/.test(t),'five adverts up to TV and streaming, and each bigger one is cheaper per fan: '+per.join(', '));}
ok(/\$1,680 · \+75 fans/.test(g.text()),'at Regional level a radio spot is $1,680 for 75 fans a week');
// faces of the team: up to three, set once
for(let i=0;i<3;i++){const b=[...g.d.querySelectorAll('[data-act=face]')].find(x=>!x.classList.contains('go'));b.click();tips()}
ok(S().faces.length===3&&/Faces of the team · 3 of 3/.test(g.text()),'three players are picked as the faces of the team');
ok([...g.d.querySelectorAll('[data-act=face]')].filter(x=>!x.classList.contains('go')).every(b=>b.disabled),'a fourth cannot be added');
{const b=g.d.querySelector('[data-act=face].go');b.click();tips();ok(S().faces.length===2,'tapping a face again takes him off');const c=[...g.d.querySelectorAll('[data-act=face]')].find(x=>!x.classList.contains('go'));c.click();tips();ok(S().faces.length===3,'and another can take his place')}
// a fan event: takes a prep day from everyone
const d0=S().day,f1=S().fans,hs=S().players.map(p=>p.health);ok(g.d.querySelector('[data-act=fanev][data-k=open]').disabled&&/Needs seating/.test(g.text()),'open practice needs seating');
const want=+/\+(\d+) fans/.exec(g.d.querySelector('[data-act=fanev][data-k=meet]').closest('.row').textContent)[1];g.click('[data-act=fanev][data-k=meet]');tips();
ok(S().day===d0+1&&S().fans===f1+want&&S().players.every((p,i)=>p.health===hs[i]-2),'a meet and greet uses one prep day, wins '+want+' fans and costs each player 2 energy');
ok([...g.d.querySelectorAll('[data-act=fanev]')].every(b=>b.disabled)&&/One a week/.test(g.text()),'only one fan event a week');
g.click('[data-tab=hq]');tips();ok(g.errs.length===0,'HQ still draws after a fan event: '+g.errs.join(' | '));
st=S();st.day=6;st.fanEvWk=-1;reboot(st);tips();open();ok(/No prep day left/.test(g.text()),'no fan event once the prep week is used up');
ok(g.errs.length===0,'no page errors '+g.errs.join(' | '));
// adverts are charged at the start of the next week and bring their fans
st=S();st.day=1;st.ads=1;st.cash=20000;st.fans=1000;st.fanEvWk=-1;const hBefore={};st.players.forEach(p=>{p.health=90;hBefore[p.id]=1});reboot(st);tips();
{const w0=S().week||1,f0=S().fans,kind=['L','L','C','L','L','S','L','L','T','L','L','G'][S().lg.wk-1];
 g.click('[data-tab=hq]');tips();ok(g.has('[data-act=runweek]'),'the week can be run (league week '+S().lg.wk+', kind '+kind+')');g.click('[data-act=runweek]');tips();
 g.click('[data-tab=events]');tips();
 if(kind==='L'){g.click('[data-act=lg-enter][data-n="3"]');g.click('[data-act=sim]');if(g.has('[data-act=match-close]'))g.click('[data-act=match-close]');tips();g.click('[data-act=finish]')}
 else g.click('[data-act=week-end]');
 tips();const s=S();ok((s.week||1)>w0,'a new week began (week '+(s.week||1)+')');
 const items=(s.pnl&&s.pnl.items)||[],ad=items.find(x=>x.c==='Advertising');
 ok(!!ad&&ad.v===420&&ad.d==='out','flyers were charged $420 at Regional level: '+JSON.stringify(ad));
 ok(s.ads===1,'the order stands for next week');
 const log=s.fanLog||[];ok(log.length===3&&log.every(r=>r.f>=1),'the three faces posted: '+log.map(r=>r.n+' +'+r.f).join(', '));
 ok(s.faces.every(id=>s.players.find(p=>p.id===id).soc>0),'their followings grew');
 ok(s.fans!==f0,'fans moved over the week (was '+f0+', now '+s.fans+')');
 g.click('[data-tab=team]');tips();const b=[...g.d.querySelectorAll('button')].find(x=>/^sponsors/i.test(x.textContent.trim()));if(b)b.click();tips();ok(/Last week: /.test(g.text()),'the card says what last week\'s posts brought');}
// no money: the adverts stop by themselves
st=S();st.day=6;st.ads=3;st.cash=100;reboot(st);tips();
{const w0=S().week||1,kind=['L','L','C','L','L','S','L','L','T','L','L','G'][S().lg.wk-1];
 g.click('[data-tab=events]');tips();
 if(kind==='L'){g.click('[data-act=lg-enter][data-n="3"]');g.click('[data-act=sim]');if(g.has('[data-act=match-close]'))g.click('[data-act=match-close]');tips();g.click('[data-act=finish]')}
 else g.click('[data-act=week-end]');
 tips();const s=S();ok((s.week||1)>w0&&s.ads===0,'with no money the billboard is cancelled, not charged into debt (ads '+s.ads+', cash '+s.cash+')');}
ok(g.errs.length===0,'no page errors at the end '+g.errs.join(' | '));
