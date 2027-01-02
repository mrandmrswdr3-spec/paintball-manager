# The Uniform page: stock, each tab, the back, the offer, selling, the four necks, and three pairs of pants.
import asyncio, subprocess, sys, time, os
from playwright.async_api import async_playwright
ROOT='/home/claude/paintball-manager'; K='paintball-manager-v1'; OUT='/home/claude/game3d/'
EXE='/usr/bin/google-chrome' if os.path.exists('/usr/bin/google-chrome') else None
ARGS=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
async def dismiss(pg):
    await pg.evaluate("(()=>{for(let i=0;i<9;i++)['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]','[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=pop-ok]','[data-act=news-ok]'].forEach(s=>{const e=document.querySelector(s);if(e)e.click()})})()"); await pg.wait_for_timeout(150)
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8799','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(0.8)
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path=EXE,args=ARGS)
            for nm,vp in [('phone',(390,844)),('wide',(1440,900))]:
                pg=await (await b.new_context(viewport={'width':vp[0],'height':vp[1]})).new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:300])); pg.on('console',lambda m:errs.append(m.text[:200]) if m.type in('error','warning') and 'GPU' not in m.text and 'ERR_' not in m.text else None)
                async def shop(js):
                    await pg.evaluate("([K,js])=>{const S=JSON.parse(localStorage.getItem(K));eval(js);localStorage.setItem(K,JSON.stringify(S));localStorage.setItem('paintball-manager-news','999')}",[K,js])
                    await pg.reload(); await pg.wait_for_timeout(700); await dismiss(pg); await pg.evaluate("document.querySelector('[data-tab=shop]').click()"); await dismiss(pg); await pg.evaluate("document.querySelector('[data-act=bay-seg][data-k=kit]').click()"); await dismiss(pg)
                async def shot(n):
                    await pg.wait_for_timeout(1400); await pg.screenshot(path=OUT+f'uni-{n}-{nm}.png')
                    print(nm,n,'3D',await pg.evaluate("!!document.querySelector('.mk3d.on3d')"),'sideways',await pg.evaluate("document.documentElement.scrollWidth-innerWidth"))
                click=lambda s: pg.evaluate("s=>document.querySelector(s).click()",s)
                await pg.goto('http://127.0.0.1:8799/index.html'); await pg.wait_for_timeout(500); await pg.wait_for_timeout(50)
                await pg.evaluate('v=>{window.__team=v}','Splat Crew'); await pg.click('[data-act=start]'); await dismiss(pg)
                await shop("S.trophies=[1,1,1,1,0,0];S.steps={town:1,tri:1,gate:1,border:1};S.cash=30000;S.week=9;S.day=2;S.wins=20;S.gear={cleats:1,mask:0}"); await shot('stock')
                await pg.evaluate("document.querySelector('#kitdeal')&&document.querySelector('#kitdeal').scrollIntoView({block:'center'})"); await shot('offer')
                await shop("S.fans=2400;S.merch=2;S.players.forEach((p,i)=>p.soc=i*900);S.gear={cleats:3,mask:3,jersey:2,pants:2,pads:2,deal:{kit:1},lab:{kit:2,pads:1},sig:{kit:S.players[2].id}};S.kit={name:'Splat Home',pat:'splat',c2:'#14171a',st:0}"); await shot('jersey')
                for k in ['pants','pads','look']: await click(f'[data-act=kit-slot][data-k={k}]'); await shot(k)
                await click('[data-act=kit-turn][data-i="1"]'); await shot('back')
                await pg.evaluate("document.querySelector('#kitsell').scrollIntoView({block:'center'})"); await shot('sell')
                if nm=='wide':
                    for i,(c,c2,pat) in enumerate([('#2f7fe0','#ffffff','solid'),('#14171a','#e7c14b','chevron'),('#1f9d62','#14171a','halves'),('#f08a24','#ffffff','stripes')]):
                        await shop(f"S.color='{c}';S.gear.jersey={i};S.gear.pants={i};S.gear.pads={i};S.kit={{pat:'{pat}',c2:'{c2}',c3:'{['#2b3036','#14171a','#9aa3ab','#2f7fe0'][i]}',st:{i}}}"); await click('[data-act=kit-turn][data-i="0"]'); await pg.wait_for_timeout(1500); await (await pg.query_selector('#mk3d')).screenshot(path=OUT+f'uni-neck{i}.png')
                        await click('[data-act=kit-slot][data-k=pants]'); await pg.wait_for_timeout(200); await click('[data-act=kit-turn][data-i="0"]'); await pg.wait_for_timeout(1200); await (await pg.query_selector('#mk3d')).screenshot(path=OUT+f'uni-pants{i}.png')
                print(nm,'errors',errs[:5])
            await b.close()
    finally: srv.terminate()
asyncio.run(main())
