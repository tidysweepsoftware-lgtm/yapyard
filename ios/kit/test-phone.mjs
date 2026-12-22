// The whole app in the iPhone simulator with a PC copy (from this repository) on the same Mac. Needs PHONE (simulator id), APP (test copy of the app), PC (the PC app's folder), OUT.
import path from 'node:path'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import { pathToFileURL } from 'node:url';
import { ID, OUT, PHONE, help, host, js, launch, shot, sees, sim, sleep, stop, tap, type, until } from './drive.mjs';
const PC = path.resolve(process.env.PC), APP = path.resolve(process.env.APP); fs.mkdirSync(OUT, { recursive: true }); const t0 = Date.now(); let bad = 0;
const say = (...a) => console.log(`${((Date.now() - t0) / 1000).toFixed(0).padStart(4)} s`, ...a);
/** One part of the story: a failure is told with a picture, and the next part still runs. */
const part = async (name, f) => { try { await Promise.race([f(), sleep(150000).then(() => { throw new Error('took longer than 150 s'); })]); say('ok  ', name); return true; } catch (e) { bad++; say('FAIL', name + ':', e.message.split('\n').slice(0, 4).join(' | ')); try { shot('fail-' + name.replace(/\W+/g, '-')); } catch {} try { say('     screen:', (await js('document.body.innerText', 5000)).replace(/\s+/g, ' ').slice(0, 400)); say('     log:', (await js('testLog.splice(0).join(" || ")', 5000)).slice(0, 1200)); } catch {} return false; } };
const fresh = async () => { stop(); try { sim('uninstall', PHONE, ID); } catch {} sim('install', PHONE, APP); for (const s of ['microphone', 'camera']) try { sim('privacy', PHONE, 'grant', s, ID); } catch {} await launch(); };
process.env.LOCALAPPDATA ??= path.join(OUT, 'pc-local'); process.argv.length = 2; const cwd = process.cwd(); process.chdir(PC); const { Copy } = await import(pathToFileURL(path.join(PC, 'test/copy.mjs')).href), { codeAt, STEP } = await import(pathToFileURL(path.join(PC, 'src/core/totp.js')).href);
const pc = new Copy('pc', 9393, ['--use-fake-device-for-media-stream', '--mute-audio', '--use-fake-ui-for-media-stream', '--no-sandbox', '--use-mock-keychain']), call = (n, ...a) => pc.js(`host.call(${JSON.stringify(n)}, ...${JSON.stringify(a)})`);
let srv, link, ch, lounge, me;
await Promise.all([
  part('the PC copy starts', async () => { await pc.open(); await call('setProfile', { name: 'PC Tester', color: 0 }); srv = await call('createServer', 'Night Gamers'); link = await call('invite', srv, 24); const v = await call('view', srv); me = v.me.pub; ch = v.server.channels.find((c) => c.kind === 'text').id; lounge = v.server.channels.find((c) => c.kind === 'voice').id; await call('say', srv, ch, 'Hi iPhone, welcome to the server'); }),
  part('the app starts', async () => { process.chdir(cwd); await fresh(); await sees('Welcome to Yapyard', 30000); await sleep(700); shot('01-welcome'); }),
]);
say('page:', await js('`${innerWidth}x${innerHeight}, top ${getComputedStyle(document.body).getPropertyValue("--top")}, ${document.querySelector("#app")?.dataset.shape}, zoom ${visualViewport.scale}`').catch((e) => e.message));
await part('name and home', async () => { await type('Your name', 'Phone Tester'); await tap('Continue'); await sees('How should Yapyard connect you?'); await sleep(300); await tap('Continue'); await until(() => js(`!!t.find('Add a server')`), 15000, 'the home list'); await sleep(500); shot('02-home'); assert.deepEqual(await js('t.wide()'), []); });
await part('join by invitation', async () => { await tap('Add a server'); await sleep(400); shot('03-add'); await type('Invitation', 'Join me on Yapyard.\n' + link); await tap('Join server'); await until(() => js(`t.has('Text channels') && t.has('general')`), 90000, 'the server'); await sleep(500); shot('04-server'); });
await part('chat both ways', async () => {
  await tap('general'); await sees('Hi iPhone, welcome to the server', 30000); await type('Message', 'Hello from the iPhone'); await tap('Send');
  await until(async () => (await call('view', srv, ch)).server.messages?.some((m) => m.x === 'Hello from the iPhone'), 20000, 'the message on the PC'); await sleep(500); shot('05-chat'); assert.deepEqual(await js('t.wide()'), []); await tap('Back');
});
await part('a call both ways', async () => {
  await js('t.fake()'); await pc.js("sound.set.noise = 'off'"); await js("yap.voice.change({ noise: 'off' })"); await call('joinVoice', srv, lounge, { m: false, d: false }); await until(() => js(`t.has('PC Tester') && !!document.querySelector('.inv')`), 30000, 'the PC in the voice channel'); await tap('Lounge');
  await until(() => js('yap.voice.now.linked.size === 1'), 60000, 'the call to connect'); await sleep(1500); shot('06-call'); const ph = (await host('view')).me.pub;
  const now = async () => JSON.stringify(await js('({ problem: yap.voice.now.problem, noise: yap.voice.now.noise, talking: [...yap.voice.now.talking].length, mic: window.fakeMic?.state, outs: yap.calls.outputs?.() })'));
  try { await until(async () => await pc.js(`[...sound.now.talking].includes(${JSON.stringify(ph)})`) && await js(`[...yap.voice.now.talking].includes(${JSON.stringify(me)})`), 30000, 'both to hear each other'); } catch (e) { throw new Error(`${e.message}; phone ${await now()}; PC hears ${await pc.js('sound.now.talking.size')}`); } say('     ', await now());
});
await part('watch a stream', async () => {
  await pc.js(`navigator.mediaDevices.getDisplayMedia = async () => { const c = Object.assign(document.createElement('canvas'), { width: 1920, height: 1080 }), g = c.getContext('2d'); let n = 0; setInterval(() => { n++; g.fillStyle = 'hsl(' + (n * 3 % 360) + ',60%,35%)'; g.fillRect(0, 0, 1920, 1080); g.fillStyle = '#fff'; g.font = '160px sans-serif'; g.fillText('Test picture ' + n, 200, 600); }, 33); return c.captureStream(30); }`);
  await pc.js(`video.share({ id: 'window:999999:0', name: 'Test picture' }, { h: 1080, fps: 30, sound: false })`); await sees('LIVE', 30000); await sleep(500); shot('07-live'); await tap("Watch PC Tester's screen");
  await until(() => js(`(document.querySelector('.full video')?.getVideoPlaybackQuality().totalVideoFrames ?? 0) > 30`), 40000, 'the stream to play'); await sleep(1000); shot('08-stream'); say('     ', await js(`document.querySelector('.full video').videoHeight`), 'high'); await js('window.yapBack()'); await sleep(500);
});
await part('the call goes on behind another app', async () => {
  const ph = (await host('view')).me.pub; sim('launch', PHONE, 'com.apple.Preferences'); await sleep(25000); shot('09-behind'); const hears = await pc.js(`[...sound.now.talking].includes(${JSON.stringify(ph)})`), linked = await pc.js('sound.now.linked.size'); say('      after 25 s behind another app: linked', linked, ', the PC hears the phone', hears);
  sim('launch', PHONE, ID); await sleep(1500); assert.equal(linked, 1, 'the call was lost'); assert.ok(hears, 'the PC no longer hears the phone'); shot('10-back');
});
await part('leave the call', async () => { await tap('Leave the call'); await until(() => js(`!yap.voice.people().length || !t.find('Leave the call')`), 15000, 'leaving'); await call('leaveVoice'); await sleep(500); });
await part('settings pages', async () => { await tap('Settings'); await sees('My devices'); await sleep(400); shot('11-settings'); assert.deepEqual(await js('t.wide()'), []); for (const [row, n] of [['About', '12-about'], ['Calls in the background', '13-background'], ['Security', '14-security']]) try { await tap(row); await sleep(600); shot(n); await tap('Back'); await sleep(300); } catch (e) { say('      page', row, e.message.split('\n')[0]); } });
await part('kept after closing the app', async () => { stop(); await sleep(1000); await launch(); await sees('Night Gamers', 30000).catch(() => sees('Text channels', 5000)); const v = await host('view'); assert.equal(v.me.name, 'Phone Tester'); assert.ok(v.servers.some((s) => s.name === 'Night Gamers')); });
await part('take the account from the PC with 2FA', async () => {
  const key = (await call('faStart')).key.replaceAll(' ', ''), step = () => Math.floor(Date.now() / STEP); await call('faConfirm', codeAt(key, step())); const code = await call('addPc'); await fresh(); await sees('I use Yapyard on a PC', 30000); await tap('I use Yapyard on a PC'); await until(() => js(`!!document.querySelector('ol.steps')`), 9000, 'the code page'); shot('15-from-pc');
  const put = (x) => js(`(() => { const f = document.querySelector('.form input'); Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set.call(f, ${JSON.stringify(x)}); f.dispatchEvent(new Event('input', { bubbles: true })); return true; })()`);
  await put(code); await sleep(300); await tap('Continue'); await sees('Your account has 2FA on', 120000); await sleep(300); shot('16-asks-2fa'); await put(codeAt(key, step() + 1)); await sleep(200); await tap('Continue');
  await until(async () => { await help(); return (await host('view')).me.pub === me; }, 60000, 'the account'); await sees('Night Gamers', 30000).catch(() => {}); await sleep(1000); shot('17-account-here'); say('     ', await js(`yap.call('view').then((v) => v.me.name + ', ' + v.servers.map((s) => s.name))`));
});
try { say('page log:', (await js('testLog.join(" || ")')).slice(0, 1500)); } catch {}
console.log(bad ? `FAILED: ${bad} parts` : 'ALL OK'); process.exitCode = bad ? 1 : 0; stop(); try { pc.kill(); } catch {} setTimeout(() => process.exit(), 1500);
