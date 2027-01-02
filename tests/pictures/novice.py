# How easy the first three matches are: a clumsy beginner (walks up, no hiding, slow hands) plays points as a real match at each MATCH.easy.
# Usage: python3 novice.py <points each>. null is the ordinary Backyard match.
import asyncio, subprocess, sys, time, json
from playwright.async_api import async_playwright
ROOT='/home/claude/paintball-manager'; PTS=int(sys.argv[1]); ARGS=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
BOT="""(pts)=>{const A=__arena,H=A.H,G=A.G,PB=window.PB,n=3;G.hold=true;A.team.mute=true;A.start(1);const R={pts:0,win:0,out:0,tags:0,secs:0},dt=1/30,wrap=a=>Math.atan2(Math.sin(a),Math.cos(a)),fx=x=>x/A.W+.5,fy=z=>z/A.L+.5;let g=0;
 while(R.pts<pts&&g++<900000){G.score[0]=G.score[1]=0;let t=0,tgt=-1,held=0,en=[0,0],drift=0;const tg0=G.tags;let went=false;
  while(G.state!=='over'&&g++<900000){
   if(H.alive&&G.state==='play'){t+=dt;R.secs+=dt;const me={x:fx(H.x),y:fy(H.z),team:0,moving:true};let bd=99,bi=-1;
    for(let i=n;i<2*n;i++){const p=A.X.ps[i],f=A.F[i];if(!p.alive||f.dead||f.dieAt||(p.pkOut===false&&!p.moving)||!PB.canSee(me,p,A.X.bk))continue;const d=Math.hypot(f.x-H.x,f.z-H.z);if(d<bd){bd=d;bi=i}}
    if(bi!==tgt){tgt=bi;held=0;en=[(Math.random()-.5)*.16,(Math.random()-.5)*.1]}else held+=dt;
    let yaw=0,pitch=0,fire=false;if(bi>=0&&held>.8){const f=A.F[bi],d=Math.hypot(f.x-H.x,f.z-H.z);yaw=Math.atan2(-(f.x-H.x),-(f.z-H.z))+en[0];pitch=Math.atan2(1.15-1.6,d)+en[1];fire=true;en[0]*=.985;en[1]*=.985}
    const dy=wrap(yaw-H.yaw),mx=1.6*dt;H.yaw+=Math.max(-mx,Math.min(mx,dy));H.pitch+=(pitch-H.pitch)*.12;A.IN.fire=fire&&Math.abs(dy)<.12;
    drift+=dt;A.IN.f=bi<0&&H.z>-A.L*.3?.7:0;A.IN.s=Math.sin(drift*.7)*.5;
   }else{A.IN.f=A.IN.s=0;A.IN.fire=false}
   const al=H.alive;A.advance(dt);if(al&&!H.alive)R.out++;}
  R.pts++;R.win+=A.X.winner===0?1:0;R.tags+=G.tags-tg0;const x=A.X;while(A.X===x&&g++<900000){G.score[0]=G.score[1]=0;A.advance(dt)}}
 return R}"""
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8791','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(.8)
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS)
            async def one(easy,opp):
                pg=await b.new_page(viewport={'width':400,'height':240}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
                st=lambda v:dict(spd=v,acc=v,sta=v,rof=1,run=.3,fp=0); pack=dict(v=1,mid='t',easy=easy,first=0,team='T',color='#e0245e',them='#1d5fd1',mute=True,plan='hold',sa=0,sb=0,k=0,need=2,mine=[dict(n='A%d'%i,st=st(44),air=.3,gun=0,num=i,ln='') for i in range(3)],opp=dict(name='O',style='hold',rating=opp,plan=None,last=None,players=[dict(n='B%d'%i,st=st(opp)) for i in range(3)]),paint=None,opts={})
                await pg.goto('http://127.0.0.1:8791/index.html'); await pg.evaluate("p=>localStorage.setItem('paintball-arena-match',JSON.stringify(p))",pack); await pg.goto('http://127.0.0.1:8791/arena.html?m=1'); await pg.wait_for_timeout(2500)
                r=await pg.evaluate(BOT,PTS); await pg.close(); n=r['pts']; w=r['win']/n; print('easy',easy,'opp',opp,'| wins a point %d%%'%(100*w),'a match %d%%'%(100*(w*w*(3-2*w))),'| tags a point %.1f'%(r['tags']/n),'| out %d%%'%(100*r['out']/n),'| secs %.0f'%(r['secs']/n),errs,flush=True)
            for e,o in [(None,40),(0,10),(1,40),(2,40)]: await one(e,o)
            await b.close()
    finally: srv.terminate()
asyncio.run(main())
