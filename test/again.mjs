// Does the packed app open again by itself after it took an account over, and after it was removed? Nothing is shown on the screen or heard.
// node test/again.mjs <exe>
import { execSync } from 'node:child_process';
import { Copy, finish, step, wait } from './copy.mjs'; process.env.P2PCHAT_UNSEEN = '1'; process.env.P2PCHAT_AGAIN = '1'; process.env.P2PCHAT_ROUTER = JSON.stringify({ at: 'http://127.0.0.1:9/', client: '127.0.0.1' });
const a = new Copy('mara', 9781, ['--mute-audio']), n = new Copy('laptop', 9783, ['--mute-audio']), view = (c) => c.js(`host.call('view',null)`), must = (x, m) => { if (!x) throw new Error(m); };
/** The process that listens on this copy's own test port. */
const pid = (c) => Number(/LISTENING\s+(\d+)/.exec(execSync(`netstat -ano -p tcp | findstr 127.0.0.1:${c.port}`).toString())?.[1]);
const ids = new Set(), bye = async () => { for (const p of ids) try { process.kill(p); } catch {} };
const back = async (c, what) => { const was = pid(c), t = Date.now(); ids.add(was); await what(); for (let i = 0; i < 240; i++) { await wait(250); let now = 0; try { now = pid(c); } catch {} if (now && now !== was) { ids.add(now); await c.attach(); must((await c.js(`host.call('testWindow').then(w=>w.shown)`)) === false, 'a window is shown'); return ((Date.now() - t) / 1000).toFixed(1) + ' s'; } } throw new Error('did not open again'); };
await finish([a, n], async () => { try {
  await a.open(); await a.type('.field input', 'Mara'); await a.click('Continue'); await a.js(`host.call('createServer','Game Night')`); await n.open(); const code = await a.js(`host.call('addPc')`);
  await n.click('I use Yapyard on another PC'); await n.type('.codein input', code); const t = await back(n, () => { n.click('Continue').catch(() => {}); }); await n.until('!!document.querySelector(".srv:not(.home,.add,.help)")', 10000, 'the server'); const v = await view(n); must(v.me.name === 'Mara' && v.servers[0].name === 'Game Night', 'the account'); step('took the account over and opened again by itself', t);
  for (let i = 0; i < 200 && !(await view(n)).devices.list.every((d) => d.online); i++) await wait(200); must((await view(n)).devices.list.length === 2 && (await view(n)).devices.list.every((d) => d.online), 'the two PCs do not meet'); step('both PCs are connected afterwards');
  const me = (await view(a)).devices.list.find((d) => !d.me).id, r = await back(n, () => a.js(`host.call('removePc',${JSON.stringify(me)})`)); await n.until('!!document.querySelector(".hello")', 10000, 'the welcome screen'); must(!(await view(n)).servers.length, 'something is left'); step('removed, and opened again empty', r);
} finally { await n.js('host.call("quit").catch(()=>{})').catch(() => {}); await Promise.race([wait(2500)]); await bye(); } });
