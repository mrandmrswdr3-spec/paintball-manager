# Challenge a friend: the button on Events, the set-up screen on a phone, then a match between two windows of one browser.
import asyncio, subprocess, sys, time, re, json
from playwright.async_api import async_playwright
ROOT='/home/claude/paintball-manager'; OUT='/home/claude/game3d/'; U='http://127.0.0.1:8801/'
ARGS=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist','--disable-backgrounding-occluded-windows','--disable-renderer-backgrounding']
async def gate(pg):
    a,b=map(int,re.findall(r'\d+',await pg.inner_text('#sum'))); await pg.fill('#ans',str(a*b)); await pg.click('#yes')
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8801','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(0.8)
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS); errs=[]
            m=await b.new_page(viewport={'width':390,'height':844}); m.on('pageerror',lambda e:errs.append('m '+str(e)[:300]))
            await m.goto(U+'index.html'); await m.evaluate("localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:false}))"); await m.goto(U+'index.html')
            await m.fill('#team-name','Bayou Bandits'); await m.evaluate("document.querySelector('[data-act=start]').click()"); await m.wait_for_timeout(300)
            st=await m.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('paintball-manager-v1'));s.open=0;s.ob=0;s.wins=5;s.trophies=[1,1,0,0,0,0];s.unlocked=2;return JSON.stringify(s)})()")
            await m.add_init_script("if(!sessionStorage.getItem('t')){sessionStorage.setItem('t','1');localStorage.setItem('paintball-manager-v1',%s)}"%json.dumps(st)); await m.goto(U+'index.html'); await m.wait_for_timeout(500)
            for i in range(6): await m.evaluate("['[data-act=ob-skip]','[data-act=tour-skip]','[data-act=toast-ok]','[data-act=tip-ok]','[data-act=news-ok]'].forEach(s=>{const t=document.querySelector(s);if(t&&t.offsetParent)t.click()})")
            await m.evaluate("document.querySelector('[data-tab=events]').click()"); await m.wait_for_timeout(300); print('button on Events:',await m.evaluate("!!document.querySelector('#livecard a')")); await m.evaluate("document.querySelector('#livecard')?.scrollIntoView({block:'center'})"); await m.screenshot(path=OUT+'ch-events.png')
            cx=await b.new_context(viewport={'width':390,'height':844}); A=await cx.new_page(); B=await cx.new_page()
            for n,q in (('a',A),('b',B)): q.on('pageerror',lambda e,n=n:errs.append(n+' '+str(e)[:300]))
            await A.goto(U+'pvp.html?via=local'); await gate(A); await A.screenshot(path=OUT+'ch-door.png'); print('starts on',await A.evaluate("['map','n','g','wx','bo'].map(k=>document.querySelector('#p-'+k).selectedOptions[0].textContent)"))
            await A.select_option('#p-g','vip'); print('President: 1 v 1 off =',await A.evaluate("document.querySelector('#p-n option[value=\"1\"]').disabled")); await A.select_option('#p-g','tdm'); await A.select_option('#p-map','warehouse'); print('Warehouse: weather off =',await A.evaluate("document.querySelector('#p-wx').disabled"))
            await A.select_option('#p-map','west'); await A.select_option('#p-wx','cold'); await A.select_option('#p-n','5'); await A.select_option('#p-bo','5'); await A.screenshot(path=OUT+'ch-door2.png')
            link=await A.input_value('#link'); await A.set_viewport_size({'width':844,'height':390}); await A.click('#open'); await A.wait_for_timeout(2500); await A.screenshot(path=OUT+'ch-wait.png')
            await B.goto(link); await gate(B); await B.screenshot(path=OUT+'ch-join.png'); await B.set_viewport_size({'width':844,'height':390}); await B.click('#in')
            for i in range(40):
                await B.wait_for_timeout(700)
                if await A.evaluate("window.__arena&&__arena.G.state")=='play' and await B.evaluate("window.__arena&&__arena.G.state")=='play': break
            await A.bring_to_front(); await A.wait_for_timeout(1200); await A.screenshot(path=OUT+'ch-a.png'); await B.bring_to_front(); await B.wait_for_timeout(1200); await B.screenshot(path=OUT+'ch-b.png')
            J="(()=>{const a=__arena;return [a.G.state,a.MAPS[a.G.map].name,a.N,a.G.wx,a.G.score]})()"; print('a',await A.evaluate(J),'b',await B.evaluate(J)); print('errors',errs); await b.close()
    finally: srv.terminate()
asyncio.run(main())
