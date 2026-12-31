// New sections: HQ says what has opened and takes the player there; each gets one short tip the first time; then it is quiet.
const fs=require('fs');let h=fs.readFileSync('lgtest.js','utf8');h=h.slice(0,h.indexOf("const S=()=>"));
eval(h+`
const S=()=>JSON.parse(g.w.localStorage.getItem(K));const reboot=st=>{store[K]=JSON.stringify(st);g=boot()};
const tipBox=()=>{const b=g.d.querySelector('#tourbox')||[...g.d.querySelectorAll('[data-act=tip-ok]')].map(x=>x.parentElement)[0];return b&&!b.hidden?b.textContent:''};
ok(!g.has('#openedcard'),'a brand-new team is told about nothing extra');
let st=S();st.trophies=[1,0,0,0,0,0];st.week=3;st.day=2;st.tut=true;st.seen={daylog:1,team:1,shop:1,staff:1,mood:1,events:1};reboot(st);
[...g.d.querySelectorAll('[data-act=news-ok],[data-act=pop-ok]')].forEach(b=>b.click());
ok(g.has('#openedcard'),'once things have opened, HQ has a New for you card');
let t=g.d.querySelector('#openedcard').textContent;ok(/Complex/.test(t)&&g.d.querySelectorAll('#openedcard .row').length<=3,'it names what opened, three at most: '+t.replace(/\\s+/g,' ').slice(0,90));
ok(t.replace(/\\s+/g,' ').trim().split(' ').length<=16,'in very few words');
g.click('#openedcard [data-tab=cx]');
ok(/Your complex/.test(tipBox()),'See it goes there and shows one short tip: '+tipBox().replace(/\\s+/g,' ').slice(0,110));
g.click('[data-act=tip-ok]');ok(!tipBox()&&S().seen.cx===1,'Got it puts the tip away for good');
g.click('[data-tab=hq]');ok(!/Complex/.test((g.d.querySelector('#openedcard')||{textContent:''}).textContent),'and HQ stops mentioning it');
if(g.has('#openedcard [data-act=new-go][data-k=careers]')){g.click('#openedcard [data-act=new-go][data-k=careers]');ok(/Careers/.test(tipBox()),'Careers works the same way');g.click('[data-act=tip-ok]')}
g.click('[data-tab=hq]');let n=0;while(g.has('#openedcard')&&n++<8){g.click('#openedcard .btn');if(g.has('[data-act=tip-ok]'))g.click('[data-act=tip-ok]');g.click('[data-tab=hq]')}
ok(!g.has('#openedcard'),'when everything has been seen the card is gone');
ok(g.errs.length===0,'no page errors '+g.errs.join('|'));
`);
