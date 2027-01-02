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
            for w in (320,360,390,430,1440):
                cx=await b.new_context(viewport={'width':w,'height':844},device_scale_factor=2 if w<900 else 1); q=await cx.new_page(); q.on('pageerror',lambda e:errs.append(str(e)[:300]))
                await q.goto(U); await q.evaluate("s=>{localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:false}));localStorage.setItem('paintball-manager-v1',s)}",json.dumps(st)); await q.goto(U); await q.wait_for_timeout(600); await q.evaluate(TIPS); await q.wait_for_selector('[data-tab=team]',state='attached',timeout=8000); await q.evaluate("document.querySelector('[data-tab=team]').click()"); await q.wait_for_timeout(300); await q.evaluate(TIPS)
                print(w,await q.evaluate('''()=>{const W=[...document.querySelectorAll('.tcell[data-j=work]')],room=()=>{const r=document.createRange(),e=W[0];r.selectNodeContents(e.firstChild);return Math.round(10*(e.getBoundingClientRect().width-5-r.getBoundingClientRect().width))/10};const o={real:W[0].textContent,box:W[0].offsetWidth,spare:room()};const s=W[0].querySelector('.fit'),keep=[s.textContent,s.getAttribute('style')];for(const t of ['$19','$7,000','$9,999','$12.3k','$123.4k','$12,345,678']){s.textContent=t;s.style.setProperty('--c',[...t].reduce((a,c)=>a+(/[,.]/.test(c)?.5:1),0));o[t]=Math.round(parseFloat(getComputedStyle(s).fontSize))+'px spare '+room()}s.textContent=keep[0];s.setAttribute('style',keep[1]);o.cut_names=[...document.querySelectorAll('.tname .nm span,.tname small')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.textContent);return o}'''))
                await q.evaluate("document.querySelectorAll('.tcell[data-j=work] .fit').forEach((s,i)=>{s.textContent=['$7,214','$12.3k','$123.4k'][i%3];s.style.setProperty('--c',[5.5,5.5,6.5][i%3])})"); print('   cut stats',await q.evaluate("[...document.querySelectorAll('.tcell')].filter(e=>e.scrollWidth>e.clientWidth+1).length"))
                await q.evaluate("document.querySelector('.tallrow').scrollIntoView()"); await q.wait_for_timeout(200); await q.screenshot(path=OUT+f'pay{w}.png')
            print('errors',errs); await b.close()
    finally: srv.terminate()
asyncio.run(main())
