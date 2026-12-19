// Screen sharing and cameras. Every viewer gets their own stream, straight from the person who shares.
// Viewers say what they look at, so nothing is sent that nobody sees.
import { call, host } from './base.jsx';
import { onSettled, onStream, onWatch, pcOf, sendTo, watchTo } from './transport.js';
import * as voice from './voice.js';
import { CAM, STEPS, camStep, step, steps } from './steps.js';

const read = () => { try { return JSON.parse(localStorage.video ?? '{}'); } catch { return {}; } };
export const set = { h: 1080, fps: 60, sound: true, cam: '', camH: 720, ...read() };
export const keep = (o) => { Object.assign(set, o); localStorage.video = JSON.stringify(set); tell(); };
const subs = new Set(), tell = () => { for (const f of subs) f(); };
export const onVideo = (f) => { subs.add(f); return () => subs.delete(f); };

/** What the screens show. `screen` and `cam` are this PC's own, `picks` is whose streams this person chose to watch. Nothing starts by itself. */
export const now = { screen: null, cam: null, picks: new Set(), problem: '', slow: [] };
let room = null, seen = false, front = true, height = 0, timer = null, av1 = { make: false, show: false };
const remote = new Map(), asks = new Map(), told = new Map(), lines = new Map();
const say = (what) => { now.problem = what; tell(); };
const able = async (f, type) => { try { const r = await navigator.mediaCapabilities[f]({ type: 'webrtc', video: { contentType: type, width: 1920, height: 1080, bitrate: 8e6, framerate: 60 } }); return r.supported && r.powerEfficient; } catch { return false; } };
const ready = Promise.all([able('encodingInfo', 'video/AV1'), able('decodingInfo', 'video/AV1')]).then(([make, show]) => { av1 = { make, show }; });

const others = () => room?.people.filter((p) => !p.me) ?? [], mine = () => room?.people.find((p) => p.me);
/** The people whose streams are on show. */
export const watched = () => others().filter((p) => p.s && now.picks.has(p.pub));
/** Who watches the stream of this person. */
export const viewers = (pub) => room?.people.filter((p) => p.pub !== pub && p.w.includes(pub)) ?? [];
export const screenOf = (p) => p.ids.map((id) => remote.get('screen' + room?.srv + id)).find((s) => s?.getVideoTracks().length) ?? null;
export const camOf = (p) => p.me ? now.cam?.stream ?? null : p.ids.map((id) => remote.get('cam' + room?.srv + id)).find((s) => s?.getVideoTracks().length) ?? null;
/** Watch a stream, alone or beside the others. */
export const watch = (pub, add) => { if (!add) now.picks.clear(); now.picks.add(pub); picked(); };
export const unwatch = (pub) => { now.picks.delete(pub); picked(); };
const picked = () => { ask(); post(); voice.relink(); tell(); };
let posted = '';
function post() { const l = watched().map((p) => p.pub).sort(), key = l.join(); if (room && key !== posted) { posted = key; call('watching', l).catch(() => { posted = '?'; }); } }
/** The call is on screen or not. The height of the small pictures decides how large cameras are sent. */
export const looking = (on, h = 0) => { seen = on; height = Math.round(h * devicePixelRatio); ask(); };

/* ---- telling others what is looked at here ---- */
function ask() {
  if (!room) return; const w = new Set(watched());
  for (const p of others()) for (const id of p.ids) {
    // 2: picture and sound, 1: sound only, because the chat is open
    const m = { s: w.has(p) ? (seen && front ? 2 : 1) : 0, c: seen && front && p.c ? Math.max(1, height) : 0, a: av1.show }, key = JSON.stringify(m);
    if (told.get(id) !== key && pcOf(room.srv, id)) { told.set(id, key); watchTo(room.srv, id, m).catch(() => told.delete(id)); }
  }
}
onWatch((srv, peer, m) => { if (m === null) { asks.delete(srv + peer); told.delete(peer); } else asks.set(srv + peer, { s: m?.s === 2 ? 2 : m?.s === 1 ? 1 : 0, c: Number.isFinite(m?.c) ? Math.max(0, Math.min(4320, m.c)) : 0, a: m?.a === true }); if (room?.srv === srv) feed(); });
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
  for (const id of ids) tune(id);
}
const line = (id) => { let l = lines.get(id); if (!l) lines.set(id, l = { at: 0, since: performance.now(), bad: 0, good: 0, pause: 6, up: 0, last: {} }); return l; };
let banned = false; // AV1 turned out to be too much for this PC
function tune(id) {
  const pc = pcOf(room.srv, id); if (!pc) return; const w = wish(id);
  for (const snd of pc.getSenders()) {
    const t = snd.track, scr = t && now.screen?.stream.getTracks().includes(t), cam = t && now.cam?.stream.getTracks().includes(t); if (!scr && !cam) continue;
    const p = snd.getParameters(), e = p.encodings?.[0]; if (!e || !p.codecs?.length) continue; // not agreed yet
    const was = JSON.stringify([e, p.degradationPreference]);
    e.priority = e.networkPriority = 'low';
    if (t.kind === 'audio') { e.active = w.s > 0; e.maxBitrate = 160000; } else {
      const src = t.getSettings().height || (scr ? now.screen.h : set.camH), q = scr ? steps(now.screen.h, now.screen.fps)[line(id).at] : camStep(w.c);
      e.active = scr ? w.s === 2 : w.c > 0; e.maxBitrate = q.max; e.maxFramerate = q.fps; e.scaleResolutionDownBy = Math.max(1, src / q.h); p.degradationPreference = 'maintain-framerate';
      const codec = pickCodec(p.codecs ?? [], w.a); if (codec) e.codec = codec;
    }
    if (JSON.stringify([e, p.degradationPreference]) !== was) snd.setParameters(p).catch((x) => { if (x.name !== 'InvalidStateError') console.warn('quality', x.message); });
  }
}
/** AV1 when this PC makes it on the graphics card and the viewer can show it that way too. Otherwise H.264, which every graphics card knows. */
function pickCodec(l, shows) {
  const a = av1.make && shows && !banned && l.find((c) => c.mimeType === 'video/AV1'), h = l.filter((c) => c.mimeType === 'video/H264' && /packetization-mode=1/.test(c.sdpFmtpLine)), x = a || h.find((c) => /profile-level-id=64/.test(c.sdpFmtpLine)) || h[0];
  return x ? { mimeType: x.mimeType, clockRate: x.clockRate, ...(x.sdpFmtpLine ? { sdpFmtpLine: x.sdpFmtpLine } : {}) } : null;
}

/** Makes the encoder start over, at the size it has now. */
async function again(pc, track, id) {
  const snd = pc.getSenders().find((x) => x.track?.id === track), p = snd?.getParameters(); if (!p?.encodings?.[0]?.active) return;
  p.encodings[0].active = false; await snd.setParameters(p).catch(() => {}); if (room) tune(id);
}

/* ---- the watchful part: lower when a friend's line or this PC cannot keep up, higher again when it can ---- */
async function watchLines() {
  if (!room) return; ask(); feed(); const slow = [];
  if (now.screen) for (const p of others()) for (const id of p.ids) {
    const pc = pcOf(room.srv, id), l = line(id); if (!pc || wish(id).s !== 2) { l.last = {}; l.since = performance.now(); continue; }
    const st = [...(await pc.getStats()).values()], own = new Set(now.screen?.stream.getVideoTracks().map((t) => t.id)), src = st.find((x) => x.type === 'media-source' && own.has(x.trackIdentifier)), out = src && st.find((x) => x.type === 'outbound-rtp' && x.mediaSourceId === src.id), pair = st.find((x) => x.type === 'candidate-pair' && x.nominated && x.availableOutgoingBitrate);
    if (!out || !now.screen) continue;
    const list = steps(now.screen.h, now.screen.fps), q = list[l.at], frames = out.framesEncoded - (l.last.n ?? out.framesEncoded), ms = frames > 0 ? (out.totalEncodeTime - l.last.t) * 1000 / frames : 0; l.last = { n: out.framesEncoded, t: out.totalEncodeTime };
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
const tellRoom = () => call('videoState', now.screen ? [now.screen.h, now.screen.fps] : null, !!now.cam);
export const sources = () => call('sources');
const size = (h, fps) => ({ width: { max: Math.round(h * 32 / 9) }, height: { max: h }, frameRate: { ideal: fps, max: fps } });
export async function share(source, { h, fps, sound }) {
  say(''); await ready; await call('pickSource', source.id, sound); const r0 = room; if (!r0) return;
  let stream; try { stream = await navigator.mediaDevices.getDisplayMedia({ video: size(h, fps), audio: sound ? { echoCancellation: false, noiseSuppression: false, autoGainControl: false, channelCount: 2 } : false }); } catch (e) { console.warn('screen', e.name, e.message); return say(/audio/i.test(e.message) ? 'The computer sound could not be captured. Try again without it.' : 'This screen or window could not be shared. Try another one.'); }
  if (room?.srv !== r0.srv || room.ch !== r0.ch) return end(stream);
  stop('screen', true); const v = stream.getVideoTracks()[0]; v.contentHint = 'motion'; if (stream.getAudioTracks()[0]) stream.getAudioTracks()[0].contentHint = 'music';
  banned = false; lines.clear(); now.screen = { stream, h, fps, sound: !!stream.getAudioTracks().length, name: source.name, to: new Set() }; v.onended = () => now.screen?.stream === stream && stop('screen');
  try { await tellRoom(); } catch (e) { stop('screen', true); return say(e.message); }
  if (now.screen?.stream === stream) now.screen.told = true; tick(); feed(); tell();
}
/** The computer sound of the own stream, for everyone who watches. */
export function hush(off) { const s = now.screen; if (!s) return; s.quiet = off; for (const t of s.stream.getAudioTracks()) t.enabled = !off; tell(); }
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
export const camWhy = (e) => ({ NotFoundError: 'No camera was found.', NotAllowedError: 'Windows does not let Yapyard use the camera. Open Windows Settings, Privacy and security, Camera, and allow desktop apps.', NotReadableError: 'Another program is using the camera.' })[e.name] ?? 'The camera could not be opened.';
/** After a change in the settings. */
export const recam = () => { if (now.cam) camera(true); };
const end = (s) => s.getTracks().forEach((t) => { t.onended = null; t.stop(); });
export function stop(what, quiet) {
  const x = now[what]; if (!x) return; now[what] = null; if (room) sendTo(what, room.srv, [], null); end(x.stream); if (what === 'screen') { now.slow = []; lines.clear(); }
  if (!quiet && room) tellRoom().catch(() => {}); tick(); tell();
}
const tick = () => { const on = !!room; if (on && !timer) timer = setInterval(watchLines, 1000); else if (!on && timer) { clearInterval(timer); timer = null; } };

/** Follows the call. */
voice.hooks.sync = (v) => {
  const was = room; room = v; const same = was && v && was.srv === v.srv && was.ch === v.ch;
  if (!same) { for (const k of ['screen', 'cam']) if (now[k]) { const x = now[k]; now[k] = null; if (was) sendTo(k, was.srv, [], null); end(x.stream); } told.clear(); lines.clear(); asks.clear(); now.picks.clear(); posted = ''; now.slow = []; now.problem = ''; }
  // A stream that ended is not watched any more. The next one of the same person waits for a click again.
  if (room) { for (const p of others()) if (!p.s) now.picks.delete(p.pub); post(); const me = mine(); if (now.screen?.told && me && !me.s) { stop('screen', true); now.problem = 'Your roles no longer allow sharing here.'; } if (now.cam?.told && me && !me.c) { stop('cam', true); now.problem = 'Your roles no longer allow sharing here.'; } ask(); feed(); }
  tick(); tell();
};
/** The sound of every watched stream joins the mix of voices. */
voice.hooks.more = () => room ? watched().flatMap((w) => { const s = w.ids.map((id) => remote.get('screen' + room.srv + id)).find((x) => x?.getAudioTracks().length); return s ? [{ key: 'screen' + w.pub, stream: s, vol: voice.set.vol['s:' + w.pub] ?? 1 }] : []; }) : [];
/** For the tests. */
window.video = { now, set, remote, lines, share, camera, quality, hush, watch, unwatch, viewers, stop, steps, STEPS, CAM, av1: () => av1, asks, async stats() { const o = []; for (const p of others()) for (const id of p.ids) for (const x of (await pcOf(room.srv, id)?.getStats())?.values() ?? []) if (/bound-rtp/.test(x.type) && x.type[0] !== 'r' && x.kind === 'video') o.push({ name: p.name, type: x.type, w: x.frameWidth, h: x.frameHeight, fps: x.framesPerSecond, bytes: x.bytesSent ?? x.bytesReceived, frames: x.framesDecoded ?? x.framesEncoded, lost: x.packetsLost, dropped: x.framesDropped, freezes: x.freezeCount, why: x.qualityLimitationReason, jitter: x.jitterBufferDelay / x.jitterBufferEmittedCount }); return o; } };
