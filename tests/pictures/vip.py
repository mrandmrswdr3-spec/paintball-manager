import asyncio, subprocess, sys, time
from playwright.async_api import async_playwright
ROOT='/home/claude/paintball-manager'
ARGS=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-renderer-backgrounding','--disable-background-timer-throttling','--disable-backgrounding-occluded-windows']
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8794','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(0.8)
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS); cx=await b.new_context(viewport={'width':800,'height':380}); errs=[]; await cx.add_init_script("try{sessionStorage.setItem('paintball-pvp-ok','1')}catch(e){}")
            d=await cx.new_page(); await d.set_viewport_size({'width':390,'height':700}); await d.goto('http://127.0.0.1:8794/pvp.html?via=local'); await d.evaluate("sessionStorage.setItem('paintball-pvp-ok','1')"); await d.reload(); await d.wait_for_timeout(400); await d.screenshot(path='/home/claude/game3d/vip-door.png')
            code='abcdefgh2345'
            a=await cx.new_page(); a.on('pageerror',lambda e:errs.append('a '+str(e)[:300])); await a.goto('http://127.0.0.1:8794/arena.html?pvp=1&vip=1&s=a&via=local#'+code)
            g=await cx.new_page(); g.on('pageerror',lambda e:errs.append('b '+str(e)[:300])); await g.goto('http://127.0.0.1:8794/arena.html?pvp=1&s=b&via=local#'+code)
            
            for i in range(60):
                for pg in (a,g): await pg.bring_to_front(); await pg.wait_for_timeout(250)
                if await a.evaluate("__arena.G.state")=='play' and await g.evaluate("__arena.G.state")=='play': break
            await a.wait_for_timeout(1500)
            await a.bring_to_front(); await a.wait_for_timeout(600); await a.screenshot(path='/home/claude/game3d/vip-president.png')
            await g.bring_to_front(); await g.evaluate("__arena.H.x=2; __arena.H.z=__arena.L/2-12; __arena.H.yaw=Math.PI-0.1"); await a.evaluate("__arena.H.x=0;__arena.H.z=__arena.L/2-4"); await g.wait_for_timeout(900); await g.screenshot(path='/home/claude/game3d/vip-ambush.png')
            await a.bring_to_front(); await a.evaluate("__arena.H.x=1; __arena.H.z=-(__arena.L/2-14); __arena.H.yaw=0"); await a.wait_for_timeout(500); await a.screenshot(path='/home/claude/game3d/vip-zone.png')
            print('errors',errs); await b.close()
    finally: srv.terminate()
asyncio.run(main())
