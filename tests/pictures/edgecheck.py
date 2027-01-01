# Standing by a bunker, looking just past its edge: how wide is the strip where the crosshair is clear but your paint hits that bunker?
# Usage: python3 edgecheck.py <folder of the game> <port>
import asyncio, subprocess, sys, time
from playwright.async_api import async_playwright
ROOT=sys.argv[1]; PORT=sys.argv[2]
ARGS=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
GO="""()=>{const A=__arena,T=A.THREE,H=A.H,G=A.G,out=[],R0=Math.random;A.team.mute=true;G.hold=true;const E=1.6;
 for(let mp=0;mp<A.MAPS.length;mp++){A.setup(mp,5);A.start(1);G.state='play';G.wind=null;G.pg=null;const all=A.COL.slice(),S={ball:{l:0,r:0},box:{l:0,r:0}};let n=0,cases=0;
  for(const c of all){if(!c.tri||c.h<1.7)continue;for(const gap of [.42,.8,1.5])for(const off of [-1,1]){cases++;A.COL.length=0;A.COL.push(c);
    H.x=c.x+off*(c.hx+.1);H.z=c.z+c.hz+gap;H.vx=H.vz=0;H.alive=true;H.shake=0;const q=off<0?'l':'r';
    for(let a=-50;a<=50;a+=1){H.yaw=a*Math.PI/180;H.pitch=-.02;const cp=Math.cos(H.pitch),d=new T.Vector3(-Math.sin(H.yaw)*cp,Math.sin(H.pitch),-Math.cos(H.yaw)*cp);
      A.ray.origin.set(H.x,E,H.z);A.ray.direction.copy(d);if(A.rayTri(c.tri,12)>=0)continue;n++;
      let solid=false;for(let k=.05;k<9&&!solid;k+=.05)solid=A.inside(c,H.x+d.x*k,E+d.y*k,H.z+d.z*k);if(solid)S.box[q]++;
      A.BALLS.forEach(b=>{b.on=false});H.cool=0;H.paint=200;H.air=1;G.now+=1;for(let j=0;j<A.X.ps.length;j++)A.F[j].dead=true;A.IN.keys={};A.IN.fire=true;Math.random=()=>.5;A.human(1e-6);A.IN.fire=false;const b=A.BALLS.find(q=>q.on);if(!b){Math.random=R0;continue}
      const x0=H.x,z0=H.z;let far=0;while(b.on&&far<9){A.balls(1/240);far=Math.hypot(b.pos.x-x0,b.pos.z-z0)}Math.random=R0;
      if(!b.on&&far<7&&Math.hypot(b.pos.x-c.x,b.pos.z-c.z)<Math.hypot(c.hx,c.hz)+.3)S.ball[q]++;
    }}}
  A.COL.length=0;all.forEach(c=>A.COL.push(c));const f=v=>+(v/(cases/2)).toFixed(1);
  out.push(`${A.MAPS[mp].id||mp}: degrees where the crosshair is clear but paint hits the bunker: standing left ${f(S.ball.l)}, right ${f(S.ball.r)} | of these, invisible solid corner: left ${f(S.box.l)}, right ${f(S.box.r)}`)}
 return out}"""
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server',PORT,'--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(0.8)
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS); errs=[]
            pg=await b.new_page(viewport={'width':500,'height':300}); pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
            async def js(r): await r.fulfill(body=open(ROOT+'/arena.js').read().replace('window.__arena = { ','window.__arena = { balls, ray, rayTri, inside, vm, ',1),content_type='text/javascript')
            await pg.route('**/arena.js*',js); await pg.goto(f'http://127.0.0.1:{PORT}/arena.html'); await pg.wait_for_timeout(1500)
            for l in await pg.evaluate(GO): print(l)
            print('errors',errs[:3]); await b.close()
    finally: srv.terminate()
asyncio.run(main())
