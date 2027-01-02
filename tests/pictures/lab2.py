# The Lab's 3D chamber: every station, phone and computer. Less motion is asked for, so each is one settled frame.
import asyncio,subprocess,sys
from playwright.async_api import async_playwright
K='paintball-manager-v1'
async def dismiss(pg):
    for _ in range(8):
        for s in ['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]','[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=pop-ok]']:
            el=await pg.query_selector(s)
            if el and await el.is_visible(): await el.evaluate('e=>e.click()'); await pg.wait_for_timeout(50)
async def main():
    srv=subprocess.Popen(['python3','-m','http.server','8795','--directory','/home/claude/game'],stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); await asyncio.sleep(1)
    try:
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
            for name,w,h in [('phone',390,844),('wide',1440,900)]:
                pg=await b.new_page(viewport={'width':w,'height':h},reduced_motion='reduce'); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200])); pg.on('console',lambda m:errs.append(m.text[:300]) if m.type=='error' and 'ERR_' not in m.text and 'Failed to load' not in m.text else None)
                await pg.goto('http://127.0.0.1:8795/index.html'); await pg.wait_for_timeout(600); await pg.evaluate("window.__team='Eat My Paint'"); await pg.click('[data-act=start]'); await dismiss(pg)
                await pg.evaluate("""K=>{const S=JSON.parse(localStorage.getItem(K));S.week=30;S.day=2;S.cash=180000;S.trophies=[1,1,1,1,1,0];S.unlocked=4;S.hired=Object.assign(S.hired||{},{tech:3});S.staff.tech=3;S.markers[0]=Object.assign(S.markers[0],{model:'m3',barrel:'b3',feeder:'f2',trigger:'t2',tank:'k2'});
                  S.gear={cleats:3,mask:3,deal:{kit:1,shoe:1,mask:1,scope:1},lab:{kit:2,shoe:3,grip:1,mask:1,mark:2},projs:{kit:{f:'pads',d:.3},shoe:{f:'grip',d:.64},mask:{f:'glare',d:.45},scope:{f:'scope',d:.5}}};S.rd=12000;localStorage.setItem(K,JSON.stringify(S));localStorage.setItem('paintball-manager-news','9999')}""",K)
                await pg.reload(); await pg.wait_for_timeout(900); await dismiss(pg); await pg.click('#tabs [data-tab=lab]'); await dismiss(pg)
                for k in (['shoe','mark','mask','scope','kit'] if len(sys.argv)<2 else sys.argv[1:]):
                    await pg.click('[data-act=lab-see][data-k=%s]'%k); await dismiss(pg); await pg.wait_for_timeout(2500)
                    if name=='phone' and k=='shoe': full=await pg.evaluate("document.querySelector('.labpage').scrollHeight"); await pg.screenshot(path='/home/claude/game3d/lab2-phone-top.png'); await pg.evaluate("document.querySelector('#view').scrollTop=9999"); await pg.wait_for_timeout(300); await pg.screenshot(path='/home/claude/game3d/lab2-phone-low.png'); await pg.evaluate("document.querySelector('#view').scrollTop=0"); print('page height',full)
                    await pg.screenshot(path='/home/claude/game3d/lab2-%s-%s.png'%(name,k))
                print(name,'3d',await pg.evaluate("!!document.querySelector('#lab3d canvas:not([data-kit])')"),'sideways',await pg.evaluate("document.querySelector('#view').scrollWidth-document.querySelector('#view').clientWidth"),'errors',errs); await pg.close()
            await b.close()
    finally: srv.terminate()
asyncio.run(main())
