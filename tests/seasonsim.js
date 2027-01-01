// How hard is a league season? Plays thousands of seasons with the real match sim, for a team some points better or worse
// than its division. node seasonsim.js [grow] [boss]   (not part of runall: a measuring tool)
const PB=require(require('fs').existsSync(__dirname+'/engine.js')?__dirname+'/engine.js':__dirname+'/../engine.js');
const LG=PB.LEAGUE,N=+process.env.N||150,CAL='LLCLLSLLTLLG';
const gArg=process.argv[2]!=null?+process.argv[2]:null,bArg=process.argv[3]!=null?+process.argv[3]:null,mine=+(process.env.MINE||0.5),n=+process.env.SIZE||3;
const R=PB.rng(7),keys=['spd','acc','sta'],add=(t,f)=>{t.players.forEach(p=>keys.forEach(k=>{p[k]=Math.min(t.me?135:999,p[k]+f)}));return t};
const play=(a,b)=>PB.simulateMatch(a.players,b.players,PB.oppPlan(R,a.style||'hold'),PB.oppPlan(R,b.style),R,{dropA:a.drop,dropB:b.drop}).won;
for(let d=0;d<6;d++){const T=PB.WORLD.filter(t=>t.div===d),base=T.map(t=>PB.worldTeam(t.i,3).rating),boss=base.indexOf(Math.max(...base)),grow=gArg!=null?gArg:LG.grow[d],bb=bArg!=null?bArg:LG.boss[d];
  const avg=base.reduce((a,b)=>a+b)/4,row=[];
  for(const off of [-6,0,6,12,18]){let w=0,top=0,first=0,title=0,up=0,po=0;
    for(let s=0;s<N;s++){const rec=[0,0,0,0,0];const team=(i,wk)=>add(PB.worldTeam(T[i].i,n),Math.round(grow*(wk-1))+(i===boss?bb:0));
      const me=wk=>{const t=PB.worldTeam(T[(boss+1)%4].i,n);t.me=1;const r=base[(boss+1)%4];t.style=['hold','rush','flank'][Math.floor(R()*3)];return add(t,avg-r+off+mine*(wk-1))};
      let order=[0,1,2,3].sort(()=>R()-.5),sched=order.concat(order.slice(1),order[0]),m=0,g=[0,0,0,0,0];
      [...CAL].forEach((k,x)=>{if(k!=='L')return;const wk=x+1,o=sched[m],won=play(me(wk),team(o,wk));g[4]++;g[o]++;rec[won?4:o]++;const rest=[0,1,2,3].filter(i=>i!==o),kk=m%3,a=rest[kk],b=rest[(kk+1)%3];const aw=play(team(a,wk),team(b,wk));g[a]++;g[b]++;rec[aw?a:b]++;m++});
      w+=rec[4];const tab=[0,1,2,3,4].sort((a,b)=>rec[b]/g[b]-rec[a]/g[a]||rec[b]-rec[a]||(a===4?-1:b===4?1:0)),pos=tab.indexOf(4);if(pos<2)top++;if(!pos)first++;let won=false;
      if(pos<4){po++;const q=(a,b)=>PB.quickWin(team(a,12).rating,team(b,12).rating,R)?a:b;won=play(me(12),team(tab[3-pos],12));if(won){const ot=[0,1,2,3].filter(k=>k!==pos&&k!==3-pos);won=play(me(12),team(q(tab[ot[0]],tab[ot[1]]),12))}}
      if(won)title++;if(won||!pos)up++}
    row.push(`${off>=0?'+':''}${off}: ${(w/N).toFixed(1)}-${(8-w/N).toFixed(1)} po ${Math.round(po/N*100)} top2 ${Math.round(top/N*100)} title ${Math.round(title/N*100)} up ${Math.round(up/N*100)}`)}
  console.log(['Backyard','County','State','Regional','National','World'][d].padEnd(9),'base',base.join('/'),'|',row.join(' | '))}
