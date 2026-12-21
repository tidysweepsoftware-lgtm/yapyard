// A new copy with an older one (as friends who did not update yet): joining, a call, and a stream each way.
// OLD=<folder of the older source, built> MODE=direct|hidden node test/old-friends.mjs - [folder for pictures]
import { spawn } from 'node:child_process';
import electron from 'electron';
import { Copy, finish, step, tmp, wait } from './copy.mjs';
const OLD = process.env.OLD, here = process.cwd(), q = ['--use-fake-device-for-media-stream', '--mute-audio'];
const a = new Copy('newer', 9671, q), b = new Copy('older', 9672, q); a.mode = process.env.MODE || 'direct';
const env = { ...process.env, MOVER: tmp }; delete env.ELECTRON_RUN_AS_NODE; const mover = spawn(electron, ['test/mover.cjs'], { env, stdio: 'ignore' }); process.on('exit', () => mover.kill());
const pick = `[...document.querySelectorAll(".srcs button")].find(x=>/Moving picture/.test(x.textContent))`, plays = `document.querySelectorAll(".stage video").length===1&&[...document.querySelectorAll(".stage video")].every(v=>v.videoHeight>0&&v.currentTime>0.2)`;
const share = async (c) => { await c.click('Share your screen'); await c.click('One window'); await c.until(`!!${pick}`, 9000, 'the moving window'); await c.js(pick + '.click()'); await c.click('Start sharing'); await c.until('!!video.now.screen', 15000, 'sharing'); };
await finish([a, b], async () => {
  await a.open(); await a.type('.field input', 'Newer'); await a.click('Continue');
  if (await a.js('document.body.textContent.includes("How should Yapyard connect you?")')) await a.click('Continue');
  await a.click('Create or join a server'); await a.type('dialog input', 'Mixed'); await a.enter(); await a.until('!!document.querySelector(".comp")');
  await a.click('Invite people'); const link = await a.js(`new Promise(r=>{const g=()=>{const t=document.querySelector('.inv-t code').textContent.trim();t.length>30?r(t):setTimeout(g,50)};g()})`); await a.click('Close');
  process.chdir(OLD); try { await b.open(); } finally { process.chdir(here); }
  await b.type('.field input', 'Older'); await b.click('Continue'); await b.click('Create or join a server'); await b.click('Join with a link'); await b.type('dialog input', link); await b.enter();
  if (a.mode === 'hidden') { await a.until('document.body.textContent.includes("Let in")', 60000, 'the join ask'); await a.click('Let in'); }
  await b.until('!!document.querySelector(".comp")', 90000, 'the older copy joined'); step('older copy joined', a.mode);
  await b.say('Hello from the older version'); await a.sees('Hello from the older version', 30000); await a.say('Hello from the newer version'); await b.sees('Hello from the newer version', 30000); step('messages both ways');
  for (const c of [a, b]) { await c.click('Lounge'); await c.until('!!document.querySelector(".tile")'); } for (const c of [a, b]) await c.until('sound.now.linked.size===1', 60000, 'linked'); step('in one call');
  await share(a); await b.until('!!document.querySelector(".tile.ask")', 15000, 'the offer'); await b.click('Watch stream'); await b.until(plays, 20000, 'the newer stream on the older copy'); step('newer shares, older watches');
  await a.js("video.stop('screen')"); await wait(2000); await share(b); await a.until('!!document.querySelector(".tile.ask")', 15000, 'the offer'); await a.click('Watch stream'); await a.until(plays, 20000, 'the older stream on the newer copy'); step('older shares, newer watches');
  console.log('ALL OK');
});
