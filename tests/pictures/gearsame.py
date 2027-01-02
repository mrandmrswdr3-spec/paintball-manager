# Gear room: Markers, Uniform, Shoes and Masks side by side, so they look and work the same. Presses the arrows too.
import asyncio, subprocess, sys, time
from playwright.async_api import async_playwright
from PIL import Image
ROOT='/home/claude/paintball-manager'; K='paintball-manager-v1'; OUT='/home/claude/game3d/'; TAG=sys.argv[1] if len(sys.argv)>1 else 'now'
ARGS=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
async def dismiss(pg):
    await pg.evaluate("(()=>{for(let i=0;i<9;i++)['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]','[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=pop-ok]','[data-act=news-ok]'].forEach(s=>{const e=document.querySelector(s);if(e)e.click()})})()"); await pg.wait_for_timeout(150)
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8786','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(.8)
    try:
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS)
            for nm,vp in [('phone',(390,844)),('wide',(1440,900))]:
                pg=await (await b.new_context(viewport={'width':vp[0],'height':vp[1]})).new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
                await pg.add_init_script("window.__team='Splat Crew'"); await pg.goto('http://127.0.0.1:8786/index.html'); await pg.wait_for_timeout(900)
                for s in ['[data-act=ok-notrack]','[data-act=start]']:
                    e=await pg.query_selector(s)
                    if e: await e.evaluate('e=>e.click()'); await pg.wait_for_timeout(500)
                await dismiss(pg)
                await pg.evaluate("K=>{const S=JSON.parse(localStorage.getItem(K));S.ob='';S.trophies=[1,1,1,1,0,0];S.steps={town:1,tri:1,gate:1,border:1};S.cash=30000;S.week=9;S.day=2;S.wins=20;S.gear={cleats:1,mask:1,jersey:1};S.markers.forEach((m,i)=>m.pid=S.players[i]?S.players[i].id:0);localStorage.setItem(K,JSON.stringify(S));localStorage.setItem('paintball-manager-news','999')}",K)
                await pg.reload(); await pg.wait_for_timeout(800); await dismiss(pg); await pg.evaluate("document.querySelector('[data-tab=shop]').click()"); await dismiss(pg); ims=[]
                for k in ['','kit','shoe','mask']:
                    await pg.evaluate("k=>{const e=document.querySelector(`[data-act=bay-seg][data-k='${k}']`)||document.querySelector('.gearseg button');e.click()}",k); await dismiss(pg); await pg.wait_for_timeout(1500)
                    f=OUT+f'same-{TAG}-{nm}-{k or "mark"}.png'; await pg.screenshot(path=f); ims.append(f)
                    q="()=>{const r=document.querySelector('#mk3d').getBoundingClientRect(),c=document.querySelector('.carmid');return [Math.round(r.top+scrollY),Math.round(r.width),Math.round(r.height),c&&c.innerText.replace(/\\n/g,' | ')]}"
                    a=await pg.evaluate(q); nx=await pg.evaluate("()=>{const e=document.querySelector('#car-next');if(!e||e.disabled)return 0;e.click();return 1}"); await pg.wait_for_timeout(500)
                    print(nm,k or 'mark','3D',await pg.evaluate("!!document.querySelector('.mk3d.on3d')"),a,'next ->',await pg.evaluate("()=>{const c=document.querySelector('.carmid');return c&&c.innerText.replace(/\\n/g,' | ')}") if nx else None,'sideways',await pg.evaluate("document.documentElement.scrollWidth-innerWidth"))
                I=[Image.open(f) for f in ims]; w,h=I[0].size; n=4 if nm=='phone' else 2; s=Image.new('RGB',(w*n,h*(4//n)))
                for i,im in enumerate(I): s.paste(im,(w*(i%n),h*(i//n)))
                s.save(OUT+f'same-{TAG}-{nm}.png'); print(nm,'errors',errs[:3])
            await b.close()
    finally: srv.terminate()
asyncio.run(main())
