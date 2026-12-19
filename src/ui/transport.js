// The pipe to other people. Public Nostr relays only help two copies find each other: what passes through them
// is encrypted with a password made from the server's secret meeting place. Everything after that goes directly, over WebRTC.
import { joinRoom, getRelaySockets } from 'trystero';

/** Voice is sent with a spare copy of each piece (RED), so one lost packet is not heard. */
class Pc extends RTCPeerConnection {
  constructor(...a) { super(...a); this.addEventListener('signalingstatechange', () => this.signalingState === 'stable' && settled?.()); }
  addTrack(track, ...streams) {
    const sender = super.addTrack(track, ...streams);
    if (track.kind === 'audio') try {
      const t = this.getTransceivers().find((x) => x.sender === sender), l = RTCRtpReceiver.getCapabilities('audio').codecs, red = l.filter((c) => c.mimeType === 'audio/red');
      t.setCodecPreferences([...red, ...l.filter((c) => !red.includes(c))]);
    } catch (e) { console.warn('codec', e.message); }
    else try {
      // AV1 first, then H.264. Which one is really used is decided per viewer in video.js. Nothing is sent before that.
      const t = this.getTransceivers().find((x) => x.sender === sender), l = RTCRtpReceiver.getCapabilities('video').codecs, first = ['video/AV1', 'video/H264'].flatMap((m) => l.filter((c) => c.mimeType === m));
      t.setCodecPreferences([...first, ...l.filter((c) => !first.includes(c))]); const p = sender.getParameters(); if (p.encodings?.[0]) { p.encodings[0].active = false; sender.setParameters(p).catch(() => {}); }
    } catch (e) { console.warn('codec', e.message); }
    return sender;
  }
}

export const codecs = (srv, peer) => (pcOf(srv, peer)?.remoteDescription?.sdp.match(/a=rtpmap:\d+ (red|opus)\S*|m=audio.*/g) ?? []).join(' | ');
const APP = 'ts-p2pchat-v1';
/** People who are online but cannot be reached: their network or this one blocks the direct path. Server -> (connection id -> when). */
const walls = new Map(), WALL = 150_000;
export const walled = (srv) => [...walls.get(srv)?.values() ?? []].filter((t) => Date.now() - t < WALL).length;
const host = window.host, rooms = new Map(), jobs = new Map();
let me;

const hex = async (text) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))].map((b) => b.toString(16).padStart(2, '0')).join('');
/** One thing at a time per server, so leaving and joining again never overlap. */
const queue = (srv, fn) => { const p = (jobs.get(srv) ?? Promise.resolve()).then(fn).catch((e) => console.error('room', e)); jobs.set(srv, p); return p; };

async function join({ srv, topic }) {
  if (rooms.has(srv)) return;
  const identity = { userId: me.uid, signPubJwk: me.jwk, sign: async (payload) => new Uint8Array(await host.sign(payload)) };
  const room = joinRoom({ appId: APP, password: await hex('password|' + topic), identity, rtcPolyfill: Pc, relayConfig: { warnOnRelayFailure: false } }, await hex('room|' + topic));
  const look = room.makeAction('w'), word = room.makeAction('s'), tune = room.makeAction('sd'), action = room.makeAction('m'), file = room.makeAction('f'), asked = new Set();
  rooms.set(srv, { room, look, word, tune, action, file, asked, topic });
  action.onMessage((m, { peerId }) => { if (m?.k === 'fx') asked.delete(peerId + m.r); host.net({ k: 'msg', srv, peer: peerId, m }); });
  look.onMessage((m, { peerId }) => asking?.(srv, peerId, m && typeof m === 'object' ? m : {}));
  word.onMessage((m, { peerId }) => ring?.(srv, peerId, m));
  // A sound comes in only when this PC asked for it.
  tune.onReceive(({ peerId, metadata, byteLength }) => byteLength <= 400_000 && typeof metadata?.id === 'string' && !!wants?.(peerId, metadata.id));
  tune.onMessage((d, { peerId, metadata }) => ring?.(srv, peerId, metadata.id, d instanceof Uint8Array ? d : new Uint8Array(d)));
  // Pieces of files come in only when this PC asked that person for them.
  file.onReceive(({ peerId, metadata, byteLength }) => byteLength <= 1 << 20 && asked.has(peerId + metadata?.r));
  file.onMessage((data, { peerId, metadata }) => { if (asked.delete(peerId + metadata?.r) && data?.byteLength != null) host.net({ k: 'data', srv, peer: peerId, r: metadata.r, data: data instanceof Uint8Array ? data : new Uint8Array(data) }); });
  room.onError((e) => { console.warn('connection', e.code, e.message); if (e.code === 'peer-connect-failed') { if (!walls.has(srv)) walls.set(srv, new Map()); walls.get(srv).set(e.peerId, Date.now()); } });
  room.onPeerStream((stream, { peerId, metadata }) => { const t = metadata?.t; if (t === 'voice') heard?.(srv, peerId, stream); else if (Object.hasOwn(seen, t ?? '')) { stream.addEventListener('removetrack', () => seen[t](srv, peerId, stream)); seen[t](srv, peerId, stream); } });
  room.onPeerLeave(({ peerId }) => { for (const l of [sends, ...Object.values(shows)]) l.delete(srv + peerId); heard?.(srv, peerId, null); for (const f of Object.values(seen)) f(srv, peerId, null); asking?.(srv, peerId, null); host.net({ k: 'leave', srv, peer: peerId }); });
  room.onPeerJoin(({ peerId, userId }) => { walls.delete(srv); host.net({ k: 'join', srv, peer: peerId, uid: userId }); });
}
async function leave(srv) {
  const r = rooms.get(srv); if (!r) return;
  rooms.delete(srv); walls.delete(srv);
  for (const p of Object.keys(r.room.getPeers())) host.net({ k: 'leave', srv, peer: p });
  await r.room.leave();
}

export function startNet(info) {
  me = info;
  host.onNet((o) => {
    if (o.k === 'join') queue(o.srv, () => join(o));
    else if (o.k === 'leave') queue(o.srv, () => leave(o.srv));
    else if (o.k === 'send') { const r = rooms.get(o.srv); if (o.m.k === 'fq') r?.asked.add(o.peer + o.m.r); r?.action.send(o.m, { target: o.peer }).catch(() => {}); }
    else if (o.k === 'data') Promise.resolve(rooms.get(o.srv)?.file.send(o.data, { target: o.peer, metadata: { r: o.r } })).catch(() => {}).finally(() => host.net({ k: 'sent', id: o.id }));
  });
}
/* ---- voice ---- */
let heard = null; const sends = new Map(); // server and person -> { srv, peer, stream, sender }
export const onVoice = (fn) => { heard = fn; };
/** Sends this PC's voice to exactly these people, and stops sending it to everyone else. */
export function voiceTo(srv, peers, stream, rate) {
  const want = new Set(stream ? peers.map((p) => srv + p) : []);
  for (const [k, s] of sends) if (!want.has(k) || s.stream !== stream) { sends.delete(k); try { rooms.get(s.srv)?.room.removeStream(s.stream, { target: s.peer }); } catch {} }
  const room = rooms.get(srv)?.room; if (!room || !stream) return; const there = room.getPeers();
  for (const peer of peers) if (there[peer] && !sends.has(srv + peer)) { const s = { srv, peer, stream }; sends.set(srv + peer, s); room.addStream(stream, { target: peer, metadata: { t: 'voice' } }).catch((e) => { console.warn('voice', e.message); if (sends.get(srv + peer) === s) sends.delete(srv + peer); }); }
  // The bit rate can only be set once the two sides have agreed on the sound.
  for (const s of sends.values()) { const snd = there[s.peer]?.connection?.getSenders().find((x) => x.track && s.stream.getTracks().includes(x.track)); if (!snd) continue; const p = snd.getParameters(), e = p.encodings?.[0]; if (e && e.maxBitrate !== rate) { Object.assign(e, { maxBitrate: rate, priority: 'high', networkPriority: 'high' }); snd.setParameters(p).catch(() => {}); } }
}
/* ---- soundboard ---- */
let ring = null, wants = null;
export const onSound = (fn, ask) => { ring = fn; wants = ask; };
export const soundTo = async (srv, peer, m) => rooms.get(srv)?.word.send(m, { target: peer });
export const bytesTo = async (srv, peer, bytes, id) => rooms.get(srv)?.tune.send(bytes, { target: peer, metadata: { id } });

/* ---- screens and cameras ---- */
const seen = {}, shows = { screen: new Map(), cam: new Map() }; let asking = null, settled = null;
export const onStream = (kind, fn) => { seen[kind] = fn; };
export const onWatch = (fn) => { asking = fn; };
/** Runs when two copies have agreed on what is sent. Only then can quality be set. */
export const onSettled = (fn) => { settled = fn; };
export const watchTo = (srv, peer, m) => rooms.get(srv).look.send(m, { target: peer });
/** Adds a picture for exactly these people, and takes it away from everyone else. */
export function sendTo(kind, srv, peers, stream) {
  const l = shows[kind], want = new Set(stream ? peers.map((p) => srv + p) : []);
  for (const [k, s] of l) if (!want.has(k) || s.stream !== stream) { l.delete(k); try { rooms.get(s.srv)?.room.removeStream(s.stream, { target: s.peer }); } catch {} }
  const room = rooms.get(srv)?.room; if (!room || !stream) return; const there = room.getPeers();
  for (const peer of peers) if (there[peer] && !l.has(srv + peer)) { const s = { srv, peer, stream }; l.set(srv + peer, s); room.addStream(stream, { target: peer, metadata: { t: kind } }).catch((e) => { console.warn(kind, e.message); if (l.get(srv + peer) === s) l.delete(srv + peer); }); }
}
export const pcOf = (srv, peer) => rooms.get(srv)?.room.getPeers()[peer]?.connection ?? null;

/** How many of the public helpers answer right now. */
export function helpers() { const all = Object.values(getRelaySockets()); return { open: all.filter((s) => s.readyState === 1).length, all: all.length }; }
export async function ping(srv, peer) { try { return Math.round(await rooms.get(srv).room.ping(peer)); } catch { return null; } }
