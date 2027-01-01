# The league season from 150: standings with the team to beat, the match card, playoffs, both grounds, the trophy and its shelf.
import asyncio, subprocess, sys, time
from playwright.async_api import async_playwright
ROOT='/home/claude/paintball-manager'; K='paintball-manager-v1'; O='/home/claude/game3d/season-'
ARGS=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8799','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(0.8)
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS)
            pg=await b.new_page(viewport={'width':390,'height':844}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
            async def tap(q): await pg.evaluate('q=>{const e=document.querySelector(q);e&&e.click()}',q); await pg.wait_for_timeout(80)
            async def clear():
                for _ in range(5):
                    for s in ['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]','[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=pop-ok]','[data-act=news-ok]']: await tap(s)
            async def shot(n,sel=None,block='start'):
                await pg.evaluate("()=>{const e=document.querySelector('#pop');if(e)e.style.display='none'}")
                if sel: await pg.evaluate("([s,b])=>{const e=document.querySelector(s);e&&e.scrollIntoView({block:b})}",[sel,block])
                await pg.wait_for_timeout(250); await pg.screenshot(path=O+n+'.png')
            async def put(js): await pg.evaluate("([K,js])=>{const S=JSON.parse(localStorage.getItem(K));new Function('S',js)(S);S.t=Date.now()+9e5;localStorage.setItem(K,JSON.stringify(S));localStorage.setItem('paintball-manager-news','999')}",[K,js]); await pg.reload(); await pg.wait_for_timeout(600); await clear()
            await pg.goto('http://127.0.0.1:8799/index.html'); await pg.wait_for_timeout(500); await pg.click('[data-act=ok-notrack]')
            await pg.fill('#team-name','Eat My Paint'); await pg.click('[data-act=start]'); await clear()
            await put("S.trophies=[3,3,2,0,0,0];S.unlocked=2;S.cash=50000;S.fans=2000;S.week=9;S.day=6;S.wins=30;S.losses=6;S.players.forEach(p=>{p.spd=p.acc=p.sta=92;p.health=100});S.cx={v:2,lv:{field:2,stands:2,conc:2,gym:1,shop:1},jobs:[],crew:1};S.seen={daylog:1,team:1,shop:1,staff:1,mood:1,events:1}")
            await put("const L=S.lg,b=L.rivals.reduce((a,x,i)=>x.rating>L.rivals[a].rating?i:a,0);L.wk=7;L.res=[1,1,0,1];L.w=3;L.l=1;L.rivals.forEach((r,i)=>{r.w=i===b?3:1;r.l=i===b?0:2});L.sched[4]=b")
            await shot('table','#lgtable'); await tap('[data-tab=events]'); await clear(); await shot('events')
            await put("const L=S.lg;L.wk=12;L.w=5;L.l=3;L.res=[1,1,0,1,1,1,0,0];L.invite=3;L.rivals.forEach((r,i)=>{r.w=[6,4,3,2][i];r.l=[2,4,5,6][i]})")
            await shot('hqfinals'); await tap('[data-tab=events]'); await clear(); await shot('playoffs')
            await tap('[data-act=po-enter]'); await clear(); await shot('semi')
            for _ in range(3):
                await tap('[data-act=sim]'); await tap('[data-act=skip]'); await tap('[data-act=match-close]'); await clear(); await tap('[data-tab=events]')
            await shot('result'); await tap('[data-act=finish]')
            await put("S.lgCups=[1,2,1,0,0,0];S.newCup='l2';S.tlog={1:{L0:1,L1:2,L2:1}}"); await shot('newcup'); await tap('.cupnew [data-act=won-go]'); await clear(); await shot('won'); await tap('[data-act=won-give][data-k=l2]'); await clear(); await shot('wongiven'); await pg.evaluate("()=>document.querySelector('[data-tab=team]').click()"); await clear(); await pg.evaluate("()=>{const b=document.querySelector('[data-act=open-player]');b&&b.click()}"); await clear(); await shot('player','.wonline','center'); await tap('[data-tab=hq]'); await tap('.hqshelf'); await shot('room'); await shot('shelf','.lgshelf')
            await pg.set_viewport_size({'width':1440,'height':900}); await pg.reload(); await pg.wait_for_timeout(600); await clear(); await tap('.hqshelf'); await shot('desk'); await tap('[data-tab=shop]'); await clear(); await tap('[data-act=bay-seg][data-k=won]'); await shot('wondesk')
            print('errors',errs); await b.close()
    finally: srv.terminate()
asyncio.run(main())
