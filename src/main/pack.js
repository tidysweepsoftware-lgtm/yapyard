// Keeps the GIF key out of plain sight in the built app. This stops people who look through the files; it cannot stop someone who studies the running program.
import crypto from 'node:crypto';
const keyFor = (salt) => crypto.scryptSync(Buffer.from(salt).reverse(), Buffer.concat([salt, Buffer.from('yapyard/gifs')]), 32);
export function pack(text) { const salt = crypto.randomBytes(48), iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', keyFor(salt), iv), body = Buffer.concat([c.update(text, 'utf8'), c.final()]); return Buffer.concat([salt, iv, c.getAuthTag(), body]); }
export function unpack(b) { const d = crypto.createDecipheriv('aes-256-gcm', keyFor(b.subarray(0, 48)), b.subarray(48, 60)); d.setAuthTag(b.subarray(60, 76)); return d.update(b.subarray(76), undefined, 'utf8') + d.final('utf8'); }
