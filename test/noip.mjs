// No IP address anywhere on the screen, and the volume of the soundboard says how loud it is.
// node test/noip.mjs [exe or -] [folder for pictures]
import { Copy, finish, step, wait } from './copy.mjs';
const MIC = ['--mute-audio', '--use-fake-device-for-media-stream'], a = new Copy('mara', 9551, MIC), b = new Copy('theo', 9552, MIC);
const text = (c) => c.js(`(()=>{const l=[document.title,document.body.innerText];for(const e of document.querySelectorAll('*'))for(const x of e.attributes)if(/title|aria|placeholder|alt/.test(x.name))l.push(x.value);for(const e of document.querySelectorAll('input,textarea'))l.push(e.value);return l.join('\\n')})()`);
const IP = /(?<![\d.])(?:\d{1,3}\.){3}\d{1,3}(?![\d.])|(?<![\w:])(?:[0-9a-f]{1,4}:){3,7}[0-9a-f]{1,4}|\.local\b/i; let n = 0; const clean = async (c, where) => { const m = IP.exec(await text(c)); if (m) throw new Error(`an address at ${where}: ${m[0].slice(0, 4)}…`); n++; };
await finish([a, b], async () => {
  for (const [c, x] of [[a, 'Mara'], [b, 'Theo']]) { await c.open(); await c.type('.field input', x); await c.click('Continue'); }
  await a.click('Create or join a server'); await a.type('dialog input', 'Game Night'); await a.click('Create server'); await a.until('!!document.querySelector(".comp")'); await a.click('Invite people'); const link = await a.js(`new Promise(r=>{const g=()=>{const t=document.querySelector('.inv-t code').textContent.trim();t.length>30?r(t):setTimeout(g,50)};g()})`); await a.click('Close');
  await b.click('Create or join a server'); await b.click('Join with a link'); await b.shot('n1 join'); await clean(b, 'join'); await b.type('dialog input', link); await b.click('Join server'); await b.until('!!document.querySelector(".comp")', 90000, 'connected'); await b.until('document.querySelectorAll(".person").length>1', 30000);
  await a.say('hello'); await b.sees('hello', 10000); await wait(4500); await clean(b, 'chat'); await b.js('document.querySelectorAll(".person")[0].click()'); await wait(400); await clean(b, 'member card'); await b.js('document.dispatchEvent(new KeyboardEvent("keydown",{key:"Escape",bubbles:true}))');
  for (const c of [a, b]) await c.click('Lounge'); for (const c of [a, b]) await c.until('sound.now.linked.size===1', 60000, 'in the call'); await wait(1500); await clean(b, 'call');
  await b.click('Settings'); const pages = await b.js('[...document.querySelectorAll(".full nav button")].map(x=>x.textContent)'); for (const p of pages) { await b.click(p); await wait(p === 'Connection' ? 5000 : 400); await clean(b, p); if (p === 'Privacy') await b.shot('n2 privacy'); } step('no address on any screen', n + ' looked at');
  await b.click('Soundboard'); for (const v of [35, 0, 100]) { await b.js(`(()=>{const r=document.querySelector('.row .loud input');r.value=${v};r.dispatchEvent(new Event('input',{bubbles:true}))})()`); await b.until(`document.querySelector('.row .loud b').textContent==='${v}%'`, 3000, v + '%'); if (v === 35) await b.shot('n3 soundboard'); } step('the soundboard volume says how loud');
});
setTimeout(() => process.exit(), 300);
