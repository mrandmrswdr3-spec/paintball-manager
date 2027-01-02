// Sign-in, as the player sees it: which account he is in, being told when the game signs him out, the way back in,
// the details card, and following a sign-out made in another tab. The server is a stand-in that follows the real rules.
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const src=f=>fs.readFileSync(f,'utf8');
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const K='paintball-manager-v1',ACCT='paintball-manager-account';
function server(){
  const st={dead:false,user:{id:'u1',email:'pat.e@example.com',app_metadata:{provider:'google'},user_metadata:{full_name:'Pat Example'}},saves:{},n:1,calls:[]};
  const res=(status,body)=>({ok:status<300,status,json:async()=>body});
  st.fetch=async(url,o)=>{o=o||{};const b=o.body?JSON.parse(o.body):{};st.calls.push((o.method||'GET')+' '+url.replace(/^https:\/\/[^/]+/,'').split('?')[0]);
    if(/grant_type=refresh_token/.test(url)){if(st.dead)return res(400,{error_code:'refresh_token_already_used',msg:'Invalid Refresh Token: Already Used'});st.n++;return res(200,{access_token:'at'+st.n,refresh_token:'rt'+st.n,expires_in:3600,user:st.user})}
    if(/grant_type=password/.test(url)){if(b.password!=='secret1')return res(400,{error_code:'invalid_credentials',msg:'Invalid login credentials'});st.dead=false;st.n++;st.user={id:'u2',email:b.email,app_metadata:{provider:'email'},user_metadata:{}};return res(200,{access_token:'at'+st.n,refresh_token:'rt'+st.n,expires_in:3600,user:st.user})}
    if(/\/auth\/v1\/logout/.test(url))return res(204,null);
    if(st.dead)return res(401,{message:'JWT expired'});
    if(/\/rest\/v1\/saves/.test(url)){if((o.method||'GET')==='POST'){st.saves[b.user_id+':'+b.slot]=b.data;return res(201,null)}const uid=st.user.id;const m=/slot=eq\.(\d)/.exec(url);if(/select=data/.test(url)){const d=st.saves[uid+':'+(m?m[1]:1)];return res(200,d?[{data:d}]:[])}return res(200,[])}
    return res(200,[])};
  return st;
}
function boot(srv,store){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/game/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:false}));w.matchMedia=()=>({matches:false});w.addEventListener('error',e=>errs.push(e.message));w.addEventListener('unhandledrejection',e=>errs.push('rej '+(e.reason&&e.reason.message)));for(const k in store)w.localStorage.setItem(k,store[k]);w.HTMLMediaElement.prototype.play=()=>Promise.resolve();w.fetch=srv.fetch;}});
  const w=dom.window,d=w.document;return {w,d,errs,click:s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()},has:s=>!!d.querySelector(s),text:()=>d.querySelector('#view').textContent.replace(/\s+/g,' '),keep(){for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);store[k]=w.localStorage.getItem(k)}}};}
const tips=g=>{for(let i=0;i<6;i++)['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]','[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=pop-ok]','[data-act=news-ok]'].forEach(s=>{if(g.has(s))g.click(s)})};
(async()=>{
  // a team on this device, made signed out
  const store={};let srv=server();let g=boot(srv,store);await sleep(60);
  g.d.defaultView.__team='Bandits';g.click('[data-act=start]');tips(g);g.keep();
  ok(!!JSON.parse(store[K]).name,'set-up: a team is on this device');
  // signed in with Google, sign-in an hour old: the game renews it at start-up
  store[ACCT]=JSON.stringify({at:'at1',rt:'rt1',exp:Date.now()-5000,id:'u1',name:'Pat Example'});
  g=boot(srv,store);await sleep(200);tips(g);
  g.click('[data-tab=acct]');tips(g);
  let t=g.text();
  ok(/Signed in as Pat Example · pat\.e@example\.com/.test(t)&&/Google/.test(t),'the Account screen says which account: the name, the address and that it is a Google one');
  ok(/saves to your account/.test(t),'and that the team is saving to it');
  g.click('[data-act=sg-toggle]');t=g.d.querySelector('#sgcard').textContent.replace(/\s+/g,' ');
  ok(/Signed in as Pat Example/.test(t)&&/This window: browser tab/.test(t)&&/saving to the account/.test(t)&&/Sign-in renewed/.test(t),'the details card shows the account, the kind of window, where the team saves, and the renewal: '+t.slice(0,170));
  ok(!/rt\d|at\d/.test(t),'no token on it');
  g.keep();
  // the server ends the sign-in (the fault this fixes, or anything else): next start-up, the player is told
  srv.dead=true;const st2=Object.assign({},store);const s0=JSON.parse(st2[ACCT]);s0.exp=Date.now()-5000;st2[ACCT]=JSON.stringify(s0);
  g=boot(srv,st2);await sleep(200);tips(g);g.click('[data-tab=hq]');tips(g);
  ok(g.has('#lostcard'),'HQ shows a Signed out card');
  t=g.d.querySelector('#lostcard').textContent.replace(/\s+/g,' ');
  ok(/signed out of Pat Example \(pat\.e@example\.com\)/.test(t)&&/safe on this phone/.test(t),'it names the account and says the team is safe: '+t.slice(0,150));
  ok(!!JSON.parse(g.w.localStorage.getItem(K)).name,'the team is still on the device');
  g.click('#lostcard [data-tab=acct]');tips(g);t=g.text();
  ok(/You were signed out of Pat Example \(pat\.e@example\.com\)/.test(t)&&/with Google, using that same address/.test(t)&&g.has('[data-act=acct-google]'),'Sign in again opens the Account screen, which says how to get back into that same account');
  g.click('[data-act=sg-toggle]');t=g.d.querySelector('#sgcard').textContent.replace(/\s+/g,' ');
  ok(/Not signed in/.test(t)&&/Signed out: refresh_token_already_used/.test(t)&&/on this device only/.test(t),'the details card has the reason: '+t.slice(0,200));
  // Not now puts the card away
  g.click('[data-tab=hq]');tips(g);g.click('[data-act=lost-ok]');ok(!g.has('#lostcard'),'Not now puts the card away');
  // signing in again (a username account here) clears it and labels the account
  g.click('[data-tab=acct]');tips(g);srv.dead=false;g.click('[data-act=user-open]');g.d.querySelector('#acct-name').value='trayr';g.d.querySelector('#acct-pw').value='secret1';g.click('[data-act=acct-in]');await sleep(200);tips(g);
  t=g.text();ok(/Signed in as trayr/.test(t)&&/Username/.test(t)&&!/trayr@/.test(t),'a username account is labelled Username and shows no address');
  ok(!g.has('#lostnote'),'the signed-out note is gone');
  // another tab signs out: this page follows without a reload
  g.w.localStorage.removeItem(ACCT);g.w.dispatchEvent(new g.w.StorageEvent('storage',{key:ACCT}));await sleep(50);tips(g);
  t=g.text();ok(/Keep your team safe/.test(t)&&g.has('[data-act=acct-google]')&&!g.has('[data-act=acct-out]')&&!g.w.PBAuth.user(),'a sign-out in another tab shows here too');
  ok(!g.has('#lostnote')&&!(g.w.PBAuth.lost&&g.w.PBAuth.lost()),'and is not reported as the game signing him out');
  ok(g.errs.length===0,'no page errors '+g.errs.join(' | '));
  process.exit(0);
})().catch(e=>{console.error(e.message);process.exit(1)});
