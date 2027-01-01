const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const src=f=>fs.readFileSync(f,'utf8');
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const store={};let skew=0;
let force=null;
function boot(){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.matchMedia=()=>({matches:true});w.addEventListener('error',e=>errs.push(e.message));for(const k in store)w.localStorage.setItem(k,store[k]);w.HTMLMediaElement.prototype.play=()=>Promise.resolve();const real=w.Math.random.bind(w.Math);w.Math.random=()=>force!=null?force:real();}});
  const w=dom.window,d=w.document;return {w,d,errs,click:s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()},has:s=>!!d.querySelector(s),text:()=>d.querySelector('#view').textContent}}
const deskSay=g=>{let o='';const n=g.d.querySelectorAll('#staffdesk .dk').length;for(let i=0;i<n;i++){const b=g.d.querySelectorAll('#staffdesk .dk')[i];if(b.getAttribute('aria-expanded')==='false')b.click();o+=g.d.querySelector('.dkopen').textContent+' '}return o};
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
const K='paintball-manager-v1';
let g=boot();const PB=g.w.PB;
// engine
{const p={spd:60,acc:60,sta:60,pref:'F',health:100},gear={cleats:0,mask:0};
 const r100=PB.injuryRisk(p),r0=PB.injuryRisk(Object.assign({},p,{health:0})),r50=PB.injuryRisk(Object.assign({},p,{health:50}));
 ok(Math.abs(r100-0.012)<1e-9&&Math.abs(r0-0.112)<1e-9&&r50>0.03&&r50<0.045,'risk a match: fresh '+(r100*100).toFixed(1)+'%, half energy '+(r50*100).toFixed(1)+'%, empty '+(r0*100).toFixed(1)+'%');
 ok(Math.abs(PB.injuryRisk(p,2)-r100*0.8)<1e-9&&Math.abs(PB.injuryRisk(p,3)-r100*0.7)<1e-9&&PB.injuryRisk(p,40)>r100*0.39,'a trainer lowers the risk: 20% at level 2, 30% at level 3, and never past 60%');
 {const q={inj:{n:'x',k:'acc',w:3}};PB.healWeek(q,3,()=>0);ok(q.inj.w===1,'a trainer can take a second week off');const q2={inj:{n:'x',k:'acc',w:3}};PB.healWeek(q2,3,()=>0.99);ok(q2.inj.w===2,'but not every week');}
 const a=PB.effective(p,'M',gear,null,0,{}),b=PB.effective(Object.assign({},p,{inj:{n:'Twisted ankle',k:'spd',w:2}}),'M',gear,null,0,{});
 ok(b.spd===a.spd-PB.INJ.pen&&b.acc===a.acc&&b.sta===a.sta,'a twisted ankle takes '+PB.INJ.pen+' off speed and nothing else');
 const q={inj:{n:'x',k:'acc',w:3}};ok(PB.healWeek(q)===false&&q.inj.w===2,'a week heals a week');q.inj.r=2;ok(PB.healWeek(q)===true&&!q.inj,'two rest days heal a week more, and he is fit');
 const f={inj:{n:'x',k:'acc',w:1,f:1}};ok(PB.healWeek(f)===false&&f.inj.w===1&&!f.inj.f,'the week it happened in does not count');ok(PB.healWeek(f)===true,'the next one does');
 let seen={};for(let i=0;i<400;i++){const x=PB.injure(Math.random);seen[x.n]=1;if(!(x.w>=1&&x.w<=4&&['spd','acc','sta'].includes(x.k)))throw new Error('bad injury '+JSON.stringify(x))}
 ok(Object.keys(seen).length===PB.INJURIES.length,'all '+PB.INJURIES.length+' kinds come up, 1 to 4 weeks each');}
g.d.querySelector('#team-name').value='Knocks';g.click('[data-act=start]');
['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]'].forEach(s=>{if(g.has(s))g.click(s)});
const S=()=>JSON.parse(g.w.localStorage.getItem(K));
const reboot=st=>{store[K]=JSON.stringify(st);g=boot()};
const tips=()=>{for(let i=0;i<8;i++){['[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=tour-skip]'].forEach(s=>{const t=g.d.querySelector(s);if(t)t.click()})}};
// before the league: no injuries, however the dice fall
{let st=S();st.day=6;st.cash=5000;reboot(st);tips();ok(!S().lg,'a new team is not in the league yet');
 g.click('[data-tab=events]');tips();g.click('[data-act=enter]');tips();force=0.001;g.click('[data-act=sim]');force=null;
 ok(S().players.every(p=>!p.inj)&&!(S().last.hurt||[]).length,'no injuries before the league starts');}
// league on: every roll is forced to hit
{let st=S();st.tour=null;st.last=null;st.trophies[0]=1;st.unlocked=1;st.day=6;st.cash=5000;st.players.forEach(p=>{p.health=80;delete p.inj});reboot(st);tips();
 ok(!!S().lg,'the league started');g.click('[data-tab=events]');tips();g.click('[data-act=lg-enter][data-n="3"]');
 const line=S().lineup.slice();force=0.001;g.click('[data-act=sim]');force=null;
 const s=S(),hurt=s.last.hurt||[];ok(hurt.length===3&&line.every(id=>{const p=s.players.find(x=>x.id===id);return p.inj&&p.inj.n==='Twisted ankle'&&p.inj.w===1&&p.inj.k==='spd'}),'all three starters picked up a twisted ankle (forced dice): '+hurt.map(h=>h.name.split(' ')[0]+' '+h.n+' '+h.w+'wk').join(', '));
 ok(s.players.filter(p=>!line.includes(p.id)).every(p=>!p.inj),'nobody on the bench was hurt');
 ok(/twisted ankle · 1 week · Speed −15/.test(g.d.body.textContent),'the result says who is hurt, for how long and what it costs');
 if(g.has('[data-act=match-close]'))g.click('[data-act=match-close]');tips();ok(/twisted ankle/.test(g.text()),'and so does the last-match card');
 // playing on it: forced dice make it worse
 // the week closes: a one-week knock is gone
 const w0=S().week||1;g.click('[data-tab=events]');tips();g.click('[data-act=finish]');tips();
 const s3=S();ok((s3.week||1)===w0+1&&s3.players.filter(p=>p.inj&&p.inj.w===1&&!p.inj.f).length===3&&!(s3.fit||[]).length,'the week it happened in does not heal it: all three are still out for next week');
 let s4=S();s4.day=6;reboot(s4);tips();g.click('[data-tab=events]');tips();
 const k4=['L','L','C','L','L','S','L','L','T','L','L','G'][S().lg.wk-1];
 if(k4==='L'){g.click('[data-act=lg-enter][data-n="3"]');force=0.999;g.click('[data-act=sim]');force=null;if(g.has('[data-act=match-close]'))g.click('[data-act=match-close]');tips();g.click('[data-act=finish]')}else g.click('[data-act=week-end]');
 tips();const s5=S();ok(s5.players.every(p=>!p.inj)&&(s5.fit||[]).length===3,'a week later all three are fit again: '+(s5.fit||[]).join(', '));
 g.click('[data-tab=hq]');tips();ok(/Fit again: /.test(deskSay(g)),'HQ says who is fit again');}
// a longer one: shown on the squad and the player card, rest heals it faster, playing on it can make it worse
{let st=S();const id=st.lineup[0];st.players.find(p=>p.id===id).inj={n:'Tweaked knee',k:'spd',w:3};st.day=1;reboot(st);tips();
 g.click('[data-tab=hq]');tips();ok(/1 player needs rest/.test(g.text())&&!!g.d.querySelector('#todayhq [data-act=day-rest]'),'HQ says one player needs rest, with a button for it');
 g.click('[data-tab=team]');tips();g.click('[data-act=open-player][data-id="'+id+'"]');tips();ok(/Tweaked knee: Speed −15 for 3 weeks\. 2 Rest days in a week heal a week more\. Playing on it can make it worse\./.test(g.text().replace(/\s+/g,' ')),'his card explains it in one line');
 const other=S().players.find(p=>!p.inj);g.click('[data-act=close-player]');tips();g.click('[data-tab=team]');tips();g.click('[data-act=open-player][data-id="'+other.id+'"]');tips();ok(/injury risk \d+% a match/.test(g.text()),'a healthy player\'s card shows his risk');
 g.click('[data-act=close-player]');tips();g.click('[data-tab=team]');tips();
 for(let d=0;d<2;d++){g.click('[data-act=job][data-id="'+id+'"][data-j=rest]');tips();g.click('[data-act=runday]');tips()}
 ok(S().players.find(p=>p.id===id).inj.r===2,'two rest days are counted');
 // play on it with the dice forced: it gets worse
 let st2=S();st2.day=6;reboot(st2);tips();g.click('[data-tab=events]');tips();
 const kind=['L','L','C','L','L','S','L','L','T','L','L','G'][S().lg.wk-1];if(kind!=='L'){let x=S();x.lg.wk=4;reboot(x);tips();g.click('[data-tab=events]');tips()}
 g.click('[data-act=lg-enter][data-n="3"]');force=0.001;g.click('[data-act=sim]');force=null;
 const s=S(),p=s.players.find(x=>x.id===id),h=(s.last.hurt||[]).find(x=>x.worse);
 ok(p.inj.w===4&&h&&h.w===4,'he played on it and it got worse: 4 weeks');ok(/tweaked knee got worse · 4 weeks/.test(g.d.body.textContent),'the result says so');
 if(g.has('[data-act=match-close]'))g.click('[data-act=match-close]');tips();g.click('[data-act=finish]');tips();
 const q=S().players.find(x=>x.id===id);ok(q.inj&&q.inj.w===2&&!q.inj.r,'the week took one off and the two rest days another: 2 weeks left');
 // never past the cap
 let st3=S();st3.players.find(x=>x.id===id).inj.w=PB.INJ.max;st3.day=6;st3.players.forEach(x=>{if(x.id!==id)delete x.inj});reboot(st3);tips();g.click('[data-tab=events]');tips();
 if(g.has('[data-act=lg-enter][data-n="3"]')){g.click('[data-act=lg-enter][data-n="3"]');force=0.001;g.click('[data-act=sim]');force=null;ok(S().players.find(x=>x.id===id).inj.w===PB.INJ.max,'an injury never runs past '+PB.INJ.max+' weeks')}
 else console.log('   (not a league week: cap check skipped)');}
ok(g.errs.length===0,'no page errors '+g.errs.join(' | '));

