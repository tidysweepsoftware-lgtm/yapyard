// Shares a whole real screen between two copies and measures it. Saves no pictures, because the screen belongs to the person using this PC.
// node test/real-screen.mjs [exe or -] "" [2] [more switches for the copies, such as --force_low_power_gpu]
import { spawn } from 'node:child_process';
import electron from 'electron';
import { Copy, finish, step, tmp, wait } from './copy.mjs';
const n = 2, NAMES = ['Mara', 'Theo'], COL = ['Orange', 'Green'], more = process.argv.slice(5);
const all = NAMES.map((x, i) => new Copy(x.toLowerCase(), 9421 + i, ['--use-fake-device-for-media-stream', '--mute-audio', ...more])), [a, b] = all;
const env = { ...process.env, MOVER: tmp }; delete env.ELECTRON_RUN_AS_NODE; const mover = spawn(electron, ['test/mover.cjs'], { env, stdio: 'ignore' }); process.on('exit', () => mover.kill());
const stage = (h) => `document.querySelector(".stage video")?.videoHeight${h ? '===' + h : '>0'}`;
const rate = async (c, s = 4) => { const f = async () => (await c.js('video.stats()')).filter((x) => x.type === (c === a ? 'outbound-rtp' : 'inbound-rtp')), x = await f(); await wait(s * 1000); return (await f()).map((y) => { const o = x.find((z) => z.name === y.name && z.h === y.h) ?? y; return { ...y, real: Math.round((y.frames - o.frames) / s), mbps: Math.round((y.bytes - o.bytes) * 8 / s / 1e5) / 10 }; }); };
const line = (l) => l.map((x) => `${x.name} ${x.w}x${x.h} ${x.real} fps ${x.mbps} Mb lost ${x.lost ?? '-'} froze ${x.freezes ?? '-'} ${x.why ?? ''}`).join(' | ');

const REMEMBER = '(()=>{window.pcs=[];const P=RTCPeerConnection.prototype,s=P.setRemoteDescription;P.setRemoteDescription=function(d){if(!pcs.includes(this))pcs.push(this);return s.call(this,d)}})()';
await finish(all, async () => {
  await a.open(); await a.js(REMEMBER); await a.type('.field input', NAMES[0]); await a.click(COL[0]); await a.click('Continue'); await a.click('Create or join a server'); await a.type('dialog input', 'Game Night'); await a.enter(); await a.until('!!document.querySelector(".comp")');
  await a.click('Invite people'); const link = await a.js(`new Promise(r=>{const g=()=>{const t=document.querySelector('.inv-t code').textContent.trim();t.length>30?r(t):setTimeout(g,50)};g()})`); await a.click('Close');
  for (const [i, c] of all.entries()) if (i) { await c.open(); await c.type('.field input', NAMES[i]); await c.click(COL[i % 4]); await c.click('Continue'); await c.click('Create or join a server'); await c.click('Join with a link'); await c.type('dialog input', link); await c.enter(); await c.until('!!document.querySelector(".comp")', 90000, 'joined'); }
  for (const c of all) await c.until(`document.querySelectorAll(".person").length>=${n}`, 60000, 'everyone in the list');
  for (const c of all) { await c.click('Lounge'); await c.until('!!document.querySelector(".tile")'); } for (const c of all) await c.until(`sound.now.linked.size===${n - 1}`, 60000, 'linked'); step('in one call', n); step('graphics card and AV1', JSON.stringify(await a.js('video.av1()')));
  for (const [size, fps] of (process.env.ONLY ? [[1440, 60]] : [[1440, 60], [1080, 60], [720, 30]])) {
    if (size === 1440) { await a.click('Share your screen'); await a.until('document.querySelectorAll(".srcs button").length>0'); } else await a.click('You are sharing. Change or stop');
    await a.click(size + 'p'); await a.click(fps + ' fps'); if (size === 1440) { await a.click('Start sharing'); await a.until('!!video.now.screen', 15000, 'sharing'); await b.click('Watch stream'); } else await a.click('Close');
    let best = 0; const t = Date.now(); try { await b.until(stage(size), 45000); best = Date.now() - t; } catch { best = 'never, at ' + await b.js('document.querySelector(".stage video")?.videoHeight'); }
    const said = []; for (let i = 0; i < (size === 1440 ? 14 : 6); i++) { await wait(2500); said.push(await a.js(`(async()=>{const o=[];for(const p of pcs)for(const x of (await p.getStats()).values()){if(x.type==='outbound-rtp'&&x.kind==='video'&&x.framesEncoded>0)o.push((x.encoderImplementation||'').replace(/.*\\(|\\).*| Encoder MFT/g,'')+' '+x.frameHeight+' '+x.framesPerSecond+'fps '+x.qualityLimitationReason);if(x.type==='candidate-pair'&&x.nominated&&x.availableOutgoingBitrate)o.push('line '+Math.round(x.availableOutgoingBitrate/1e5)/10)}return o.join(', ')+' step '+[...video.lines.values()].map(l=>l.at+' room '+Math.round(l.room/1e5)/10)})()`)); }
    step(size + 'p ' + fps, 'full size after ' + best + ' ms\n     ' + said.join('\n     ')); step('received', line(await rate(b))); if (process.env.LOG) (await import('node:fs')).writeFileSync(process.env.LOG, a.log.join(''));
  }
});
