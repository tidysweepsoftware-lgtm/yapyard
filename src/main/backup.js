// The account backup: the key, the chats and the own sounds in one file, locked with a password.
import crypto from 'node:crypto';
import zlib from 'node:zlib';
import { promisify } from 'node:util';

const MAGIC = Buffer.from('YAPYARD BACKUP 1\n'), gzip = promisify(zlib.gzip), gunzip = promisify(zlib.gunzip), LOG = 17;
const keyOf = (pw, salt, log) => promisify(crypto.scrypt)(Buffer.from(pw.normalize('NFKC')), salt, 32, { N: 2 ** log, r: 8, p: 1, maxmem: 2 ** log * 8 * 128 * 2 });
const oops = (m) => Object.assign(new Error(m), { shown: true });

/** Many named pieces as one small packet, and back. `parts` is a list of [name, bytes]. */
export async function pack(parts) { const head = Buffer.from(JSON.stringify(parts.map(([n, b]) => [n, b.length]))), len = Buffer.alloc(4); len.writeUInt32BE(head.length); return gzip(Buffer.concat([len, head, ...parts.map(([, b]) => b)])); }
export async function unpack(plain) { const all = await gunzip(plain), n = all.readUInt32BE(0), out = new Map(); let at = 4 + n; for (const [name, len] of JSON.parse(all.subarray(4, 4 + n).toString())) { out.set(name, all.subarray(at, at + len)); at += len; } return out; }
export async function lock(parts, password) {
  if (password.length < 8) throw oops('Use a password with at least 8 characters.');
  const plain = await pack(parts), salt = crypto.randomBytes(16), iv = crypto.randomBytes(12), top = Buffer.concat([MAGIC, Buffer.from([LOG]), salt, iv]);
  const c = crypto.createCipheriv('aes-256-gcm', await keyOf(password, salt, LOG), iv).setAAD(top); return Buffer.concat([top, c.update(plain), c.final(), c.getAuthTag()]);
}
export const isBackup = (b) => b.length > MAGIC.length + 45 && b.subarray(0, MAGIC.length).equals(MAGIC);
export async function unlock(file, password) {
  if (!isBackup(file)) throw oops('This is not a Yapyard backup file.');
  const m = MAGIC.length, log = file[m], top = file.subarray(0, m + 29); if (log < 14 || log > 18) throw oops('This backup was made by a newer version of Yapyard.');
  const d = crypto.createDecipheriv('aes-256-gcm', await keyOf(password, file.subarray(m + 1, m + 17), log), file.subarray(m + 17, m + 29), { authTagLength: 16 }).setAAD(top); d.setAuthTag(file.subarray(-16));
  let plain; try { plain = Buffer.concat([d.update(file.subarray(m + 29, -16)), d.final()]); } catch { throw oops('This password does not open the backup, or the file is damaged.'); }
  return unpack(plain);
}
