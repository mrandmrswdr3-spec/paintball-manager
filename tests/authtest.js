// Sign-in survival: (1) renewals cannot sign a player out, (2) Google sign-in from the Home Screen app reaches the app.
const fs=require('fs');const {webcrypto}=require('crypto');
const src=fs.readFileSync(process.argv[2]||'cloud.js','utf8');
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
function server(){let gen=1,valid='rt1',renewals=0;const hand={};const seen=[];
  const res=(status,body)=>({ok:status<300,status,json:async()=>body});
  return {renewals:()=>renewals,hand,seen,fetch:async(url,o)=>{o=o||{};const b=o.body?JSON.parse(o.body):{};
    if(/grant_type=refresh_token/.test(url)){renewals++;await new Promise(r=>setTimeout(r,15));if(b.refresh_token!==valid)return res(400,{error_code:'refresh_token_already_used',msg:'used'});gen++;valid='rt'+gen;return res(200,{access_token:'at'+gen,refresh_token:valid,expires_in:3600,user:{id:'u1',email:'a@b.c'}})}
    if(/\/auth\/v1\/user/.test(url))return res(200,{id:'u1',email:'t@example.com',user_metadata:{full_name:'Pat'}});
    if(/rpc\/handoff_put/.test(url)){if(!/Bearer at/.test(o.headers.Authorization))return res(401,{message:'no'});hand[b.k]=b.p;seen.push(b.p);return res(200,null)}
    if(/rpc\/handoff_take/.test(url)){const v=hand[b.k]||null;delete hand[b.k];return res(200,v)}
    return res(200,[])}}}
function ctx(srv,{standalone=false,search='',hash='',ls={}}={}){
  const localStorage={getItem:k=>k in ls?ls[k]:null,setItem:(k,v)=>{ls[k]=String(v)},removeItem:k=>{delete ls[k]}};
  const opened=[];const root={location:{hostname:'x.test',origin:'https://x.test',pathname:'/game/',search,hash,href:''},history:{replaceState(){}},PBStore:{remotes:[],slot:1,mayHaveRemote:()=>false},addEventListener(){},document:{addEventListener(){},removeEventListener(){},visibilityState:'visible'},navigator:{standalone},matchMedia:()=>({matches:standalone}),crypto:webcrypto,open:u=>{opened.push(u);return {}}};
  new Function('window','localStorage','fetch','TextEncoder','TextDecoder','URLSearchParams','setTimeout',src.replace(/\}\)\(typeof window[^\n]*\n?$/,'})(window);'))(root,localStorage,srv.fetch,TextEncoder,TextDecoder,URLSearchParams,setTimeout);
  return {A:root.PBAuth,ls,opened,root};}
const old=()=>({'paintball-manager-account':JSON.stringify({at:'at1',rt:'rt1',exp:Date.now()-1000,id:'u1',name:'T'})});
(async()=>{
  let s=server(),a=ctx(s,{ls:old()});
  await Promise.allSettled([a.A.board(),a.A.teams(),a.A.logPlay(30)]);
  ok(!!a.A.user()&&s.renewals()===1,'three requests at once at renewal time: still signed in, one renewal sent');
  s=server();let shared=old();a=ctx(s,{ls:shared});let b=ctx(s,{ls:shared});
  await a.A.board();await b.A.board();
  ok(!!a.A.user()&&!!b.A.user()&&s.renewals()===1&&!!shared['paintball-manager-account'],'a second tab holding the old token picks up the first tab\'s renewal instead of signing out');
  s=server();shared=old();a=ctx(s,{ls:shared});b=ctx(s,{ls:shared});
  await Promise.allSettled([a.A.board(),b.A.board()]);
  ok(!!a.A.user()&&!!b.A.user()&&!!shared['paintball-manager-account'],'two tabs renewing at the same instant both stay signed in');
  // Home Screen app: separate storage from the browser window Google opens
  s=server();const app=ctx(s,{standalone:true});
  const how=app.A.googleStart();
  const url=app.opened[0]||'';const secret=(/handoff%3D([0-9a-f]{64})/.exec(url)||[])[1];
  ok(how==='window'&&!!secret&&app.A.handoffPending(),'the app opens Google in a window and waits with a one-time secret');
  const win=ctx(s,{search:'?handoff='+secret,hash:'#access_token=atG&refresh_token=rtG&expires_in=3600'});
  const r=await win.A.finishRedirect();
  ok(r&&r.handed===true&&!win.A.user()&&!win.ls['paintball-manager-account'],'the browser window passes the sign-in on and keeps nothing itself');
  ok(s.seen.length===1&&!/rtG|atG/.test(s.seen[0])&&!Object.keys(s.hand).some(k=>k===secret),'the server holds only an encrypted copy, under a key that is not the secret');
  await new Promise(done=>app.A.pollHandoff(done));
  ok(!!app.A.user()&&app.A.user().id==='u1'&&JSON.parse(app.ls['paintball-manager-account']).rt==='rtG'&&!app.A.handoffPending(),'the app collects it and is signed in');
  ok(Object.keys(s.hand).length===0,'the hand-off is gone from the server once collected');
  // an ordinary browser sign-in is unchanged
  s=server();const web=ctx(s,{});ok(web.A.googleStart()==='here'&&/authorize\?provider=google/.test(web.root.location.href)&&!/handoff/.test(web.root.location.href),'in a normal browser Google sign-in works as before');
  const back=ctx(s,{hash:'#access_token=atG&refresh_token=rtG&expires_in=3600'});await back.A.finishRedirect();ok(!!back.A.user(),'and the return signs that browser in');
  process.exit(0);
})().catch(e=>{console.error(e.message);process.exit(1)});
