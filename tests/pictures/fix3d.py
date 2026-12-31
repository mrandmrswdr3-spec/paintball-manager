import asyncio, subprocess, sys, time
from playwright.async_api import async_playwright
ROOT='/home/claude/paintball-manager'
ARGS=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8795','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(0.8)
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS)
            pg=await b.new_page(viewport={'width':844,'height':390}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
            await pg.goto('http://127.0.0.1:8795/arena.html'); await pg.wait_for_timeout(2500)
            names=await pg.evaluate("[...document.querySelectorAll('#m-map button')].map(b=>b.textContent)")
            wi=[i for i,n in enumerate(names) if 'Wood' in n][0]; pi=[i for i,n in enumerate(names) if 'Pipe' in n][0]
            await pg.evaluate("(i)=>document.querySelectorAll('#m-map button')[i].click()", wi); await pg.wait_for_timeout(800)
            for n in [3,5,7,10]:
                await pg.evaluate("(n)=>document.querySelector('#m-size button[data-n=\"'+n+'\"]').click()", n); await pg.wait_for_timeout(900)
                print(names[wi], n,'v',n,': play-as buttons', await pg.evaluate("document.querySelectorAll('#m-pick button').length"))
                if n in (7,10): await pg.screenshot(path='/home/claude/game3d/pick-%d.png'%n)
            # start as the 6th player at 10 v 10
            await pg.evaluate("__arena.start(5)"); await pg.wait_for_timeout(300)
            print('started as slot 5: state', await pg.evaluate("(()=>{for(let i=0;i<120;i++)__arena.advance(1/60);return __arena.G.state+' human slot '+(__arena.X?__arena.X.ps.findIndex(p=>p.free):'?')})()"))
            await pg.goto('http://127.0.0.1:8795/arena.html'); await pg.wait_for_timeout(2000)
            await pg.evaluate("(i)=>document.querySelectorAll('#m-map button')[i].click()", pi); await pg.wait_for_timeout(600)
            await pg.evaluate("document.querySelector('#m-size button[data-n=\"3\"]').click()"); await pg.wait_for_timeout(900)
            await pg.evaluate("__arena.start(0)"); await pg.wait_for_timeout(300)
            r=await pg.evaluate("""(()=>{const A=__arena,H=A.H;for(let i=0;i<60*8&&A.G.state!=='play';i++)A.advance(1/60);
              const pile=A.COL.filter(c=>c.z>0).sort((a,b)=>b.hx-a.hx)[0];const back=pile.z+pile.hz;
              // walk him round the back of the pile: stand behind its middle
              H.x=pile.x;H.z=back+0.6;H.vx=0;H.vz=0;for(let i=0;i<30;i++){H.vx=0;H.vz=0;A.advance(1/60);}
              const got={x:+H.x.toFixed(2),z:+H.z.toFixed(2)};
              H.z=back+5;for(let i=0;i<10;i++){H.vx=0;H.vz=0;A.advance(1/60);}
              const me=A.X.ps.find(p=>p.free);
              return {pileBackEdge:+back.toFixed(2),stoodBehindPile:got,stillBehind:got.z>back+0.3,pushedFurtherStopsAt:+H.z.toFixed(2),engineY:+me.y.toFixed(3),state:A.G.state}})()""")
            print(names[pi], r)
            print('errors',errs); await b.close()
    finally:
        srv.terminate()
asyncio.run(main())
