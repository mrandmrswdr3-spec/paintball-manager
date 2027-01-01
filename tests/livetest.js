// Who is on, and asking a friend to play live: real pages of the game joined through a stand-in for Supabase Realtime.
// It speaks the same message format but is not the real server. Nothing here touches the real one.
const {JSDOM,VirtualConsole}=require('jsdom'),{WebSocketServer}=require('ws'),fs=require('fs');const src=f=>fs.readFileSync(f,'utf8');
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};const wait=ms=>new Promise(r=>setTimeout(r,ms));
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const K='paintball-manager-v1',log=[];
const srv=new WebSocketServer({port:0}),room=new Set();let n=0;
srv.on('connection',c=>{const tx=(event,payload,ref)=>c.readyState===1&&c.send(JSON.stringify({topic:'realtime:lobby',event,payload,ref}));c.tx=tx;
  c.on('message',d=>{const m=JSON.parse(d);log.push(m);
    if(m.event==='phx_join'){c.key=m.payload.config.presence.key;room.add(c);tx('phx_reply',{status:'ok',response:{}},m.ref);const st={};room.forEach(x=>{if(x.meta)(st[x.key]=st[x.key]||{metas:[]}).metas.push(x.meta)});tx('presence_state',st)}
    else if(m.event==='presence'){c.meta={phx_ref:'r'+(++n),on:1};room.forEach(x=>x.tx('presence_diff',{joins:{[c.key]:{metas:[c.meta]}},leaves:{}}))}
    else if(m.event==='broadcast')room.forEach(x=>x!==c&&x.tx('broadcast',m.payload))});
  c.on('close',()=>{room.delete(c);if(c.meta)room.forEach(x=>x.tx('presence_diff',{joins:{},leaves:{[c.key]:{metas:[c.meta]}}}))})});
const T=(id,name,rating)=>({user_id:id,slot:1,name,color:'#112233',wins:10,losses:1,titles:1,tier:1,rating,week:5});
async function boot(id,save,more={}){const errs=[];let went='';
  const rows=[T('a','Alpha <b>x</b>',60),T('b','Bravo',50),T('c','Charlie',40)];
  const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){const L=w.localStorage;
    w.__liveHost='ws://127.0.0.1:'+srv.address().port;w.__liveGo=u=>{went=u};Object.defineProperty(w,'crypto',{value:globalThis.crypto});
    L.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:false}));L.setItem('paintball-manager-classic','1');L.setItem('paintball-manager-news','999');L.setItem('paintball-manager-rank','world');
    L.setItem('paintball-manager-account',JSON.stringify({at:'x',rt:'y',exp:Date.now()+9e6,id,name:id}));if(save)L.setItem(K,save);Object.entries(more).forEach(([k,v])=>L.setItem(k,v));
    w.matchMedia=()=>({matches:false});w.addEventListener('error',e=>errs.push(e.message));w.HTMLMediaElement.prototype.play=()=>Promise.resolve();
    w.fetch=async u=>({ok:true,status:200,json:async()=>/\/board\?/.test(u)&&!/g_tg/.test(u)?rows:[]})}});
  const w=dom.window,d=w.document,click=s=>{const b=d.querySelector(s);if(!b)throw new Error(id+' missing '+s);b.click()};
  await wait(100);if(!save){d.querySelector('#team-name').value='Mine';click('[data-act=start]');['ob-skip','ob-pick','tour-skip'].forEach(s=>{const b=d.querySelector('[data-act='+s+']');if(b)b.click()})}
  await wait(400);return {w,d,click,errs,went:()=>went,box:()=>{const e=d.querySelector('#livebox');return e&&!e.hidden?e.textContent:''},card:()=>d.querySelector('#chalcard').textContent,S:()=>w.localStorage.getItem(K)}}
const turnOn=async g=>{g.click('[data-tab=events]');g.click('[data-act=live-flip]');const q=g.box().match(/(\d+) × (\d+)/);g.d.querySelector('#livesum').value=q[1]*q[2];g.click('[data-live=ok]');await wait(250)};
(async()=>{
  const seed=await boot('a');const save=seed.S();seed.w.close();
  const a=await boot('a',save),b=await boot('b',save),c=await boot('c',save);
  a.click('[data-tab=events]');ok(!room.size&&!log.length,'off to start: nothing is sent to anyone');
  a.click('[data-act=live-flip]');ok(/Grown-up check/.test(a.box()),'turning it on asks a grown-up first');
  a.d.querySelector('#livesum').value='1';a.click('[data-live=ok]');ok(/Not quite/.test(a.box())&&!a.w.PBLive.isOn(),'a wrong answer leaves it off');a.click('[data-live=shut]');
  await turnOn(a);ok(a.w.PBLive.isOn()&&/Nobody else is on/.test(a.card()),'on, and alone');
  await turnOn(b);ok(/Bravo/.test(a.card())&&/Alpha/.test(b.card())&&a.d.querySelectorAll('#chalcard .ondot').length===1,'two who turned it on see each other with a green dot');
  ok(!/Charlie/.test(a.card().split('Challenge a team')[0]),'a player who has it off is not shown as on');
  c.click('[data-tab=events]');ok(!/Alpha|Bravo/.test(c.card().split('Challenge a team')[0]),'and he cannot see who is on');
  ok(!a.d.querySelector('#chalcard .livebit b b'),'a team name is shown as plain text');
  a.click('[data-tab=hq]');ok(a.d.querySelectorAll('.ontag').length===1,'World rankings: the same dot');
  const before=a.S();a.click('.ontag');a.click('[data-live=go]');await wait(150);
  ok(/Asking Bravo/.test(a.box())&&/Alpha.*wants to play/.test(b.box()),'the ask pops up on his screen');
  b.click('[data-live=no]');await wait(150);ok(/said not now/.test(a.box())&&!b.box(),'not now is passed back');a.click('[data-live=shut]');
  await wait(4300);ok(!b.box(),'and the same ask does not come back');
  a.click('.ontag');a.click('[data-live=go]');await wait(100);a.click('[data-live=cancel]');await wait(100);ok(!b.box()&&!a.box(),'cancel takes it off his screen');
  a.click('.ontag');a.click('[data-live=go]');await wait(100);b.click('[data-live=yes]');await wait(600);
  const A=a.went(),B=b.went();ok(/^arena\.html\?pvp=1&vip=1&lobby=1&s=a#[a-z2-9]{12}$/.test(A)&&/^arena\.html\?pvp=1&lobby=1&s=b#/.test(B)&&A.split('#')[1]===B.split('#')[1],'yes: both go to the same private field, one on each side');
  ok(a.w.sessionStorage.getItem('paintball-pvp-ok')==='1','with the grown-up check already passed');
  ok(JSON.parse(a.S()).cash===JSON.parse(before).cash&&JSON.parse(a.S()).day===JSON.parse(before).day,'it costs no day and no money');
  b.w.close();await wait(200);ok(!a.w.PBLive.list().length,'he leaves: the dot goes');a.w.close();
  const on=x=>({'paintball-manager-live':x}),p=await boot('a',save,on('a')),q=await boot('b',save,on('b'));await wait(200);
  ok(p.w.PBLive.list().length===1,'it stays on the next time');
  p.w.PBLive.ask('b:1');q.w.PBLive.ask('a:1');await wait(700);ok(p.went()&&q.went()&&p.went().split('#')[1]===q.went().split('#')[1]&&/s=a/.test(p.went())&&/s=b/.test(q.went()),'both ask at the same moment: one match, not two');
  p.w.PBLive.flip();await wait(200);ok(!p.w.PBLive.isOn()&&!q.w.PBLive.list().length,'switched off: gone at once');
  const o=await boot('c',save,on('a'));await wait(150);ok(!o.w.PBLive.isOn(),'another account on the same device starts off');
  ok(!/Alpha|Bravo|Mine/.test(JSON.stringify(log)),'no name is ever sent');
  ok(![a,b,c,p,q,o].some(g=>g.errs.length),'no page errors '+[a,b,c,p,q,o].flatMap(g=>g.errs));
  console.log('ALL OK');process.exit(0);
})().catch(e=>{console.log(e.stack);process.exit(1)});
