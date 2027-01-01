// Makes the PB.WORLD_DATA block in engine.js: 24 fixed teams, 7 players each, with a past played out in the real match sim.
// It was run once. Running it again with other numbers would change every computer team, so do not, unless that is the point.
const fs=require('fs'),F=__dirname+'/../engine.js';let src=fs.readFileSync(F,'utf8');const mod={exports:{}};new Function('module','exports','window',src).call({},mod,mod.exports,undefined);const PB=mod.exports;
const r=PB.rng(20261231),ri=(a,b)=>a+Math.floor(r()*(b-a+1)),cl=(v,a,b)=>Math.max(a,Math.min(b,v));
const T=['Zip Tie Crew','Pod Rippers','Mud Hornets','Porch Light Raiders','Chrono Kids','Splat Pack','Squeegee Sharks','Ridge Runners','Gravel Gators','Tarp City','Neon Possums','Kneepad Kings','Lane Wreckers','Hopper Heads','Barrel Sock Bandits','Static Foxes','Fifty Dogs','Snake Charmers','Paint Vipers','Iron Sandbags','Back Line Bruisers','Wedge Dust','Bunker Badgers','Crown Bunker Club'];
const A=['Arlo','Bram','Cass','Dov','Elio','Faye','Gio','Hattie','Ike','Jory','Kaya','Lars','Mina','Nico','Oona','Perry','Quill','Rhea','Silas','Tova','Uri','Vera','Wyatt','Xena','Yuri','Zola','Ansel','Birdie','Cleo','Desmond','Esme','Fitz','Greta','Hollis','Inez','Jasper'];
const B=['Ackerby','Bellweather','Corrigan','Dunmore','Espinal','Fairbanks','Galloway','Hoshino','Iversen','Jankovic','Kessler','Lockhart','Mbeki','Northcutt','Osei','Pemberton','Quintero','Radcliff','Saldana','Thackeray','Ueda','Vandermeer','Wexler','Yamamoto','Zielinski','Ashdown','Brightwater','Cavanagh','Delacroix','Eastman'];
const C=['#8b9196','#a16207','#0f766e','#b91c1c','#7c3aed','#1d6fd1','#c2410c','#4d7c0f'],RO=['F','F','M','M','M','B','B'],ST=['rush','hold','flank'],used={};
const teams=T.map((n,i)=>{const div=i>>2,goal=PB.TIERS0[div].rating+[-3,-1,1,3][i%4];
  let pl=RO.map((pref,k)=>{let nm;do{nm=A[ri(0,A.length-1)]+' '+B[ri(0,B.length-1)]}while(used[nm]);used[nm]=1;const p=PB.genPlayer(r,goal,0);return{n:nm,r:pref,a:cl(18+Math.floor((r()+r())*9)+Math.floor(div/2),18,36),s:[p.spd,p.acc,p.sta],c:[0,0,0,0,0]}});
  // each role leans its own way
  pl.forEach(p=>{const u=p.r==='F'?[6,0,-3]:p.r==='M'?[-2,0,4]:[-4,7,-1];p.s=p.s.map((v,j)=>v+u[j])});
  const avg=()=>pl.reduce((x,p)=>x+p.s.reduce((a,b)=>a+b)/3,0)/7;for(let q=0;q<30;q++){const d=goal-avg();pl.forEach(p=>{p.s=p.s.map(v=>Math.round(cl(v+d,20,97)))});if(Math.abs(goal-avg())<.5)break}
  const o=p=>p.s[0]+p.s[1]+p.s[2],m=pl.slice(2,5).sort((a,b)=>o(b)-o(a));pl=[pl[0],pl[1],...m,pl[5],pl[6]];return{n,c:C[i%8],st:ST[ri(0,2)],div,pl}});
const ent=(t,mid)=>[0,1,mid,5,6].map(k=>{const p=t.pl[k];return{spd:p.s[0],acc:p.s[1],sta:p.s[2],rof:1+.09*t.div,run:.3+.08*t.div,fp:2*t.div,p}});
for(let y=18;y>=1;y--)for(let d=0;d<6;d++)for(let g=0;g<8;g++){const o=[[0,1,2,3],[0,2,1,3],[0,3,1,2]][g%3].map(k=>teams[d*4+k]);
  [[o[0],o[1]],[o[2],o[3]]].forEach(([x,z])=>{const a=ent(x,2+(x.q=(x.q||0)+1)%3),b=ent(z,2+(z.q=(z.q||0)+1)%3),m=PB.simulateMatch(a,b,PB.oppPlan(r,x.st),PB.oppPlan(r,z.st),r,{dropA:2,dropB:2});
    a.concat(b).forEach((e,i)=>{if(e.p.a-18<y-1)return;const c=e.p.c;c[0]++;if((i<5)===m.won)c[1]++;m.points.forEach(pt=>{c[2]++;c[3]+=pt.outs.filter(q=>q.by===i).length;if(pt.outs.some(q=>q.who===i))c[4]++})})})}
const out=teams.map((t,i)=>{const ti=t.div*2+i%4;return`    [${JSON.stringify(t.n)}, '${t.c}', '${t.st}', ${ti}, [${t.pl.map(p=>`['${p.n}', ${[p.a].concat(p.s,p.c,Math.round(ti*Math.min(1,(p.a-17)/12))).join(', ')}]`).join(', ')}]]`}).join(',\n');
const block=`  PB.WORLD_DATA = [\n${out}\n  ];\n`;
src=/  PB\.WORLD_DATA = \[\n[\s\S]*?\n  \];\n/.test(src)?src.replace(/  PB\.WORLD_DATA = \[\n[\s\S]*?\n  \];\n/,()=>block):src.replace('  root.PB = PB;\n',()=>block+'\n  root.PB = PB;\n');fs.writeFileSync(F,src);
