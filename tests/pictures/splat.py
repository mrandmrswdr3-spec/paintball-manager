import asyncio, subprocess, sys, time
from playwright.async_api import async_playwright
ARGS=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8796','--bind','127.0.0.1'],cwd='/home/claude/paintball-manager',stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(0.8)
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS)
            pg=await b.new_page(viewport={'width':844,'height':390}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
            await pg.goto('http://127.0.0.1:8796/arena.html'); await pg.wait_for_timeout(2000)
            for nm in ['Home','Pipe Works','Tire Yard','Woods']:
                i=await pg.evaluate("(n)=>[...document.querySelectorAll('#m-map button')].findIndex(b=>b.textContent.toLowerCase()===n.toLowerCase())",nm)
                await pg.evaluate("(i)=>document.querySelectorAll('#m-map button')[i].click()",i); await pg.wait_for_timeout(700)
                r=await pg.evaluate("""()=>{const A=__arena,H=A.H;A.start(0);for(let i=0;i<600&&A.G.state!=='play';i++)A.advance(1/60);
                  const c=A.COL.slice().sort((a,b)=>Math.abs(a.x)+Math.abs(a.z-3)-Math.abs(b.x)-Math.abs(b.z-3))[0];H.x=c.x+.5;H.z=c.z+c.hz+3.2;H.yaw=0;H.pitch=-0.12;
                  const t0=performance.now();let n=0;for(let i=0;i<100;i++){n+=1}
                  H.vx=H.vz=0;const V=H.constructor;for(let k=0;k<26;k++){H.yaw=(Math.random()-.5)*.55;H.pitch=-0.3+Math.random()*.3;A.IN.fire=true;H.paint=99;for(let i=0;i<14;i++){H.alive=true;H.x=c.x+.5;H.z=c.z+c.hz+3.2;A.advance(1/60);if(A.G.state!=='play')break;}}
                  A.IN.fire=false;H.yaw=0.1;H.pitch=-0.12;A.advance(1/60);return {state:A.G.state,tris:A.COL.map(c=>c.tri?c.tri.length/9:0).reduce((a,b)=>Math.max(a,b),0)}}""")
                await pg.wait_for_timeout(60); await pg.screenshot(path='/home/claude/game3d/sp-%s.png'%nm.split()[0]); print(nm,r)
                if nm=='Woods':
                    await pg.evaluate("__arena.out(3)"); await pg.wait_for_timeout(350); await pg.screenshot(path='/home/claude/game3d/sp-out.png')
                await pg.reload(); await pg.wait_for_timeout(1500)
            print('errors',errs); await b.close()
    finally: srv.terminate()
asyncio.run(main())
