# Pictures of the Complex page: the grounds and each room, phone and computer. Usage: complex.py [phone|wide] [level 1-3]
import asyncio, subprocess, sys, time
from playwright.async_api import async_playwright
ROOT='/home/claude/paintball-manager'; K='paintball-manager-v1'
MODE=sys.argv[1] if len(sys.argv)>1 else 'phone'; r_tall='tall' in sys.argv; LV=int(sys.argv[2]) if len(sys.argv)>2 else 2
CLEAR=['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]','[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=pop-ok]','[data-act=news-ok]']
async def clear(pg):
    for _ in range(5):
        for s in CLEAR:
            el=await pg.query_selector(s)
            if el and await el.is_visible(): await el.click()
        await pg.wait_for_timeout(40)
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8791','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(0.8)
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader'])
            pg=await b.new_page(viewport={'width':390,'height':1500 if r_tall else 844} if MODE=='phone' else {'width':1440,'height':900}); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:300])); pg.on('console',lambda m:errs.append(m.text[:300]) if m.type=='error' else None)
            await pg.goto('http://127.0.0.1:8791/index.html'); await pg.wait_for_timeout(500); await pg.wait_for_timeout(50)
            await pg.evaluate('v=>{window.__team=v}','Eat My Paint'); await pg.click('[data-act=start]'); await clear(pg)
            await pg.evaluate("""([K,LV])=>{const S=JSON.parse(localStorage.getItem(K));S.trophies=[3,3,2,1,1,LV>2?1:0];S.cash=3e6;S.steps={town:2,tri:2,gate:1,border:1,coast:1};S.unlocked=4;S.cash=126655;S.fans=[0,400,2500,9000][LV]||14000;S.merch=2;S.wins=76;S.losses=31;S.day=3;S.week=9;
              const base=S.players[0];['Beck Lindqvist','Gus Brandt','Ruby Okafor','Finn Zhang','Ivy Moss','Milo Reyes'].forEach((n,i)=>{const p=JSON.parse(JSON.stringify(base));p.id=100+i;p.name=n;p.num=0;S.players.push(p);S.jobs[p.id]='work'});
              S.cx={v:2,lv:{field:LV,stands:LV,conc:LV,gym:LV,shop:LV},jobs:LV==2?[{k:'shop',lv:3,at:Date.now()-6e6,to:Date.now()+9e6}]:[],crew:2,crowd:318,chef:LV>1?3:0,menu:[{k:'dog',d:LV>1?7.5:3},{k:'soda',d:1.5},{k:'nachos',d:9}],gate:LV>1?[{w:3,c:610,s:800,want:610},{w:7,c:800,s:800,want:1040}]:[],sold:[{k:'dog',d:4,n:90,m:270},{k:'soda',d:3,n:80,m:210}]};
              S.tlog={1:{T0:2,town:2,T1:1},2:{T1:1,tri:2,T2:1},3:{T2:1,gate:1,border:1,T3:1,coast:1,T4:1}};S.lgHist=[{yr:1,div:0,pos:2,w:6,l:3},{yr:2,div:1,pos:1,w:8,l:1}];if(S.lg)S.lg.yr=3;
              S.sponsors=['s0','s1'];S.noHelp=0;Object.assign(S.seen,{daylog:1,team:1,shop:1,staff:1,mood:1,events:1,cx:1});localStorage.setItem(K,JSON.stringify(S));localStorage.setItem('paintball-manager-news','999')}""",[K,LV])
            await pg.reload(); await pg.wait_for_timeout(800)
            await pg.evaluate("K=>{const S=JSON.parse(localStorage.getItem(K));S.lg.yr=3;S.lg.w=4;S.lg.l=1;localStorage.setItem(K,JSON.stringify(S))}",K); await pg.reload(); await pg.wait_for_timeout(600)
            await pg.add_style_tag(content='#pop,#toast,.confetti,[id*=pop],[class*=confetti],[class*=popup],#tour{display:none!important}'); await pg.click('[data-tab=cx]'); await pg.wait_for_timeout(2500)
            for r in ['out','food','stands','gym']:
                if r in ('food','stands'): await pg.evaluate("k=>document.querySelector('[data-act=cx-sel][data-k='+k+']').click()",'conc' if r=='food' else 'stands')
                else:
                    try: await pg.evaluate("k=>document.querySelector('[data-act=cx-room][data-k='+k+']').click()",r)
                    except Exception as e: print('no',r,errs); await pg.screenshot(path='/tmp/fail.png'); raise SystemExit
                await pg.wait_for_timeout(1800); await pg.evaluate("f=>{const c=document.querySelector('.cxcard');if(f&&c)c.scrollIntoView()}",r in ('food','stands'));
                await pg.screenshot(path='/home/claude/game3d/cx-%s%d-%s.png'%(MODE,LV,r),full_page=False)
                if r=='food': await (await pg.query_selector('.cxcard')).screenshot(path='/home/claude/game3d/cx-menu.png')
                print(r,'sideways overflow',await pg.evaluate("document.querySelector('#view').scrollWidth>document.querySelector('#view').clientWidth+2"))
            print('errors',errs); await b.close()
    finally: srv.terminate()
asyncio.run(main())
