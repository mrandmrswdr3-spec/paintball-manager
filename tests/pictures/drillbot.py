# A bot plays each drill well, to see that levels climb, points climb, holds count and the X keeps the points in the real game.
import asyncio, subprocess, sys, time, re
from playwright.async_api import async_playwright
ROOT='/home/claude/paintball-manager'; OUT='/home/claude/game3d/'
PAGE=re.search(r'PAGE="""(.*?)"""',open(ROOT+'/tests/pictures/drills.py').read(),re.S).group(1); K='paintball-manager-v1'
def hook(src):
    a=src.index('function targets'); b=src.index('function calls'); c=src.index('function rhythm'); L='    T.loop(() => {'
    f=lambda t,x: t.replace(L,'window._d='+x+';\n'+L,1)
    return src[:a]+f(src[a:b],'{live,spots,at,R,T}')+f(src[b:c],'{pads,R,T,get men(){return men},get phase(){return phase}}')+f(src[c:],'{notes,laneX,lineY,time,held,R,T}')
BOT="""(k)=>{const c=document.querySelector('canvas'),ev=(t,x,y,id)=>{const r=c.getBoundingClientRect();c.dispatchEvent(new PointerEvent(t,{clientX:r.left+x,clientY:r.top+y,pointerId:id||1,pointerType:'touch',bubbles:true}))};
 ev('pointerdown',100,300);ev('pointerup',100,300);const D=window._d;window.log=[];let lv=-1,holding=null;
 window.bot=setInterval(()=>{const t=D.T.clock();if(D.R.lv!==lv){lv=D.R.lv;log.push([lv+1,Math.round(t/1000)])}
  if(k==='tg'){const m=D.live.find(m=>m.foe&&!m.gone&&t-m.t>380);if(m){const a=D.at(m,D.spots(),t);ev('pointerdown',a.x,a.y-a.h*.5)}}
  if(k==='call'&&D.phase==='in'&&!(window.n=(window.n||0)+1)%8===0){const m=D.men.find(m=>m.foe&&!m.got);if(!m)return;const p=D.pads()[m.pad];ev('pointerdown',p.x,p.y-p.s*.4)}
  if(k==='beat'){const q=D.time();if(holding){if(q>holding.t+holding.len+30){ev('pointerup',9,9,7);holding=null}}else{const n=D.notes.find(n=>!n.j&&!n.bad&&q>=n.t-20);if(n){ev('pointerdown',D.laneX(n.l),D.lineY(),7);if(n.len)holding=n;else ev('pointerup',9,9,7)}}}},15)}"""
BOT=BOT.replace("!(window.n=(window.n||0)+1)%8===0","(window.n=(window.n||0)+1)%12===0")
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8792','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(0.8)
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); errs=[]
            async def one(k):
                cx=await b.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True); pg=await cx.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
                src=hook(open(ROOT+'/practice.js').read()); await pg.route('**/practice.js*',lambda r:r.fulfill(body=src,content_type='text/javascript'))
                await pg.goto('http://127.0.0.1:8792/index.html'); await pg.wait_for_timeout(300); await pg.evaluate(PAGE,k); await pg.wait_for_timeout(300); await pg.evaluate(BOT,k)
                for i in range(int(sys.argv[1]) if len(sys.argv)>1 else 80):
                    await pg.wait_for_timeout(1000)
                    if i==24: await pg.screenshot(path=OUT+f'bot-{k}.png')
                    if await pg.evaluate('!!window.res'): break
                stop=await pg.evaluate("document.querySelector('canvas')?!document.querySelector('canvas').dispatchEvent(new Event('touchstart',{cancelable:true})):null")
                print(k,'[level, second]:',await pg.evaluate('log'),'| ended',await pg.evaluate('window.res'),'| hold blocked',stop,flush=True)
                await pg.evaluate('clearInterval(bot);run.bank()'); print('  X gives',await pg.evaluate('window.res')); await cx.close()
            await asyncio.gather(*[one(k) for k in ['tg','call','beat']])
            # the real game
            pg=await b.new_page(viewport={'width':390,'height':844}); pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
            await pg.goto('http://127.0.0.1:8792/index.html'); await pg.wait_for_timeout(500); await pg.wait_for_timeout(50); await pg.evaluate('v=>{window.__team=v}','Eat My Paint'); await pg.evaluate("document.querySelector('[data-act=start]').click()")
            async def clear():
                for _ in range(6):
                    for s in ['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]','[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=pop-ok]','[data-act=news-ok]']:
                        el=await pg.query_selector(s)
                        if el and await el.is_visible(): await el.evaluate("e=>e.click()")
                    await pg.wait_for_timeout(50)
            await clear()
            await pg.evaluate("K=>{const S=JSON.parse(localStorage.getItem(K));S.trophies=[3,3,2,1,0,0];S.unlocked=4;S.cash=99999;S.wins=76;S.day=3;S.week=9;S.staff.coach=2;S.hired={coach:2};S.players.forEach(p=>{S.jobs[p.id]='acc'});localStorage.setItem(K,JSON.stringify(S));localStorage.setItem('paintball-manager-news','999')}",K)
            await pg.reload(); await pg.wait_for_timeout(800); await clear(); await pg.evaluate("document.querySelector('[data-tab=team]').click()"); await clear()
            async def open_():
                await clear(); await pg.evaluate("document.querySelector('[data-act=drill-open]').click()"); await clear(); await pg.evaluate("document.querySelector('[data-act=day-drill][data-go=tg]').click()"); await clear(); await pg.wait_for_timeout(500)
            prac="K=>(JSON.parse(localStorage.getItem(K)).prac||null)"
            await open_(); await pg.screenshot(path=OUT+'game-tg.png'); await pg.evaluate("document.querySelector('[data-act=prac-quit]').click()"); print('X before starting: closed',await pg.query_selector('#prac') is None,'saved',await pg.evaluate(prac,K)); await clear()
            await open_(); await pg.mouse.click(195,500); await pg.wait_for_timeout(1500); await pg.evaluate("document.querySelector('[data-act=prac-quit]').click()"); await pg.wait_for_timeout(200)
            print('X mid-run: result',(await pg.inner_text('#prac-stage')).replace('\n',' | '),'saved',await pg.evaluate(prac,K)); await pg.screenshot(path=OUT+'game-res.png')
            await pg.evaluate("document.querySelector('[data-act=prac-done]').click()"); print('closed',await pg.query_selector('#prac') is None,'errors',errs); await b.close()
    finally: srv.terminate()
asyncio.run(main())
