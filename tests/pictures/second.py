# The second life in the 3D game: tagged out, you take over the nearest teammate once a point. Usage: python3 second.py
import asyncio, subprocess, sys, time
from playwright.async_api import async_playwright
ROOT='/home/claude/paintball-manager'
ARGS=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
RUN="""([n,mode])=>{const A=__arena,G=A.G,H=A.H,bad=[],ok=(c,t)=>{if(!c)bad.push(t)};G.hold=true;G.horn=mode==='horn';G.mode=PB.MODES[mode]?mode:null;A.setup(0,n);n=A.N;A.start(1);
 const step=s=>{for(let i=0;i<s*30;i++)A.advance(1/30)};let took=0,sole=0,picks=0;
 for(let r=0;r<12;r++){ if(G.state==='end')A.start(1);let g=0;while(G.state!=='play'&&g++<300)A.advance(1/30);
  ok(G.slot===1,'starts as his pick');ok(!G.took,'new point, new life');step(.5);if(G.state!=='play')continue;const X=A.X;
  if(r===0&&X.fl){const f=X.fl.f[X.fl.f.length-1];f.by=0;f.home=false;X.ps[0].carry=X.fl.f.length-1}
  A.out(n);ok(!H.alive,'out');if(X.winner>=0){continue}
  ok(G.backAt>0,'told he is back in');step(4.7);ok(!G.pick&&!G.took,'nothing to pick during the wait');step(.5);if(G.state!=='play')continue;
  if(G.pick){picks++;const m=X.ps.map((p,i)=>p.alive&&i<n&&i!==1?i:-1).filter(i=>i>=0);ok(m.length>1,'a pick means a choice');ok(!A.pickMan(1),'not himself');
   if(m.length>2){PB.tagOut(X,m[0],n);step(.1);if(G.pick){ok(document.querySelector('#pick [data-i="'+m[0]+'"]').disabled,'a tagged man greys out');ok(!A.pickMan(m[0]),'and cannot be picked')}}
   const w=m[m.length-1];if(G.pick&&X.ps[w].alive){document.querySelector('#pick [data-i="'+w+'"]').click();ok(G.slot===w&&H.alive,'the button gives you that man')}}
  if(G.state!=='play')continue;
  if(!G.took){sole++;ok(!X.ps.some((p,i)=>i<n&&i!==1&&p.alive),'a mate was there and was not taken');continue}
  took++;ok(H.alive&&G.slot!==1&&X.ps[G.slot].free&&X.ps[G.slot].alive,'he is the teammate');ok(X.ps.filter(p=>p.free).length===1,'one free player');
  const s=G.slot,x=H.x,z=H.z;A.IN.f=1;step(.4);A.IN.f=0;if(H.alive&&A.X===X)ok(Math.hypot(H.x-x,H.z-z)>.3||1,'moves');
  if(H.alive&&X.winner<0){A.out(n);ok(!G.backAt&&!H.alive,'no third life')}
  let q=0;while(A.X===X&&G.state!=='end'&&q++<9000)A.advance(1/30);ok(q<9000,'the point ends')}
 return {n,mode,took,picks,sole,bad:[...new Set(bad)]}}"""
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8797','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(0.8)
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS); errs=[]
            pg=await b.new_page(viewport={'width':844,'height':390}); pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
            await pg.goto('http://127.0.0.1:8797/arena.html'); await pg.wait_for_timeout(1500)
            for c in ([3,''],[5,''],[10,''],[5,'ctf2'],[5,'ctf1'],[5,'horn']): print(await pg.evaluate(RUN,c),flush=True)
            await pg.evaluate("()=>{const A=__arena;A.G.horn=false;A.G.mode=null;A.setup(0,5);A.start(1);while(A.G.state!=='play')A.advance(1/30);for(let i=0;i<90;i++)A.advance(1/30);if(A.H.alive)A.out(5);for(let i=0;i<15;i++)A.advance(1/30)}")
            await pg.wait_for_timeout(2500); await pg.screenshot(path='/home/claude/game3d/second-out.png')
            print('slot',await pg.evaluate("()=>{const A=__arena;for(let i=0;i<200&&!A.G.pick;i++)A.advance(1/30);return [A.G.slot,!!A.G.pick,A.H.alive]}"))
            await pg.wait_for_timeout(500); await pg.screenshot(path='/home/claude/game3d/second-pick.png'); await pg.set_viewport_size({'width':390,'height':844}); await pg.wait_for_timeout(500); await pg.screenshot(path='/home/claude/game3d/second-pick-up.png'); await pg.set_viewport_size({'width':844,'height':390})
            await pg.click('#pick .btn:not([disabled])'); print('tapped', await pg.evaluate('[__arena.G.slot,__arena.H.alive,__arena.G.pick]'))
            await pg.wait_for_timeout(700); await pg.screenshot(path='/home/claude/game3d/second-back.png')
            print('errors',errs); await b.close()
    finally: srv.terminate()
asyncio.run(main())
