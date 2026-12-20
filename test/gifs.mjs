// Online GIFs work at once for everyone, and stop when a person turns them off. Asks the real KLIPY; needs build/klipy.key, which only the server of this test gets.
// node test/gifs.mjs [exe or -] [folder for pictures]
import { Copy, finish, step, wait } from './copy.mjs'; import { Relay } from './relay-server.mjs'; import fs from 'node:fs';
// REAL=1 asks the real helper server, like the app of a user.
if (!process.env.REAL) { process.env.TEST_KLIPY = fs.readFileSync('build/klipy.key', 'utf8').trim(); await new Relay().open(); }
const a = new Copy('mara', 9571), b = new Copy('theo', 9572);
const last = '[...document.querySelectorAll(".m")].at(-1)', pic = `(()=>{const i=${last}?.querySelector(".pic img");return !!i&&/klipy/.test(i.src)&&i.complete&&i.naturalWidth>0})()`;
const shown = '[...document.querySelectorAll(".gg img")].filter(i=>i.complete&&i.naturalWidth>0).length', first = 'document.querySelector(".gg img")?.src', esc = (c) => c.js('dispatchEvent(new KeyboardEvent("keydown",{key:"Escape"}))');
await finish([a, b], async () => {
  await a.open(); await a.type('.field input', 'Mara'); await a.click('Continue'); await a.click('Create or join a server'); await a.type('dialog input', 'Game Night'); await a.click('Create server'); await a.until('!!document.querySelector(".comp")');
  await a.click('Invite people'); const link = await a.js(`new Promise(r=>{const g=()=>{const t=document.querySelector('.inv-t code').textContent.trim();t.length>30?r(t):setTimeout(g,50)};g()})`); await a.click('Close');
  await b.open(); await b.type('.field input', 'Theo'); await b.click('Continue'); await b.click('Create or join a server'); await b.click('Join with a link'); await b.type('dialog input', link); await b.click('Join server'); await b.until('!!document.querySelector(".comp")', 90000, 'connected');

  await a.click('GIFs'); await a.until(shown + '>3', 20000, 'popular GIFs'); await a.shot('g1 popular'); const pop = await a.js(first); step('popular GIFs without setting anything', await a.js(shown));
  await a.type('.gifs .find input', 'hello'); await a.until(`${first}!==${JSON.stringify(pop)}&&${shown}>3`, 20000, 'search results'); await a.shot('g2 search'); await a.js('document.querySelector(".gg button").click()');
  await a.until(pic, 20000, 'the GIF at the sender'); await b.until(pic, 20000, 'the GIF at the friend'); await b.shot('g3 friend sees it'); step('a friend with a fresh install sees it at once');

  await b.click('Settings'); await b.click('Files'); await b.until('!!document.querySelector(".path")'); if (!/Not needed/.test(await b.js('document.querySelector(".full").innerText'))) throw new Error('a key looks needed'); await b.shot('g4 settings'); await b.js('document.querySelector(".tog input").click()'); await b.click('Close settings');
  await b.until('/GIF from KLIPY/.test(document.body.textContent)'); await b.click('GIFs'); await wait(500); await b.click('Search online'); await b.until('!!document.querySelector(".gg-off")'); await esc(b); await b.close(); await b.open(); await b.until('/GIF from KLIPY/.test(document.body.textContent)', 20000, 'still off after opening again'); if (await b.js('performance.getEntriesByType("resource").some(x=>/klipy/.test(x.name))')) throw new Error('KLIPY was asked although it is off'); step('off stays off, and nothing is loaded');
});
setTimeout(() => process.exit(), 300);
