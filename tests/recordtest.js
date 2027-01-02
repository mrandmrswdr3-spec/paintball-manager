// Your own record: what the person does in 3D, whoever he plays as. Watched and simulated points do not count.
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const src=f=>fs.readFileSync(f,'utf8');
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};const K='paintball-manager-v1',R='paintball-arena-result',Q='paintball-you-pvp';
const html=src('index.html').replace(/<script (?:type="module" )?src="([a-z0-9]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
function boot(save,extra){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){const L=w.localStorage;L.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:false}));L.setItem('paintball-manager-news','9999');if(save)L.setItem(K,JSON.stringify(save));Object.entries(extra||{}).forEach(([k,v])=>L.setItem(k,JSON.stringify(v)));w.matchMedia=()=>({matches:true});w.addEventListener('error',e=>errs.push(e.message));w.HTMLMediaElement.prototype.play=()=>Promise.resolve()}});
  const w=dom.window,d=w.document;const g={w,d,errs,S:()=>JSON.parse(w.localStorage.getItem(K)),has:s=>!!d.querySelector(s),click:s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()},tips:()=>{for(let i=0;i<10;i++)['ob-skip','ob-pick','tour-skip','tip-ok','toast-ok','pop-ok'].forEach(a=>{const b=d.querySelector('[data-act='+a+']');if(b)b.click()})}};return g}
const walk=g=>{const b=g.d.createElement('button');b.dataset.act='room';b.dataset.k='trophy';g.d.querySelector('#app').appendChild(b);b.click()};
let g=boot();g.d.defaultView.__team='Mine';g.click('[data-act=start]');g.tips();let s=g.S();s.ob=0;s.cash=5000;s.t=Date.now()+5000;
g=boot(s);g.tips();g.click('[data-tab=hq]');g.tips();walk(g);ok(/Play a match in 3D/.test(g.d.querySelector('#youwall').textContent),'the wall is there before there is anything on it');g.click('[data-act=room][data-k=""]');
g.click('[data-tab=events]');g.tips();g.click('[data-act=enter]');g.tips();const live=()=>{const z=g.S();z.tour.live=Object.assign({sa:0,sb:0,k:0,odds:50,lastOpp:null},z.tour.live,{mid:'zz'});z.t=Date.now()+1e5+(live.n=(live.n||0)+1)*1e4;return z};
const P=(w,me,outs)=>({w,opp:'hold',me,outs:outs.map(o=>({who:o[0],by:o[1]})),used:0});
// part-way: one point as player 0, then one as player 2
g=boot(live(),{[R]:{v:1,mid:'zz',points:[P(1,0,[[3,0],[4,0],[5,1]])]}});let y=g.S().you.c;
ok(y.pts===1&&y.tags===2&&y.outs===0&&y.m===0,'a point as one player: his two tags, not his team mate\'s');
g=boot(live(),{[R]:{v:1,mid:'zz',points:[P(1,2,[[2,3],[3,2],[4,0],[5,1]])]}});y=g.S().you.c;
ok(y.pts===2&&y.tags===3&&y.outs===1&&y.m===1&&y.w===1,'the next as another player goes on the same record, and the match is won');
const nm=g.S();ok(nm.players.reduce((a,p)=>a+((p.car||{}).tags||0),0)===6,'the players keep their own stats as before');
g.tips();
// tagged out as player 0, then he took over player 1: only what player 1 did from there on is his
{const z=live.call?g.S():0;z.tour=null;z.day=1;z.t=Date.now()+2e5;g=boot(z);g.tips();g.click('[data-tab=events]');g.tips();g.click('[data-act=enter]');g.tips();const was=g.S().you.c,q=live();q.t=Date.now()+25e4;
g=boot(q,{[R]:{v:1,mid:'zz',points:[Object.assign(P(1,0,[[3,1],[0,4],[4,1],[1,5]]),{me2:1,from:2})]}});const c=g.S().you.c;ok(c.tags-was.tags===1&&c.outs-was.outs===2&&c.pts-was.pts===1,'after a takeover both lives count, and the tag before it does not '+[c.tags-was.tags,c.outs-was.outs]);
const e=g.S();e.tour=null;e.day=1;e.t=Date.now()+28e4;g=boot(e);g.tips()}
// a match that is only simulated
{let z=g.S();z.tour=null;z.day=1;z.t=Date.now()+3e5;g=boot(z);g.tips();g.click('[data-tab=events]');g.tips();g.click('[data-act=enter]');g.tips();const was=JSON.stringify(g.S().you);g.click('[data-act=sim]');ok(JSON.stringify(g.S().you)===was,'a simulated match is not yours')}
// an old result with no "me", and a silly one
{let z=live.call?g.S():0;z.tour=null;z.day=1;z.t=Date.now()+6e5;g=boot(z);g.tips();g.click('[data-tab=events]');g.tips();g.click('[data-act=enter]');g.tips();const was=JSON.stringify(g.S().you),q=live();q.t=Date.now()+7e5;const a=P(1,0,[[3,0]]);delete a.me;g=boot(q,{[R]:{v:1,mid:'zz',points:[a]}});ok(JSON.stringify(g.S().you)===was,'a point that does not say who you were is left out')
 const q2=live();q2.t=Date.now()+8e5;g=boot(q2,{[R]:{v:1,mid:'zz',points:[P(1,77,[[3,0]])]}});ok(JSON.stringify(g.S().you)===was,'and so is a silly one')}
// live matches against a person
{const z=g.S();z.t=Date.now()+9e5;g=boot(z,{[Q]:[{s:1,tags:2,out:0,end:0,won:0},{s:1,tags:1,out:1,end:1,won:1},{s:2,tags:3,out:1,end:1,won:0}]});const p=g.S().you.p,left=JSON.parse(g.w.localStorage.getItem(Q));
 ok(p.pts===2&&p.tags===3&&p.outs===1&&p.m===1&&p.w===1,'live points against a person are counted apart');ok(left.length===1&&left[0].s===2,'another team\'s points wait for that team');
 const z2=g.S();z2.t=Date.now()+1e6;g=boot(z2,{[Q]:left});ok(g.S().you.p.pts===2,'and nothing is counted twice')}
g.tips();g.click('[data-tab=hq]');g.tips();walk(g);const t=g.d.querySelector('#youwall').textContent;ok(/3\.00/.test(t)&&/Vs people/.test(t)&&/Your KDR/.test(t)&&!/NaN|undefined/.test(t),'the card adds it up: '+t.replace(/\s+/g,' ').slice(0,90));
ok(!g.errs.length,'no page errors '+g.errs.join());process.exit(0);
