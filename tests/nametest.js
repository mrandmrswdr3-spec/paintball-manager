// Names: the six that matched real brands are gone from the game, and a saved team that met them is renamed on load.
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const ROOT='/home/claude/paintball-manager/';
const src=f=>fs.readFileSync(f,'utf8'), repo=f=>fs.readFileSync(ROOT+f,'utf8');
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
const store={};const K='paintball-manager-v1';
function boot(){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'2026-01-01T00:00:00.000Z',track:false}));for(const k in store)w.localStorage.setItem(k,store[k]);w.addEventListener('error',e=>errs.push(String(e.message)));}});
  const w=dom.window,d=w.document;return {w,d,errs,click:s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()},has:s=>!!d.querySelector(s),text:()=>d.querySelector('#view').textContent,keep(){for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);store[k]=w.localStorage.getItem(k)}}};}
const OLD=['Bunker Kings','Squeegee Squad','Featherlite','Apex Pro','Corner Slice','Voltage Energy','Dorito'];
const NEW=['Bunker Badgers','Squeegee Sharks','Wisp LT','Meridian Pro','Slicewagon Pizza','Thunderpop Energy','Wedge Dust'];
// 1. The code: old names only where saves are migrated; new names where they belong.
const PB=require(ROOT+'engine.js'), eng=repo('engine.js'), game=repo('game.js'), others=['arena.js','advice.js','practice.js','kit3d.js','figure3d.js','field3d.js','warehouse3d.js','west3d.js','army3d.js','ruin3d.js','timber3d.js','yard3d.js','air3d.js','builder3d.js','paint3d.js','stadium.js','index.html','arena.html','privacy.html'].map(repo).join('\n');
OLD.forEach(n=>ok(!eng.includes(n)&&!others.includes(n),'"'+n+'" is nowhere in the engine, the 3D game or the pages'));
const gameLessMigration=game.split('\n').filter(l=>!/const RENAMED = /.test(l)).join('\n');
OLD.forEach(n=>ok(!gameLessMigration.includes(n),'"'+n+'" is in the manager only where old saves are renamed'));
const cat=[];Object.keys(PB.CATALOG).forEach(k=>(PB.CATALOG[k]||[]).forEach(x=>x&&x.name&&cat.push(x.name)));
ok(cat.includes('Wisp LT')&&cat.includes('Meridian Pro'),'the two markers carry their new names');
ok(PB.SPONSORS.some(s=>s.name==='Slicewagon Pizza')&&PB.SPONSORS.some(s=>s.name==='Thunderpop Energy')&&PB.SPONSORS.length===6,'the two sponsors carry their new names, and there are still six');
const ids=x=>JSON.stringify(x.map(s=>s.id));
ok(ids(PB.SPONSORS)==='["s0","s1","s2","s3","s4","s5"]','sponsor ids are unchanged, so signed sponsors stay signed');
// 2. New games draw opponents from the new list.
let seen=new Set();for(let s=1;s<=60;s++)PB.genOpponents(PB.rng(s),PB.TIERS[s%6],7,3).forEach(o=>seen.add(o.name));
ok(seen.has('Bunker Badgers')&&seen.has('Squeegee Sharks')&&!OLD.some(n=>[...seen].some(x=>x.includes(n))),'opponents are drawn from the new names ('+seen.size+' different teams met)');
// 3. A saved team that had met the old names: renamed on load, everything else untouched.
let g=boot();g.d.defaultView.__team='Bunker Kings';g.click('[data-act=start]');
['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]'].forEach(s=>{if(g.has(s))g.click(s)});g.keep();
let st=JSON.parse(store[K]);
ok(st.name==='Bunker Kings','a player may still call his own team what he likes');
st.last={opp:'Bunker Kings',score:[2,1],won:true,cash:100,growth:[],round:'Final',plan:'hold',oppPlan:'rush',odds:60};
st.lostTo={name:'Squeegee Squad',rating:40,mine:38,tier:0};
st.sponsors=['s0','s4'];st.trophies=[1,1,1,1,1,1];
const cash0=st.cash, mk0=JSON.stringify(st.markers);
store[K]=JSON.stringify(st);g=boot();g.click('[data-tab=hq]');g.click('#me');g.keep();   // any save writes the migrated team back
if(g.has('[data-act=rename-open]')){g.click('[data-act=rename-open]');g.click('[data-act=rename-open]')}
let s2=JSON.parse(g.w.localStorage.getItem(K));
if(s2.last.opp==='Bunker Kings'){ g.click('[data-tab=hq]'); g.click('[data-act=runday]'); s2=JSON.parse(g.w.localStorage.getItem(K)); }
ok(s2.last.opp==='Bunker Badgers'&&s2.lostTo.name==='Squeegee Sharks','old opponent names in a save are renamed on load');
ok(s2.name==='Bunker Kings','his own team name is left alone');
ok(JSON.stringify(s2.sponsors)==='["s0","s4"]'&&JSON.stringify(s2.markers)===mk0,'his sponsors and markers are untouched');
g.click('[data-tab=shop]');
ok(g.errs.length===0,'no page errors ('+g.errs.slice(0,2).join(' | ')+')');
console.log('ALL OK');
