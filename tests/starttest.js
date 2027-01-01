// A new player's first minutes: Play, a match, then a name after two wins, saving after four, and a sign-in only for playing online.
const {JSDOM,VirtualConsole}=require('jsdom'),fs=require('fs');const src=f=>fs.readFileSync(f,'utf8');
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace('const OPENING = false;','const OPENING = true;').replace(/<\/script/g,'<\\/script')+'</script>');
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)},K='paintball-manager-v1';let calls=[];
function boot(store={}){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){Object.entries(store).forEach(([k,v])=>w.localStorage.setItem(k,v));w.matchMedia=q=>({matches:/reduce/.test(q)});w.addEventListener('error',e=>errs.push(e.message));w.HTMLMediaElement.prototype.play=()=>Promise.resolve();w.fetch=async u=>{calls.push(String(u));return {ok:true,status:200,json:async()=>[]}}}});
  const w=dom.window,d=w.document;return {w,d,errs,has:s=>!!d.querySelector(s),click:s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()},text:()=>d.querySelector('#view').textContent,S:()=>JSON.parse(w.localStorage.getItem(K)),
    box:()=>{const e=d.querySelector('#babystep');return e?e.textContent:''},keep:()=>{const o={};for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);o[k]=w.localStorage.getItem(k)}return o}}}
const clear=g=>{for(let i=0;i<14;i++)['[data-act=tour-skip]','[data-act=pop-ok]','[data-act=tip-ok]','#toast [data-act=toast-ok]'].forEach(s=>{const b=g.d.querySelector(s);if(b)b.click()})};
// 1. The link was the tap
let g=boot();const ob=()=>{const s=g.S();return [s.ob,s.obn]+''},A='paintball-arena-match',Rz='paintball-arena-result';
ok(g.has('#field')&&!g.has('#view input')&&g.S().unnamed===1,'the link opens on match 1, already playing, with a stand-in name');
ok(!calls.length,'nothing has been sent anywhere');ok(JSON.parse(g.w.localStorage.getItem('paintball-manager-ok')).track===false&&!g.w.localStorage.getItem('paintball-manager-dev'),'nothing is counted');
ok(g.has('#view a[href="privacy.html"]')&&g.has('[data-act=have-team]'),'Privacy and I already have a team are under it');
const close=()=>{g.click('[data-act=match-close]');for(let i=0;i<20&&g.has('[data-act=ob-play]');i++){ok(/Go again/.test(g.text()),'a lost one is played again');g.click('[data-act=ob-play]');g.click('[data-act=match-close]')}};
close();ok(ob()==='drill,1'&&/Accuracy/.test(g.text()),'then a mini-game for Accuracy');
g.click('[data-act=prac]');ok(!!g.d.querySelector('#prac-stage canvas'),'which opens');
// the mini-game itself is played in start2.py: here its pay is checked by hand
{const k=g.keep();g=boot(k);ok(ob()==='drill,1','a reload stays on the same step')}
g.click('[data-act=ob-next]');ok(ob()==='color,1'&&g.d.querySelectorAll('#view button').length===5,'then one choice: a color');
g.click('[data-act=ob-color][data-c="#4c8a00"]');ok(g.S().color==='#4c8a00'&&g.has('#field'),'and match 2 starts in it');
close();ok(ob()==='drill,2'&&/Stamina/.test(g.text()),'a mini-game for Stamina');g.click('[data-act=ob-next]');
ok(ob()==='name,2'&&g.has('#team-name'),'then one choice: a name');
g.d.querySelector('#team-name').value='sh1t';g.click('[data-act=ob-name]');ok(/Try another/.test(g.text())&&g.S().unnamed===1,'a rude one is not taken');
g.d.querySelector('#team-name').value='Bayou Bandits';g.click('[data-act=ob-name]');ok(g.S().name==='Bayou Bandits'&&!g.S().unnamed&&ob()==='field,3'&&/Now you play/.test(g.text()),'match 3 is his to play');
// matches 3 and 4 come back from the 3D page
const three=won=>{g.click('[data-act=ob-field]');const k=g.keep(),p=JSON.parse(k[A]),s=JSON.parse(k[K]);k[Rz]=JSON.stringify({v:1,mid:p.mid,points:[0,1].map(()=>({w:won?1:0,outs:[],me:1,used:5})),sa:won?2:0,sb:won?0:2,done:true});g=boot(k);return p};
let p=three(false);ok(p.first===1&&p.easy===0&&p.opp.name==='The Rookies','it is handed to the 3D page at the easiest setting');ok(ob()==='field,3'&&/Go again/.test(g.text()),'lost: go again');
p=three(true);ok(ob()==='field,4'&&g.S().wins===1&&/One more/.test(g.text()),'won: match 4, nothing to pick');
p=three(true);ok(p.first===2&&p.easy===1&&ob()==='save,4'&&g.S().wins===2,'match 4 won: save your team');
ok(g.has('[data-act=ob-google]')&&g.has('[data-act=ob-user]')&&g.has('[data-act=ob-later]')&&/Save Bayou Bandits/.test(g.text()),'Google, a username, or later');
ok(/Under 13/.test(g.text())&&g.has('#view a[href="privacy.html"]')&&g.d.querySelectorAll('#countask .btn').length===2&&!g.has('#countask [aria-pressed=true]'),'the counting question is here, two equal buttons and nothing picked for him');
g.click('#countask [data-v="1"]');ok(JSON.parse(g.w.localStorage.getItem('paintball-manager-ok')).track===true&&ob()==='save,4','Yes turns counting on, and he is still on the same screen');
g.click('#countask [data-v="0"]');ok(JSON.parse(g.w.localStorage.getItem('paintball-manager-ok')).track===false&&!g.w.localStorage.getItem('paintball-manager-dev'),'No thanks turns it off');
const n0=g.S().players.length;g.click('[data-act=ob-later]');ok(!g.S().ob&&g.S().players.length===n0+1&&/joined your team/.test(g.d.querySelector('#pop').textContent),'later: HQ, and a free fourth player');clear(g);
ok(!g.box()&&g.d.querySelector('#tour')?.hidden!==false,'no tour and no more questions');ok(!g.S().prac,'the week still has its team practice');
ok(/Sign in to play/.test(g.d.querySelector('.callbar.online').textContent),'Play online is there, locked until he signs in');
const at=(w,o={})=>{const k=g.keep(),s=Object.assign(JSON.parse(k[K]),{wins:w,openSeen:3,tour:null},o);k[K]=JSON.stringify(s);g=boot(k);clear(g);g.click('[data-tab=hq]');clear(g)};
at(6);ok(!g.box(),'quiet for a while');at(7);ok(/Don't lose/.test(g.box())&&g.has('#babystep [data-act=acct-google]'),'asked again five wins on');g.click('[data-act=save-user]');ok(g.has('#acct-name')&&g.has('#acct-pw'),'a username goes straight to the form');
at(7,{unnamed:1,name:'Paint Crew'});ok(/Name your team/.test(g.box()),'someone who skipped the name is asked later');g.click('[data-act=name-later]');ok(!/Name your team/.test(g.box()),'and can put it off');
{const k=g.keep();g=boot(k);ok(!g.has('#field')&&g.S().name==='Paint Crew','coming back opens his team, not match 1')}
// I already have a team
g=boot();g.click('[data-act=have-team]');ok(!g.w.localStorage.getItem(K)&&g.has('[data-act=acct-google]')&&g.has('[data-act=user-open]')&&g.has('[data-act=load-open]'),'I already have a team: the trial team makes way for sign-in or a save code');
// signed in, or back after a sign-out: never thrown into match 1
g=boot({'paintball-manager-account':JSON.stringify({at:'x',rt:'y',exp:Date.now()+9e6,id:'u1',name:'sam'})});ok(!g.has('#field'),'signed in: his team is looked for first');
// the grown-up's yes travels with the team
g=boot();close();{const k=g.keep(),s=JSON.parse(k[K]);['ob','obn','obPick','unnamed'].forEach(q=>delete s[q]);s.tut=true;s.live=1;k[K]=JSON.stringify(s);k['paintball-manager-account']=JSON.stringify({at:'x',rt:'y',exp:Date.now()+9e6,id:'u1',name:'sam'});g=boot(k);ok(g.w.PBLive.isOn(),'a new device: still online, no second math question');g.w.PBLive.flip();ok(!g.w.PBLive.isOn()&&!g.S().live,'Go offline turns it off for good')}
ok(!g.errs.length,'no page errors '+g.errs);console.log('ALL OK');process.exit(0);
