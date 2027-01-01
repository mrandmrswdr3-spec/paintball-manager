const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const src=f=>fs.readFileSync(f,'utf8');
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const store={};let skew=0;
function boot(){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'x',track:true}));w.matchMedia=()=>({matches:true});w.addEventListener('error',e=>errs.push(e.message));for(const k in store)w.localStorage.setItem(k,store[k]);w.HTMLMediaElement.prototype.play=()=>Promise.resolve();const real=w.Date.now.bind(w.Date);w.Date.now=()=>real()+skew;}});
  const w=dom.window,d=w.document;return {w,d,errs,click:s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()},has:s=>!!d.querySelector(s),text:()=>d.querySelector('#view').textContent,keep(){for(let i=0;i<w.localStorage.length;i++){const k=w.localStorage.key(i);store[k]=w.localStorage.getItem(k)}}};}
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
const K='paintball-manager-v1';
let g=boot();const PB=g.w.PB;g.d.querySelector('#team-name').value='Ledger Lads';g.click('[data-act=start]');
['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]'].forEach(s=>{if(g.has(s))g.click(s)});
const S=()=>JSON.parse(g.w.localStorage.getItem(K));
const reboot=st=>{store[K]=JSON.stringify(st);g=boot()};
const tips=()=>{for(let i=0;i<8;i++){['[data-act=tip-ok]','#toast [data-act=toast-ok]','[data-act=tour-skip]','[data-act=news-ok]'].forEach(s=>{const t=g.d.querySelector(s);if(t)t.click()})}};
const num=t=>+String(t).replace(/[^0-9.-]/g,'');
const rowOf=label=>[...g.d.querySelectorAll('.bkrow')].find(r=>r.querySelector('span')&&r.querySelector('span').textContent.trim().startsWith(label));
const cells=label=>{const r=rowOf(label);return r?[...r.querySelectorAll('b')].map(b=>b.textContent.trim()):null};
// week 1: no books card yet (the first-week lesson comes first)
ok(!g.has('[data-act=books]'),'no books during the first week');
{let st=S();st.week=3;st.trophies=[1,1,1,1,0,0];st.unlocked=4;st.cash=30000;st.day=1;st.hired={coach:1,tech:0,scout:0,pit:0,mgr:1,trainer:0,field:0};st.staff=Object.assign({},st.hired);st.ads=1;reboot(st);tips();}
g.click('[data-tab=hq]');tips();
ok(g.has('[data-act=books][data-k=pl]'),'HQ has a way into the books');
// spend on something you keep, and on something you do not
g.click('[data-tab=shop]');tips();g.click('[data-act=bay-seg][data-k=shoe]');tips();const c0=S().cash;g.click('[data-act=gear][data-k=cleats]');tips();ok(S().cash===c0-200,'bought turf shoes for $200');
g.click('[data-tab=team]');tips();g.click('[data-act=runday]');tips();g.click('[data-tab=hq]');tips();
g.click('[data-act=books][data-k=pl]');tips();
ok(/The books/.test(g.text())&&/This week/.test(g.text())&&/Last week/.test(g.text())&&/Season/.test(g.text()),'the profit and loss statement has three periods');
{const jobs=cells('Day jobs'),tg=cells('Uniform, shoes, masks'),rev=cells('Total revenue'),cg=cells('Total COGS'),gp=cells('Gross profit'),exp=cells('Total expenses'),prof=cells('Net profit'),ch=cells('Change in cash');
 ok(jobs&&num(jobs[0])>0,'day jobs are revenue this week: '+jobs[0]);
 const heads=[...g.d.querySelectorAll('.card.bk .eyebrow')].map(e=>e.textContent.trim());
 ok(heads.join(' | ')==='Revenue | Cost of goods sold | Expenses | Bought to keep · on the balance sheet','the statement runs Revenue, Cost of goods sold, Expenses, then what was bought to keep');
 const order=['Total revenue','Total COGS','Gross profit','Total expenses','Net profit','Change in cash'].map(l=>[...g.d.querySelectorAll('.bkrow')].indexOf(rowOf(l)));
 ok(order.every((v,i)=>v>=0&&(i===0||v>order[i-1])),'in that order: revenue, COGS, gross profit, expenses, net profit, change in cash');
 ok(tg&&tg[0]==='$200'&&!/Uniform, shoes, masks/.test((rowOf('Total expenses').previousElementSibling||{}).textContent||''),'the $200 shoes are under Bought to keep, not expenses');
 const COGS=['Food cost','Entry fees','Hosting'],CAP=['Markers and parts','Uniform, shoes, masks','Complex','Gear partners','Merchandise setup'];
 const items=S().wk.items,inn=items.filter(i=>i.d==='in'&&i.c!=='Gear sold').reduce((t,i)=>t+i.v,0),cogs=items.filter(i=>i.d==='out'&&COGS.includes(i.c)).reduce((t,i)=>t+i.v,0),out=items.filter(i=>i.d==='out'&&!CAP.includes(i.c)&&!COGS.includes(i.c)).reduce((t,i)=>t+i.v,0);
 ok(num(rev[0])===inn&&num(exp[0])===out&&num(cg[0])===cogs,'totals match the books: revenue $'+inn+', COGS $'+cogs+', expenses $'+out);
 ok(Math.abs(num(gp[0]))===Math.abs(inn-cogs),'gross profit is revenue less cost of goods sold: '+gp[0]);
 ok(Math.abs(num(prof[0]))===Math.abs(inn-cogs-out),'net profit is gross profit less expenses, with the shoes left out: '+prof[0]);
 ok(Math.abs(num(ch[0]))===Math.abs(inn-cogs-out-200),'change in cash takes the shoes off: '+ch[0]);}
// balance sheet
g.click('[data-act=books][data-k=bs]');tips();
{const s=S(),t=g.text(),cash=cells('Cash'),team=cells('Uniform, shoes, masks'),net=cells('Team net worth'),due=cells('Wages due next payday'),ads=cells('Adverts ordered');
 ok(cash&&num(cash[0])===s.cash,'cash on the balance sheet is the cash in the bank: '+cash[0]);
 ok(team&&team[0]==='$200'&&/at cost/.test(rowOf('Uniform, shoes, masks').textContent),'team gear is there at cost: $200');
 ok(due&&num(due[0])>0&&ads&&num(ads[0])>0,'what is owed: wages '+due[0]+', adverts '+ads[0]);
 const own=[...g.d.querySelectorAll('.bkrow.two.tot b')].map(b=>num(b.textContent));
 ok(num(net[0])===own[0]-own[1],'net worth is what you own less what you owe: '+net[0]);}
// budget
g.click('[data-act=books][data-k=bud]');tips();
{ok(g.d.querySelectorAll('[data-act=bud]').length===12&&/no budget|spent/.test(g.text()),'six budget lines, each with less and more');
 g.click('[data-act=bud][data-k=gear][data-d="1"]');tips();g.click('[data-act=bud][data-k=gear][data-d="1"]');tips();
 ok(S().budget.gear===500&&/\$300 left/.test(g.text()),'a $500 gear budget with $200 spent leaves $300');
 g.click('[data-act=bud][data-k=gear][data-d="-1"]');tips();g.click('[data-act=bud][data-k=gear][data-d="-1"]');tips();ok(S().budget.gear===0,'and can be taken back to none');
 g.click('[data-act=bud][data-k=gear][data-d="1"]');tips();
 // go over it
 g.click('[data-tab=shop]');tips();ok(!g.has('.bkrow'),'leaving HQ closes the books');g.click('[data-act=bay-seg][data-k=mask]');tips();g.click('[data-act=gear][data-k=mask]');tips();
 g.click('[data-tab=hq]');tips();g.click('[data-act=books][data-k=pl]');tips();g.click('[data-act=books][data-k=bud]');tips();ok(/\$150 over/.test(g.text()),'spending $400 against a $250 budget shows $150 over');
 g.click('[data-act=books][data-k=""]');tips();ok(!g.has('.budrow')&&g.has('#todayhq'),'the back button returns to HQ');}
// a week later: last week and the season carry the numbers
{let st=S();st.day=6;st.fans=1000;st.cx=st.cx||{lv:{}};st.cx.lv=Object.assign({},st.cx.lv,{conc:1});reboot(st);tips();const cashA=S().cash,wkA=JSON.parse(JSON.stringify(S().wk.items));g.click('[data-tab=events]');tips();const kind=['L','L','C','L','L','S','L','L','T','L','L','G'][S().lg.wk-1];
 if(kind==='L'){g.click('[data-act=lg-enter][data-n="3"]');g.click('[data-act=sim]');if(g.has('[data-act=match-close]'))g.click('[data-act=match-close]');tips();g.click('[data-act=finish]')}else g.click('[data-act=week-end]');tips();
 g.click('[data-tab=hq]');tips();if(!g.d.querySelector('#pop').hidden)g.click('[data-act=pop-ok]');g.click('[data-act=books][data-k=pl]');tips();
 const tg=cells('Uniform, shoes, masks'),jobs=cells('Day jobs'),wages=cells('Staff wages');
 ok(tg&&tg[0]==='–'&&tg[1]==='$400'&&tg[2]==='$400','last week and the season now show the $400 of team gear: '+tg.join(' / '));
 ok(jobs&&num(jobs[1])>0&&num(jobs[2])>=num(jobs[1]),'day jobs moved to last week and the season: '+jobs.join(' / '));
 ok(wages&&num(wages[1])>0,'wages are an expense: '+wages.join(' / '));
 ok(S().books.wks===1,'one week is on the season books');
 // food: sales are revenue, what the food cost is cost of goods sold, and the bank got the difference
 const exact=l=>{const r=[...g.d.querySelectorAll('.bkrow')].find(r=>r.querySelector('span')&&r.querySelector('span').textContent.trim()===l);return r?[...r.querySelectorAll('b')].map(b=>b.textContent.trim()):null};
 const fs=cells('Food stands'),fc=exact('Food'),it=S().pnl.items,sale=it.filter(i=>i.d==='in'&&i.c==='Complex').reduce((t,i)=>t+i.v,0),cost=it.filter(i=>i.d==='out'&&i.c==='Food cost').reduce((t,i)=>t+i.v,0);
 ok(fs&&fc&&num(fs[1])===sale&&num(fc[1])===cost&&sale>cost&&cost>0,'food stands: $'+sale+' of sales is revenue and $'+cost+' of food is cost of goods sold');
 ok(sale-cost>=150&&sale-cost<=160,'the stand still clears what it always did at 1,000 fans: $'+(sale-cost)+' a week');
 const cg=cells('Total COGS'),gp=cells('Gross profit'),rev=cells('Total revenue'),exp=cells('Total expenses'),np=cells('Net profit');
 const sgn=c=>(/−|-/.test(c)?-1:1)*num(c.replace('−',''));
 ok(num(cg[1])>=cost&&sgn(gp[1])===num(rev[1])-num(cg[1])&&sgn(np[1])===sgn(gp[1])-num(exp[1]),'last week adds up: revenue '+rev[1]+', COGS '+cg[1]+', gross profit '+gp[1]+', expenses '+exp[1]+', net profit '+np[1]);
 // the card on HQ shows the same four numbers for last week
 g.click('[data-act=books][data-k=""]');tips();const card=[...g.d.querySelectorAll('.card')].find(c=>c.id==='pnlcard'&&/Week/.test(c.textContent));
 if(card){const t=card.textContent.replace(/\s+/g,' '),m=t.match(/Revenue\s*\$([\d,]+)(?:\s*Cost of goods\s*\$([\d,]+))?\s*Expenses\s*\$([\d,]+)/),n=t.match(/Net (profit|loss)\s*\$([\d,]+)/);
  ok(m&&n&&num(m[1])===num(rev[1])&&num(m[2]||0)===num(cg[1])&&num(m[3])===num(exp[1])&&(n[1]==='profit'?1:-1)*num(n[2])===sgn(np[1]),'the HQ card agrees with the books: '+m[0]+', '+n[0]);
  g.click('[data-act=pnl-toggle]');tips();const t2=[...g.d.querySelectorAll('.card')].find(c=>c.id==='pnlcard'&&/Week/.test(c.textContent)).textContent;
  ok(/Cost of goods sold · \$/.test(t2)&&/Ingredients/.test(t2)&&/Food stands/.test(t2)&&/Bought to keep · not in the profit/.test(t2),'its statement breaks out cost of goods sold, and what was bought to keep sits outside the profit');
  // profit by line of business ties to the same net
  g.click('[data-act=books][data-k=pl]');tips();g.click('[data-act=books][data-k=lob]');tips();g.click('[data-act=lob-p][data-k=b]');tips();
  const lob=g.text().replace(/\s+/g,' '),ln=lob.match(/Net (profit|loss)\s*(−?)\$([\d,]+)/);
  ok(/By business/.test(g.d.querySelector('#view').textContent)&&/Food stands/.test(lob)&&/Shared by the whole team/.test(lob),'the books have a page by line of business, with the shared costs underneath');
  ok(ln&&(ln[2]?-1:1)*num(ln[3])===(n[1]==='profit'?1:-1)*num(n[2]),'its net for last week is the same number as the HQ card: '+(ln&&ln[0]));}
 else ok(false,'the HQ card for last week is missing');}
ok(g.errs.length===0,'no page errors '+g.errs.join(' | '));
