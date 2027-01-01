# The first three matches in a real browser, phone size: watch, mini-game, watch, mini-game, then the 3D match played by a script, the free player, HQ.
# first3d: also writes the picture on the "Now you play" screen (img/first3d.jpg) from the real field.
import asyncio, subprocess, sys, time, json
from playwright.async_api import async_playwright
ROOT='/home/claude/paintball-manager'; K='paintball-manager-v1'; O='/home/claude/game3d/go-'
WIN="""()=>{const A=__arena,G=A.G;let g=0;G.hold=true;while(G.state!=='end'&&g++<60000){if(G.state==='play')for(let i=3;i<6;i++)if(A.X.ps[i].alive){PB.tagOut(A.X,i,G.slot);}A.advance(1/30)}G.hold=false;return [G.score.join('-'),G.state]}"""
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8793','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(.8)
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
            cx=await b.new_context(viewport=dict(width=390,height=844),has_touch=True,is_mobile=True,reduced_motion='reduce'); pg=await cx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:250])); n=0; taps=0
            async def shot(t):
                nonlocal n; n+=1; await pg.screenshot(path=O+str(n)+'.png'); print(n,t,'| words on screen:',len((await pg.inner_text('#view')).split()) if await pg.query_selector('#view') else '-')
            async def tap(s):
                nonlocal taps; taps+=1; await pg.click(s,timeout=8000); await pg.wait_for_timeout(250)
            ob=lambda: pg.evaluate("K=>{const s=JSON.parse(localStorage.getItem(K));return [s.ob,s.obn,s.obLost]}",K)
            await pg.goto('http://127.0.0.1:8793/index.html'); await pg.wait_for_timeout(900); await shot('the link: match 1')
            async def watched():
                for _ in range(8):
                    await tap('[data-act=match-close]')
                    if not await pg.query_selector('[data-act=ob-play]'): return
                    await tap('[data-act=ob-play]')
            async def mini(k):
                await shot('mini-game'); await tap('[data-act=prac]'); await pg.wait_for_timeout(900); await pg.mouse.click(195,450); await pg.wait_for_timeout(600); await shot('playing it')
                for _ in range(70):
                    if await pg.query_selector('[data-act=prac-done]'): break
                    await pg.mouse.click(60+(_*53)%270,330+(_*71)%300); await pg.wait_for_timeout(700)
                if await pg.query_selector('[data-act=prac-done]'): await shot('what it gave'); await tap('[data-act=prac-done]')
                else: print('  did not finish'); await tap('[data-act=prac-quit]'); d=await pg.query_selector('[data-act=prac-done]'); await tap('[data-act=prac-done]' if d else '[data-act=ob-next]')
            await watched(); await mini(1); await shot('color'); await tap('[data-act=ob-color]:nth-child(3)'); await watched(); await mini(2); await shot('name'); await pg.fill('#team-name','Bayou Bandits'); await tap('[data-act=ob-name]')
            for m in (3,4):
                await shot('match '+str(m)); await tap('[data-act=ob-field]'); await pg.wait_for_timeout(3500); await pg.screenshot(path=O+'menu%d.png'%m); await tap('#m-pick button'); await pg.wait_for_timeout(5000); await pg.screenshot(path=O+'field%d.png'%m)
                print('3D',await pg.evaluate(WIN)); await pg.wait_for_timeout(400); await pg.screenshot(path=O+'won%d.png'%m); await tap('#e-back'); await pg.wait_for_timeout(1200); print(await ob())
            await shot('save'); await tap('[data-act=ob-later]'); await shot('HQ'); print('taps',taps,await pg.evaluate("K=>{const s=JSON.parse(localStorage.getItem(K));return {name:s.name,color:s.color,wins:s.wins,cash:s.cash,ob:s.ob,players:s.players.length,tut:s.tut,prac:!!s.prac,acc:s.players.map(p=>p.acc),sta:s.players.map(p=>p.sta)}}",K),'errors',errs)
            if 'first3d' in sys.argv:
                pg=await b.new_page(viewport=dict(width=780,height=520)); await pg.goto('http://127.0.0.1:8793/arena.html'); await pg.wait_for_timeout(2500); await pg.evaluate("()=>{const A=__arena;A.start(1);A.G.hold=true;for(let i=0;i<115;i++)A.advance(1/30);A.H.x=3.4;A.H.z=9;A.H.yaw=.12;A.H.pitch=-.04;A.G.hold=false}"); await pg.wait_for_timeout(900)
                await pg.add_style_tag(content='.hud,#stick,#fire,#quit,.sheet{display:none!important}'); await pg.screenshot(path=ROOT+'/img/first3d.jpg',type='jpeg',quality=72)
            await b.close()
    finally: srv.terminate()
asyncio.run(main())
