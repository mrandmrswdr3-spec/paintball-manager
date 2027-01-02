import asyncio, subprocess, sys, time
from playwright.async_api import async_playwright
ROOT='/home/claude/paintball-manager'; K='paintball-manager-v1'
ARGS=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
async def dismiss(pg):
    await pg.evaluate("(()=>{for(let i=0;i<8;i++)['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]','[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=tut-skip]','[data-act=pop-ok]'].forEach(s=>{const e=document.querySelector(s);if(e)e.click()})})()")
    await pg.wait_for_timeout(120)
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8793','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(0.8)
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS)
            pg=await b.new_page(viewport={'width':1100,'height':700}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
            await pg.goto('http://127.0.0.1:8793/index.html'); await pg.wait_for_timeout(500); await pg.wait_for_timeout(50)
            await pg.evaluate('v=>{window.__team=v}','Step Crew'); await pg.click('[data-act=start]'); await dismiss(pg)
            await pg.evaluate("(K)=>{const S=JSON.parse(localStorage.getItem(K));S.trophies=[1,0,0,0,0,0];S.unlocked=1;S.cash=40000;S.week=3;S.day=2;S.wins=6;localStorage.setItem(K,JSON.stringify(S))}",K)
            await pg.reload(); await pg.wait_for_timeout(700); await dismiss(pg)
            await pg.evaluate("(K)=>{const S=JSON.parse(localStorage.getItem(K));S.week=3;S.day=2;localStorage.setItem(K,JSON.stringify(S))}",K); await pg.reload(); await pg.wait_for_timeout(700); await dismiss(pg)
            await pg.evaluate("document.querySelector('[data-tab=events]').click()"); await pg.wait_for_timeout(300); await dismiss(pg)
            await pg.screenshot(path='/home/claude/game3d/step-events.png', full_page=False)
            await dismiss(pg); await pg.evaluate("document.querySelector('[data-act=step][data-id=town]').click()"); await pg.wait_for_timeout(1500); await dismiss(pg)
            await dismiss(pg); await pg.evaluate("document.querySelector('[data-act=play3d]').click()"); await pg.wait_for_url('**/arena.html?m=1'); await pg.wait_for_timeout(2500)
            print('3D map for the Town Showdown:', await pg.evaluate("__arena.G.map"))
            pack=await pg.evaluate("JSON.parse(localStorage.getItem('paintball-arena-match'))"); print('more rounds flag:', pack.get('more'), '| label', pack.get('label'), '| opp', pack['opp']['name'])
            await pg.evaluate("(mid)=>localStorage.setItem('paintball-arena-result',JSON.stringify({v:1,mid:mid,points:[{w:1,opp:null,outs:[]},{w:1,opp:null,outs:[]}],sa:2,sb:0,done:true}))", pack['mid'])
            await pg.goto('http://127.0.0.1:8793/index.html?next=1'); await pg.wait_for_url('**/arena.html?m=1', timeout=15000); await pg.wait_for_timeout(2500)
            pack2=await pg.evaluate("JSON.parse(localStorage.getItem('paintball-arena-match'))"); S2=await pg.evaluate("(K)=>{const S=JSON.parse(localStorage.getItem(K));return {round:S.tour.round,wins:S.wins,done:S.tour.done}}",K)
            print('after Next match: back in 3D, label', pack2.get('label'), '| opp', pack2['opp']['name'], '| more', pack2.get('more'), '| tour', S2)
            await pg.evaluate("document.querySelector('#menu').style.opacity=0"); await pg.wait_for_timeout(300)
            await pg.screenshot(path='/home/claude/game3d/step-3d.png'); print('errors',errs)
            await b.close()
    finally:
        srv.terminate()
asyncio.run(main())
