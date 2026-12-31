# The flag games: the practice picker, each mode in 3D, and the tournament cards. Pictures of each, page errors printed.
import asyncio, subprocess, sys, time
from playwright.async_api import async_playwright
ROOT='/home/claude/paintball-manager'; OUT='/home/claude/game3d/'; U='http://127.0.0.1:8798/'
ARGS=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8798','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(0.8)
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS); errs=[]
            pg=await b.new_page(viewport={'width':844,'height':390}); pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
            await pg.goto(U+'arena.html'); await pg.wait_for_timeout(2500); await pg.screenshot(path=OUT+'fl-menu.png')
            for m in ('ctf1','ctf2','horn',''):
                await pg.goto(U+'arena.html'); await pg.wait_for_timeout(1200); await pg.evaluate("m=>document.querySelector(`#m-mode [data-g=\"${m}\"]`).click()",m)
                on=await pg.evaluate("[...document.querySelectorAll('#m-mode .on')].map(b=>b.textContent)")
                await pg.evaluate("__arena.G.hold=true;__arena.start(1);for(let i=0;i<110;i++)__arena.advance(0.05)")
                await pg.evaluate("__arena.G.hold=false"); await pg.wait_for_timeout(250); await pg.evaluate("__arena.G.hold=true"); await pg.screenshot(path=OUT+f'fl-{m or "classic"}.png')
                print(m or 'classic',on,await pg.evaluate("({flags:!!__arena.X.fl,horn:!!__arena.X.horn,n:__arena.N,line:document.querySelector('#flag').hidden?'':document.querySelector('#flag').textContent})"))
                r=await pg.evaluate("(()=>{const a=__arena,why={};let g=0;while(a.G.state!=='end'&&g++<60000){const w=a.G.state;a.advance(0.05);if(w==='play'&&a.G.state==='over')why[a.X.reason]=(why[a.X.reason]||0)+1}return {why,score:a.G.score,state:a.G.state}})()"); print('  whole match',r)
            # a friend match ignores whatever practice mode was last picked
            await pg.evaluate("localStorage.setItem('paintball-arena-mode','horn');sessionStorage.setItem('paintball-pvp-ok','1')"); await pg.goto(U+'arena.html?pvp=1&s=a&via=local#abcdefgh2345'); await pg.wait_for_timeout(1500)
            print('friend match: horn',await pg.evaluate("!!__arena.G.horn"),'mode',await pg.evaluate("__arena.G.mode"))
            print('errors',errs); await b.close()
    finally: srv.terminate()
asyncio.run(main())
