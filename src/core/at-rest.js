// What is saved on this device, locked with a key of this device: messages, names, server settings, file names.
// The key itself is kept by the system's own key store (Windows, the Linux keyring, Android Keystore), never by the
// short app PIN. Readable stay only what the database needs to find things: which server a row belongs to, times,
// sizes and counts. The writer of an event is kept as a keyed hash, so it is not readable either.
import { createCipheriv, createDecipheriv, createHmac, hkdfSync, randomBytes } from 'node:crypto';

const MARK = 'y1:';
const derive = (key, what) => Buffer.from(hkdfSync('sha256', key, Buffer.alloc(0), Buffer.from('yapyard-db-1|' + what), 32));

/** A new random key for a database. */
export const newDbKey = () => randomBytes(32);

/** The lock for one database. `key` is 32 bytes. */
export function atRest(key) {
  if (!key || key.length !== 32) throw new Error('A database key has 32 bytes.');
  const k = derive(key, 'text'), h = derive(key, 'name');
  const lock = (buf) => { const iv = randomBytes(12), c = createCipheriv('aes-256-gcm', k, iv), body = Buffer.concat([c.update(buf), c.final()]); return MARK + Buffer.concat([iv, body, c.getAuthTag()]).toString('base64'); };
  const open = (s) => {
    const b = Buffer.from(s.slice(MARK.length), 'base64'); if (b.length < 28) throw new Error('A saved value is damaged.');
    const d = createDecipheriv('aes-256-gcm', k, b.subarray(0, 12)); d.setAuthTag(b.subarray(b.length - 16));
    return Buffer.concat([d.update(b.subarray(12, b.length - 16)), d.final()]);
  };
  return {
    /** Text in, locked text out. Null stays null. */
    text: (s) => s == null ? s : lock(Buffer.from(s, 'utf8')),
    /** Locked text back to text. A value from before the database was locked is returned as it is. */
    untext: (s) => typeof s === 'string' && s.startsWith(MARK) ? open(s).toString('utf8') : s,
    /** Bytes are kept as locked text in the same column. */
    blob: (b) => b == null ? b : lock(Buffer.from(b)),
    unblob: (v) => typeof v === 'string' && v.startsWith(MARK) ? open(v) : v,
    /** A keyed name for a value that is only ever looked up, never read back. */
    name: (s) => 'h:' + createHmac('sha256', h).update(s).digest('base64url').slice(0, 32),
  };
}
/** The same calls for a database that is not locked. */
export const plain = { text: (s) => s, untext: (s) => s, blob: (b) => b, unblob: (v) => v, name: (s) => s };
