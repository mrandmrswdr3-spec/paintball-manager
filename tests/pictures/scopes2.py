# Every scope in a real match (from a match pack), and the Gear room page that sells them. Usage: python3 scopes2.py
import asyncio, subprocess, sys, time, json
from playwright.async_api import async_playwright
ROOT='/home/claude/paintball-manager'; OUT='/home/claude/game3d/'; K='paintball-manager-v1'
ARGS=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
SC={'none':0,'dot':dict(z=1.25,lift=1.6,hot=0,q=0),'two':dict(z=2,lift=1,hot=0,q=0),'four':dict(z=4,lift=.7,hot=0,q=0),'fourlab':dict(z=4,lift=.7,hot=0,q=.8),'hot':dict(z=2,lift=.9,hot=1,q=.4),'hotopen':dict(z=2,lift=.9,hot=1,q=.8),'fouropen':dict(z=4,lift=.7,hot=0,q=.8)}
PLACE="""(d)=>{const A=__arena,H=A.H,n=A.N;A.COL.length=0;clearInterval(window.q);H.x=0;H.z=A.L/2-2;H.yaw=0;H.pitch=Math.atan2(1.15-1.6,d);window.q=setInterval(()=>{H.alive=true;A.X.ps.forEach((p,i)=>{if(i===A.G.slot)return;const f=A.F[i],en=i>=n,k=en?i-n:i;p.alive=true;f.g.visible=true;f.dead=false;f.fall=0;f.px=f.cx=f.x=(k-1)*1.6+(en?0:3);f.pz=f.cz=f.z=H.z-d-(en?0:-6);f.moving=false;f.dieAt=0});A.G.acc=-1e9;A.G.state='play'},1)}"""
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8789','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(.8)
    try:
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS)
            for nm,sc in SC.items():
                pg=await (await b.new_context(viewport={'width':1100,'height':620})).new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:250]))
                st=dict(spd=60,acc=60,sta=60,rof=1,run=.3,fp=0); mine=[dict(n='Me%d'%i,st=st,air=.6,gun=2,num=7+i,ln='Hale',scope=sc) for i in range(3)]
                pack=dict(v=1,ret=list(SC).index(nm)%6,mid='t'+nm,team='Splat Crew',color='#e0245e',them='#2f7fe0',mute=True,plan='hold',sa=0,sb=0,k=0,need=2,more=False,label='Test',mine=mine,opp=dict(name='Rivals',rating=50,style='hold',plan=None,last=None,players=[dict(n='Foe%d'%i,st=st) for i in range(3)],st=[st]*3,sp=[st]*3),opts=dict(field=dict(name='x',len=1,wid=1,cover=1,gaps=1,snake=1,theme=0,seed=0,extra=[],wx='clear')))
                await pg.goto('http://127.0.0.1:8789/LICENSE-none'); await pg.evaluate("p=>{['localStorage','sessionStorage'].forEach(s=>window[s].setItem('paintball-arena-match',JSON.stringify(p)))}",pack)
                await pg.goto('http://127.0.0.1:8789/arena.html?m=1&check=1'); await pg.wait_for_timeout(1800)
                await pg.evaluate("()=>__arena.start(0)"); await pg.wait_for_timeout(5000); await pg.evaluate(PLACE.replace('H.x=0;','H.x=5;').replace('(k-1)*1.6','5+(k-1)*1.3') if 'open' in nm else PLACE,20); await pg.wait_for_timeout(500)
                await pg.keyboard.press('q'); await pg.wait_for_timeout(1800); await pg.screenshot(path=OUT+f'sc-{nm}.png')
                s=await pg.evaluate("()=>({up:__arena.IN.scope===true,scoped:document.body.className,msg:document.querySelector('#msg').textContent,hotn:__arena.F.filter(f=>f.hot).length})")
                await pg.keyboard.press('q'); await pg.wait_for_timeout(800); d=await pg.evaluate("()=>({up:__arena.IN.scope===true,hotn:__arena.F.filter(f=>f.hot).length})"); await pg.screenshot(path=OUT+f'sc-{nm}-down.png'); print(nm,s,'then',d,'errors',errs); await pg.context.close()
            for w,h in [(390,844),(1440,900)]:
                pg=await (await b.new_context(viewport={'width':w,'height':h})).new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:250])); await pg.add_init_script("window.__team='Splat Crew'")
                await pg.goto('http://127.0.0.1:8789/index.html'); await pg.wait_for_timeout(900)
                for s in ['[data-act=ok-notrack]','[data-act=start]']:
                    e=await pg.query_selector(s)
                    if e: await e.evaluate('e=>e.click()'); await pg.wait_for_timeout(500)
                clean=lambda: pg.evaluate("(()=>{for(let i=0;i<9;i++)['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]','[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=pop-ok]','[data-act=news-ok]'].forEach(s=>{const e=document.querySelector(s);if(e)e.click()})})()")
                await pg.evaluate("K=>{const S=JSON.parse(localStorage.getItem(K));S.ob='';S.trophies=[1,1,1,1,1,0];S.week=9;S.day=2;S.cash=60000;S.wins=20;S.reticle=2;S.gear={cleats:2,mask:2,deal:{kit:1,shoe:1,mask:1},lab:{scope:1},projs:{}};localStorage.setItem(K,JSON.stringify(S));localStorage.setItem('paintball-manager-news','999')}",K)
                await pg.reload(); await pg.wait_for_timeout(900); await clean(); await pg.evaluate("document.querySelector('[data-tab=shop]').click()"); await clean(); await pg.evaluate("document.querySelector('[data-act=mk-slot][data-k=scope]').click()"); await clean()
                for s in ['s1','s2','s3','s4']:
                    await pg.evaluate("s=>document.querySelector('[data-act=mk-fit][data-part='+s+']').click()",s); await clean(); await pg.wait_for_timeout(1300)
                    await (await pg.query_selector('#mk3d')).screenshot(path=OUT+f'scm-{s}-{w}.png')
                await pg.screenshot(path=OUT+f'scp-{w}.png'); await pg.evaluate("document.querySelector('.rets').scrollIntoView({block:'center'})"); await pg.wait_for_timeout(200); await pg.screenshot(path=OUT+f'scr-{w}.png'); print(w,'sideways',await pg.evaluate("document.documentElement.scrollWidth-innerWidth"),errs)
            await b.close()
    finally: srv.terminate()
asyncio.run(main())
