// Sharing over a slow or bad connection. The upload of the sharing copy is throttled with test/cable.mjs.
// node test/slow-line.mjs [exe or -] [folder for pictures] [plain: without the graphics card, like an old PC]
import { spawn } from 'node:child_process';
import electron from 'electron';
import { line, plug } from './cable.mjs';
import { Copy, finish, step, tmp, wait } from './copy.mjs';
const all = ['Mara', 'Theo'].map((x, i) => new Copy(x.toLowerCase(), 9391 + i, ['--use-fake-device-for-media-stream', '--mute-audio', ...(process.argv[4] === 'plain' ? ['--disable-accelerated-video-encode', '--disable-accelerated-video-decode'] : [])])), [a, b] = all;
const env = { ...process.env, MOVER: tmp }; delete env.ELECTRON_RUN_AS_NODE; const mover = spawn(electron, ['test/mover.cjs'], { env, stdio: 'ignore' }); process.on('exit', () => mover.kill());
const net = (mbps, loss = 0, delay = 10) => Object.assign(line, { mbps, loss, delay });
const look = async (what, s = 5) => { const f = () => b.js(`(async()=>{const v=(await video.stats()).find(x=>x.type==='inbound-rtp'&&x.frames),m=(await sound.facts()).find(x=>x.type==='inbound-rtp');return {...v,m}})()`), x = await f(); await wait(s * 1000); const y = await f(), l = await a.js('[...video.lines.values()].map(l=>[l.at,Math.round(l.room/1e5)/10,l.why])[0]'); step(what, `${y.w}x${y.h} ${Math.round((y.frames - x.frames) / s)} fps ${Math.round((y.bytes - x.bytes) * 8 / s / 1e5) / 10} Mb, froze ${y.freezes - x.freezes}, lost ${y.lost - x.lost}, voice filled in ${Math.round((y.m.concealed - x.m.concealed) / (y.m.samples - x.m.samples) * 1e4) / 100}%, step ${l}`); return y; };
await finish(all, async () => {
  await a.open(); await b.open(); await plug(a, b); await a.type('.field input', 'Mara'); await a.click('Continue'); await a.click('Create or join a server'); await a.type('dialog input', 'Game Night'); await a.click('Create server'); await a.until('!!document.querySelector(".comp")');
  await a.click('Invite people'); const link = await a.js(`new Promise(r=>{const g=()=>{const t=document.querySelector('.inv-t code').textContent.trim();t.length>30?r(t):setTimeout(g,50)};g()})`); await a.click('Close');
  await b.type('.field input', 'Theo'); await b.click('Continue'); await b.click('Create or join a server'); await b.click('Join with a link'); await b.type('dialog input', link); await b.enter(); await b.until('!!document.querySelector(".comp")', 90000, 'joined');
  for (const c of all) { await c.click('Lounge'); await c.until('!!document.querySelector(".tile")'); } for (const c of all) await c.until('sound.now.linked.size===1', 60000, 'linked');
  const pick = `[...document.querySelectorAll(".srcs button")].find(x=>/Moving picture/.test(x.textContent))`;
  await a.click('Share your screen'); await a.click('One window'); await a.until(`!!${pick}`, 9000); await a.js(pick + '.click()'); await a.click('1440p'); await a.click('60 fps'); await a.click('Start sharing'); await b.click('Watch stream'); await b.until('document.querySelector(".stage video")?.videoHeight>0', 20000); if (!line.sent) throw new Error('not through the cable'); await wait(12000); await look('free line'); step('codec', JSON.stringify(await a.js('[video.av1(),[...video.lines.values()].map(l=>[l.codec,Math.round(l.ms*10)/10])]')));
  if (process.argv[4] === 'plain') { for (let i = 0; i < 4; i++) { await wait(6000); await look('processor only', 4); } const n = (await a.cmd('Performance.enable'), 0); return n; }
  for (const [m, loss] of [[8, 0], [3, 0], [1, 0]]) { await net(m, loss); await look(`${m} Mbps, at first`); await wait(14000); await look(`${m} Mbps, later`); }
  await b.shot('91 slow'); await a.click('You are sharing. Change or stop'); await a.shot('92 slow, sharing'); await a.click('Close');
  await net(0); for (let i = 0; i < 8; i++) { await wait(8000); await look('free again', 3); }
  await net(40, 3); await wait(8000); await look('3 percent lost packets'); await net(40, 0, 100); await wait(8000); await look('100 ms away');
});
