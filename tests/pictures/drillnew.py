# The level tricks in pictures, and whether mashing beats Rhythm run at speed (needs the old practice.js at /tmp/old.js to compare).
import asyncio, subprocess, sys, time, re, os
from playwright.async_api import async_playwright
ROOT='/home/claude/paintball-manager'; OUT='/home/claude/game3d/'
B=open(ROOT+'/tests/pictures/drillbot.py').read(); exec(re.search(r'def hook.*?\n(?=BOT)',B,re.S).group(0)); BOT=re.search(r'BOT="""(.*?)"""',B,re.S).group(1).replace("!(window.n=(window.n||0)+1)%8===0","(window.n=(window.n||0)+1)%12===0")
PAGE=re.search(r'PAGE="""(.*?)"""',open(ROOT+'/tests/pictures/drills.py').read(),re.S).group(1)
MASH="""(rows)=>{let i=0;const k=rows,down=x=>window.dispatchEvent(new KeyboardEvent('keydown',{key:x})),up=x=>window.dispatchEvent(new KeyboardEvent('keyup',{key:x}));setInterval(()=>{const x=k[i++%k.length];down(x);setTimeout(()=>up(x),25)},30)}"""
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8794','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(0.8)
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); errs=[]
            async def page(src,k,w=390,h=844):
                cx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2 if w<600 else 1); pg=await cx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)[:300])); t=hook(open(src).read())
                await pg.route('**/practice.js*',lambda r:r.fulfill(body=t,content_type='text/javascript')); await pg.goto('http://127.0.0.1:8794/index.html'); await pg.wait_for_timeout(300); await pg.evaluate(PAGE,k); await pg.wait_for_timeout(300); return pg
            for nm,src,keys in [('old','/tmp/old.js','asd'),('new',ROOT+'/practice.js','asdf')]:
                if not os.path.exists(src): continue
                for lv in [5,12,20]:
                    pg=await page(src,'beat'); await pg.evaluate(BOT,'beat'); await pg.evaluate("lv=>{_d.R.lv=lv-1;_d.R.part=.99}",lv); await pg.wait_for_function("lv=>_d.R.lv>=lv",arg=lv,timeout=15000)
                    await pg.evaluate("clearInterval(bot)"); await pg.evaluate(MASH,keys); await pg.wait_for_timeout(20000); print(nm,'mash from level',lv+1,'->',await pg.evaluate("[_d.R.lv+1,_d.R.st]")); await pg.context.close()
            for w,h,nm in [(390,844,'phone'),(1440,900,'wide')]:
                for k,lv,wait in [('tg',1,1300),('tg',8,5200),('beat',5,1200),('beat',5,6500)]:
                    pg=await page(ROOT+'/practice.js',k,w,h); await pg.evaluate(BOT,k); await pg.evaluate("lv=>{_d.R.lv=lv-1;_d.R.part=.99}",lv); await pg.wait_for_function("lv=>_d.R.lv>=lv",arg=lv,timeout=20000); await pg.wait_for_timeout(wait); await pg.screenshot(path=OUT+f'new-{nm}-{k}-{lv}-{wait}.png'); await pg.context.close()
            for w,h,nm in [(390,844,'phone'),(1440,900,'wide')]:
                for lv,ph,ms in [(0,'show',900),(4,'run',650),(4,'in',500),(9,'show',500)]:
                    pg=await page(ROOT+'/practice.js','call',w,h); await pg.evaluate(BOT,'call'); await pg.evaluate("lv=>{_d.R.lv=lv;_d.R.upAt=-9999}",lv)
                    if lv: await pg.wait_for_function("()=>_d.phase==='reveal'||_d.phase==='won'",timeout=20000)
                    await pg.wait_for_function("p=>_d.phase===p",arg=ph,timeout=20000); await pg.wait_for_timeout(ms); await pg.screenshot(path=OUT+f'call-{nm}-{lv}-{ph}.png'); await pg.context.close()
            print('errors',errs); await b.close()
    finally: srv.terminate()
asyncio.run(main())
