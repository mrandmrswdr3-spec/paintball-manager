// Selling markers one after another from the gear room, including ones a player is carrying.
const {JSDOM}=require('jsdom'),fs=require('fs');const html=fs.readFileSync('index.html','utf8').replace(/<script src="[^"]+"><\/script>/g,'');
const K='paintball-manager-v1';const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
const dom=new JSDOM(html,{runScripts:'outside-only',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:1,track:false}));w.localStorage.setItem('paintball-manager-classic','1');w.HTMLCanvasElement.prototype.getContext=()=>null}});
const w=dom.window,d=w.document;for(const f of ['engine.js','advice.js','storage.js','cloud.js','game.js'])w.eval(fs.readFileSync(f,'utf8'));
const click=s=>{const e=d.querySelector(s);if(!e)throw new Error('missing '+s);e.click()};const S=()=>JSON.parse(w.localStorage.getItem(K));
d.querySelector('#team-name').value='Sellers';click('[data-act=start]');for(const s of ['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]'])if(d.querySelector(s))click(s);
const n0=S().markers.length,c0=S().cash;ok(n0>=3&&S().markers.every(m=>m.pid),'starts with '+n0+' markers, every one carried by a player');
click('[data-tab=shop]');
for(let i=0;i<n0;i++){ok(!!d.querySelector('[data-act=mk-sell]'),'sell button is there for marker '+(i+1)+' even though a player carries it');click('[data-act=mk-sell]');click('[data-act=mk-sell]');ok(S().markers.length===n0-1-i,'sold, '+(n0-1-i)+' left')}
ok(S().cash>c0&&S().markers.length===0,'all sold one after another, cash went up');
ok(/buy-marker/.test(d.body.innerHTML),'with none left the gear room shows the markers to buy');
process.exit(0);
