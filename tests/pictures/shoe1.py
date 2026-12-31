# Pictures of the Shoes page: off the shelf, the offer, signed, each tab, and the four cuts, on a phone and a computer.
import asyncio, subprocess, sys, time, os
from playwright.async_api import async_playwright
ROOT='/home/claude/paintball-manager'; K='paintball-manager-v1'; OUT='/home/claude/game3d/'
EXE='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None
ARGS=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
async def dismiss(pg):
    await pg.evaluate("(()=>{for(let i=0;i<9;i++)['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]','[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=pop-ok]','[data-act=news-ok]'].forEach(s=>{const e=document.querySelector(s);if(e)e.click()})})()")
    await pg.wait_for_timeout(150)
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8796','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(0.8)
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path=EXE,args=ARGS)
            for nm,vp in [('phone',(390,844)),('wide',(1440,900))]:
                ctx=await b.new_context(viewport={'width':vp[0],'height':vp[1]}); pg=await ctx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:300])); pg.on('console',lambda m:errs.append(m.text[:200]) if m.type=='error' else None)
                async def shop(js):
                    await pg.evaluate("([K,js])=>{const S=JSON.parse(localStorage.getItem(K));eval(js);localStorage.setItem(K,JSON.stringify(S));localStorage.setItem('paintball-manager-news','999')}",[K,js])
                    await pg.reload(); await pg.wait_for_timeout(700); await dismiss(pg); await pg.evaluate("document.querySelector('[data-tab=shop]').click()"); await dismiss(pg); await pg.evaluate("document.querySelector('[data-act=bay-seg][data-k=gear]').click()"); await dismiss(pg); await pg.evaluate("document.querySelector('[data-act=gear-seg][data-k=shoe]').click()"); await dismiss(pg)
                async def shot(n,full=False):
                    await pg.evaluate("()=>{const v=document.querySelector('#view');v.scrollTop=0}"); await pg.wait_for_timeout(1500); await pg.screenshot(path=OUT+f'shoe-{n}-{nm}.png',full_page=full); print(nm,n,'3D',await pg.evaluate("!!document.querySelector('.mk3d.on3d')"),'sideways',await pg.evaluate("document.documentElement.scrollWidth-innerWidth"))
                click=lambda s: pg.evaluate("s=>document.querySelector(s).click()",s)
                await pg.goto('http://127.0.0.1:8796/index.html'); await pg.wait_for_timeout(500); await pg.click('[data-act=ok-notrack]')
                await pg.fill('#team-name','Splat Crew'); await pg.click('[data-act=start]'); await dismiss(pg)
                await shop("S.trophies=[1,1,0,0,0,0];S.steps={town:1,tri:1};S.unlocked=2;S.cash=9000;S.week=9;S.day=2;S.wins=20;S.gear={cleats:1,mask:0}"); await shot('shelf')
                await shop("S.trophies=[1,1,1,0,0,0];S.steps={town:1,tri:1,gate:1}"); await pg.evaluate("document.querySelector('#shoedeal')&&document.querySelector('#shoedeal').scrollIntoView({block:'center'})"); await pg.screenshot(path=OUT+f'shoe-offer-{nm}.png')
                await click('[data-act=shoe-sign]'); await pg.wait_for_timeout(300); await pg.screenshot(path=OUT+f'shoe-signed-{nm}.png'); await dismiss(pg)
                await shop("S.fans=2400;S.merch=2;S.cash=30000;S.players.forEach((p,i)=>p.soc=i*900);S.gear={cleats:3,mask:0,grip:2,sup:2,deal:{shoe:1},lab:{shoe:1,grip:1}};S.kit={shoe:{name:'Splat One',st:1,c1:'#ffffff',c2:'#e2265b',lace:1,c3:'#14171a'}}"); await shot('sole')
                await click('[data-act=shoe-slot][data-k=grip]'); await shot('grip'); await click('[data-act=shoe-slot][data-k=sup]'); await shot('sup'); await click('[data-act=shoe-slot][data-k=look]'); await shot('look')
                await pg.evaluate("document.querySelector('#shoesell').scrollIntoView({block:'center'})"); await pg.wait_for_timeout(200); await pg.screenshot(path=OUT+f'shoe-sell-{nm}.png')
                if nm=='wide':
                    for i,(c1,c2,la) in enumerate([('#14171a','#e7c14b',0),('#2f7fe0','#ffffff',1),('#e2265b','#14171a',2),('#1f9d62','#f08a24',3)]):
                        await shop(f"S.gear.sole=0;S.gear.cleats={i+1};S.gear.grip={i};S.gear.sup={i};S.kit={{shoe:{{name:'Cut {i}',st:{i},c1:'{c1}',c2:'{c2}',lace:{la},c3:'#ffffff'}}}}"); await pg.wait_for_timeout(1500); await (await pg.query_selector('#mk3d')).screenshot(path=OUT+f'shoe-cut{i}.png')
                print(nm,'errors',errs)
            await b.close()
    finally: srv.terminate()
asyncio.run(main())
