# Jump into a teammate after a tag: the scope must be the one on his marker. Also: auto-fire starts off.
import asyncio, subprocess, sys, time
from playwright.async_api import async_playwright
ROOT='/home/claude/paintball-manager'
ARGS=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
bad=0
def ok(c,m):
    global bad; bad+=0 if c else 1; print('ok  ' if c else 'FAIL',m)
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8788','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(.8)
    try:
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS)
            for first,mate,nm in [(0,dict(z=4,lift=.7,hot=0,q=.5),'none then 4x'),(dict(z=2,lift=.9,hot=1,q=.5),0,'thermal then none')]:
                pg=await (await b.new_context(viewport={'width':800,'height':480})).new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:250]))
                st=dict(spd=60,acc=60,sta=60,rof=1,run=.3,fp=0); mine=[dict(n='Me%d'%i,st=st,air=.6,gun=2,num=7+i,ln='Hale',scope=first if i==0 else mate) for i in range(3)]
                pack=dict(v=1,ret=0,mid='x'+nm,team='Splat Crew',color='#e0245e',them='#2f7fe0',mute=True,plan='hold',sa=0,sb=0,k=0,need=2,more=False,label='Test',mine=mine,opp=dict(name='Rivals',rating=50,style='hold',plan=None,last=None,players=[dict(n='Foe%d'%i,st=st) for i in range(3)]),opts=dict(field=dict(name='x',len=1,wid=1,cover=1,gaps=1,snake=1,theme=0,seed=0,extra=[],wx='clear')))
                await pg.goto('http://127.0.0.1:8788/none'); await pg.evaluate("p=>localStorage.setItem('paintball-arena-match',JSON.stringify(p))",pack)
                await pg.goto('http://127.0.0.1:8788/arena.html?m=1&check=1'); await pg.wait_for_timeout(1500); print(errs) if errs else None; await pg.wait_for_function('()=>window.__arena',timeout=20000)
                ok((await pg.inner_text('#m-auto')).lower()=='auto-fire: off',nm+': auto-fire is there and starts off')
                await pg.evaluate("()=>__arena.start(0)"); await pg.wait_for_timeout(4800)
                S="()=>({slot:__arena.G.slot,none:document.body.classList.contains('noscope'),up:__arena.IN.scope===true,hot:__arena.F.filter(f=>f.hot).length,alive:__arena.H.alive})"
                a=await pg.evaluate(S); ok(a['none']==(first==0),f'{nm}: starts with his own {a}')
                if first: await pg.keyboard.press('q'); await pg.wait_for_timeout(900); a=await pg.evaluate(S); ok(a['up'] and a['hot']>0,f'thermal is up {a}')
                await pg.evaluate("()=>{const A=__arena;A.out(A.N)}"); 
                for _ in range(40):
                    await pg.wait_for_timeout(250); await pg.evaluate("()=>{if(__arena.G.pick)[1,2].some(i=>__arena.pickMan(i))}"); s=await pg.evaluate(S)
                    if s['slot']!=0: break
                await pg.wait_for_timeout(300); s=await pg.evaluate(S)
                ok(s['slot']!=0 and s['none']==(mate==0),f'{nm}: in the teammate, his scope {s}'); ok(s['hot']==0,'nobody left glowing')
                await pg.keyboard.press('q'); await pg.wait_for_timeout(1200); s=await pg.evaluate(S); ok((s['up']==(mate!=0)) or not s['alive'],f'Q does the right thing {s}'); ok(not errs,f'no page errors {errs}'); await pg.context.close()
            await b.close()
    finally: srv.terminate()
asyncio.run(main()); sys.exit(1 if bad else 0)
