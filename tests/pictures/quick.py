# Quick messages in Play a friend: the button, the list, a message on both screens, the last screen.
import asyncio, subprocess, sys, time, re
from playwright.async_api import async_playwright
ROOT='/home/claude/paintball-manager'; O='/home/claude/game3d/quick-'; U='http://127.0.0.1:8801/'
ARGS=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']
async def gate(pg):
    a,b=map(int,re.findall(r'\d+',await pg.inner_text('#sum'))); await pg.fill('#ans',str(a*b)); await pg.click('#yes')
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8801','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(0.8)
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS); cx=await b.new_context(viewport={'width':844,'height':390}); errs=[]
            A=await cx.new_page(); B=await cx.new_page(); await B.set_viewport_size({'width':390,'height':844})
            for q in (A,B): q.on('pageerror',lambda e:errs.append(str(e)[:300]))
            await A.goto(U+'pvp.html?via=local'); await B.goto(U+'pvp.html?via=local'); await B.screenshot(path=O+'gate.png'); await gate(A); link=await A.input_value('#link'); await A.click('#vip'); await A.wait_for_timeout(2500)
            await B.goto('about:blank'); await B.goto(link); 
            if await B.is_visible('#sum'): await gate(B)
            await B.click('#in'); await B.wait_for_timeout(7000)
            await A.evaluate("document.querySelector('#q-btn').click()"); await A.wait_for_timeout(200); await A.screenshot(path=O+'list.png')
            await A.evaluate("document.querySelectorAll('#q-list button')[0].click()"); await B.wait_for_timeout(900); await A.screenshot(path=O+'sent.png'); await B.screenshot(path=O+'got.png')
            await B.evaluate("__arena.end()"); await B.wait_for_timeout(400); await B.screenshot(path=O+'end.png')
            print('errors',errs); await b.close()
    finally: srv.terminate()
asyncio.run(main())
