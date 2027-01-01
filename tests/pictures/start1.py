# A new player's first screens on a phone and a computer: Play, the first match, name the team, save it, Play online locked.
import asyncio, subprocess, sys, time
from playwright.async_api import async_playwright
ROOT='/home/claude/paintball-manager'; K='paintball-manager-v1'; O='/home/claude/game3d/start-'
async def clear(pg):
    for _ in range(12):
        for s in ['[data-act=ob-next]','[data-act=ob-pick]','[data-act=tour-skip]','[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=pop-ok]']:
            el=await pg.query_selector(s)
            if el and await el.is_visible():
                try: await el.click(timeout=600)
                except Exception: pass
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8789','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(.8)
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
            for n,size in (('p',dict(width=390,height=844)),('w',dict(width=1280,height=800))):
                pg=await b.new_page(viewport=size); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
                await pg.goto('http://127.0.0.1:8789/index.html'); await pg.wait_for_timeout(900); await pg.screenshot(path=O+n+'1.png')
                await pg.click('[data-act=start]'); await pg.wait_for_timeout(300); await pg.screenshot(path=O+n+'2.png')
                await pg.click('[data-act=ob-skip]'); await clear(pg)
                for i,w in ((3,2),(4,4)):
                    await pg.evaluate("([K,w])=>{const S=JSON.parse(localStorage.getItem(K));S.wins=w;S.openSeen=3;S.tour=null;S.t=Date.now()+w*1e6;localStorage.setItem(K,JSON.stringify(S))}",[K,w]); await pg.reload(); await pg.wait_for_timeout(700); await clear(pg); await pg.screenshot(path=O+n+str(i)+'.png')
                    if i==3: await pg.fill('#team-name','Bayou Bandits'); await pg.click('[data-act=name-go]')
                await pg.click('[data-act=save-later]'); await pg.wait_for_timeout(300); await pg.screenshot(path=O+n+'5.png'); print(n,'errors',errs); await pg.close()
            await b.close()
    finally: srv.terminate()
asyncio.run(main())
