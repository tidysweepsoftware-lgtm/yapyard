// Runs the connection check by itself when a friend is online but cannot be reached, and does what can be done without asking.
import { call } from './base.jsx';
import { helpers, walls } from './transport.js';
import { now as relay, open } from './relay.js';
import { verdict } from '../core/verdict.js';

export const now = { busy: false, fixing: false, v: null, note: '', at: 0, until: 0 };
const subs = new Set(), tell = () => { for (const f of subs) f(); };
export const onDoctor = (f) => { subs.add(f); return () => subs.delete(f); };
let facts = null, lost = 0;
const judge = () => { if (facts && Date.now() > now.until) now.v = verdict({ ...facts, online: navigator.onLine, helpers: helpers().open, walled: walls().length > 0, relay: open() ? null : relay.st }); };
export async function check() {
  if (now.busy) return; now.busy = true; tell();
  try { facts = await call('netCheck'); judge(); now.at = Date.now(); } catch (e) { console.warn('check', e.message); now.note = 'The check did not work. Try again.'; }
  now.busy = false; tell();
}
/** Says for a while that a new try is on its way, so nobody has to wonder. */
const trying = (what) => { now.until = Date.now() + 75_000; now.v = { ...now.v, head: 'Trying another way', text: `${what} The next try comes by itself and can take a minute.`, fix: null }; tell(); };
export async function fix() {
  if (now.fixing) return; now.fixing = true; now.note = ''; tell();
  const r = await call('fixFirewall').catch(() => 'failed'); now.fixing = false;
  now.note = { done: 'Done. Windows Firewall lets Yapyard through now.', no: 'Nothing was changed, because Windows did not get a Yes. You can try again.', failed: 'Windows did not accept the change. This PC may be managed by a company or a school.' }[r] ?? '';
  const l = walls(); await check(); if (r === 'done' && l.length) trying('Windows Firewall lets Yapyard through now.');
}
/** Looks every few seconds. The check itself runs at once when there is trouble, and again every ten minutes while it lasts. */
export function start() {
  setInterval(() => {
    const bad = walls().length > 0; lost = !helpers().open ? lost + 1 : 0;
    if ((bad || lost > 8) && !now.busy && Date.now() - now.at > 600_000) check(); else if (facts && now.v) { const was = now.v.head; judge(); if (now.v.head !== was) tell(); }
  }, 4000);
  addEventListener('online', () => { now.at = 0; });
}
export const trouble = () => Date.now() < now.until || walls().length > 0 || lost > 8;
/** For test/blocked.mjs: shows what a finding looks like. */
window.doctor = { now, show: (f) => { facts = f; now.until = 0; judge(); tell(); }, walls };
