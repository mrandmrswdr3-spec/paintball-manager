# The Lab, phone and computer: a new team, one partner in, and everything running.
import asyncio,subprocess
from playwright.async_api import async_playwright
K='paintball-manager-v1'
async def dismiss(pg):
    for _ in range(8):
        for s in ['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]','[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=pop-ok]']:
            el=await pg.query_selector(s)
            if el and await el.is_visible(): await el.evaluate('e=>e.click()'); await pg.wait_for_timeout(60)
async def main():
    srv=subprocess.Popen(['python3','-m','http.server','8791','--directory','/home/claude/game'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    await asyncio.sleep(1)
    try:
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
            for name,w,h in [('phone',390,844),('small',360,740),('wide',1440,900)]:
                pg=await b.new_page(viewport={'width':w,'height':h}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
                await pg.goto('http://127.0.0.1:8791/index.html'); await pg.wait_for_timeout(500); await pg.click('[data-act=ok-notrack]')
                await pg.fill('#team-name','Eat My Paint'); await pg.click('[data-act=start]'); await dismiss(pg)
                for st in ['new','some','all']:
                    await pg.evaluate("""([K,st])=>{const S=JSON.parse(localStorage.getItem(K));S.week=9;S.day=2;S.cash=60000;
                      if(st=='new'){S.trophies=[0,0,0,0,0,0]}
                      if(st=='some'){S.trophies=[1,1,0,0,0,0];S.gear={cleats:2,mask:1,deal:{kit:1},lab:{kit:1},projs:{kit:{f:'kit',d:.4}}};S.rd=750}
                      if(st=='all'){S.trophies=[1,1,1,1,1,0];S.unlocked=4;S.hired.tech=3;S.staff.tech=3;S.gear={cleats:4,mask:3,deal:{kit:1,shoe:1,mask:1},lab:{kit:2,shoe:3,grip:1,mask:1,mark:2},projs:{kit:{f:'pads',d:.3},shoe:{f:'shoe',d:.65},mark:{f:'mark',d:.1}}};S.rd=5000}
                      localStorage.setItem(K,JSON.stringify(S));localStorage.setItem('paintball-manager-news','9999')}""",[K,st])
                    await pg.reload(); await pg.wait_for_timeout(700); await dismiss(pg)
                    await pg.click('[data-tab=lab]'); await pg.wait_for_timeout(300); await dismiss(pg)
                    over=await pg.evaluate("[document.querySelector('#view').scrollWidth-document.querySelector('#view').clientWidth,...[...document.querySelectorAll('#tabs button')].map(x=>x.scrollWidth-x.clientWidth),document.documentElement.scrollWidth-innerWidth]")
                    full=await pg.evaluate("document.querySelector('.labpage').scrollHeight")
                    await pg.set_viewport_size({'width':w,'height':max(h,full+200)}); await pg.wait_for_timeout(200)
                    await pg.screenshot(path='/home/claude/game3d/lab-%s-%s.png'%(name,st)); await pg.set_viewport_size({'width':w,'height':h})
                    print(name,st,'overflow',over,'height',full)
                await pg.click('[data-tab=shop]'); await dismiss(pg); await pg.click('[data-act=bay-seg][data-k=shoe]'); await pg.wait_for_timeout(1500); await dismiss(pg)
                await pg.screenshot(path='/home/claude/game3d/lab-%s-gear.png'%name,full_page=True)
                await pg.click('[data-tab=fin]'); await dismiss(pg); await pg.screenshot(path='/home/claude/game3d/lab-%s-fin.png'%name)
                print('errors',errs); await pg.close()
            await b.close()
    finally: srv.terminate()
asyncio.run(main())
