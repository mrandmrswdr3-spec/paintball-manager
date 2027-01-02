// New sections: HQ says what has opened and takes the player there; each gets one short tip the first time; then it is quiet.
const fs=require('fs');let h=fs.readFileSync('lgtest.js','utf8');h=h.slice(0,h.indexOf("const S=()=>"));
eval(h+`
const S=()=>JSON.parse(g.w.localStorage.getItem(K));const reboot=st=>{store[K]=JSON.stringify(st);g=boot()};
const tipBox=()=>{const b=g.d.querySelector('#tourbox')||[...g.d.querySelectorAll('[data-act=tip-ok]')].map(x=>x.parentElement)[0];return b&&!b.hidden?b.textContent:''};
ok(!g.has('.dkgo'),'a brand-new team is told about nothing extra');
let st=S();st.trophies=[1,0,0,0,0,0];st.week=3;st.day=2;st.tut=true;st.seen={daylog:1,team:1,shop:1,staff:1,mood:1,events:1};reboot(st);
[...g.d.querySelectorAll('[data-act=news-ok],[data-act=pop-ok]')].forEach(b=>b.click());
const openAll=()=>{const b=[...g.d.querySelectorAll('#staffdesk .dk')].find(x=>x.querySelector('i')&&x.getAttribute('aria-expanded')==='false');if(b)b.click()};openAll();ok(g.has('.dkopen .dkgo'),'once things have opened, the staff say so on HQ');
let t=g.d.querySelector('.dkgo').textContent;ok(/Complex/.test(t)&&g.d.querySelectorAll('.dkgo .btn').length<=4,'it names what opened, four at most: '+t.replace(/\\s+/g,' ').slice(0,90));
ok(t.replace(/\\s+/g,' ').trim().split(' ').length<=16,'in very few words');
g.click('#staffdesk [data-tab=cx]');
ok(/Your complex/.test(tipBox()),'See it goes there and shows one short tip: '+tipBox().replace(/\\s+/g,' ').slice(0,110));
g.click('[data-act=tip-ok]');ok(!tipBox()&&S().seen.cx===1,'Got it puts the tip away for good');
g.click('[data-tab=hq]');if(!g.has('.dkgo'))openAll();ok(!/Complex/.test((g.d.querySelector('.dkgo')||{textContent:''}).textContent),'and HQ stops mentioning it');
if(g.has('#staffdesk [data-act=new-go][data-k=careers]')){g.click('#staffdesk [data-act=new-go][data-k=careers]');ok(/Careers/.test(tipBox()),'Careers works the same way');g.click('[data-act=tip-ok]')}
g.click('[data-tab=hq]');let n=0;while((g.has('.dkgo')||(openAll(),g.has('.dkgo')))&&n++<8){g.click('.dkgo .btn');if(g.has('[data-act=tip-ok]'))g.click('[data-act=tip-ok]');g.click('[data-tab=hq]')}
ok(!g.has('.dkgo'),'when everything has been seen the card is gone');
ok(g.errs.length===0,'no page errors '+g.errs.join('|'));
`);
