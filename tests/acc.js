const PB=require('./engine.js');const rand=PB.rng(11);
const me=a=>[0,1,2].map(()=>({spd:45,acc:a,nrv:45}));const opp=n=>[0,1,2].map(()=>({spd:n,acc:n,nrv:n}));
function wr(A,B,pa,pb,N=4000){let w=0;for(let i=0;i<N;i++)if(PB.simulateMatch(A,B,pa,pb,rand).won)w++;return Math.round(w/N*100)}
for(const o of [40,48]){console.log('vs field rated',o,'(you: Hold, SPD 45, NRV 45)');
 for(const a of [45,49,53,57,65]){console.log('  ACC',a,' they Rush:',wr(me(a),opp(o),'hold','rush')+'%',' they Hold:',wr(me(a),opp(o),'hold','hold')+'%',' they Flank:',wr(me(a),opp(o),'hold','flank')+'%')}}
// luck over a short run: chance a truly better team (60% per match) wins fewer of 5 than before
