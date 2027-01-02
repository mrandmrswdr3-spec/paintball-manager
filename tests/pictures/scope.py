# The scope and the auto-fire switch, with real keys, mouse buttons and touches. Usage: python3 scope.py <folder of the game> <port> <picture folder>
import asyncio, subprocess, sys, time
from playwright.async_api import async_playwright
ROOT,PORT,OUT=sys.argv[1:4]
ARGS=['--no-sandbox','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist']
SET="""(d)=>{const A=__arena,H=A.H,f=A.F[A.N];if(A.COL.length){let b=-1;for(let x=-A.W/2+1;x<A.W/2-1;x+=.25){const z=A.L/2-2,r=Math.min(...A.COL.filter(c=>c.z<z+1&&c.z>z-34).map(c=>Math.abs(c.x-x)-c.hx));if(r>b){b=r;window.X0=x}}}A.COL.length=0;clearInterval(window.q);H.x=window.X0||0;H.z=A.L/2-2;H.yaw=0;H.pitch=Math.atan2(1.15-1.6,d);
 window.q=setInterval(()=>{H.alive=true;H.paint=200;A.X.ps.forEach((p,i)=>{if(i!==A.G.slot){p.alive=i===A.N;A.F[i].g.visible=i===A.N;A.F[i].dead=i!==A.N}});f.px=f.cx=f.x=H.x;f.pz=f.cz=f.z=H.z-d;f.moving=false;f.dieAt=0;A.G.acc=-1e9;A.G.state='play'},1)}"""
S="()=>({up:__arena.IN.scope===true,fov:+__arena.camera.fov.toFixed(1),paint:__arena.G.used||0,fire:__arena.IN.fire,yaw:+__arena.H.yaw.toFixed(3)})"
bad=0
def ok(n,c,x=''):
    global bad; bad+=0 if c else 1; print('ok  ' if c else 'FAIL',n,x)
async def main():
    srv=subprocess.Popen([sys.executable,'-m','http.server',PORT,'--bind','127.0.0.1'],cwd=ROOT,stdout=subprocess.DEVNULL,stderr=subprocess.DEVNULL); time.sleep(.8)
    try:
        async with async_playwright() as p:
            b=await p.chromium.launch(executable_path='/usr/bin/google-chrome',args=ARGS); errs=[]
            async def js(r): await r.fulfill(body=open(ROOT+'/arena.js').read().replace('window.__arena = { ','window.__arena = { camera, ',1),content_type='text/javascript')
            async def open_(**k):
                c=await b.new_context(**k); pg=await c.new_page(); pg.on('pageerror',lambda e:errs.append(str(e)[:300])); await pg.route('**/arena.js*',js); await pg.goto(f'http://127.0.0.1:{PORT}/arena.html'); await pg.wait_for_timeout(1500); return pg
            pg=await open_(viewport={'width':1200,'height':700}); st=lambda:pg.evaluate(S); w=pg.wait_for_timeout
            ok('auto-fire starts off',(await pg.inner_text('#m-auto')).lower()=='auto-fire: off'); await pg.screenshot(path=OUT+'/menu.png')
            await pg.evaluate("()=>{const A=__arena;A.team.mute=true;A.setup(0,5);A.team.pl.forEach(p=>{p.scope=2});A.start(1)}"); await w(4500); await pg.evaluate(SET,30.5); await w(200)
            await pg.screenshot(path=OUT+'/plain.png'); await pg.keyboard.press('q'); await w(600); s=await st(); ok('Q puts it up, 2x',s['up'] and abs(s['fov']-39.9)<.3,s); await pg.screenshot(path=OUT+'/scope.png')
            ok('no paint used yet',s['paint']==0); await pg.keyboard.press('q'); await w(600); s=await st(); ok('Q again puts it down',not s['up'] and s['fov']==72,s)
            await pg.keyboard.down('q'); await w(700); u=await st(); await pg.keyboard.up('q'); await w(100); ok('holding Q, let go drops it',u['up'] and not (await st())['up'],[u,await st(),await pg.evaluate('()=>[__arena.IN.scopeAt,__arena.IN.scopeUp,performance.now()]')])
            await pg.keyboard.press('q'); await w(300); await pg.keyboard.down('w'); await w(900); s=await st(); ok('running drops it',not s['up'],s); await pg.keyboard.press('q'); await w(200); a=(await st())['up']; await pg.keyboard.up('w'); await w(400); ok('asked for on the run: waits for the stop',not a and (await st())['up']); await pg.keyboard.press('q'); await w(100)
            await pg.evaluate(SET,30.5); await pg.mouse.move(600,350); await pg.mouse.down(button='right'); await w(600); u=await st(); await pg.mouse.down(); await w(300); f=await st(); await pg.mouse.up(); await w(100); g=await st(); await pg.mouse.up(button='right'); await w(200); e=await st()
            ok('right button holds the scope',u['up'] and not e['up'],[u,e]); ok('left button shoots while the right is held',f['fire'] and f['paint']>0 and not g['fire'],f)
            await pg.evaluate("()=>{clearInterval(window.q);__arena.G.used=0}"); await pg.evaluate(SET,15); await w(700); ok('auto-fire off: does not shoot',(await st())['paint']==0)
            await pg.evaluate("()=>{document.querySelector('#m-auto').click();__arena.G.used=0}"); await w(700); s=await st(); ok('auto-fire on: shoots a man under the crosshair',s['paint']>1,s)
            await pg.evaluate("()=>{__arena.H.yaw=1.2;__arena.G.used=0}"); await w(500); ok('auto-fire on, nobody there: holds',(await st())['paint']==0); await pg.reload(); await w(1500); ok('the switch is remembered',(await pg.inner_text('#m-auto')).lower()=='auto-fire: on')
            await pg.evaluate("()=>{const A=__arena;clearInterval(window.q);A.team.mute=true;A.setup(0,5);A.team.pl.forEach(p=>{p.scope=1});A.start(1)}"); await w(4200); await pg.evaluate(SET,30); await pg.keyboard.press('q'); await w(500); s=await pg.evaluate(S); ok('no scope fitted: no zoom, no button',not s['up'] and s['fov']==72 and await pg.evaluate("()=>document.querySelector('#sbtn').hidden"),s)
            pg=await open_(viewport={'width':844,'height':390},has_touch=True,is_mobile=True,device_scale_factor=2); w=pg.wait_for_timeout; ok('phone: no auto-fire switch',not await pg.is_visible('#m-auto'))
            await pg.evaluate("()=>{const A=__arena;A.team.mute=true;A.setup(0,5);A.team.pl.forEach(p=>{p.scope=2});A.start(1)}"); await w(4500); await pg.evaluate(SET,30.5); await pg.screenshot(path=OUT+'/phone.png'); r=await pg.evaluate("()=>{const r=document.querySelector('#sbtn').getBoundingClientRect();return [r.x+r.width/2,r.y+r.height/2]}")
            await pg.touchscreen.tap(*r); await w(600); s=await pg.evaluate(S); ok('phone: the button puts it up',s['up'],s); await pg.evaluate("()=>{__arena.H.pitch=Math.atan2(1.15-1.6,30.5)}"); await w(100); await pg.screenshot(path=OUT+'/phone-scope.png')
            await pg.touchscreen.tap(*r); await w(400); ok('phone: and down',not (await pg.evaluate(S))['up']); ok('no page errors',not errs,errs[:3]); await b.close()
    finally: srv.terminate()
asyncio.run(main()); sys.exit(1 if bad else 0)
