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
            await m.evaluate("()=>{const b=document.querySelector('[data-act=start]');if(b){window.__team='Bayou Bandits';b.click()}}"); await m.wait_for_timeout(500)
            st=json.loads(await m.evaluate("localStorage.getItem('paintball-manager-v1')")); st.update(open=0,ob=0,wins=30,trophies=[2,1,1,0,0,0],unlocked=3,cash=60000,week=5,tut=True); st['staff']['coach']=2
            base=st['players'][0]; names=['Jackson Vance','Theo Park','Rosa Delgado','Gus Abara']
            for i,n in enumerate(names): st['players'].append({**json.loads(json.dumps(base)),'id':300+i,'name':n,'pref':'FMBM'[i],'spd':50+i*7,'acc':61-i*3,'sta':48+i*9})
            for i,z in enumerate(['Skye Zhang','Finn Abara','Ivy Maddox','Cy Stone','Vee Whitlock']): st['players'].append({**json.loads(json.dumps(base)),'id':400+i,'name':z,'pref':'FMB'[i%3],'spd':60+i*5,'acc':61,'sta':58})
            for p in st['players']: p['health']=100; p['spd']=p['acc']=p['sta']=97; p['pot']={'spd':99,'acc':99,'sta':99}; p['acc']=70+p['id']%9*3
            st['unlocked']=5; st['trophies']=[3,3,3,2,2,2]; st['day']=3; st['cash']=9e6
            st['players'][3]['spd']=61
            for p in st['players']: p['acc']=70+p['id']%9*3
            st['hired']=dict(st.get('hired') or {},scout=3,coach=2,mgr=2,pit=1); st['staff'].update(scout=3,coach=2,mgr=2,pit=1); st['lim']=1
            for w in (390,1440):
                cx=await b.new_context(viewport={'width':w,'height':844},device_scale_factor=2 if w<900 else 1); q=await cx.new_page(); q.on('pageerror',lambda e:errs.append(str(e)[:300]))
                await q.goto(U); await q.evaluate("s=>{localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:false}));localStorage.setItem('paintball-manager-v1',s)}",json.dumps(st)); await q.goto(U); await q.wait_for_timeout(600); await q.evaluate(TIPS)
                async def tab(k):
                    await q.evaluate("document.querySelector('[data-tab=team]').click()"); await q.wait_for_timeout(200); await q.evaluate(TIPS)
                    await q.evaluate("k=>document.querySelector('[data-act=team-tab][data-k='+k+']').click()",k); await q.wait_for_timeout(300); await q.evaluate(TIPS); await q.wait_for_timeout(200)
                await q.evaluate("document.querySelector('[data-tab=team]').click()"); await q.wait_for_timeout(300); await q.evaluate(TIPS); await q.evaluate("document.querySelector('.tallrow').scrollIntoView()"); await q.screenshot(path=OUT+f'p_team{w}.png')
                for k in ('recruits','staff','sponsors','careers'):
                    await tab(k); print(w,k,'open',await q.evaluate("document.querySelectorAll('details.agent[open]').length")); await q.screenshot(path=OUT+f'p_{k}{w}.png')
                    if k=='recruits': print(await q.evaluate("[...document.querySelectorAll('.rsay')].map(e=>e.textContent)"))
                    if k in('staff','sponsors'): print(await q.evaluate("document.querySelector('#view').innerText.slice(0,1800)"))
                print(await q.evaluate('''()=>{const out=[],top=id=>Math.round(document.getElementById(id).getBoundingClientRect().top),ids=[...document.querySelectorAll('[id^=car-]')].map(e=>e.id),tap=(id,a)=>{const y=top(id);document.querySelector('#'+id+' [data-act='+a+']').click();['[data-act=pop-ok]','[data-act=tip-ok]'].forEach(s=>{const t=document.querySelector(s);if(t&&t.offsetParent)t.click()});out.push(a+' moved '+(top(id)-y))};
 document.getElementById(ids[3]).scrollIntoView();tap(ids[3],'career-open');document.getElementById(ids[6]).scrollIntoView();tap(ids[6],'career-open');tap(ids[6],'career-promo');tap(ids[6],'career-field');document.getElementById(ids[5]).scrollIntoView();tap(ids[5],'career-open');
 const now=[...document.querySelectorAll('[id^=car-]')].map(e=>e.id);return [out,now.join()===ids.join()]}''')); await q.wait_for_timeout(200); await q.screenshot(path=OUT+f'p_caropen{w}.png')
            print('errors',errs); await b.close()
    finally: srv.terminate()
asyncio.run(main())
