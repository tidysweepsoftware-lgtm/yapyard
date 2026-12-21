// The new screens of the security pass, in two hidden copies: the status menu on the own name, "Sharing" next to a
// name opens that stream (joining the call first), the disappearing-messages setting and the chat lock in Settings.
// UNSEEN only: nothing is shown on the screen and nothing on it is captured; the shared picture is a drawn one.
// node test/new-screens.mjs [exe or -] [folder for pictures]
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import electron from 'electron';
import { Copy, finish, step, tmp, wait } from './copy.mjs';
import { windows } from '../src/main/protect.js';
process.env.UNSEEN = '1'; process.env.P2PCHAT_UNSEEN = '1'; process.env.P2PCHAT_ROUTER = JSON.stringify({ at: 'http://127.0.0.1:9/', client: '127.0.0.1' }); process.env.P2PCHAT_MODE = 'direct';
const DRAWN = `navigator.mediaDevices.getDisplayMedia=async()=>{const c=document.createElement('canvas');c.width=640;c.height=360;const g=c.getContext('2d');let n=0;setInterval(()=>{g.fillStyle='#00a040';g.fillRect(0,0,640,360);g.fillStyle='#fff';g.fillRect(n++%600,0,20,20)},30);return c.captureStream(30)}`;
const a = new Copy('mara', 9731, ['--use-fake-device-for-media-stream', '--mute-audio']), b = new Copy('theo', 9732, ['--use-fake-device-for-media-stream', '--mute-audio']);
const file = path.join(tmp, 'title.txt'); fs.writeFileSync(file, 'Test film - YouTube - Google Chrome');
const env = { ...process.env, MOVER: tmp, TITLE: file }; delete env.ELECTRON_RUN_AS_NODE; const film = spawn(electron, ['test/film.cjs'], { env, stdio: 'ignore' }); process.on('exit', () => film.kill());
const V = 'document.querySelector(".stage video")', green = `(()=>{const v=${V};if(!v?.videoWidth)return false;const c=document.createElement('canvas');c.width=c.height=8;const g=c.getContext('2d');g.drawImage(v,0,0,8,8);const d=g.getImageData(4,5,1,1).data;return d[1]>110&&d[0]<70})()`;
const call = (c, name, ...args) => c.js('host.call(' + JSON.stringify(name) + ', ...' + JSON.stringify(args) + ')');
const byText = (sel, t) => `[...document.querySelectorAll(${JSON.stringify(sel)})].find(x=>x.textContent.includes(${JSON.stringify(t)}))`;
await finish([a, b], async () => {
  await a.open(); await a.type('.field input', 'Mara'); await a.click('Continue'); await a.click('Create or join a server'); await a.type('dialog input', 'Game Night'); await a.enter(); await a.until('!!document.querySelector(".comp")'); await a.click('Invite people'); const link = await a.js(`new Promise(r=>{const g=()=>{const t=document.querySelector('.inv-t code').textContent.trim();t.length>30?r(t):setTimeout(g,50)};g()})`); await a.click('Close');
  await b.open(); await b.type('.field input', 'Theo'); await b.click('Continue'); await b.click('Create or join a server'); await b.click('Join with a link'); await b.type('dialog input', link); await b.enter(); await b.until('!!document.querySelector(".comp")', 90000, 'joined');
  // 1. The status menu on the own name.
  await b.js('document.querySelector(".me .mest").click()'); await b.until(`!!${byText('.menu button', 'Appear offline')}`, 4000, 'the menu'); await b.shot('n1-status-menu');
  await b.js(`${byText('.menu button', 'Appear offline')}.click()`); await b.until(`document.querySelector(".me .mest small").textContent==='Appearing offline'`, 4000, 'own status');
  await a.until(`!![...document.querySelectorAll('.members .off, .members [class*=off]')].length || !(${byText('.members button', 'Theo')})`, 6000, 'Theo offline for Mara').catch(() => {});
  const seen = await call(a, 'view', (await call(a, 'view')).servers[0].id); const theo = seen.server.members.find((m) => m.name === 'Theo'); if (theo.online) throw new Error('Mara still sees Theo online'); step('status menu: Appear offline, and Mara sees Theo offline');
  await b.js('document.querySelector(".me .mest").click()'); await b.js(`${byText('.menu button', 'Online')}.click()`); await wait(800); const back = await call(a, 'view', seen.server.id); if (!back.server.members.find((m) => m.name === 'Theo').online) throw new Error('not online again'); step('back to Online');
  // 2. Mara shares; Theo is not in the call and clicks "Sharing" next to her name.
  await a.click('Lounge'); await a.until('!!document.querySelector(".tile")'); let hwnd = 0; await a.js(DRAWN);
  for (let i = 0; i < 50 && !hwnd; i++) { hwnd = (await windows()).find((w) => w.title === 'Test film - YouTube - Google Chrome' && w.r[0] < -9000)?.id ?? 0; await wait(100); } if (!hwnd) throw new Error('no off-screen window');
  await a.js(`void video.share({id:'window:${hwnd}:0',name:'Film'},{h:720,fps:30,sound:false})`); await a.until('!!video.now.screen', 15000);
  await b.until(`!!document.querySelector(".inv .shr")`, 15000, 'Sharing next to Mara'); await b.shot('n2-sharing-label'); await b.js('document.querySelector(".inv .shr").click()');
  await b.until(green, 25000, 'the stream opens by itself'); await b.shot('n3-stream-open'); step('Sharing: joined the call and the stream opened');
  await b.js('void globalThis.voice?.leave?.()'); await a.js('void globalThis.voice?.leave?.()'); await wait(500);
  // 3. Disappearing messages in the channel dialog, then the clock in the header.
  await a.click('general').catch(() => {}); await a.js(`${byText('.chans button, .chans a, .chans div', 'general')}?.dispatchEvent(new MouseEvent('contextmenu',{bubbles:true,clientX:200,clientY:200}))`); await a.until(`!!${byText('.menu button', 'Edit channel')}`, 4000, 'channel menu'); await a.js(`${byText('.menu button', 'Edit channel')}.click()`);
  await a.until(`!!${byText('dialog .seg button', '1 day')}`, 4000, 'the setting'); await a.js(`${byText('dialog .seg button', '1 day')}.click()`); await a.shot('n4-channel-disappearing'); await a.click('Save'); await wait(600);
  await a.until(`!!document.querySelector('.chead .ttlb.on')`, 4000, 'the clock in the header'); await b.until(`!!document.querySelector('.chead .ttlb.on')`, 6000, 'Theo sees it too'); await a.shot('n5-header-clock'); step('disappearing: set to 1 day, both see it');
  // 4. Settings: Profile switch and the chat lock on the privacy page.
  await a.js('document.querySelector(".me [aria-label=Settings], .me button[title=Settings]")?.click()'); await a.click('Settings').catch(() => {}); await wait(500); await a.js(`${byText('button', 'Privacy & Security')}?.click()`); await wait(500);
  await a.js(`${byText('.row', 'Chats locked on this PC')}?.scrollIntoView()`); const lockRow = await a.js(`${byText('.row', 'Chats locked on this PC')}?.textContent ?? ''`); await a.shot('n6-chats-locked'); if (!/^Chats locked on this PCOn\./.test(lockRow.replace(/\s+/g, ' ').replace('PC On', 'PCOn'))) throw new Error('lock row: ' + lockRow.slice(0, 80));
  const v = await call(a, 'view'); if (v.chatsLocked !== true) throw new Error('chats not locked'); step('chat lock: on, and said in Settings');
});
