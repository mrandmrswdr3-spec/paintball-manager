// Real players' teams in Top players: what is sent, when, and what is done with what comes back.
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const src=f=>fs.readFileSync(f,'utf8');
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};const wait=ms=>new Promise(r=>setTimeout(r,ms));const K='paintball-manager-v1';
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const P=(n,r)=>[n,r,22,70,71,72,30,20,75,60,40,2,500];
async function boot({save,news='999',col=true,signed=true}={}){const log=[],errs=[];
  const rows=[{user_id:'a',slot:1,name:'Splash Bros',color:'#112233',tier:2,squad:[P('Rocket','F'),P('sh1thead','M'),P('<img src=x onerror=alert(1)>','B'),['x','Z'],null,P('Huge','B').map((v,i)=>i>2?1e99:v)]},
    {user_id:'b',slot:1,name:'f u c k',color:'red;x',tier:1,squad:[P('Comet','M')]},{user_id:'c',slot:1,name:'Broken',squad:'nope'},{user_id:'me',slot:1,name:'Mine',squad:[P('MyOwnCopy','F')]}];
  const res=(s,b)=>({ok:s<300,status:s,json:async()=>b});
  const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){const L=w.localStorage;
    L.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:false}));if(news!=null)L.setItem('paintball-manager-news',news);
    if(signed)L.setItem('paintball-manager-account',JSON.stringify({at:'x',rt:'y',exp:Date.now()+9e6,id:'me',name:'Me'}));if(save)L.setItem(K,JSON.stringify(save));
    w.matchMedia=()=>({matches:true});w.alert=()=>errs.push('alert ran');w.addEventListener('error',e=>errs.push(e.message));w.HTMLMediaElement.prototype.play=()=>Promise.resolve();
    w.fetch=async(u,o)=>{o=o||{};const b=o.body?JSON.parse(o.body):null,m=o.method||'GET';if(/\/board\?/.test(u)){if(/squad/.test(u+(o.body||''))){log.push([m,b,u]);if(!col)return res(400,{code:'42703'});return res(200,m==='GET'?rows:null)}if(m==='POST')log.push(['LINE',b]);return res(200,[])}return res(200,[])}}});
  const w=dom.window,d=w.document,click=s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()};await wait(150);
  const tips=()=>{for(let i=0;i<10;i++)['ob-skip','ob-pick','tour-skip','tip-ok','toast-ok','pop-ok'].forEach(a=>{const b=d.querySelector('[data-act='+a+']');if(b)b.click()})};
  if(!save){d.querySelector('#team-name').value='Mine';click('[data-act=start]')}tips();await wait(1700);
  return {w,d,click,tips,log,errs,S:()=>JSON.parse(w.localStorage.getItem(K)),top:async()=>{click('[data-tab=team]');tips();click('[data-act=team-tab][data-k=recruits]');click('[data-act=rec-tab][data-k=top]');await wait(200)},txt:()=>d.querySelector('#topcard').textContent}}
(async()=>{
  let g=await boot(),s=g.S();s.players[0].name='Big Dick';s.ob=0;s.t=Date.now()+5000;
  g=await boot({save:s});let p=g.log.filter(x=>x[0]==='PATCH').pop();
  if(!p){g.click('[data-tab=team]');g.tips();await wait(1500);p=g.log.filter(x=>x[0]==='PATCH').pop()}
  ok(p&&p[1].squad.length===g.S().players.length&&p[1].squad.every(r=>r.length===13),'your players are sent, a row each');
  ok(p[1].squad[0][0]==='Player'&&!/Dick/.test(JSON.stringify(p[1])),'a rude name is never sent');
  ok(/user_id=eq\.me&slot=eq\.1/.test(p[2])&&Object.keys(p[1]).join()==='squad','only onto your own line, and nothing but the players');
  ok(g.log.filter(x=>x[0]==='LINE').every(x=>!('squad' in x[1])),'the team line itself does not carry them');
  await g.top();const t=g.txt();
  ok(/Rocket/.test(t)&&/Comet/.test(t)&&/Splash Bros/.test(t)&&/Real/.test(t),'other people\'s players are in the table, marked Real');
  ok(!/sh1thead|f u c k/.test(t),'rude names that got onto the server are covered up');
  ok(!g.d.querySelector('#topcard img')&&!g.errs.length,'a name with code in it is only text ('+g.errs.join()+')');
  ok(!/1e\+?99|NaN|undefined|Infinity/.test(t),'silly numbers are cut down');ok(!/MyOwnCopy/.test(t),'your own team is not listed twice');
  g.click('#topcard [data-act=board-cpu]');const n=g.d.querySelectorAll('.tptab tbody tr').length;ok(n===g.S().players.length+g.S().market.length+5,'CPU teams off leaves real teams, yours and free agents ('+n+')');
  const b=[...g.d.querySelectorAll('.tptab [data-act=top-open]')].find(x=>/Rocket/.test(x.textContent));b.click();ok(/real player's team\. Not for sale/.test(g.d.querySelector('.tprep').textContent),'his report says he is not for sale');
  // names wait for the note to be read
  s=g.S();s.t=Date.now()+9000;g=await boot({save:s,news:'150'});await wait(300);p=g.log.filter(x=>x[0]==='PATCH'&&x[1].squad);ok(!p.length,'nothing is sent until the note about names has been read');
  g=await boot({save:s,col:false});await g.top();ok(/not switched on yet/.test(g.txt())&&g.d.querySelectorAll('.tptab tbody tr').length>170&&!g.errs.length,'a server without the column: the page works and says so');
  g=await boot({save:s,signed:false});await g.top();ok(/Sign in to see real players/.test(g.txt())&&!g.log.length,'signed out: nothing sent, nothing asked for');
  process.exit(0);
})().catch(e=>{console.error(e.message);process.exit(1)});
