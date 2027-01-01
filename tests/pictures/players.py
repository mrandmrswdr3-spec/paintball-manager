# The 3D match players up close: aiming, from the side, from behind, running, out, and at match distance. Usage: players.py <tag>
import asyncio, subprocess, sys, time
from playwright.async_api import async_playwright
ARGS=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
TAG=sys.argv[1] if len(sys.argv)>1 else 'now'
# one frozen player: n figure, turn (0 = his back to you), d metres away, mv running, out tagged
SHOT="""({n,turn,d,mv,out,eye,step})=>{const A=__arena,H=A.H,f=A.F[n];A.G.hold=true;A.G.state='count';A.G.state='count';
  const C=A.vm.parent;A.vm.visible=false;let bx=0,bz=0,bd=0;for(let x=-A.W/2+2;x<A.W/2-2;x+=.5)for(let z=-A.L/2+4;z<A.L/2-4;z+=.5){const m=Math.min(...A.COL.map(c=>Math.max(Math.abs(c.x-x)-c.hx,Math.abs(c.z-z)-c.hz)));if(m>bd){bd=m;bx=x;bz=z}}
  A.F.forEach((q,i)=>{q.g.visible=i===n});f.dead=false;f.dieAt=0;f.fall=0;f.lean=0;f.jersey.color.copy(f.color);f.g.scale.set(1,1,1);f.g.position.set(bx,0,bz);f.g.rotation.set(0,turn,0);
  C.position.set(bx,eye||1.35,bz+d);C.lookAt(bx,d<2?1.5:0.9,bz);C.fov=40;C.updateProjectionMatrix();
  if(f.fig){f.fig.reset();for(let i=0;i<40+(step||0);i++)f.fig.pose(1/60,{speed:mv?5.2:0,out:0,t:i/60,lean:0});if(out)for(let i=0;i<50;i++)f.fig.pose(1/60,{speed:0,out:i/60,t:1,lean:0});}
  if(out)f.jersey.color.set(0x8a8f94);
  A.renderer.render(A.scene,C);return true}"""
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8797','--bind','127.0.0.1'],cwd='/home/claude/paintball-manager',stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(0.8)
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS)
            pg=await b.new_page(viewport={'width':560,'height':620}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
            await pg.goto('http://127.0.0.1:8797/arena.html'); await pg.wait_for_timeout(1500)
            await pg.evaluate("()=>{const A=__arena;A.start(0);for(let i=0;i<300&&A.G.state!=='play';i++)A.advance(1/60);A.COL.length;document.querySelectorAll('body > *:not(canvas)').forEach(e=>e.style.display='none');document.querySelector('#gl').style.display='';document.head.insertAdjacentHTML('beforeend','<style>body *:not(canvas){visibility:hidden!important}#gl{visibility:visible!important}</style>');A.G.hold=true}"); await pg.wait_for_timeout(1200)
            S=[('front',dict(n=3,turn=3.14159,d=3.1)),('threeq',dict(n=3,turn=2.4,d=3.1)),('side',dict(n=1,turn=1.5708,d=3.1)),('back',dict(n=1,turn=0.35,d=3.1)),
               ('run1',dict(n=3,turn=2.2,d=3.3,mv=1)),('run2',dict(n=3,turn=1.5708,d=3.3,mv=1,step=12)),('out',dict(n=3,turn=2.6,d=3.3,out=1)),('face',dict(n=3,turn=2.6,d=1.5,eye=1.65))]
            for nm,o in S:
                await pg.evaluate(SHOT,o); await pg.wait_for_timeout(150); await pg.screenshot(path=f'/home/claude/game3d/pl-{TAG}-{nm}.png')
            print('errors',errs); await b.close()
    finally: srv.terminate()
    from PIL import Image
    im=[Image.open(f'/home/claude/game3d/pl-{TAG}-{n}.png') for n,_ in S]; w,h=im[0].size; o=Image.new('RGB',(w*4,h*2)); [o.paste(x,((i%4)*w,(i//4)*h)) for i,x in enumerate(im)]; o.resize((w*3,h*3//2)).save(f'/home/claude/game3d/players-{TAG}.png')
asyncio.run(main())
