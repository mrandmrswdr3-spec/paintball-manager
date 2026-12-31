# Snap shots: what counts as a hit (a map of taps around a player), and what a getaway costs.
import asyncio, subprocess, sys, time, re
from playwright.async_api import async_playwright
ROOT='/home/claude/paintball-manager'; OUT='/home/claude/game3d/'
exec(re.search(r'def hook.*?\n(?=BOT)',open(ROOT+'/tests/pictures/drillbot.py').read(),re.S).group(0))
PAGE=re.search(r'PAGE="""(.*?)"""',open(ROOT+'/tests/pictures/drills.py').read(),re.S).group(1)
MAP="""(kind)=>{const c=document.querySelector('canvas'),D=_d,ev=(x,y)=>{const r=c.getBoundingClientRect();c.dispatchEvent(new PointerEvent('pointerdown',{clientX:r.left+x,clientY:r.top+y,pointerId:1,pointerType:kind,bubbles:true}))};
 if(D.R.st==='ready')ev(100,300);const clk=D.T.clock.bind(D.T);const T0=clk();D.T.clock=()=>T0;const S=D.spots(),m={i:3,side:-1,foe:true,v:0,t:T0-500,end:T0+99999};D.live.length=0;D.live.push(m);
 const a=D.at(m,S,T0),out=[],sv=[D.R.part,D.R.lv];let n=0;for(let y=a.y-a.h*1.3;y<a.y+a.h*.3;y+=2)for(let x=a.x-a.h;x<a.x+a.h;x+=2){m.gone=false;m.hit=0;ev(x,y);if(m.gone){n++;out.push([x,y])}}
 m.gone=false;m.hit=0;const xs=out.map(p=>p[0]-a.x),ys=out.map(p=>p[1]-a.y);window.pts=out;return {figure_height:Math.round(a.h),taps_that_hit:n,left:Math.round(Math.min(...xs)),right:Math.round(Math.max(...xs)),top:Math.round(Math.min(...ys)),bottom:Math.round(Math.max(...ys))}}"""
LIFE="""()=>{const c=document.querySelector('canvas'),D=_d,ev=(x,y)=>{const r=c.getBoundingClientRect();c.dispatchEvent(new PointerEvent('pointerdown',{clientX:r.left+x,clientY:r.top+y,pointerId:1,pointerType:'touch',bubbles:true}))};
 ev(100,300);window.log=[];let left=3,lv=0,n=0;const seen=new Set(),skip=new Set();setInterval(()=>{const t=D.T.clock();D.live.forEach(m=>{if(m.foe&&!seen.has(m)){seen.add(m);if(++n%6===0)skip.add(m)}
   if(m.foe&&!m.gone&&!skip.has(m)&&t-m.t>350){const a=D.at(m,D.spots(),t);ev(a.x+m.side*a.h*.05,a.y-a.h*.55)}});
  if(D.R.lv!==lv){lv=D.R.lv;log.push('level '+(lv+1))} if(D.R.left!==left){log.push('lives '+left+' to '+D.R.left);left=D.R.left}},15)}"""
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8793','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(0.8)
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); errs=[]; src=hook(open(ROOT+'/practice.js').read())
            async def page(w,h,d):
                cx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=d); pg=await cx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
                await pg.route('**/practice.js*',lambda r:r.fulfill(body=src,content_type='text/javascript')); await pg.goto('http://127.0.0.1:8793/index.html'); await pg.wait_for_timeout(300); await pg.evaluate(PAGE,'tg'); await pg.wait_for_timeout(300); return pg
            for name,w,h,d,kind in [('phone',390,844,3,'touch'),('wide',1440,900,1,'mouse')]:
                pg=await page(w,h,d); print(name,await pg.evaluate(MAP,kind)); await pg.wait_for_timeout(200)
                await pg.evaluate("()=>{const c=document.querySelector('canvas'),r=c.getBoundingClientRect(),o=document.createElement('canvas');o.width=innerWidth;o.height=innerHeight;o.style.cssText='position:fixed;inset:0;z-index:99;pointer-events:none';document.body.append(o);const g=o.getContext('2d');g.fillStyle='rgba(255,0,0,.45)';pts.forEach(p=>g.fillRect(p[0]+r.left-1,p[1]+r.top-1,2,2));const xs=pts.map(p=>p[0]),ys=pts.map(p=>p[1]);window.bx=[Math.min(...xs)-60+r.left,Math.min(...ys)-40+r.top]}")
                bx=await pg.evaluate('bx'); await pg.screenshot(path=OUT+f'hit-{name}.png',clip={'x':max(0,bx[0]),'y':bx[1],'width':260,'height':220})
            pg=await page(390,844,2); await pg.evaluate(LIFE)
            for _ in range(60):
                await pg.wait_for_timeout(1000)
                if await pg.evaluate('!!window.res'): break
            print('one in six let go:',await pg.evaluate('log'),await pg.evaluate('window.res')); print('errors',errs); await b.close()
    finally: srv.terminate()
asyncio.run(main())
