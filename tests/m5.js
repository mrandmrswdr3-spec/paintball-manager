const PB=require('./engine.js');
const base=(n,v)=>PB.rolesFor(n).map(()=>({spd:v,acc:v,sta:v,rof:1,run:0.3,fp:0}));
const plans=['rush','hold','flank'];
for(const n of [3,5]){const r=PB.rng(5);const out=[];let ticks=0,pts=0,time=0;
 for(const pa of plans){const row=[];for(const pb of plans){let w=0;for(let i=0;i<2500;i++){const m=PB.simulateMatch(base(n,50),base(n,50),pa,pb,r,{dropA:3,dropB:3});w+=m.won?1:0;m.points.forEach(p=>{ticks+=p.frames.length;pts++;if(p.reason==='time')time++})}row.push((w/25).toFixed(0))}out.push(pa+': '+row.join(' '))}
 const rate=(a,b)=>{let w=0;for(let i=0;i<6000;i++)w+=PB.simulateMatch(base(n,a),base(n,b),plans[i%3],plans[Math.floor(i/3)%3],r,{dropA:3,dropB:3}).won?1:0;return (w/60).toFixed(1)};
 console.log(n+'v'+n,'plans:',out.join(' | '),'| avg ticks/point',(ticks/pts).toFixed(1),'time-outs',(time/pts*100).toFixed(1)+'%','| +10:',rate(55,45),'+20:',rate(60,40));}
