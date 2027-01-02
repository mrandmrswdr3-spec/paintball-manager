# Pictures of Top players, phone and computer.
import asyncio, json, subprocess, sys, time
from playwright.async_api import async_playwright
ROOT='/home/claude/paintball-manager'; K='paintball-manager-v1'
def T(i,n,w,l,r,t,c): return dict(user_id=i,slot=1,name=n,color=c,wins=w,losses=l,titles=t,tier=t,rating=r,week=9)
ROWS=[T('a','Splash Bros',31,12,72,3,'#1d6fd1'),T('b','The Longest Team Name Ok',18,4,66,2,'#c2372a'),T('c','Mudslingers',2,0,44,0,'#2e8b57'),T('me','Eat My Paint',26,13,61,2,'#e0245e')]
SC=[dict(user_id='a',slot=1,g_tg=612,g_call=430,g_beat=880),dict(user_id='b',slot=1,g_tg=388,g_call=700,g_beat=None)]
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8793','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(.8)
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
            for nm,w,h in [('phone',375,812),('desk',1440,900)]:
                cx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2 if w<500 else 1); pg=await cx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
                async def sb(r):
                    u=r.request.url; x=[]
                    if '/board?' in u and r.request.method=='GET': x=SC if 'g_tg' in u else ROWS
                    await r.fulfill(status=200,content_type='application/json',headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'},body=json.dumps(x))
                await pg.route('**/*supabase.co/**',sb)
                await pg.goto('http://127.0.0.1:8793/index.html'); await pg.wait_for_timeout(500); await pg.wait_for_timeout(50)
                await pg.evaluate('v=>{window.__team=v}','Eat My Paint'); await pg.click('[data-act=start]')
                for _ in range(6):
                    for s in ['ob-skip','ob-pick','tour-skip','tip-ok','toast-ok','pop-ok','news-ok']:
                        e=await pg.query_selector('[data-act=%s]'%s)
                        if e and await e.is_visible(): await e.click()
                await pg.evaluate("""K=>{const S=JSON.parse(localStorage.getItem(K));S.wins=26;S.losses=13;S.trophies=[1,1,0,0,0,0];S.unlocked=2;S.players.forEach((p,i)=>{p.spd=55+i*3;p.acc=58;p.sta=52;p.soc=900;p.car={m:39,w:26,pts:95,tags:70+i*20,outs:52,surv:43,t:8,tw:2}});S.openSeen=3;S.moodSeen=1;S.seen={daylog:1,team:1,shop:1,staff:1,mood:1,events:1};localStorage.setItem(K,JSON.stringify(S));localStorage.setItem('paintball-manager-news','999');
                  localStorage.setItem('paintball-manager-account',JSON.stringify({at:'x',rt:'y',exp:Date.now()+9e6,id:'me',name:'Me'}))}""",K)
                await pg.reload(); await pg.wait_for_timeout(900)
                for _ in range(4):
                    for s in ['tip-ok','toast-ok','pop-ok','news-ok']:
                        e=await pg.query_selector('[data-act=%s]'%s)
                        if e and await e.is_visible(): await e.click()
                await pg.click('[data-tab=hq]'); await pg.wait_for_timeout(200)
                await pg.evaluate("document.querySelector('#rankcard [data-act=top-go]').click()"); await pg.wait_for_timeout(300)
                await pg.click('[data-act=rec-tab][data-k=free]'); await pg.wait_for_timeout(200); await pg.screenshot(path='/home/claude/game3d/top-%s-free.png'%nm)
                print('tabs cut off',await pg.evaluate("[...document.querySelectorAll('#view .seg button')].some(b=>b.scrollWidth>b.clientWidth+1)"))
                await pg.click('[data-act=team-tab][data-k=players]'); await pg.wait_for_timeout(200); await pg.screenshot(path='/home/claude/game3d/top-%s-team.png'%nm)
                await pg.click('[data-act=team-tab][data-k=recruits]'); await pg.click('[data-act=rec-tab][data-k=top]')
                for k in ['ovr','kd','fame']:
                    await pg.evaluate("k=>document.querySelector('[data-act=top-by][data-k='+k+']').click()",k)
                    if k=='kd': await pg.evaluate("document.querySelector('.tprow').open=true")
                    await pg.evaluate("document.querySelector('#view').scrollTop=0"); await pg.wait_for_timeout(200)
                    print(nm,k,'sideways',await pg.evaluate("document.querySelector('#view').scrollWidth>document.querySelector('#view').clientWidth+2"))
                    await pg.screenshot(path='/home/claude/game3d/top-%s-%s.png'%(nm,k))
                print('errors',errs); await cx.close()
            await b.close()
    finally: srv.terminate()
asyncio.run(main())
