// Paint stock, travel class, and the County Open as a way into the State League (12/30).
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const src=f=>fs.readFileSync(f,'utf8');
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const store={};
function boot(){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.matchMedia=()=>({matches:true});w.addEventListener('error',e=>errs.push(e.message));w.HTMLCanvasElement.prototype.getContext=()=>null;Object.keys(store).forEach(k=>w.localStorage.setItem(k,store[k]))}});
  const w=dom.window,d=w.document;return {w,d,errs,click:s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()},has:s=>!!d.querySelector(s),text:()=>d.querySelector('#view').textContent}}
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
const K='paintball-manager-v1';
let g=boot();const PB=g.w.PB;g.d.querySelector('#team-name').value='Leaguers';g.click('[data-act=start]');
['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]'].forEach(s=>{if(g.has(s))g.click(s)});
const S=()=>JSON.parse(g.w.localStorage.getItem(K));
const reboot=st=>{st.t=(st.t||0)+1;store[K]=JSON.stringify(st);g=boot();tips()};
const tips=()=>{for(let i=0;i<10;i++)['[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=pop-ok]','[data-act=tour-skip]'].forEach(s=>{const t=g.d.querySelector(s);if(t)t.click()})};
const tab=k=>{g.click('[data-tab='+k+']');tips()};
const strong=(st,v)=>st.players.forEach(p=>{p.spd=p.acc=p.sta=v;p.health=60;p.rested=0});
const sim=()=>{tab('events');g.click('[data-act=sim]');if(g.has('[data-act=match-close]'))g.click('[data-act=match-close]');tips()};
// early: nothing about paint or travel has changed
ok(!S().paint&&!S().travel,'a new team has no paint to keep');
let st=S();st.trophies=[1,0,0,0,0,0];st.unlocked=1;st.steps={town:1};st.cash=5000;st.week=3;st.day=2;strong(st,70);reboot(st);
tab('shop');g.click('[data-act=bay-seg][data-k=paint]');ok(/Gateway Open/i.test(g.text())&&!g.has('[data-act=paint-buy]'),'paint is on show from the start, locked, and says what opens it');
tab('events');ok(!g.has('[data-act=travel]')&&/State League/.test(g.text()),'travel is on show, locked');
let c=S().cash;g.click('[data-act=enter][data-i="1"][data-n="3"]');ok(S().tour&&!S().tour.trip&&c-S().cash===100,'the County Open costs its entry fee and no travel');
// County Open win puts a County team in the State League at the end of the week
st=S();const D=st.lg&&st.lg.div;ok(D===1,'the team is in the County League');
st.tour.entrants=st.tour.entrants.slice(0,2);st.tour.round=1;st.players.forEach(p=>p.spd=p.acc=p.sta=97);st.tour.entrants[1].players.forEach(p=>p.spd=p.acc=p.sta=5);reboot(st);sim();
ok(S().trophies[1]===1&&S().lg.div===1&&S().unlocked===1,'the County Open is won; the week plays out first');
tab('events');if(g.has('[data-act=finish]'))g.click('[data-act=finish]');tips();
tab('events');g.click('[data-act=lg-enter][data-n="3"]');tips();sim();tab('events');g.click('[data-act=finish]');tips();
ok(S().lg.div===2&&S().lg.wk===1&&S().unlocked===2&&S().lg.w===0&&S().lg.rivals.length===4,'next week he starts a fresh State season');
ok(S().lgHist.length===1&&S().lgHist[0].div===1,'the County season is kept in the history');
// an old save that won it before the rule gets in at its next week end; in the last week the season wraps as usual
{const keep=S();for(const wk of [5,10]){let q=S();q.trophies[1]=1;q.unlocked=1;q.lg.div=1;q.lg.wk=wk;q.lg.invite=null;q.lg.w=0;q.lg.l=8;q.lg.rivals.forEach(r=>{r.w=8;r.l=0});delete q.lg.told;q.day=6;q.tour=null;const yr=q.lg.yr;reboot(q);tab('events');g.click('[data-act=week-end]');tips();for(let k=0;k<9&&S().lg.wk>10;k++){tab('events');g.click('[data-act=off-next]');tips()}
 ok(S().lg.div===2&&S().lg.wk===1&&S().lg.yr===(wk===10?yr+1:yr),'already won it, week '+wk+': State League next');}reboot(keep);}
// travel
st=S();st.steps={town:1,tri:1};st.cash=5000;st.day=1;strong(st,60);reboot(st);tab('events');
ok(/Travel \$130/.test(g.text()),'the State Cup card says what travel costs');
c=S().cash;let h=S().players.map(p=>p.health).join();g.click('[data-act=enter][data-i="2"][data-n="3"]');
ok(c-S().cash===300+130&&S().players.map(p=>p.health).join()===h,'economy: $130 on top of the fee, nobody\'s energy moves');
ok(S().wk.items.some(x=>x.c==='Travel'&&x.v===130&&/economy/.test(x.l)),'it is in the books');
g.click('[data-act=withdraw]');ok(S().cash===c,'backing out gives entry and travel back');
tab('events');g.click('[data-act=travel][data-k=first]');ok(/Travel \$390/.test(g.text()),'first class: $390');
g.click('[data-act=enter][data-i="2"][data-n="3"]');ok(c-S().cash===690&&S().players.every(p=>p.health===90&&p.rested===1),'first class is a rest day for everyone');
g.click('[data-act=withdraw]');ok(S().cash===c&&S().players.map(p=>p.health).join()===h&&S().players.every(p=>!p.rested),'backing out takes the rest back too');
st=S();st.cash=500;reboot(st);tab('events');g.click('[data-act=enter][data-i="2"][data-n="3"]');ok(S().cash===70&&!S().tour.trip.first,'not enough for first class: economy, and he still plays');
st=S();st.tour=null;st.cash=420;reboot(st);tab('events');ok(g.d.querySelector('[data-act=enter][data-i="2"][data-n="3"]').disabled&&/need \$430/.test(g.text()),'short of fee and travel: the button says what it takes');
// paint opens
ok(!S().paint,'still no paint before the Gateway Open');
st=S();st.steps.gate=1;st.trophies[2]=1;st.cash=5000;st.travel='eco';reboot(st);g.click('[data-tab=shop]');tips();
ok(S().paint&&S().paint.std===4000&&S().paint.use==='std','the Gateway Open win opens paint, with two cases of standard');
g.click('[data-act=bay-seg][data-k=paint]');c=S().cash;g.click('[data-act=paint-buy][data-k=trn]');ok(c-S().cash===240&&S().paint.trn===2000,'a case of tournament paint is $240');
ok(S().wk.items.some(x=>x.c==='Paint'&&x.v===240),'paint is in the books');
const match=()=>{let s=S();s.tour=null;s.day=2;s.cash=Math.max(s.cash,3000);reboot(s);tab('events');g.click('[data-act=enter][data-i="1"][data-n="3"]');tips();sim()};
let b=S().paint.std;match();const used=b-S().paint.std;ok(used>80&&used<1200,'a match uses up paint: '+used+' balls');ok(S().paint.trn===2000,'only the paint in use');
st=S();st.paint.std=50;st.paint.keep=0;reboot(st);match();ok(S().paint.std===0,'the stock runs out and stops at none');
match();ok(S().paint.std===0&&S().paint.use==='std','with none left the team still plays, on practice paint');
st=S();st.tour=null;st.day=2;reboot(st);tab('events');g.click('[data-act=enter][data-i="1"][data-n="3"]');tips();ok(/Paint: Practice/.test(g.text())&&/out of standard/.test(g.text()),'the match page says so');
g.click('[data-act=paint-go]');c=S().cash;g.click('[data-act=paint-keep][data-n="3"]');ok(S().paint.std===6000&&c-S().cash===360,'rebuy: keep three cases');
st=S();st.paint.std=2100;st.paint.keep=1;reboot(st);match();ok(S().paint.std>=2000,'and it restocks by itself after a match');
st=S();st.paint.std=0;st.paint.keep=0;st.cash=10;st.tour=null;reboot(st);tab('shop');g.click('[data-act=bay-seg][data-k=paint]');ok(g.d.querySelector('[data-act=paint-buy][data-k=std]').disabled&&!S().paint.std,'a broke team cannot buy, and does not go into debt');
g.click('[data-act=paint-use][data-k=prac]');ok(S().paint.use==='prac','practice paint can be picked');
// a 3D result books its paint once
st=S();st.paint={std:3000,trn:0,use:'std',keep:0};st.tour=null;st.day=2;st.cash=3000;reboot(st);tab('events');g.click('[data-act=enter][data-i="1"][data-n="3"]');tips();st=S();st.tour.live={sa:0,sb:0,k:0,odds:50,lastOpp:null,mid:'zz'};
store['paintball-arena-result']=JSON.stringify({v:1,mid:'zz',points:[{w:1,opp:'hold',outs:[],pg:'std',used:400},{w:1,opp:'hold',outs:[],pg:'prac',used:999}]});reboot(st);delete store['paintball-arena-result'];
ok(S().paint.std===2600,'3D: balls fired come off the stock, practice paint does not');
// how hard they shoot
{const burn={};for(const f of ['save','norm','spray']){let s=S();s.paint={std:90000,trn:0,use:'std',keep:0};s.tour=null;reboot(s);tab('shop');g.click('[data-act=bay-seg][data-k=paint]');ok(f!=='save'||g.d.querySelector('[data-act=paint-fire][data-k=norm]').getAttribute('aria-pressed')==='true','starts on Normal');g.click('[data-act=paint-fire][data-k='+f+']');ok(S().paint.fire===f,'set to '+f);
 let n=0;for(let i=0;i<6;i++)match();burn[f]=90000-S().paint.std;}
 ok(burn.save<burn.norm&&burn.norm<burn.spray,'save burns least, spray most: '+JSON.stringify(burn));}
ok(!g.errs.length,'no page errors '+g.errs.join());
console.log('ALL OK');process.exit(0);
