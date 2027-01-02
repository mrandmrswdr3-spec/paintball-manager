# The Team page on a Wednesday, on a Saturday and at a tournament: the list must look the same. Phone size.
import asyncio, subprocess, sys, time, json
from playwright.async_api import async_playwright
ROOT='/home/claude/paintball-manager'; OUT='/home/claude/game3d/'; U='http://127.0.0.1:8803/index.html'
TIPS="()=>{for(let i=0;i<10;i++)['[data-act=ob-skip]','[data-act=tour-skip]','[data-act=toast-ok]','[data-act=tip-ok]','[data-act=news-ok]','[data-act=pop-ok]'].forEach(s=>{const t=document.querySelector(s);if(t&&t.offsetParent)t.click()})}"
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8803','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(0.8)
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); errs=[]; rows=[]
            m=await b.new_page(viewport={'width':390,'height':844}); m.on('pageerror',lambda e:errs.append(str(e)[:300]))
            await m.goto(U); await m.evaluate("localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:false}))"); await m.goto(U)
            await m.evaluate('v=>{window.__team=v}','Bayou Bandits'); await m.evaluate("document.querySelector('[data-act=start]').click()"); await m.evaluate(TIPS); await m.wait_for_timeout(300)
            st=json.loads(await m.evaluate("localStorage.getItem('paintball-manager-v1')")); st.update(open=0,ob=0,wins=30,trophies=[2,1,1,0,0,0],unlocked=3,cash=60000,week=5,tut=True); st['staff']['coach']=2
            base=st['players'][0]; names=['Jackson Vance','Theo Park','Rosa Delgado','Gus Abara']
            for i,n in enumerate(names): st['players'].append({**json.loads(json.dumps(base)),'id':300+i,'name':n,'pref':'FMBM'[i],'spd':50+i*7,'acc':61-i*3,'sta':48+i*9})
            n=0
            for name,day in (('wed',3),('sat',6),('tour',2)):
                st['day']=day; n+=1; cx=await b.new_context(viewport={'width':390,'height':844}); q=await cx.new_page(); q.on('pageerror',lambda e:errs.append(str(e)[:300]))
                await q.goto(U); await q.evaluate("s=>{localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:false}));localStorage.setItem('paintball-manager-v1',s)}",json.dumps(st)); await q.goto(U); await q.wait_for_timeout(400); await q.evaluate(TIPS)
                if name=='tour': await q.evaluate("document.querySelector('[data-tab=events]').click()"); await q.evaluate(TIPS); await q.evaluate("document.querySelector('[data-act=enter]:not([disabled])').click()"); await q.evaluate(TIPS)
                await q.evaluate("document.querySelector('[data-tab=team]').click()"); await q.evaluate(TIPS); await q.wait_for_timeout(200); await q.evaluate("document.querySelector('#view').scrollTop=0"); await q.screenshot(path=OUT+f'tl-{name}.png')
                rows.append(await q.evaluate("[...document.querySelectorAll('.trow')].map(r=>{const b=r.getBoundingClientRect();return [Math.round(b.top),Math.round(b.height)]}).join()"))
            print('same places every day:',len(set(rows))==1,rows); print('errors',errs); await b.close()
    finally: srv.terminate()
asyncio.run(main())
