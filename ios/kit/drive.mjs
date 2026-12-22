// Drives Yapyard in the iPhone simulator (on a Mac): runs code in its page, takes pictures, starts and stops it.
import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path'; import { execFileSync, spawn } from 'node:child_process';
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms)), ID = 'com.tidysweepsoftware.yapyard', OUT = process.env.OUT ?? 'out';
const wait = new Map(), jobs = []; let want = null, n = 0, page = null;
const next = () => { if (want && jobs.length) { want.end(JSON.stringify(jobs.shift())); want = null; } };
http.createServer((q, s) => {
  s.setHeader('access-control-allow-origin', '*');
  if (q.url.startsWith('/next')) { page = q.url.split('page=')[1]; want?.end('{}'); want = s; const t = setTimeout(() => { if (want === s) { want = null; s.end('{}'); } }, 8000); s.on('close', () => { clearTimeout(t); if (want === s) want = null; }); next(); return; }
  let b = ''; q.on('data', (d) => { b += d; }); q.on('end', () => { s.end(); try { const a = JSON.parse(b), w = wait.get(a.id); wait.delete(a.id); if (a.e) w?.no(new Error(a.e)); else w?.ok(a.v); } catch {} });
}).listen(9777, '127.0.0.1').unref();
export const js = (code, ms = 20000) => new Promise((ok, no) => { const id = ++n, t = setTimeout(() => { wait.delete(id); const i = jobs.findIndex((j) => j.id === id); if (i >= 0) jobs.splice(i, 1); no(new Error('the page did not answer: ' + code.slice(0, 80))); }, ms); wait.set(id, { ok: (v) => { clearTimeout(t); ok(v); }, no: (e) => { clearTimeout(t); no(e); } }); jobs.push({ id, code }); next(); });
export const until = async (f, ms, what) => { const e = Date.now() + ms; while (Date.now() < e) { try { const v = await f(); if (v) return v; } catch {} await sleep(300); } throw new Error(`waited ${ms / 1000} s for ${what}`); };
export const sim = (...a) => execFileSync('xcrun', ['simctl', ...a], { encoding: 'utf8', timeout: 120000, stdio: ['ignore', 'pipe', 'pipe'] });
export const PHONE = process.env.PHONE;
export const shot = (name) => { try { execFileSync('xcrun', ['simctl', 'io', PHONE, 'screenshot', path.join(OUT, name + '.png')], { timeout: 10000, stdio: 'ignore' }); } catch { console.log('      no picture of', name); } };
const HELP = `window.t = {
  find: (x) => [...document.querySelectorAll('button,[role=button],.row')].find((b) => (b.getAttribute('aria-label') ?? '') === x || b.textContent.trim() === x) ?? [...document.querySelectorAll('button')].find((b) => b.textContent.includes(x)),
  tap: (x) => { const b = t.find(x); if (!b) throw Error('no button ' + x); b.click(); return true; },
  type: (x, v) => { const f = [...document.querySelectorAll('input,textarea')].find((i) => i.placeholder?.includes(x) || i.closest('label')?.textContent.includes(x) || i.getAttribute('aria-label') === x); if (!f) throw Error('no field ' + x); Object.getOwnPropertyDescriptor(f.constructor.prototype, 'value').set.call(f, v); f.dispatchEvent(new Event('input', { bubbles: true })); return true; },
  has: (x) => document.body.textContent.includes(x),
  fake: () => { navigator.mediaDevices.getUserMedia = async () => { const c = new AudioContext(), o = c.createOscillator(), to = c.createMediaStreamDestination(); o.frequency.value = 440; o.connect(to); o.start(); window.fakeMic = c; return to.stream; }; return true; },
  wide: () => [...document.querySelectorAll('*')].filter((e) => e.scrollWidth > innerWidth + 1 && getComputedStyle(e).overflowX === 'visible' && e.getBoundingClientRect().right > innerWidth + 1).map((e) => e.className || e.tagName).slice(0, 5),
}; 1`;
let run = null;
export async function launch() {
  const was = page; run = spawn('xcrun', ['simctl', 'launch', '--console-pty', '--terminate-running-process', PHONE, ID], { stdio: ['ignore', fs.openSync(path.join(OUT, 'phone.log'), 'a'), fs.openSync(path.join(OUT, 'phone.log'), 'a')] });
  await until(() => page && page !== was, 60000, 'the app page to start'); await until(() => js(HELP, 3000), 20000, 'the helpers');
}
/** The page may have opened again by itself (after an account came). */
export const help = () => until(() => js(HELP, 3000), 30000, 'the helpers');
export const stop = () => { try { sim('terminate', PHONE, ID); } catch {} run?.kill(); run = null; };
export const tap = (x) => js(`t.tap(${JSON.stringify(x)})`), type = (x, v) => js(`t.type(${JSON.stringify(x)}, ${JSON.stringify(v)})`), sees = (x, ms = 15000) => until(() => js(`t.has(${JSON.stringify(x)})`), ms, `"${x}" on the screen`), host = (name, ...a) => js(`yap.call(${JSON.stringify(name)}, ...${JSON.stringify(a)})`);
