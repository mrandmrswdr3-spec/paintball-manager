# A flag tournament in the manager, on a phone: enter it, coach a match to the end, then Sim the next. Pictures; page errors printed.
import asyncio, subprocess, sys, time, json
from playwright.async_api import async_playwright
ROOT='/home/claude/paintball-manager'; OUT='/home/claude/game3d/'; U='http://127.0.0.1:8799/index.html'
TIPS="""()=>{for(let i=0;i<8;i++)['[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=tour-skip]','[data-act=news-ok]'].forEach(s=>{const t=document.querySelector(s);if(t)t.click()})}"""
CLICK="s=>{const b=document.querySelector(s);if(!b)return false;b.click();return true}"
async def main(step):
    srv=subprocess.Popen([sys.executable,'-m','http.server','8799','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(0.8)
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']); errs=[]
            pg=await b.new_page(viewport={'width':390,'height':844}); pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
            await pg.goto(U); await pg.evaluate("localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:false}))"); await pg.goto(U)
            await pg.evaluate('v=>{window.__team=v}','Bayou Bandits'); await pg.evaluate(CLICK,'[data-act=start]')
            for s in ('[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]'): await pg.evaluate(CLICK,s)
            await pg.wait_for_timeout(500)
            async def tweak(js):
                st=await pg.evaluate("()=>{const K='paintball-manager-v1',s=JSON.parse(localStorage.getItem(K));("+js+")(s);return JSON.stringify(s)}")
                await pg.add_init_script("if(!sessionStorage.getItem('tw%d')){sessionStorage.setItem('tw%d','1');localStorage.setItem('paintball-manager-v1',%s)}"%(n[0],n[0],json.dumps(st))); n[0]+=1; await pg.goto(U); await pg.wait_for_timeout(500); await pg.evaluate(TIPS)
            n=[1]
            await tweak("s=>{s.open=0;s.wins=5;s.trophies=[1,1,1,0,0,0];s.unlocked=3;s.cash=60000;s.week=3;s.day=2;s.steps={town:1,tri:1,gate:1,border:1};const m=s.players[0];while(s.players.length<7){const q=JSON.parse(JSON.stringify(m));q.id='x'+s.players.length;q.name='Sam Extra'+s.players.length;s.players.push(q)}s.players.forEach(p=>{p.spd=80;p.acc=80;p.sta=80;p.health=100})}")
            await tweak("s=>{s.day=2;s.week=3}")
            await pg.evaluate(CLICK,'[data-tab=events]'); await pg.evaluate(TIPS)
            print('cards:',await pg.evaluate("[...document.querySelectorAll('.tag.gold')].map(t=>t.textContent.trim())")); print('entered',await pg.evaluate(CLICK,f'[data-act=step][data-id={step}]')); await pg.wait_for_timeout(300); await pg.evaluate(TIPS); await pg.screenshot(path=OUT+'ft-door.png')
            print('view:',(await pg.inner_text('#view'))[:260].replace('\n',' | ')); print('coach',await pg.evaluate(CLICK,'[data-act=coach]')); await pg.wait_for_timeout(700); print('tips showing',await pg.evaluate("[...document.querySelectorAll('[data-act=tip-ok],[data-act=toast-ok],[data-act=tour-skip],[data-act=news-ok]')].map(b=>b.dataset.act+' '+!!b.offsetParent)")); await pg.screenshot(path=OUT+'ft-setup.png')
            acts=set(); shot=0
            for i in range(400):
                a=await pg.evaluate("[...document.querySelectorAll('button[data-act]')].filter(b=>b.offsetParent&&!b.disabled).map(b=>b.dataset.act)"); acts|=set(a)
                if i in (6,24,60): await pg.screenshot(path=OUT+f'ft-play{shot}.png'); shot+=1
                if 'match-close' in a: break
                for k in ('coach-go','call-go','tut-skip'):
                    if k in a: await pg.evaluate(CLICK,f'[data-act={k}]'); break
                await pg.wait_for_timeout(250)
            print('buttons seen',sorted(acts)); print('steps',i,'text',(await pg.evaluate("document.body.innerText"))[:500].replace('\n',' | ')); await pg.screenshot(path=OUT+'ft-end.png'); print('errors',errs); await b.close()
    finally: srv.terminate()
asyncio.run(main(sys.argv[1] if len(sys.argv)>1 else 'border'))
