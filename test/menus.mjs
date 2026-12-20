// Can a real mouse press every entry of the right-click menus? The other tests press buttons from inside the page, which also works when something lies over them.
// Nothing is shown on the screen or heard. node test/menus.mjs [exe or -] [folder for pictures]
import { Copy, finish, step, wait } from './copy.mjs'; process.env.P2PCHAT_UNSEEN = '1'; process.env.P2PCHAT_ROUTER = JSON.stringify({ at: 'http://127.0.0.1:9/', client: '127.0.0.1' });
const a = new Copy('mara', 9791, ['--mute-audio']), must = (x, m) => { if (!x) throw new Error(m); }, menu = '!!document.querySelector(".pop.menu")';
const mouse = async (p, button = 'left') => { await a.cmd('Input.dispatchMouseEvent', { type: 'mouseMoved', x: p.x, y: p.y }); for (const type of ['mousePressed', 'mouseReleased']) await a.cmd('Input.dispatchMouseEvent', { type, x: p.x, y: p.y, button, clickCount: 1 }); };
const at = (find) => a.js(`(()=>{const e=${find};if(!e)return null;const r=e.getBoundingClientRect();return{x:r.left+r.width/2,y:r.top+r.height/2}})()`);
const entry = (box, text) => `[...document.querySelectorAll(${JSON.stringify(box + ' button')})].find(b=>b.textContent.trim()===${JSON.stringify(text)})`;
const free = async (what, box) => { const l = await a.js(`[...document.querySelectorAll(${JSON.stringify(box + ' button')})].map(b=>{const r=b.getBoundingClientRect(),t=document.elementFromPoint(r.left+r.width/2,r.top+r.height/2);return[b.textContent,!!t&&b.contains(t)&&r.top>=32&&r.bottom<=innerHeight]})`); must(l.length, what + ' is empty'); const bad = l.filter((x) => !x[1]).map((x) => x[0]); must(!bad.length, what + ': the mouse does not reach ' + bad.join(', ')); return l.length; };
const right = async (what, find) => { await a.until(`!!(${find})`, 10000, what); await mouse(await at(find), 'right'); await a.until(menu, 3000, what + ' menu'); await wait(150); step(what + ', entries the mouse reaches', await free(what, '.pop.menu')); };
const away = async () => { await mouse({ x: 500, y: 12 }); await a.until('!' + menu, 2000, 'menu closed'); };
await finish([a], async () => {
  await a.open(); await a.type('.field input', 'Mara'); await a.click('Continue'); for (const n of ['One', 'Two', 'Three']) await a.js(`host.call('createServer',${JSON.stringify(n)})`); await a.until('document.querySelectorAll(".srv:not(.home,.add,.help)").length===3');
  const srv = (n) => `document.querySelector('.srv[title=${JSON.stringify(n)}]')`;
  for (const [w, h] of [[1280, 800], [1093, 614], [820, 520]]) {
    await a.size(w, h); await wait(200); await mouse(await at(srv('One'))); await a.until('!!document.querySelector(".comp")'); if (w === 1280) await a.say('hello'); step(`window ${w} x ${h}`);
    await right('server', srv('One')); if (w === 1093) await a.shot('menu'); await away(); await right('last server', srv('Three')); await away(); await right('text channel', '[...document.querySelectorAll(".chans button")].find(b=>/general/i.test(b.textContent))'); await away(); await right('message', '[...document.querySelectorAll(".m p")].find(p=>p.textContent==="hello")'); await away();
    await mouse(await at('document.querySelector(".shead button")')); await a.until('!!document.querySelector(".shead .menu")', 2000, 'the menu of the server name'); step('menu of the server name', await free('the menu of the server name', '.shead .menu')); await mouse({ x: 500, y: 300 });
  }
  await a.size(1093, 614); await right('server', srv('Two')); await mouse(await at(entry('.pop.menu', 'Leave server'))); await a.until('!!document.querySelector("dialog[open]")', 3000, 'the question'); must(await free('the question', 'dialog[open]'), ''); await mouse(await at(entry('dialog[open]', 'Leave server'))); await a.until(`!${srv('Two')}`, 5000, 'left'); step('left a server with the mouse only');
});
