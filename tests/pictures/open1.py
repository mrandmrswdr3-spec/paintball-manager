import asyncio, subprocess, sys, time
from playwright.async_api import async_playwright
ROOT='/home/claude/paintball-manager'
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8795','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(0.8)
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
            pg=await b.new_page(viewport={'width':390,'height':844}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
            await pg.goto('http://127.0.0.1:8795/index.html'); await pg.wait_for_timeout(500); await pg.wait_for_timeout(50)
            await pg.evaluate('v=>{window.__team=v}','Fresh Paint'); await pg.click('[data-act=start]'); await pg.wait_for_timeout(400)
            seen=[]
            for i in range(40):
                acts=await pg.evaluate("[...document.querySelectorAll('#app [data-act]')].filter(e=>e.offsetParent!==null&&!e.disabled).map(e=>e.dataset.act)")
                pick=next((a for a in ['ob-skip','ob-pick','tour-next','tour-skip','tip-ok','pop-ok','toast-ok','news-ok'] if a in acts),None)
                if not pick: break
                seen.append(pick); await pg.evaluate("(a)=>{const e=[...document.querySelectorAll('#app [data-act=\"'+a+'\"]')].find(e=>e.offsetParent!==null&&!e.disabled);e.click()}",pick); await pg.wait_for_timeout(150)
            print('first-run buttons pressed:',seen)
            await pg.screenshot(path='/home/claude/game3d/open-hq.png')
            for tab in ['events','shop','team']:
                await pg.evaluate("(t)=>document.querySelector('[data-tab='+t+']').click()",tab); await pg.wait_for_timeout(300)
                await pg.evaluate("(()=>{for(let i=0;i<5;i++)['[data-act=tip-ok]','[data-act=pop-ok]'].forEach(s=>{const e=document.querySelector(s);if(e)e.click()})})()"); await pg.wait_for_timeout(200)
                await pg.screenshot(path='/home/claude/game3d/open-%s.png'%tab)
            print('state', await pg.evaluate("(()=>{const S=JSON.parse(localStorage.getItem('paintball-manager-v1'));return JSON.stringify({open:S.open,wins:S.wins,day:S.day,week:S.week,ob:S.ob||null})})()"), 'errors', errs)
            await b.close()
    finally:
        srv.terminate()
asyncio.run(main())
