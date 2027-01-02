# The Complex page and every room in it, phone and computer. Usage: rooms.py [phone|wide] [level] [which,which]
import asyncio, subprocess, sys, time, json
from playwright.async_api import async_playwright
ROOT='/home/claude/paintball-manager'; OUT='/home/claude/game3d/'; U='http://127.0.0.1:8807/index.html'
MODE=sys.argv[1] if len(sys.argv)>1 else 'phone'; LV=int(sys.argv[2]) if len(sys.argv)>2 else 3; ONLY=sys.argv[3].split(',') if len(sys.argv)>3 else None
TIPS="()=>{for(let i=0;i<10;i++)['[data-act=ob-skip]','[data-act=tour-skip]','[data-act=toast-ok]','[data-act=tip-ok]','[data-act=news-ok]','[data-act=pop-ok]'].forEach(s=>{const t=document.querySelector(s);if(t&&t.offsetParent)t.click()})}"
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8807','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(0.8)
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']); errs=[]
            m=await b.new_page(viewport={'width':390,'height':1150} if MODE=='phone' else {'width':1440,'height':900}); m.on('pageerror',lambda e:errs.append(str(e)[:400])); m.on('console',lambda c:errs.append(c.text[:300]) if c.type=='error' and 'ERR_' not in c.text and 'Failed to load' not in c.text else None)
            await m.goto(U); await m.evaluate("localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:false}))"); await m.goto(U)
            await m.wait_for_timeout(700)
            if await m.query_selector('[data-act=start]'): await m.evaluate("document.querySelector('[data-act=start]').click()")
            await m.evaluate(TIPS); await m.wait_for_timeout(300)
            st=json.loads(await m.evaluate("localStorage.getItem('paintball-manager-v1')")); [st.pop(k,None) for k in ('ob','obn','obPick','obLost')]; st.update(name='Eat My Paint',tour=None,open=0,wins=76,losses=31,trophies=[3,3,2,1,1,1 if LV>2 else 0],unlocked=5,cash=3000000,week=30,day=3,tut=True,fans=2400*LV,merch=2,steps={'town':2,'tri':2,'gate':1,'border':1,'coast':1},form=[1,0,1,1,1],you={'c':{'m':22,'w':15,'pts':51,'tags':96,'outs':31},'p':{'m':4,'w':1,'pts':9,'tags':7,'outs':8}},pb={'tg':34,'call':8,'beat':12})
            base=st['players'][0]; names=['Beck Lindqvist','Gus Brandt','Ruby Okafor','Finn Zhang','Ivy Moss','Milo Reyes','Theo Park']
            for i,n in enumerate(names): st['players'].append({**json.loads(json.dumps(base)),'id':300+i,'name':n,'pref':'FMB'[i%3],'num':0})
            st['players'][4]['inj']={'n':'Sore knee','k':'spd','w':2}
            for i,q in enumerate(st['players']): q['car']={'m':30,'w':20,'pts':80,'tags':60+i*9,'outs':40}
            st['gear'].update(cleats=3,mask=3,jersey=2,pants=2); st['staff'].update(trainer=3,coach=3,scout=2); st['hired']=dict(st.get('hired') or {},trainer=3,coach=3,scout=2); st['crew']=dict(st.get('crew') or {},trainer={'n':'Dana Reed','lv':3,'xp':0})
            st['markers']=[{'id':i+1,'pid':q['id'],'model':'m'+str(1+i%5),'barrel':'b'+str(i%5),'feeder':'f'+str(i%5),'trigger':'t'+str(i%4),'tank':'k'+str(i%5),'scope':'s0'} for i,q in enumerate(st['players'])]
            st['cx']={'v':2,'lv':{k:LV for k in ['field','stands','conc','gym','shop']},'jobs':[],'crew':2}
            await m.evaluate("()=>{const r=PB.rng(9),t=()=>Array.from({length:5},()=>({spd:65,acc:60,sta:65,tw:50,com:50})),P=PB.simulatePoint(t(),t(),'hold','flank',r),c=v=>String.fromCharCode(40+Math.round(Math.max(0,Math.min(1,v))*80));localStorage.setItem('paintball-manager-film',JSON.stringify({v:1,slot:'1',n:5,dt:.5,cap:'WON 2–1  v Gulf Coast Heat',bk:PB.bunkers(null,5).map(b=>[b.x,b.y,b.kind]),fr:P.frames.map(f=>f.pos.map((p,i)=>c(p[0])+c(p[1])+(f.alive[i]?'a':'x')).join(''))}))}")
            await m.evaluate("s=>{localStorage.setItem('paintball-manager-v1',s);localStorage.setItem('paintball-manager-news','9999')}",json.dumps(st)); await m.goto(U); await m.wait_for_timeout(600); await m.evaluate(TIPS)
            await m.add_style_tag(content='#pop,#toast,.newsover,[class*=confetti]{display:none!important}')
            await m.evaluate("document.querySelector('[data-tab=cx]').click()"); await m.evaluate(TIPS)
            click=lambda s:m.evaluate("s=>{const e=document.querySelector(s);if(!e)throw new Error('missing '+s);e.click()}",s)
            steps=[('out','[data-act=cx-room][data-k=out]',14000),('stands','[data-act=cx-sel][data-k=stands]',5000),('gym','[data-act=cx-room][data-k=gym]',4000),('locker','[data-act=cx-room][data-k=locker]',14000),('mine','.lockers button:nth-child(1)',4000),('tv','[data-act=cx-tv][data-k=film]',12000),('trophy','[data-act=cx-room][data-k=trophy]',4000),('team','[data-act=cx-wall][data-k=team]',4000),('me','[data-act=cx-wall][data-k=me]',4000),('office','[data-act=cx-room][data-k=office]',500)]
            for n,s,w in steps:
                if ONLY and n not in ONLY: continue
                if n in('mine','tv') and ONLY: await click('[data-act=cx-room][data-k=locker]'); await m.wait_for_timeout(9000)
                if n in('team','me') and ONLY: await click('[data-act=cx-room][data-k=trophy]'); await m.wait_for_timeout(1500)
                await click(s); await m.wait_for_timeout(w); await m.screenshot(path=OUT+f'rm-{MODE}{LV}-{n}.png'); print(n,'sideways',await m.evaluate("document.querySelector('#view').scrollWidth-document.querySelector('#view').clientWidth"),'3D',await m.evaluate("!!document.querySelector('.site.on3d')"),flush=True)
            print('errors',errs[:6]); await b.close()
    finally: srv.terminate()
asyncio.run(main())
