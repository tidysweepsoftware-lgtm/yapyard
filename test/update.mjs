// Checks that an update keeps everything. Nothing is installed: the old program writes into a throw-away folder and the new one opens it.
// node test/update.mjs <old program .exe> <new program .exe> <folder for pictures>
import path from 'node:path'; import fs from 'node:fs';
const newExe = process.argv[3]; process.argv[3] = process.argv[4];
const lib = await import('./copy.mjs'), { Copy, finish, step, tmp } = lib, a = new Copy('mara', 9351);
await finish([a], async () => {
  await a.open(); await a.type('.field input', 'Mara'); await a.click('Continue'); await a.click('Create or join a server'); await a.type('dialog input', 'Game Night'); await a.enter(); await a.until('!!document.querySelector(".comp")'); await a.say('Written in the old version'); await a.sees('Written in the old version', 3000); await a.close(); step('old version used');
  const old = fs.readFileSync(path.join(tmp, 'mara', fs.readdirSync(path.join(tmp, 'mara')).find((n) => n.endsWith(' - t-mara')), 'account.key')); lib.setExe(newExe); await a.open(); await a.sees('Written in the old version', 5000); await a.say('And in the new one'); await a.sees('And in the new one', 3000); await a.click('Settings'); await a.click('About'); step('after the update', await a.js('document.querySelector(".pg strong").textContent')); await a.click('Close settings');
  if (!fs.readFileSync(path.join(tmp, 'mara', 'Yapyard - t-mara', 'account.key')).equals(old)) throw new Error('another account'); step('account folders', fs.readdirSync(path.join(tmp, 'mara')).join(', '));
  await a.js(`(async()=>{const v=await host.call('view',localStorage.srv),f=await host.stageBytes(new Uint8Array([1,2,3]),'a.txt');await host.call('say',v.server.id,v.server.channel.id,'',[{key:f.key}])})()`); await a.until('!!document.querySelector(".file")'); step('new features work on old chats'); await a.close();
  await a.open(); await a.sees('And in the new one', 5000); await a.until('!!document.querySelector(".file")');
  // Servers from before voice get their first voice channel here.
  await a.shot('old server'); if (!await a.js('[...document.querySelectorAll(".ch button")].some(x=>/Lounge/.test(x.textContent))')) { await a.js(`[...document.querySelectorAll('[aria-label="Create channel"]')].at(-1).click()`); await a.type('dialog input', 'Lounge'); await a.enter(); await a.until('[...document.querySelectorAll(".ch button")].some(x=>/Lounge/.test(x.textContent))', 8000, 'voice channel'); step('voice channel in an old server'); }
  await a.close(); step('opens again');
});
