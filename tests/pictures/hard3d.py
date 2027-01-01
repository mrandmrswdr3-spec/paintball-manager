# How hard the 3D computer players are: one scripted player (peeks, shoots, hides) plays many points a level on a copy of the game.
# Usage: python3 hard3d.py <folder of the game> <port> <points a level and size> <0 peeks from cover, 1 lanes the break then charges the empty side, 2 the same with sharper hands>. Compare two folders to compare two versions.
import asyncio, subprocess, sys, time, json
from playwright.async_api import async_playwright
ROOT=sys.argv[1]; PORT=sys.argv[2]; PTS=int(sys.argv[3]); SIZES=[int(x) for x in (sys.argv[5] if len(sys.argv)>5 else '3,5').split(',')]; STYLE=int(sys.argv[4]) if len(sys.argv)>4 else 0
ARGS=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
BOT="""([lv,n,map,pts,style])=>{const A=__arena,H=A.H,G=A.G,PB=window.PB;G.hold=true;G.level=lv;A.setup(map,n);G.level=lv;A.start(1);G.level=lv;A.team.mute=true;
 const R={pts:0,win:0,tagged:0,tags:0,secs:0,moves:0,places:{},calls:{},out:0,charges:0,after:0,chargeWins:0,chargeOut:0},dt=1/30,fx=x=>x/A.W+.5,fy=z=>z/A.L+.5;let guard=0;
 const wrap=a=>Math.atan2(Math.sin(a),Math.cos(a));
 while(R.pts<pts&&guard++<400000){ G.score[0]=G.score[1]=0; const X0=A.X;
  let bk=null,best=9;X0.bk.forEach(b=>{const d=Math.abs(b.y-0.66)*1.4+Math.abs(b.x-fx(H.x))+Math.random()*.25;if(b.y>.55&&d<best){best=d;bk=b}});
  const cov={x:(bk.x-.5)*A.W,z:(Math.min(.97,bk.y+PB.OPEN_BEHIND)-.5)*A.L};let phase='run',pt=0,side=1,tgt=-1,held=0,t=0,start=[],call='',en=[0,0],go=0,goT=0,goL=0,leg=0,stuck=0,was=X0.ps.map(p=>p.moving);
  const tg0=G.tags,ch0=R.charges;
  for(let i=n;i<2*n;i++)start.push(X0.ps[i].tx.toFixed(2)+','+X0.ps[i].ty.toFixed(2));const key=start.join(' ');R.places[key]=(R.places[key]||0)+1;
  while(G.state!=='over'&&guard++<400000){
   if(H.alive&&G.state==='play'){t+=dt;pt+=dt;R.secs+=dt;
    if(phase==='run'&&(Math.hypot(H.x-cov.x,H.z-cov.z)<.35||pt>7)){phase='hide';pt=0}
    else if(phase==='hide'&&pt>1.2){phase='peek';pt=0;side=Math.random()<.5?-1:1}
    else if(phase==='peek'&&pt>1.7){phase='hide';pt=0;tgt=-1}
    let gx=phase==='peek'?cov.x+side*(bk.hw*A.W+.55):cov.x,gz=cov.z;
    if(style){ // the real player's way: stand and lane the break, then charge the side nobody is left on and shoot down the lanes
      const live=[];for(let i=n;i<2*n;i++)if(A.X.ps[i].alive)live.push(A.F[i].x/A.W);
      if(t<5&&!go){phase='lane';gx=H.x;gz=H.z}
      else if(!go&&(live.length<n||t>14)){const l=live.filter(x=>x<-.16).length,r=live.filter(x=>x>.16).length;if(l===0||r===0||t>20){go=l<r?-1:l>r?1:(Math.random()<.5?-1:1);leg=0;if(t<15){R.charges++;goT=t;goL=live.length}}}
      if(goT&&(t>goT+12)){R.after+=goL-live.length;goT=0}
      if(go){phase='go';const X1=go*(A.W/2-1.1),Z=[.2,0,-.16,-.3][leg]*A.L;gx=X1;gz=leg<4?Z:-.3*A.L;if(Math.hypot(H.x-gx,H.z-gz)<1.2&&leg<3)leg++;if(leg===3&&Math.hypot(H.x-gx,H.z-gz)<1.2){go=-go;leg=3}
        if(Math.hypot(H.vx,H.vz)<1){stuck+=dt;if(stuck>.3)gx+=(Math.sin(t*3)>0?-1:1)*4}else stuck=0}
    }
    const me={x:fx(H.x),y:fy(H.z),team:0,moving:true};let bd=99,bi=-1;
    for(let i=n;i<2*n;i++){const p=A.X.ps[i],f=A.F[i];if(!p.alive||f.dead||f.dieAt||(p.pkOut===false&&!p.moving)||!PB.canSee(me,p,A.X.bk))continue;const d=Math.hypot(f.x-H.x,f.z-H.z);if((style&&t<5?-Math.abs(f.x):d)<bd){bd=style&&t<5?-Math.abs(f.x):d;bi=i}}
    if(bi!==tgt){tgt=bi;held=0;en=[(Math.random()-.5)*(style>1?.025:.05),(Math.random()-.5)*(style>1?.015:.03)]}else held+=dt;
    let yaw=0,pitch=0,fire=false;if(bi>=0&&held>(style>1?.22:.4)){const f=A.F[bi],d=Math.hypot(f.x-H.x,f.z-H.z);yaw=Math.atan2(-(f.x-H.x),-(f.z-H.z))+en[0];pitch=Math.atan2(1.15-1.6,d)+en[1]+.0008*d;fire=true;en[0]*=.97;en[1]*=.97}
    const dy=wrap(yaw-H.yaw),mx=(style>1?8:4)*dt;H.yaw+=Math.max(-mx,Math.min(mx,dy));H.pitch+=(pitch-H.pitch)*.3;A.IN.fire=fire&&Math.abs(dy)<.06&&phase!=='run';
    const wx=gx-H.x,wz=gz-H.z,wd=Math.hypot(wx,wz),m=wd<.15?0:Math.min(1,wd/.5),sy=Math.sin(H.yaw),cy=Math.cos(H.yaw),ux=wd?wx/wd:0,uz=wd?wz/wd:0;
    A.IN.f=m*(-sy*ux-cy*uz);A.IN.s=m*(cy*ux-sy*uz);
    for(let i=n;i<2*n;i++){const p=A.X.ps[i];if(t>6&&p.moving&&!was[i])R.moves++;was[i]=p.moving}
    const c=document.querySelector('#call');if(!c.hidden&&c.textContent!==call){call=c.textContent;const q=call.replace(/^[A-Z' .0-9-]+(: COVER ME| IS OUT)$/,'X$1').replace(/ (LEFT|RIGHT|MIDDLE)$/,'');R.calls[q]=(R.calls[q]||0)+1}else if(c.hidden)call='';
   } else {A.IN.f=A.IN.s=0;A.IN.fire=false}
   const alive=H.alive;A.advance(dt);if(alive&&!H.alive){R.tagged++;if(R.charges>ch0)R.chargeOut++;if(goT){R.after+=goL-A.X.ps.slice(n).filter(p=>p.alive).length;goT=0}}
  }
  if(goT)R.after+=goL-A.X.ps.slice(n).filter(p=>p.alive).length;R.pts++;R.win+=A.X.winner===0?1:0;if(R.charges>ch0&&A.X.winner===0)R.chargeWins++;R.tags+=G.tags-tg0;A.IN.fire=false;const x=A.X;while(A.X===x&&guard++<400000){G.score[0]=G.score[1]=0;A.advance(dt)}
 }
 return R}"""
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server',PORT,'--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(0.8)
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS); errs=[]
            async def one(lv):
                pg=await b.new_page(viewport={'width':500,'height':300}); pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
                await pg.goto(f'http://127.0.0.1:{PORT}/arena.html'); await pg.wait_for_timeout(1500); T={}
                for n in SIZES:
                    for mp in (0,1,2):
                        r=await pg.evaluate(BOT,[lv,n,mp,PTS//3,STYLE])
                        for k,v in r.items():
                            if k=='places': T['openings']=T.get('openings',0)+len(v)
                            elif k=='calls':
                                c=T.setdefault('calls',{})
                                for a,m in v.items(): c[a]=c.get(a,0)+m
                            else: T[k]=T.get(k,0)+v
                await pg.close(); q=T['pts']
                print(f"level {lv}: {q} pts | you win {100*T['win']/q:.0f}% | you are tagged {100*T['tagged']/q:.0f}% | your tags {T['tags']/q:.2f} | moves after the break {T['moves']/q:.1f} | different openings {T['openings']} | seconds you last {T['secs']/q:.0f} | charges {T['charges']}: {T['after']/max(1,T['charges']):.2f} out in the next 12 s, won {100*T['chargeWins']/max(1,T['charges']):.0f}%, you out {100*T['chargeOut']/max(1,T['charges']):.0f}% | calls a point { {k:round(v/q,2) for k,v in T['calls'].items()} if T.get('calls') else ''}",flush=True)
            await asyncio.gather(*[one(l) for l in range(6)]); print('errors',errs[:3])
            await b.close()
    finally: srv.terminate()
asyncio.run(main())
