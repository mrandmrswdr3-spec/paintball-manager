const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const src=f=>fs.readFileSync(f,'utf8');
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const store={};let skew=0;
function boot(){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.matchMedia=()=>({matches:true});w.addEventListener('error',e=>errs.push(e.message));for(const k in store)w.localStorage.setItem(k,store[k]);w.HTMLMediaElement.prototype.play=()=>Promise.resolve();const real=w.Date.now.bind(w.Date);w.Date.now=()=>real()+skew;}});
  const w=dom.window,d=w.document;return {w,d,errs,click:s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()},has:s=>!!d.querySelector(s),text:()=>d.querySelector('#view').textContent,keep(){for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);store[k]=w.localStorage.getItem(k)}}};}
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
const K='paintball-manager-v1';
let force=null;
let g=boot();const PB=g.w.PB;g.d.querySelector('#team-name').value='Bayou Bandits';g.click('[data-act=start]');
['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]'].forEach(s=>{if(g.has(s))g.click(s)});
const S=()=>JSON.parse(g.w.localStorage.getItem(K));
const reboot=st=>{store[K]=JSON.stringify(st);g=boot()};
const tips=()=>{for(let i=0;i<8;i++){['[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=tour-skip]'].forEach(s=>{const t=g.d.querySelector(s);if(t)t.click()})}};
const KIND=['L','L','C','L','L','S','L','L','T','L','L','G'];
// engine: the plan
// a league week, day 2: four days free
const play=()=>{for(let i=0;i<60&&S().tour&&!S().tour.done;i++){tips();g.click('[data-tab=events]');tips();const b=g.d.querySelector('[data-act=sim]');if(!b)break;b.click();if(g.has('[data-act=match-close]'))g.click('[data-act=match-close]');tips();}};
{let st=S();st.trophies=[1,1,1,0,0,0];st.unlocked=3;st.cash=40000;st.week=3;st.day=2;reboot(st);tips();st=S();st.lg.wk=1;st.day=2;st.week=3;reboot(st);tips();
 ok(!g.has('#weekstrip')&&g.has('#todayhq')&&/Today is Tuesday/.test(g.text())&&/Season standings/.test(g.text()),'HQ says what day it is and shows the league table; the week card is gone');
 g.click('[data-tab=team]');tips();ok(g.has('#teamday')&&['train','work','rest'].every(k=>g.has('#teamday [data-act=day-all][data-k='+k+']'))&&/Today is Tuesday/.test(g.text()),'Team says what day it is and can set everyone at once');
 {const ps=S().players,a=ps[0].id,b=ps[1].id,c=ps[2].id,cell=(id,j)=>'#teamday [data-act=job][data-id="'+id+'"][data-j='+j+']',on=(id,j)=>g.d.querySelector(cell(id,j)).getAttribute('aria-pressed')==='true';
  ok(g.d.querySelectorAll('#teamday .trow:not(.thead)').length===ps.length&&!g.has('.rtab')&&!g.has('details.byhand')&&!g.has('.sqday'),'one row a player, and the three older ways to set a day are gone');
  ok(g.d.querySelectorAll('#teamday .tcell u').length===ps.length*4&&!/\bfull\b/i.test(g.d.querySelector('#teamday').textContent),'every stat and health has a number and a bar, never "full"');
  ok(!g.has('.tcell.coach')&&!g.has('[data-act=day-all][data-k=coach]'),'no coach hired, no advice');
  g.click('#teamday [data-act=day-all][data-k=work]');tips();g.click(cell(a,'sta'));tips();g.click(cell(b,'acc'));tips();g.click(cell(c,'acc'));tips();g.click(cell(c,'rest'));tips();
  ok(on(a,'sta')&&on(b,'acc')&&on(c,'rest')&&S().day===2,'a tap picks what he does, and nothing has run yet');
  const cash=S().cash,h=S().players[2].health;g.click('#teamday [data-act=runday]');tips();const z=S();
  ok(z.day===3&&z.cash>cash&&/Today is Wednesday/.test(g.text()),'Run spends the day: workers are paid, now Wednesday');
  ok(on(a,'sta')&&on(b,'acc'),'his picks are still there the next day');ok(on(c,'acc')&&z.players[2].health>=h,'a rest lasts one day, then he is back on what he was doing');
  g.keep();g=boot();tips();g.click('[data-tab=team]');tips();ok(on(a,'sta')&&on(b,'acc'),'and after closing the game');
  let q=S();q.hired=Object.assign({},q.hired,{coach:2});q.staff=Object.assign({},q.staff,{coach:2});q.players[0].health=40;q.players[1].spd=97;q.players[1].health=90;q.jobs[b]='spd';const cash2=q.cash;reboot(q);tips();g.click('[data-tab=team]');tips();
  ok(g.d.querySelectorAll('#teamday .tcell.coach').length===ps.length,'a coach marks one thing for every player, bench too');ok(g.d.querySelector(cell(a,'rest')).classList.contains('coach'),'and rests a tired one');
  ok(g.d.querySelector(cell(b,'spd')).disabled&&/97/.test(g.d.querySelector(cell(b,'spd')).textContent),'a stat at the top shows its number and cannot be picked');
  g.click('#teamday [data-act=day-all][data-k=coach]');tips();ok([...g.d.querySelectorAll('#teamday .tcell.coach')].every(x=>x.getAttribute('aria-pressed')==='true')&&S().day===3,'Coach sets the whole team to his picks without spending the day');
  g.click(cell(a,'work'));tips();ok(on(a,'work'),'and one can still be changed');
  q=S();q.jobs[b]='spd';reboot(q);tips();g.click('[data-tab=team]');tips();g.click('#teamday [data-act=runday]');tips();ok(S().jobs[b]==='work'&&S().players[1].spd===97,'nobody spends a day training a stat that is at the top');
  if(g.has('[data-act=drill-open]')){g.click('[data-act=drill-open]');ok(g.d.querySelectorAll('[data-act=day-drill]').length===3,'a drill can still be played for the bonus')}else throw new Error('FAIL: no drill offered');
  }{let r=S();r.day=2;reboot(r);tips();}
 g.click('[data-tab=events]');tips();ok(g.has('#daybar'),'the week runs along the top of Events');
 g.click('[data-tab=events]');tips();
 {const x=g.text();ok(x.indexOf('Enter which division?')>=0&&x.indexOf('Enter which division?')<x.toLowerCase().indexOf('size for league'),'the division is picked on the tournament; no size row at the top');}
 const b=g.d.querySelector('[data-act=enter][data-i="1"][data-n="3"]');ok(b&&!b.disabled&&/2 days/.test(b.closest('.card').textContent),'County Open can be entered mid-week and says it takes 2 days');
 ok([...g.d.querySelectorAll('[data-act=enter][data-i="3"]')].length===0||[...g.d.querySelectorAll('[data-act=enter][data-i="3"]')].every(x=>x.disabled),'the Regional waits for finals week');
 {const c=S().cash;b.click();tips();ok(g.has('[data-act=withdraw]'),'before a ball is fired there is a way back out');g.click('[data-act=withdraw]');tips();ok(!S().tour&&S().cash===c&&S().day===2,'backing out gives the fee and the days back');g.click('[data-tab=events]');tips();}
 const wk=S().week;g.d.querySelector('[data-act=enter][data-i="1"][data-n="3"]').click();tips();ok(S().tour&&S().tour.side===2&&S().tour.sp>0,'entering starts a two-day side event');
 play();if(S().tour){g.click('[data-tab=events]');tips();ok(/Back to the week/.test(g.text()),'the button says Back to the week');g.click('[data-act=finish]');tips();}g.click('[data-tab=hq]');tips();const s=S();ok(!s.tour&&s.week===wk&&s.day===4,'the week carries on: same week, now day 4');
 g.click('[data-tab=events]');tips();ok(/County Open/.test(g.d.querySelector('#daybar').textContent),'the week bar on Events shows the two days it took');g.click('[data-tab=hq]');tips();
 g.click('[data-tab=events]');tips();ok(/Needs 2 free days/.test(g.text())===false,'two days left is still enough for a two-day event');
 let t=S();t.day=5;reboot(t);tips();g.click('[data-tab=events]');tips();ok(/Needs 2 free days/.test(g.text())&&g.d.querySelector('[data-act=enter][data-i="0"][data-n="3"]')&&!g.d.querySelector('[data-act=enter][data-i="0"][data-n="3"]').disabled,'one day left: Backyard fits, County does not');
 // challenge
 ok(g.has('#chalcard [data-act=chal]'),'challenge a team is offered');const tr=S().trophies.join(),c0=S().cash;g.click('#chalcard [data-act=chal]');tips();
 ok(S().tour&&S().tour.friendly&&S().tour.side===1&&S().tour.entrants.length===2,'a challenge is a one-day match against one team');
 play();if(S().tour){g.click('[data-tab=events]');tips();ok(/Back to the week/.test(g.text()),'the button says Back to the week');g.click('[data-act=finish]');tips();}const e=S();
 ok(!e.tour&&e.week===wk&&e.day===6&&e.trophies.join()===tr,'after it the days are spent, the week is the same and no trophy was given');
 g.click('[data-tab=events]');tips();ok(g.d.querySelector('[data-act=lg-enter]')&&!g.d.querySelector('[data-act=lg-enter]').disabled,'and the league match is still there to play');}
ok(g.errs.length===0,'no page errors '+g.errs.join(' | '));
