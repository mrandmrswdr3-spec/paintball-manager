# Horn Run in the 3D game: plays whole points with you standing still, checks the page for errors, takes pictures.
import asyncio, subprocess, sys, time
from playwright.async_api import async_playwright
ROOT='/home/claude/paintball-manager'
ARGS=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server','8797','--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL)
    try:
        time.sleep(0.8)
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS)
            for name,vp in (('wide',{'width':1100,'height':700}),('phone',{'width':740,'height':360})):
                pg=await b.new_page(viewport=vp); errs=[]; pg.on('pageerror',lambda e:errs.append(str(e)[:300]))
                await pg.goto('http://127.0.0.1:8797/arena.html?horn=1'); await pg.wait_for_timeout(2500)
                await pg.screenshot(path=f'/home/claude/game3d/horn-menu-{name}.png')
                print(name,'menu: size row hidden',await pg.evaluate("document.querySelector('#m-size').hidden"),'| players',await pg.evaluate("__arena.N"),'| note',await pg.evaluate("document.querySelector('#m-note').textContent"))
                await pg.evaluate("__arena.G.hold=true; __arena.start(2)")
                # count in, then look at the ring from where you start
                await pg.evaluate("for(let i=0;i<120;i++)__arena.advance(0.05)"); await pg.wait_for_timeout(300)
                st=await pg.evaluate("({att:__arena.X.horn.att,who:__arena.X.horn.who,state:__arena.G.state,bar:document.querySelector('#horn span').textContent})"); print(name,'point 1',st)
                await pg.evaluate("__arena.renderer.render(__arena.scene,__arena.camera)") if False else None
                await pg.evaluate("__arena.G.hold=false"); await pg.wait_for_timeout(250); await pg.evaluate("__arena.G.hold=true"); await pg.screenshot(path=f'/home/claude/game3d/horn-start-{name}.png')
                # walk yourself to the dropped box / the ring by hand: put the carrier out, stand on the box, then in the ring
                await pg.evaluate("(()=>{const a=__arena,h=a.X.horn,c=a.X.ps[h.who];c.alive=false;a.H.x=(c.x-0.5)*a.W;a.H.z=(c.y-0.5)*a.L;for(let i=0;i<8;i++)a.advance(0.05)})()")
                print(name,'you took the box:',await pg.evaluate("__arena.X.horn.who===__arena.G.slot"),'|',await pg.evaluate("document.querySelector('#horn span').textContent"))
                await pg.evaluate("(()=>{const a=__arena,h=a.X.horn;a.H.x=(h.spot.x-0.5)*a.W+0.9;a.H.z=(h.spot.y-0.5)*a.L+0.6;a.H.yaw=0;for(let i=0;i<30;i++)a.advance(0.05)})()")
                await pg.evaluate("__arena.G.hold=false"); await pg.wait_for_timeout(250); await pg.evaluate("__arena.G.hold=true"); await pg.screenshot(path=f'/home/claude/game3d/horn-setting-{name}.png')
                print(name,'in the ring:',await pg.evaluate("document.querySelector('#horn span').textContent"),'| alive',await pg.evaluate("__arena.H.alive"))
                # then let whole matches play out with you standing wherever you are
                res=await pg.evaluate("""(()=>{const a=__arena,why={},out=[];let guard=0,shot=false;
                  for(let m=0;m<3;m++){ if(m)a.start(2); while(a.G.state!=='end'&&guard++<200000){const X=a.X,was=a.G.state;a.advance(0.05);if(was==='play'&&a.G.state==='over'){why[X.reason]=(why[X.reason]||0)+1;}}
                    out.push(a.G.score.join('-')); }
                  return {why,out,guard,end:document.querySelector('#e-eye').textContent};})()""")
                print(name,'three matches:',res)
                await pg.evaluate("__arena.G.hold=false"); await pg.wait_for_timeout(250); await pg.screenshot(path=f'/home/claude/game3d/horn-end-{name}.png')
                # an armed box seen by a defender
                await pg.evaluate("""(()=>{const a=__arena;a.G.hold=true;a.start(2);a.G.pt=1;a.start(2);a.G.pt=1;})()""")
                await pg.evaluate("""(()=>{const a=__arena;a.G.pt=1;a.G.state='over';a.G.until=0;a.G.score=[0,0];a.advance(0.05);for(let i=0;i<120;i++)a.advance(0.05);const h=a.X.horn;let g=0;while(!h.armed&&a.G.state==='play'&&g++<4000)a.advance(0.05);for(let i=0;i<10;i++)a.advance(0.05);if(a.H.alive){a.H.yaw=Math.atan2(-((h.bx-0.5)*a.W-a.H.x),-((h.by-0.5)*a.L-a.H.z));a.advance(0.02);}})()""")
                print(name,'defending:',await pg.evaluate("({att:__arena.X.horn.att,armed:__arena.X.horn.armed,state:__arena.G.state,bar:document.querySelector('#horn span').textContent})"))
                await pg.evaluate("__arena.G.hold=false"); await pg.wait_for_timeout(200); await pg.evaluate("__arena.G.hold=true"); await pg.screenshot(path=f'/home/claude/game3d/horn-armed-{name}.png')
                # back to the ordinary game: nothing of the mode left on screen
                await pg.goto('http://127.0.0.1:8797/arena.html?horn=0'); await pg.wait_for_timeout(1500)
                await pg.evaluate("document.querySelector('#m-mode [data-h=\"0\"]').click()"); await pg.evaluate("__arena.G.hold=true; __arena.start(1); for(let i=0;i<200;i++)__arena.advance(0.05)")
                print(name,'ordinary game: horn on X',await pg.evaluate("!!__arena.X.horn"),'| bar hidden',await pg.evaluate("document.querySelector('#horn').hidden"),'| ring shown',await pg.evaluate("__arena.HZ.g.visible"))
                print(name,'page errors:',errs); await pg.close()
            await b.close()
    finally: srv.terminate()
asyncio.run(main())
