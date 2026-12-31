# Pictures of the six new 3D maps: the menu view of each (the field behind the first screen) and a first-person frame.
import asyncio, subprocess, sys, time
from playwright.async_api import async_playwright
ROOT='/home/claude/paintball-manager'
ARGS=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
IDS=sys.argv[1:] or ['tires','airlow','pipes','fort','arena','worldair']
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8791','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(0.8)
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS)
            pg=await b.new_page(viewport={'width':1100,'height':700}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
            await pg.goto('http://127.0.0.1:8791/arena.html'); await pg.wait_for_timeout(1500)
            names=await pg.evaluate("[...document.querySelectorAll('#m-map button')].map(b=>b.textContent)"); print(names)
            for mid in IDS:
                i=await pg.evaluate("(id)=>{const A=window.__arena;return [...document.querySelectorAll('#m-map button')].findIndex((b,k)=>k>=0&&b.dataset.m!==undefined&&true&&document.querySelectorAll('#m-map button')[k]&&k===[...document.querySelectorAll('#m-map button')].indexOf(b)&&b.textContent&&0)||0}",mid)
                idx=await pg.evaluate("(n)=>[...document.querySelectorAll('#m-map button')].findIndex(b=>b.textContent===n)",{'tires':'Tire Yard','airlow':'Rec Ball','pipes':'Pipe Works','fort':'Timber Fort','arena':'The Arena','worldair':'World Stage'}[mid])
                await pg.click('#m-map button[data-m="%d"]'%idx); await pg.wait_for_timeout(1500)
                await pg.evaluate("document.querySelector('#menu').style.opacity=0"); await pg.wait_for_timeout(200)
                await pg.screenshot(path='/home/claude/game3d/map-%s-a.png'%mid)
                await pg.evaluate("document.querySelector('#menu').style.opacity=1")
                await pg.click('#m-pick button[data-i="0"]'); await pg.wait_for_timeout(6000)
                st=await pg.evaluate("__arena.G.state"); alive=await pg.evaluate("(()=>{const X=__arena.X;return X?X.p?X.p.length:Object.keys(X).length:0})()")
                await pg.screenshot(path='/home/claude/game3d/map-%s-b.png'%mid)
                print(mid,'state after 6s',st)
                await pg.evaluate("location.reload()"); await pg.wait_for_timeout(1500)
                print(mid, 'solids', await pg.evaluate("__arena.COL.length"), 'errors', errs)
            await b.close()
    finally:
        srv.terminate()
asyncio.run(main())
