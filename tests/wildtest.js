const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const src=f=>fs.readFileSync(f,'utf8');
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const store={};let skew=0;
function boot(){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.matchMedia=()=>({matches:true});w.addEventListener('error',e=>errs.push(e.message));for(const k in store)w.localStorage.setItem(k,store[k]);w.HTMLMediaElement.prototype.play=()=>Promise.resolve();const real=w.Date.now.bind(w.Date);w.Date.now=()=>real()+skew;}});
  const w=dom.window,d=w.document;return {w,d,errs,click:s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()},has:s=>!!d.querySelector(s),text:()=>d.querySelector('#view').textContent,keep(){for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);store[k]=w.localStorage.getItem(k)}}};}
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
const K='paintball-manager-v1';
let g=boot();const PB=g.w.PB;g.d.querySelector('#team-name').value='Wild Cards';g.click('[data-act=start]');
['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]'].forEach(s=>{if(g.has(s))g.click(s)});
const S=()=>JSON.parse(g.w.localStorage.getItem(K));
const reboot=st=>{store[K]=JSON.stringify(st);g=boot()};
const tips=()=>{for(let i=0;i<8;i++){['[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=tour-skip]'].forEach(s=>{const t=g.d.querySelector(s);if(t)t.click()})}};
// a State League team, last in the table, on a weekend with open tournaments
{let st=S();st.trophies=[1,1,0,0,0,0];st.unlocked=2;st.steps={town:1,tri:1};st.cash=20000;st.day=6;reboot(st);tips();
 st=S();st.lg.div=2;st.lg.wk=3;st.lg.w=0;st.lg.l=2;st.lg.rivals.forEach(r=>{r.w=2;r.l=0});st.players.forEach(p=>{p.spd=99;p.acc=99;p.sta=99;p.health=100});st.day=6;const morning=JSON.stringify(st);
 reboot(JSON.parse(morning));tips();g.click('[data-tab=events]');tips();
 ok(/Wild card/.test(g.text())&&/Win it this season and you are invited to the Regional Major/.test(g.text()),'the State Cup card says it is a wild card to the Regional Major');
 ok(/Two ways in: top two in the league/.test(g.text())&&/or win the State Cup\./.test(g.text()),'the Regional Major card gives both ways in');
 let s=null,tries=0;   // the test team wins this cup about one try in four (measured 12/28: 13 wins in 45), so 15 tries failed about one run in fifty; 60 tries do not
 while(tries++<60){reboot(JSON.parse(morning));tips();g.click('[data-tab=events]');tips();g.click('[data-act=enter][data-i="2"][data-n="3"]');tips();
  let n=0;while(S().tour&&!S().tour.done&&n++<5){g.click('[data-act=sim]');if(g.has('[data-act=match-close]'))g.click('[data-act=match-close]');tips()}
  s=S();if(s.tour.result==='champ')break}
 ok(s.tour.result==='champ'&&s.lg.wild===1&&s.tour.wild===3,'won the State Cup (try '+tries+'): the wild card is held');
 ok(/That win is your invitation to the Regional Major/.test(g.text()),'the result screen says what it won');
 g.click('[data-act=finish]');tips();
 // jump to the last league match, lose the table, and let the invites go out
 st=S();st.lg.wk=11;st.lg.w=0;st.lg.l=7;st.lg.rivals.forEach(r=>{r.w=6;r.l=1});st.day=6;st.players.forEach(p=>{p.spd=20;p.acc=20;p.sta=20;p.health=5});reboot(st);tips();g.click('[data-tab=events]');tips();
 ok(/You are in:/.test(g.text())&&/you won the State Cup\./.test(g.text()),'the Regional Major card says you are in');
 g.click('[data-act=lg-enter][data-n="3"]');g.click('[data-act=sim]');if(g.has('[data-act=match-close]'))g.click('[data-act=match-close]');tips();g.click('[data-act=finish]');tips();
 s=S();ok(s.lg.wk===12&&s.lg.invite===3,'finals week: invited to the Regional Major from '+(['1st','2nd','3rd','4th','5th'][0],'outside the top two'));
 st=S();st.day=6;reboot(st);tips();g.click('[data-tab=events]');tips();
 ok(/Your State Cup win this season is your way in/.test(g.text()),'the finals week card says why');
 const b=g.d.querySelector('[data-act=enter][data-i="3"][data-n="3"]');ok(b&&!b.disabled,'and the Regional Major can be entered');}
// the same table with no wild card: no invite
{let st=S();delete st.lg.wild;st.lg.invite=null;st.lg.wk=11;st.lg.w=0;st.lg.l=7;st.lg.rivals.forEach(r=>{r.w=6;r.l=1});st.day=6;st.tour=null;reboot(st);tips();g.click('[data-tab=events]');tips();
 g.click('[data-act=lg-enter][data-n="3"]');g.click('[data-act=sim]');if(g.has('[data-act=match-close]'))g.click('[data-act=match-close]');tips();g.click('[data-act=finish]');tips();
 const s=S();ok(s.lg.wk===12&&s.lg.invite==null,'without the wild card a team outside the top two is not invited');
 let st2=S();st2.day=6;reboot(st2);tips();g.click('[data-tab=events]');tips();ok(/Next season: top two, or win the State Cup/.test(g.text()),'and the card says how to get in next season');}
// a County League team: no grand tournaments yet, so no wild card talk
{let st=S();st.lg.div=1;st.lg.wk=3;delete st.lg.wild;st.lg.invite=null;st.day=6;st.tour=null;reboot(st);tips();g.click('[data-tab=events]');tips();
 ok(!/Wild card/.test(g.text()),'below the State League there is no wild card to win');}
ok(g.errs.length===0,'no page errors '+g.errs.join(' | '));
