// Screen sharing and cameras. Every viewer gets their own stream, straight from the person who shares.
// Viewers say what they look at, so nothing is sent that nobody sees.
import { LINUX, OWN_SOUND, call, host } from './base.jsx';
import { Frozen } from './frozen.js';
import { onSettled, onShown, onStream, onWatch, passPictures, pcOf, sendTo, swapTrack, watchTo } from './transport.js';
import * as voice from './voice.js';
import { CAM, STEPS, camStep, step, steps } from './steps.js';

const read = () => { try { return JSON.parse(localStorage.video ?? '{}'); } catch { return {}; } };
export const set = { h: 1080, fps: 60, sound: true, cam: '', camH: 720, pass: true, ...read() };
export const keep = (o) => { Object.assign(set, o); localStorage.video = JSON.stringify(set); tell(); };
/** Whether this PC passes on pictures for friends who cannot reach each other. */
export const helping = (on) => { keep({ pass: on }); if (room) { ask(); feed(); } };
const subs = new Set(), tell = () => { for (const f of subs) f(); };
export const onVideo = (f) => { subs.add(f); return () => subs.delete(f); };

/** What the screens show. `screen` and `cam` are this PC's own, `picks` is whose streams this person chose to watch. Nothing starts by itself. */
export const now = { dark: { pic: '', snd: '' }, screen: null, cam: null, picks: new Set(), problem: '', slow: [] };
let room = null, seen = false, front = true, height = 0, timer = null, av1 = { make: false, show: false };
const remote = new Map(), asks = new Map(), told = new Map(), lines = new Map();
const say = (what) => { now.problem = what; tell(); };
const able = async (f, type) => { try { const r = await navigator.mediaCapabilities[f]({ type: 'webrtc', video: { contentType: type, width: 1920, height: 1080, bitrate: 8e6, framerate: 60 } }); return r.supported && r.powerEfficient; } catch { return false; } };
const ready = Promise.all([able('encodingInfo', 'video/AV1'), able('decodingInfo', 'video/AV1')]).then(([make, show]) => { av1 = { make, show }; });

const others = () => room?.people.filter((p) => !p.me) ?? [], mine = () => room?.people.find((p) => p.me);
/** The people whose streams are on show. */
export const watched = () => others().filter((p) => p.s && now.picks.has(p.pub));
/** Who watches the stream of this person. For the own stream: who asks for it. For others: what the sender says, and from a sender before 1.0.7 what the viewers say. */
export const viewers = (pub) => { const o = room?.people.find((p) => p.pub === pub); if (!o) return []; return o.me ? audience() : room.people.filter((p) => p !== o && (p.me || !o.e ? p.w.includes(pub) : o.e.includes(p.pub))); };
const audience = () => now.screen ? others().filter((p) => p.far ? p.w.includes(mine()?.pub) : p.ids.some((id) => wish(id).s > 0 && !wish(id).f)) : [];
let heads = '';
function count() { const l = audience().map((p) => p.pub).sort(), key = l.join(); if (room && key !== heads) { heads = key; call('seenBy', l).catch(() => { heads = '?'; }); tell(); } }
const got = (kind, p) => p.far ? [remote.get(`far ${kind}${room?.srv}${p.fid} ${routes.get(p.fid)?.by}`)] : p.ids.map((id) => remote.get(kind + room?.srv + id));
export const screenOf = (p) => got('screen', p).find((s) => s?.getVideoTracks().length) ?? null;
export const camOf = (p) => p.me ? now.cam?.stream ?? null : got('cam', p).find((s) => s?.getVideoTracks().length) ?? null;
/** Watch a stream, alone or beside the others. */
export const watch = (pub, add) => { if (!add) now.picks.clear(); now.picks.add(pub); picked(); };
export const unwatch = (pub) => { now.picks.delete(pub); picked(); };
/** Opens a person's stream as soon as they are seen sharing in this call, for 15 seconds (after joining, they appear a moment later). */
let soon = null;
export const watchSoon = (pub) => { soon = { pub, until: Date.now() + 15_000 }; wished(); };
const wished = () => { if (!soon) return; if (Date.now() > soon.until) { soon = null; return; } if (others().some((p) => p.pub === soon.pub && p.s)) { const { pub } = soon; soon = null; watch(pub, false); } };
const picked = () => { ask(); post(); voice.relink(); tell(); };
let posted = '';
function post() { const l = watched().map((p) => p.pub).sort(), key = l.join(); if (room && key !== posted) { posted = key; call('watching', l).catch(() => { posted = '?'; }); } }
/** The call is on screen or not. The height of the small pictures decides how large cameras are sent. */
export const looking = (on, h = 0) => { seen = on; height = Math.round(h * devicePixelRatio); ask(); };
/** The most this device wants of a screen: a height, 0 for no limit, -1 for its sound only (a phone on mobile data). */
let most = 0;
export const limit = (h) => { most = Number(h) || 0; ask(); };
/** False when this device cannot show H.264 (some phones): sharers then send AV1 or VP8. */
let h264 = true;
export const showsH264 = (on) => { h264 = on !== false; ask(); };

/* ---- telling others what is looked at here ---- */
function ask() {
  if (!room) return; const w = new Set(watched()), far = new Map(), { take, no } = grants();
  // 2: picture and sound, 1: sound only, because the chat is open
  const want = (p) => ({ s: w.has(p) ? (seen && front && most >= 0 ? 2 : 1) : 0, c: seen && front && p.c ? Math.max(1, height) : 0 });
  for (const p of others()) if (p.far) { const m = want(p), by = route(p, m); if (by) far.set(by, { ...far.get(by), [p.fid]: m }); }
  for (const p of others()) for (const id of p.ids) {
    const own = p.far ? { s: 0, c: 0 } : want(p), on = take.filter((x) => x.from === id), s = Math.max(0, ...on.map((x) => x.s ?? 0)), c = Math.max(0, ...on.map((x) => x.c ?? 0));
    const m = { s: Math.max(own.s, s), c: Math.max(own.c, c), a: av1.show, ...(!own.s && s ? { f: 1 } : {}), ...(set.pass ? { p: 1 } : {}), ...(most > 0 ? { h: most } : {}), ...(h264 ? {} : { x: 1 }), ...(far.has(id) ? { far: far.get(id) } : {}), ...(no.has(id) ? { no: no.get(id) } : {}) }, key = JSON.stringify(m);
    if (told.get(id) !== key && pcOf(room.srv, id)) { told.set(id, key); watchTo(room.srv, id, m).catch(() => told.delete(id)); }
  }
}
const much = (m) => ({ s: m?.s === 2 ? 2 : m?.s === 1 ? 1 : 0, c: Number.isFinite(m?.c) ? Math.max(0, Math.min(4320, m.c)) : 0 });
onWatch((srv, peer, m) => {
  if (m === null) { asks.delete(srv + peer); told.delete(peer); } else asks.set(srv + peer, { ...much(m), h: Number.isFinite(m?.h) && m.h >= 144 ? Math.min(4320, m.h) : 0, x: m?.x === 1, a: m?.a === true, f: m?.f === 1, p: m?.p === 1, far: m?.far && typeof m.far === 'object' ? Object.entries(m.far).slice(0, 20).map(([id, x]) => [id, much(x)]) : [] });
  if (Array.isArray(m?.no)) for (const id of m.no.slice(0, 20)) { const r = routes.get(id); if (r?.by === peer) { r.no.set(peer, performance.now()); r.by = null; } }
  if (room?.srv === srv) { ask(); feed(); count(); tell(); }
});

/* ---- pictures through a friend ----
   Two people without a direct line see each other's screen and camera through somebody in the call who reaches both. That friend gets
   the picture like any viewer and sends it on, smaller, because it costs their upload and graphics card. See core/bridge.js for voices. */
const routes = new Map(), wraps = new Map(), AGAIN = 30_000, SLOW = 12_000, MOST = 3;
/** Friends who can and want to pass on this person's pictures. */
const ways = (p) => (p.ways ?? []).filter((id) => asks.get(room?.srv + id)?.p);
export const reach = (p) => !p.far || ways(p).length > 0;
/** Who passes it on to here. Somebody who is busy or does not manage it is left out for a while. */
function route(p, m) {
  if (!m.s && !m.c) { routes.delete(p.fid); return null; } const t = performance.now(), r = routes.get(p.fid) ?? { by: null, at: 0, no: new Map() }; routes.set(p.fid, r);
  const has = (kind) => remote.get(`far ${kind}${room.srv}${p.fid} ${r.by}`)?.getVideoTracks().length; if (r.by && ((!m.s || has('screen')) && (!m.c || has('cam')))) r.at = t; else if (r.by && t - r.at > SLOW) { r.no.set(r.by, t); r.by = null; }
  const l = ways(p).filter((id) => !(t - r.no.get(id) < AGAIN)); if (!l.includes(r.by)) { r.by = l[0] ?? null; r.at = t; } return r.by;
}
/** What this PC passes on, and what is too much for it. */
function grants() {
  const take = [], no = new Map(); if (!room) return { take, no }; const direct = new Map(others().filter((p) => !p.far).flatMap((p) => p.ids.map((id) => [id, p])));
  for (const to of direct.keys()) for (const [from, x] of asks.get(room.srv + to)?.far ?? []) { const p = direct.get(from); if (!p || from === to) continue; for (const [k, kind, on] of [['s', 'screen', p.s], ['c', 'cam', p.c]]) if (x[k] && on) { if (set.pass && take.length < MOST) take.push({ to, from, kind, [k]: x[k] }); else if (!no.get(to)?.includes(from)) no.set(to, [...(no.get(to) ?? []), from]); } }
  return { take, no };
}
function pass() {
  const { take } = grants(), used = new Set(), list = [];
  for (const x of take) {
    const s = remote.get(x.kind + room.srv + x.from), v = s?.getVideoTracks()[0]; if (!v) continue; const k = x.kind + x.from, snd = s.getAudioTracks()[0], key = [v.id, snd?.id]; let w = wraps.get(k);
    if (!w || w.key.join() !== key.join() || w.ctx !== voice.mixing()) { w?.stop(); const t = snd ? voice.tap(s) : null; w = { key, ctx: voice.mixing(), stream: new MediaStream([v, ...(t ? [t.track] : [])]), stop: () => t?.stop() }; wraps.set(k, w); }
    used.add(k); list.push({ ...x, stream: w.stream });
  }
  if (room) passPictures(room.srv, list); for (const [k, w] of wraps) if (!used.has(k)) { w.stop(); wraps.delete(k); }
  for (const x of list) for (const snd of pcOf(room.srv, x.to)?.getSenders() ?? []) if (snd.track && x.stream.getTracks().includes(snd.track)) adjust(snd, (e, p) => {
    if (snd.track.kind === 'audio') { e.active = x.s > 0; e.maxBitrate = 128000; return; }
    const q = x.kind === 'screen' ? STEPS.find((s) => s.h === 720 && s.fps === 30) : camStep(Math.min(x.c, 540)), src = snd.track.getSettings().height || (x.kind === 'screen' ? others().find((o) => o.ids.includes(x.from))?.s?.[0] : 0) || q.h;
    e.active = x.kind === 'screen' ? x.s === 2 : true; e.maxBitrate = q.max; e.maxFramerate = q.fps; e.scaleResolutionDownBy = Math.max(1, src / q.h); p.degradationPreference = 'maintain-framerate'; const codec = pickCodec(p.codecs ?? [], asks.get(room.srv + x.to)?.a, asks.get(room.srv + x.to)?.x); if (codec) e.codec = codec;
  });
}
onShown((srv, by, kind, of, s) => { if (kind) remote.set(`far ${kind}${srv}${of} ${by}`, s); else for (const k of [...remote.keys()]) if (k.startsWith('far ') && k.includes(srv) && k.endsWith(' ' + by)) remote.delete(k); voice.relink(); tell(); });
onSettled(() => room && feed());
// A window in the taskbar shows nothing, so nothing is sent to it.
host.onFront((on) => { front = on; ask(); });
onStream('screen', (srv, peer, s) => { s ? remote.set('screen' + srv + peer, s) : remote.delete('screen' + srv + peer); voice.relink(); tell(); });
onStream('cam', (srv, peer, s) => { s ? remote.set('cam' + srv + peer, s) : remote.delete('cam' + srv + peer); tell(); });

/* ---- sending ---- */
const wish = (id) => asks.get(room.srv + id) ?? { s: 0, c: 0, a: false };
/** A stream is added once somebody wants it, and then only paused and resumed, which is instant. */
function feed() {
  if (!room) return; const ids = others().flatMap((p) => p.ids);
  for (const [kind, own, want] of [['screen', now.screen, 's'], ['cam', now.cam, 'c']]) {
    for (const id of ids) if (own && wish(id)[want]) own.to.add(id);
    sendTo(kind, room.srv, own ? ids.filter((id) => own.to.has(id)) : [], own?.stream ?? null);
  }
  for (const id of ids) tune(id); pass();
}
const line = (id) => { let l = lines.get(id); if (!l) lines.set(id, l = { at: 0, since: performance.now(), bad: 0, good: 0, pause: 6, up: 0, last: {} }); return l; };
const adjust = (snd, f) => { const p = snd.getParameters(), e = p.encodings?.[0]; if (!e || !p.codecs?.length) return; const was = JSON.stringify([e, p.degradationPreference]); e.priority = e.networkPriority = 'low'; f(e, p); if (JSON.stringify([e, p.degradationPreference]) !== was) snd.setParameters(p).catch((x) => { if (x.name !== 'InvalidStateError') console.warn('quality', x.message); }); };
/** The step that is sent now. A friend who only passes the picture on needs no more than they send. */
const at = (id, list) => { const w = wish(id), up = (f) => { const i = list.findIndex(f); return i < 0 ? list.length - 1 : i; }; return Math.max(line(id).at, w.f ? up((s) => s.h <= 720 && s.fps <= 30) : 0, w.h ? up((s) => s.h <= w.h) : 0); };
let banned = false; // AV1 turned out to be too much for this PC
function tune(id) {
  const pc = pcOf(room.srv, id); if (!pc) return; const w = wish(id);
  for (const snd of pc.getSenders()) {
    const t = snd.track, scr = t && now.screen?.stream.getTracks().includes(t), cam = t && now.cam?.stream.getTracks().includes(t); if (!scr && !cam) continue;
    const p = snd.getParameters(), e = p.encodings?.[0]; if (!e || !p.codecs?.length) continue; // not agreed yet
    const was = JSON.stringify([e, p.degradationPreference]);
    e.priority = e.networkPriority = 'low';
    if (t.kind === 'audio') { e.active = w.s > 0; e.maxBitrate = 160000; } else {
      const src = t.getSettings().height || (scr ? now.screen.h : set.camH), q = scr ? ((l) => l[at(id, l)])(steps(now.screen.h, now.screen.fps)) : camStep(w.c);
      e.active = scr ? w.s === 2 : w.c > 0; e.maxBitrate = q.max; e.maxFramerate = q.fps; e.scaleResolutionDownBy = Math.max(1, src / q.h); p.degradationPreference = 'maintain-framerate';
      const codec = pickCodec(p.codecs ?? [], w.a, w.x); if (codec) e.codec = codec;
    }
    if (JSON.stringify([e, p.degradationPreference]) !== was) snd.setParameters(p).catch((x) => { if (x.name !== 'InvalidStateError') console.warn('quality', x.message); });
  }
}
/** AV1 when this PC makes it on the graphics card and the viewer can show it that way too. Otherwise H.264, which every graphics card knows. */
function pickCodec(l, shows, noH264) {
  // A viewer that cannot show H.264 gets AV1 when this PC makes it on the graphics card (the viewer decodes it without one), else VP8.
  const a = av1.make && (shows || noH264) && !banned && l.find((c) => c.mimeType === 'video/AV1'), h = noH264 ? l.filter((c) => c.mimeType === 'video/VP8') : l.filter((c) => c.mimeType === 'video/H264' && /packetization-mode=1/.test(c.sdpFmtpLine)), x = a || h.find((c) => /profile-level-id=64/.test(c.sdpFmtpLine)) || h[0];
  return x ? { mimeType: x.mimeType, clockRate: x.clockRate, ...(x.sdpFmtpLine ? { sdpFmtpLine: x.sdpFmtpLine } : {}) } : null;
}

/** Makes the encoder start over, at the size it has now. */
async function again(pc, track, id) {
  const snd = pc.getSenders().find((x) => x.track?.id === track), p = snd?.getParameters(); if (!p?.encodings?.[0]?.active) return;
  p.encodings[0].active = false; await snd.setParameters(p).catch(() => {}); if (room) tune(id);
}

/* ---- the watchful part: lower when a friend's line or this PC cannot keep up, higher again when it can ---- */
async function watchLines() {
  if (!room) return; ask(); feed(); count(); const slow = [];
  if (now.screen) for (const p of others()) for (const id of p.ids) {
    const pc = pcOf(room.srv, id), l = line(id); if (!pc || wish(id).s !== 2) { l.last = {}; l.since = performance.now(); continue; }
    const st = [...(await pc.getStats()).values()], own = new Set(now.screen?.stream.getVideoTracks().map((t) => t.id)), src = st.find((x) => x.type === 'media-source' && own.has(x.trackIdentifier)), out = src && st.find((x) => x.type === 'outbound-rtp' && x.mediaSourceId === src.id), pair = st.find((x) => x.type === 'candidate-pair' && x.nominated && x.availableOutgoingBitrate);
    if (!out || !now.screen) continue;
    const list = steps(now.screen.h, now.screen.fps), q = list[at(id, list)], frames = out.framesEncoded - (l.last.n ?? out.framesEncoded), ms = frames > 0 ? (out.totalEncodeTime - l.last.t) * 1000 / frames : 0; l.last = { n: out.framesEncoded, t: out.totalEncodeTime };
    l.room = pair?.availableOutgoingBitrate ?? 0; l.why = out.qualityLimitationReason; l.codec = st.find((x) => x.id === out.codecId)?.mimeType; l.ms = ms;
    // When a picture grows while it runs, Chromium goes from the graphics card to the processor and stays there. A short off and on brings the card back.
    l.soft = out.powerEfficientEncoder === false && (l.codec !== 'video/AV1' || av1.make) ? (l.soft ?? 0) + 1 : 0; if (out.powerEfficientEncoder) l.tries = 0;
    if (l.soft >= 2 && (l.tries ?? 0) < 3) { l.soft = 0; l.tries = (l.tries ?? 0) + 1; await again(pc, src.trackIdentifier, id); if (!now.screen || !room) return; }
    const busy = ms > 850 / q.fps || l.why === 'cpu', thin = l.why === 'bandwidth' && l.room < q.min; if (performance.now() - l.since < 5000) { if (l.at) slow.push(p.name); continue; }
    l.bad = busy || thin ? l.bad + 1 : 0; // The limit of a step itself also counts as 'bandwidth', so only the measured room says when there is space for more.
    l.good = !busy && l.at && l.room > Math.max(q.max * 0.8, list[l.at - 1].min * 1.2) ? l.good + 1 : 0;
    if (l.bad >= 3) {
      l.bad = l.good = 0; l.since = performance.now();
      if (busy && l.codec === 'video/AV1' && !banned) { banned = true; feed(); }
      else if (l.at < list.length - 1) { if (performance.now() - l.up < 20000) l.pause = Math.min(60, l.pause * 2); l.at = busy ? l.at + 1 : Math.max(l.at + 1, step(list, l.room)); tune(id); }
    } else if (l.at && l.good >= l.pause) { l.at--; l.good = 0; l.up = l.since = performance.now(); tune(id); }
    if (l.at) slow.push(p.name);
  }
  if (slow.join() !== now.slow.join()) { now.slow = slow; } tell();
}

/* ---- starting and stopping ---- */
const tellRoom = () => call('videoState', now.screen ? [now.screen.h, now.screen.fps] : null, !!now.cam, !!now.dark.pic);
/** Why the own stream is black or silent. */
export const darkWhy = () => { const { pic, snd } = now.dark; return !now.screen ? '' : pic ? `${pic} is open, so viewers see a black screen${now.screen.sound ? ' and hear no computer sound' : ''}. Streaming services cannot be shared. YouTube, Twitch, Bilibili and other free sites can.` : snd && now.screen.sound && !now.screen.quiet ? `Your computer sound is off for viewers while ${snd} is open.` : ''; };
/* Streaming services: a track that is off sends black, or silence. See main/protect.js. */
const shade = () => { const s = now.screen; if (s) for (const t of s.stream.getTracks()) t.enabled = t.kind === 'video' ? !now.dark.pic : !s.quiet && !now.dark.snd; };
const protect = async (id) => { const d = await call('protect', id); now.dark = d; };
const open = () => { now.dark = { pic: '', snd: '' }; call('protect', null).catch(() => {}); };
host.onProtect((d) => { if (!now.screen) return; const was = now.dark.pic; now.dark = d; shade(); tell(); if (!was !== !d.pic && now.screen.told) tellRoom().catch(() => {}); });
export const sources = () => call('sources');
const size = (h, fps) => ({ width: { max: Math.round(h * 32 / 9) }, height: { max: h }, frameRate: { ideal: fps, max: fps } });
/** Linux: the sound of the other programs comes from an extra source, see main/linuxsound.js. */
const heard = new Set();
async function otherSound() {
  if (!await call('shareSound', true)) return null;
  for (let i = 0; i < 40; i++) {
    const d = (await navigator.mediaDevices.enumerateDevices()).find((x) => x.kind === 'audioinput' && x.label.includes(OWN_SOUND)); if (!d) { await new Promise((r) => setTimeout(r, 100)); continue; }
    const t = (await navigator.mediaDevices.getUserMedia({ audio: { deviceId: { exact: d.deviceId }, echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 2 } })).getAudioTracks()[0]; heard.add(t); return t;
  }
  if (!heard.size) call('shareSound', false).catch(() => {}); return null;
}
async function grab(source, h, fps, sound, quiet) {
  const extra = LINUX && sound; if (extra) sound = false;
  await call('pickSource', source.id, sound);
  // Black and silent until it is known what it shows.
  try { const x = await navigator.mediaDevices.getDisplayMedia({ video: size(h, fps), audio: sound ? { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 2 } : false }); if (extra) { const t = await otherSound().catch((e) => { console.warn('sound', e.message); return null; }); if (t) x.addTrack(t); else if (!quiet) say('The picture is shared without the computer sound. It needs PipeWire with its tools (pipewire-utils or pipewire-bin).'); } for (const t of x.getTracks()) t.enabled = false; return x; } catch (e) { console.warn('screen', e.name, e.message); if (!quiet) say(/audio/i.test(e.message) ? 'The computer sound could not be captured. Try again without it.' : source.portal ? 'Nothing was shared. Choose a screen or window when Linux asks.' : 'This screen or window could not be shared. Try another one.'); return null; }
}
export async function share(source, { h, fps, sound }) {
  say(''); await ready; const r0 = room; if (!r0) return; const stream = await grab(source, h, fps, sound); if (!stream) return;
  if (room?.srv !== r0.srv || room.ch !== r0.ch) return end(stream);
  stop('screen', true); await protect(source.id); if (room?.srv !== r0.srv || room.ch !== r0.ch) { open(); return end(stream); } const v = stream.getVideoTracks()[0]; v.contentHint = 'motion'; if (stream.getAudioTracks()[0]) stream.getAudioTracks()[0].contentHint = 'music';
  banned = false; lines.clear(); now.screen = { stream, h, fps, sound: !!stream.getAudioTracks().length, source, name: source.name, to: new Set() }; v.onended = () => now.screen?.stream === stream && stop('screen'); shade();
  try { await tellRoom(); } catch (e) { stop('screen', true); return say(e.message); }
  if (now.screen?.stream === stream) now.screen.told = true; tick(); feed(); tell(); guard();
}
/** Looks after the own stream as long as it runs, see frozen.js. */
const pause = (ms) => new Promise((r) => setTimeout(r, ms)), small = new OffscreenCanvas(320, 180).getContext('2d', { willReadFrequently: true });
async function frame(track) {
  if (track?.readyState !== 'live') return null; const r = new MediaStreamTrackProcessor({ track, maxBufferSize: 1 }).readable.getReader();
  try { const x = await Promise.race([r.read(), pause(700)]); if (!x?.value) return null; small.drawImage(x.value, 0, 0, 320, 180); x.value.close(); return small.getImageData(0, 0, 320, 180).data; } finally { r.cancel().catch(() => {}); }
}
async function guard() {
  const s = now.screen; if (!s || s.guarded) return; s.guarded = true;
  const f = new Frozen({ frame: () => frame(now.screen === s ? s.stream.getVideoTracks()[0] : null), source: () => call('glance', s.source.id), repair: async () => { if (now.screen !== s) return; console.warn('the capture stood still and starts again'); s.repaired = (s.repaired ?? 0) + 1; await change(null, false, true); } });
  for (let ms = 2000; now.screen === s;) { await pause(ms); if (now.dark.pic) { f.sent = null; f.fresh(); ms = 2000; } else if (now.screen === s) ms = await f.step().catch((e) => { console.warn('guard', e.message); return 5000; }); }
}
/** Another screen or window while sharing. The stream and its sound go on, so everyone who watches keeps watching. Sound that was not there from the start needs a new stream, which is a short gap. */
export async function change(source, sound = false, quiet = false) {
  const s = now.screen; if (!s) return; source ??= s.source; const o = { h: s.h, fps: s.fps, sound: sound || s.sound };
  if (sound && !s.sound) return share(source, o);
  if (!quiet) say(''); const fresh = await grab(source, s.h, s.fps, false, quiet); if (!fresh) return; if (now.screen !== s) return end(fresh); const dark = now.dark.pic; await protect(source.id); if (now.screen !== s) { if (!now.screen) open(); return end(fresh); }
  const was = s.stream.getVideoTracks()[0], v = fresh.getVideoTracks()[0]; v.contentHint = 'motion'; was.onended = null; v.onended = () => now.screen === s && stop('screen');
  s.stream.addTrack(v); s.stream.removeTrack(was); Object.assign(s, { source, name: source.name }); shade(); was.enabled = false; banned = false; lines.clear(); if (!dark !== !now.dark.pic) tellRoom().catch(() => {});
  try { await swapTrack('screen', was, v); } catch (e) { console.warn('switch', e.message); was.stop(); return now.screen === s ? share(source, o) : undefined; }
  was.stop(); if (now.screen !== s) return; feed(); tell();
}
/** The computer sound of the own stream, for everyone who watches. */
export function hush(off) { const s = now.screen; if (!s) return; s.quiet = off; shade(); tell(); }
/** Another size or frame rate, without stopping. */
export async function quality(o) {
  const s = now.screen; if (!s) return; Object.assign(s, o); lines.clear(); await s.stream.getVideoTracks()[0].applyConstraints(size(s.h, s.fps)).catch((e) => console.warn('size', e.message)); feed(); tell(); await tellRoom().catch(() => {});
}
export async function camera(on = !now.cam) {
  say(''); if (!on) return stop('cam'); await ready; const r0 = room; let stream;
  try { stream = await openCam(); } catch (e) { console.warn('camera', e.name, e.message); return say(camWhy(e)); }
  if (!r0 || room?.srv !== r0.srv || room.ch !== r0.ch) return end(stream);
  stop('cam', true); const v = stream.getVideoTracks()[0]; now.cam = { stream, to: new Set() }; v.onended = () => now.cam?.stream === stream && stop('cam');
  try { await tellRoom(); } catch (e) { stop('cam', true); return say(e.message); }
  if (now.cam?.stream === stream) now.cam.told = true; tick(); feed(); tell();
}
/** The chosen camera. When it is gone, any other one. */
export const openCam = () => { const f = (id) => navigator.mediaDevices.getUserMedia({ video: { ...(id ? { deviceId: { exact: id } } : {}), width: { ideal: Math.round(set.camH * 16 / 9) }, height: { ideal: set.camH }, frameRate: { ideal: 30, max: 60 } } }); return f(set.cam).catch((e) => { if (!set.cam || !['OverconstrainedError', 'NotFoundError'].includes(e.name)) throw e; return f(''); }); };
export const camWhy = (e) => ({ NotFoundError: 'No camera was found.', NotAllowedError: LINUX ? 'Linux does not let Yapyard use the camera.' : 'Windows does not let Yapyard use the camera. Open Windows Settings, Privacy and security, Camera, and allow desktop apps.', NotReadableError: 'Another program is using the camera.' })[e.name] ?? 'The camera could not be opened.';
/** After a change in the settings. */
export const recam = () => { if (now.cam) camera(true); };
const end = (s) => s.getTracks().forEach((t) => { t.onended = null; t.stop(); if (heard.delete(t) && !heard.size) call('shareSound', false).catch(() => {}); });
export function stop(what, quiet) {
  const x = now[what]; if (!x) return; now[what] = null; if (room) sendTo(what, room.srv, [], null); end(x.stream); if (what === 'screen') { now.slow = []; lines.clear(); open(); }
  if (!quiet && room) tellRoom().catch(() => {}); tick(); tell();
}
const tick = () => { const on = !!room; if (on && !timer) timer = setInterval(watchLines, 1000); else if (!on && timer) { clearInterval(timer); timer = null; } };

/** Follows the call. */
voice.hooks.sync = (v) => {
  const was = room; room = v; const same = was && v && was.srv === v.srv && was.ch === v.ch;
  if (!same) { for (const k of ['screen', 'cam']) if (now[k]) { const x = now[k]; now[k] = null; if (k === 'screen') open(); if (was) sendTo(k, was.srv, [], null); end(x.stream); } if (was) passPictures(was.srv, []); for (const w of wraps.values()) w.stop(); wraps.clear(); routes.clear(); told.clear(); lines.clear(); for (const [k, x] of asks) asks.set(k, { s: 0, c: 0, a: x.a, p: x.p, far: [] }); now.picks.clear(); posted = heads = ''; now.slow = []; now.problem = ''; }
  // A stream that ended is not watched any more. The next one of the same person waits for a click again.
  // Somebody who comes back hears again what is wanted here.
  if (room) { const here = new Set(others().flatMap((p) => p.ids)); for (const id of told.keys()) if (!here.has(id)) told.delete(id); for (const p of others()) if (!p.s) now.picks.delete(p.pub); if (soon) setTimeout(wished); post(); const me = mine(); if (now.screen?.told && me && !me.s) { stop('screen', true); now.problem = 'Your roles no longer allow sharing here.'; } if (now.cam?.told && me && !me.c) { stop('cam', true); now.problem = 'Your roles no longer allow sharing here.'; } ask(); feed(); count(); }
  tick(); tell();
};
/** The sound of every watched stream joins the mix of voices. */
voice.hooks.more = () => room ? watched().flatMap((w) => { const s = got('screen', w).find((x) => x?.getAudioTracks().length); return s ? [{ key: 'screen' + w.pub, stream: s, vol: voice.set.vol['s:' + w.pub] ?? 1 }] : []; }) : [];
/** For the tests. */
window.video = { limit, showsH264, swapTrack, now, set, remote, lines, share, change, camera, quality, hush, watch, unwatch, viewers, stop, helping, routes, wraps, grants, steps, STEPS, CAM, av1: () => av1, asks, async stats() { const o = []; for (const p of others()) for (const id of p.ids) for (const x of (await pcOf(room.srv, id)?.getStats())?.values() ?? []) if (/bound-rtp/.test(x.type) && x.type[0] !== 'r' && x.kind === 'video') o.push({ name: p.name, type: x.type, w: x.frameWidth, h: x.frameHeight, fps: x.framesPerSecond, bytes: x.bytesSent ?? x.bytesReceived, frames: x.framesDecoded ?? x.framesEncoded, lost: x.packetsLost, dropped: x.framesDropped, freezes: x.freezeCount, why: x.qualityLimitationReason, jitter: x.jitterBufferDelay / x.jitterBufferEmittedCount }); return o; } };
