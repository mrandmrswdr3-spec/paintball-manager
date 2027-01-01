// Ages: who is how old, learning fast through 27, fading from 31, retiring at 40, and a team that is never left short.
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');const src=f=>fs.readFileSync(f,'utf8');
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const store={};const K='paintball-manager-v1';
function boot(){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:false}));for(const k in store)w.localStorage.setItem(k,store[k]);w.scrollTo=()=>{};w.HTMLCanvasElement.prototype.getContext=()=>null;w.addEventListener('error',e=>errs.push(e.message))}});
  const w=dom.window,d=w.document;return {w,d,errs,click:s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()},has:s=>!!d.querySelector(s),text:()=>d.querySelector('#view').textContent}}
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
let g=boot();g.d.querySelector('#team-name').value='Agers';g.click('[data-act=start]');['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]'].forEach(s=>{if(g.has(s))g.click(s)});
const S=()=>JSON.parse(g.w.localStorage.getItem(K)),PB=()=>g.w.PB;
const reboot=st=>{g.w.close();store[K]=JSON.stringify(st);g=boot()};
const pops=[];const tips=()=>{for(let i=0;i<14;i++){const p=g.d.querySelector('#pop');const t=g.d.querySelector('#toast');[p,t].forEach(x=>{if(x&&x.textContent.trim()&&pops[pops.length-1]!==x.textContent)pops.push(x.textContent)});['[data-act=tip-ok]','[data-act=toast-ok]','[data-act=pop-ok]','[data-act=news-ok]'].forEach(s=>{const b=g.d.querySelector(s);if(b)b.click()})}};
const A=PB().AGE;ok(A.fast===27&&A.out===40&&A.own===23,'learns fast through 27, retires at 40, nobody on a team starts over 23');
// a team from before ages, with plenty of players
let st=S();st.open=0;st.ob=0;st.trophies[0]=1;st.trophies[2]=1;st.unlocked=3;st.cash=50000;st.day=1;const base=st.players[0];while(st.players.length<12)st.players.push(Object.assign(JSON.parse(JSON.stringify(base)),{id:100+st.players.length,name:'Extra Man'+st.players.length}));
st.players.forEach(p=>{delete p.age;p.spd=p.acc=p.sta=60;p.health=100});reboot(st);tips();g.click('[data-tab=team]');tips();
const fire=()=>{g.w.document.dispatchEvent(new g.w.Event('visibilitychange'))};
g.click('[data-tab=events]');st=S();
// any save writes the ages down
const save=()=>{g.click('[data-tab=hq]');tips();const b=g.d.querySelector('[data-act=runday],[data-act=day-go],[data-act=rest-day]');if(b)b.click();tips()};save();st=S();
ok(st.players.every(p=>p.age>=18&&p.age<=23)&&new Set(st.players.map(p=>p.age)).size>2,'everyone already on the team is 18 to 23: '+st.players.map(p=>p.age).join(' '));
const E=PB();ok(E.ageTrain(27)===1.2&&E.ageTrain(28)===1&&E.ageTrain(18)===1.2,'training works 20% better through 27, as before from 28');
{const all=[];for(let i=0;i<400;i++){const q={spd:60,acc:60,sta:60,age:18+i%17};all.push([q.age,E.recruitCost(q)])}ok(all.find(a=>a[0]===18)[1]===all.find(a=>a[0]===28)[1]&&all.find(a=>a[0]===34)[1]<all.find(a=>a[0]===28)[1]*0.75,'a 34-year-old costs less than a 28-year-old of the same rating');}
ok(E.injuryRisk({health:50,age:38})>E.injuryRisk({health:50,age:25})*1.2&&E.injuryRisk({health:50,age:25})===E.injuryRisk({health:50}),'older players get hurt more often, young ones just as before');
// end a season by fiat and read what happened
const endSeason=mod=>{let s=S();s.lg.wk=(s.lg.cal||'LLCLLSLLTLLGDTC').indexOf('G')+1;s.lg.invite=null;s.lg.res=[1,1,1,1,1,1,1,1];s.day=6;s.tour=null;if(mod)mod(s);s.players.forEach(p=>{p.ct={y:5,c:1,pr:'',wk:1}});const yr=s.lg.yr;reboot(s);tips();pops.length=0;g.click('[data-tab=events]');tips();const b=g.d.querySelector('[data-act=week-end]');if(!b||b.disabled)throw new Error('cannot end the week: '+g.text().slice(0,200));b.click();tips();for(let k=0;k<9&&S().lg.yr===yr;k++){g.click('[data-tab=events]');const x=g.d.querySelector('[data-act=off-next]');x.click();tips()}ok(S().lg.yr===yr+1,'season '+yr+' ended')};
let before=S();endSeason();st=S();ok(st.players.every(p=>p.age===before.players.find(q=>q.id===p.id).age+1)&&st.players.every(p=>p.spd===before.players.find(q=>q.id===p.id).spd),'everyone is a year older, and nobody young lost anything');
const ids=S().players.map(p=>p.id);endSeason(s=>{s.staff.trainer=0;s.players[0].age=30;s.players[1].age=35;s.players[2].age=38;s.players[3].age=39;s.players.forEach(p=>{p.spd=p.acc=p.sta=70;delete p.fade})});st=S();
const P=i=>st.players.find(p=>p.id===ids[i]);ok(P(0).age===31&&P(0).spd<=70&&P(0).spd>=69&&P(0).acc===70,'turning 31 costs at most a point of Speed and none of his Accuracy');
ok(P(1).age===36&&P(1).spd>=68&&P(1).spd<70&&P(1).acc>=69,'from 36 it goes faster ('+[P(1).spd,P(1).acc,P(1).sta]+')');ok(P(1).fade&&P(1).fade.spd===70-P(1).spd,'what he lost comes off his limit as well');
ok(!P(3)&&st.retired&&st.retired[0].id===ids[3]&&st.players.length===11,'turning 40, he retires and leaves the roster');ok(/retires/.test(pops.join())&&/Next season is his last/.test(pops.join()),'both are told on screen: '+pops.join(' / ').slice(0,260));
ok(st.lineup.every(id=>st.players.some(p=>p.id===id))&&st.markers.every(m=>!m.pid||st.players.some(p=>p.id===m.pid)),'the lineup is full and his marker is back on the rack');
// three players, all retiring at once
endSeason(s=>{s.players=s.players.slice(0,3);s.players.forEach(p=>{p.age=39});s.lineup=s.players.map(p=>p.id);s.lineup5=null;s.markers.forEach(m=>{if(!s.players.some(p=>p.id===m.pid))m.pid=0})});st=S();
ok(st.players.length===3&&st.players.every(p=>p.age===19)&&st.lineup.every(id=>st.players.some(p=>p.id===id))&&st.retired.length===4,'three retire at once and three young players step up: the team can still play');
g.click('[data-tab=cx]');tips();{const b=g.d.querySelector('[data-act=cx-room][data-k=trophy]');if(b)b.click()}ok(g.d.querySelectorAll('#retired .retcard').length===4,'four cards hang in the trophy room');
// a trainer and a gym slow it
ok(E.ageSave(0,0)===0&&E.ageSave(3,1)>0.2&&E.ageSave(99,3)<=0.6,'a good trainer and a gym save some of it, never all');
// a whole era: 24 seasons, one after another
{let low=99,gone=0;const spd=[];for(let y=0;y<24;y++){endSeason(y?null:s=>{s.players.forEach((p,i)=>{p.age=19+i;p.spd=p.acc=p.sta=75;delete p.fade});s.retired=[]});const s=S();low=Math.min(low,s.players.length);spd.push(Math.max(...s.players.map(p=>p.age)));if(!s.lineup.every(id=>s.players.some(p=>p.id===id)))throw new Error('lineup broken in season '+y)}
gone=S().retired.length;ok(low===3&&gone===3&&Math.max(...spd)===39,'24 seasons in a row: never short of a team, nobody over 39 is still playing, '+gone+' retired');}
// free agents
{const seen=[];for(let i=0;i<14;i++){let s=S();s.market=s.market.filter(q=>q.free);s.day=1;for(let k=0;k<6;k++)s.market.push(Object.assign(E.genPlayer(Math.random,60,5000+i*10+k),{}));reboot(s);tips();g.click('[data-tab=team]');const t=g.d.querySelector('[data-act=team-tab][data-k=recruits]');if(t)t.click();[...g.d.querySelectorAll('.agent summary')].forEach(a=>{const m=/age (\d\d)/.exec(a.textContent);if(m)seen.push(+m[1])})}
ok(seen.length>40&&Math.min(...seen)>=18&&Math.max(...seen)<=34&&seen.some(a=>a>30)&&seen.some(a=>a<21),'free agents run from '+Math.min(...seen)+' to '+Math.max(...seen)+', shown on each row ('+seen.length+' seen)');}
ok(!g.errs.length,'no page errors '+g.errs.join('|'));process.exit(0);
