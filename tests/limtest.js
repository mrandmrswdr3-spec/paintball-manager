const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const src=f=>fs.readFileSync(f,'utf8');
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const store={};let skew=0;
function boot(){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.matchMedia=()=>({matches:true});w.addEventListener('error',e=>errs.push(e.message));for(const k in store)w.localStorage.setItem(k,store[k]);w.HTMLMediaElement.prototype.play=()=>Promise.resolve();const real=w.Date.now.bind(w.Date);w.Date.now=()=>real()+skew;}});
  const w=dom.window,d=w.document;return {w,d,errs,click:s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()},has:s=>!!d.querySelector(s),text:()=>d.querySelector('#view').textContent,keep(){for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);store[k]=w.localStorage.getItem(k)}}};}
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
const K='paintball-manager-v1';
let force=null;
let g=boot();const PB=g.w.PB;g.d.querySelector('#team-name').value='Bayou Bandits';g.click('[data-act=start]');
['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]'].forEach(s=>{if(g.has(s))g.click(s)});
const S=()=>JSON.parse(g.w.localStorage.getItem(K));
const reboot=st=>{store[K]=JSON.stringify(st);g=boot()};
const tips=()=>{for(let i=0;i<8;i++){['[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=tour-skip]'].forEach(s=>{const t=g.d.querySelector(s);if(t)t.click()})}};

// Real limits (12/30): one star skill, the once-only change to older teams, scouts on recruits, and learning a new spot.
const KEYS=['spd','acc','sta'];
{let st=S();delete st.lim;st.trophies=[3,3,3,2,1,1];st.unlocked=5;st.cash=400000;st.week=9;st.day=2;st.tut=true;st.hired={coach:3,tech:3,scout:0,pit:0,mgr:1,trainer:3,field:0};st.staff=Object.assign({},st.hired);
 const base=st.players[0];st.players=['F','M','B','F','M','B'].map((r,i)=>{const p=JSON.parse(JSON.stringify(base));delete p.pot;p.id=i+1;p.name='Pat'+i+' Tester';p.pref=r;p.spd=p.acc=p.sta=97;if(i===3)p.acc=99;return p});st.lineup=[1,2,3];st.jobs={};
 st.market=[7,8,9].map((id,i)=>Object.assign(JSON.parse(JSON.stringify(base)),{id,name:'Rec'+i+' Ruit',pot:undefined,spd:96,acc:95,sta:94}));reboot(st);tips();const z=S();
 const star={F:'spd',M:'sta',B:'acc'};
 ok(z.lim===1&&z.players.every(p=>KEYS.filter(k=>p[k]>=97).length>=1),'every player on an older team keeps a star skill');
 ok(z.players.slice(0,3).every(p=>p[star[p.pref]]===97),'all 97s: the star is what his spot runs on');ok(z.players[3].acc===97,'and otherwise it is his best skill, 97 at most');
 const o=z.players.map(p=>KEYS.filter(k=>k!==(p.id===4?'acc':star[p.pref])).map(k=>p[k])).flat();ok(o.every(v=>v>=60&&v<=92)&&new Set(o).size>4,'the other two drop at once to a limit of their own: '+z.players.map(p=>KEYS.map(k=>p[k]).join('/')).join('  '));
 ok(z.preLim&&z.preLim[1].join()==='97,97,97','what they were is kept in the save');ok(z.market.every(p=>KEYS.filter(k=>p[k]>92).length===1),'recruits get the same');
 const a=JSON.stringify(z.players.map(p=>[p.spd,p.acc,p.sta]));g.keep();g=boot();tips();ok(JSON.stringify(S().players.map(p=>[p.spd,p.acc,p.sta]))===a,'it happens once: opening the game again changes nothing');
 g.click('[data-tab=team]');tips();ok(/\/\?/.test(g.d.querySelector('.scoutline').textContent)&&/No scout/.test(g.d.querySelector('.rsay').textContent),'no scout: the limits read ? and it says why');
 const look=lv=>{const q=S();q.hired.scout=lv;q.staff.scout=lv;q.crew=q.crew||{};q.crew.scout={n:'Dana Field',lv,xp:0};reboot(q);tips();g.click('[data-tab=team]');tips();const L=[...g.d.querySelectorAll('.agent')];
  return {w:L.map(x=>[...x.querySelectorAll('.rlim em')].map(e=>{const m=e.textContent.match(/(\d+)(?:–(\d+))?/);return [+m[1],+(m[2]||m[1])]})),t:L.map(x=>x.querySelector('.rsay').textContent)}};
 const w1=look(1),w3=look(3),wid=w=>w.w.flat().reduce((s,r)=>s+r[1]-r[0],0)/w.w.flat().length;
 ok(wid(w1)>wid(w3)*1.4,'a better scout gives a narrower range: '+wid(w1).toFixed(1)+' against '+wid(w3).toFixed(1));
 ok(w1.t.every(t=>!/Speed|Accuracy|Stamina/.test(t))&&w3.t.every(t=>/Speed|Accuracy|Stamina/.test(t)&&/Front|Mid|Back/.test(t)),'a new scout makes small talk, a good one names the skill and the spot: "'+w1.t[0]+'" / "'+w3.t[0]+'"');
 const m=S().market;ok(m.every((p,i)=>KEYS.every((k,j)=>[w1,w3].every(w=>w.w[i][j][0]<=Math.min(97,Math.max(p[k],p.pot[k]*1.06))&&w.w[i][j][1]>=Math.min(97,p.pot[k])))),'the limit is always inside the range');
 // camp stops at the limit
 const src=require('fs').readFileSync('game.js','utf8');ok(/Math\.max\(p\[s\], Math\.min\(97, capOf\(p, s\)/.test(src),'camp stops at the limit');
}
{const p={pref:'F',spd:90,acc:70,sta:70,mood:60,health:100};ok(PB.fitBonus(p,'F')>0&&PB.fitBonus(p,'B')<0&&PB.spotBonus(p,'F')===4&&PB.spotBonus(p,'B')===0,'a fast player belongs at the front');
 let n=0;while(!PB.playSpot(p,'B')&&n<50){n++;if(n===4)ok(PB.spotBonus(p,'B')===2&&p.pref==='F','four matches in, he is half at home')}ok(n===7&&p.pref==='B'&&PB.spotBonus(p,'B')===4&&PB.spotPlayed(p,'F')===4,'eight matches make it his spot, and the old one is half remembered');
 const G={cleats:4,mask:4,lab:{shoe:5}},e=PB.effective({pref:'F',spd:97,acc:80,sta:80,mood:60,health:80},'F',G,null,0),e0=PB.effective({pref:'F',spd:97,acc:80,sta:80,mood:60,health:80},'F',{cleats:0,mask:0},null,0);ok(e.spd===e0.spd+21&&e.spd>110&&e.spd-e.acc>20,'gear counts in full, past 100, and a weak skill still shows: '+[e.spd,e.acc,e.sta].join('/'));}
{let st=S();st.day=6;st.lineup=[2,1,3];st.players.forEach(p=>{p.health=100;delete p.sp});st.tour=null;st.players[0].sp={M:7};reboot(st);tips();g.click('[data-tab=events]');tips();const en=[...g.d.querySelectorAll('[data-act=enter][data-n="3"]:not([disabled])')];const b=en[0]||g.d.querySelector('[data-act=lg-enter]');b.click();tips();g.click('[data-tab=events]');tips();g.click('[data-act=sim]');if(g.has('[data-act=match-close]'))g.click('[data-act=match-close]');
 const z=S();ok(z.players[0].pref==='M'&&z.players[1].sp&&z.players[1].sp.F===1,'a match played out of position is counted, and the eighth changes his main spot');
 g.click('[data-tab=team]');for(let i=0;i<9;i++)['[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=pop-ok]'].forEach(s=>{const t=g.d.querySelector(s);if(t)t.click()});g.click('[data-act=sq-tap][data-id="2"]');ok(g.d.querySelectorAll('.spots span').length===3&&/1\/8 learned/.test(g.d.querySelector('.spots').textContent),'tap a player on the field: how good he would be at each spot, and how far he has learned it');}
{let st=S();st.day=2;st.tour=null;st.lineup=[1,2,3];const mk=(p,v,r)=>{[p.spd,p.acc,p.sta]=v;p.pref=r;p.pot={spd:97,acc:97,sta:97};delete p.sp};[[[97,88,74],'F'],[[76,83,97],'F'],[[86,97,72],'B'],[[70,77,97],'B'],[[77,97,84],'F'],[[97,80,80],'B']].forEach((x,i)=>mk(st.players[i],x[0],x[1]));reboot(st);tips();g.click('[data-tab=team]');for(let i=0;i<9;i++)['[data-act=pop-ok]','[data-act=tip-ok]','#toast [data-act=toast-ok]'].forEach(s=>{const t=g.d.querySelector(s);if(t)t.click()});
 const L=[...g.d.querySelectorAll('.tgrid > div:not(.thead)')].map(x=>x.classList.contains('tgroup')?x.querySelector('b').textContent:x.querySelector('.tcell').dataset.id).join(' ');
 ok(L==='Front 1 2 5 Mid Back 3 6 4'||L==='Front 1 2 5 Mid Back 3 4 6','the list is grouped by main spot, starters first: '+L);
 const row=id=>g.d.querySelector('#teamday .tcell[data-id="'+id+'"]').closest('.trow').querySelector('.tname').textContent;ok(!/bench/i.test(g.d.querySelector('.tgrid').textContent)&&/^★/.test(row(1))&&!/★/.test(row(5)),'no row says bench; a star marks who starts');
 {const stars=()=>g.d.querySelectorAll('.tgrid .st').length;ok(stars()===3,'3 v 3: three stars');ok(g.has('#teamday .onlist [data-n="5"]')&&g.d.querySelectorAll('.sqseg').length===2,'the size buttons are at the top of the list and over the field');g.click('#teamday [data-act=sq-n][data-n="5"]');ok([...g.d.querySelectorAll('.sqseg [data-n="5"]')].every(b=>b.getAttribute('aria-pressed')==='true')&&g.d.querySelectorAll('.sqfield .sqp').length===5,'both sets and the field change together');ok(stars()===5&&/Starts in 5 v 5/.test(g.d.querySelector('#teamday').textContent),'switch to 5 v 5 and five players have a star');g.click('[data-act=sq-n][data-n="3"]');}
 ok(/Front.*at Mid 0\/8/.test(row(2))&&/Back.*try Mid/.test(row(4))&&/Back.*try Front/.test(row(6))&&!/try|at /.test(row(1)),'a row says what he is learning, or where his skill belongs: '+[2,4,6].map(row).join(' | '));}
// Free agents: one new a day, the scout finds more, and signing with a full roster.
{const pops=()=>{for(let i=0;i<9;i++)['[data-act=pop-ok]','[data-act=tip-ok]','#toast [data-act=toast-ok]'].forEach(s=>{const t=g.d.querySelector(s);if(t)t.click()})},ids=()=>S().market.map(p=>p.id),team=()=>{g.click('[data-tab=team]');pops()};
 let st=S();st.day=1;st.tour=null;st.hired.scout=0;st.staff.scout=0;st.cash=9e6;st.market=st.market.filter(p=>!p.free).slice(0,3);reboot(st);pops();team();
 ok(/Hire a scout/.test(g.d.querySelector('.agnote').textContent)&&/Roster 6 of 12/.test(g.d.querySelector('.agnote').textContent),'the list says a scout finds more, and how full the roster is');
 const a=ids();g.click('#teamday [data-act=runday]');pops();const b=ids();ok(b.length===3&&b.every(i=>!a.includes(i)),'next day the whole list is new');
 st=S();st.market.unshift(Object.assign(JSON.parse(JSON.stringify(st.market[0])),{id:7777,name:'Helpful Hand',free:1}));reboot(st);pops();g.click('[data-tab=hq]');pops();g.click('[data-act=runweek]');pops();ok(ids()[0]===7777&&ids().length===4,'a free helper stays until he is signed');st=S();st.market=st.market.filter(p=>!p.free);reboot(st);pops();
 st=S();st.day=1;st.hired.scout=3;st.staff.scout=3;reboot(st);pops();team();g.click('#teamday [data-act=runday]');pops();ok(S().market.length===6,'with a good scout the list is six');
 st=S();while(st.players.length<12){const q=JSON.parse(JSON.stringify(st.players[0]));q.id=900+st.players.length;q.name='Sub'+st.players.length+' Full';st.players.push(q)}reboot(st);pops();team();
 const m=S().market[0],out=S().lineup[0],c=S().cash;ok(!g.has('[data-act=sign]')&&g.has('[data-act=swap-open]'),'roster full: the button asks who makes room');
 g.click('[data-act=swap-open][data-id="'+m.id+'"]');ok(g.d.querySelector('[data-act=swap-go]').disabled&&g.d.querySelector('.agent[data-id="'+m.id+'"]').open&&S().players.length===12,'nothing happens until a player is picked');
 g.click('[data-act=swap-out][data-id="'+out+'"]');{const bt=g.d.querySelector('[data-act=swap-go]').textContent,z0=S();console.log('   ',bt,z0.players.length,z0.cash-c);ok(z0.players.length===12&&bt.includes('Release '+z0.players.find(p=>p.id===out).name)&&bt.includes('sign '+m.name),'the button says exactly what it will do, with full names');}g.click('[data-act=swap-go]');pops();const z=S();
 ok(z.players.length===12&&z.players.some(p=>p.id===m.id)&&!z.players.some(p=>p.id===out)&&z.cash<c&&!z.lineup.includes(out)&&z.lineup.every(i=>z.players.some(p=>p.id===i)),'one leaves, one joins, and a starter who left is replaced from the bench');}
{g.click('[data-act=sq-n][data-n="10"]');ok(g.d.querySelectorAll('.sqfield .sqp').length===10&&g.d.querySelectorAll('.sqbench .sqp').length===2&&g.d.querySelectorAll('.tgrid .st').length===10&&g.d.querySelectorAll('.tgrid .trow').length===13,'twelve on the team: ten start at 10 v 10 and two are subs');g.click('[data-act=sq-n][data-n="3"]');}
// What a recruit wants, and keeping him happy.
{const pops=()=>{for(let i=0;i<9;i++)['[data-act=pop-ok]','[data-act=tip-ok]','#toast [data-act=toast-ok]'].forEach(s=>{const t=g.d.querySelector(s);if(t)t.click()})};
 const see=lv=>{const q=S();q.staff.scout=q.hired.scout=lv;q.crew.scout={n:'Dana Field',lv,xp:0};q.travel='eco';q.market=q.market.slice(0,2);q.market[0].wants=['improve','win','stage'];q.market[1].wants=['rest','lux','gear'];reboot(q);pops();g.click('[data-tab=team]');pops();return [...g.d.querySelectorAll('.agent')].map(x=>{const w=x.querySelector('.rwant');return w?{n:w.querySelectorAll('.chip').length,t:w.textContent}:null})};
 const w0=see(0),w1=see(1),w2=see(2),w3=see(3);ok(!w0[0]&&w1[0].n===1&&w2[0].n===2&&w3[0].n===3&&/may be more/.test(w1[0].t),'a better scout hears more of what he wants: 0, 1, 2, all 3');
 ok(/Hard worker/.test(w3[0].t)&&/Easy to keep happy/.test(w3[0].t)&&/Hard to keep happy/.test(w3[1].t)&&/First class travel/.test(w3[1].t)&&/day off/.test(w3[1].t),'and a good one sums him up: "'+w3[0].t+'" / "'+w3[1].t+'"');
 const st={week:4,lineup:[],unlocked:3,staff:{},markers:[],trip:{wk:4,first:0}},p={spd:60,acc:60,sta:60,trn:1};
 ok(!PB.wantStatus(st,p,'improve').ok&&PB.wantStatus(st,Object.assign({},p,{trn:2}),'improve').ok,'a player who wants to improve is happy after two training days');
 ok(!PB.wantStatus(st,p,'lux').ok&&PB.wantStatus(Object.assign({},st,{trip:{wk:4,first:1}}),p,'lux').ok&&PB.wantStatus(Object.assign({},st,{trip:{wk:3,first:0}}),p,'lux').ok,'one who wants first class minds only the weeks you travel');
 let c={},r=PB.rng(3);for(let i=0;i<2000;i++)PB.genMarket(r,3,1,0).forEach(q=>{if(new Set(q.wants).size!==q.wants.length)throw new Error('FAIL: a want twice');q.wants.forEach(k=>c[k]=(c[k]||0)+1)});const pc=k=>Math.round(c[k]/60);ok(pc('improve')>30&&pc('improve')<55&&pc('lux')>10&&pc('lux')<35,'about '+pc('improve')+'% of recruits want to improve and '+pc('lux')+'% want first class');ok(!PB.genMarket(PB.rng(4),1,1,3).some(q=>q.wants.includes('lux')),'nobody asks for first class before there is travel');
 let q=S();q.staff.coach=q.hired.coach=3;q.staff.mgr=q.hired.mgr=1;q.tour=null;q.day=1;q.moodSeen=1;const hp=q.players[1];q.players.forEach(z=>{z.health=100;z.wants=['win'];z.inj=null;z.rested=0;z.trn=0});hp.wants=['improve','rest'];hp.spd=60;hp.pot={spd:90,acc:97,sta:97};reboot(q);pops();g.click('[data-tab=team]');pops();
 const co=()=>g.d.querySelector('#teamday .tcell.coach[data-id="'+hp.id+'"]').dataset.j;ok(['spd','acc','sta'].includes(co()),'the coach trains the one who asked to improve');g.click('#teamday [data-act=job][data-id="'+hp.id+'"][data-j=spd]');g.click('#teamday [data-act=runday]');pops();ok(S().players[1].trn===1,'a training day counts');
 q=S();q.day=4;reboot(q);pops();g.click('[data-tab=team]');pops();ok(co()==='rest','and rests him late in the week if he wants a day off and has not had one');}
ok(g.errs.length===0,'no page errors '+g.errs.join(' | '));
