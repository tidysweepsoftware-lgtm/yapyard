// The app lock: a PIN of 4 to 8 digits asked when Yapyard opens (and on the phone after 5 minutes away).
// Per device, never synced: store 'lock' = { salt, hash, wrong, until }. The PIN itself is never kept.
// It keeps people who pick up an unlocked device out of the chats. It is no protection against someone who can
// read the files of this device: for that, the device's own lock and disk encryption matter.
import crypto from 'node:crypto';

const oops = (m) => Object.assign(new Error(m), { shown: true });
const hashOf = (pin, salt) => crypto.scryptSync(String(pin), Buffer.from(salt, 'base64'), 32, { N: 16384, r: 8, p: 1 }).toString('base64');
export const WAIT = 30_000, FREE = 5;

export class Lock {
  constructor(store, now = Date.now) { this.store = store; this.now = now; this.shut = !!this.get().hash; }
  get() { return this.store.get('lock', {}); }
  view() { const l = this.get(); return { on: !!l.hash, shut: this.shut && !!l.hash, wait: Math.max(0, (l.until ?? 0) - this.now()) }; }
  /** Sets a new PIN. With a lock already on, the old PIN is needed. */
  set(pin, old) {
    const l = this.get(); if (l.hash && !this.fits(old)) throw oops('The current PIN does not fit.');
    if (!/^\d{4,8}$/.test(String(pin ?? ''))) throw oops('Use 4 to 8 digits.');
    const salt = crypto.randomBytes(16).toString('base64'); this.store.set('lock', { salt, hash: hashOf(pin, salt), wrong: 0, until: 0 }); this.shut = false;
  }
  off(pin) { if (!this.fits(pin)) throw oops('That PIN does not fit.'); this.store.set('lock', {}); this.shut = false; }
  /** Opens the app. After 5 wrong PINs each try waits longer: 30 s, 1 min, 2 min, up to 30 min. */
  open(pin) { if (!this.get().hash) { this.shut = false; return; } if (!this.fits(pin)) throw oops(this.view().wait ? `Wait ${Math.ceil(this.view().wait / 1000)} seconds, then try again.` : 'That PIN does not fit.'); this.shut = false; }
  close() { if (this.get().hash) this.shut = true; }
  fits(pin) {
    const l = this.get(); if (!l.hash) return true; if ((l.until ?? 0) > this.now()) return false;
    const ok = typeof pin === 'string' && /^\d{4,8}$/.test(pin) && crypto.timingSafeEqual(Buffer.from(hashOf(pin, l.salt), 'base64'), Buffer.from(l.hash, 'base64'));
    if (ok) { if (l.wrong) this.store.set('lock', { ...l, wrong: 0, until: 0 }); return true; }
    const wrong = (l.wrong ?? 0) + 1; this.store.set('lock', { ...l, wrong, until: wrong >= FREE ? this.now() + Math.min(WAIT * 2 ** (wrong - FREE), 30 * 60e3) : 0 }); return false;
  }
}
