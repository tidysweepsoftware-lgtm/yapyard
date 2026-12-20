// Private channels in real copies: made through the window, seen only by the chosen people.
// node test/private.mjs [exe or -] [folder for pictures]
import { Copy, finish, step, wait } from './copy.mjs';
const NAMES = ['Mara', 'Theo', 'Juno'], COL = ['Orange', 'Green', 'Blue'], all = NAMES.map((x, i) => new Copy(x.toLowerCase(), 9441 + i, ['--use-fake-device-for-media-stream', '--mute-audio'])), [a, b, c] = all;
const has = (x, t) => x.js(`[...document.querySelectorAll(".chans .ch span")].some(s=>s.textContent===${JSON.stringify(t)})`), pick = (t) => a.js(`[...document.querySelectorAll("dialog .who")][0].querySelectorAll(".check").forEach(l=>l.textContent.trim()===${JSON.stringify(t)}&&l.querySelector("input").click())`);
await finish(all, async () => {
  await a.open(); await a.type('.field input', NAMES[0]); await a.click(COL[0]); await a.click('Continue'); await a.click('Create or join a server'); await a.type('dialog input', 'Game Night'); await a.enter(); await a.until('!!document.querySelector(".comp")');
  await a.click('Invite people'); const link = await a.js(`new Promise(r=>{const g=()=>{const t=document.querySelector('.inv-t code').textContent.trim();t.length>30?r(t):setTimeout(g,50)};g()})`); await a.click('Close');
  for (const [i, x] of all.entries()) if (i) { await x.open(); await x.type('.field input', NAMES[i]); await x.click(COL[i]); await x.click('Continue'); await x.click('Create or join a server'); await x.click('Join with a link'); await x.type('dialog input', link); await x.enter(); await x.until('!!document.querySelector(".comp")', 90000, 'joined'); }
  for (const x of all) await x.until('document.querySelectorAll(".person").length>=3', 60000, 'everyone in the list');
  for (const [kind, name] of [['Text', 'plans'], ['Voice', 'Back room']]) {
    await a.js('[...document.querySelectorAll("button")].find(x=>x.ariaLabel==="Create channel").click()'); await a.click(kind); await a.type('dialog .field input', name); await a.js('document.querySelector("dialog .who .seg button:last-child").click()'); await wait(150); await pick('Theo'); await wait(150); await a.shot('private ' + kind); await a.click('Create channel');
    await b.until(`[...document.querySelectorAll(".chans .ch span")].some(s=>s.textContent===${JSON.stringify(name)})`, 15000, name); await wait(1500); if (!await has(a, name) || await has(c, name)) throw new Error('wrong people see ' + name); step(kind + ': Mara and Theo see it, Juno does not');
  }
  await a.click('plans'); await b.click('plans'); await a.say('just us two'); await b.sees('just us two', 9000); step('message arrives'); if (await c.js('document.body.innerText.includes("just us two")')) throw new Error('leak');
  for (const x of [a, b]) { await x.click('Back room'); await x.until('!!document.querySelector(".tile")'); } for (const x of [a, b]) await x.until('sound.now.linked.size===1', 60000, 'linked'); await wait(1000); if (await c.js('/Back room/.test(document.body.innerText)')) throw new Error('leak'); step('private call works, Juno sees nothing of it'); await b.shot('private call'); await c.shot('not let in');
  // Juno is let in, Theo is taken out while in the call.
  await a.click('Edit Back room'); await pick('Juno'); await pick('Theo'); await a.click('Save'); await c.until('[...document.querySelectorAll(".chans .ch span")].some(s=>s.textContent==="Back room")', 15000); await b.until('!document.querySelector(".tile")', 15000, 'Theo out of the call'); if (await has(b, 'Back room')) throw new Error('Theo still sees it'); step('Juno in, Theo out of the call');
});
