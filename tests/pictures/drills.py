# Plays the three drills for real, on a phone and on a computer: pictures, scoring, the X, and the long hold.
import asyncio, subprocess, sys, time
from playwright.async_api import async_playwright
ROOT='/home/claude/paintball-manager'; OUT='/home/claude/game3d/'
PAGE="""async(k)=>{document.body.innerHTML='<div id="app" style="position:fixed;inset:0;max-width:none"><div id="prac"><div class="prachead"><b>Drill</b><button class="btn ghost small">x</button></div><div id="prac-stage"></div></div></div>';
 await document.fonts.load('20px Bungee');window.res=null;window.run=PBPractice.play(k,document.querySelector('#prac-stage'),{you:'#e0245e',them:'#2f6fd0',pts:l=>Math.round(40+25*Math.min(1,l)+10*Math.max(0,l-1))},(l,i)=>{window.res=[l,i]})}"""
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8791','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(0.8)
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
            for name,w,h,touch in [('phone',390,844,True),('wide',1440,900,False)]:
                cx=await b.new_context(viewport={'width':w,'height':h},has_touch=touch,is_mobile=touch); pg=await cx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
                tap=(lambda x,y: pg.touchscreen.tap(x,y)) if touch else (lambda x,y: pg.mouse.click(x,y))
                for k in ['tg','call','beat']:
                    await pg.goto('http://127.0.0.1:8791/index.html'); await pg.wait_for_timeout(300); await pg.evaluate(PAGE,k); await pg.wait_for_timeout(300)
                    await pg.screenshot(path=OUT+f'dr-{name}-{k}-0.png'); await tap(w/2,h*0.6)
                    await pg.wait_for_timeout({'tg':1950,'call':1750,'beat':2300}[k]); await pg.screenshot(path=OUT+f'dr-{name}-{k}-1.png')
                    for _ in range(60):
                        if await pg.evaluate('!!window.res'): break
                        await pg.wait_for_timeout(500)
                    print(name,k,'left alone ends:',await pg.evaluate('window.res'))
                print(name,'errors',errs); await cx.close()
            await b.close()
    finally: srv.terminate()
asyncio.run(main())
