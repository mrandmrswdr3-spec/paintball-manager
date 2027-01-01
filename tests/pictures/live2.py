# Two players signed in (stand-in server, nothing real touched): who is on, the ask, and both on the 3D field. Needs /home/claude/game/rt.js running on 8799.
import asyncio, subprocess, sys, time, json, re
from playwright.async_api import async_playwright
ROOT='/home/claude/paintball-manager'; K='paintball-manager-v1'; O='/home/claude/game3d/live-'
ROWS=[dict(user_id=i,slot=1,name=n,color=c,wins=w,losses=l,titles=t,tier=3,rating=r,week=9) for i,n,c,w,l,t,r in [('a','Paint Ballers','#3b7dd8',261,101,60,136),('b','Eat My Paint','#5b8c2a',166,39,37,143),('c','No Wiping','#5b8c2a',86,15,20,116),('e','Sticky Bandits','#d63a63',91,7,13,115)]]
async def page(b,who,size):
    cx=await b.new_context(viewport=size); pg=await cx.new_page(); pg.errs=[]; pg.on('pageerror',lambda e:pg.errs.append(str(e)[:300]))
    async def sb(r):
        u=r.request.url; await r.fulfill(status=200,content_type='application/json',headers={'access-control-allow-origin':'*','access-control-allow-headers':'*'},body=json.dumps(ROWS if '/board?' in u and 'g_tg' not in u and r.request.method=='GET' else []))
    await cx.route('**/*.supabase.co/**',sb)
    await cx.add_init_script("""window.__liveHost=window.__pvpHost='ws://127.0.0.1:8799';if(!localStorage.getItem('paintball-manager-account'))localStorage.setItem('paintball-manager-account',JSON.stringify({at:'x',rt:'y',exp:Date.now()+9e8,id:'%s',name:'%s'}));localStorage.setItem('paintball-manager-news','999');localStorage.setItem('paintball-manager-rank','world');localStorage.setItem('paintball-manager-cpu','0')"""%(who,who))
    await pg.goto('http://127.0.0.1:8788/index.html'); await pg.wait_for_timeout(500); await pg.wait_for_timeout(50)
    await pg.evaluate('v=>{window.__team=v}','Eat My Paint' if who=='b' else 'Paint Ballers'); await pg.click('[data-act=start]'); await clear(pg)
    await pg.evaluate("([K,who])=>{const S=JSON.parse(localStorage.getItem(K));S.week=who==='b'?9:2;if(who==='b'){S.trophies=[3,3,2,1,0,0];S.unlocked=4;S.wins=76;S.cash=50000}S.seen={daylog:1,team:1,shop:1,staff:1,mood:1,events:1};S.t=Date.now()+1e6;localStorage.setItem(K,JSON.stringify(S))}",[K,who])
    await pg.reload(); await pg.wait_for_timeout(900); await clear(pg); return pg
async def clear(pg):
    for _ in range(14):
        for s in ['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]','[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=pop-ok]','[data-act=news-ok]']:
            el=await pg.query_selector(s)
            if el and await el.is_visible():
                try: await el.click(timeout=800)
                except Exception: pass
        await pg.wait_for_timeout(80)
async def on(pg,shot=None):
    await pg.click('[data-tab=hq]'); await pg.wait_for_timeout(300); await clear(pg); await pg.wait_for_timeout(300); await clear(pg); await pg.click('.callbar.online'); await pg.wait_for_timeout(400); await pg.screenshot(path=O+'off.png'); await pg.click('[data-act=live-flip]')
    if shot: await pg.screenshot(path=O+shot)
    t=re.search(r'(\d+) × (\d+)',await pg.inner_text('#livebox')); await pg.fill('#livesum',str(int(t[1])*int(t[2]))); await pg.click('[data-live=ok]'); await pg.wait_for_timeout(700)
async def peek(pg):      # close any pop-up the way a player would; one that will not close is a bug
    for _ in range(9):
        el=await pg.query_selector('#pop [data-act=pop-ok]')
        if not el or not await el.is_visible(): return
        await el.click(timeout=3000); await pg.wait_for_timeout(150)
    raise SystemExit('a pop-up will not close')
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8788','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(0.8)
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-gl=swiftshader','--enable-unsafe-swiftshader'])
            A=await page(b,'a',dict(width=390,height=844)); B=await page(b,'b',dict(width=1280,height=800))
            await on(A,'gate.png'); await on(B)
            await A.screenshot(path=O+'card.png'); await B.screenshot(path=O+'cardB.png')
            await peek(B); await B.click('[data-tab=hq]'); await B.wait_for_timeout(400); await B.evaluate("document.querySelector('#rankcard').scrollIntoView({block:'center'})"); await B.screenshot(path=O+'world.png')
            await peek(A); await A.click('[data-tab=hq]'); await A.wait_for_timeout(400); await A.evaluate("document.querySelector('#rankcard').scrollIntoView({block:'center'})"); await A.screenshot(path=O+'worldphone.png')
            await A.evaluate("document.querySelector('#view').scrollTop=0"); await A.screenshot(path=O+'hq.png'); await peek(A); await A.click('.callbar.online'); await peek(A); await A.click('[data-act=live-ask]'); G=sys.argv[1:3] or ['ctf','5']; await peek(A); await A.click('[data-live=g][data-v=%s]'%G[0]); await peek(A); await A.click('[data-live=n][data-v="%s"]'%G[1]); await A.screenshot(path=O+'pick.png'); await peek(A); await A.click('[data-live=go]'); await B.wait_for_timeout(400); await B.screenshot(path=O+'ask.png')
            await peek(B); await B.click('[data-live=yes]'); await A.wait_for_timeout(15000)
            await A.screenshot(path=O+'fieldA.png'); await B.screenshot(path=O+'fieldB.png')
            for g in (A,B): print(g.url, '| wait:', await g.evaluate("(document.querySelector('#pvpwait')||{}).textContent"),'| role:', await g.evaluate("(document.querySelector('#pvprole')||{}).textContent"),'| leave goes to', await g.evaluate("document.querySelector('#quit').href"),'| errors',g.errs)
            await b.close()
    finally: srv.terminate()
asyncio.run(main())
