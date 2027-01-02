# The five gear room tabs, with two labs at work, on a phone and a computer.
import asyncio, subprocess, sys, time, os
from playwright.async_api import async_playwright
ROOT='/home/claude/paintball-manager'; K='paintball-manager-v1'; OUT='/home/claude/game3d/'
EXE='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None
ARGS=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
async def dismiss(pg):
    await pg.evaluate("(()=>{for(let i=0;i<9;i++)['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]','[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=pop-ok]','[data-act=news-ok]'].forEach(s=>{const e=document.querySelector(s);if(e)e.click()})})()"); await pg.wait_for_timeout(150)
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8797','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(0.8)
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path=EXE,args=ARGS)
            for nm,vp in [('phone',(390,844)),('small',(360,740)),('wide',(1440,900))]:
                pg=await (await b.new_context(viewport={'width':vp[0],'height':vp[1]})).new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
                await pg.goto('http://127.0.0.1:8797/index.html'); await pg.wait_for_timeout(500); await pg.wait_for_timeout(50)
                await pg.evaluate('v=>{window.__team=v}','Splat Crew'); await pg.click('[data-act=start]'); await dismiss(pg)
                await pg.evaluate("K=>{const S=JSON.parse(localStorage.getItem(K));S.trophies=[1,1,1,1,1,1];S.steps={town:1,tri:1,gate:1};S.cash=30000;S.week=9;S.day=2;S.wins=20;S.fans=2400;S.merch=2;S.gear={cleats:2,mask:1,deal:{shoe:1},lab:{shoe:1,kit:1},projs:{shoe:{f:'shoe',w:1},mask:{f:'mask',w:1}}};localStorage.setItem(K,JSON.stringify(S));localStorage.setItem('paintball-manager-news','999')}",K)
                await pg.reload(); await pg.wait_for_timeout(700); await dismiss(pg); await pg.evaluate("document.querySelector('[data-tab=shop]').click()"); await dismiss(pg)
                for i,n in enumerate(['markers','uniform','shoes','masks','paint']):
                    await pg.evaluate("i=>document.querySelectorAll('.gearseg button')[i].click()",i); await dismiss(pg); await pg.wait_for_timeout(1300)
                    await pg.screenshot(path=OUT+f'g5-{n}-{nm}.png')
                    over=await pg.evaluate("[...document.querySelectorAll('.gearseg button')].filter(b=>b.scrollWidth>b.clientWidth||[...b.childNodes].some(c=>{const r=document.createRange();r.selectNodeContents(c);return r.getBoundingClientRect().width>b.clientWidth})).map(b=>b.textContent)")
                    print(nm,n,'too wide:',over)
                print(nm,'errors',errs)
            await b.close()
    finally: srv.terminate()
asyncio.run(main())
