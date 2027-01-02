# The Team page on a Wednesday, on a Saturday and at a tournament: the list must look the same. Phone size.
import asyncio, subprocess, sys, time, json
from playwright.async_api import async_playwright
ROOT='/home/claude/paintball-manager'; OUT='/home/claude/game3d/'; U='http://127.0.0.1:8812/index.html'
TIPS="()=>{for(let i=0;i<10;i++)['[data-act=ob-skip]','[data-act=tour-skip]','[data-act=toast-ok]','[data-act=tip-ok]','[data-act=news-ok]','[data-act=pop-ok]'].forEach(s=>{const t=document.querySelector(s);if(t&&t.offsetParent)t.click()})}"
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8812','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(0.8)
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); errs=[]; rows=[]
            m=await b.new_page(viewport={'width':390,'height':844}); m.on('pageerror',lambda e:errs.append(str(e)[:300]))
            await m.goto(U); await m.evaluate("localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:false}))"); await m.goto(U)
            await m.evaluate('v=>{window.__team=v}','Bayou Bandits'); await m.evaluate("document.querySelector('[data-act=start]').click()"); await m.evaluate(TIPS); await m.wait_for_timeout(300)
            st=json.loads(await m.evaluate("localStorage.getItem('paintball-manager-v1')")); st.update(open=0,ob=0,wins=30,trophies=[2,1,1,0,0,0],unlocked=3,cash=60000,week=5,tut=True); st['staff']['coach']=2
            base=st['players'][0]; names=['Jackson Vance','Theo Park','Rosa Delgado','Gus Abara']
            for i,n in enumerate(names): st['players'].append({**json.loads(json.dumps(base)),'id':300+i,'name':n,'pref':'FMBM'[i],'spd':50+i*7,'acc':61-i*3,'sta':48+i*9})
            for i,z in enumerate(['Skye Zhang','Finn Abara','Ivy Maddox','Cy Stone','Vee Whitlock']): st['players'].append({**json.loads(json.dumps(base)),'id':400+i,'name':z,'pref':'FMB'[i%3],'spd':60+i*5,'acc':61,'sta':58})
            st['gear']['jersey']=2; st['day']=3; n=0
            for nm,w,h in (('ph',390,844),('pc',1440,900)):
                cx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2 if nm=='ph' else 1); q=await cx.new_page(); q.on('pageerror',lambda e:errs.append(str(e)[:300])); q.on('console',lambda m:errs.append(m.text[:200]) if m.type=='error' and '403' not in m.text and 'ERR_' not in m.text else None)
                await q.goto(U); await q.evaluate("s=>{localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:false}));localStorage.setItem('paintball-manager-v1',s)}",json.dumps(st)); await q.goto(U); await q.wait_for_timeout(500); await q.evaluate(TIPS)
                await q.evaluate("document.querySelector('[data-tab=team]').click()"); await q.evaluate(TIPS); await q.wait_for_timeout(300); await q.evaluate(TIPS)
                await q.wait_for_function("!document.querySelector('[data-fig]')&&document.querySelectorAll('img.fig3').length>5",timeout=60000)
                for k in (3,10):
                    await q.evaluate("k=>{const b=document.querySelector('.sqseg:not(.onlist) [data-n=\"'+k+'\"]');if(b)b.click();document.querySelector('.sqfield').scrollIntoView({block:'start'});document.querySelector('#view').scrollTop-=10}",k); await q.wait_for_timeout(2500); await q.screenshot(path=OUT+f'tf-{nm}{k}.png')
                
                if nm=='ph':
                    for lv,se,k in ((1,1,5),(2,2,7),(3,3,10),(3,3,3)):
                        await q.evaluate("([lv,se,k])=>{const K='paintball-manager-v1',S=JSON.parse(localStorage.getItem(K));S.cx=S.cx||{};S.cx.lv=Object.assign({},S.cx.lv,{field:lv,stands:se});S.color='#5a8a26';localStorage.setItem(K,JSON.stringify(S))}",[lv,se,k]); await q.reload(); await q.wait_for_timeout(600); await q.evaluate(TIPS); await q.evaluate("document.querySelector('[data-tab=team]').click()"); await q.evaluate(TIPS)
                        await q.evaluate("k=>{const b=document.querySelector('.sqseg:not(.onlist) [data-n=\"'+k+'\"]');if(b)b.click();document.querySelector('.sqfield').scrollIntoView({block:'start'});document.querySelector('#view').scrollTop-=10}",k); await q.wait_for_timeout(6000); await q.screenshot(path=OUT+f'tf-lv{lv}{k}.png')
                print(nm,'pictures',await q.evaluate("document.querySelectorAll('img.fig3').length"),'left',await q.evaluate("document.querySelectorAll('[data-fig]').length"))
                await q.evaluate("document.querySelector('.sqfield .sqp').click();document.querySelector('.sqbar [data-act=open-player]').click()"); await q.evaluate(TIPS); await q.wait_for_timeout(700); await q.evaluate("document.querySelector('#view').scrollTop=0"); await q.screenshot(path=OUT+f'tf-{nm}c.png')
            print('errors',errs); await b.close()
    finally: srv.terminate()
asyncio.run(main())
