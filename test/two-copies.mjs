// Opens two real copies of the app with throw-away profiles and lets them chat over the real public helpers.
// node test/two-copies.mjs [path to a built exe] [folder for pictures]
import { spawn } from 'node:child_process';
import path from 'node:path';
import electron from 'electron';
import { Copy, exe, finish, step, tmp, wait } from './copy.mjs';

const a = new Copy('mara', 9351), b = new Copy('theo', 9352);
await finish([a, b], async () => {
  await a.open(); await a.shot('01 welcome'); await a.type('.field input', 'Mara'); await a.click('Continue'); await a.until('!!document.querySelector(".mid")'); await a.shot('02 start'); step('first start');
  await a.click('Create or join a server'); await a.type('dialog input', 'Game Night'); await a.shot('03 create'); await a.enter(); await a.until('!!document.querySelector(".comp")'); step('server created');
  await a.say('First one here.'); await a.sees('First one here.', 3000);
  await a.click('Invite people'); const link = await a.js(`new Promise(r=>{const f=()=>{const t=document.querySelector('.inv-t code').textContent.trim();t.length>30?r(t):setTimeout(f,50)};f()})`); await a.shot('04 invite'); await a.click('Close');
  await b.open(); await b.type('.field input', 'Theo'); await b.click('Green'); await b.click('Continue'); await b.click('Create or join a server'); await b.click('Join with a link');
  await b.type('dialog input', 'nonsense'); await b.enter(); await b.until('/complete invite/.test(document.querySelector(".err")?.textContent)'); step('bad link explained');
  await b.type('dialog input', link); await b.enter(); await b.until('!!document.querySelector(".spin")', 5000).catch(() => {}); await b.shot('05 looking');
  step('joined over the internet helpers, ms', await b.until('!!document.querySelector(".comp")', 90000, 'joining')); await b.sees('First one here.', 3000);
  await b.say('Hi Mara, it works!'); step('Theo to Mara, ms', await a.sees('Hi Mara, it works!', 10000));
  await a.say('Nice. Here is the route: https://example.com/route.'); await b.sees('Nice. Here is the route: https://example.com/route.', 10000);
  step('link is clickable', await b.js('document.querySelector(".m a").textContent')); await a.say('<b>not bold</b> & "quotes"'); await b.sees('<b>not bold</b> & "quotes"', 5000);
  await a.until('/Delivered to everyone/.test(document.body.textContent)', 5000); step('delivery shown');
  await a.until('/Connected to 1 person/.test(document.body.textContent)&&/\\d+ ms/.test(document.querySelector(".vcard").textContent)', 12000); step('status', await a.js('document.querySelector(".vcard").innerText.replace("\\n",": ")'));
  await a.js(`document.querySelector('[aria-label="Create channel"]').click()`); await a.type('dialog input', 'Raid Planning'); await a.enter(); await b.until('[...document.querySelectorAll(".ch span")].some(s=>s.textContent==="raid-planning")'); await a.say('New channel'); await b.until('!!document.querySelector(".ch em")'); step('channel and unread count');
  await b.shot('06 chat Theo'); await a.shot('07 chat Mara');
  await b.close(); step('Theo closed'); await a.until('/Nobody else is online/.test(document.body.textContent)', 60000); await a.say('Sent while you were away'); await a.until('/Waiting for Theo/.test(document.body.textContent)'); await a.shot('08 friend offline'); step('offline shown');
  await b.open(); step('back online, ms', await b.until('[...document.querySelectorAll(".ch em")].some(e=>+e.textContent===2)', 90000, 'missed message')); await b.js('[...document.querySelectorAll(".ch button")].find(x=>x.textContent.startsWith("raid-planning")).click()'); await b.sees('Sent while you were away', 5000); step('missed message read');
  await a.click('Settings'); await a.shot('09 settings'); await a.click('Privacy'); await a.shot('10 privacy'); await a.click('About'); await a.shot('11 about'); await a.click('Close settings');
  await b.click('Settings'); await b.type('.full .field input', 'Theodor'); await b.click('Save'); await b.click('Close settings'); await a.until('[...document.querySelectorAll(".person b")].some(x=>x.textContent==="Theodor")'); step('renamed for both');
  await a.js('document.querySelector(".sname").click()'); await a.shot('12 menu'); await a.js('document.querySelector(".sname").click()');
  for (const [n, w] of [['narrow', 820], ['wide', 1920]]) { await a.cmd('Emulation.setDeviceMetricsOverride', { width: w, height: n === 'wide' ? 1040 : 520, deviceScaleFactor: 1, mobile: false }); await a.shot('13 ' + n); const over = await a.js('document.documentElement.scrollWidth>innerWidth'); if (over) throw new Error(n + ' is cut off'); } await a.cmd('Emulation.clearDeviceMetricsOverride');
  await b.js('document.querySelector(".sname").click()'); await b.click('Leave server'); await b.shot('14 leave'); await b.js('document.querySelector("dialog form button").click()'); await b.until('/Start with a server/.test(document.body.textContent)'); await a.until('document.querySelectorAll(".person").length===1', 10000, 'Theo gone from the list'); step('left the server');
  spawn(exe ?? electron, [...(exe ? [] : ['.']), '--profile=t-theo', link], { env: { ...process.env, P2PCHAT_HOME: path.join(tmp, 'theo') }, stdio: 'ignore' });
  await b.until(`document.querySelector('dialog input')?.value===${JSON.stringify(link)}`, 15000, 'the invite link to open in the running app'); await b.shot('15 from link'); await b.js('document.querySelector("dialog form button").click()'); step('invite link opened the app, joined again, ms', await b.until('!!document.querySelector(".comp")', 90000, 'joining again'));
  await a.say('Welcome back'); await b.click('general').catch(() => {}); await b.until('document.querySelectorAll(".person").length===2'); step('both listed');
});
