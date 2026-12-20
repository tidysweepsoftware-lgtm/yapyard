// Finds, checks and installs new versions. A version is taken only when its note carries our signature, so a stolen website or GitHub account is not enough to send people a bad program.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { reopen } from './linux.js';

export const FEED = 'https://github.com/tidysweepsoftware-lgtm/yapyard/releases/', KEY = 'MCowBQYDK2VwAyEA+cK+1LdQ7w0t0w7OSNsDwIJfkDcDQZj9n54XiXeZBUo=';
export const note = (u, linux) => Buffer.from(`yapyard-update-${linux ? 'linux-' : ''}1|${u.version}|${u.size}|${u.sha256}`);
export const newer = (a, b) => { const x = a.split('.').map(Number), y = b.split('.').map(Number); for (let i = 0; i < 3; i++) if (x[i] !== y[i]) return x[i] > y[i]; return false; };
/** Reads a version note from the web. Null when anything about it is wrong. */
export function readNote(text, key = KEY, linux = false) {
  let u; try { u = JSON.parse(text); } catch { return null; }
  if (!/^\d{1,4}\.\d{1,4}\.\d{1,4}$/.test(u?.version) || !Number.isSafeInteger(u.size) || u.size < 1 || u.size > 1e9 || !/^[\da-f]{64}$/.test(u.sha256) || typeof u.sig !== 'string') return null;
  try { return crypto.verify(null, note(u, linux), { key: Buffer.from(key, 'base64'), format: 'der', type: 'spki' }, Buffer.from(u.sig, 'base64')) ? { version: u.version, size: u.size, sha256: u.sha256 } : null; } catch { return null; }
}
/** People who remove the app first lose time, and some delete their account with it. */
const SELF = 'Try again, or get the setup from the download page. Run it over this version and do not remove Yapyard first, then your account stays.', SELF_L = 'Try again, or get the new file from the download page. Your account and chats stay where they are.';
const rest = (ms) => new Promise((r) => setTimeout(r, ms));
/** Why it did not work, in words that help. */
const why = (e) => { const m = String(e?.message ?? e); return /ENOSPC/.test(m + e?.code) ? 'There is not enough space on this disk.' : /CERT|SSL/i.test(m) ? 'The secure connection to GitHub was refused. Check the date and time of this PC, and whether an antivirus program looks into connections.' : /NAME_NOT|INTERNET_DISC|ENOTFOUND|ADDRESS_UNREACH/i.test(m) ? 'This PC could not find GitHub. Check the internet connection, or a filter or VPN that blocks it.' : /status \d/.test(m) ? `GitHub answered with an error (${/\d+/.exec(m)[0]}).` : 'GitHub did not answer this PC.'; };
const hash = async (f) => { const h = crypto.createHash('sha256'); for await (const b of fs.createReadStream(f)) h.update(b); return h.digest('hex'); };
export class Updater {
  /** `mode()` is auto, ask or off. `exe` is the running program; only an installed one can replace itself. */
  constructor({ version, dir, exe, linux = false, mode, fetch, onChange, quit, feed = FEED, key = KEY, waits = [2000, 5000, 15000], quiet = 30_000 }) { Object.assign(this, { version, dir, exe, linux, mode, fetch, onChange, quit, feed, key, waits, quiet }); this.state = { st: 'idle' }; }
  /** On Linux only an AppImage in a folder of the person can replace itself. Packages are updated by whoever brought them. */
  can() { if (this.linux) try { fs.accessSync(path.dirname(this.exe), fs.constants.W_OK); return /\.appimage$/i.test(this.exe) && fs.statSync(this.exe).isFile(); } catch { return false; } try { return fs.readdirSync(path.dirname(this.exe)).some((n) => /^Uninstall .+\.exe$/i.test(n)); } catch { return false; } }
  again_(exe) { reopen([], exe); }
  set(s) { this.state = s; this.onChange(); }
  file() { return path.join(this.dir, this.linux ? `Yapyard-${this.found.version}.AppImage` : `Setup-${this.found.version}.exe`); }
  /** Looks shortly after the app starts, and then every 24 hours. */
  start() { const go = () => { if (this.mode() !== 'off') this.check().then((s) => { clearTimeout(this.soon); if (this.missed) this.soon = setTimeout(go, 600_000); this.soon?.unref?.(); }, () => {}); }; this.first = setTimeout(go, 8000); this.timer = setInterval(go, 24 * 3600e3); this.first.unref?.(); this.timer.unref?.(); }
  async check(asked) {
    if (['get', 'ready', 'look'].includes(this.state.st)) return this.state; const before = this.state; if (asked) this.set({ st: 'look' });
    try {
      const u = await this.again(async () => { const r = await this.fetch(this.feed + `latest/download/update${this.linux ? '-linux' : ''}.json`, { credentials: 'omit', cache: 'no-store', signal: AbortSignal.timeout(20_000) }); if (this.linux && r.status === 404) return { version: '0.0.0' }; /* a release without a Linux version */ if (!r.ok) throw new Error('status ' + r.status); return readNote((await r.text()).slice(0, 10_000), this.key, this.linux); }, asked ? this.waits.slice(0, 2) : this.waits); this.missed = false; if (!u) throw new Error('bad note');
      if (!newer(u.version, this.version)) { fs.rmSync(this.dir, { recursive: true, force: true }); this.set({ st: 'none' }); return this.state; }
      this.found = u; this.set({ st: 'new', version: u.version, can: this.can() });
      if (this.can() && (this.mode() === 'auto' || fs.existsSync(this.file()))) this.get();
    } catch (e) { const bad = e.message === 'bad note'; this.missed = !bad; console.warn('update', e.message); this.set(asked ? { st: 'err', err: bad ? 'The answer from GitHub was not valid. Get it from the download page.' : why(e) + ' ' + (this.linux ? SELF_L : SELF) } : before); }
    return this.state;
  }
  /** A line that breaks for a moment is tried again. */
  async again(f, waits = this.waits) { for (let i = 0; ; i++) try { return await f(i); } catch (e) { if (i >= waits.length || e.final) throw e; await rest(waits[i]); } }
  async get() {
    if (this.state.st !== 'new' && this.state.st !== 'bad') return; const u = this.found, base = { version: u.version, can: true }, to = this.file(), part = to + '.part';
    this.set({ ...base, st: 'get', part: 0 });
    try {
      fs.mkdirSync(this.dir, { recursive: true }); for (const n of fs.readdirSync(this.dir)) if (path.join(this.dir, n) !== to) fs.rmSync(path.join(this.dir, n), { force: true });
      if (!fs.existsSync(to) || await hash(to) !== u.sha256) {
        const out = await fs.promises.open(part, 'w'); let h = crypto.createHash('sha256'), n = 0, told = Date.now();
        // A download that breaks off goes on where it stopped. Nothing for half a minute counts as broken off.
        try { await this.again(async () => {
          const stop = new AbortController(); let t = setTimeout(() => stop.abort(), this.quiet);
          try {
            const r = await this.fetch(`${this.feed}download/v${u.version}/${this.linux ? 'Yapyard-x86_64.AppImage' : 'Yapyard-Setup.exe'}`, { credentials: 'omit', signal: stop.signal, ...(n ? { headers: { Range: `bytes=${n}-` } } : {}) }); if (!r.ok || !r.body) throw new Error('status ' + r.status);
            if (n && r.status !== 206) { n = 0; h = crypto.createHash('sha256'); await out.truncate(0); }
            for await (const b of r.body) { clearTimeout(t); t = setTimeout(() => stop.abort(), this.quiet); if (n + b.length > u.size) throw Object.assign(new Error('too large'), { final: true }); await out.write(b, 0, b.length, n); n += b.length; h.update(b); if (Date.now() - told > 700) { told = Date.now(); this.set({ ...base, st: 'get', part: n / u.size }); } }
            if (n < u.size) throw new Error('cut off');
          } finally { clearTimeout(t); }
        }); } finally { await out.close(); }
        if (n !== u.size || h.digest('hex') !== u.sha256) throw Object.assign(new Error('not the same file'), { final: true }); fs.rmSync(to, { force: true }); fs.renameSync(part, to);
      }
      this.set({ ...base, st: 'ready' });
    } catch (e) { console.error('update', e.message); fs.rmSync(part, { force: true }); if (!e.final && this.mode() === 'auto') { clearTimeout(this.later); this.later = setTimeout(() => this.get(), 600_000); this.later.unref?.(); } this.set({ ...base, st: 'bad', err: (e.final ? 'The downloaded file was not the right one, so it was removed.' : 'The download did not finish. ' + why(e)) + ' ' + (this.linux ? SELF_L : SELF) }); }
  }
  /** Runs the setup without its window. It ends this program, replaces it and opens it again. Account and chats are in another folder. */
  async install() {
    if (this.state.st !== 'ready') return; const to = this.file(); if (await hash(to).catch(() => '') !== this.found.sha256) { fs.rmSync(to, { force: true }); return this.set({ version: this.found.version, can: true, st: 'bad', err: 'The downloaded file was changed. It was removed.' }); }
    if (this.linux) { const next = this.exe + '.new'; fs.copyFileSync(to, next); fs.chmodSync(next, 0o755); fs.renameSync(next, this.exe); this.again_(this.exe); return this.quit(); }
    const p = spawn(to, ['--updated', '/S', '--force-run'], { detached: true, stdio: 'ignore' }); await new Promise((ok, no) => { p.once('spawn', ok); p.once('error', no); }); p.unref(); this.quit();
  }
}
