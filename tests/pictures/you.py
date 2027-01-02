# Pictures of World rankings, each way of ranking, phone and computer. The server is a stand-in: nothing real is called.
import asyncio, json, subprocess, sys, time
from playwright.async_api import async_playwright
ROOT='/home/claude/paintball-manager'; K='paintball-manager-v1'
def T(i,n,w,l,r,t,c): return dict(user_id=i,slot=1,name=n,color=c,wins=w,losses=l,titles=t,tier=t,rating=r,week=9)
ROWS=[T('a','Splash Bros',31,12,72,3,'#1d6fd1'),T('b','The Longest Team Name Ok',18,4,66,2,'#c2372a'),T('c','Mudslingers',2,0,44,0,'#2e8b57'),T('me','Eat My Paint',26,13,61,2,'#e0245e')]
SC=[dict(user_id='a',slot=1,g_tg=612,g_call=430,g_beat=880),dict(user_id='b',slot=1,g_tg=388,g_call=700,g_beat=None)]
YO=[dict(user_id='a',slot=1,you=[20,17,48,90,24,6,4,16,20,9]),dict(user_id='b',slot=1,you=[12,7,30,33,21,2,0,5,2,4])]
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8791','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(.8)
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
            for nm,w,h in [('phone',375,812),('desk',1440,900)]:
                cx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2 if w<500 else 1); pg=await cx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
                async def sb(r):
                    u=r.request.url; x=[]
                    if '/board?' in u and r.request.method=='GET': x=YO if 'slot,you' in u else SC if 'g_tg' in u else ROWS
                    await r.fulfill(status=200,content_type='application/json',headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'},body=json.dumps(x))
                await pg.route('**/*supabase.co/**',sb)
                await pg.goto('http://127.0.0.1:8791/index.html'); await pg.wait_for_timeout(500); await pg.wait_for_timeout(50)
                await pg.evaluate('v=>{window.__team=v}','Eat My Paint'); await pg.click('[data-act=start]')
                for _ in range(6):
                    for s in ['ob-skip','ob-pick','tour-skip','tip-ok','toast-ok','pop-ok','news-ok']:
                        e=await pg.query_selector('[data-act=%s]'%s)
                        if e and await e.is_visible(): await e.click()
                await pg.evaluate("""K=>{const S=JSON.parse(localStorage.getItem(K));S.wins=26;S.losses=13;S.trophies=[3,2,1,1,0,0];S.steps={town:1,tri:1,gate:1};S.unlocked=2;S.week=9;S.you={c:{m:14,w:11,pts:33,tags:48,outs:17},p:{m:5,w:3,pts:13,tags:16,outs:7}};S.best={tg:925,beat:1386};S.openSeen=3;S.moodSeen=1;S.seen={daylog:1,team:1,shop:1,staff:1,mood:1,events:1};localStorage.setItem(K,JSON.stringify(S));localStorage.setItem('paintball-manager-news','999');
                  localStorage.setItem('paintball-manager-account',JSON.stringify({at:'x',rt:'y',exp:Date.now()+9e6,id:'me',name:'Me'}))}""",K)
                await pg.reload(); await pg.wait_for_timeout(900)
                for _ in range(4):
                    for s in ['tip-ok','toast-ok','pop-ok','news-ok']:
                        e=await pg.query_selector('[data-act=%s]'%s)
                        if e and await e.is_visible(): await e.click()
                await pg.click('[data-tab=hq]')
                await pg.evaluate("document.querySelector('[data-act=rank][data-k=world]').click()"); await pg.wait_for_timeout(400)
                await pg.evaluate("document.querySelector('[data-act=rank][data-k=world]').click()"); await pg.wait_for_timeout(300)
                await pg.evaluate("document.querySelector('[data-act=board-by][data-k=kdr]').click()"); await pg.evaluate("document.querySelector('.lbrow.me .lbopen').click()"); await pg.wait_for_timeout(200)
                await pg.evaluate("document.querySelector('#rankcard').scrollIntoView({block:'center'})"); await pg.screenshot(path='/home/claude/game3d/hq-%s.png'%nm)
                print(nm,'shelf says',await pg.evaluate("(document.querySelector('.hqshelf')||{}).textContent"))
                await pg.evaluate("document.querySelector('.lbmore [data-act=room]').click()"); await pg.wait_for_timeout(900); await pg.screenshot(path='/home/claude/game3d/wall-%s.png'%nm)
                print('errors',errs); await cx.close()
            await b.close()
    finally: srv.terminate()
asyncio.run(main())
