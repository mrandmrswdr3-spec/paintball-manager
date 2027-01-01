// World rankings: titles, win %, strength and mini-game bests, with a stand-in server that does or does not have the score columns.
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const src=f=>fs.readFileSync(f,'utf8');
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};const wait=ms=>new Promise(r=>setTimeout(r,ms));
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const K='paintball-manager-v1',WK=Math.floor((Date.now()-Date.UTC(1970,0,5,6))/6048e5),urls=[];
const T=(id,name,wins,losses,rating,tier)=>({user_id:id,slot:1,name,color:'#112233',wins,losses,titles:tier,tier,rating,week:5});
async function boot(cols,save){const log=[],errs=[];
  const rows=[T('a','Lucky One',1,0,40,0),T('b','Steady',30,10,60,3),T('c','Sharp',9,1,55,1),T('d','Strong',10,30,90,2)];
  const sc=[{user_id:'b',slot:1,g_tg:310,g_call:null,g_beat:900},{user_id:'d',slot:1,g_tg:520,g_call:200,g_beat:null}];
  const res=(s,b)=>({ok:s<300,status:s,json:async()=>b});
  const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){const L=w.localStorage;
    L.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:false}));L.setItem('paintball-manager-classic','1');L.setItem('paintball-manager-news','999');L.setItem('paintball-manager-cpu','0');
    L.setItem('paintball-manager-account',JSON.stringify({at:'x',rt:'y',exp:Date.now()+9e6,id:'me',name:'Me'}));if(save)L.setItem(K,save);
    w.matchMedia=()=>({matches:true});w.addEventListener('error',e=>errs.push(e.message));w.HTMLMediaElement.prototype.play=()=>Promise.resolve();
    w.fetch=async(u,o)=>{o=o||{};const b=o.body?JSON.parse(o.body):null;
      if(/\/board\?/.test(u)){const m=o.method||'GET';
        if(/g_tg/.test(u+(o.body||''))){urls.push(u);log.push([m,b]);if(!cols)return res(400,{code:'42703',message:'no column'});return res(200,m==='GET'?sc:null)}
        if(m==='POST'){log.push(['POST',b]);return res(201,null)}
        const me=log.filter(x=>x[0]==='POST').map(x=>x[1]).pop();return res(200,rows.concat(me?[me]:[]))}
      return res(200,[])}}});
  const w=dom.window,d=w.document,click=s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()};
  await wait(100);if(!save){d.querySelector('#team-name').value='Mine';click('[data-act=start]');['ob-skip','ob-pick','tour-skip'].forEach(s=>{const b=d.querySelector('[data-act='+s+']');if(b)b.click()})}
  await wait(1700);return {w,d,click,log,errs,names:()=>[...d.querySelectorAll('.lbrow .lbname b')].map(x=>x.textContent),card:()=>d.querySelector('#boardcard').textContent,S:()=>JSON.parse(w.localStorage.getItem(K))}}
(async()=>{
  let g=await boot(true);let s=g.S();s.mini={w:WK,tg:463};s.wins=2;s.losses=1;s.ob=0;s.t=Date.now()+5000;
  g=await boot(true,JSON.stringify(s));
  g.click('[data-tab=hq]');if(!g.d.querySelector('#boardcard'))g.click('[data-act=rank][data-k=world]');await wait(200);
  ok(g.names()[0]==='Steady','titles: the biggest title is first, as before');
  ok(g.d.querySelectorAll('.lbhead button').length===5&&/1210/.test(g.card())&&/720/.test(g.card())&&/75%/.test(g.card()),'five columns, with the three mini-games added up');
  g.click('[data-act=board-by][data-k=win]');
  ok(g.names().slice(0,3).join()==='Sharp,Steady,Strong','win %: 9 of 10 beats 30 of 40, and a 1-0 team is not first ('+g.names()+')');
  ok(/90%/.test(g.card())&&/10 matches to be ranked/.test(g.card())&&/New/.test(g.card()),'win % is shown, and a new team is told what it needs');
  g.click('[data-act=board-by][data-k=str]');ok(g.names()[0]==='Strong'&&/^1Strong/.test(g.d.querySelector('.lbrow:not(.lbhead)').textContent.trim()),'strength: the highest rating is first');
  g.click('[data-act=board-by][data-k=mini]');ok(g.names().slice(0,3).join()==='Steady,Strong,Mine'&&/You are 3 of 5/.test(g.card())&&/463/.test(g.card()),'mini-games: the best total is first, and yours among them');
  g.click('[data-act=board-open][data-k="b:1"]');ok(/Shots 310 · Calls – · Rhythm 👑900/.test(g.card()),"a tap on a name shows each one, with a crown on the one they lead");
  // play a run
  let end=null;g.w.PBPractice.play=(k,h,o,done)=>{end=done;return {stop(){}}};
  let p=g.log.filter(x=>x[0]==='PATCH');
  ok(!g.errs.length,'no page errors');
  const btn=g.d.createElement('button');btn.dataset.act='prac';btn.dataset.k='tg';g.d.querySelector('#app').appendChild(btn);btn.click();
  ok(!!end,'a drill opens');end(5.214,{level:6,hits:41});
  ok(g.S().pb.tg===521&&/Score 521 · new best!/.test(g.d.querySelector('#prac-stage').textContent),'a better run is kept and called a new best');
  await wait(1700);p=g.log.filter(x=>x[0]==='PATCH');ok(p.length&&p[p.length-1][1].g_tg===521&&p[p.length-1][1].g_call===null,'and it is sent to the leaderboard');
  s=g.S();s.prac=null;s.t=Date.now()+5000;g=await boot(true,JSON.stringify(s));g.w.PBPractice.play=(k,h,o,done)=>{end=done;return {stop(){}}};
  const b2=g.d.createElement('button');b2.dataset.act='prac';b2.dataset.k='tg';g.d.querySelector('#app').appendChild(b2);b2.click();end(2,{level:3,hits:16});
  ok(g.S().pb.tg===521&&/best 521/.test(g.d.querySelector('#prac-stage').textContent),'a worse run does not replace it');
  // a server without the columns
  g=await boot(false,JSON.stringify(s));g.click('[data-tab=hq]');if(!g.d.querySelector('#boardcard'))g.click('[data-act=rank][data-k=world]');await wait(200);
  ok(g.names().length===5,'without the score columns the rest of the leaderboard still works');
  g.click('[data-act=board-by][data-k=mini]');ok(g.names()[0]==='Mine'&&/not switched on yet/.test(g.card()),'and mini-games shows your own best and says why');
  ok(g.log.some(x=>x[0]==='POST')&&!g.log.some(x=>x[0]==='POST'&&'g_tg' in x[1]),'the team line never carries the new columns, so it cannot be refused over them');
  ok(!g.errs.length,'no page errors');
  /* crowns, prizes and the Monday reset */
  const bagN=x=>Object.values(x.bag||{}).reduce((a,n)=>a+n,0),pops=x=>{const e=x.d.querySelector('#pop');return e?e.textContent:''};
  const hq=async mut=>{const base=JSON.parse(JSON.stringify(s));base.pb={};base.prac=null;base.crown=null;base.bag={};mut(base);base.t=Date.now()+9000;const x=await boot(true,JSON.stringify(base));x.click('[data-tab=hq]');if(!x.d.querySelector('#boardcard'))x.click('[data-act=rank][data-k=world]');await wait(1900);return x};
  ok(urls.some(u=>/updated_at=gte\.\d{4}-/.test(u)),'only scores from this week are asked for');
  g=await hq(x=>{x.mini={w:WK,tg:530,beat:800}});
  ok(g.S().crown.tg===1&&!g.S().crown.beat&&!g.S().crown.call,'ahead of every other team: the crown for that drill and no other');
  ok(bagN(g.S())===1&&g.S().mini.won.tg===1&&/Sharpshooter/.test(pops(g))&&/\+3 Accuracy/.test(pops(g)),'it comes with one part, a title and the boost');
  let held=g.S();held.crown=null;held.t=Date.now()+9000;g=await boot(true,JSON.stringify(held));g.click('[data-tab=hq]');if(!g.d.querySelector('#boardcard'))g.click('[data-act=rank][data-k=world]');await wait(1900);
  ok(g.S().crown.tg===1&&bagN(g.S())===1,'winning it back the same week brings the crown but not a second part');
  g=await hq(x=>{x.mini={w:WK,call:299}});ok(!(g.S().crown||{}).call,'a score under level 3 wears no crown, even in first');
  g=await hq(x=>{x.mini={w:WK,tg:500};x.crown={w:WK,tg:1}});ok(!g.S().crown.tg&&/You lost a crown/.test(pops(g)),'beaten: the crown goes and he is told');
  g=await hq(x=>{x.mini={w:WK-1,tg:9999};x.crown={w:WK-1,tg:1}});ok(!(g.S().crown.w===WK&&g.S().crown.tg)&&!/9999/.test(g.card()),'last week does not count: no crown and no score');
  p=g.log.filter(x=>x[0]==='PATCH');ok(!p.length||p[p.length-1][1].g_tg===null,'and last week is wiped from the world rankings');
  // a new level pays a part once
  g=await hq(x=>{x.mini=null});g.w.PBPractice.play=(k,h,o,done)=>{end=done;return {stop(){}}};const run=async(lv)=>{const b=g.d.createElement('button');b.dataset.act='prac';b.dataset.k='beat';g.d.querySelector('#app').appendChild(b);b.click();end(lv,{level:Math.floor(lv)+1,got:9});};
  await run(2.5);ok(bagN(g.S())===1&&/in your gear bag/.test(g.d.querySelector('#prac-stage').textContent),'a new best level pays a part');
  let n2=g.S();n2.prac=null;n2.t=Date.now()+9000;g=await boot(true,JSON.stringify(n2));g.w.PBPractice.play=(k,h,o,done)=>{end=done;return {stop(){}}};await run(2.9);ok(g.S().pb.beat===290&&bagN(g.S())===1,'a better score on the same level does not');
  const rate=async c=>{const x=await hq(y=>{y.mini={w:WK,tg:c?530:1,beat:c?950:1,call:c?400:1};y.players.forEach(q=>{q.acc=q.spd=q.sta=50;});y.wins=y.wins+1});await wait(1500);const q=x.log.filter(z=>z[0]==='POST');return q[q.length-1][1].rating};
  {const a=await rate(0),b=await rate(1);ok(b-a>=2&&b-a<=4,'three crowns lift the team rating by about 3 ('+a+' to '+b+')')}
  ok(!/crown/i.test(src('arena.js'))&&!/crown/i.test(src('pvp.js')),'live matches know nothing of crowns');
  ok(!g.errs.length,'no page errors with crowns');process.exit(0);
})().catch(e=>{console.error(e.message);process.exit(1)});
