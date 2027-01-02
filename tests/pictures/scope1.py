# The scope in both rooms: padlocked as released, then switched on for a look.
import asyncio,subprocess,json
from playwright.async_api import async_playwright
K='paintball-manager-v1'
async def dismiss(pg):
    for _ in range(8):
        for s in ['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]','[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=pop-ok]']:
            el=await pg.query_selector(s)
            if el and await el.is_visible(): await el.evaluate('e=>e.click()'); await pg.wait_for_timeout(50)
async def main():
    srv=subprocess.Popen(['python3','-m','http.server','8792','--directory','/home/claude/game'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); await asyncio.sleep(1)
    try:
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
            pg=await b.new_page(viewport={'width':360,'height':1000}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
            await pg.goto('http://127.0.0.1:8792/index.html'); await pg.wait_for_timeout(500); await pg.click('[data-act=ok-notrack]'); await pg.fill('#team-name','Eat My Paint'); await pg.click('[data-act=start]'); await dismiss(pg)
            await pg.evaluate("""K=>{const S=JSON.parse(localStorage.getItem(K));S.week=9;S.day=2;S.cash=60000;S.trophies=[1,1,1,1,1,0];S.unlocked=4;S.gear={cleats:4,mask:3,deal:{kit:1,shoe:1,mask:1},lab:{mark:2},projs:{}};S.rd=5000;S.markers[0]=Object.assign(S.markers[0],{model:'m2',barrel:'b2',feeder:'f2',trigger:'t2',tank:'k2'});localStorage.setItem(K,JSON.stringify(S));localStorage.setItem('paintball-manager-news','9999')}""",K)
            await pg.reload(); await pg.wait_for_timeout(600); await dismiss(pg)
            async def gear(n):
                await pg.click('[data-tab=shop]'); await dismiss(pg); await pg.evaluate("[...document.querySelectorAll('.gearseg [data-act=bay-seg]')].find(x=>x.dataset.k==='').click()"); await dismiss(pg); await pg.wait_for_timeout(3000); await pg.screenshot(path='/home/claude/game3d/scope-%s.png'%n)
            await gear('off'); print('over',await pg.evaluate("[...document.querySelectorAll('.seg button')].map(x=>x.scrollWidth-x.clientWidth)"))
            await pg.click('[data-tab=lab]'); await dismiss(pg); await pg.evaluate("document.querySelector('#lab-mark').scrollIntoView({block:'end'})"); await pg.wait_for_timeout(200); await pg.screenshot(path='/home/claude/game3d/scope-lab.png')
            await pg.evaluate("PB.setScope(true)")
            for s in ['s1','s2','s3']:
                await pg.click('[data-tab=shop]'); await pg.click('[data-act=mk-slot][data-k=scope]'); await pg.click('[data-act=mk-fit][data-part=%s]'%s); await dismiss(pg); await pg.wait_for_timeout(2500); await pg.screenshot(path='/home/claude/game3d/scope-%s.png'%s)
            print('errors',errs); await b.close()
    finally: srv.terminate()
asyncio.run(main())
