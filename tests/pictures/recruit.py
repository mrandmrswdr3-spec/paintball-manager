# Pictures of the scout's desk, free agents and the stats table, phone and computer.
import asyncio, json, subprocess, sys, time
from playwright.async_api import async_playwright
ROOT='/home/claude/paintball-manager'; K='paintball-manager-v1'
def T(i,n,w,l,r,t,c): return dict(user_id=i,slot=1,name=n,color=c,wins=w,losses=l,titles=t,tier=t,rating=r,week=9)
ROWS=[T('a','Splash Bros',31,12,72,3,'#1d6fd1'),T('b','The Longest Team Name Ok',18,4,66,2,'#c2372a'),T('c','Mudslingers',2,0,44,0,'#2e8b57'),T('me','Eat My Paint',26,13,61,2,'#e0245e')]
SC=[dict(user_id='a',slot=1,g_tg=612,g_call=430,g_beat=880),dict(user_id='b',slot=1,g_tg=388,g_call=700,g_beat=None)]
SQ=[dict(user_id='a',slot=1,name='Splash Bros',color='#1d6fd1',tier=3,squad=[['Rocket','F',23,78,70,69,43,31,105,120,70,3,840],['Comet Carl','M',21,66,71,76,43,31,105,88,80,3,760],['Big Blue','B',26,60,82,70,43,31,105,140,82,3,905]]),dict(user_id='b',slot=1,name='Mudslingers',color='#2e8b57',tier=1,squad=[['Ziggy','F',20,61,55,58,22,12,54,40,44,1,210],['Waffles','B',19,50,64,57,22,12,54,51,39,1,240]])]
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8795','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(.8)
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox'])
            for nm,w,h in [('phone',375,812),('desk',1440,900)]:
                cx=await b.new_context(viewport={'width':w,'height':h},device_scale_factor=2 if w<500 else 1); pg=await cx.new_page(); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:200]))
                async def sb(r):
                    u=r.request.url; x=[]
                    if '/board?' in u and r.request.method=='GET': x=SQ if 'squad' in u else SC if 'g_tg' in u else ROWS
                    await r.fulfill(status=200,content_type='application/json',headers={'access-control-allow-origin':'*','access-control-allow-headers':'*','access-control-allow-methods':'*'},body=json.dumps(x))
                await pg.route('**/*supabase.co/**',sb)
                await pg.goto('http://127.0.0.1:8795/index.html'); await pg.wait_for_timeout(500); await pg.click('[data-act=ok-notrack]')
                await pg.fill('#team-name','Eat My Paint'); await pg.click('[data-act=start]')
                for _ in range(6):
                    for s in ['ob-skip','ob-pick','tour-skip','tip-ok','toast-ok','pop-ok','news-ok']:
                        e=await pg.query_selector('[data-act=%s]'%s)
                        if e and await e.is_visible(): await e.click()
                await pg.evaluate("""K=>{const S=JSON.parse(localStorage.getItem(K));S.wins=26;S.losses=13;S.trophies=[1,1,1,0,0,0];S.unlocked=2;S.cash=40000;S.players.forEach((p,i)=>{p.spd=55+i*3;p.acc=58;p.sta=52;p.soc=900;p.car={m:39,w:26,pts:95,tags:70+i*20,outs:52,surv:43,t:8,tw:2}});S.openSeen=3;S.moodSeen=1;S.seen={daylog:1,team:1,shop:1,staff:1,mood:1,events:1};PB.worldLoad(null);const r=PB.rng(9);for(let y=0;y<3;y++){const T=[0,1,2,3,4,5].map(d=>PB.worldDiv(d).map(x=>x.i));for(let k=0;k<8;k++)T.forEach(c=>{PB.worldPlay(c[0],c[1+k%3],r);});if(y<2)PB.worldSeason(r)}S.world=PB.worldPack();
 S.lg={yr:3,div:2,wk:4,rivals:PB.worldDiv(2).map((x,i)=>({name:x.name,style:x.style,players:PB.worldTeam(x.i,5).players,drop:2,rating:60,world:x.i,w:3-i,l:i})),sched:[0,1,2,3,1,2,3,0],w:2,l:1,sp:null,invite:null,champ:0,res:[1,1,0]};S.week=30;S.hired.scout=S.staff.scout=2;S.crew={scout:{n:'Dana Field',lv:2,xp:0}};
 S.wnews={wk:29,l:['Wedge Dust won the World League.','New in your league: Kneepad Kings and Paint Vipers.','Elio Ueda of Fifty Dogs retired at 36 with 183 tags.','Back Line Bruisers signed Jory Northcutt from Wedge Dust.']};S.paper={wk:29,k:'league',ev:'State League',ti:2,won:1,fin:'League match',r:[{n:'League match',o:'Tarp City',a:2,b:1,w:1}],star:{n:'Nova',k:4},champ:''};localStorage.setItem(K,JSON.stringify(S));localStorage.setItem('paintball-manager-news','999');
                  localStorage.setItem('paintball-manager-account',JSON.stringify({at:'x',rt:'y',exp:Date.now()+9e6,id:'me',name:'Me'}))}""",K)
                await pg.reload(); await pg.wait_for_timeout(900)
                for _ in range(4):
                    for s in ['tip-ok','toast-ok','pop-ok','news-ok']:
                        e=await pg.query_selector('[data-act=%s]'%s)
                        if e and await e.is_visible(): await e.click()
                await pg.click('[data-tab=team]'); await pg.click('[data-act=team-tab][data-k=recruits]'); await pg.wait_for_timeout(300)
                for s in ['tip-ok','toast-ok','pop-ok']:
                    for _ in range(9):
                        e=await pg.query_selector('[data-act=%s]'%s)
                        if e and await e.is_visible(): await e.click()
                await pg.evaluate("document.querySelector('#view').scrollTop=0"); await pg.screenshot(path='/home/claude/game3d/rec-%s-free.png'%nm)
                await pg.evaluate("document.querySelector('#recruits').scrollIntoView()"); await pg.wait_for_timeout(200); await pg.screenshot(path='/home/claude/game3d/rec-%s-cards.png'%nm)
                await pg.click('[data-act=rec-tab][data-k=top]'); await pg.wait_for_timeout(200)
                await pg.evaluate("document.querySelector('#topcard [data-act=board-cpu]').click()"); await pg.wait_for_timeout(200); await (await pg.query_selector('#topcard')).screenshot(path='/home/claude/game3d/real-%s.png'%nm); await pg.evaluate("document.querySelector('#topcard [data-act=board-cpu]').click()")
                await pg.evaluate("document.querySelector('#view').scrollTop=0"); await pg.screenshot(path='/home/claude/game3d/rec-%s-topfirst.png'%nm); await pg.evaluate("document.querySelector('#topcard').scrollIntoView()"); await pg.evaluate("document.querySelectorAll('.tptab [data-act=top-open]')[40].scrollIntoView({block:'center'})")
                y=await pg.evaluate("document.querySelector('.tpwrap').scrollTop"); await pg.evaluate("document.querySelectorAll('.tptab [data-act=top-open]')[41].click()"); await pg.wait_for_timeout(200)
                print(nm,'kept place',y>0 and y==await pg.evaluate("document.querySelector('.tpwrap').scrollTop"),'sideways',await pg.evaluate("document.querySelector('#view').scrollWidth>document.querySelector('#view').clientWidth+2"))
                await pg.evaluate("document.querySelector('#topcard').scrollIntoView()"); await pg.screenshot(path='/home/claude/game3d/rec-%s-top.png'%nm)
                if w<500: await pg.evaluate("document.querySelector('.tpwrap').scrollLeft=330"); await pg.screenshot(path='/home/claude/game3d/rec-phone-right.png')
                print('errors',errs); await cx.close()
            await b.close()
    finally: srv.terminate()
asyncio.run(main())
