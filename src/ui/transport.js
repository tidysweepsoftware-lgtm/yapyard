// The pipe to other people. Public Nostr relays only help two copies find each other: what passes through them
// is encrypted with a password made from the server's secret meeting place. Everything after that goes over WebRTC, through a relay
// that cannot read it, so nobody sees the IP address of anyone else. See relay.js.
import { joinRoom, getRelaySockets } from 'trystero';
import { config, open, ready } from './relay.js';

/** The router is asked to open a path when a connection is not there after a few seconds. Once that was needed, it is asked at once. */
export const wide = (on) => { if (on) localStorage.router = '1'; return localStorage.router === '1'; };
/** Voice is sent with a spare copy of each piece (RED), so one lost packet is not heard. */
const LITERAL = /^(\d+\.\d+\.\d+\.\d+|[0-9a-f:.]*:[0-9a-f:.]*)$/i, hostOf = (line) => String(line).split(' ')[4] ?? '';
class Pc extends RTCPeerConnection {
  /** The rule is set here, below everything else, so no other part can open a direct path by mistake. */
  constructor(o) {
    super({ ...o, ...config() }); this.shut = !open(); this.ports = new Map(); this.addEventListener('signalingstatechange', () => { if (this.signalingState === 'stable') settled?.(); this.widen(); });
    this.addEventListener('icecandidate', ({ candidate: c }) => { if (c?.protocol === 'udp' && c.type === 'host' && c.port > 1023 && this.ports.size < 6 && !this.ports.has(c.port)) { this.ports.set(c.port, { mid: c.sdpMid, line: c.sdpMLineIndex, ufrag: c.usernameFragment, asked: false }); this.widen(); } });
  }
  /** A name instead of an address would make this PC look it up, and whoever owns the name could see that. */
  addIceCandidate(c, ...r) { return this.shut && c?.candidate && !LITERAL.test(hostOf(c.candidate)) ? Promise.resolve() : super.addIceCandidate(c, ...r); }
  setRemoteDescription(d, ...r) { return super.setRemoteDescription(this.shut && d?.sdp ? { type: d.type, sdp: d.sdp.split('\r\n').filter((l) => !l.startsWith('a=candidate:') || LITERAL.test(hostOf(l))).join('\r\n') } : d, ...r); }
  /** Offers the friend one more address: the port the router has opened. Only once a real person is at the other end. */
  widen() {
    if (this.shut || !this.remoteDescription || this.connectionState === 'connected' || this.connectionState === 'closed') return;
    if (!wide() && !this.late) { this.later ??= setTimeout(() => { this.late = true; this.widen(); }, 4000); return; }
    for (const [port, p] of this.ports) if (!p.asked) { p.asked = true; host.call('openPort', port).then((r) => {
      if (!r) return; if (this.connectionState === 'closed') return host.call('closePort', port); p.open = true; wide(true);
      const c = { candidate: `candidate:${1e9 + port} 1 udp 1677000000 ${r.ip} ${r.port} typ srflx raddr 0.0.0.0 rport 0 generation 0 ufrag ${p.ufrag}`, sdpMid: p.mid, sdpMLineIndex: p.line, usernameFragment: p.ufrag }; this.onicecandidate?.({ candidate: { ...c, toJSON: () => c } });
    }).catch(() => {}); }
  }
  close() { super.close(); clearTimeout(this.later); for (const [port, p] of this.ports) if (p.open) { p.open = false; host.call('closePort', port).catch(() => {}); } }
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
/** When someone opens their microphone again, the old and the new stream can arrive in any order, and the one that came last may be the empty one.
 *  So all are kept, and the newest one that still carries something counts. */
const came = new Map();
function newest(srv, peer, kind, stream, say) {
  const k = srv + peer + ' ' + kind, l = came.get(k) ?? []; came.set(k, l); const tell = () => { if (came.get(k) === l) say(l.findLast((s) => s.getTracks().some((t) => t.readyState === 'live')) ?? l.at(-1)); };
  if (!l.includes(stream)) { l.push(stream); if (l.length > 8) l.shift(); for (const e of ['removetrack', 'addtrack']) stream.addEventListener(e, tell); } tell();
}
/** People who are online but cannot be reached: their network or this one blocks the direct path. Server -> (connection id -> when). */
const shutOut = new Map(), WALL = 150_000;
export const walled = (srv) => [...shutOut.get(srv)?.values() ?? []].filter((t) => Date.now() - t < WALL).length;
/** Servers with someone who cannot be reached. */
export const walls = () => [...shutOut.keys()].filter((s) => rooms.has(s) && walled(s));
const host = window.host, rooms = new Map(), jobs = new Map();
let me;

const hex = async (text) => [...new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text)))].map((b) => b.toString(16).padStart(2, '0')).join('');
/** One thing at a time per server, so leaving and joining again never overlap. */
const queue = (srv, fn) => { const p = (jobs.get(srv) ?? Promise.resolve()).then(fn).catch((e) => console.error('room', e)); jobs.set(srv, p); return p; };

async function join({ srv, topic }) {
  await ready; if (rooms.has(srv)) return;
  const identity = { userId: me.uid, signPubJwk: me.jwk, sign: async (payload) => new Uint8Array(await host.sign(payload)) };
  const room = joinRoom({ appId: APP, password: await hex('password|' + topic), identity, rtcPolyfill: Pc, rtcConfig: { get iceServers() { return config().iceServers; } }, relayConfig: { warnOnRelayFailure: false } }, await hex('room|' + topic));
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
  room.onError((e) => { console.warn('connection', e.code, e.message); if (e.code === 'peer-connect-failed') { if (!shutOut.has(srv)) shutOut.set(srv, new Map()); shutOut.get(srv).set(e.peerId, Date.now()); } });
  room.onPeerStream((stream, { peerId, metadata }) => { const t = metadata?.t; if (t === 'voice') newest(srv, peerId, t, stream, (s) => heard?.(srv, peerId, s)); else if (t === 'pass') { if (typeof metadata.of === 'string') newest(srv, peerId, 'pass ' + metadata.of, stream, (s) => carried?.(srv, peerId, metadata.of, s)); } else if (Object.hasOwn(seen, t ?? '')) newest(srv, peerId, t, stream, (s) => seen[t](srv, peerId, s)); });
  room.onPeerLeave(({ peerId }) => { for (const k of came.keys()) if (k.startsWith(srv + peerId + ' ')) came.delete(k); for (const l of [sends, ...Object.values(shows)]) l.delete(srv + peerId); for (const [k, x] of passes) if (x.srv === srv && x.peer === peerId) passes.delete(k); heard?.(srv, peerId, null); carried?.(srv, peerId, null, null); for (const f of Object.values(seen)) f(srv, peerId, null); asking?.(srv, peerId, null); host.net({ k: 'leave', srv, peer: peerId }); });
  room.onPeerJoin(({ peerId, userId }) => { shutOut.get(srv)?.delete(peerId); host.net({ k: 'join', srv, peer: peerId, uid: userId }); });
}
async function leave(srv) {
  const r = rooms.get(srv); if (!r) return;
  rooms.delete(srv); shutOut.delete(srv);
  for (const p of Object.keys(r.room.getPeers())) host.net({ k: 'leave', srv, peer: p });
  await r.room.leave();
}

/** Meets everyone again, with the rules of now. Without `all`, only where nobody is connected yet. */
export const rejoin = (all) => { for (const [srv, r] of [...rooms]) if (all || !Object.keys(r.room.getPeers()).length) queue(srv, async () => { if (!rooms.has(srv)) return; await leave(srv); await join({ srv, topic: r.topic }); }); };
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
let heard = null, carried = null; const passes = new Map(), sends = new Map(); // server and person -> { srv, peer, stream, sender }
export const onVoice = (fn) => { heard = fn; };
export const onPassed = (fn) => { carried = fn; };
/** Passes the voices of friends on to people who have no line to them: [{ to, from, stream }]. Everything else of this kind ends. See core/bridge.js. */
export function passTo(srv, list, rate) {
  const want = new Map(list.map((x) => [srv + x.to + ' ' + x.from, x]));
  for (const [k, p] of passes) if (want.get(k)?.stream !== p.stream) { passes.delete(k); try { rooms.get(p.srv)?.room.removeStream(p.stream, { target: p.peer }); } catch {} }
  const room = rooms.get(srv)?.room; if (!room) return; const there = room.getPeers();
  for (const [k, x] of want) if (there[x.to] && !passes.has(k)) { const p = { srv, peer: x.to, stream: x.stream }; passes.set(k, p); room.addStream(x.stream, { target: x.to, metadata: { t: 'pass', of: x.from } }).catch((e) => { console.warn('pass', e.message); if (passes.get(k) === p) passes.delete(k); }); }
  pace(there, passes, rate);
}
/** The bit rate can only be set once the two sides have agreed on the sound. */
const pace = (there, l, rate) => { for (const s of l.values()) { const snd = there[s.peer]?.connection?.getSenders().find((x) => x.track && s.stream.getTracks().includes(x.track)); if (!snd) continue; const p = snd.getParameters(), e = p.encodings?.[0]; if (e && e.maxBitrate !== rate) { Object.assign(e, { maxBitrate: rate, priority: 'high', networkPriority: 'high' }); snd.setParameters(p).catch(() => {}); } } };
/** Sends this PC's voice to exactly these people, and stops sending it to everyone else. */
export function voiceTo(srv, peers, stream, rate) {
  const want = new Set(stream ? peers.map((p) => srv + p) : []);
  for (const [k, s] of sends) if (!want.has(k) || s.stream !== stream) { sends.delete(k); try { rooms.get(s.srv)?.room.removeStream(s.stream, { target: s.peer }); } catch {} }
  const room = rooms.get(srv)?.room; if (!room || !stream) return; const there = room.getPeers();
  for (const peer of peers) if (there[peer] && !sends.has(srv + peer)) { const s = { srv, peer, stream }; sends.set(srv + peer, s); room.addStream(stream, { target: peer, metadata: { t: 'voice' } }).catch((e) => { console.warn('voice', e.message); if (sends.get(srv + peer) === s) sends.delete(srv + peer); }); }
  pace(there, sends, rate);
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
/** Another picture inside a running stream. Nothing is agreed on again, so viewers only see the new picture. */
export const swapTrack = (kind, was, next) => Promise.all([...shows[kind].values()].map((s) => rooms.get(s.srv)?.room.replaceTrack(was, next, { target: s.peer })));
export const pcOf = (srv, peer) => rooms.get(srv)?.room.getPeers()[peer]?.connection ?? null;

/** How many of the public helpers answer right now. */
export function helpers() { const all = Object.values(getRelaySockets()); return { open: all.filter((s) => s.readyState === 1).length, all: all.length }; }
export async function ping(srv, peer) { try { return Math.round(await rooms.get(srv).room.ping(peer)); } catch { return null; } }
