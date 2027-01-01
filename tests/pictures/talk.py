# League talk, and home and away: the league card, the match page and both grounds in 3D.
import asyncio, subprocess, sys, time
from playwright.async_api import async_playwright
ROOT='/home/claude/paintball-manager'; K='paintball-manager-v1'; O='/home/claude/game3d/talk-'
ARGS=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
async def clear(pg):
    for _ in range(5):
        for s in ['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]','[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=pop-ok]','[data-act=news-ok]']:
            el=await pg.query_selector(s)
            if el and await el.is_visible(): await el.click()
        await pg.wait_for_timeout(40)
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8799','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(0.8)
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS)
            pg=await b.new_page(viewport={'width':390,'height':844}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
            await pg.goto('http://127.0.0.1:8799/index.html'); await pg.wait_for_timeout(500); await pg.click('[data-act=ok-notrack]')
            await pg.fill('#team-name','Eat My Paint'); await pg.click('[data-act=start]'); await clear(pg)
            await pg.evaluate("""(K)=>{const S=JSON.parse(localStorage.getItem(K));S.trophies=[3,3,2,1,0,0];S.unlocked=3;S.cash=50000;S.fans=2000;S.week=9;S.day=6;S.wins=14;S.losses=6;S.steps={tri:1,border:1,coast:1,gateway:1,champs:1};
              S.players.forEach(p=>{p.spd=p.acc=p.sta=78;p.health=100});S.cx={v:2,lv:{field:2,stands:2,conc:2,gym:1,shop:1},jobs:[],crew:1};S.seen={daylog:1,team:1,shop:1,staff:1,mood:1,events:1};localStorage.setItem(K,JSON.stringify(S));localStorage.setItem('paintball-manager-news','999')}""",K)
            await pg.reload(); await pg.wait_for_timeout(600); await clear(pg)
            async def tap(q): await pg.evaluate('q=>document.querySelector(q).click()',q); await pg.wait_for_timeout(80)
            async def shot(n,sel=None):
                if sel: await pg.evaluate("s=>{const e=document.querySelector(s);e&&e.scrollIntoView({block:'end'})}",sel)
                await pg.evaluate("()=>{const e=document.querySelector('#pop');if(e)e.style.display='none'}"); await pg.wait_for_timeout(150); await pg.screenshot(path=O+n+'.png')
            await shot('hq'); await shot('card','#talk'); await tap('[data-act=talk][data-n="1"]'); await shot('replied','#talk')
            for side in (['home','away'] if len(sys.argv)<2 else ['home5','away5']):
                await pg.set_viewport_size({'width':390,'height':844}); await tap('[data-tab=events]'); await clear(pg); await shot(side+'-events')
                await pg.evaluate("n=>{const b=document.querySelector('[data-act=ev-n][data-n=\"'+n+'\"]');if(n==5&&b)b.click()}",len(sys.argv)>1 and 5 or 3); await tap('[data-act=lg-enter]'); await clear(pg); await shot(side+'-match')
                await tap('[data-act=play3d]'); await pg.wait_for_timeout(4000); await pg.set_viewport_size({'width':844,'height':390}); await pg.wait_for_timeout(700); await shot(side+'-3dmenu')
                await pg.evaluate("__arena.start(1)"); await pg.wait_for_timeout(250); await shot(side+'-3d')
                await pg.evaluate("(()=>{const A=__arena;A.G.state='menu';A.H.pitch=0.1;document.querySelector('#msg').classList.remove('on')})()"); await pg.wait_for_timeout(300); await shot(side+'-3dview')
                await pg.goto('http://127.0.0.1:8799/index.html'); await pg.set_viewport_size({'width':390,'height':844}); await pg.wait_for_timeout(700); await clear(pg)
                await tap('[data-tab=events]'); await tap('[data-act=sim]'); await pg.wait_for_timeout(300); await shot(side+'-sim'); await tap('[data-act=skip]'); await pg.wait_for_timeout(300)
                if await pg.query_selector('[data-act=match-close]'): await tap('[data-act=match-close]')
                await clear(pg); await shot(side+'-result'); await tap('[data-act=finish]'); await clear(pg)
                await pg.evaluate("()=>{const b=document.querySelector('[data-act=runweek]');b&&b.click()}"); await clear(pg)
            print('errors',errs); await b.close()
    finally: srv.terminate()
asyncio.run(main())
