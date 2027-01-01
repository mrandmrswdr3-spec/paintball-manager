// A new player's first minutes: Play, a match, then a name after two wins, saving after four, and a sign-in only for playing online.
const {JSDOM,VirtualConsole}=require('jsdom'),fs=require('fs');const src=f=>fs.readFileSync(f,'utf8');
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)},K='paintball-manager-v1';let calls=[];
function boot(store={}){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){Object.entries(store).forEach(([k,v])=>w.localStorage.setItem(k,v));w.matchMedia=q=>({matches:/reduce/.test(q)});w.addEventListener('error',e=>errs.push(e.message));w.HTMLMediaElement.prototype.play=()=>Promise.resolve();w.fetch=async u=>{calls.push(String(u));return {ok:true,status:200,json:async()=>[]}}}});
  const w=dom.window,d=w.document;return {w,d,errs,has:s=>!!d.querySelector(s),click:s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()},text:()=>d.querySelector('#view').textContent,S:()=>JSON.parse(w.localStorage.getItem(K)),
    box:()=>{const e=d.querySelector('#babystep');return e?e.textContent:''},keep:()=>{const o={};for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);o[k]=w.localStorage.getItem(k)}return o}}}
const clear=g=>{for(let i=0;i<14;i++)['[data-act=ob-next]','[data-act=ob-pick]','[data-act=tour-skip]','[data-act=pop-ok]','[data-act=tip-ok]','#toast [data-act=toast-ok]'].forEach(s=>{const b=g.d.querySelector(s);if(b)b.click()})};
let g=boot();
ok(g.d.querySelectorAll('#view button').length===2&&!g.has('#view input'),'first open: Play, and I already have a team. Nothing to fill in');
g.click('[data-act=have-team]');ok(g.has('[data-act=acct-google]')&&g.has('[data-act=user-open]')&&g.has('[data-act=load-open]')&&!g.has('#acct-pw'),'I already have a team: Google, a username or a save code');
g.click('[data-act=user-open]');ok(g.has('#acct-name')&&g.has('#acct-pw'),'the username form opens on a tap');
g=boot();g.click('[data-act=start]');ok(/Tap a plan to play/.test(g.text()),'tap 1: the first match');
g.click('[data-act=ob-plan][data-k=flank]');ok(g.S().ob==='team'&&g.has('[data-act=match-close]'),'tap 2: it is being played');
ok(!calls.length,'and nothing has been sent anywhere');
g.click('[data-act=match-close]');clear(g);ok(!g.S().ob&&g.S().unnamed===1&&!g.box(),'on to HQ, with no questions yet');
ok(/Sign in to play/.test(g.d.querySelector('.callbar.online').textContent),'Play online is there, locked until he signs in');g.click('.callbar.online');ok(/Sign in to see who is online/.test(g.text())&&!g.has('[data-act=live-flip]'),'and says so');
const at=(w,o={})=>{const k=g.keep(),s=Object.assign(JSON.parse(k[K]),{wins:w,openSeen:3,tour:null},o);k[K]=JSON.stringify(s);g=boot(k);clear(g);g.click('[data-tab=hq]');clear(g)};
at(1);ok(!g.box(),'one win: still nothing');
at(2);ok(/Name your team/.test(g.box()),'two wins: name your team');
g.click('[data-act=name-go]');ok(/Type a name first/.test(g.box()),'an empty name is not taken');
g.d.querySelector('#team-name').value='sh1t';g.click('[data-act=name-go]');ok(/not allowed/.test(g.box())&&g.S().unnamed===1,'a rude one neither');
g.click('[data-act=name-later]');ok(!g.box(),'Later puts it away');at(3);ok(!g.box(),'not asked again at the next win');at(4);ok(/Name your team/.test(g.box()),'but two wins on');
g.d.querySelector('#team-name').value='Bayou Bandits';g.click('#babystep [data-act=color][data-c="#4c8a00"]');ok(g.d.querySelector('#team-name').value==='Bayou Bandits','picking a colour keeps the name');g.click('[data-act=name-go]');
ok(g.S().name==='Bayou Bandits'&&g.S().color==='#4c8a00'&&!g.S().unnamed,'the name and the colour are kept');
ok(/Don't lose Bayou Bandits/.test(g.box())&&g.has('#babystep [data-act=acct-google]')&&g.has('#babystep [data-act=save-user]'),'four wins: save it, with Google or a username');
g.click('[data-act=save-later]');ok(!g.box(),'Later works here too');at(8);ok(!g.box(),'quiet for a while');at(9);ok(/Don't lose/.test(g.box()),'asked again five wins on');
g.click('[data-act=save-user]');ok(g.has('#acct-name')&&g.has('#acct-pw'),'a username goes straight to the form');
ok(JSON.parse(g.w.localStorage.getItem('paintball-manager-ok')).track===false,'play-time counting stays off');
// signed in with a team he never named: the name comes at once, because others see it
{const k=g.keep(),s=JSON.parse(k[K]);s.unnamed=1;s.wins=0;delete s.nameLater;k[K]=JSON.stringify(s);k['paintball-manager-account']=JSON.stringify({at:'x',rt:'y',exp:Date.now()+9e6,id:'u1',name:'sam'});g=boot(k);clear(g);g.click('[data-tab=hq]');clear(g);ok(/Name your team/.test(g.box()),'signed in: the name is asked for at once')}
// the grown-up's yes travels with the team
{const k=g.keep(),s=JSON.parse(k[K]);delete s.unnamed;s.live=1;k[K]=JSON.stringify(s);delete k['paintball-manager-live'];g=boot(k);ok(g.w.PBLive.isOn(),'a new device: still online, no second math question');g.w.PBLive.flip();ok(!g.w.PBLive.isOn()&&!g.S().live,'Go offline turns it off for good')}
ok(!g.errs.length,'no page errors '+g.errs);console.log('ALL OK');process.exit(0);
