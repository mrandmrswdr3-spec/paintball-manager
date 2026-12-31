// A team already in the Regional League with no Regional Major trophy: staff is open, and the invite is the Regional Major.
const { JSDOM } = require('jsdom'), fs = require('fs');
const html = fs.readFileSync('/home/claude/paintball-manager/index.html', 'utf8').replace(/<script src="[^"]*"><\/script>/g, '').replace(/<link[^>]*>/g, '');
const mk = () => { const d = new JSDOM(html, { runScripts: 'outside-only', url: 'https://x.test/', pretendToBeVisual: true }); const w = d.window; w.HTMLCanvasElement.prototype.getContext = () => null; w.scrollTo = () => {};
  ['engine.js', 'advice.js', 'storage.js', 'practice.js', 'game.js'].forEach(f => w.eval(fs.readFileSync('/home/claude/paintball-manager/' + f, 'utf8'))); return w; };
let w = mk(); const key = 'paintball-manager-v1';
const btn = t => [...w.document.querySelectorAll('button')].find(b => b.textContent.trim().toLowerCase().includes(t));
const S0 = JSON.parse(w.localStorage.getItem(key) || 'null');
console.log('fresh save exists:', !!S0);
