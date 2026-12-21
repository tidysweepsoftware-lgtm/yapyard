// Authenticator codes (RFC 6238, the kind Google Authenticator, Microsoft Authenticator and Aegis show): six digits made from a
// shared key and the clock, a new one every 30 seconds. And backup codes, for when the phone with the authenticator is gone.
import crypto from 'node:crypto';

const B32 = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567', ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';
export const STEP = 30e3, BACKUPS = 8;

export const toB32 = (b) => { let bits = '', s = ''; for (const x of b) bits += x.toString(2).padStart(8, '0'); for (let i = 0; i < bits.length; i += 5) s += B32[parseInt(bits.slice(i, i + 5).padEnd(5, '0'), 2)]; return s; };
export function fromB32(s) {
  const c = String(s).toUpperCase().replace(/[\s=-]/g, ''); if (!c || [...c].some((x) => !B32.includes(x))) return null;
  const bits = [...c].map((x) => B32.indexOf(x).toString(2).padStart(5, '0')).join(''), out = []; for (let i = 0; i + 8 <= bits.length; i += 8) out.push(parseInt(bits.slice(i, i + 8), 2)); return Buffer.from(out);
}
/** 160 random bits, the size RFC 4226 asks for. */
export const newKey = () => toB32(crypto.randomBytes(20));
/** The key in groups of four, for typing it by hand. */
export const showKey = (k) => k.match(/.{1,4}/g).join(' ');
/** What an authenticator app reads from the QR code. */
export const link = (k, name) => `otpauth://totp/${encodeURIComponent('Yapyard:' + (name || 'Account'))}?secret=${k}&issuer=Yapyard&algorithm=SHA1&digits=6&period=30`;

export function codeAt(k, step) {
  const m = Buffer.alloc(8); m.writeUInt32BE(Math.floor(step / 2 ** 32), 0); m.writeUInt32BE(step >>> 0, 4);
  const h = crypto.createHmac('sha1', fromB32(k)).update(m).digest(), o = h[19] & 15;
  return String(((h[o] & 127) << 24 | h[o + 1] << 16 | h[o + 2] << 8 | h[o + 3]) % 1e6).padStart(6, '0');
}
const digits = (t) => { const c = String(t ?? '').replace(/\s/g, ''); return /^\d{6}$/.test(c) ? c : null; };
const eq = (a, b) => a.length === b.length && crypto.timingSafeEqual(Buffer.from(a), Buffer.from(b));
/**
 * The step a six-digit code belongs to, or -1. The step before and after count too, for clocks that are a little off.
 * A step at or before `last` was used already: every code works once.
 */
export function check(k, text, now, last = -1) {
  const c = digits(text), s = Math.floor(now / STEP); if (!c || !k) return -1;
  for (const x of [s, s - 1, s + 1]) if (x > last && eq(codeAt(k, x), c)) return x; return -1;
}

/* ---- backup codes: ten letters and numbers each, kept only as hashes ---- */
const hashOf = (c) => crypto.createHash('sha256').update('yapyard-backup-1|' + c).digest('base64url');
export const readBackup = (t) => { const c = String(t ?? '').toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1'); return c.length === 10 && [...c].every((x) => ABC.includes(x)) ? c : null; };
/** Fresh backup codes: `shown` once to the person, `kept` as hashes. */
export function backups() { const shown = Array.from({ length: BACKUPS }, () => [...crypto.randomBytes(10)].map((b) => ABC[b & 31]).join('')); return { shown: shown.map((c) => c.slice(0, 5) + '-' + c.slice(5)), kept: shown.map(hashOf) }; }
/** Where a backup code is in the kept list, or -1. */
export function findBackup(kept, text) { const c = readBackup(text); if (!c) return -1; const h = hashOf(c); return kept.findIndex((x) => eq(x, h)); }
