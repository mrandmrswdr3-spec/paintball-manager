# Live PvP in two real browser windows of one browser (via=local): the door, the link, both on the field, both moving. Pictures of each.
import asyncio, subprocess, sys, time, re
from playwright.async_api import async_playwright
ROOT='/home/claude/paintball-manager'; OUT='/home/claude/game3d/'; U='http://127.0.0.1:8797/'
ARGS=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']
async def gate(pg):
    a,b=map(int,re.findall(r'\d+',await pg.inner_text('#sum'))); await pg.fill('#ans','1'); await pg.click('#yes'); print('wrong answer kept out:',await pg.is_visible('#no'))
    a,b=map(int,re.findall(r'\d+',await pg.inner_text('#sum'))); await pg.fill('#ans',str(a*b)); await pg.click('#yes')
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8797','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(0.8)
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS); cx=await b.new_context(viewport={'width':844,'height':390}); errs=[]
            A=await cx.new_page(); B=await cx.new_page(); await B.set_viewport_size({'width':1100,'height':650})
            for n,q in (('a',A),('b',B)): q.on('pageerror',lambda e,n=n:errs.append(n+' '+str(e)[:300]))
            await A.set_viewport_size({'width':390,'height':844}); await A.goto(U+'pvp.html?via=local'); await A.screenshot(path=OUT+'pvp-gate.png'); await gate(A); await A.screenshot(path=OUT+'pvp-link.png'); link=await A.input_value('#link'); await A.set_viewport_size({'width':844,'height':390}); await A.click('#open'); await A.wait_for_timeout(3000); await A.screenshot(path=OUT+'pvp-wait.png')
            await B.goto(link); await gate(B); await B.click('#in'); await B.wait_for_timeout(9000)
            async def stat(q): return await q.evaluate("(()=>{const w=document.querySelector('#pvpwait');return {msg:w&&!w.hidden?w.textContent:'',state:window.__arena&&__arena.G.state}})()")
            print('a',await stat(A),'b',await stat(B)); await A.screenshot(path=OUT+'pvp-a0.png'); await B.screenshot(path=OUT+'pvp-b0.png')
            await B.keyboard.down('w'); await A.keyboard.down('w'); await A.wait_for_timeout(3500); await A.screenshot(path=OUT+'pvp-a1.png'); await B.screenshot(path=OUT+'pvp-b1.png'); await B.keyboard.up('w'); await A.keyboard.up('w')
            print('a',await stat(A),'b',await stat(B)); print('errors',errs); await b.close()
    finally: srv.terminate()
asyncio.run(main())
