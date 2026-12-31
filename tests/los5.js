const load=f=>{const g={};new Function('window','globalThis',require('fs').readFileSync(f,'utf8'))(g,g);return g.PB};
const O=load('/tmp/engine.prelos.js'),N=load('/home/claude/paintball-manager/engine.js');
if(process.env.K)N.LOS.k=+process.env.K;if(process.env.P)N.LOS.patience={rush:1,flank:2,hold:+process.env.P};if(process.env.S)N.LOS.step=+process.env.S;
const T=(n,v)=>Array.from({length:n},()=>({spd:v,acc:v,sta:v,tw:50,com:50}));const plans=['rush','hold','flank'];
for(const [nm,PB] of [['old',O],['new',N]]){
  let tk=0,tm=0,c=0,w=0,m='';
  for(const a of plans)for(const b of plans){let ww=0;for(let k=0;k<500;k++){const r=PB.simulatePoint(T(5,50),T(5,50),a,b,PB.rng(k+77));tk+=r.frames.length-1;if(r.reason==='time')tm++;if(r.winner===0)ww++;c++}m+=a[0]+'v'+b[0]+' '+Math.round(ww/5)+'  '}
  console.log(nm,'5v5',m,'ticks',(tk/c).toFixed(1),'time-outs',(tm/c*100).toFixed(1)+'%');
  tk=tm=c=w=0;const fr=PB.rng(5);
  for(let f=0;f<60;f++){const F=PB.genField(fr,f%6);for(let k=0;k<60;k++){const a=plans[k%3],b=plans[(k/3|0)%3];const r=PB.simulatePoint(T(3,50),T(3,50),a,b,PB.rng(f*100+k),F);tk+=r.frames.length-1;if(r.reason==='time')tm++;if(r.winner===0)w++;c++}}
  console.log(nm,'random fields: ticks',(tk/c).toFixed(1),'time-outs',(tm/c*100).toFixed(1)+'%','A wins',(w/c*100).toFixed(0)+'%');
}
