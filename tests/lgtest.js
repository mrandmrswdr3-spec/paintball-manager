// The season: a league on a set calendar, a table by win rate, weeks that differ, invite-only grand tournaments, promotion.
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const src=f=>fs.readFileSync(f,'utf8');
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const store={};let skew=0;
function boot(){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.matchMedia=()=>({matches:true});w.addEventListener('error',e=>errs.push(e.message));for(const k in store)w.localStorage.setItem(k,store[k]);w.HTMLMediaElement.prototype.play=()=>Promise.resolve();const real=w.Date.now.bind(w.Date);w.Date.now=()=>real()+skew;}});
  const w=dom.window,d=w.document;return {w,d,errs,click:s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()},has:s=>!!d.querySelector(s),text:()=>d.querySelector('#view').textContent,keep(){for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);store[k]=w.localStorage.getItem(k)}}};}
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
const K='paintball-manager-v1';
let g=boot();g.d.querySelector('#team-name').value='Leaguers';g.click('[data-act=start]');
['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]'].forEach(s=>{if(g.has(s))g.click(s)});
const S=()=>JSON.parse(g.w.localStorage.getItem(K));
const reboot=st=>{store[K]=JSON.stringify(st);g=boot()};
const tips=()=>{for(let i=0;i<6;i++){const t=g.d.querySelector('[data-act=tip-ok]');if(t)t.click();const b=g.d.querySelector('#toast [data-act=toast-ok]');if(b)b.click()}};
ok(!S().lg,'a brand new team is not in a league yet');
g.click('[data-tab=events]');ok(!/Season standings/.test(g.text())&&/Win one to unlock the next/.test(g.text()),'before the first title the Tournaments tab is the old list');
// win the Backyard Brawl (by fiat) and make the team strong so results are steady
let st=S();st.trophies[0]=1;st.unlocked=2;st.cash=20000;st.day=1;st.players.forEach(p=>{p.spd=p.acc=p.sta=90;p.health=100});reboot(st);tips();
ok(S().lg&&S().lg.wk===1&&S().lg.div===2&&S().lg.rivals.length===4&&S().lg.sched.length===8,'after the first title the team is in a league: State division, 4 rivals, 8 matches');
ok(g.d.querySelector('#top').getAttribute('data-div')==='2'&&/^State · Rating/.test(g.d.querySelector('#trec').textContent)&&!/You are in the/.test(g.text()),'the header takes the league\'s look and name, with no banner of words');
{const c={};S().lg.sched.forEach(i=>c[i]=(c[i]||0)+1);ok(Object.values(c).every(n=>n===2),'each rival is played exactly twice')}
g.click('[data-tab=events]');tips();
ok(/Season 1/.test(g.text())&&g.d.querySelectorAll('.cal').length===12,'the Tournaments tab shows the season and a 12-week calendar');g.click('[data-tab=hq]');ok(/Season standings/.test(g.text()),'the league table is on HQ');g.click('[data-tab=events]');
ok([...g.d.querySelectorAll('[data-act=enter][data-i="0"]')].some(b=>!b.disabled)&&[...g.d.querySelectorAll('[data-act=enter][data-i="3"]')].every(b=>b.disabled),'in a league week an open tournament can be played on free days; the grand ones wait for finals week');
ok(/Run to Friday and play/.test(g.d.querySelector('[data-act=lg-enter][data-n="3"]').textContent),'mid-week the league button runs to Friday and plays');
ok(!g.has('[data-act=week-end]'),'a league week cannot be skipped');
const seen=[];let guard=0,camp=null,spons=null,tryo=null,rosterBefore=0;
while(S().lg.yr===1&&guard++<40){
  const L=S().lg,kind=['L','L','C','L','L','S','L','L','T','L','L','G'][L.wk-1];seen.push(kind);
  g.click('[data-tab=hq]');tips();
  if(kind==='C'){const a=S().players[0].acc;ok(g.has('[data-act=lg-sp][data-k=acc]'),'week '+L.wk+' is training camp, offered on HQ');g.click('[data-act=lg-sp][data-k=acc]');camp=S().players[0].acc-a;ok(S().day===1&&!g.has('[data-act=lg-sp]'),'camp is a bonus: the week is still there to run, and the choice is gone once made')}
  else if(kind==='S'){const f=S().fans||0;g.click('[data-act=lg-sp][data-k=fans]');spons=(S().fans||0)-f}
  else if(kind==='T'){rosterBefore=S().players.length;const b=g.d.querySelector('[data-act=lg-sp]');ok(!!b,'week '+L.wk+' is tryouts with players to sign');b.click();tryo=S().players.length-rosterBefore}
  if(g.has('[data-act=runweek]'))g.click('[data-act=runweek]');
  tips();g.click('[data-tab=events]');tips();
  if(kind==='L'){g.click('[data-act=lg-enter][data-n="3"]');ok(S().tour&&S().tour.league,'league match '+(L.res.length+1)+' started');g.click('[data-act=sim]');if(g.has('[data-act=match-close]'))g.click('[data-act=match-close]');tips();
    ok(/League (win|loss)/.test(g.text())&&/Season standings/.test(g.text()),'  result screen shows the table');g.click('[data-act=finish]')}
  else if(kind==='G'){if(g.has('[data-act=po-enter]')){g.click('[data-act=po-enter]');for(let q=0;q<3&&!S().tour.done;q++){g.click('[data-act=sim]');if(g.has('[data-act=skip]'))g.click('[data-act=skip]');if(g.has('[data-act=match-close]'))g.click('[data-act=match-close]');tips();g.click('[data-tab=events]');tips()}g.click('[data-act=finish]');tips();g.click('[data-tab=events]');tips();ok(S().lg.po.done===1,'the playoffs come first')}const inv=S().lg.invite;if(inv!=null){ok(inv===3,'top two in the State division, or its champion, are invited to the Regional Major');const b=g.d.querySelector('[data-act=enter][data-i="3"][data-n="3"]');ok(b&&!b.disabled,'the invited grand tournament can be entered');
      ok([4,5].every(i=>{const b=g.d.querySelector('[data-act=enter][data-i="'+i+'"][data-n="3"]');return !b||b.disabled}),'the other grand tournaments stay closed')}
    else ok([3,4,5].every(i=>{const b=g.d.querySelector('[data-act=enter][data-i="'+i+'"][data-n="3"]');return !b||b.disabled}),'no invite: all three grand tournaments are closed');
    g.click('[data-act=week-end]')}
  else{ok([0,1,2].some(i=>{const b=g.d.querySelector('[data-act=enter][data-i="'+i+'"][data-n="3"]');return b&&!b.disabled}),'week '+L.wk+': open tournaments can be entered');g.click('[data-act=week-end]')}
  tips();
}
ok(seen.join('')==='LLCLLSLLTLLG','the twelve weeks ran in calendar order: '+seen.join(''));
ok(camp>=1&&spons>0&&tryo===1,'camp raised Accuracy by '+camp+', sponsor day added '+spons+' fans, tryouts added a player');
st=S();ok(st.lg.yr===2&&st.lg.wk===1&&st.lgLast&&st.lgLast.w+st.lgLast.l===8,'season 2 has started and last season is on record: '+st.lgLast.w+'-'+st.lgLast.l+', finished '+st.lgLast.pos);
ok(st.lgLast.promo===(st.lgLast.pos===1||!!st.lgLast.title)&&st.unlocked===(st.lgLast.promo?3:2)&&st.lg.div===st.unlocked,'first place or the playoff champion is promoted, others stay: now in division '+st.lg.div);
g.click('[data-tab=hq]');ok(/Season 1 is over/.test(g.text()),'HQ shows the season review');
// rivals' records add up: every league week one other match was played
// (checked on a fresh season) and a table is ranked by win rate
st=S();st.lg.w=1;st.lg.l=0;st.lg.rivals[0].w=5;st.lg.rivals[0].l=5;st.lg.rivals[1].w=2;st.lg.rivals[1].l=1;reboot(st);tips();g.click('[data-tab=hq]');
{const rows=[...g.d.querySelectorAll('#lgtable .rank.me, #lgtable .rank:not(.head)')].map(r=>r.textContent);ok(/Leaguers/.test(rows[0]),'1-0 (100%) ranks above 2-1 and 5-5: the table goes by win rate, not wins')}
ok(!g.errs.length,'no page errors '+g.errs.join('|'));
