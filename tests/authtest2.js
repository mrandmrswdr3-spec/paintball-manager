// Sign-in survival, part two: the server here behaves the way the real one says it does (Supabase sessions guide):
// a renewal token works once; the same token is forgiven for 10 seconds; the PARENT of the newest token is forgiven
// (a lost answer); anything older ends the whole sign-in for every window that holds it.
// Usage: node authtest2.js [path to cloud.js]
const fs=require('fs');const {webcrypto}=require('crypto');
const src=fs.readFileSync(process.argv[2]||'cloud.js','utf8');
const quiet=!!process.env.QUIET;
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);if(!quiet)console.log('ok  '+m)};
const K='paintball-manager-account',LOG='paintball-manager-signin-log';
const clock={t:Date.parse('2026-12-28T12:00:00Z')};
class FakeDate extends Date{constructor(...a){if(a.length)super(...a);else super(clock.t)}static now(){return clock.t}}
const MIN=60000;
function server(){
  let n=1,dead=false,down=false,dropNext=false;const tok={rt1:{parent:null,used:null,born:clock.t}};let active='rt1';const calls=[];
  let user={id:'u1',email:'tray@example.com',app_metadata:{provider:'google'},user_metadata:{full_name:'Pat'}};
  const res=(status,body)=>({ok:status<300,status,json:async()=>body});
  const pair=()=>({access_token:'at'+active.slice(2),refresh_token:active,expires_in:3600,user});
  const atOk=h=>{const m=/Bearer at(\d+)/.exec(h||'');if(!m||dead)return false;const t=tok['rt'+m[1]];return !!t&&clock.t-t.born<3600*1000};
  return {calls,active:()=>active,dead:()=>dead,kill(){dead=true},setDown(v){down=v},dropNext(){dropNext=true},renewals:()=>calls.filter(c=>c==='renew').length,
    fetch:async(url,o)=>{o=o||{};const b=o.body?JSON.parse(o.body):{};
      if(down)throw new TypeError('Failed to fetch');
      if(/grant_type=refresh_token/.test(url)){calls.push('renew');const x=b.refresh_token,t=tok[x];
        if(dead||!t)return res(400,{error_code:'refresh_token_not_found',msg:'Invalid Refresh Token: Refresh Token Not Found'});
        if(x===active){t.used=clock.t;n++;active='rt'+n;tok[active]={parent:x,used:null,born:clock.t};if(dropNext){dropNext=false;throw new TypeError('Failed to fetch')}return res(200,pair())}
        if(tok[active].parent===x||(t.used!=null&&clock.t-t.used<=10000))return res(200,pair());
        dead=true;return res(400,{error_code:'refresh_token_already_used',msg:'Invalid Refresh Token: Already Used'})}
      if(/grant_type=password/.test(url)){calls.push('signin');user={id:'u1',email:b.email,app_metadata:{provider:'email'},user_metadata:{username:b.email.split('@')[0]}};return res(200,pair())}
      if(/\/auth\/v1\/logout/.test(url)){calls.push(/scope=local/.test(url)?'logout':'logout everywhere');return res(204,null)}
      if(/\/auth\/v1\/user/.test(url))return atOk(o.headers.Authorization)?res(200,pair().user):res(401,{message:'bad token'});
      if(/\/rest\/v1\//.test(url)){calls.push(o.method==='POST'?'write':'read');return atOk(o.headers.Authorization)?res(200,[]):res(401,{message:'JWT expired'})}
      return res(200,[])}};
}
// One browser window. Windows that share `ls` are tabs of one browser; `hear` false means this tab misses the other tabs' changes while it sleeps.
function tab(srv,ls,{hear=false}={}){
  const listeners={};
  const localStorage={getItem:k=>k in ls.d?ls.d[k]:null,setItem:(k,v)=>{ls.d[k]=String(v);ls.tabs.forEach(t=>{if(t!==me&&t.hear)(t.listeners.storage||[]).forEach(f=>f({key:k}))})},removeItem:k=>{delete ls.d[k];ls.tabs.forEach(t=>{if(t!==me&&t.hear)(t.listeners.storage||[]).forEach(f=>f({key:k}))})}};
  const store={remotes:[],slot:1,mayHaveRemote:()=>false};
  const root={location:{hostname:'x.test',origin:'https://x.test',pathname:'/game/',search:'',hash:'',href:''},history:{replaceState(){}},PBStore:store,
    addEventListener(k,f){(listeners[k]=listeners[k]||[]).push(f)},document:{addEventListener(k,f){(listeners['doc:'+k]=listeners['doc:'+k]||[]).push(f)},removeEventListener(){},visibilityState:'visible'},navigator:{},matchMedia:()=>({matches:false}),crypto:webcrypto,open:()=>null};
  const me={hear,listeners,root};ls.tabs.push(me);
  new Function('window','localStorage','fetch','TextEncoder','TextDecoder','URLSearchParams','setTimeout','Date',src.replace(/\}\)\(typeof window[^\n]*\n?$/,'})(window);'))(root,localStorage,srv.fetch,TextEncoder,TextDecoder,URLSearchParams,setTimeout,FakeDate);
  me.A=root.PBAuth;me.store=store;
  me.wake=()=>{(listeners.pageshow||[]).forEach(f=>f({persisted:true}));(listeners.focus||[]).forEach(f=>f({}));(listeners['doc:visibilitychange']||[]).forEach(f=>f({}))};
  return me;
}
const shared=()=>({d:{},tabs:[]});
const signedIn=ls=>{ls.d[K]=JSON.stringify({at:'at1',rt:'rt1',exp:clock.t+3600*1000,id:'u1',name:'Tray'})};
const stored=ls=>ls.d[K]?JSON.parse(ls.d[K]):null;
const logOf=ls=>{try{return JSON.parse(ls.d[LOG]||'[]')}catch(e){return []}};
(async()=>{
  // 1. The stale tab. Tab A is opened and left in the background. Tab B is used for two hours, then closed. A is brought back.
  let s=server(),ls=shared();signedIn(ls);
  let a=tab(s,ls),b=tab(s,ls);
  clock.t+=61*MIN;await b.A.board();                      // B renews: rt1 > rt2
  clock.t+=61*MIN;await b.A.board();                      // B renews again: rt2 > rt3
  ok(s.active()==='rt3'&&stored(ls).rt==='rt3','set-up: the other tab has renewed twice, so this tab\'s token is two renewals old');
  clock.t+=78*MIN;                                         // hours later the stored sign-in has run out too
  let err=null;try{await a.A.board()}catch(e){err=e}
  ok(!s.dead(),'a tab that slept through two renewals does not end the sign-in for every window');
  ok(!err&&!!a.A.user()&&!!stored(ls),'that tab is still signed in, and so is the browser');
  err=null;try{await b.A.board()}catch(e){err=e}
  ok(!err&&!!b.A.user(),'and the other tab still works afterwards');

  // 2. The same, when the sleeping tab is woken (shown again) before it does anything: it catches up from what is stored.
  s=server();ls=shared();signedIn(ls);a=tab(s,ls);b=tab(s,ls);
  clock.t+=61*MIN;await b.A.board();clock.t+=61*MIN;await b.A.board();clock.t+=5*MIN;
  const before=s.renewals();a.wake();await a.A.board();
  ok(!s.dead()&&!!a.A.user()&&s.renewals()===before,'a tab that is shown again catches up from the stored sign-in and needs no renewal of its own');

  // 3. The answer to a renewal is lost (the phone went to sleep mid-request): the next try still works.
  s=server();ls=shared();signedIn(ls);a=tab(s,ls);
  clock.t+=61*MIN;s.dropNext();err=null;try{await a.A.board()}catch(e){err=e}
  ok(!!err&&!!a.A.user()&&!!stored(ls),'a renewal whose answer never arrives does not sign the player out');
  clock.t+=2*MIN;err=null;try{await a.A.board()}catch(e){err=e}
  ok(!err&&!!a.A.user()&&!s.dead(),'and the next try gets back in');

  // 4. The server cannot be reached at all: nobody is signed out for that.
  s=server();ls=shared();signedIn(ls);a=tab(s,ls);
  clock.t+=61*MIN;s.setDown(true);err=null;try{await a.A.board()}catch(e){err=e}
  ok(!!err&&!!a.A.user()&&!!stored(ls),'no connection: still signed in');
  s.setDown(false);err=null;try{await a.A.board()}catch(e){err=e}
  ok(!err&&!!a.A.user(),'and it carries on when the connection is back');

  // 5. The sign-in really was ended on the server: the player is signed out, and the reason is written down for the Account screen.
  s=server();ls=shared();signedIn(ls);a=tab(s,ls);
  clock.t+=61*MIN;s.kill();err=null;try{await a.A.board()}catch(e){err=e}
  ok(!!err&&!a.A.user()&&!stored(ls),'a sign-in the server has ended signs the player out');
  const lg=logOf(ls),last=lg[lg.length-1]||{};
  ok(last.e==='out'&&/refresh_token_not_found/.test(last.why||'')&&last.who==='Tray','the reason and the account are written down: '+JSON.stringify(last));
  ok(typeof a.A.lost==='function'&&a.A.lost()&&a.A.lost().who==='Tray','the game can tell the player he was signed out, and from which account');

  // 6. Another tab signs out: this tab follows when it is shown again, and never renews a sign-in that is gone.
  s=server();ls=shared();signedIn(ls);a=tab(s,ls);b=tab(s,ls);
  await b.A.signOut();a.wake();
  ok(!a.A.user(),'a tab follows a sign-out made in another tab');
  ok(s.calls.includes('logout')&&!s.calls.includes('logout everywhere'),'signing out here leaves the account\'s other devices signed in');

  // 7. A different account signs in in another tab: this tab's team must not be written into that account.
  s=server();ls=shared();signedIn(ls);a=tab(s,ls);
  const remote=await a.store.remotes[0]();
  ok(!!remote,'set-up: this tab is saving to its account');
  ls.d[K]=JSON.stringify({at:'at1',rt:'rt1',exp:clock.t+3600*1000,id:'u2',name:'Other'});a.wake();
  const writes=s.calls.filter(c=>c==='write').length;err=null;try{await remote.write('{"name":"T"}',{t:1})}catch(e){err=e}
  ok(!!err&&s.calls.filter(c=>c==='write').length===writes,'after the account changes under it, this tab refuses to save its team into the other account');
  err=null;try{await remote.read()}catch(e){err=e}
  ok(!!err,'and refuses to read the other account\'s team as its own');

  // 8. What the Account screen can show: who, how, and the last few sign-in events.
  s=server();ls=shared();a=tab(s,ls);
  await a.A.signIn('tray','secret1');
  const u=a.A.user();
  ok(u&&u.id==='u1'&&u.how==='username'&&u.mail==='','a username account is labelled as one, with no email shown: '+JSON.stringify(u));
  ok(logOf(ls).some(x=>x.e==='in'),'signing in is written down');
  clock.t+=61*MIN;await a.A.board();
  ok(logOf(ls).some(x=>x.e==='renew'),'so is a renewal');
  ok(logOf(ls).length<=12&&!JSON.stringify(logOf(ls)).match(/rt\d|at\d|secret1/),'the list is short and holds no token or password');
  process.exit(0);
})().catch(e=>{console.error(e.message);process.exit(1)});
