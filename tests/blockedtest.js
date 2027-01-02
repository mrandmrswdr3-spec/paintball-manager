// A phone that keeps nothing (private window, blocked cookies, some in-app browsers): the first screen must still let you in.
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const src=f=>fs.readFileSync(f,'utf8');
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace('const OPENING = false;','const OPENING = true;').replace(/<\/script/g,'<\\/script')+'</script>');
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
function boot(kind){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.matchMedia=q=>({matches:/reduce/.test(q)});
  const no=()=>{throw new w.DOMException('blocked','SecurityError')};
  if(kind==='none')Object.defineProperty(w,'localStorage',{get:no});
  if(kind==='full')w.Storage.prototype.setItem=no;
  if(kind==='quiet')w.Storage.prototype.setItem=()=>{};
  w.addEventListener('error',e=>errs.push(String(e.message)))}});
  const d=dom.window.document;return {w:dom.window,d,errs,has:s=>!!d.querySelector(s),click:s=>d.querySelector(s).click(),text:()=>d.querySelector('#view').textContent}}
for(const kind of ['none','full','quiet']){
  const g=boot(kind);ok(g.has('#field'),kind+': match 1 starts by itself');g.click('[data-act=match-close]');
  for(let i=0;i<9&&g.has('[data-act=ob-play]');i++){g.click('[data-act=ob-play]');g.click('[data-act=match-close]')}
  ok(g.has('#nokeep')&&/not saving/.test(g.text()),kind+': right after it, he is told this browser will not keep his team');
  g.click('[data-act=ob-next]');g.click('[data-act=ob-color]');for(let i=0;i<9&&!g.has('#team-name')&&!/Get better/.test(g.text());i++){if(g.has('[data-act=match-close]'))g.click('[data-act=match-close]');else if(g.has('[data-act=ob-play]'))g.click('[data-act=ob-play]')}
  g.click('[data-act=ob-next]');g.click('[data-act=ob-name]');ok(/Now you play/.test(g.text()),kind+': he gets to match 3');
  g.click('[data-act=ob-field]');ok(g.has('#field'),kind+': which is watched here, because the 3D page needs the storage');
  ok(!g.errs.length,kind+': no page errors '+g.errs.slice(0,2).join(' | '));g.w.close();
}
const g=boot('');g.click('[data-act=match-close]');ok(!g.has('#nokeep'),'a normal browser shows no warning');
ok(JSON.parse(g.w.localStorage.getItem('paintball-manager-ok')).track===false,'and play-time counting is stored as off');
console.log('ALL OK');process.exit(0);
