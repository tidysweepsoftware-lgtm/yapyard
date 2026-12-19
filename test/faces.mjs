// Own pictures for people and servers, through the window of real copies.
// node test/faces.mjs [exe or -] [folder for pictures] [a square-ish picture file] [another one]
import path from 'node:path';
import { Copy, finish, step, wait } from './copy.mjs';
const [one, two] = process.argv.slice(4).map((p) => path.resolve(p)), a = new Copy('mara', 9461), b = new Copy('theo', 9462), all = [a, b];
const file = async (c, p) => { const { result: { root } } = await c.cmd('DOM.getDocument', { depth: -1 }), r = await c.cmd('DOM.querySelectorAll', { nodeId: root.nodeId, selector: 'input[type=file][accept*="image/png"]' }); await c.cmd('DOM.setFileInputFiles', { nodeId: r.result.nodeIds.at(-1), files: [p] }); };
const pics = (c, sel) => c.js(`document.querySelectorAll(${JSON.stringify(sel + ' img[src^="data:image/webp"]')}).length`);
await finish(all, async () => {
  await a.open(); await a.type('.field input', 'Mara'); await a.click('Orange'); await file(a, one); await a.until('!!document.querySelector(".crop canvas")'); await a.js('(()=>{const z=document.querySelector(".czoom input");z.value="1.4";z.dispatchEvent(new Event("input",{bubbles:true}))})()'); await wait(200); await a.shot('face 1 crop'); await a.click('Use this picture'); await a.until('!!document.querySelector(".card .av img")'); await a.shot('face 2 welcome'); await a.click('Continue'); step('picture on the first screen');
  await a.click('Create or join a server'); await a.type('dialog input', 'Game Night'); await a.enter(); await a.until('!!document.querySelector(".comp")');
  await a.click('Invite people'); const link = await a.js(`new Promise(r=>{const g=()=>{const t=document.querySelector('.cp code').textContent.trim();t.length>30?r(t):setTimeout(g,50)};g()})`); await a.click('Close');
  await b.open(); await b.type('.field input', 'Theo'); await b.click('Green'); await b.click('Continue'); await b.click('Create or join a server'); await b.click('Join with a link'); await b.type('dialog input', link); await b.enter(); await b.until('!!document.querySelector(".comp")', 90000, 'joined');
  await a.say('hello'); await b.sees('hello', 9000); await b.until('!!document.querySelector(".members img")&&!!document.querySelector(".m .av img")', 9000, 'the picture at the friend'); step('friend sees the picture in the list and in chat');
  await a.js('document.querySelector(".sname").click()'); await a.click('Name and icon'); await file(a, two); await a.until('!!document.querySelector(".crop canvas")'); await wait(200); await a.shot('face 3 server crop'); await a.click('Use this picture'); await a.until('!!document.querySelector("dialog .si img")'); await a.shot('face 4 server'); await a.click('Close'); await b.until('!!document.querySelector(".servers .srv img")', 9000, 'server picture at the friend'); step('friend sees the server picture');
  await b.click('Settings'); await b.type('.pg .field:nth-of-type(2) input, .pg form .field:nth-child(2) input', 'Back at 8'); await b.click('Save'); await file(b, two); await b.until('!!document.querySelector(".crop canvas")'); await b.click('Use this picture'); await b.until('!!document.querySelector(".pg .av img")'); await wait(400); await b.shot('face 5 settings'); await a.until('/Back at 8/.test(document.querySelector(".members").innerText)&&document.querySelectorAll(".members img").length===2', 9000, 'status and second picture'); step('status and picture from the settings');
  await b.click('Remove'); await a.until('document.querySelectorAll(".members img").length===1', 9000, 'taken away'); step('taken away again'); await b.click('Close settings'); await wait(300); await b.shot('face 6 friend'); await a.shot('face 7 host');
  await a.click('Lounge'); await b.click('Lounge'); await a.until('document.querySelectorAll(".tile").length===2', 20000); await b.until('document.querySelectorAll(".tile .av img").length===1', 9000, 'tile'); await b.shot('face 8 call'); step('in the call');
  // A file that is no picture.
  await b.click('Settings'); await file(b, path.resolve('package.json')); await b.until('/cannot open this file/.test(document.body.innerText)', 9000); step('a wrong file is refused');
  // Closed and opened again.
  await a.close(); await a.open(); await a.until('!!document.querySelector(".me .av img")&&!!document.querySelector(".servers img")', 15000, 'after opening again'); step('still there after opening again');
});
