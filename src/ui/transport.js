// The pipe to other people. Public Nostr relays only help two copies find each other: what passes through them
// is encrypted with a password made from the server's secret meeting place. Everything after that goes over WebRTC, through a relay
// that cannot read it, so nobody sees the IP address of anyone else. See relay.js.
import { joinRoom, getRelaySockets } from 'trystero';
import { config, open, ready } from './relay.js';
import * as mailbox from './mailbox.js';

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
const APP = 'ts-p2pchat-v1'; mailbox.setup(APP);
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

/**
 * A server can have several meeting places: the shared one (Direct, and while joining) and one private place for each
 * trusted person (see core/node.js, meet()). They look like one room to everything else here. The same device in two of
 * them counts once.
 */
async function join({ srv, topic, pairs = [] }) {
  await ready; let r = rooms.get(srv);
  if (!r) {
    r = { srv, subs: new Map(), asked: new Set(), want: null }; rooms.set(srv, r);
    const subOf = (peer) => [...r.subs.values()].find((x) => x.room?.getPeers()[peer]);
    const via = (n) => ({ send: (m, o = {}) => { const x = subOf(o.target); return x ? x[n].send(m, o) : Promise.resolve(); } });
    r.room = {
      // The same device can be in two places (the shared one and a private one): the first place it is in counts everywhere,
      // for sending (subOf) and for the connection (pcOf), so the quality of a stream is set on the line that carries it.
      getPeers: () => { const o = {}; for (const x of r.subs.values()) if (x.room) for (const [id, p] of Object.entries(x.room.getPeers())) o[id] ??= p; return o; },
      addStream: (st, o) => subOf(o.target)?.room.addStream(st, o) ?? Promise.reject(new Error('no line')),
      removeStream: (st, o) => subOf(o.target)?.room.removeStream(st, o),
      replaceTrack: (a, b, o) => subOf(o.target)?.room.replaceTrack(a, b, o),
      ping: (peer) => subOf(peer).room.ping(peer),
    };
    for (const n of ['look', 'word', 'tune', 'action', 'file']) r[n] = via(n);
  }
  r.want = { topic: topic ?? null, pairs: [...new Set(pairs)] };
  const want = new Set([r.want.topic, ...r.want.pairs].filter(Boolean));
  for (const [t, x] of r.subs) if (!want.has(t)) { r.subs.delete(t); for (const p of Object.keys(x.room.getPeers())) if (!r.room.getPeers()[p]) gone(srv, p); await x.room.leave(); }
  for (const t of want) if (!r.subs.has(t)) await sub(r, t);
}
/** One meeting place of a server. */
async function sub(r, topic) {
  const srv = r.srv, identity = { userId: me.uid, signPubJwk: me.jwk, sign: async (payload) => new Uint8Array(await host.sign(payload)) };
  const room = joinRoom({ appId: APP, password: await hex('password|' + topic), identity, rtcPolyfill: Pc, rtcConfig: { get iceServers() { return config().iceServers; } }, relayConfig: { warnOnRelayFailure: false } }, await hex('room|' + topic));
  const look = room.makeAction('w'), word = room.makeAction('s'), tune = room.makeAction('sd'), action = room.makeAction('m'), file = room.makeAction('f'), asked = r.asked, x = { room, look, word, tune, action, file };
  if (rooms.get(srv) !== r || !r.want || ![r.want.topic, ...r.want.pairs].includes(topic)) return void room.leave(); r.subs.set(topic, x);
  const others = (peer) => [...r.subs.values()].some((y) => y !== x && y.room.getPeers()[peer]);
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
  room.onPeerStream((stream, { peerId, metadata }) => { const t = metadata?.t; if (t === 'voice') newest(srv, peerId, t, stream, (s) => heard?.(srv, peerId, s)); else if (t === 'pass') { if (typeof metadata.of === 'string') newest(srv, peerId, 'pass ' + metadata.of, stream, (s) => carried?.(srv, peerId, metadata.of, s)); } else if (t === 'passv') { if (typeof metadata.of === 'string' && (metadata.kind === 'screen' || metadata.kind === 'cam')) newest(srv, peerId, 'passv ' + metadata.kind + ' ' + metadata.of, stream, (s) => shown?.(srv, peerId, metadata.kind, metadata.of, s)); } else if (Object.hasOwn(seen, t ?? '')) newest(srv, peerId, t, stream, (s) => seen[t](srv, peerId, s)); });
  room.onPeerLeave(({ peerId }) => { if (!others(peerId)) gone(srv, peerId); });
  room.onPeerJoin(({ peerId, userId }) => { shutOut.get(srv)?.delete(peerId); if (!others(peerId)) host.net({ k: 'join', srv, peer: peerId, uid: userId }); });
}
function gone(srv, peerId) { for (const k of came.keys()) if (k.startsWith(srv + peerId + ' ')) came.delete(k); for (const l of [sends, ...Object.values(shows)]) l.delete(srv + peerId); for (const l of [passes, pictures]) for (const [k, x] of l) if (x.srv === srv && x.peer === peerId) l.delete(k); shown?.(srv, peerId, null, null, null); heard?.(srv, peerId, null); carried?.(srv, peerId, null, null); for (const f of Object.values(seen)) f(srv, peerId, null); asking?.(srv, peerId, null); host.net({ k: 'leave', srv, peer: peerId }); }
async function leave(srv) {
  const r = rooms.get(srv); if (!r) return;
  const peers = Object.keys(r.room.getPeers()); rooms.delete(srv); shutOut.delete(srv); r.want = null;
  for (const p of peers) host.net({ k: 'leave', srv, peer: p });
  await Promise.all([...r.subs.values()].map((x) => x.room.leave()));
}

/** Meets everyone again, with the rules of now. Without `all`, only where nobody is connected yet. */
export const rejoin = (all) => { for (const [srv, r] of [...rooms]) if (all || !Object.keys(r.room.getPeers()).length) queue(srv, async () => { if (!rooms.has(srv) || !r.want) return; const w = r.want; await leave(srv); await join({ srv, ...w }); }); };
export function startNet(info) {
  me = info;
  host.onNet((o) => {
    if (o.k === 'join') queue(o.srv, () => join(o));
    else if (o.k === 'leave') queue(o.srv, () => leave(o.srv));
    else if (o.k === 'send') { const r = rooms.get(o.srv); if (o.m.k === 'fq') r?.asked.add(o.peer + o.m.r); r?.action.send(o.m, { target: o.peer }).catch(() => {}); }
    else if (o.k === 'far') fromFar(o.srv, o.peer, o.m);
    else if (o.k === 'post') mailbox.post(o.tag, o.data).catch((e) => console.warn('mailbox', e.message));
    else if (o.k === 'listen') mailbox.listen(o.tags, (tag, data) => host.net({ k: 'box', tag, data }));
    else if (o.k === 'data') Promise.resolve(rooms.get(o.srv)?.file.send(o.data, { target: o.peer, metadata: { r: o.r } })).catch(() => {}).finally(() => host.net({ k: 'sent', id: o.id }));
  });
}
/* ---- voice ---- */
let heard = null, carried = null, shown = null; const passes = new Map(), pictures = new Map(), sends = new Map(); // server and person -> { srv, peer, stream, sender }
export const onVoice = (fn) => { heard = fn; };
export const onPassed = (fn) => { carried = fn; };
/** A picture that comes through a friend: server, friend, kind, whose it is, stream. */
export const onShown = (fn) => { shown = fn; };
/** Passes the voices of friends on to people who have no line to them: [{ to, from, stream }]. Everything else of this kind ends. See core/bridge.js. */
export function passTo(srv, list, rate) { hand(passes, srv, list, (x) => ({ t: 'pass', of: x.from })); pace(rooms.get(srv)?.room.getPeers() ?? {}, passes, rate); }
/** The same for screens and cameras: [{ to, from, kind, stream }]. */
export const passPictures = (srv, list) => hand(pictures, srv, list, (x) => ({ t: 'passv', of: x.from, kind: x.kind }));
function hand(l, srv, list, meta) {
  const want = new Map(list.map((x) => [srv + x.to + ' ' + x.from + ' ' + (x.kind ?? ''), x]));
  for (const [k, p] of l) if (want.get(k)?.stream !== p.stream) { l.delete(k); try { rooms.get(p.srv)?.room.removeStream(p.stream, { target: p.peer }); } catch {} }
  const room = rooms.get(srv)?.room; if (!room) return; const there = room.getPeers();
  for (const [k, x] of want) if (there[x.to] && !l.has(k)) { const p = { srv, peer: x.to, stream: x.stream }; l.set(k, p); room.addStream(x.stream, { target: x.to, metadata: meta(x) }).catch((e) => { console.warn('pass', e.message); if (l.get(k) === p) l.delete(k); }); }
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
export const soundTo = async (srv, peer, m) => pcOf(srv, peer) ? rooms.get(srv)?.word.send(m, { target: peer }) : host.call('farSay', srv, peer, m);
export async function bytesTo(srv, peer, bytes, id) {
  if (pcOf(srv, peer)) return rooms.get(srv)?.tune.send(bytes, { target: peer, metadata: { id } });
  // Through a friend it goes in small locked pieces, slowly enough that everything else still gets through.
  const n = Math.ceil(bytes.length / PIECE); for (let i = 0; i < n; i++) { await host.call('farSay', srv, peer, { k: 'part', id, i, n, b: btoa(String.fromCharCode(...bytes.subarray(i * PIECE, (i + 1) * PIECE))) }); await new Promise((r) => setTimeout(r, 30)); }
}
const PIECE = 3000, parts = new Map(); // whose -> { id, n, got }
/** From a person without a direct line. The friend in between could not read it. */
function fromFar(srv, peer, m) {
  if (!m || typeof m !== 'object') return; if (m.k !== 'part') return ring?.(srv, peer, m);
  const k = srv + peer; if (typeof m.id !== 'string' || typeof m.b !== 'string' || !Number.isInteger(m.n) || m.n < 1 || m.n > 134 || !wants?.(peer, m.id)) return void parts.delete(k);
  if (m.i === 0) parts.set(k, { id: m.id, n: m.n, got: [] }); const p = parts.get(k); if (!p || p.id !== m.id || p.n !== m.n || m.i !== p.got.length) return void parts.delete(k);
  try { p.got.push(Uint8Array.from(atob(m.b), (c) => c.charCodeAt(0))); } catch { return void parts.delete(k); } if (p.got.length < p.n) return;
  parts.delete(k); const all = new Uint8Array(p.got.reduce((s, x) => s + x.length, 0)); let at = 0; for (const x of p.got) { all.set(x, at); at += x.length; } if (all.length <= 400_000) ring?.(srv, peer, m.id, all);
}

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
/** Public helpers reachable now: those of the meeting places and those of the mailbox (in Hidden from strangers often the only ones). */
export function helpers() { const all = Object.values(getRelaySockets()), box = mailbox.state(); return { open: all.filter((s) => s.readyState === 1).length + box.open, all: all.length + box.all }; }
export async function ping(srv, peer) { try { return Math.round(await rooms.get(srv).room.ping(peer)); } catch { return null; } }
