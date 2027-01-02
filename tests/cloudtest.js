const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const html=fs.readFileSync('index.html','utf8').replace(/\.js\?v=\d+"/g,'.js"').replace('<script src="engine.js"></script>',()=>'<script>'+fs.readFileSync('engine.js','utf8')+'</script>').replace('<script src="game.js"></script>',()=>'<script>'+fs.readFileSync('game.js','utf8')+'</script>').replace('<script src="storage.js"></script>',()=>'<script>'+fs.readFileSync('storage.js','utf8')+'</script>').replace('<script src="advice.js"></script>',()=>'<script>'+fs.readFileSync('advice.js','utf8')+'</script>');
const sleep=ms=>new Promise(r=>setTimeout(r,ms));
const KEY='paintball-manager-v1';
function mk(store,local,withClaude=true){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.localStorage.setItem('paintball-manager-classic','1');w.matchMedia=()=>({matches:true});if(local)w.localStorage.setItem(KEY,local);w.addEventListener('error',e=>errs.push(e.message));w.addEventListener('unhandledrejection',e=>errs.push('rej '+e.reason));
  if(withClaude){const ref={get:async()=>({exists:store.doc!=null,data:()=>store.doc,metadata:{fromCache:false}}),set:async v=>{store.doc=JSON.parse(JSON.stringify(v));store.writes=(store.writes||0)+1},delete:async()=>{store.doc=null}};w.claude={use:async n=>n==='db'?{doc:p=>{store.path=p;return ref}}:n==='user'?{id:async()=>'u1'}:null}}}});return {w:dom.window,d:dom.window.document,errs}}
(async()=>{
 // A: no Claude account -> device only, save code round trip
 let a=mk({},null,false);await sleep(50);
 a.d.defaultView.__team='Code Team';a.d.querySelector('[data-act=start]').click();a.d.querySelector('[data-act=ob-skip]').click();a.d.querySelector('[data-act=ob-pick]').click();a.d.querySelector('[data-act=tour-skip]').click();
 a.d.querySelector('[data-act=runweek]').click();
 a.d.querySelector('#me').click();a.d.querySelector('[data-act=code-show]').click();const code=a.d.querySelector('#save-code').value;
 console.log('A status:',a.d.querySelector('.card.soft:last-of-type .muted')?.textContent.slice(0,28),'| code length',code.length);
 let a2=mk({},null,false);await sleep(50);a2.d.querySelector('[data-act=have-team]').click();a2.d.querySelector('[data-act=load-open]').click();a2.d.querySelector('#load-code').value=code;a2.d.querySelector('[data-act=load-go]').click();
 console.log('A restored:',a2.d.querySelector('#tname').textContent,'| day',JSON.parse(a2.w.localStorage.getItem(KEY)).day,'| bad code msg:',(()=>{const x=mk({},null,false);x.d.querySelector('[data-act=have-team]').click();x.d.querySelector('[data-act=load-open]').click();x.d.querySelector('#load-code').value='junk';x.d.querySelector('[data-act=load-go]').click();return !!x.d.querySelector('[style*="--bad"]')})());
 // B: signed in, empty account -> start, play, account gets the save
 const store={};let b=mk(store,null,true);
 console.log('B start disabled while checking:',b.d.querySelector('[data-act=start]').disabled);await sleep(100);
 console.log('B start enabled after answer:',!b.d.querySelector('[data-act=start]').disabled);
 b.d.defaultView.__team='Cloud Team';b.d.querySelector('[data-act=start]').click();b.d.querySelector('[data-act=ob-skip]').click();b.d.querySelector('[data-act=ob-pick]').click();b.d.querySelector('[data-act=tour-skip]').click();b.d.querySelector('[data-act=runweek]').click();await sleep(1500);
 console.log('B account doc:',store.path,'| writes',store.writes,'| day in account',JSON.parse(store.doc.json).day);
 // C: fresh device (empty browser storage), same account -> team comes back without doing anything
 let c=mk(store,null,true);await sleep(150);
 console.log('C restored from account:',c.d.querySelector('#tname').textContent,'| prep card gone (day 6):',!c.d.querySelector('[data-act=runday]'));
 // D: device holds an older copy of the same team -> account's newer copy wins
 const older=JSON.parse(store.doc.json);older.t=1;older.cash=1;let dd=mk(store,JSON.stringify(older),true);await sleep(150);
 console.log('D newer account copy wins: cash',dd.d.querySelector('#cash').textContent,'(account has $'+JSON.parse(store.doc.json).cash+')');
 // E: device has a different, bigger team than the account -> device team kept and pushed, account one backed up
 const big=JSON.parse(store.doc.json);big.gid='other';big.name='Big Team';big.wins=30;let e=mk(store,JSON.stringify(big),true);await sleep(1600);
 console.log('E kept:',e.d.querySelector('#tname').textContent,'| account now:',JSON.parse(store.doc.json).name,'| backup kept:',JSON.parse(e.w.localStorage.getItem(KEY+'-backup')).name);
 // F: start over clears the account too
 e.d.querySelector('#me').click();e.d.querySelector('[data-act=reset]').click();e.d.querySelector('[data-act=reset]').click();await sleep(50);console.log('F account cleared:',store.doc===null,'| setup shown:',!!e.d.querySelector('[data-act=start]'));
 console.log('errors:',[a,a2,b,c,dd,e].flatMap(x=>x.errs));
 process.exit(0)})();
