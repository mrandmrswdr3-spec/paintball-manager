# Ages on screen: a player's card, the free agents, and the retired wall in the trophy room. Phone size.
import asyncio, subprocess, sys, time, json
from playwright.async_api import async_playwright
ROOT='/home/claude/paintball-manager'; OUT='/home/claude/game3d/'; U='http://127.0.0.1:8802/index.html'
TIPS="()=>{for(let i=0;i<10;i++)['[data-act=ob-skip]','[data-act=tour-skip]','[data-act=toast-ok]','[data-act=tip-ok]','[data-act=news-ok]','[data-act=pop-ok]'].forEach(s=>{const t=document.querySelector(s);if(t&&t.offsetParent)t.click()})}"
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8802','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(0.8)
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); errs=[]
            m=await b.new_page(viewport={'width':390,'height':844}); m.on('pageerror',lambda e:errs.append(str(e)[:300]))
            await m.goto(U); await m.evaluate("localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:false}))"); await m.goto(U)
            await m.evaluate('v=>{window.__team=v}','Bayou Bandits'); await m.evaluate("document.querySelector('[data-act=start]').click()"); await m.evaluate(TIPS); await m.wait_for_timeout(300)
            st=await m.evaluate("""(()=>{const s=JSON.parse(localStorage.getItem('paintball-manager-v1'));s.open=0;s.ob=0;s.wins=30;s.trophies=[2,1,1,0,0,0];s.unlocked=3;s.cash=60000;s.staff.scout=2;s.players[0].age=33;s.players[0].fade={spd:3,acc:0,sta:3};s.players[0].spd=78;
              s.retired=['Gus Abara','Kit Whitlock','Rosa Delgado','Theo Vance'].map((n,i)=>({id:900+i,name:n,num:7+i*9,pref:'FMBF'[i],look:null,ov:80,car:{m:210-i*30,w:120,pts:500,tags:480-i*70,outs:300,surv:200,t:40,tw:12-i*3}}));return JSON.stringify(s)})()""")
            await m.add_init_script("if(!sessionStorage.getItem('t')){sessionStorage.setItem('t','1');localStorage.setItem('paintball-manager-v1',%s)}"%json.dumps(st)); await m.goto(U); await m.wait_for_timeout(600); await m.evaluate(TIPS)
            await m.evaluate("document.querySelector('[data-tab=team]').click()"); await m.evaluate(TIPS); await m.wait_for_timeout(200)
            await m.evaluate("(()=>{const a=document.querySelector('.agent');a.open=true;a.scrollIntoView({block:'start'})})()"); await m.wait_for_timeout(200); await m.screenshot(path=OUT+'age-agents.png')
            await m.evaluate("(()=>{const s=JSON.parse(localStorage.getItem('paintball-manager-v1'));const x=document.createElement('button');x.dataset.act='open-player';x.dataset.id=s.players[0].id;document.querySelector('#view').append(x);x.click()})()"); await m.evaluate(TIPS); await m.wait_for_timeout(300); await m.screenshot(path=OUT+'age-card.png')
            await m.evaluate("document.querySelector('[data-tab=cx]').click()"); await m.evaluate(TIPS); await m.evaluate("document.querySelector('[data-act=cx-room][data-k=trophy]').click()"); await m.wait_for_timeout(1500); await m.evaluate(TIPS); await m.evaluate("document.querySelector('#retired').scrollIntoView({block:'end'})"); await m.wait_for_timeout(300); await m.screenshot(path=OUT+'age-wall.png')
            print('errors',errs); await b.close()
    finally: srv.terminate()
asyncio.run(main())
