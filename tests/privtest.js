// The written privacy policy (privacy.html): it is linked where the choice is made, and what it says matches what the code does.
const {JSDOM,VirtualConsole}=require('jsdom');const fs=require('fs');
const ROOT='/home/claude/paintball-manager/';
const src=f=>fs.readFileSync(f,'utf8'), repo=f=>fs.readFileSync(ROOT+f,'utf8');
const html=src('index.html').replace(/<script src="([a-z]+)\.js(\?v=\d+)?"><\/script>/g,(m,f)=>'<script>'+src(f+'.js').replace(/<\/script/g,'<\\/script')+'</script>');
const ok=(c,m)=>{if(!c)throw new Error('FAIL: '+m);console.log('ok  '+m)};
function boot(agreed){const errs=[];const dom=new JSDOM(html,{virtualConsole:new VirtualConsole(),runScripts:'dangerously',pretendToBeVisual:true,url:'https://x.test/',beforeParse(w){ if(agreed)w.localStorage.setItem('paintball-manager-ok',JSON.stringify({v:2,t:'2026-01-01T00:00:00.000Z',track:agreed==='yes'})); w.addEventListener('error',e=>errs.push(String(e.message))); }});
  const w=dom.window,d=w.document;return {w,d,errs,click:s=>{const b=d.querySelector(s);if(!b)throw new Error('missing '+s);b.click()},has:s=>!!d.querySelector(s),text:()=>d.querySelector('#view').textContent};}
const tips=g=>{for(let i=0;i<8;i++)['[data-act=tip-ok]','[data-act=toast-ok]','[data-act=tour-skip]','[data-act=news-ok]','[data-act=pop-ok]'].forEach(s=>{if(g.has(s))g.click(s)})};

// 1. The first screen on a new device: the summary, the two equal buttons, and a link to the full policy.
let g=boot(null);
ok(/Before you/.test(g.text())&&g.has('[data-act=ok-yes]')&&g.has('[data-act=ok-notrack]'),'a new device is asked before anything else');
let a=g.d.querySelector('#view a[href="privacy.html"]');
ok(a&&/full privacy policy/i.test(a.textContent),'the first screen links to the full privacy policy');
ok(!g.w.localStorage.getItem('paintball-manager-dev'),'no device number before the answer');
g.click('[data-act=ok-notrack]');
ok(JSON.parse(g.w.localStorage.getItem('paintball-manager-ok')).track===false&&!g.w.localStorage.getItem('paintball-manager-dev'),'No thanks: counting is off and there is no device number');

// 2. The Account screen: the policy link sits with the privacy switch.
g.d.querySelector('#team-name').value='Readers';g.click('[data-act=start]');
['[data-act=ob-skip]','[data-act=ob-pick]','[data-act=tour-skip]'].forEach(s=>{if(g.has(s))g.click(s)}); tips(g);
g.click('#me');
a=g.d.querySelector('#view a[href="privacy.html"]');
if(!a||!/Play time counting is off/.test(g.text()))console.log('DEBUG', !!a, g.text().replace(/\s+/g,' ').slice(0,300), '...', (g.text().match(/Play time counting[^.]*\./)||[])[0]);
ok(a&&/full privacy policy/i.test(a.textContent)&&/Play time counting is off/.test(g.text()),'the Account screen links to it beside the counting switch');
g.click('[data-act=track-toggle]');
ok(JSON.parse(g.w.localStorage.getItem('paintball-manager-ok')).track===true,'counting can be turned on from there');
g.click('[data-act=track-toggle]');
ok(JSON.parse(g.w.localStorage.getItem('paintball-manager-ok')).track===false&&!g.w.localStorage.getItem('paintball-manager-dev'),'and off again, which removes any device number');
ok(g.errs.length===0,'no page errors ('+g.errs.slice(0,2).join(' | ')+')');

// 3. The page itself.
const P=repo('privacy.html'), txt=P.replace(/<style[\s\S]*?<\/style>/,'').replace(/<[^>]+>/g,' ').replace(/\s+/g,' ');
['The short version','Who runs it','Kept on your device','Kept on the game\'s server','The device number','What it is used for','Who can see what','Children','Your choices','How long it is kept','How it is protected'].forEach(h=>ok(P.includes('<h2>'+h+'</h2>'),'the policy has a section: '+h));
ok((P.match(/href="index.html"/g)||[]).length>=2,'it links back to the game, top and bottom');
ok(!/https?:\/\//.test(P.replace(/<style[\s\S]*?<\/style>/,'')),'it loads nothing from anywhere else');
ok(!/<script/i.test(P),'it runs no code');
ok(!/[—–]/.test(txt),'plain punctuation');

// 4. What it says against what the code does. If one of these fails, the code changed and the policy must change with it.
const game=repo('game.js'), cloud=repo('cloud.js'), store=repo('storage.js'), all=['game.js','cloud.js','storage.js','practice.js','engine.js','advice.js','arena.js','kit3d.js','figure3d.js','field3d.js','warehouse3d.js','west3d.js','army3d.js','ruin3d.js','timber3d.js','yard3d.js','air3d.js','paint3d.js','stadium.js','index.html','arena.html'].map(repo).join('\n');
ok(/up to three/.test(txt)&&/SLOTS = 3\b/.test(store),'"up to three teams" and the code keeps three slots');
ok(/sets no cookies/.test(txt)&&!/document\.cookie/.test(all),'"sets no cookies" and no code touches cookies');
const hosts=[...new Set((all.match(/https?:\/\/[a-z0-9.-]+/gi)||[]).map(u=>u.replace(/^https?:\/\//,'')))].filter(h=>!/^(www\.w3\.org|x\.test)$/.test(h));
ok(hosts.length===1&&/\.supabase\.co$/.test(hosts[0])&&/Supabase runs the database and the sign-in/.test(txt),'the only outside address in the code is the database the policy names ('+hosts.join(', ')+')');
ok(/up to 600 letters/.test(txt)&&/body: body\.slice\(0, 600\)/.test(game),'"up to 600 letters" and the suggestion box cuts at 600');
ok(/a picture if you attach one, your team name, which screen you were on/.test(txt)&&/sendIdea\(\{ team: [^}]*body: [^}]*screen: [^}]*img: /.test(game),'a suggestion sends exactly what the policy lists: team, words, screen, picture');
ok(/team name, colour, wins and losses, titles, division, rating and week, its best score in each mini-game, and your own record in 3D matches \(tags, times out, points and wins\)/.test(txt)&&/YK = \['m', 'w', 'pts', 'tags', 'outs'\], youRow = /.test(game)&&/scoreRow = [^\n]*\{ g_tg: [^}]*g_call: [^}]*g_beat: [^}]*\}/.test(game)&&/return \{ name: [^}]*color: [^}]*wins: [^}]*losses: [^}]*titles: [^}]*tier: [^}]*rating, week: /.test(game),'the leaderboard line holds what the policy lists');
ok(/Other signed-in players can see this line/.test(txt)&&/async board\(\) \{ return call\('\/rest\/v1\/board[^\n]*await token\(\)\)/.test(cloud),'the leaderboard is read only with a sign-in');
ok(/No email address is asked for, and no email is ever sent/.test(txt)&&/no mail is ever sent/.test(cloud)&&/email: name \+ MAIL/.test(cloud),'username accounts ride on a made-up address');
ok(/Turning counting off deletes the number/.test(txt)&&/if \(!c\.track\) \{ try \{ localStorage\.removeItem\('paintball-manager-dev'\)/.test(game),'turning counting off removes the device number');
const useFlush=game.slice(game.indexOf('function useFlush()'),game.indexOf('let useTimer')), playClock=game.slice(game.indexOf('function playClock()'),game.indexOf('// Usage:'));
ok(/only if you said yes/.test(txt)&&/!\(consent\(\) \|\| \{\}\)\.track\) return;/.test(useFlush)&&/\(consent\(\) \|\| \{\}\)\.track\)/.test(playClock),'nothing is counted without a yes');
ok(/for signed-in players/.test(txt)&&/!A\.user\(\)/.test(playClock),'minutes a day are kept for signed-in players only');
ok(/which invitation it was, that tag/.test(txt)&&/\[\?&\]from=/.test(game),'the link tag is the ?from= one');
ok(/removes its save and its leaderboard line/.test(txt)&&/method: 'DELETE'/.test(cloud)&&/rest\/v1\/board\?user_id=eq\./.test(cloud),'deleting a team removes its save and its leaderboard line');
ok(/No location, no contacts, no advertising ID, and no chat/.test(txt)&&!/geolocation|navigator\.contacts|getCurrentPosition/.test(all),'no code asks for location or contacts');
ok(/up to three minutes/.test(txt)&&/handoff_put/.test(cloud),'the sign-in hand-off the policy describes exists');
console.log('ALL OK');
