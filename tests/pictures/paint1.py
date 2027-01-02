# Pictures of Paint and Travel on a phone and a computer, then a real 3D match on standard paint: fire, and check the count.
import asyncio, subprocess, sys, time, os
from playwright.async_api import async_playwright
ROOT='/home/claude/paintball-manager'; K='paintball-manager-v1'; OUT='/home/claude/game3d/'
EXE='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None
ARGS=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
async def dismiss(pg):
    await pg.evaluate("(()=>{for(let i=0;i<9;i++)['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]','[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=pop-ok]','[data-act=news-ok]'].forEach(s=>{const e=document.querySelector(s);if(e)e.click()})})()")
    await pg.wait_for_timeout(150)
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8795','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(0.8)
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path=EXE,args=ARGS)
            for nm,vp in [('phone',(390,844)),('wide',(1440,900))]:
                ctx=await b.new_context(viewport={'width':vp[0],'height':vp[1]}); pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
                click=lambda s: pg.evaluate("s=>document.querySelector(s).click()",s)
                await pg.goto('http://127.0.0.1:8795/index.html'); await pg.wait_for_timeout(500); await pg.wait_for_timeout(50)
                await pg.evaluate('v=>{window.__team=v}','Paint Crew'); await pg.click('[data-act=start]'); await dismiss(pg)
                await pg.evaluate("(K)=>{const S=JSON.parse(localStorage.getItem(K));S.trophies=[1,1,1,0,0,0];S.steps={town:1,tri:1,gate:1};S.unlocked=2;S.cash=9000;S.week=9;S.day=2;S.wins=20;localStorage.setItem(K,JSON.stringify(S));localStorage.setItem('paintball-manager-news','999')}",K)
                await pg.reload(); await pg.wait_for_timeout(800); await dismiss(pg)
                await click('[data-tab=shop]'); await dismiss(pg); await click('[data-act=bay-seg][data-k=paint]'); await pg.wait_for_timeout(300); await pg.screenshot(path=OUT+f'paint-{nm}.png')
                await click('[data-tab=events]'); await dismiss(pg); await pg.evaluate("document.querySelector('#travelcard').scrollIntoView({block:'center'})"); await pg.wait_for_timeout(200); await pg.screenshot(path=OUT+f'travel-{nm}.png')
                await click('[data-act=enter][data-i="2"][data-n="3"]'); await dismiss(pg); await pg.screenshot(path=OUT+f'match-{nm}.png')
                print(nm,'sideways', await pg.evaluate("document.documentElement.scrollWidth-innerWidth"),'errors',errs)
            await click('[data-act=play3d]'); await pg.wait_for_url('**/arena.html?m=1'); await pg.wait_for_timeout(2500)
            print('note:', await pg.evaluate("document.querySelector('#m-note').textContent"))
            print('buttons', await pg.evaluate("[...document.querySelectorAll('#menu button')].filter(x=>x.offsetParent).map(x=>x.id||x.textContent).join('|')"), await pg.evaluate("Object.keys(__arena).join()"))
            await pg.evaluate("document.querySelector('#m-go')?document.querySelector('#m-go').click():[...document.querySelectorAll('#menu button')].filter(x=>/play|start|front/i.test(x.textContent))[0].click()")
            await pg.wait_for_timeout(500); await pg.keyboard.down('f'); r=None
            for i in range(200):
                await pg.wait_for_timeout(1000)
                r=await pg.evaluate("JSON.parse(localStorage.getItem('paintball-arena-result')||'null')")
                if r and r['points']: break
            await pg.keyboard.up('f'); print('3D point after',i+1,'s:',[(q['pg'],q['used'],q['w']) for q in (r or {}).get('points',[])],'errors',errs)
            before=(await pg.evaluate("(K)=>JSON.parse(localStorage.getItem(K)).paint",K)); await pg.goto('http://127.0.0.1:8795/index.html'); await pg.wait_for_timeout(1200)
            print('stock',before,'->',await pg.evaluate("(K)=>JSON.parse(localStorage.getItem(K)).paint",K))
            await b.close()
    finally: srv.terminate()
asyncio.run(main())
