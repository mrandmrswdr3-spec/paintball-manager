// Line of sight: no shot at a player ever passes through a bunker, checked independently of the engine's own test.
const g={};new Function('window','globalThis',require('fs').readFileSync('engine.js','utf8'))(g,g);const PB=g.PB;
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
const T=(n,v)=>Array.from({length:n},(_,i)=>({spd:v+i,acc:v,sta:v,tw:50,com:50}));const plans=['rush','hold','flank'];
let shots=0,through=0,blk=0,hits=0,pts=0;const fr=PB.rng(11);
const inside=(x,y,B)=>B.some(q=>Math.abs(x-q.x)<q.hw-1e-6&&Math.abs(y-q.y)<q.hh-1e-6);
for(let k=0;k<360;k++){
  const n=k%4===3?5:3,F=k%3===0?null:PB.genField(fr,k%6),X=PB.pointInit(T(n,50),T(n,52),plans[k%3],plans[(k/3|0)%3],F||undefined);
  const rnd=PB.rng(k+500);PB.pointRun(X,rnd);const r=PB.pointEnd(X,rnd);pts++;
  for(const s of r.shots){ if(s.blk){blk++;continue}
    const P=r.frames[s.t].pos,a=P[s.from],b=P[s.to],ax=a[0]+(s.o||0),bx=b[0]+(s.p||0);shots++;if(s.hit)hits++;
    for(let i=1;i<240;i++){const t=i/240;if(inside(ax+(bx-ax)*t,a[1]+(b[1]-a[1])*t,X.bk)){through++;break}}
  }
}
ok(shots>20000,'checked '+shots+' shots at players over '+pts+' points (3 and 5 players, plain and random fields)');
ok(through===0,'none of them passes through a bunker ('+through+')');
ok(blk>500&&hits>500,'players with no shot put paint on bunkers ('+blk+') and clear shots still tag people ('+hits+')');
const a=JSON.stringify(PB.simulatePoint(T(3,50),T(3,50),'rush','hold',PB.rng(5))),b=JSON.stringify(PB.simulatePoint(T(3,50),T(3,50),'rush','hold',PB.rng(5)));
ok(a===b,'same dice, same point');
