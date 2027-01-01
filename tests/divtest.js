const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const src=f=>fs.readFileSync(f,'utf8');
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const store={};let skew=0;
function boot(){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.matchMedia=()=>({matches:true});w.addEventListener('error',e=>errs.push(e.message));for(const k in store)w.localStorage.setItem(k,store[k]);w.HTMLMediaElement.prototype.play=()=>Promise.resolve();const real=w.Date.now.bind(w.Date);w.Date.now=()=>real()+skew;}});
  const w=dom.window,d=w.document;return {w,d,errs,click:s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()},has:s=>!!d.querySelector(s),text:()=>d.querySelector('#view').textContent,keep(){for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);store[k]=w.localStorage.getItem(k)}}};}
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
const K='paintball-manager-v1';
let g=boot();g.d.querySelector('#team-name').value='Regionals';g.click('[data-act=start]');
['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]'].forEach(s=>{if(g.has(s))g.click(s)});
const S=()=>JSON.parse(g.w.localStorage.getItem(K));
const reboot=st=>{store[K]=JSON.stringify(st);g=boot()};
const tips=()=>{for(let i=0;i<8;i++){const t=g.d.querySelector('[data-act=tip-ok]');if(t)t.click();const b=g.d.querySelector('#toast [data-act=toast-ok]');if(b)b.click();['[data-act=tour-skip]','[data-act=seen-ok]'].forEach(s=>{if(g.has(s))g.click(s)})}};
// a team from before seasons that had reached the Regional level: it joins the Regional League with no Regional Major title
let st=S();st.trophies[0]=1;st.trophies[1]=1;st.trophies[2]=1;st.unlocked=3;st.cash=50000;st.wins=20;reboot(st);tips();
ok(S().lg&&S().lg.div===3,'the team is placed in the Regional League');
ok(!(S().trophies[3]>0),'it has never won the Regional Major');
g.click('[data-tab=events]');tips();
ok(/invited to the Regional Major/.test(g.text()),'top two in the Regional League are invited to the Regional Major (not yet won)');
g.click('[data-tab=team]');tips();const sub=[...g.d.querySelectorAll('button')].find(b=>/^staff/i.test(b.textContent.trim()));if(sub)sub.click();tips();
ok(/Staff/.test(g.text())&&!/Staff can be hired once/.test(g.text()),'Staff is open in the Regional League');
st=S();st.trophies[3]=1;reboot(st);tips();g.click('[data-tab=events]');tips();
ok(/invited to the National Championship/.test(g.text()),'once the Regional Major is won, the invite is the National Championship');
// a State League team: unchanged
st=S();st.trophies[3]=0;st.trophies[2]=0;st.unlocked=2;delete st.lg;st.staff={};st.hired=null;reboot(st);tips();
ok(S().lg&&S().lg.div===2,'a State-level team joins the State League');
g.click('[data-tab=events]');tips();ok(/invited to the Regional Major/.test(g.text()),'State League top two are still invited to the Regional Major');
g.click('[data-tab=team]');tips();const sub2=[...g.d.querySelectorAll('button')].find(b=>/^staff/i.test(b.textContent.trim()));if(sub2)sub2.click();tips();
ok(/Staff can be hired once you win the State Cup/.test(g.text()),'Staff is still locked in the State League, and says how to open it');
ok(g.errs.length===0,'no page errors '+g.errs.join(' | '));
// the locked card says how to get in and where you stand; a stale invite from the old rule is put right in finals week
st=S();st.trophies[3]=0;st.unlocked=3;delete st.lg;reboot(st);tips();g.click('[data-tab=events]');tips();
ok(/Two ways in: top two in the league \(you are (1st|2nd|3rd|4th|5th), 0–0\), or win the State Cup\. Invites: week 10\./.test(g.text()),'the Regional Major card says both ways in and where you stand');
ok(/Win the Regional Major first/.test(g.text()),'the higher grand tournaments say to win the Regional Major first');
st=S();st.lg.wk=10;st.lg.w=8;st.lg.l=0;st.lg.res=[1,1,1,1,1,1,1,1];st.lg.invite=4;st.lg.rivals.forEach(r=>{r.w=2;r.l=6});st.day=1;st.tour=null;reboot(st);tips();g.click('[data-tab=events]');tips();
ok(S().lg.invite===3,'an old-rule invite to the Nationals becomes the Regional Major, which was never won');
ok(/Regional Major[\s\S]{0,40}Invited/.test(g.text()),'and the Regional Major shows as Invited');
st=S();st.lg.invite=null;st.lg.w=1;st.lg.l=7;st.lg.rivals.forEach(r=>{r.w=6;r.l=2});reboot(st);tips();g.click('[data-tab=events]');tips();
ok(/You finished (3rd|4th|5th) with no State Cup win\. Next season: top two, or win the State Cup\./.test(g.text()),'outside the top two in finals week, the card says so');
ok(g.errs.length===0,'no page errors (2) '+g.errs.join(' | '));
