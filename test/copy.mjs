// Drives real copies of the app with throw-away profiles.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import electron from 'electron';

export let exe = process.argv[2] && process.argv[2] !== '-' ? process.argv[2] : null; export const setExe = (p) => { exe = p; };
export const shots = process.argv[3];
export const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'p2pchat-')), wait = (ms) => new Promise((r) => setTimeout(r, ms));
if (shots && shots !== '-') fs.mkdirSync(shots, { recursive: true });
export class Copy {
  constructor(name, port, args = []) { this.args = args; this.name = name; this.port = port; this.log = []; }
  async open() {
    // Older tests were written for Direct; a test of Hidden from strangers sets `mode`, or '' to see the first-start choice.
    const env = { ...process.env, P2PCHAT_HOME: path.join(tmp, this.name), P2PCHAT_MODE: this.mode ?? process.env.P2PCHAT_MODE ?? 'direct' }; fs.mkdirSync(env.P2PCHAT_HOME, { recursive: true });
    this.p = spawn(exe ?? electron, [...(exe ? [] : ['.']), `--remote-debugging-port=${this.port}`, `--profile=t-${this.name}`, ...this.args], { env, stdio: ['ignore', 'pipe', 'pipe'] });
    for (const s of [this.p.stdout, this.p.stderr]) s.on('data', (d) => this.log.push(String(d)));
    await this.attach();
  }
  /** Connects to the window, also to one that opened again by itself. */
  async attach() {
    let page; for (let i = 0; i < 80 && !page; i++) { await wait(250); try { page = (await (await fetch(`http://127.0.0.1:${this.port}/json`)).json()).find((t) => t.type === 'page'); } catch {} }
    if (!page) throw new Error(this.name + ' did not open: ' + this.log.join('').slice(-800));
    this.ws = new WebSocket(page.webSocketDebuggerUrl); await new Promise((r, j) => { this.ws.onopen = r; this.ws.onerror = j; });
    this.n = 0; this.wait = new Map();
    this.ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.id) this.wait.get(d.id)?.(d); else if (d.method === 'Runtime.consoleAPICalled' || d.method === 'Runtime.exceptionThrown' || d.method === 'Log.entryAdded') this.log.push(JSON.stringify(d.params).slice(0, 2500)); };
    await this.cmd('Runtime.enable'); await this.cmd('Log.enable');
    if (process.env.P2PCHAT_UNSEEN) await this.size(1440, 900);
    await this.until('document.querySelector("#app")?.children.length > 0', 15000);
    if (!this.ask && await this.js('!!document.querySelector(".agree")')) { await this.js('document.querySelectorAll(".agree .check input").forEach((x)=>x.click())'); await wait(60); await this.js('document.querySelector(".agree form .btn").click()'); await this.until('!document.querySelector(".agree")&&document.querySelector("#app")?.children.length>0', 15000, 'the app after agreeing'); }
  }
  cmd(method, params = {}) { const id = ++this.n; this.ws.send(JSON.stringify({ id, method, params })); return new Promise((r) => this.wait.set(id, r)); }
  async js(e) { const r = await this.cmd('Runtime.evaluate', { expression: e, awaitPromise: true, returnByValue: true }); if (r.result?.exceptionDetails) throw new Error(this.name + ': ' + JSON.stringify(r.result.exceptionDetails.exception?.description ?? r.result.exceptionDetails)); return r.result?.result?.value; }
  async until(e, ms = 10000, what = e) { const t = Date.now(); while (Date.now() - t < ms) { if (await this.js(e)) return Date.now() - t; await wait(100); } throw new Error(`${this.name}: waited ${ms} ms for ${what}`); }
  async type(sel, text) { await this.until(`!!document.querySelector(${JSON.stringify(sel)})`); await this.js(`document.querySelector(${JSON.stringify(sel)}).focus()`); await this.js(`document.querySelector(${JSON.stringify(sel)}).select?.()`); await this.cmd('Input.insertText', { text }); await wait(60); }
  async click(text) { const f = `[...document.querySelectorAll('button')].findLast(b=>(b.textContent.trim()===${JSON.stringify(text)}||b.ariaLabel===${JSON.stringify(text)})&&!b.disabled)`; await this.until(`!!${f}`, 10000, 'button ' + text); const fresh = text === 'Continue' && !this.tour && await this.js('!!document.querySelector(".hello")&&!document.querySelector("dialog[open]")'); await this.js(`${f}.click()`); await wait(120); if (fresh) { await this.until('!!document.querySelector(".intro, .hello .modes")', 5000, 'the intro'); if (await this.js('!!document.querySelector(".intro")')) await this.click('Skip the intro'); } }
  async enter() { for (const type of ['keyDown', 'keyUp']) await this.cmd('Input.dispatchKeyEvent', { type, key: 'Enter', code: 'Enter', windowsVirtualKeyCode: 13, ...(type === 'keyDown' ? { text: '\r' } : {}) }); await wait(60); }
  async say(t) { await this.type('.comp textarea', t); await this.enter(); }
  sees(t, ms) { return this.until(`[...document.querySelectorAll('.m p')].some(p=>p.textContent===${JSON.stringify(t)})`, ms, 'message ' + t); }
  size(w, h) { this.wh = [w, h]; return this.cmd('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: 1, mobile: false }); }
  /** A hidden window draws only when something changes, so it gets a nudge of one pixel while the picture is asked for. */
  async picture() { const p = this.cmd('Page.captureScreenshot', { format: 'png' }); if (process.env.P2PCHAT_UNSEEN) { const [w, h] = this.wh; let done = false; p.then(() => { done = true; }); for (let i = 0; i < 20 && !done; i++) { await this.size(w, h + 1); await wait(60); await this.size(w, h); await wait(150); } } return p; }
  async shot(n) { if (!shots || shots === '-') return; await wait(250); const r = await this.picture(); fs.writeFileSync(path.join(shots, n + '.png'), Buffer.from(r.result.data, 'base64')); }
  async close() { const gone = new Promise((r) => this.p.once('exit', r)); await this.js('host.call("quit").catch(()=>window.close())').catch(() => {}); const ok = await Promise.race([gone.then(() => 1), wait(6000)]); if (!ok) { this.p.kill(); throw new Error(this.name + ' did not close by itself'); } this.ws.close(); }
  kill() { try { this.p.kill(); } catch {} }
}
export const step = (n, x = '') => console.log('ok  ', n, x);
/** Runs a story with some copies, says what went wrong, and cleans up after it. */
export async function finish(all, story) {
  try { await story(); } catch (e) { console.log('FAIL', e.message); for (const c of all) { await c.shot('fail ' + c.name).catch(() => {}); console.log('---', c.name, c.log.slice(-10).join('\n').slice(-3000)); } process.exitCode = 1; }
  const noise = all.flatMap((c) => c.log).filter((l) => /exception|Uncaught|Refused|error/i.test(l)); if (noise.length) console.log('--- log lines', noise.length, [...new Set(noise.map((l) => l.slice(0, 2500)))].slice(0, 8).join('\n'));
  for (const c of all) c.kill(); await wait(1500); try { fs.rmSync(tmp, { recursive: true, force: true }); } catch {}
  process.exit();
}
