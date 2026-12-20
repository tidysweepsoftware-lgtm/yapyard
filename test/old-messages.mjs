// Bringing messages over from a made-up Discord, in two real copies.
// node test/old-messages.mjs [exe or -] [folder for pictures]
import { Copy, finish, step, wait } from './copy.mjs';
import { Discord, TOKEN } from './fake-discord.mjs';
const d = new Discord(); await d.listen(9471); d.content = false;
process.env.P2PCHAT_DISCORD = JSON.stringify({ api: 'http://127.0.0.1:9471/api/v10', files: '^http://127\\.0\\.0\\.1:9471/' });
const a = new Copy('mara', 9351), b = new Copy('theo', 9352), box = (t) => `[...document.querySelectorAll('dialog .check')].find(x=>x.textContent.includes(${JSON.stringify(t)}))?.querySelector('input')`;
const go = (c) => c.js('document.querySelector("dialog form .btn.pri").click()'), open = async (c, n) => { const f = `[...document.querySelectorAll('.ch')].find(x=>x.querySelector('span').textContent===${JSON.stringify(n)})?.querySelector('button')`; await c.until(`!!${f}`, 20000, 'channel ' + n); await c.js(`${f}.click()`); await wait(300); };
await finish([a, b], async () => {
  await a.open(); await a.type('.field input', 'Mara'); await a.click('Orange'); await a.click('Continue'); await a.click('Create or join a server'); await a.type('dialog input', 'Raid Crew'); await a.enter(); await a.until('!!document.querySelector(".comp")'); await a.say('We moved here!');
  await a.click('Invite people'); const link = await a.js(`new Promise(r=>{const f=()=>{const t=document.querySelector('.inv-t code').textContent.trim();t.length>30?r(t):setTimeout(f,50)};f()})`); await a.click('Close');
  await b.open(); await b.type('.field input', 'Theo'); await b.click('Green'); await b.click('Continue'); await b.click('Create or join a server'); await b.click('Join with a link'); await b.type('dialog input', link); await b.enter(); await b.until('!!document.querySelector(".comp")', 90000, 'joining'); step('joined');
  await b.js('document.querySelector(".sname").click()'); if (await b.js('/Bring Discord/.test(document.querySelector(".menu").textContent)')) throw new Error('a member is offered the import'); await b.js('document.querySelector(".sname").click()');
  await a.js('document.querySelector(".sname").click()'); await a.click('Bring Discord messages'); await a.until('!!document.querySelector("dialog .field input")'); await a.shot('1 token'); await a.type('dialog input', 'wrong'); await a.enter(); await a.until('/not a bot token/.test(document.querySelector("dialog .err")?.textContent)');
  await a.type('dialog input', TOKEN); await a.enter(); await a.until('/cannot read messages yet/.test(document.querySelector("dialog").textContent)', 9000, 'the missing switch'); await a.shot('2 switch'); d.content = true; await go(a);
  await a.until(`!!document.querySelector('dialog input[type=radio]')`, 9000, 'the servers'); await a.shot('3 server'); await go(a); await a.until(`!!${box('raids')}`, 9000, 'the channels'); await a.shot('4 channels'); await go(a);
  await a.until('/are here now/.test(document.querySelector("dialog").textContent)', 30000, 'the end'); await a.shot('5 done'); step('brought over', await a.js('document.querySelector("dialog strong").textContent')); await a.click('Done');
  await open(a, 'general'); await a.until('document.querySelectorAll(".m").length===9', 8000, 'all in general'); await a.shot('6 general'); if (!(await a.js('[...document.querySelectorAll(".m")].at(-1).textContent.includes("We moved here!")'))) throw new Error('the new message is not last');
  await open(b, 'raids'); await b.until('document.querySelectorAll(".m").length===100', 20000, 'raids at Theo'); if (await b.js('[...document.querySelectorAll(".ch")].some(x=>x.textContent.includes("staff"))')) throw new Error('the private channel is open');
  await b.shot('7 friend'); await open(b, 'general'); await b.until('[...document.querySelectorAll(".m img")].some(i=>i.naturalWidth>0)', 15000, 'the picture at Theo'); step('a friend sees the same, with the picture');
  await b.until('document.querySelectorAll(".lcard").length===2&&!!document.querySelector(".lcard img")?.naturalWidth', 15000, 'link previews at Theo'); await b.js('document.querySelector(".lcard").scrollIntoView({block:"center"})'); await b.shot('8 previews'); step('link previews');
  const r = await a.js('host.call("oldState").then(s=>JSON.stringify(s))'); if (r.includes(TOKEN.slice(0, 20)) || JSON.stringify(a.log).includes(TOKEN.slice(0, 20))) throw new Error('the token leaked'); step('token nowhere to be seen');
});
