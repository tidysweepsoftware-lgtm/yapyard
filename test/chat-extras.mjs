// Link previews, favorite online GIFs and mentions between two copies. Asks the real YouTube and KLIPY; needs build/klipy.key.
// node test/chat-extras.mjs [exe or -] [folder for pictures]
import { Copy, finish, step, wait } from './copy.mjs';
const a = new Copy('mara', 9581), b = new Copy('theo', 9582), last = '[...document.querySelectorAll(".m")].at(-1)';
const enter = (c) => c.js('document.querySelector(".comp textarea").dispatchEvent(new KeyboardEvent("keydown",{key:"Enter",bubbles:true,cancelable:true}))');
await finish([a, b], async () => {
  await a.open(); await a.type('.field input', 'Mara'); await a.click('Continue'); await a.click('Create or join a server'); await a.type('dialog input', 'Game Night'); await a.click('Create server'); await a.until('!!document.querySelector(".comp")');
  await a.click('Invite people'); const link = await a.js(`new Promise(r=>{const g=()=>{const t=document.querySelector('.inv-t code').textContent.trim();t.length>30?r(t):setTimeout(g,50)};g()})`); await a.click('Close');
  await b.open(); await b.type('.field input', 'Theo'); await b.click('Continue'); await b.click('Create or join a server'); await b.click('Join with a link'); await b.type('dialog input', link); await b.click('Join server'); await b.until('!!document.querySelector(".comp")', 90000, 'connected'); await a.until('document.querySelectorAll(".members .person, .who .person").length>1||/Theo/.test(document.body.innerText)');

  await a.type('.comp textarea', 'Look https://www.youtube.com/watch?v=jNQXAC9IVRw'); await a.until('!!document.querySelector(".lt img")', 15000, 'preview while writing'); await a.shot('x1 writing'); await enter(a);
  const card = `(()=>{const i=${last}?.querySelector(".lcard img");return !!i&&i.complete&&i.naturalWidth>300&&/zoo/i.test(${last}.textContent)})()`;
  await a.until(card, 15000, 'preview at the sender'); await b.until(card, 20000, 'preview at the friend'); await b.shot('x2 friend'); if (await b.js('performance.getEntriesByType("resource").some(x=>/ytimg|youtube/.test(x.name))')) throw new Error('the friend asked YouTube'); step('YouTube link shows picture and title at both');
  await a.type('.comp textarea', 'https://github.com/electron/electron'); await enter(a); await b.until(`/electron/i.test(${last}.querySelector(".lcard strong")?.textContent??"")`, 20000, 'a web page, sent at once'); step('another website, sent before the preview was ready');

  await b.type('.comp textarea', 'hello @ma'); await b.until('!!document.querySelector(".ats")'); await b.shot('x3 list'); await enter(b); await b.until('document.querySelector(".comp textarea").value==="hello @Mara "'); await enter(b);
  await a.until(`${last}.classList.contains("ping")&&!!${last}.querySelector(".tag-at.mine")`, 15000, 'marked at the mentioned one'); if (await a.js(`${last}.querySelector(".tag-at").offsetWidth`) > 120) throw new Error('the name takes a whole line'); if (await b.js(`${last}.classList.contains("ping")`)) throw new Error('marked at the sender too'); await a.shot('x4 mentioned'); step('mention from the list');

  await a.click('GIFs'); await a.until('document.querySelectorAll(".gg img").length>3', 20000); await a.js('document.querySelector(".gg .ib").click()'); await a.until('!!document.querySelector(".gg .ib.lit")'); await a.click('My GIFs'); await a.until('[...document.querySelectorAll(".gg img")].filter(i=>i.naturalWidth>0).length===1', 15000, 'favorite in My GIFs'); await a.shot('x5 my gifs'); await a.js('document.querySelector(".gg button").click()');
  await b.until(`!!${last}.querySelector(".pic img")`, 15000, 'the favorite at the friend'); await b.js(`[...${last}.querySelectorAll(".tools button")].find(x=>x.title==="Add to my GIFs").click()`); await b.until(`!!${last}.querySelector('.tools .lit')`); await b.click('GIFs'); await b.click('My GIFs'); await b.until('document.querySelectorAll(".gg img").length===1'); step('favorite from the search and from a message');
});
setTimeout(() => process.exit(), 300);
