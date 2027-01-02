# Pictures of the manager on a computer screen (1440 x 900), tab by tab, with a ten-player team.
import asyncio, subprocess, sys, time
from playwright.async_api import async_playwright
ROOT='/home/claude/paintball-manager'; K='paintball-manager-v1'
async def dismiss(pg):
    for _ in range(6):
        for s in ['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]','[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=pop-ok]','[data-act=news-ok]']:
            el=await pg.query_selector(s)
            if el and await el.is_visible(): await el.click()
        await pg.wait_for_timeout(50)
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8788','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(0.8)
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
            pg=await b.new_page(viewport={'width':390,'height':844}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
            await pg.goto('http://127.0.0.1:8788/index.html'); await pg.wait_for_timeout(500); await pg.wait_for_timeout(50)
            await pg.evaluate('v=>{window.__team=v}','Eat My Paint'); await pg.click('[data-act=start]'); await dismiss(pg)
            await pg.evaluate("""(K)=>{const S=JSON.parse(localStorage.getItem(K));S.trophies=[3,3,2,1,0,0];S.unlocked=4;S.cash=1126655;S.fans=9000;S.merch=2;S.wins=76;S.losses=31;S.day=3;S.week=9;S.open=0;S.openSeen=3;S.moodSeen=1;S.ach=S.ach||{};
              const base=S.players[0];const names=['Beck Lindqvist','Gus Brandt','Ruby Okafor','Finn Zhang','Ivy Zhang','Milo Reyes','Vee Byrne'];
              names.forEach((n,i)=>{const p=JSON.parse(JSON.stringify(base));p.id=100+i;p.name=n;p.mood=[82,55,38,20,60,45,90][i];p.health=[90,70,45,100,60,80,30][i];S.players.push(p);S.jobs[p.id]='work'});
              S.players.forEach((p,i)=>{p.spd=70+i;p.acc=72+i;p.sta=68+i});
              S.cx={lv:{field:2,stands:2,conc:2,gym:1,shop:1},jobs:[],crew:1};S.hired={coach:2,tech:1,scout:1,pit:0,mgr:2,trainer:1,field:1};S.staff=Object.assign({},S.hired);S.sponsors=['s0','s1'];S.seen={daylog:1,team:1,shop:1,staff:1,mood:1,events:1};
              localStorage.setItem(K,JSON.stringify(S));localStorage.setItem('paintball-manager-news','999')}""",K)
            await pg.reload(); await pg.wait_for_timeout(800)
            for _ in range(4):
                for s in ['[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=pop-ok]']:
                    el=await pg.query_selector(s)
                    if el and await el.is_visible(): await el.click()
            async def clr():
                for _ in range(3):
                    for s in ['[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=pop-ok]','[data-act=tour-skip]']:
                        el=await pg.query_selector(s)
                        if el and await el.is_visible(): await el.click()
            await clr()
            await pg.click('[data-tab=team]'); await pg.wait_for_timeout(300); await clr(); await clr()
            await pg.screenshot(path='/home/claude/game3d/r-team.png')
            await pg.evaluate("document.querySelector('.tallrow').scrollIntoView()"); await pg.wait_for_timeout(200); await pg.screenshot(path='/home/claude/game3d/r-day.png')
            small=await pg.evaluate("[...document.querySelectorAll('.tname b,.tcell')].filter(e=>e.scrollWidth>e.clientWidth+1).map(e=>e.textContent)"); print('cut off',small)
            over=await pg.evaluate("document.querySelector('#view').scrollWidth>document.querySelector('#view').clientWidth+2"); print('sideways overflow',over)
            await pg.set_viewport_size({'width':1440,'height':900}); await pg.reload(); await pg.wait_for_timeout(700); await clr(); await pg.click('[data-tab=team]'); await pg.wait_for_timeout(300); await clr(); await pg.screenshot(path='/home/claude/game3d/r-desk.png')
            print('errors',errs)
            await b.close()
    finally:
        srv.terminate()
asyncio.run(main())
