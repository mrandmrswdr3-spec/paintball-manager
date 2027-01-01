# Contracts on screen: the off-season on HQ, the deal table, a player's card, free agents. Phone and computer.
import asyncio, subprocess, sys, time, json
from playwright.async_api import async_playwright
ROOT='/home/claude/paintball-manager'; OUT='/home/claude/game3d/'; U='http://127.0.0.1:8803/index.html'
TIPS="()=>{for(let i=0;i<14;i++)['[data-act=ob-skip]','[data-act=tour-skip]','[data-act=toast-ok]','[data-act=tip-ok]','[data-act=news-ok]','[data-act=pop-ok]'].forEach(s=>{const t=document.querySelector(s);if(t&&t.offsetParent)t.click()})}"
C=lambda s:"document.querySelector('%s').click()"%s
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8803','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(0.8)
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox']); errs=[]
            for tag,w,h in (('ph',390,844),('pc',1440,900)):
                c=await b.new_context(viewport={'width':w,'height':h}); m=await c.new_page(); m.on('pageerror',lambda e:errs.append(str(e)[:300]))
                await m.goto(U); await m.evaluate("localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:false}))"); await m.goto(U)
                await m.fill('#team-name','Bayou Bandits'); await m.evaluate(C('[data-act=start]')); await m.evaluate(TIPS); await m.wait_for_timeout(300)
                st=await m.evaluate("""(()=>{const s=JSON.parse(localStorage.getItem('paintball-manager-v1'));s.open=0;s.ob=0;s.wins=30;s.trophies=[2,1,1,0,0,0];s.unlocked=3;s.cash=60000;s.fans=2400;s.week=24;s.form=[1,1,0,1,1];s.staff={coach:2,tech:1,scout:2,mgr:1,trainer:1,field:0};s.hired=Object.assign({},s.staff);
                  const q=s.players[0];while(s.players.length<9)s.players.push(Object.assign(JSON.parse(JSON.stringify(q)),{id:300+s.players.length,name:['Sam Reed','Gus Abara','Kit Whitlock','Rosa Delgado','Theo Vance','Ned Holt','Ivy Cole','Max Orr','Lou Pace'][s.players.length]}));
                  s.players.forEach((p,i)=>{p.age=[21,27,33,24,29,36,22,26,31][i];p.spd=70-i*2;p.acc=66+i;p.sta=64;p.mood=[80,60,30,60,70,55,62,50,66][i];p.ct={y:i<3?0:2,c:[3,2,4,2,1.5,3,1,2,2][i],pr:i==4?'play':'',wk:1,paid:400*i};p.car={m:40,w:20,pts:90,tags:60*i,outs:30,surv:60,t:9,tw:i}});return JSON.stringify(s)})()""")
                await m.add_init_script("if(!sessionStorage.getItem('t')){sessionStorage.setItem('t','1');localStorage.setItem('paintball-manager-v1',%s)}"%json.dumps(st)); await m.goto(U); await m.wait_for_timeout(500); await m.evaluate(TIPS)
                # the league exists now: put it in contract week
                st2=await m.evaluate("""(()=>{document.querySelector('[data-tab=events]').click();const b=document.querySelector('[data-act=ev-n]');if(b)b.click();const s=JSON.parse(localStorage.getItem('paintball-manager-v1'));const L=s.lg;L.wk=L.cal.indexOf('D')+1;L.w=6;L.l=2;L.res=[1,1,0,1,1,1,0,1];s.day=1;L.offers=[{id:s.players[3].id,team:L.rivals[0].name,v:8200,go:0},{id:s.players[5].id,team:L.rivals[1].name,v:3100,go:1}];s.players.forEach((p,i)=>{p.ct.y=i<3?0:2});s.t=Date.now()+1e6;return JSON.stringify(s)})()""")
                n=await c.new_page(); n.on('pageerror',lambda e:errs.append(str(e)[:300])); await m.close()
                await n.add_init_script("if(!sessionStorage.getItem('t')){sessionStorage.setItem('t','1');localStorage.setItem('paintball-manager-v1',%s)}"%json.dumps(st2)); await n.goto(U); await n.wait_for_timeout(600); await n.evaluate(TIPS); await n.wait_for_timeout(200)
                async def shot(k,full=False): await n.wait_for_timeout(250); await n.screenshot(path=OUT+'deal-%s-%s.png'%(tag,k),full_page=full)
                await shot('hq')
                await n.evaluate(C('[data-tab=events]')); await n.evaluate(TIPS); await shot('events')
                await n.evaluate(C('#dealscard [data-act=deal-open]')); await shot('table')
                for _ in range(2): await n.evaluate(C('[data-act=deal-c][data-v="-1"]'))
                await n.evaluate("document.querySelector('.dealface').scrollIntoView({block:'end'})"); await n.evaluate("document.querySelector('[data-act=deal-go]').scrollIntoView({block:'end'})"); await shot('table2')
                print(tag,await n.evaluate("JSON.stringify([...document.querySelectorAll('#view *')].filter(e=>e.scrollWidth>e.clientWidth+2&&getComputedStyle(e).overflow!=='visible').slice(0,5).map(e=>e.className+':'+e.textContent.slice(0,40)))+' wide:'+(document.documentElement.scrollWidth-innerWidth)"))
                await n.evaluate(C('[data-act=deal-close]')); await n.evaluate(C('[data-tab=team]')); await n.evaluate(TIPS); await n.evaluate("(()=>{const a=document.querySelector('.agent');a.open=true;a.scrollIntoView({block:'start'})})()"); await shot('agents')
                await n.evaluate(C('[data-act=open-player]')); await n.evaluate(TIPS); await n.evaluate("document.querySelector('#ctcard').scrollIntoView({block:'center'})"); await shot('card')
            print('errors',errs); await b.close()
    finally: srv.terminate()
asyncio.run(main())
