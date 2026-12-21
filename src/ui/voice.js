// The sound of a call: microphone -> noise canceling -> mute -> friends, and friends -> their volume -> speakers.
import { LINUX, OS, OWN_SOUND, call, host } from './base.jsx';
import { codecs, onPassed, onVoice, passTo, pcOf, voiceTo } from './transport.js';
import { KINDS } from './kinds.js';

const read = () => { try { return JSON.parse(localStorage.voice ?? '{}'); } catch { return {}; } };
export const set = { mic: '', out: '', noise: 'strong', echo: true, level: true, ptt: false, key: null, micVol: 1, outVol: 1, vol: {}, m: false, d: false, ...read() };
const keep = () => { localStorage.voice = JSON.stringify(set); };
const subs = new Set(), tell = () => { for (const f of subs) f(); };
export const onSound = (f) => { subs.add(f); return () => subs.delete(f); };

/** What the screens show. */
export const now = { talking: new Set(), linked: new Set(), problem: '', note: '', noise: 'off', held: false, testing: false };
/** The picture part (video.js) hooks in here. */
export const hooks = { sync: null, more: null, gone: null };
export const people = () => room?.people ?? [], where = () => room?.srv ?? null, mixer = () => room && ctx && speakers ? { ctx, speakers } : null;
let room = null, ctx = null, chain = null, speakers = null, master = null, timer = null, turn = 0, job = Promise.resolve(); const ears = new Map(), streams = new Map(), passed = new Map();
const say = (what) => { now.problem = what; tell(); };

/** A volume from 0 to 2. Above full loudness it bends softly instead of crackling. Below 90 percent nothing changes. */
const CURVE = Float32Array.from({ length: 8193 }, (_, i) => { const x = (i / 4096 - 1) * 4, a = Math.abs(x); return a <= 0.9 ? x : Math.sign(x) * (0.9 + 0.1 * Math.tanh((a - 0.9) / 0.1)); });
function knob(v) { const g = ctx.createGain(), s = ctx.createWaveShaper(); s.curve = CURVE; g.gain.value = v / 4; g.connect(s); return { in: g, out: s, set: (x) => g.gain.setTargetAtTime(x / 4, ctx.currentTime, 0.01), stop: () => { g.disconnect(); s.disconnect(); } }; }
/** What friends hear. It stays the same for the whole call, also when the microphone is opened again, so nothing has to be agreed on anew. */
let mouth = null;
async function open() {
  if (ctx) return ctx;
  ctx = new AudioContext({ sampleRate: 48000, latencyHint: 'interactive' }); speakers = ctx.createGain(); master = knob(set.outVol); speakers.connect(master.in); master.out.connect(ctx.destination);
  mouth = { node: ctx.createMediaStreamDestination(), used: false }; mouth.node.channelCount = 1; await useSpeakers(ctx);
  await ctx.audioWorklet.addModule('worklet.js'); return ctx;
}
const WHY = { NotFoundError: 'No microphone was found. You can still listen.', NotAllowedError: LINUX ? 'Linux does not let Yapyard use the microphone. You can still listen.' : 'Windows does not let Yapyard use the microphone. Open Windows Settings, Privacy and security, Microphone, and allow desktop apps. You can still listen.', NotReadableError: 'Another program is using the microphone, or it does not answer. You can still listen.' };

/* ---- which devices ---- */
let win = null, seen = [], ears_ = 0; const lists = new Set();
const plain = (l) => l.replace(/^(Default|Communications) - /, ''), same = (l, name) => !!name && plain(l).startsWith(name);
/** Is a chosen device there? Windows knows best. Chromium sometimes still lists one that is gone. */
const there = (k, id) => { const d = seen.find((x) => x.kind === (k === 'mic' ? 'audioinput' : 'audiooutput') && x.deviceId === id); return !!d && (!win || !d.label || win[k === 'mic' ? 'mics' : 'outs'].some((x) => same(d.label, x.name))); };
const scan = async () => { seen = (await navigator.mediaDevices.enumerateDevices().catch(() => seen)).filter((d) => d.deviceId === 'default' || !d.label.includes(OWN_SOUND)); };
const pickOf = (k) => set[k] && there(k, set[k]) ? set[k] : '', keyOf = () => pickOf('mic') || 'default ' + (win?.mic ?? seen.find((x) => x.kind === 'audioinput' && x.deviceId === 'default')?.groupId ?? '');
export async function useSpeakers(c) { await scan(); const want = pickOf('out'); if ((c.sinkId || '') !== want) await c.setSinkId(want).catch((e) => console.warn('speakers', e.message)); }
/** Something was plugged in, switched off, chosen in Windows or muted. Opens again only what really changed. */
let outWas = null, checks = Promise.resolve();
const check = () => checks = checks.then(async () => {
  await scan(); if (ctx) { const c = ctx, d = win?.out ?? ''; if (outWas !== null && outWas !== d && !pickOf('out') && !c.sinkId) await c.setSinkId({ type: 'none' }).catch(() => {}); if (ctx === c) await useSpeakers(c); outWas = d; }
  if ((room || now.testing) && (chain ? chain.from !== undefined && chain.from !== keyOf() : true)) restart();
  for (const f of lists) f(); tell();
}).catch((e) => console.error('devices', e));
host.onAudio((s) => { win = s; check(); });
const watchWin = () => { const on = !!room || now.testing || ears_ > 0; if (on !== watchWin.on) { watchWin.on = on; watchWin.first = call('watchAudio', on).catch(() => {}); } };
/** For the settings page: tells when the list changes. */
export const onDevices = (f) => { lists.add(f); ears_++; watchWin(); return () => { lists.delete(f); ears_--; watchWin(); }; };
/** What Windows says about the microphone in use. */
const winMic = () => { const l = chain?.track?.label; return win && l ? win.mics.find((x) => chain.from.startsWith('default') ? x.id === win.mic : same(l, x.name)) : null; };

/* ---- microphone ---- */
async function cleanNode(kind, mine) {
  const hop = KINDS[kind].hop, w = new Worker('clean.js', { type: 'module' }), pipe = new MessageChannel(), node = new AudioWorkletNode(ctx, 'clean', { numberOfInputs: 1, numberOfOutputs: 1, outputChannelCount: [1], channelCount: 1, channelCountMode: 'explicit', processorOptions: { hop, phone: PHONE } });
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
  // Phones only: gaps the others hear (the worklet first gives itself more margin). When they go on with the largest margin,
  // more than two in two seconds twice in a row, the next lighter kind is used. A PC keeps the speed check above alone.
  let choppy = 0; if (PHONE) node.port.onmessage = ({ data }) => { if (chain !== mine || data.gaps === undefined) return; now.gaps = (now.gaps ?? 0) + data.gaps; choppy = data.full && data.gaps > 2 ? choppy + 1 : 0; if (choppy >= 2) lower(kind); };
  return { node, stop };
}
let held = null; // what the PC could manage, when that is less than what was chosen
const PHONE = /Android/.test(navigator.userAgent), NOTE = PHONE ? { light: 'This phone is too slow for Strong, so noise canceling was set to Light.', basic: 'This phone is too slow for Light, so simple noise canceling is used.' }
  : { light: 'This PC is busy, so noise canceling was set to Light.', basic: 'This PC is busy, so simple noise canceling is used.' };
const noted = () => { now.note = held ? NOTE[held] : ''; };
// A phone keeps what it managed for a week, so its next calls do not start choppy. Choosing again in Settings tries again.
const kept = () => { try { const k = JSON.parse(localStorage.noiseHeld ?? 'null'); return PHONE && k && k.of === set.noise && Date.now() - k.at < 7 * 864e5 ? k.held : null; } catch { return null; } };
const lower = (kind) => { held = kind === 'strong' ? 'light' : 'basic'; noted(); if (PHONE) localStorage.noiseHeld = JSON.stringify({ held, of: set.noise, at: Date.now() }); restart(); };

async function build() {
  const want = set.noise === 'off' ? 'off' : held ?? set.noise, mine = { stop: [] }; chain = mine; await watchWin.first; await scan(); mine.from = keyOf(); const id = pickOf('mic');
  const take = (id) => navigator.mediaDevices.getUserMedia({ audio: { ...(id ? { deviceId: { exact: id } } : {}), echoCancellation: set.echo && !now.testing, autoGainControl: set.level, noiseSuppression: want === 'basic', channelCount: 1, sampleRate: 48000 } });
  // A chosen microphone that does not answer gives way to the one Windows uses.
  const media = await take(id).catch((e) => { if (!id || e.name === 'NotAllowedError') throw e; return take(''); });
  mine.stop.push(() => { for (const t of media.getTracks()) t.stop(); }); if (chain !== mine) return end(mine);
  const src = ctx.createMediaStreamSource(media); mine.raw = meter(); src.connect(mine.raw); mine.gate = ctx.createGain(); mine.clean = meter(); mine.dest = mouth.node; mine.stop.push(() => { src.disconnect(); mine.gate.disconnect(); });
  let from = src; now.noise = want;
  if (want === 'strong' || want === 'light') try { const c = await cleanNode(want, mine); mine.stop.push(c.stop); src.connect(c.node); from = c.node; } catch (e) { console.warn('noise', e.message); if (chain === mine) lower(want); return end(mine); }
  if (chain !== mine) return end(mine);
  mine.level = knob(set.micVol); mine.stop.push(mine.level.stop); from.connect(mine.level.in); from = mine.level.out; from.connect(mine.clean); from.connect(mine.gate); mine.gate.gain.value = 0; mine.gate.connect(mine.dest); mine.self = ctx.createGain(); mine.self.gain.value = 0; from.connect(mine.self); mine.self.connect(master.in); mine.stop.push(() => mine.self.disconnect()); mine.track = media.getAudioTracks()[0]; mine.track.onmute = mine.track.onunmute = tell; mine.ok = mouth.used = true;
  mine.track.onended = () => { if (chain === mine) restart(); }; tell();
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
function quiet() { if (room || now.testing) return; clearInterval(timer); timer = null; ctx?.close(); ctx = null; mouth = null; speakers = null; master = null; now.talking = new Set(); now.linked = new Set(); tell(); }
const hushed = () => room?.people.find((p) => p.me)?.hush;
const open_ = () => !!room && !now.testing && !set.m && !set.d && !hushed() && (!set.ptt || now.held);
function gate() { if (chain?.ok && ctx) { chain.gate.gain.setTargetAtTime(open_() ? 1 : 0, ctx.currentTime, 0.006); chain.self.gain.setTargetAtTime(now.testing && howl < 8 ? 1 : 0, ctx.currentTime, 0.01); } if (speakers) speakers.gain.setTargetAtTime(set.d || now.testing ? 0 : 1, ctx.currentTime, 0.01); }

/* ---- friends ---- */
const others = () => room?.people.filter((p) => !p.me) ?? [];
function link() {
  // Up to five people get 96 kbps each, then 64, which is still full voice quality. Above ten 40, so that twenty fit through a normal upload.
  const ids = others().flatMap((p) => p.ids), rate = ids.length < 5 ? 96000 : ids.length < 11 ? 64000 : 40000; for (const srv of new Set([room?.srv, last].filter(Boolean))) voiceTo(srv, srv === room?.srv ? ids : [], srv === room?.srv && mouth?.used ? mouth.node.stream : null, rate); 
  const live = new Set();
  if (ctx) for (const p of others()) for (const id of p.ids) { const s = [streams.get(room.srv + id), p.far ? passed.get(room.srv + id + ' ' + p.via) : null].find((x) => x?.getAudioTracks().length); if (!s) continue; // empty when that person has just stopped sending
      const k = room.srv + id; live.add(k); let e = ears.get(k); if (e?.stream !== s) { e?.stop(); e = ear(s); ears.set(k, e); } e.pub = p.pub; e.gain.gain.value = p.hush ? 0 : set.vol[p.pub] ?? 1; }
  if (ctx) for (const { key, stream, vol } of hooks.more?.() ?? []) { live.add(key); let e = ears.get(key); if (e?.stream !== stream) { e?.stop(); e = ear(stream); ears.set(key, e); } e.gain.gain.value = vol; }
  for (const [k, e] of ears) if (!live.has(k)) { e.stop(); ears.delete(k); }
  // Voices this PC passes on are taken before the own volume, so what is set here changes nothing for others.
  const pass = (room && ctx ? room.carry ?? [] : []).map((x) => ({ ...x, stream: streams.get(room.srv + x.from)?.getAudioTracks().length ? ears.get(room.srv + x.from)?.out() : null })).filter((x) => x.stream);
  for (const srv of new Set([room?.srv, last].filter(Boolean))) passTo(srv, srv === room?.srv ? pass : [], rate); last = room?.srv ?? null;
}
let last = null, howl = 0; // how long the test has been louder than any voice, in steps of 90 ms
function ear(stream) {
  // Chromium only runs a friend's sound through the mixer while a player holds it, so a silent one does.
  const a = new Audio(); a.muted = true; a.srcObject = stream; a.play().catch(() => {}); const src = ctx.createMediaStreamSource(stream), gain = ctx.createGain(), an = meter(); src.connect(an); src.connect(gain); gain.connect(speakers);
  let dest = null; const out = () => { if (!dest) { dest = ctx.createMediaStreamDestination(); dest.channelCount = 1; src.connect(dest); } return dest.stream; };
  return { stream, gain, an, out, stop: () => { a.srcObject = null; src.disconnect(); gain.disconnect(); } };
}
/** The sound of a friend's screen as a track that can be sent on. Chromium sends nothing when the received track itself is used. */
export function tap(stream) {
  if (!ctx || !stream.getAudioTracks().length) return null; const a = new Audio(); a.muted = true; a.srcObject = stream; a.play().catch(() => {});
  const src = ctx.createMediaStreamSource(stream), to = ctx.createMediaStreamDestination(); src.connect(to); const track = to.stream.getAudioTracks()[0]; track.contentHint = 'music'; return { track, stop: () => { a.srcObject = null; src.disconnect(); track.stop(); } };
}
export const mixing = () => ctx;
onVoice((srv, peer, stream) => { if (stream) streams.set(srv + peer, stream); else streams.delete(srv + peer); if (room?.srv === srv) link(); });

/** A voice that comes through a friend counts only from the friend who was asked for it. */
onPassed((srv, by, of, stream) => {
  if (stream) passed.set(srv + of + ' ' + by, stream); else for (const k of passed.keys()) if (k.startsWith(srv) && k.endsWith(' ' + by)) passed.delete(k); if (room?.srv === srv) link();
});

/* ---- a soft sound for a new private message: two quiet notes that fade out ---- */
export function notes(c, to, t = c.currentTime) {
  for (const [f, at, loud] of [[659.25, 0, 0.05], [987.77, 0.11, 0.04]]) { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = f; o.connect(g); g.connect(to); g.gain.setValueAtTime(0, t + at); g.gain.linearRampToValueAtTime(loud, t + at + 0.015); g.gain.exponentialRampToValueAtTime(0.0004, t + at + 0.45); o.start(t + at); o.stop(t + at + 0.5); }
}
let rang = 0, rings = 0;
/** Plays on the speakers chosen in the settings, also outside a call. Several messages at once make one sound. */
export async function chime() {
  if (performance.now() - rang < 1200 && rang) return; rang = performance.now(); rings++;
  const c = new AudioContext(); try { await useSpeakers(c); notes(c, c.destination, c.currentTime + 0.03); await new Promise((r) => setTimeout(r, 900)); } finally { await c.close(); }
}

/* ---- two short tones, so people notice others coming and going ---- */
function tone(up) { if (!ctx || set.d) return; const t = ctx.currentTime; [up ? 440 : 587, up ? 587 : 440].forEach((f, i) => { const o = ctx.createOscillator(), g = ctx.createGain(); o.frequency.value = f; o.connect(g); g.connect(speakers); g.gain.setValueAtTime(0, t + i * 0.09); g.gain.linearRampToValueAtTime(0.05, t + i * 0.09 + 0.01); g.gain.exponentialRampToValueAtTime(0.0005, t + i * 0.09 + 0.16); o.start(t + i * 0.09); o.stop(t + i * 0.09 + 0.18); }); }

function look() {
  if (!ctx) return; if (ctx.state === 'suspended') ctx.resume().catch(() => {});
  if (now.testing && chain?.ok && howl < 8) { howl = loud(chain.clean) > 0.25 ? howl + 1 : 0; if (howl === 8) { gate(); tell(); } }
  const t = new Set(); if (chain?.ok && open_() && loud(chain.clean) > 0.004) t.add(me()); const l = new Set();
  for (const e of ears.values()) { if (e.pub && e.gain.gain.value > 0 && !set.d && loud(e.an) > 0.004) t.add(e.pub); }
  for (const p of others()) if (p.ids.some((id) => pcOf(room.srv, id)?.connectionState === 'connected')) l.add(p.pub); else if (p.far && p.ids.some((id) => passed.get(room.srv + id + ' ' + p.via)?.getAudioTracks().length)) l.add(p.pub);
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
  watchWin(); if (room && !timer) timer = setInterval(look, 90);
  if (!was !== !room || (room && !chain && !same)) { held = kept(); noted(); keys(); if (!room) { link(); for (const e of ears.values()) e.stop(); ears.clear(); } restart().then(() => room && !same && tone(true)); }
  else if (same) { const a = new Set(was.people.map((p) => p.pub)), b = new Set(room.people.map((p) => p.pub)); if ([...b].some((p) => !a.has(p))) tone(true); else if ([...a].some((p) => !b.has(p))) tone(false); }
  if (room) { gate(); link(); } hooks.sync?.(room);
}
export const relink = () => { if (room) link(); };
const share = () => { keep(); gate(); if (room) call('voiceState', set.m, set.d); tell(); };
export const join = (srv, ch) => call('joinVoice', srv, ch, { m: set.m, d: set.d });
export const leave = () => call('leaveVoice');
export function mute() { if (set.d) { set.d = false; set.m = false; } else set.m = !set.m; share(); }
export function deafen() { set.d = !set.d; share(); }
const before = new Map();
/** Silence, and back to the volume from before. Next to nothing counts as full, otherwise it would still seem silent. */
export const silence = (pub, off) => volume(pub, off ? 0 : (before.get(pub) ?? 1) < 0.2 ? 1 : before.get(pub) ?? 1);
/** The volume of one person, or of their shared screen ('s:' before the person). */
export const volume = (pub, v) => { const was = set.vol[pub] ?? 1; if (was > 0) before.set(pub, was); if (v === 1) delete set.vol[pub]; else set.vol[pub] = v; keep(); link(); tell(); };
/** Changes settings. Some need the microphone opened again. */
export async function change(o) {
  Object.assign(set, o); keep(); if ('noise' in o) { held = null; now.note = ''; delete localStorage.noiseHeld; }
  if ('out' in o && ctx) await useSpeakers(ctx);
  if ('micVol' in o) chain?.level?.set(set.micVol); if ('outVol' in o) master?.set(set.outVol);
  if ('ptt' in o || 'key' in o) { keys(); gate(); } if (['mic', 'noise', 'echo', 'level'].some((k) => k in o) && (room || now.testing)) restart(); tell();
}
function keys() { now.held = false; call('talkKey', room && set.ptt && set.key ? set.key.vk : 0); }
// Linux tells an app about a key only while its window is in front.
if (LINUX) {
  const on = (vk, down) => { if (!vk || !room || !set.ptt || set.key?.vk !== vk || now.held === down) return; now.held = down; gate(); tell(); }, mouse = { 1: 4, 3: 5, 4: 6 };
  addEventListener('keydown', (e) => on(e.keyCode, true), true); addEventListener('keyup', (e) => on(e.keyCode, false), true); addEventListener('mousedown', (e) => on(mouse[e.button], true), true); addEventListener('mouseup', (e) => on(mouse[e.button], false), true); addEventListener('blur', () => on(set.key?.vk, false));
}
host.onKey((down) => { now.held = down; gate(); tell(); });
host.onHangup(() => { delete sessionStorage.voice; room = null; hooks.gone?.(); hooks.sync?.(null); restart(); });
navigator.mediaDevices.addEventListener('devicechange', check);
export async function devices() {
  await scan(); const f = (k, kind, word) => {
    const l = seen.filter((d) => d.kind === kind && d.deviceId !== 'communications'), def = win && (k === 'mic' ? win.mics.find((x) => x.id === win.mic) : win.outs.find((x) => x.id === win.out))?.name;
    const o = l.filter((d) => d.deviceId === 'default' || there(k, d.deviceId)).map((d) => ({ id: d.deviceId === 'default' ? '' : d.deviceId, name: d.deviceId === 'default' ? (LINUX ? 'System default' : 'Windows default') + (def || d.label ? ': ' + (def || plain(d.label)) : '') : d.label.replace(/ \([0-9a-f]{4}:[0-9a-f]{4}\)$/, '') || 'Unnamed' }));
    const mine = o.find((x) => x.id && x.id === set[k]); if (mine && set[k + 'Name'] !== mine.name) { set[k + 'Name'] = mine.name; keep(); }
    if (set[k] && o.length && !o.some((x) => x.id === set[k])) o.push({ id: set[k], name: (set[k + 'Name'] || word) + ' (not connected)' }); return o;
  };
  return { mic: f('mic', 'audioinput', 'Chosen microphone'), out: f('out', 'audiooutput', 'Chosen speakers') };
}

/* ---- mic test: you hear yourself live, as friends would ---- */
export async function test(on) {
  if (on === now.testing) return; now.testing = on; heard = howl = 0; watchWin(); tell();
  // Echo canceling would take the own voice for an echo and eat parts of it, so the test runs without.
  if (on) { if (!chain?.ok || set.echo) await restart(); if (!now.testing) return; if (!chain?.ok) { now.testing = false; if (!room) quiet(); } else if (!timer) timer = setInterval(look, 90); }
  if (now.testing || (room && !set.echo)) gate(); else await restart(); tell();
}
let heard = 0;
/** Why nothing comes from the microphone, or ''. Silence only counts in the test, because some headsets send none between words. */
export function silent() {
  if (!chain?.ok) return ''; const w = winMic(), name = w?.name || plain(chain.track.label) || 'Your microphone';
  if (w ? w.mute : chain.track.muted) return `${name} is muted. Press the mute button on the headset, or unmute it in the sound settings of ${OS}.`;
  if (!now.testing) return ''; if (howl >= 8) return 'Your microphone hears your speakers, which makes it whistle, so the sound was stopped. Use headphones or turn the speakers down, then start the test again.'; if (loud(chain.raw) > 0.0003) heard = performance.now(); else heard ||= performance.now();
  return performance.now() - heard > 3000 ? `No sound comes from ${name}. It may be muted: check the mute button on the headset, and the sound settings of ${OS}. Or choose another microphone above.` : '';
}
/** How loud the microphone is right now, before and after cleaning. */
export const levels = () => chain?.ok ? [loud(chain.raw), loud(chain.clean)] : [0, 0];
/** Numbers for tests and for finding faults. */
export async function facts() { const out = []; for (const p of others()) for (const id of p.ids) { const pc = pcOf(room.srv, id); if (pc) for (const r of (await pc.getStats()).values()) if ((r.type === 'inbound-rtp' || r.type === 'outbound-rtp') && r.kind === 'audio') { const c = (await pc.getStats(null)).get(r.codecId); out.push({ name: p.name, type: r.type, codec: c?.mimeType, fmtp: c?.sdpFmtpLine, bytes: r.bytesSent ?? r.bytesReceived, lost: r.packetsLost, jitter: r.jitterBufferDelay / r.jitterBufferEmittedCount, level: r.audioLevel, target: r.targetBitrate, concealed: r.concealedSamples, samples: r.totalSamplesReceived }); } } return out; }
/** For the tests in test/two-copies-step4.mjs. */
window.sound = { notes, rings: () => rings, windows: (s) => { win = s; return check(); }, win: () => win, lower, codecs: () => others().map((p) => codecs(room.srv, p.ids[0])), facts, now, set, streams, passed, ears, chain: () => chain, ctx: () => ctx, master: () => master, loud, meter };
