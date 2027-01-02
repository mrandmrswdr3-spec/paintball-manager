# The Masks page: stock, the offer, each tab, the look, selling, and the four shapes, on a phone and a computer.
import asyncio, subprocess, sys, time, os
from playwright.async_api import async_playwright
ROOT='/home/claude/paintball-manager'; K='paintball-manager-v1'; OUT='/home/claude/game3d/'
EXE='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None
ARGS=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
async def dismiss(pg):
    await pg.evaluate("(()=>{for(let i=0;i<9;i++)['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]','[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=pop-ok]','[data-act=news-ok]'].forEach(s=>{const e=document.querySelector(s);if(e)e.click()})})()"); await pg.wait_for_timeout(150)
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8798','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(0.8)
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path=EXE,args=ARGS)
            for nm,vp in [('phone',(390,844)),('wide',(1440,900))]:
                pg=await (await b.new_context(viewport={'width':vp[0],'height':vp[1]})).new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:300])); pg.on('console',lambda m:errs.append(m.text[:200]) if m.type in('error','warning') and 'GPU' not in m.text and 'ERR_' not in m.text else None)
                async def shop(js):
                    await pg.evaluate("([K,js])=>{const S=JSON.parse(localStorage.getItem(K));eval(js);localStorage.setItem(K,JSON.stringify(S));localStorage.setItem('paintball-manager-news','999')}",[K,js])
                    await pg.reload(); await pg.wait_for_timeout(700); await dismiss(pg); await pg.evaluate("document.querySelector('[data-tab=shop]').click()"); await dismiss(pg); await pg.evaluate("document.querySelector('[data-act=bay-seg][data-k=mask]').click()"); await dismiss(pg)
                async def shot(n):
                    await pg.wait_for_timeout(1400); await pg.screenshot(path=OUT+f'mask-{n}-{nm}.png')
                    print(nm,n,'3D',await pg.evaluate("!!document.querySelector('.mk3d.on3d')"),'sideways',await pg.evaluate("document.documentElement.scrollWidth-innerWidth"))
                click=lambda s: pg.evaluate("s=>document.querySelector(s).click()",s)
                await pg.goto('http://127.0.0.1:8798/index.html'); await pg.wait_for_timeout(500); await pg.wait_for_timeout(50)
                await pg.evaluate('v=>{window.__team=v}','Splat Crew'); await pg.click('[data-act=start]'); await dismiss(pg)
                await shop("S.trophies=[1,1,1,1,0,0];S.steps={town:1,tri:1,gate:1,border:1};S.cash=30000;S.week=9;S.day=2;S.wins=20;S.gear={cleats:1,mask:0}"); await shot('stock')
                await pg.evaluate("document.querySelector('#maskdeal')&&document.querySelector('#maskdeal').scrollIntoView({block:'center'})"); await shot('offer')
                await shop("S.fans=2400;S.merch=2;S.players.forEach((p,i)=>p.soc=i*900);S.gear={cleats:3,mask:3,glare:2,fog:2,air:2,deal:{mask:1},lab:{mask:1,air:1},sig:{mask:S.players[2].id}};S.kit={lens:1,mask:{name:'Splat Shield',st:0,c1:'#ffffff',c2:'#e2265b'}}"); await shot('weight')
                for k in ['glare','fog','air','look']: await click(f'[data-act=mask-slot][data-k={k}]'); await shot(k)
                await pg.evaluate("document.querySelector('#masksell').scrollIntoView({block:'center'})"); await shot('sell')
                if nm=='wide':
                    for i,(c1,c2,ln) in enumerate([('#14171a','#e7c14b',0),('#2f7fe0','#ffffff',4),('#e2265b','#14171a',2),('#1f9d62','#f08a24',3)]):
                        await shop(f"S.gear.mask={i+1};S.gear.glare={i};S.gear.fog={i};S.gear.air={i};S.kit={{lens:{ln},mask:{{name:'M{i}',st:{[0,1,2,3][i]},c1:'{c1}',c2:'{c2}'}}}}"); await pg.wait_for_timeout(1500); await (await pg.query_selector('#mk3d')).screenshot(path=OUT+f'mask-shape{i}.png')
                print(nm,'errors',errs[:5])
            await b.close()
    finally: srv.terminate()
asyncio.run(main())
