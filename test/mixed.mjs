// A friend who still has an older version: chat goes on, and after the update the edits arrive.
// node test/mixed.mjs <new exe> <folder for pictures> <older exe>
import path from 'node:path'; import { Copy, finish, setExe, step, wait } from './copy.mjs';
const now = path.resolve(process.argv[2]), old = path.resolve(process.argv[4]), a = new Copy('mara', 9495), b = new Copy('theo', 9496), all = [a, b];
const post = async (c, t) => { await c.type('.comp textarea', t); await c.click('Send'); }, has = (c, t) => c.until(`document.querySelector('.msgs')?.innerText.includes(${JSON.stringify(t)})`, 15000, t);
await finish(all, async () => {
  setExe(now); await a.open(); await a.type('.field input', 'Mara'); await a.click('Continue'); await a.click('Create or join a server'); await a.type('dialog input', 'Game Night'); await a.click('Create server'); await a.until('!!document.querySelector(".comp")');
  await a.click('Invite people'); const link = await a.js(`new Promise(r=>{const g=()=>{const t=document.querySelector('.inv-t code').textContent.trim();t.length>30?r(t):setTimeout(g,50)};g()})`); await a.click('Close');
  setExe(old); await b.open(); await b.type('.field input', 'Theo'); await b.click('Continue'); await b.click('Create or join a server'); await b.click('Join with a link'); await b.type('dialog input', link); await b.click('Join server'); await b.until('!!document.querySelector(".comp")', 90000, 'joined'); step('an older copy joined');
  await post(a, 'first words'); await has(b, 'first words'); await a.click('Edit message'); await a.type('.rew textarea', 'better words'); await a.click('Save'); await has(a, 'better words'); await post(a, 'and more'); await has(b, 'and more'); await post(b, 'all fine here'); await has(a, 'all fine here'); await has(b, 'first words'); step('the older copy keeps the first text and chat goes on');
  await b.close(); setExe(now); await b.open(); await wait(1500); await post(a, 'welcome back'); await has(b, 'welcome back'); await has(b, 'better words'); step('after the update the edit is there');
});
