// Calls during a point: an uncoached point is untouched, a paused point resumes exactly, and the same dice and call replay the same.
const g={};new Function('window','globalThis',require('fs').readFileSync('engine.js','utf8'))(g,g);const PB=g.PB;
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
const T=(v,com)=>[0,1,2].map(i=>({spd:v+i,acc:v-i,sta:v,str:50,tw:55,com:com==null?60:com}));
const stop=X=>X.outs.length>0||X.t>=10;
let same=0,paused=0,rep=0,diff=0,heard=0,N=300;
for(let k=0;k<N;k++){
  const a=JSON.stringify(PB.simulatePoint(T(60),T(58),'rush','hold',PB.rng(k+1)));
  const r=PB.rng(k+1),X=PB.pointInit(T(60),T(58),'rush','hold');
  if(PB.pointRun(X,r,stop))paused++;PB.pointRun(X,r);
  if(JSON.stringify(PB.pointEnd(X,r))===a)same++;
  const run=(kind)=>{const q=PB.rng(k+1),Y=PB.pointInit(T(60,99),T(58),'rush','hold');let o=null;if(PB.pointRun(Y,q,stop))o=PB.pointOrder(Y,0,[0,1,2].find(i=>Y.ps[i].alive),kind,q);PB.pointRun(Y,q);return [JSON.stringify(PB.pointEnd(Y,q)),o]};
  const p1=run('hold'),p2=run('hold'),p3=run('push');
  if(p1[0]===p2[0])rep++; if(p1[0]!==p3[0])diff++; if(p1[1]&&p1[1].ok)heard++;
}
ok(same===N,'a point paused and resumed with no call is identical to an unpaused one ('+same+'/'+N+')');
ok(paused>N*0.9,'almost every point reaches a moment for a call ('+paused+'/'+N+')');
ok(rep===N,'same dice and same call replay the same point ('+rep+'/'+N+')');
ok(diff>N*0.5,'a different call changes how the point plays ('+diff+'/'+N+')');
ok(heard>N*0.85,'with top Communication nearly every call is heard ('+heard+' of '+paused+')');
ok(PB.hearOdds(0)===1&&PB.hearOdds(99)===1,'a call is always heard');
