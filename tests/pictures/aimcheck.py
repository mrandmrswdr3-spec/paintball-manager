# Where your paint lands against the crosshair, and how often it hits a still player, at each distance.
# Usage: python3 aimcheck.py <folder of the game> <port>. Compare two folders to compare two versions.
import asyncio, subprocess, sys, time
from playwright.async_api import async_playwright
ROOT=sys.argv[1]; PORT=sys.argv[2]
ARGS=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
SHOT="""([d,acc,air,run,touch,n])=>{const A=__arena,H=A.H,G=A.G,N=A.N;A.COL.length=0;A.team.pl[G.slot].st.acc=acc;G.pg=null;G.wind=null;
 const L=A.L,z0=L/2-1,f=A.F[N],Y=[],X=[],T=[];let hit=0;
 for(let j=0;j<A.X.ps.length;j++)if(j!==N)A.F[j].dead=true;
 for(let i=0;i<n;i++){A.BALLS.forEach(b=>{b.on=false});G.state='play';G.now+=1;H.alive=true;H.x=0;H.z=z0;H.vx=run>0?4:0;H.vz=0;H.yaw=0;H.pitch=Math.atan2(1.15-1.6,d);H.cool=0;H.paint=200;H.air=air;if('shake' in H)H.shake=run?1:0;if(run<0){A.IN.keys={};A.IN.fire=A.IN.touch=false;A.human(-run);H.x=0;H.z=z0;H.air=air}
  f.dead=false;f.dieAt=0;f.x=0;f.z=z0-d;A.X.ps[N].alive=true;
  A.IN.fire=!touch;A.IN.touch=!!touch;A.IN.keys={};A.human(1e-6);A.IN.fire=false;A.IN.touch=false;f.dead=true;const b=A.BALLS.find(q=>q.on);if(!b)continue;
  let px=b.pos.x,py=b.pos.y,pz=b.pos.z,t=0;while(b.on&&b.pos.z>z0-d&&t<3){px=b.pos.x;py=b.pos.y;pz=b.pos.z;A.balls(1/120);t+=1/120}
  if(!b.on&&pz>z0-d+1){Y.push(0);X.push(px);continue}
  X.push(b.pos.x);Y.push(b.pos.y);T.push(t);if(Math.abs(b.pos.x)<.36&&b.pos.y>.03&&b.pos.y<1.8)hit++}
 const m=a=>a.reduce((s,v)=>s+v,0)/a.length,mx=m(X),my=m(Y),med=a=>a.slice().sort((p,q)=>p-q)[a.length>>1];
 return {d,below:+(1.15-med(Y)).toFixed(2),right:+mx.toFixed(2),wide:+Math.sqrt(m(X.map(x=>(x-mx)**2))).toFixed(2),t:T.length?+m(T).toFixed(2):null,hit:Math.round(100*hit/n)}}"""
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server',PORT,'--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(0.8)
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS); errs=[]
            pg=await b.new_page(viewport={'width':900,'height':500}); pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
            async def js(r):   # let the test step the balls by themselves
                s=open(ROOT+'/arena.js').read().replace('window.__arena = { ','window.__arena = { balls, camera, ',1); await r.fulfill(body=s,content_type='text/javascript')
            await pg.route('**/arena.js*',js); await pg.goto(f'http://127.0.0.1:{PORT}/arena.html'); await pg.wait_for_timeout(1500)
            print(await pg.evaluate("()=>{const A=__arena;A.G.hold=true;A.setup(0,10);A.start(1);A.team.mute=true;const c=document.querySelector('canvas').getBoundingClientRect(),q=document.querySelector('#cross').getBoundingClientRect();return {field:[A.W,A.L],picture_centre:[c.x+c.width/2,c.y+c.height/2],crosshair_centre:[q.x+q.width/2,q.y+q.height/2]}}"))
            for name,acc,air,run,touch in [('accuracy 50',50,1,0,0),('accuracy 95',95,1,0,0),('accuracy 50, low air 0.3',50,.3,0,0),('accuracy 50, running',50,1,1,0),('accuracy 50, 0.05 s after a run',50,1,-.05,0),('accuracy 50, 0.15 s after a run',50,1,-.15,0),('accuracy 50, 0.25 s after a run',50,1,-.25,0),('accuracy 50, phone auto-fire',50,1,0,1)]:
                print(name)
                for d in (3,5,10,15,20,25,30,37,45): print('  ',await pg.evaluate(SHOT,[d,acc,air,run,touch,1500]))
            print('errors',errs[:3]); await b.close()
    finally: srv.terminate()
asyncio.run(main())
