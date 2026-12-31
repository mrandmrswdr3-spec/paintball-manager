// Team slots: a second team never touches the first, and an empty slot always has a way back.
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const src=f=>fs.readFileSync(f,'utf8');
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const store={};
function boot(){
  const errs=[];
  const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.localStorage.setItem('paintball-manager-classic','1');
    w.matchMedia=()=>({matches:true});w.addEventListener('error',e=>errs.push(e.message));
    for(const k in store)w.localStorage.setItem(k,store[k]);
    w.HTMLMediaElement.prototype.play=()=>Promise.resolve();}});
  const w=dom.window,d=w.document;
  const click=sel=>{const b=d.querySelector(sel);if(!b)throw new Error('missing '+sel);b.click()};
  const keep=()=>{for(const k of Object.keys(store))delete store[k];for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);store[k]=w.localStorage.getItem(k)}};
  return {w,d,click,keep,errs};
}
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
// 1. first team in slot 1
let g=boot();
g.d.querySelector('#team-name').value='Alpha';g.click('[data-act=start]');
ok(JSON.parse(g.w.localStorage.getItem('paintball-manager-v1')).name==='Alpha','team 1 saved under the original key');
['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]'].forEach(s=>{const b=g.d.querySelector(s);if(b)b.click()});
g.d.querySelector('#me').click();
const rows=[...g.d.querySelectorAll('[data-act=slot-go]')];
ok(rows.length===2&&/Alpha/.test(g.d.querySelector('#view').textContent)&&/Playing/.test(g.d.querySelector('#view').textContent),'account screen shows Alpha as playing and two open slots');
const before=g.w.localStorage.getItem('paintball-manager-v1');
try{rows[0].click()}catch(e){}
ok(g.w.localStorage.getItem('paintball-manager-slot')==='2','choosing a new slot is remembered');
ok(JSON.parse(g.w.localStorage.getItem('paintball-manager-v1')).name==='Alpha','switching leaves team 1 in place');
g.keep();
// 2. reload: empty slot 2
g=boot();
ok(!!g.d.querySelector('#team-name'),'slot 2 opens on the new-team screen');
ok(/Back to Alpha/.test(g.d.querySelector('#view').textContent),'new-team screen offers the way back to Alpha');
g.d.querySelector('#team-name').value='Bravo';g.click('[data-act=start]');
ok(JSON.parse(g.w.localStorage.getItem('paintball-manager-v1-s2')).name==='Bravo','team 2 saved under its own key');
ok(JSON.parse(g.w.localStorage.getItem('paintball-manager-v1')).name==='Alpha'&&g.w.localStorage.getItem('paintball-manager-v1').length===store['paintball-manager-v1'].length,'team 1 untouched by starting team 2');
g.keep();
// 3. reload: still on Bravo, go back to Alpha
g=boot();
ok(g.d.querySelector('#tname').textContent==='Bravo','reload stays on team 2');
['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]'].forEach(s=>{const b=g.d.querySelector(s);if(b)b.click()});
g.d.querySelector('#me').click();
const back=[...g.d.querySelectorAll('[data-act=slot-go]')].find(b=>b.dataset.n==='1');
ok(back&&back.textContent==='Play','Alpha has a Play button from Bravo');
try{back.click()}catch(e){}
g.keep();
g=boot();
ok(g.d.querySelector('#tname').textContent==='Alpha','back on team 1 with its name');
ok(JSON.parse(g.w.localStorage.getItem('paintball-manager-v1-s2')).name==='Bravo','team 2 still saved');
ok(!g.errs.length,'no page errors '+g.errs.join('|'));
// 4. rename and delete the team in play
(async()=>{
['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]'].forEach(s=>{const b=g.d.querySelector(s);if(b)b.click()});
g.d.querySelector('#me').click();
g.click('[data-act=rename-open]');g.d.querySelector('#rename-input').value='  Alpha Prime <i>  ';g.click('[data-act=rename-go]');
ok(JSON.parse(g.w.localStorage.getItem('paintball-manager-v1')).name==='Alpha Prime <i>','rename is saved');
ok(g.d.querySelector('#tname').textContent==='Alpha Prime <i>'&&!g.d.querySelector('#view i'),'new name shows in the header as plain text');
g.click('[data-act=rename-open]');g.d.querySelector('#rename-input').value='   ';g.click('[data-act=rename-go]');
ok(JSON.parse(g.w.localStorage.getItem('paintball-manager-v1')).name==='Alpha Prime <i>','a blank name is refused');
g.click('[data-act=rename-open]');
g.click('[data-act=reset]');
ok(!!g.w.localStorage.getItem('paintball-manager-v1'),'one tap on delete does nothing yet');
g.click('[data-act=reset]');
ok(!g.w.localStorage.getItem('paintball-manager-v1'),'second tap deletes team 1');
ok(JSON.parse(g.w.localStorage.getItem('paintball-manager-v1-s2')).name==='Bravo','deleting team 1 leaves team 2');
ok(/Back to Bravo/.test(g.d.querySelector('#view').textContent),'empty slot offers the way back to Bravo');
ok(!g.errs.length,'no page errors '+g.errs.join('|'));
})();
