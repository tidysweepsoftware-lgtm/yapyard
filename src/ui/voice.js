// The sound of a call: microphone -> noise canceling -> mute -> friends, and friends -> their volume -> speakers.
import { call, host } from './base.jsx';
import { codecs, onVoice, pcOf, voiceTo } from './transport.js';
import { KINDS } from './kinds.js';

const read = () => { try { return JSON.parse(localStorage.voice ?? '{}'); } catch { return {}; } };
export const set = { mic: '', out: '', noise: 'strong', echo: true, level: true, ptt: false, key: null, vol: {}, m: false, d: false, ...read() };
const keep = () => { localStorage.voice = JSON.stringify(set); };
const subs = new Set(), tell = () => { for (const f of subs) f(); };
export const onSound = (f) => { subs.add(f); return () => subs.delete(f); };

/** What the screens show. */
export const now = { talking: new Set(), linked: new Set(), problem: '', note: '', noise: 'off', held: false, testing: false };
/** The picture part (video.js) hooks in here. */
export const hooks = { sync: null, more: null, gone: null };
export const people = () => room?.people ?? [], where = () => room?.srv ?? null, mixer = () => room && ctx && speakers ? { ctx, speakers } : null;
let room = null, ctx = null, chain = null, speakers = null, timer = null, turn = 0, job = Promise.resolve(); const ears = new Map(), streams = new Map();
const say = (what) => { now.problem = what; tell(); };

async function open() {
  if (ctx) return ctx;
  ctx = new AudioContext({ sampleRate: 48000, latencyHint: 'interactive' }); speakers = ctx.createGain(); speakers.connect(ctx.destination);
  if (set.out) await ctx.setSinkId(set.out).catch(() => {});
  await ctx.audioWorklet.addModule('worklet.js'); return ctx;
}
const WHY = { NotFoundError: 'No microphone was found. You can still listen.', NotAllowedError: 'Windows does not let Yapyard use the microphone. Open Windows Settings, Privacy and security, Microphone, and allow desktop apps. You can still listen.', NotReadableError: 'Another program is using the microphone, or it does not answer. You can still listen.' };

/* ---- microphone ---- */
async function cleanNode(kind, mine) {
  const hop = KINDS[kind].hop, w = new Worker('clean.js', { type: 'module' }), pipe = new MessageChannel(), node = new AudioWorkletNode(ctx, 'clean', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1], channelCount: 1, channelCountMode: 'explicit', processorOptions: { hop } });
  const stop = () => { w.terminate(); try { node.port.postMessage({ stop: true }); node.disconnect(); } catch {} };
  try {
    await new Promise((ok, no) => { w.onerror = (e) => no(new Error(e.message || 'worker')); w.onmessage = ({ data }) => data.ready ? ok() : no(new Error(data.bad)); setTimeout(() => no(new Error('slow')), 20000); w.postMessage({ kind, port: pipe.port1 }, [pipe.port1]); });
  } catch (e) { stop(); throw e; }
  node.port.postMessage({ port: pipe.port2 }, [pipe.port2]);
  let slow = 0;
  w.onmessage = ({ data }) => {
    if (chain !== mine) return; if (data.bad) { console.warn('noise', data.bad); return lower(kind); }
    // Twice in a row almost no time to spare: crackling would be worse than some noise.
    slow = data.load > 0.8 ? slow + 1 : 0; if (slow >= 2) lower(kind);
  };
  return { node, stop };
}
let held = null; // what the PC could manage, when that is less than what was chosen
const lower = (kind) => { held = kind === 'strong' ? 'light' : 'basic'; now.note = kind === 'strong' ? 'This PC is busy, so noise canceling was set to Light.' : 'This PC is busy, so simple noise canceling is used.'; restart(); };

async function build() {
  const want = set.noise === 'off' ? 'off' : held ?? set.noise, mine = { stop: [] }; chain = mine;
  const media = await navigator.mediaDevices.getUserMedia({ audio: { ...(set.mic ? { deviceId: { ideal: set.mic } } : {}), echoCancellation: set.echo, autoGainControl: set.level, noiseSuppression: want === 'basic', channelCount: 1, sampleRate: 48000 } });
  mine.stop.push(() => { for (const t of media.getTracks()) t.stop(); }); if (chain !== mine) return end(mine);
  const src = ctx.createMediaStreamSource(media); mine.raw = meter(); src.connect(mine.raw); mine.gate = ctx.createGain(); mine.clean = meter(); mine.dest = ctx.createMediaStreamDestination(); mine.dest.channelCount = 1; mine.stop.push(() => { src.disconnect(); mine.gate.disconnect(); });
  let from = src; now.noise = want;
  if (want === 'strong' || want === 'light') try { const c = await cleanNode(want, mine); mine.stop.push(c.stop); src.connect(c.node); from = c.node; } catch (e) { console.warn('noise', e.message); if (chain === mine) lower(want); return end(mine); }
  if (chain !== mine) return end(mine);
  from.connect(mine.clean); from.connect(mine.gate); mine.gate.gain.value = 0; mine.gate.connect(mine.dest); mine.ok = true;
  media.getAudioTracks()[0].onended = () => { if (chain === mine) restart(); };
}
const meter = () => { const a = ctx.createAnalyser(); a.fftSize = 1024; a.data = new Float32Array(1024); return a; };
const loud = (a) => { a.getFloatTimeDomainData(a.data); let s = 0; for (const v of a.data) s += v * v; return Math.sqrt(s / a.data.length); };
const end = (c) => { for (const f of c?.stop.splice(0) ?? []) f(); };
/** Opens the microphone again after a change. One at a time, and the newest wish wins. */
export function restart() {
  const n = ++turn; job = job.then(async () => {
    if (n !== turn) return; const was = chain; chain = null; end(was); if (!room && !now.testing) { now.noise = 'off'; return quiet(); }
    await open(); try { await build(); say(''); } catch (e) { console.warn('microphone', e.name, e.message); end(chain); chain = null; say(WHY[e.name] ?? 'The microphone could not be opened. You can still listen.'); }
    gate(); link(); tell();
  }).catch((e) => console.error('voice', e)); return job;
}
/** Lets go of the speakers and the microphone when nothing needs them. */
function quiet() { if (room || now.testing) return; clearInterval(timer); timer = null; ctx?.close(); ctx = null; speakers = null; now.talking = new Set(); now.linked = new Set(); tell(); }
const hushed = () => room?.people.find((p) => p.me)?.hush;
const open_ = () => !!room && !now.testing && !set.m && !set.d && !hushed() && (!set.ptt || now.held);
function gate() { if (chain?.ok && ctx) chain.gate.gain.setTargetAtTime(open_() ? 1 : 0, ctx.currentTime, 0.006); if (speakers) speakers.gain.setTargetAtTime(set.d || now.testing ? 0 : 1, ctx.currentTime, 0.01); }

/* ---- friends ---- */
const others = () => room?.people.filter((p) => !p.me) ?? [];
function link() {
  // Up to five people get 96 kbps each. Above that 64, which is still full voice quality.
  const ids = others().flatMap((p) => p.ids); for (const srv of new Set([room?.srv, last].filter(Boolean))) voiceTo(srv, srv === room?.srv ? ids : [], srv === room?.srv ? chain?.dest?.stream ?? null : null, ids.length < 5 ? 96000 : 64000); last = room?.srv ?? null;
  const live = new Set();
  if (ctx) for (const p of others()) for (const id of p.ids) { const s = streams.get(room.srv + id); if (!s?.getAudioTracks().length) continue; // empty when that person has just stopped sending
      const k = room.srv + id; live.add(k); let e = ears.get(k); if (e?.stream !== s) { e?.stop(); e = ear(s); ears.set(k, e); } e.pub = p.pub; e.gain.gain.value = p.hush ? 0 : set.vol[p.pub] ?? 1; }
  if (ctx) for (const { key, stream, vol } of hooks.more?.() ?? []) { live.add(key); let e = ears.get(key); if (e?.stream !== stream) { e?.stop(); e = ear(stream); ears.set(key, e); } e.gain.gain.value = vol; }
  for (const [k, e] of ears) if (!live.has(k)) { e.stop(); ears.delete(k); }
}
let last = null;
function ear(stream) {
  // Chromium only runs a friend's sound through the mixer while a player holds it, so a silent one does.
  const a = new Audio(); a.muted = true; a.srcObject = stream; a.play().catch(() => {}); const src = ctx.createMediaStreamSource(stream), gain = ctx.createGain(), an = meter(); src.connect(an); src.connect(gain); gain.connect(speakers);
  return { stream, gain, an, stop: () => { a.srcObject = null; src.disconnect(); gain.disconnect(); } };
}
onVoice((srv, peer, stream) => { if (stream) streams.set(srv + peer, stream); else streams.delete(srv + peer); if (room?.srv === srv) link(); });

/* ---- two short tones, so people notice others coming and going ---- */
function tone(up) { if (!ctx || set.d) return; const t = ctx.currentTime; [up ? 440 : 587, up ? 587 : 440].forEach((f, i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; o.connect(g); g.connect(speakers); g.gain.setValueAtTime(0, t + i * 0.09); g.gain.linearRampToValueAtTime(0.05, t + i * 0.09 + 0.01); g.gain.exponentialRampToValueAtTime(0.0005, t + i * 0.09 + 0.16); o.start(t + i * 0.09); o.stop(t + i * 0.09 + 0.18); }); }

function look() {
  if (!ctx) return; if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  const t = new Set(); if (chain?.ok && open_() && loud(chain.clean) > 0.004) t.add(me()); const l = new Set();
  for (const e of ears.values()) { if (e.pub && e.gain.gain.value > 0 && !set.d && loud(e.an) > 0.004) t.add(e.pub); }
  for (const p of others()) if (p.ids.some((id) => pcOf(room.srv, id)?.connectionState === 'connected')) l.add(p.pub);
  // Someone who just stopped stays marked for a moment, so the green ring does not flicker between words.
  const at = performance.now(); for (const p of t) ring.set(p, at + 350); for (const [p, until] of ring) if (until > at) t.add(p); else ring.delete(p);
  if ([...t].sort().join() !== [...now.talking].sort().join() || [...l].join() !== [...now.linked].join()) { now.talking = t; now.linked = l; tell(); }
  if (++ticks % 10 === 0) link();
}
const ring = new Map(); let ticks = 0; const me = () => room?.people.find((p) => p.me)?.pub;

/* ---- what the app calls ---- */
/** Follows what the main part says about who is in the call. */
export function sync(v) {
  const was = room; room = v ?? null; const same = was && room && was.srv === room.srv && was.ch === room.ch;
  if (!same) { hooks.gone?.(); if (room) sessionStorage.voice = JSON.stringify([room.srv, room.ch]); else if (was) delete sessionStorage.voice; }
  if (room && !timer) timer = setInterval(look, 90);
  if (!was !== !room || (room && !chain && !same)) { held = null; now.note = ''; keys(); if (!room) { link(); for (const e of ears.values()) e.stop(); ears.clear(); } restart().then(() => room && !same && tone(true)); }
  else if (same) { const a = new Set(was.people.map((p) => p.pub)), b = new Set(room.people.map((p) => p.pub)); if ([...b].some((p) => !a.has(p))) tone(true); else if ([...a].some((p) => !b.has(p))) tone(false); }
  if (room) { gate(); link(); } hooks.sync?.(room);
}
export const relink = () => { if (room) link(); };
const share = () => { keep(); gate(); if (room) call('voiceState', set.m, set.d); tell(); };
export const join = (srv, ch) => call('joinVoice', srv, ch, { m: set.m, d: set.d });
export const leave = () => call('leaveVoice');
export function mute() { if (set.d) { set.d = false; set.m = false; } else set.m = !set.m; share(); }
export function deafen() { set.d = !set.d; share(); }
export const volume = (pub, v) => { if (v === 1) delete set.vol[pub]; else set.vol[pub] = v; keep(); link(); tell(); };
/** Changes settings. Some need the microphone opened again. */
export async function change(o) {
  Object.assign(set, o); keep(); if ('noise' in o) { held = null; now.note = ''; }
  if ('out' in o && ctx) await ctx.setSinkId(set.out).catch(() => say('These speakers could not be used.'));
  if ('ptt' in o || 'key' in o) { keys(); gate(); } if (['mic', 'noise', 'echo', 'level'].some((k) => k in o) && (room || now.testing)) restart(); tell();
}
function keys() { now.held = false; call('talkKey', room && set.ptt && set.key ? set.key.vk : 0); }
host.onKey((down) => { now.held = down; gate(); tell(); });
host.onHangup(() => { delete sessionStorage.voice; room = null; hooks.gone?.(); hooks.sync?.(null); restart(); });
navigator.mediaDevices.addEventListener('devicechange', () => { if (room || now.testing) restart(); tell(); });
export async function devices() { const l = await navigator.mediaDevices.enumerateDevices(), f = (kind) => l.filter((d) => d.kind === kind && d.deviceId !== 'communications').map((d) => ({ id: d.deviceId === 'default' ? '' : d.deviceId, name: d.deviceId === 'default' ? 'Windows default' + (d.label ? ': ' + d.label.replace(/^[^-]{1,20} - /, '') : '') : d.label || 'Unnamed' })); return { mic: f('audioinput'), out: f('audiooutput') }; }

/* ---- mic test ---- */
let rec = null;
export async function test(on) {
  if (on === now.testing) return null; now.testing = on;
  if (on) { await restart(); if (!timer) timer = setInterval(look, 90); if (!chain?.ok) { now.testing = false; restart(); return null; } const d = ctx.createMediaStreamDestination(); chain.clean.connect(d); rec = new MediaRecorder(d.stream, { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 96000 }); const parts = rec.parts = []; rec.ondataavailable = (e) => parts.push(e.data); rec.start(500); gate(); tell(); return null; }
  const r = rec; rec = null; const done = r && r.state !== 'inactive' ? new Promise((ok) => { r.onstop = () => ok(URL.createObjectURL(new Blob(r.parts, { type: 'audio/webm' }))); r.stop(); }) : null;
  const url = await done; if (room) gate(); else restart(); tell(); return url;
}
/** How loud the microphone is right now, before and after cleaning. */
export const levels = () => chain?.ok ? [loud(chain.raw), loud(chain.clean)] : [0, 0];
/** Numbers for tests and for finding faults. */
export async function facts() { const out = []; for (const p of others()) for (const id of p.ids) { const pc = pcOf(room.srv, id); if (pc) for (const r of (await pc.getStats()).values()) if ((r.type === 'inbound-rtp' || r.type === 'outbound-rtp') && r.kind === 'audio') { const c = (await pc.getStats(null)).get(r.codecId); out.push({ name: p.name, type: r.type, codec: c?.mimeType, fmtp: c?.sdpFmtpLine, bytes: r.bytesSent ?? r.bytesReceived, lost: r.packetsLost, jitter: r.jitterBufferDelay / r.jitterBufferEmittedCount, level: r.audioLevel, target: r.targetBitrate, concealed: r.concealedSamples, samples: r.totalSamplesReceived }); } } return out; }
/** For the tests in test/two-copies-step4.mjs. */
window.sound = { lower, codecs: () => others().map((p) => codecs(room.srv, p.ids[0])), facts, now, set, streams, ears, chain: () => chain, ctx: () => ctx };
