// A second copy of the account on this PC, outside the folder of the app. Somebody who deletes Yapyard with all its folders and installs it again is the same person as before.
// Windows locks it for the signed-in user. Electron's own lock would not do: its key lies in the folder that was deleted.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { pack, unpack } from './backup.js';

const MAGIC = Buffer.from('YAPYARD SAFETY 1\n'), DAY = 24 * 3600e3;
const README = 'Yapyard keeps a locked copy of your account here. When you remove Yapyard and install it again, it finds you again.\r\nOnly your user on this PC can open it. You can turn it off in Yapyard: Settings, Profile.\r\n';
let api = null;
async function load() {
  if (api) return api; const k = (await import('koffi')).default, c = k.load('crypt32.dll'), w = k.load('kernel32.dll'), B = k.struct('YapBlob', { n: 'uint32_t', p: 'uint8_t *' }), f = (n) => c.func(`bool __stdcall ${n}(YapBlob *a, void *b, void *c, void *d, void *e, uint32_t flags, _Out_ YapBlob *out)`);
  return api = { k, lock: f('CryptProtectData'), open: f('CryptUnprotectData'), free: w.func('void * __stdcall LocalFree(void *p)'), B };
}
/** Locks or opens a few bytes with the key of the Windows user. Never asks anything on the screen. */
async function windows(way, bytes) {
  if (process.platform !== 'win32') return Buffer.from(bytes); // Linux: the file can only be read by its user, see `look`
  const a = await load(), out = {}; if (!a[way]({ n: bytes.length, p: bytes }, null, null, null, null, 1, out)) throw new Error('Windows refused to ' + way);
  try { return Buffer.from(a.k.decode(out.p, 'uint8_t', out.n)); } finally { a.free(out.p); }
}
const RING = Buffer.from('YAPYARD KEYRING 1\n');
export async function seal(parts, ring) {
  const key = crypto.randomBytes(32), own = ring ? Buffer.concat([RING, Buffer.from(await ring.protect(key.toString('base64')))]) : await windows('lock', key), len = Buffer.alloc(2), iv = crypto.randomBytes(12); len.writeUInt16BE(own.length);
  const top = Buffer.concat([MAGIC, len, own, iv]), c = crypto.createCipheriv('aes-256-gcm', key, iv).setAAD(top); return Buffer.concat([top, c.update(await pack(parts)), c.final(), c.getAuthTag()]);
}
export const usesKeyring = b => b.subarray(MAGIC.length + 2, MAGIC.length + 2 + RING.length).equals(RING);
export async function unseal(b, ring) {
  const m = MAGIC.length; if (b.length < m + 60 || !b.subarray(0, m).equals(MAGIC)) throw new Error('not a safety copy'); const at = m + 2 + b.readUInt16BE(m), wrapped = b.subarray(m + 2, at);
  const key = wrapped.subarray(0, RING.length).equals(RING)
    ? Buffer.from(await ring.reveal(wrapped.subarray(RING.length).toString()), 'base64')
    : await windows('open', wrapped);
  const d = crypto.createDecipheriv('aes-256-gcm', key, b.subarray(at, at + 12), { authTagLength: 16 }).setAAD(b.subarray(0, at + 12)); d.setAuthTag(b.subarray(-16)); return unpack(Buffer.concat([d.update(b.subarray(at + 12, -16)), d.final()]));
}
export class Safety {
  /** `about()` gives { name, color, pic, servers, sig } once there is an account, `parts()` the pieces to keep, `on()` whether the person wants it. */
  constructor({ dir, also, about, parts, on, keyring, protectedKey = () => false }) { Object.assign(this, { dir, also, about, parts, on, keyring, protectedKey }); this.file = path.join(dir, 'account.safe'); this.was = { sig: '', at: 0 }; this.out = false; }
  start(every = 20_000) { this.timer = setInterval(() => this.look(), every); this.timer.unref?.(); }
  /** Saves when the name, the picture or the servers changed, and once a day for the messages. */
  async look() {
    const a = this.about(); if (!a || !this.on() || this.out || this.busy || (a.sig === this.was.sig && Date.now() - this.was.at < DAY)) return;
    this.busy = true;
    try {
      const { sig, ...me } = a, all = await seal([['about', Buffer.from(JSON.stringify(me))], ...this.parts()], this.protectedKey() ? this.keyring : null); if (this.out || !this.on()) return;
      fs.mkdirSync(this.dir, { recursive: true, mode: 0o700 }); fs.writeFileSync(path.join(this.dir, 'What is this.txt'), README); fs.writeFileSync(this.file + '.tmp', all, { mode: 0o600 }); fs.renameSync(this.file + '.tmp', this.file); this.was = { sig, at: Date.now() };
    } catch (e) { console.error('safety copy', e.message); this.was = { sig: a.sig, at: Date.now() - DAY + 600_000 }; } finally { this.busy = false; }
  }
  /** Whose account lies here, or null. A damaged copy, or one of another Windows user, counts as none. */
  async find() { return await this.open(this.file, false) ?? (this.also ? await this.open(path.join(this.also, 'account.safe'), true) : null); }
  /** `other`: the copy is of the version from the website. That one may stay on this PC, so both count as two PCs of one person. */
  async open(file, other) { if (!fs.existsSync(file)) return null; try { const bytes = fs.readFileSync(file); this.found = await unseal(bytes, this.keyring); this.foundProtected = usesKeyring(bytes); this.other = other; return JSON.parse(this.found.get('about').toString()); } catch (e) { console.warn('safety copy', e.message); this.found = null; return null; } }
  drop() { this.was = { sig: '', at: 0 }; for (const n of ['account.safe', 'account.safe.tmp', 'What is this.txt']) fs.rmSync(path.join(this.dir, n), { force: true }); try { fs.rmdirSync(this.dir); } catch {} }
}
