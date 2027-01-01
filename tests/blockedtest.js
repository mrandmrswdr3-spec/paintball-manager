// A phone that keeps nothing (private window, blocked cookies, some in-app browsers): the first screen must still let you in.
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const src=f=>fs.readFileSync(f,'utf8');
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
function boot(kind){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){
  const no=()=>{throw new w.DOMException('blocked','SecurityError')};
  if(kind==='none')Object.defineProperty(w,'localStorage',{get:no});
  if(kind==='full')w.Storage.prototype.setItem=no;
  if(kind==='quiet')w.Storage.prototype.setItem=()=>{};
  w.addEventListener('error',e=>errs.push(String(e.message)))}});
  const d=dom.window.document;return {w:dom.window,d,errs,has:s=>!!d.querySelector(s),click:s=>d.querySelector(s).click(),text:()=>d.querySelector('#view').textContent}}
for(const kind of ['none','full','quiet'])for(const b of ['ok-yes','ok-notrack']){
  const g=boot(kind);ok(g.has('[data-act='+b+']'),kind+': the first screen shows');
  ok(g.has('#nokeep'),kind+': it says this browser will not keep a team');
  g.click('[data-act='+b+']');ok(!/Before you play/.test(g.text())&&g.has('#team-name'),kind+': '+b+' lets you in');
  g.d.querySelector('#team-name').value='Readers';g.click('[data-act=start]');ok(!g.has('#team-name'),kind+': a team can be started');
  ok(!g.errs.length,kind+': no page errors '+g.errs.slice(0,2).join(' | '));g.w.close();
}
const g=boot('');ok(!g.has('#nokeep'),'a normal browser shows no warning');g.click('[data-act=ok-yes]');
ok(JSON.parse(g.w.localStorage.getItem('paintball-manager-ok')).track===true,'and the answer is stored as before');
console.log('ALL OK');process.exit(0);
