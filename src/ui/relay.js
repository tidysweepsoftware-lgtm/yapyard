// Decides how this PC reaches friends. Normally only through the relay, so nobody sees an IP address.
// When the relay is gone, people can choose to connect directly for a while. That never happens by itself.
import { call } from './base.jsx';

const STUN = [{ urls: ['stun:stun.cloudflare.com:3478', 'stun:stun.l.google.com:19302'] }];
/** st: wait, ok, nopass (our server is away or at its limit), down (the relay does not answer). direct: the person chose to go without it. */
export const now = { st: 'wait', why: '', direct: false, off: false, since: Date.now(), again: 0 };
const subs = new Set(), tell = () => { for (const f of subs) f(); };
export const onRelay = (f) => { subs.add(f); return () => subs.delete(f); };
let ice = [], key = '', looked = 0, busy = false, turn = () => {}, inCall = false, blind = false, go;
/** Servers are joined once it is known how, so nothing is tried twice at the start. */
export const ready = new Promise((r) => { go = r; });

/** True while other people can see this PC's address. */
export const open = () => now.direct || now.off;
/** What every new connection is made with. Without a pass it finds no way at all, which is right: better none than an open one. */
export const config = () => open() ? { iceServers: STUN, iceTransportPolicy: 'all' } : { iceServers: ice, iceTransportPolicy: 'relay' };
const name = (s) => { const was = now.st; now.st = s; if (was !== s) { now.since = Date.now(); tell(); } };

/** Asks the relay for a place, like a real connection does. */
async function answers(list) {
  const pc = new RTCPeerConnection({ iceServers: list, iceTransportPolicy: 'relay' });
  try {
    pc.createDataChannel('x'); const got = new Promise((r) => { pc.onicecandidate = (e) => { if (e.candidate?.type === 'relay') r(true); }; setTimeout(r, 9000, false); });
    await pc.setLocalDescription(); return await got;
  } catch { return false; } finally { pc.close(); }
}
async function look(force) {
  if (busy || now.off) return; busy = true;
  try {
    const r = await call('relay'); inCall = r.call; now.why = r.why; if (r.off) { now.off = true; name('ok'); go(); return; }
    const k = JSON.stringify(r.ice), fresh = k !== key, bad = now.st !== 'ok'; ice = r.ice; key = k; if (ice.length) go();
    if (!ice.length) { now.again = 0; if (r.why) { blind = true; name('nopass'); go(); } return; }
    if (!force && !fresh && Date.now() - looked < (bad ? 30e3 : 600e3)) { if (now.st === 'ok') back(); return; }
    const ok = await answers(ice); looked = Date.now();
    // One missed answer can be chance. Two in a row are not.
    if (!ok) { now.again = 0; if (navigator.onLine && (bad || now.missed)) { blind = true; name('down'); } now.missed = true; return; }
    now.missed = false; now.again++; name('ok'); if (blind && !open()) turn(false); blind = false; back();
  } catch (e) { console.warn('relay', e.message); } finally { busy = false; }
}
/** The relay answers again: addresses are hidden again, but never in the middle of a call. */
function back() { if (now.direct && !inCall && now.again >= 2) { now.direct = false; tell(); turn(true); } else if (now.direct && now.again < 2) looked = 0; }
export async function goDirect() { now.direct = true; now.again = 0; tell(); turn(true); }
export function hide() { now.direct = false; tell(); turn(true); }
export const retry = async () => { await call('relayNow'); await look(true); };
/** @param rejoin meets everyone again; with true also the people who are connected now */
export async function start(rejoin) { turn = rejoin; setTimeout(() => { blind ||= !ice.length && !open(); go(); }, 15e3); for (let i = 0; i < 30 && now.st === 'wait' && !ice.length; i++) { await look(true); if (now.st === 'wait') await new Promise((r) => setTimeout(r, 500)); } setInterval(look, 5000); addEventListener('online', () => { looked = 0; }); }
/** Something is wrong for longer than a hiccup. */
export const trouble = () => !open() && ['nopass', 'down'].includes(now.st) && navigator.onLine;
window.relay = { now, config, look };
