// The soundboard. A sound is played on every PC by itself, so each person sets how loud it is for them.
// The eight basic ones are made on the spot. Someone's own sound is fetched from them the first time it is played.
import { call } from './base.jsx';
import { onSound, soundTo, bytesTo } from './transport.js';
import { BASIC as FULL, OLD, level } from './tones.js';
import * as voice from './voice.js';
/** The version from the Microsoft Store has only the eight that the app makes itself. The others are recordings of other people. A friend who plays one sends it along. */
export const BASIC = SHOP ? OLD : FULL;
const STOCK = SHOP ? OLD : [...FULL, ...OLD];

export const LIMIT = { s: 10, bytes: 400_000, name: 24, own: 48 };
export const set = { vol: 0.6, others: true, ...(() => { try { return JSON.parse(localStorage.board ?? '{}'); } catch { return {}; } })() };
export const keep = (o) => { Object.assign(set, o); localStorage.board = JSON.stringify(set); for (const x of live.values()) x.gain.gain.value = set.vol; tell(); };
const subs = new Set(), tell = () => { for (const f of subs) f(); };
export const onBoard = (f) => { subs.add(f); return () => subs.delete(f); };
/** `own` are this person's sounds, `on` says who is playing what right now. */
export const now = { own: [], on: new Map() };
const ready = new Map(), live = new Map(), waiting = new Map(), last = new Map(); let alone = null;
export const load = async () => { now.own = await call('sounds'); tell(); }; load();

/* ---- packing: Opus packets with their lengths, nothing else ---- */
const OPUS = { codec: 'opus', sampleRate: 48000, numberOfChannels: 2 };
export async function pack(buf) {
  const out = [], enc = new AudioEncoder({ output: (c) => { const d = new Uint8Array(c.byteLength); c.copyTo(d); out.push(d); }, error: (e) => console.warn('sound', e.message) }); enc.configure({ ...OPUS, bitrate: 128000 });
  const n = buf.length, a = buf.getChannelData(0), b = buf.getChannelData(Math.min(1, buf.numberOfChannels - 1)), STEP = 4800;
  for (let i = 0; i < n; i += STEP) { const k = Math.min(STEP, n - i), d = new Float32Array(k * 2); d.set(a.subarray(i, i + k)); d.set(b.subarray(i, i + k), k); const x = new AudioData({ format: 'f32-planar', sampleRate: 48000, numberOfFrames: k, numberOfChannels: 2, timestamp: Math.round(i / 0.048), data: d }); enc.encode(x); x.close(); }
  await enc.flush(); enc.close(); const all = new Uint8Array(out.reduce((s, d) => s + d.length + 2, 0)); let at = 0; for (const d of out) { all[at] = d.length >> 8; all[at + 1] = d.length & 255; all.set(d, at + 2); at += d.length + 2; } return all;
}
export async function unpack(all) {
  if (!all?.length || all.length > LIMIT.bytes) throw new Error('size'); const parts = [], max = LIMIT.s * 48000 + 9600; let n = 0, bad = null;
  const dec = new AudioDecoder({ output: (d) => { if (n < max) { const f = Array.from({ length: Math.min(2, d.numberOfChannels) }, (_, i) => { const x = new Float32Array(d.numberOfFrames); d.copyTo(x, { planeIndex: i, format: 'f32-planar' }); return x; }); parts.push(f); n += d.numberOfFrames; } d.close(); }, error: (e) => { bad = e; } }); dec.configure(OPUS);
  for (let at = 0, i = 0; at + 2 < all.length && i < 1200; i++) { const k = all[at] << 8 | all[at + 1]; if (!k || at + 2 + k > all.length) break; dec.decode(new EncodedAudioChunk({ type: 'key', timestamp: i * 20000, data: all.subarray(at + 2, at + 2 + k) })); at += 2 + k; }
  await dec.flush().catch((e) => { bad ??= e; }); if (dec.state !== 'closed') dec.close(); if (bad || !n) throw bad ?? new Error('empty'); const b = new AudioBuffer({ length: n, numberOfChannels: 2, sampleRate: 48000 }); let at = 0; for (const f of parts) { b.copyToChannel(f[0], 0, at); b.copyToChannel(f[1] ?? f[0], 1, at); at += f[0].length; } return level(b);
}
async function sound(id) {
  if (ready.has(id)) return ready.get(id); const b = STOCK.find((x) => x.id === id), own = now.own.some((x) => x.id === id); if (!b && !own) return null;
  const p = b ? b.make() : call('soundData', id).then((d) => unpack(new Uint8Array(d))); ready.set(id, p); p.catch(() => ready.delete(id)); return p;
}

/* ---- playing ---- */
function start(who, buf, x) {
  const m = voice.mixer(); let ctx = m?.ctx, to = m?.speakers; if (!ctx) { alone ??= new AudioContext({ sampleRate: 48000 }); ctx = alone; to = ctx.destination; voice.useSpeakers(ctx); ctx.resume(); }
  live.get(who)?.stop(); const s = ctx.createBufferSource(), gain = ctx.createGain(); s.buffer = buf; gain.gain.value = set.vol; s.connect(gain).connect(to); s.start();
  const mine = { gain, stop: () => { try { s.onended = null; s.stop(); } catch {} gain.disconnect(); } }; live.set(who, mine); now.on.set(who, { name: x.name, emoji: x.emoji });
  s.onended = () => { if (live.get(who) !== mine) return; live.delete(who); now.on.delete(who); gain.disconnect(); if (!live.size && alone) { alone.close(); alone = null; } tell(); }; tell();
}
export const stop = (who) => { live.get(who)?.stop(); live.delete(who); now.on.delete(who); tell(); };
/** Only this PC hears it. */
export const preview = async (x, buf) => { const b = buf ?? await sound(x.id); if (b) start('preview', b, x); };
const me = () => voice.people().find((p) => p.me);
/** Plays for everyone in the call. */
export async function play(x) {
  const p = me(); if (!p?.b || p.hush) return; const buf = await sound(x.id); if (!buf || !me()) return;
  start(p.pub, buf, x); for (const o of voice.people()) if (!o.me) for (const id of o.ids) soundTo(voice.where(), id, { k: 'play', id: x.id, name: x.name, emoji: x.emoji }).catch(() => {});
}
const person = (srv, peer) => voice.where() === srv ? voice.people().find((p) => !p.me && p.ids.includes(peer)) : null;
const text = (s, n) => typeof s === 'string' ? [...s.replace(/[\p{C}]/gu, '')].slice(0, n).join('') : '';
onSound(async (srv, peer, m, bytes) => {
  const p = person(srv, peer); if (!p) return;
  if (bytes) { // asked for below
    const w = waiting.get(peer + m); waiting.delete(peer + m); if (!w) return; try { const b = await unpack(bytes); ready.set(m, b); for (const k of ready.keys()) { if (ready.size <= 80) break; if (!STOCK.some((x) => x.id === k)) ready.delete(k); } const q = person(srv, peer); if (q?.b && !q.hush && set.others && performance.now() - w.at < (q.far ? 15000 : 6000)) start(q.pub, b, w); } catch (e) { console.warn('sound', e.message); } return;
  }
  const stock = BASIC.some((x) => x.id === m?.id); // a friend with an older version does not have these yet
  if (m?.k === 'need' && (stock || now.own.some((x) => x.id === m.id))) { if (performance.now() - (last.get(peer + m.id) ?? -1e9) < 5000) return; last.set(peer + m.id, performance.now()); return bytesTo(srv, peer, stock ? await pack(await sound(m.id)) : new Uint8Array(await call('soundData', m.id)), m.id).catch(() => {}); }
  // The sender's app already checked, but an altered one might not.
  if (m?.k !== 'play' || !p.b || p.hush || !set.others || typeof m.id !== 'string' || !/^[\w-]{3,24}$/.test(m.id)) return; const t = performance.now(); if (t - (last.get(peer) ?? -1e9) < 250) return; last.set(peer, t);
  const x = { name: text(m.name, LIMIT.name) || 'Sound', emoji: text(m.emoji, 8) }, b = ready.get(m.id) ?? (STOCK.some((y) => y.id === m.id) ? sound(m.id) : null);
  if (b) return start(p.pub, await b, x); waiting.set(peer + m.id, { ...x, at: t }); soundTo(srv, peer, { k: 'need', id: m.id }).catch(() => {});
}, (peer, id) => waiting.has(peer + id));
voice.hooks.gone = () => { for (const k of [...live.keys()]) if (k !== 'preview') stop(k); waiting.clear(); };

/* ---- adding ---- */
/** Reads any sound file the app can play. Returns its whole length. */
export async function read(file) {
  if (file.size > 60e6) throw new Error('This file is too large. Use one under 60 MB.'); const c = new OfflineAudioContext(2, 1, 48000);
  try { return await c.decodeAudioData(await file.arrayBuffer()); } catch { throw new Error('This file could not be read as a sound. MP3, WAV, OGG, M4A and FLAC work.'); }
}
/** Cuts out up to ten seconds, with soft edges. */
export function cut(b, from = 0) {
  const n = Math.min(LIMIT.s * 48000, b.length - Math.floor(from * 48000)), o = new AudioBuffer({ length: Math.max(1, n), numberOfChannels: 2, sampleRate: 48000 }), soft = Math.min(480, n >> 2), more = from * 48000 + n < b.length;
  for (let i = 0; i < 2; i++) { const d = b.getChannelData(Math.min(i, b.numberOfChannels - 1)).slice(Math.floor(from * 48000), Math.floor(from * 48000) + n); for (let k = 0; k < soft; k++) { if (from > 0) d[k] *= k / soft; if (more) d[n - 1 - k] *= k / soft; } o.copyToChannel(d, i); } return level(o);
}
export async function add(buf, name, emoji) { const bytes = await pack(buf); await call('addSound', { name, emoji }, bytes); await load(); }
export const change = async (id, o) => { await call('changeSound', id, o); await load(); };
export const drop = async (id) => { await call('dropSound', id); ready.delete(id); await load(); };
/** The name of a sound, from its file. */
export const nameOf = (f) => [...f.name.replace(/\.[^.]+$/, '').replace(/_+/g, ' ')].slice(0, LIMIT.name).join('');
let count = 0;
/** Reads several files, one after the other. Only the ten seconds that are used stay in memory. `had` is how many wait already. */
export async function readMany(files, had = 0, step = () => {}) {
  const room = Math.max(0, LIMIT.own - now.own.length - had), list = [], bad = [];
  for (const [i, file] of files.slice(0, room).entries()) { step(i + 1, Math.min(files.length, room)); try { const b = await read(file); list.push({ n: ++count, file, name: nameOf(file), emoji: '🔊', all: b.duration, from: 0, buf: cut(b), err: '' }); } catch (e) { bad.push(`${file.name}: ${e.message}`); } }
  if (files.length > room) bad.push(`There is room for ${LIMIT.own} sounds, so ${files.length - room} ${files.length - room === 1 ? 'file was' : 'files were'} left out.`); return { list, bad };
}
/** The same sound from another start. */
export const from = async (x, at) => ({ ...x, from: at, buf: cut(await read(x.file), at) });
/** Adds them all. Returns the ones that did not work, each with its reason. */
export async function addMany(list) { const left = []; for (const x of list) try { await add(x.buf, x.name, x.emoji); } catch (e) { left.push({ ...x, err: e.message }); } return left; }
/** For the tests. */
window.board = { OLD, read, now, set, live, ready, BASIC, play, preview, pack, unpack, sound };
