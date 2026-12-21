// One person's copy of the app, without a window: their key, their servers, and the talk with other copies.
// `net` is the pipe to other people. The window supplies it over WebRTC; tests supply a fake one.
//   net.join({ srv, topic })   net.leave(srv)   net.send(srv, peerId, object)   net.data(srv, peerId, r, bytes)
// and it calls back: peerJoin(srv, peerId, userId), peerLeave(srv, peerId), receive(srv, peerId, object)
import { atNames, links, mentions, words } from './format.js';
import crypto from 'node:crypto';
import { b64, checkInvite, idOf, invitePub, inviteProof, isPub, makeLink, newIdentity, newKey, open, pairKeys, pubOf, readLink, rid, seal, signer, unb64, userIdOf, verify } from './crypto.js';
import { Files } from './files.js';
import { readEntries } from './filekit.js';
import { DM, Private } from './private.js';
import { Bridge } from './bridge.js';
import { Privacy } from './privacy.js';
import { Lock } from './lock.js';
import { Voice } from './voice.js';
import { Devices } from './devices.js';
import { isPicture } from './picture.js';
import { COLORS, LIMIT, MODERATOR, PERMS, ServerState, TTLS, cleanName, feedKey, isEmoji, order, personKey } from './server-state.js';

const MAX_EVENT = 24_000, CHUNK = 200;
const TAG = 'p2pchat-event-1\n';
/** The hash of a picture that has arrived and is one, or nothing. */
const picOf = (p) => p?.raw && (p.fine ??= isPicture(p.raw)) ? p.h : '';
/** Who wrote an old message on Discord, and the reactions it had there. */
const oldOf = (v) => v && typeof v.d === 'string' ? { name: cleanName(v.d) || 'Someone', re: (Array.isArray(v.r) ? v.r : []).slice(0, LIMIT.emoji).filter((r) => Array.isArray(r) && isEmoji(r[0]) && safeInt(r[1]) && r[1] < 1e7) } : undefined;
const safeInt = (n) => Number.isSafeInteger(n) && n > 0;
/** Flood protection: at most `most` messages in `span` ms, and `joins` new connections a minute, from one device. */
export const FLOOD = { span: 10_000, most: 1500, joins: 30, rest: 600_000 };
const oops = (m) => Object.assign(new Error(m), { shown: true });

const STATES = ['away', 'dnd'], stateNo = (x) => x === 1 || x === 2 ? x : 0;
export class Node {
  constructor({ store, net, onChange = () => {}, onNews = () => {}, now = Date.now, identity, files = {}, devices }) {
    Object.assign(this, { store, net, onNews, now }); this.onChange = (id) => { onChange(id); this.devices?.soon(); };
    this.jwk = identity ?? newIdentity();
    this.pub = pubOf(this.jwk); this.uid = userIdOf(this.pub); this.sign = signer(this.jwk); this.pair = pairKeys(this.jwk);
    this.profile = store.get('profile', null);
    this.srv = new Map(); this.leaving = new Map(); this.voice = new Voice(this); this.bridge = new Bridge(this); this.dm = new Private(this); this.privacy = new Privacy(this); this.lock = new Lock(store);
    for (const s of store.servers()) this.load(s);
    this.files = new Files({ node: this, ...files }); this.files.start(); this.devices = new Devices(this, devices);
  }

  /* ---- starting and stopping ---- */
  load(info) {
    const st = new ServerState(info.id, info.dm ? { people: info.dm, names: { [info.dm.find((p) => p !== this.pub)]: info.peer?.name } } : null), heads = new Map(); st.now = () => this.now();
    const evs = this.store.events(info.id).map((r) => this.parse(r));
    for (const e of evs) if (e.seq > (heads.get(e.feed)?.seq ?? 0)) heads.set(e.feed, { seq: e.seq, id: e.id, lam: e.lam });
    st.rebuild(evs);
    // `dev` names this PC's own numbered list of events, made new on every join, so lists never clash.
    const s = { info, st, heads, feed: `${this.pub}/${info.dev}`, lam: evs.reduce((m, e) => Math.max(m, e.lam), 0), peers: new Map(), far: new Map(), known: this.store.get(`known:${info.id}`, {}), read: this.store.get(`read:${info.id}`, {}), timers: {}, problem: '', readv: this.store.get(`readv:${info.id}`, undefined) };
    this.srv.set(info.id, s);
    return s;
  }
  /** Which meeting places of each server are joined is decided in privacy.js, and nothing before the person chose how. */
  // A new renderer has no rooms, even when the previous page had the same privacy policy.
  start() { this.privacy.met.clear(); for (const s of this.srv.values()) this.privacy.inviteFriends(s); this.privacy.meetAll(); this.privacy.start(); this.devices.start(); this.byes(); clearInterval(this.ttlTimer); this.ttlTimer = setInterval(() => this.expire(), 15_000); this.ttlTimer.unref?.(); this.expire(); }
  /** Disappearing messages whose time is up are erased here and from the file. */
  expire() { for (const s of this.srv.values()) if (s.st.expire() || s.st.erased.length) { for (const gone of s.st.erased.splice(0)) { this.store.setText(s.info.id, gone, null); this.files?.sweepSoon(); } this.onChange(s.info.id); } }
  /** Disappearing messages for a text channel or a private chat: 0 (off) or one of TTLS, in seconds. Messages already written keep their time. */
  setTtl(id, ch, v) {
    const s = this.need(id), c = s.st.channels.get(ch); if (!c || c.gone || c.kind !== 'text') throw oops('This channel was deleted.');
    if (!(v === 0 || TTLS.includes(v))) throw oops('Choose off, 1 hour, 1 day or 7 days.');
    if (!s.info.dm) this.must(s, 'channels'); if ((c.ttl ?? 0) !== v) this.write(s, 'ttl', { ch, v });
  }
  stop() { clearInterval(this.ttlTimer); this.files.stop(); this.devices.stop(); this.privacy.stop(); for (const s of this.srv.values()) for (const t of Object.values(s.timers)) clearTimeout(t); }
  parse(r) { const p = JSON.parse(r.p); return { ...p, id: r.id, feed: `${p.by}/${p.dev}`, rts: r.rts, rx: r.rx, x: r.x }; }
  need(id) { const s = this.srv.get(id); if (!s) throw oops('This server is not on this PC.'); return s; }

  /* ---- writing events ---- */
  write(s, t, b, x) {
    const head = s.heads.get(s.feed);
    const p = JSON.stringify({ v: 1, srv: t === 'server' ? '' : s.info.id, by: this.pub, dev: s.info.dev, seq: (head?.seq ?? 0) + 1, prev: head?.id ?? '', lam: s.lam + 1, ts: this.now(), t, b });
    if (p.length > MAX_EVENT) throw oops('That is too long.');
    const wire = { p, s: b64(this.sign(TAG + p)), ...(x ? { x } : {}) };
    const e = this.accept(s, wire, true);
    if (!e) throw new Error('own event refused: ' + t); s.last = wire;
    if (s.hold) { s.hold.push(wire); return e; }
    for (const [id, peer] of s.peers) if (peer.ok) { this.send(s, id, { k: 'ev', l: [wire] }); }
    this.changed(s);
    return e;
  }
  /** Writes many events in one go: stored together and sent in larger parcels. What was written before an error stays. */
  many(s, fn) {
    let err; s.hold = []; this.store.tx(() => { try { fn(); } catch (e) { err = e; } });
    const l = s.hold; s.hold = null;
    for (let i = 0; i < l.length; i += CHUNK) for (const [id, peer] of s.peers) if (peer.ok) this.send(s, id, { k: 'ev', l: l.slice(i, i + CHUNK) });
    this.changed(s); if (err) throw err;
  }

  /** Checks one event and stores it. Returns it, or null when it is refused or already here. 'gap' means earlier ones are missing. */
  accept(s, w) {
    if (!w || typeof w.p !== 'string' || typeof w.s !== 'string' || w.p.length > MAX_EVENT) return null;
    const id = idOf(w.p);
    let p; try { p = JSON.parse(w.p); } catch { return null; }
    if (!p || p.v !== 1 || !isPub(p.by) || typeof p.dev !== 'string' || !/^[\w-]{8}$/.test(p.dev) || !safeInt(p.seq) || !safeInt(p.lam) || p.lam > s.lam + 1e9 || !safeInt(p.ts) || typeof p.t !== 'string' || !p.b || typeof p.b !== 'object') return null;
    const first = p.t === 'server';
    if (first ? id !== s.info.id || p.srv !== '' || p.seq !== 1 : p.srv !== s.info.id) return null;
    const feed = `${p.by}/${p.dev}`, head = s.heads.get(feed);
    if (p.seq <= (head?.seq ?? 0)) return null;
    if (p.seq !== (head?.seq ?? 0) + 1 || p.prev !== (head?.id ?? '')) return 'gap';
    if (p.lam <= (head?.lam ?? 0)) return null;
    if (!first && !s.st.isKnown(p.by)) return null;
    if (!verify(p.by, TAG + w.p, w.s)) return null;
    const e = { ...p, id, feed, rts: this.now(), x: (p.t === 'msg' || p.t === 'pic' || p.t === 'edit') && typeof w.x === 'string' && w.x.length <= MAX_EVENT && idOf(w.x) === p.b.h ? w.x : null };
    e.rx = this.store.addEvent(s.info.id, { ...e, p: w.p, s: w.s });
    s.heads.set(feed, { seq: p.seq, id, lam: p.lam }); s.lam = Math.max(s.lam, p.lam);
    if ((s.st.last && order(s.st.last, e) > 0) || !s.st.apply(e)) s.st.rebuild(this.store.events(s.info.id).map((r) => this.parse(r)));
    for (const gone of s.st.erased.splice(0)) { this.store.setText(s.info.id, gone, null); this.files?.sweepSoon(); }
    return e;
  }

  /* ---- things the person does ---- */
  /** Appear offline: the people connected to this account are asked not to show it as online. The same on all its devices. */
  get hide() { return this.presence === 'off'; }
  setHide(on) { if ((on === true) !== this.hide) this.setPresence(on === true ? 'off' : 'on'); }
  /** 'on', 'away', 'dnd' (do not disturb: this account's devices stay quiet) or 'off' (appear offline). An older Yapyard shows away and dnd as online. */
  get presence() { const p = this.store.get('presence', {}); return p.hide === true ? 'off' : STATES.includes(p.mode) ? p.mode : 'on'; }
  setPresence(mode) {
    if (!['on', 'off', ...STATES].includes(mode) || mode === this.presence) return; this.store.set('presence', { hide: mode === 'off', ...(STATES.includes(mode) ? { mode } : {}) });
    for (const s of this.srv.values()) { for (const [pid, p] of s.peers) if (p.pub) this.send(s, pid, { k: 'seen', ...this.seenAs() }); }
    this.onChange();
  }
  seenAs() { const st = STATES.indexOf(this.presence) + 1; return { hide: this.hide ? 1 : 0, ...(st ? { st } : {}) }; }
  /** '', 'away' or 'dnd' of a person, from all their devices that are connected in these servers. */
  stateOf(pub, l) { for (const s of l) for (const x of [s.peers, s.far]) for (const p of x?.values() ?? []) if (p.ok && !p.hide && p.pub === pub && p.st) return STATES[p.st - 1]; return ''; }
  /** `pic` is a new picture, null to take it away, or left out to keep the one there is. */
  setProfile({ name, color, status, pic }) {
    name = cleanName(name); if (!name) throw oops('Enter a name.');
    this.profile = { name, color: Number.isInteger(color) && color >= 0 && color < COLORS ? color : 0, status: cleanName(status ?? this.profile?.status, LIMIT.status), pic: pic === undefined ? this.profile?.pic ?? null : this.picIn(pic) };
    this.store.set('profile', this.profile);
    for (const s of this.srv.values()) this.shareProfile(s);
    this.onChange();
  }
  shareProfile(s) {
    const m = s.st.members.get(this.pub);
    if (!this.profile || !m?.active || s.info.left) return; const { name, color, status = '', pic = null } = this.profile;
    if (m.name !== name || m.color !== color || (m.status ?? '') !== status) this.write(s, 'profile', { name, color, status });
    if ((m.pic?.h ?? '') !== (pic ? idOf(pic) : '')) this.writePic(s, 'me', pic);
  }
  picIn(pic) { if (pic !== null && !isPicture(pic)) throw oops('This picture cannot be used. Try another one.'); return pic; }
  writePic(s, of, pic) { this.write(s, 'pic', { of, h: pic ? idOf(pic) : '' }, pic ?? undefined); }
  /** A picture by its hash, for the window. */
  picture(h) {
    if (this.profile?.pic && idOf(this.profile.pic) === h) return this.profile.pic;
    for (const s of this.srv.values()) for (const p of [s.st.pic, ...[...s.st.members.values()].map((m) => m.pic)]) if (p?.h === h && picOf(p)) return p.raw;
    return null;
  }
  createServer(name, plan) {
    name = cleanName(name); if (!name) throw oops('Enter a name for the server.');
    const topic = b64(crypto.randomBytes(16)), dev = rid(6);
    const body = { name, topic, n: rid() };
    const p = JSON.stringify({ v: 1, srv: '', by: this.pub, dev, seq: 1, prev: '', lam: 1, ts: this.now(), t: 'server', b: body });
    const info = { id: idOf(p), topic, name, dev };
    this.store.putServer(info);
    const s = this.load(info);
    if (!this.accept(s, { p, s: b64(this.sign(TAG + p)) })) throw new Error('could not create');
    this.shareProfile(s);
    if (plan) this.fillFrom(s, plan);
    else {
      this.write(s, 'role', { id: rid(6), name: 'Moderator', color: '#7fb8f2', perms: MODERATOR, pos: 1024 });
      this.write(s, 'channel', { id: rid(6), name: 'general', kind: 'text', pos: 0 }); this.write(s, 'channel', { id: rid(6), name: 'Lounge', kind: 'voice', pos: 1 });
    }
    this.privacy.meet(s);
    this.changed(s);
    return info.id;
  }
  saveChannel(id, { ch, name, kind, cat, topic, see, talk }) {
    const s = this.need(id); this.must(s, 'channels');
    name = cleanName(name, LIMIT.channel); if (kind !== 'voice') name = name.toLowerCase().replace(/\s/g, '-'); if (!name) throw oops('Enter a channel name.');
    if ([...s.st.channels.values()].some((c) => !c.gone && c.id !== ch && c.name === name && c.kind === (kind ?? 'text') && c.cat === (cat ?? c.cat) && s.st.canSee(this.pub, c.id))) throw oops('There is already a channel with that name.');
    if (see && !s.st.allowed(this.pub, see)) see = [...see, personKey(this.pub)]; // whoever makes a private channel is in it
    const cid = ch ?? rid(6);
    this.write(s, 'channel', { id: cid, name, kind: kind ?? 'text', cat, topic, see, talk, ...(ch ? {} : { pos: Math.max(0, ...[...s.st.channels.values()].map((c) => c.pos)) + 1 }) });
    return cid;
  }
  removeChannel(id, ch) { const s = this.need(id); this.must(s, 'channels'); this.write(s, 'channel-off', { id: ch }); }
  renameServer(id, name) { const s = this.need(id); this.mustOwn(s); if (!cleanName(name)) throw oops('Enter a name.'); this.write(s, 'rename', { name: cleanName(name) }); }
  setServerPic(id, pic) { const s = this.need(id); this.mustOwn(s); this.writePic(s, 'server', this.picIn(pic)); }
  mustOwn(s) { if (s.st.owner !== this.pub) throw oops('Only the server owner can do this.'); }
  must(s, what) { if (!s.st.can(this.pub, what)) throw oops('Your roles do not allow this.'); }
  mustOutrank(s, pos) { if (pos >= s.st.rank(this.pub)) throw oops('This role is not below your own.'); }

  /* ---- roles and people ---- */
  /** How much of these people's lists this PC has seen. See the note in server-state.js. */
  upto(s, people) { const set = new Set(people), o = {}; for (const [f, h] of s.heads) if (set.has(f.split('/')[0])) o[feedKey(f)] = h.seq; return o; }
  saveRole(id, { role, name, color, perms, pos }) {
    const s = this.need(id), old = role && s.st.roles.get(role); this.must(s, 'roles');
    if (role && !old) throw oops('This role was deleted.');
    if (old) this.mustOutrank(s, old.pos);
    name = cleanName(name ?? old?.name); if (!name) throw oops('Enter a role name.');
    perms = PERMS.filter((p) => (perms ?? [...old?.perms ?? []]).includes(p));
    if (PERMS.some((p) => !!old?.perms.has(p) !== perms.includes(p) && !s.st.can(this.pub, p))) throw oops('You can only give or take permissions you have yourself.');
    const key = role ?? rid(6), low = Math.min(2048, ...[...s.st.roles.values()].filter((r) => r.pos > 0).map((r) => r.pos));
    this.write(s, 'role', { id: key, name, color: color ?? old?.color ?? '', perms, pos: pos ?? old?.pos ?? low / 2, upto: old ? this.upto(s, s.st.holders(key)) : undefined });
    return key;
  }
  /** Swaps a role with the one above or below it. */
  moveRole(id, role, up) {
    const s = this.need(id), l = [...s.st.roles.values()].filter((r) => r.pos > 0).sort((a, b) => b.pos - a.pos), i = l.findIndex((r) => r.id === role), o = l[i + (up ? -1 : 1)];
    this.must(s, 'roles'); if (i < 0 || !o) return; this.mustOutrank(s, Math.max(l[i].pos, o.pos));
    const [a, b] = [l[i].pos, o.pos]; this.saveRole(id, { role, pos: b }); this.saveRole(id, { role: o.id, pos: a });
  }
  removeRole(id, role) {
    const s = this.need(id), r = s.st.roles.get(role); this.must(s, 'roles'); if (!r || role === 'all') return;
    this.mustOutrank(s, r.pos); this.write(s, 'role-off', { id: role, upto: this.upto(s, s.st.holders(role)) });
  }
  setRoles(id, who, roles) {
    const s = this.need(id), m = s.st.members.get(who); this.must(s, 'roles');
    if (!m?.active) throw oops('This person is no longer here.');
    if (who !== this.pub && s.st.rank(who) >= s.st.rank(this.pub)) throw oops('This person’s role is not below yours.');
    for (const r of s.st.roles.values()) if (r.pos > 0 && roles.includes(r.id) !== m.roles.has(r.id)) this.mustOutrank(s, r.pos);
    this.write(s, 'roles', { who, roles, upto: this.upto(s, [who]) });
  }
  removePerson(id, who) {
    const s = this.need(id); this.must(s, 'remove');
    if (who === this.pub || !s.st.isMember(who)) return;
    if (s.st.rank(who) >= s.st.rank(this.pub)) throw oops('This person’s role is not below yours.');
    this.write(s, 'kick', { who, upto: this.upto(s, [who]) });
  }
  /** Mutes someone in voice channels for everyone, or lets them speak again. */
  hush(id, who, on) {
    const s = this.need(id); this.must(s, 'mute');
    if (!s.st.isMember(who)) throw oops('This person is no longer here.');
    if (s.st.rank(who) >= s.st.rank(this.pub)) throw oops('This person’s role is not below yours.');
    this.write(s, 'hush', { who, on: !!on });
  }
  /** Builds the channels and roles someone chose from a Discord template. */
  fillFrom(s, { everyone, roles, channels }) {
    const ids = new Map(), list = (l) => l === null ? null : l.map((k) => ids.get(k)).filter(Boolean);
    if (everyone) this.write(s, 'role', { id: 'all', perms: everyone });
    for (const r of roles) { const name = cleanName(r.name) || 'Role', id = rid(6); ids.set(r.key, id); this.write(s, 'role', { id, name, color: r.color, perms: r.perms, pos: r.pos }); }
    channels.forEach((c, pos) => this.write(s, 'channel', { id: rid(6), name: cleanName(c.name, LIMIT.channel) || 'channel', kind: c.kind, cat: c.cat, topic: c.topic, pos, see: list(c.see), talk: list(c.talk) }));
    if (!channels.some((c) => c.kind === 'text')) this.write(s, 'channel', { id: rid(6), name: 'general', kind: 'text', pos: -1 });
  }
  invite(id, hours) {
    const s = this.need(id); this.must(s, 'invite');
    const seed = crypto.randomBytes(16), iid = rid(6);
    this.write(s, 'invite', { id: iid, pub: invitePub(seed), exp: hours ? this.now() + hours * 3_600_000 : 0 });
    return makeLink(id, s.info.topic, seed, this.pub);
  }
  /** The proof a joiner gives with its invite. */
  inviteProof(s) { return s.info.seed ? inviteProof(unb64(s.info.seed), s.info.id, this.pub) : ''; }
  /** True when the proof fits a current invite that this device made. */
  inviteFits(s, pub, proof) { return [...s.st.invites.values()].some((i) => i.by === this.pub && !i.off && s.st.inviteOk(i.id, this.now()) && checkInvite(i.pub, s.info.id, pub, proof)); }
  stopInvites(id) { const s = this.need(id), all = s.st.can(this.pub, 'remove'); for (const i of [...s.st.invites.values()]) if (!i.off && (all || i.by === this.pub)) this.write(s, 'invite-off', { id: i.id }); }
  join(link) {
    const l = readLink(link); if (!l) throw oops('This is not a complete invite link. Copy the whole link and try again.');
    let have = this.srv.get(l.srv);
    if (have && this.isOut(have)) { this.leave(l.srv); have = undefined; }
    if (have && !have.info.pending && !have.info.left) return l.srv;
    const hidden = this.privacy.mode === 'hidden'; if (hidden && !l.by) throw oops('This invite link comes from an older Yapyard. With Hidden from strangers, ask for a new link, or choose Direct in Settings, Privacy & Security.');
    if (hidden && l.by === this.pub) throw oops('This is your own invite link.');
    const info = { id: l.srv, topic: l.topic, name: have?.info.name ?? '', pending: true, seed: l.seed, dev: have?.info.dev ?? rid(6), ...(l.by && l.by !== this.pub ? { via: l.by } : {}) };
    this.leaving.get(l.srv)?.();
    this.store.putServer(info);
    if (have) { have.info = info; have.problem = ''; for (const [pid] of have.peers) this.hello(have, pid); } else this.load(info);
    const s = this.srv.get(l.srv); this.privacy.forget(l.srv); if (s.info.via) this.privacy.askJoin(s, l.by); this.privacy.meet(s);
    this.onChange();
    return l.srv;
  }
  clean(x) {
    x = String(x).replace(/\r\n/g, '\n').replace(/\0/g, '').trim();
    if (x.length > LIMIT.msg) throw oops(`Messages can be up to ${LIMIT.msg} characters. This one has ${x.length}.`); return x;
  }
  /** Text goes beside its event, with only the hash inside, so it can be erased later. In private channels it is locked. */
  writeText(s, t, ch, b, all) {
    if (s.st.channels.get(ch).see) { const k = this.channelKey(s, ch), raw = seal(k.key, all, `${s.info.id}|${ch}`); this.write(s, t, { ...b, k: k.id, h: idOf(raw) }, raw); }
    // The random start keeps anyone from guessing a deleted text from its hash.
    else { const raw = rid(9) + all; this.write(s, t, { ...b, h: idOf(raw) }, raw); }
  }
  /** Changes the text of an own message. Its files stay. */
  edit(id, m, x) {
    const s = this.need(id), r = this.message(s, m), b = this.body(s, r); x = this.clean(x);
    if (r.by !== this.pub || r.o) throw oops('You can only change your own messages.');
    if (!b) throw oops('This message has not fully arrived yet.');
    if (!x && !b.f.length) throw oops('Write something, or delete the message.');
    if (!s.st.canTalk(this.pub, r.ch)) throw oops('Your roles do not allow writing here.');
    if (x !== b.x) this.writeText(s, 'edit', r.ch, { m }, x + (b.tail ?? ''));
  }
  say(id, ch, x, files) {
    const s = this.need(id), fs = this.files.entries(files); x = this.clean(x);
    if (!x && !fs.length) return;
    const c = s.st.channels.get(ch); if (!c || c.gone) throw oops('This channel was deleted.');
    if (!s.st.canTalk(this.pub, ch)) throw oops('Your roles do not allow writing here.');
    if (fs.length) this.must(s, 'files');
    this.writeText(s, 'msg', ch, { ch, ...(fs.length ? { f: fs.length } : {}), ...(c.ttl ? { ttl: c.ttl } : { ttl: 0 }) }, fs.length ? x + '\0' + JSON.stringify(fs) : x);
    this.files.sent(files);
    if (s.info.dm) this.dm.announce(s);
    this.markRead(id, ch);
  }
  /* ---- old messages from Discord ---- */
  /** The open channel with the same name as one on Discord, if there is one. */
  sameChannel(id, { name, cat }) {
    const s = this.need(id), f = (t) => cleanName(t, LIMIT.channel).toLowerCase().replace(/\s/g, '-'), l = [...s.st.channels.values()].filter((c) => c.kind === 'text' && !c.gone && f(c.name) === f(name));
    return l.find((c) => f(c.cat) === f(cat)) ?? l[0] ?? null;
  }
  /** When the messages that already came over were written. Deleted ones count too, so they do not come back. */
  oldTimes(id, ch) { return new Set((this.need(id).st.messages.get(ch) ?? []).filter((m) => m.o).map((m) => m.o)); }
  /** Old messages with links but without previews, by their time. Ones that someone pinned or reacted to are left alone. */
  oldBare(id, ch) {
    const s = this.need(id), out = new Map();
    for (const m of s.st.messages.get(ch) ?? []) if (m.o && !m.del && !m.pin && !m.re.size) { const b = this.body(s, m); if (b && !b.f.some((f) => f?.u) && links(b.x).length) out.set(m.o, { id: m.id, files: b.f.length }); }
    return out;
  }
  /** Each message is signed by the owner who brings it. The writer's name and the reactions stand in the text, so they can be erased with it. */
  saveOld(id, ch, l) {
    const s = this.need(id); this.mustOwn(s); const c = s.st.channels.get(ch); if (!c || c.gone) throw oops('This channel was deleted.');
    this.many(s, () => {
      for (const m of l) {
        if (m.swap) this.write(s, 'del', { m: m.swap });
        const fs = this.files.entries(m.files), end = '\0' + JSON.stringify([...fs, { d: cleanName(m.name) || 'Someone', r: m.re }]);
        let x = String(m.x).replace(/\r\n/g, '\n').replace(/\0/g, '').trim().slice(0, LIMIT.msg).toWellFormed(); while (x && Buffer.byteLength(x + end) > 16_000) x = x.slice(0, Math.floor(x.length * 0.8)).toWellFormed();
        this.writeText(s, 'msg', ch, { ch, o: m.ts, ...(fs.length ? { f: fs.length } : {}) }, x + end); this.files.sent(m.files);
      }
    });
    this.markRead(id, ch);
  }
  message(s, m) { const r = s.st.byId.get(m); if (!r || r.del || !s.st.canSee(this.pub, r.ch)) throw oops('This message was deleted.'); return r; }
  erase(id, m) { const s = this.need(id), r = this.message(s, m); if (r.by !== this.pub) this.must(s, 'delete'); this.write(s, 'del', { m }); }
  pin(id, m, on) { const s = this.need(id); this.message(s, m); this.must(s, 'pin'); this.write(s, 'pin', { m, on: !!on }); }
  react(id, m, e) {
    const s = this.need(id), r = this.message(s, m); if (!isEmoji(e)) return;
    if (!r.re.has(e) && r.re.size >= LIMIT.emoji) throw oops(`A message can have up to ${LIMIT.emoji} different reactions.`);
    this.write(s, 'react', { m, e, on: !r.re.get(e)?.has(this.pub) });
  }
  /** Newest matches first, only from channels this person can read. */
  search(id, text) {
    const s = this.need(id), fold = (t) => t.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase(), words = fold(String(text)).split(/\s+/).filter(Boolean), out = [];
    if (!words.length) return { total: 0, list: [] };
    for (const m of s.st.byId.values()) if (!m.del && this.visible(s, m.ch)) { const b = this.body(s, m), t = b && [b.x, ...b.f.map((f) => f?.n)].join(' '); if (t) { const f = fold(t); if (words.every((w) => f.includes(w))) out.push(m); } }
    out.sort((a, b) => a.o || b.o ? b.ts - a.ts : order(b, a));
    return { total: out.length, list: out.slice(0, 100).map((m) => ({ ...this.show(s, m), channel: s.st.channels.get(m.ch).name })) };
  }
  /** How many messages from the newest one a message is. */
  back(id, m) { const s = this.need(id), r = this.message(s, m), l = s.st.messages.get(r.ch); return l.length - l.indexOf(r); }
  pins(id, ch) { const s = this.need(id); if (!this.visible(s, ch)) return []; return (s.st.messages.get(ch) ?? []).filter((m) => m.pin).sort((a, b) => b.pin.ts - a.pin.ts).map((m) => this.show(s, m)); }
  visible(s, ch) { return s.st.canSee(this.pub, ch) && !s.st.channels.get(ch).gone; }
  isOut(s) { return !s.info.pending && (!s.st.isMember(this.pub) || s.problem === 'out'); }

  /* ---- private channels ---- */
  keyOf(s, ch, kid) {
    const at = `${ch}|${kid}`; s.keys ??= new Map(); if (s.keys.has(at)) return s.keys.get(at);
    for (const { by, w } of s.st.keys.get(ch)?.get(kid)?.to.get(this.pub) ?? []) { const k = open(this.pair(by), w, `${s.info.id}|${at}`); if (k && idOf(k) === kid) { s.keys.set(at, k); return k; } }
    return null;
  }
  readers(s, ch) { return [...s.st.members.keys()].filter((p) => s.st.canSee(p, ch)); }
  giveKey(s, ch, kid, key, people) {
    for (let i = 0; i < people.length; i += 100) this.write(s, 'key', { ch, id: kid, to: Object.fromEntries(people.slice(i, i + 100).map((p) => [p, seal(this.pair(p), key, `${s.info.id}|${ch}|${kid}`)])) });
  }
  /** The key for a new message. Made fresh when someone who has the last one may no longer read the channel. */
  channelKey(s, ch) {
    const last = [...s.st.keys.get(ch)?.values() ?? []].at(-1), can = new Set(this.readers(s, ch));
    const key = last && [...last.to.keys()].every((p) => can.has(p)) && this.keyOf(s, ch, last.id);
    if (key) return { id: last.id, key };
    const k = newKey(), id = idOf(k); this.giveKey(s, ch, id, k, [...can]); return { id, key: k };
  }
  /** Passes keys on to people who may read a channel but have no key for it yet. */
  shareKeys(s) {
    for (const [ch, ks] of s.st.keys) if (s.st.canSee(this.pub, ch)) {
      const can = this.readers(s, ch);
      for (const k of [...ks.values()]) { const miss = can.filter((p) => !k.to.has(p)), key = miss.length && this.keyOf(s, ch, k.id); if (key) this.giveKey(s, ch, k.id, key, miss); }
    }
  }
  /** A message's text `x` and files `f`, or null while its text or key has not arrived. */
  body(s, m) {
    const now = m.edit ?? m;
    if (now.x != null) return { x: now.x, f: [] };
    if (now.raw == null) return null;
    if (now.body) return now.body;
    let t = now.raw.slice(12);
    if (now.k) { const key = this.keyOf(s, m.ch, now.k); t = key && open(key, now.raw, `${s.info.id}|${m.ch}`)?.toString('utf8'); if (t == null) return null; }
    const at = t.indexOf('\0'); let f = [], old;
    if (at >= 0 && (m.f || m.o)) try { const l = JSON.parse(t.slice(at + 1)); f = readEntries(l, m.f); if (m.o) old = oldOf(l.at(-1)); } catch {}
    return now.body = { old, x: (at < 0 ? t : t.slice(0, at)).slice(0, LIMIT.msg), f, tail: at < 0 ? '' : t.slice(at) };
  }
  show(s, m) {
    const b = this.body(s, m);
    const re = new Map((b?.old?.re ?? []).map(([e, n]) => [e, { e, n, mine: false, who: [`${n} on Discord`] }]));
    for (const [e, set] of m.re) { const h = re.get(e); re.set(e, { e, n: set.size + (h?.n ?? 0), mine: set.has(this.pub), who: [...[...set].slice(0, 20).map((p) => s.st.members.get(p)?.name ?? '?'), ...(h?.who ?? [])] }); }
    return { id: m.id, ch: m.ch, by: m.by, ...(m.o ? { old: b?.old?.name ?? 'Someone' } : {}), x: b ? b.x : null, ping: !m.o && m.by !== this.pub && this.pings(s, b?.x), f: (b?.f ?? []).map((f, i) => this.files.show(f, i)).filter(Boolean), ts: m.ts, ...(m.end ? { end: m.end } : {}), pin: !!m.pin, ed: !!m.edit, re: [...re.values()] };
  }
  people() { return this.dm.people(picOf); }
  markRead(id, ch) {
    const s = this.srv.get(id), l = s?.st.messages.get(ch); if (!l?.length) return;
    const top = l.reduce((m, x) => Math.max(m, x.rx), 0);
    if ((s.read[ch] ?? 0) >= top) return;
    s.read[ch] = top; this.store.set(`read:${id}`, s.read); this.devices.read(s, ch); this.onChange(id);
  }
  /** Takes over what this person read on another PC: up to the first message that is not covered there. */
  readNow(s) {
    let news = false; for (const [ch, v] of Object.entries(s.readv ?? {})) {
      let top = s.read[ch] ?? 0; const was = top; for (const m of (s.st.messages.get(ch) ?? []).filter((x) => x.rx > was).sort((a, b) => a.rx - b.rx)) if (m.by === this.pub || m.del || m.o || (v[m.feed] ?? 0) >= m.seq) top = m.rx; else break;
      if (top > was) { s.read[ch] = top; news = true; }
    }
    if (news) this.store.set(`read:${s.info.id}`, s.read);
  }
  /**
   * Leaves and removes the server from this PC. The goodbye is kept until a member has it: until then this PC stays in the
   * server's meeting place (unseen, for up to a week, also after a restart), so nobody keeps showing it as a member.
   */
  leave(id, quiet) {
    const s = this.need(id); if (this.voice.me?.srv === id) this.voice.leave();
    let wire = null; if (!quiet && !s.info.pending && s.st.isMember(this.pub) && s.st.owner !== this.pub) { this.write(s, 'leave', {}); wire = s.last; }
    for (const t of Object.values(s.timers)) clearTimeout(t);
    const places = this.privacy.places(s); this.srv.delete(id); this.privacy.forget(id);
    if (wire) { const l = this.store.get('byes', {}); l[id] = { places: places ?? { topic: null, pairs: [] }, wire, feed: s.feed, seq: JSON.parse(wire.p).seq, until: this.now() + 7 * 864e5 }; this.store.set('byes', l); this.byes(); }
    else { const bye = () => { clearTimeout(t); this.leaving.delete(id); this.net.leave(id); }, t = setTimeout(bye, 1200); this.leaving.set(id, bye); }
    this.store.dropServer(id); this.files.sweepSoon(); this.onChange();
  }
  /** Goodbyes not yet delivered: their meeting places are joined (again). */
  byes() {
    const l = this.store.get('byes', {}); this.bye ??= new Map();
    for (const [id, b] of Object.entries(l)) {
      if (b.until < this.now() || this.srv.has(id)) { delete l[id]; this.store.set('byes', l); continue; }
      if (this.bye.has(id)) continue; this.bye.set(id, { ...b, peers: new Set() });
      // The same places as before leaving: in Hidden only those of trusted people. (Older goodbyes kept only the shared place.)
      this.leaving.set(id, () => this.byeDone(id)); this.net.join({ srv: id, ...(b.places ?? { topic: b.topic, pairs: [] }) });
    }
  }
  byeDone(id) {
    const b = this.bye?.get(id); if (!b) return; clearTimeout(b.t); this.bye.delete(id); this.leaving.delete(id);
    const l = this.store.get('byes', {}); delete l[id]; this.store.set('byes', l); this.net.leave(id);
  }
  /** In the meeting place of a server that was left: say who this is, hand over the goodbye, go when a member has it. */
  byeTalk(id, peerId, m) {
    const b = this.bye.get(id); if (!m) return void this.net.send(id, peerId, { k: 'hi', pub: this.pub });
    if (!m || typeof m !== 'object') return;
    // 'no': that member already counts this PC as gone. 'have': it shows how far it has this PC's events.
    if (m.k === 'no') return this.byeDone(id);
    if (m.k !== 'have' || !m.v || typeof m.v !== 'object') return;
    if ((m.v[b.feed] ?? 0) >= b.seq) return this.byeDone(id);
    this.net.send(id, peerId, { k: 'ev', l: [b.wire] }); clearTimeout(b.t); b.t = setTimeout(() => this.byeDone(id), 3000); b.t.unref?.();
  }

  /* ---- talking to other copies ---- */
  send(s, peerId, m) { this.net.send(s.info.id, peerId, m); }
  hello(s, peerId) {
    const m = { k: 'hi', pub: this.pub }, as = this.seenAs(); if (as.hide) m.hide = 1; if (as.st) m.st = as.st;
    if (s.info.seed) m.proof = inviteProof(unb64(s.info.seed), s.info.id, this.pub);
    this.send(s, peerId, m);
  }
  /**
   * Flood protection: far more messages than any normal use (a whole history arriving counts too) from one device, and it is
   * not listened to for 10 minutes, on this device only. Also when it connects again and again. Off in Settings, Privacy.
   */
  flooding(peer) {
    if (this.privacy.prefs.flood === false) return false; const now = this.now(), k = peer.uid; if ((this.cool?.get(k) ?? 0) > now) return true;
    if (now - (peer.since ?? 0) > FLOOD.span) { peer.since = now; peer.count = 0; } if (++peer.count <= FLOOD.most) return false;
    (this.cool ??= new Map()).set(k, now + FLOOD.rest); console.warn('flood: one device is ignored for 10 minutes'); return true;
  }
  peerJoin(id, peerId, userId) {
    if (this.devices.owns(id)) return this.devices.peerJoin(id, peerId, userId); if (this.bye?.has(id)) return this.byeTalk(id, peerId);
    const s = this.srv.get(id); if (!s) return; const now = this.now(), j = (this.joins ??= new Map()), l = (j.get(userId) ?? []).filter((t) => t > now - 60e3); l.push(now); j.set(userId, l);
    if (this.privacy.prefs.flood !== false && ((this.cool?.get(userId) ?? 0) > now || l.length > FLOOD.joins)) { if (l.length > FLOOD.joins) (this.cool ??= new Map()).set(userId, now + FLOOD.rest); return; }
    s.peers.set(peerId, { uid: userId, pub: null, ok: false, vec: {} });
    this.hello(s, peerId); this.onChange(id);
  }
  peerLeave(id, peerId) { if (this.devices.owns(id)) return this.devices.peerLeave(id, peerId); const s = this.srv.get(id); if (s?.peers.delete(peerId)) { this.files.peerLeave(id, peerId); this.bridge.look(s); this.voice.clock(s); this.onChange(id); } }
  data(id, peerId, r, bytes) { if (this.devices.owns(id)) return this.devices.data(peerId, r, bytes); return this.files.data(id, peerId, r, bytes); }

  receive(id, peerId, m) {
    if (this.devices.owns(id)) return this.devices.receive(id, peerId, m); if (this.bye?.has(id)) return this.byeTalk(id, peerId, m);
    const s = this.srv.get(id), peer = s?.peers.get(peerId);
    if (!peer || !m || typeof m !== 'object' || this.flooding(peer)) return;
    if (m.k === 'hi') {
      // The connection already proved who owns `uid`; the key must match it.
      if (!isPub(m.pub) || userIdOf(m.pub) !== peer.uid) return;
      peer.pub = m.pub; peer.proof = typeof m.proof === 'string' ? m.proof : null; peer.hide = m.hide === 1; peer.st = stateNo(m.st);
      return this.greet(s, peerId, peer);
    }
    if (m.k === 'no') {
      if (!s.info.pending) { if (m.why === 'out') { s.problem = 'out'; this.onChange(id); } }
      else { s.problem = m.why === 'old' ? 'old' : 'unknown'; this.onChange(id); }
      return;
    }
    if (!peer.pub) return;
    if (m.k === 'have' && m.v && typeof m.v === 'object') {
      if (s.problem === 'out') s.problem = '';
      if (m.again === true) peer.vec = {};
      this.learn(s, peer, m.v);
      if (peer.ok) this.fill(s, peerId, peer);
      // The other side has something this one lacks: say so, and it sends it.
      if (peer.ok && !m.again && Object.entries(m.v).some(([f, n]) => safeInt(n) && n > (s.heads.get(f)?.seq ?? 0))) this.soon(s, 'want' + peerId, 150, () => { if (s.peers.get(peerId)?.ok) this.send(s, peerId, { k: 'have', v: this.vec(s), again: true }); });
      return;
    }
    if (typeof m.k === 'string' && m.k[0] === 'f') return void (peer.ok && this.files.receive(s, peerId, peer, m));
    if (m.k === 'dm') return void (peer.ok && !s.info.dm && this.dm.asked(peer.pub));
    if (m.k === 'v') return void (peer.ok && this.voice.receive(s, peer, m));
    if (m.k === 'out') return void (peer.ok && this.voice.kicked(s, peer.pub, m));
    if (m.k === 'seen') { const h = m.hide === 1, st = stateNo(m.st); if (peer.hide !== h || (peer.st ?? 0) !== st) { peer.hide = h; peer.st = st; s.nearBy = null; this.bridge.soon(s); this.onChange(id); } return; }
    if (m.k === 'near' || m.k === 'pass' || m.k === 'bring' || m.k === 'busy') return void (peer.ok && this.bridge.receive(s, peerId, peer, m));
    if (m.k === 'want' && peer.ok && Array.isArray(m.l)) {
      const l = m.l.slice(0, CHUNK).map((i) => s.st.byId.get(i)).filter((x) => x?.raw).map((x) => [x.id, x.raw]);
      return void (l.length && this.send(s, peerId, { k: 'text', l }));
    }
    if (m.k === 'text' && Array.isArray(m.l)) {
      let n = 0;
      for (const i of m.l.slice(0, CHUNK)) { const r = Array.isArray(i) && s.st.byId.get(i[0]); if (r && !r.del && r.h && r.raw == null && typeof i[1] === 'string' && i[1].length <= MAX_EVENT && idOf(i[1]) === r.h) { r.raw = i[1]; this.store.setText(id, r.id, i[1]); n++; } }
      if (n) this.onChange(id); return;
    }
    if (m.k === 'ev' && Array.isArray(m.l)) {
      // While joining we know nobody yet. The first event must match the id in the link, and the rest follows from it.
      if (!peer.ok && !s.info.pending) return;
      let fresh = 0, gap = false; const news = [], joining = s.info.pending;
      this.store.tx(() => { for (const w of m.l.slice(0, CHUNK * 2)) { const r = this.accept(s, w); if (r === 'gap') gap = true; else if (r) { fresh++; if (r.t === 'msg' && r.by !== this.pub) news.push(r.id); peer.vec[r.feed] = Math.max(peer.vec[r.feed] ?? 0, r.seq); } } });
      // New events are passed on at once to everyone else here who lacks them, so they also reach people without a line of
      // their own to the writer (in Hidden from strangers that is most people).
      if (fresh) { this.afterNew(s); if (news.length && !joining) this.tellNews(s, news); if (!joining) this.soon(s, 'pass', 80, () => { for (const [id, p] of s.peers) if (p.ok && id !== peerId) this.fill(s, id, p); }); } else if (gap) this.soon(s, 'again', 300, () => { if (s.peers.has(peerId)) this.send(s, peerId, { k: 'have', v: this.vec(s), again: true }); });
      else this.soon(s, 'have', 120, () => this.tellHave(s));
    }
  }

  /** Says what just arrived, for notifications. Only what this person can read and has not read yet. */
  tellNews(s, ids) {
    const l = ids.map((i) => s.st.byId.get(i)).filter((m) => m && !m.del && !m.o && this.visible(s, m.ch) && m.rx > (s.read[m.ch] ?? 0)).sort(order);
    if (l.length) this.onNews(s.info.id, s.st.name || s.info.name, l.map((m) => { const b = this.body(s, m); return { ch: m.ch, ...(s.info.dm ? { dm: true } : {}), ping: this.pings(s, b?.x), channel: s.st.channels.get(m.ch).name, name: s.info.dm ? this.dm.who(s).name : s.st.members.get(m.by)?.name ?? '?', text: b ? words(b.x) || b.f.map((f) => f?.n).filter(Boolean).join(', ') || 'A file' : 'New message' }; }));
  }

  /** Decides whether the other side may read this server. */
  greet(s, peerId, peer) {
    if (s.info.pending && !s.st.owner) { peer.ok = false; this.send(s, peerId, { k: 'have', v: this.vec(s) }); return; }
    if (!s.st.isMember(peer.pub) && peer.proof && s.st.isMember(this.pub)) {
      const inv = [...s.st.invites.values()].find((i) => checkInvite(i.pub, s.info.id, peer.pub, peer.proof));
      if (!inv) return void this.send(s, peerId, { k: 'no', why: 'unknown' });
      if (!s.st.inviteOk(inv.id, this.now())) return void this.send(s, peerId, { k: 'no', why: 'old' });
      this.write(s, 'admit', { who: peer.pub, invite: inv.id, proof: peer.proof });
    }
    if (!s.st.isMember(peer.pub)) { peer.ok = false; if (s.st.isKnown(peer.pub) && s.st.isMember(this.pub)) this.send(s, peerId, { k: 'no', why: 'out' }); return; }
    peer.ok = true;
    this.send(s, peerId, { k: 'have', v: this.vec(s) });
    this.fill(s, peerId, peer);
    this.files.peerReady(s, peerId); this.bridge.look(s); this.voice.tell(s, peerId); if (!s.info.dm) this.dm.met(peer.pub);
    this.onChange(s.info.id);
  }
  vec(s) { const v = {}; for (const [f, h] of s.heads) v[f] = h.seq; return v; }
  learn(s, peer, v) {
    for (const [f, n] of Object.entries(v)) if (safeInt(n)) peer.vec[f] = Math.max(peer.vec[f] ?? 0, n);
    // Remember what each person has, so "waiting for" stays right after a restart.
    const mine = v[s.feed];
    if (safeInt(mine) && mine > (s.known[peer.pub] ?? 0)) { s.known[peer.pub] = mine; this.store.set(`known:${s.info.id}`, s.known); this.onChange(s.info.id); }
  }
  /** Sends everything the other side does not have yet, oldest first. */
  fill(s, peerId, peer) {
    const out = [];
    for (const [feed, h] of s.heads) if (h.seq > (peer.vec[feed] ?? 0)) out.push(...this.store.after(s.info.id, feed, peer.vec[feed] ?? 0, 100_000));
    out.sort(order);
    for (let i = 0; i < out.length; i += CHUNK) this.send(s, peerId, { k: 'ev', l: out.slice(i, i + CHUNK).map(({ p, s: sig, x }) => x == null ? { p, s: sig } : { p, s: sig, x }) });
    for (const [feed, h] of s.heads) peer.vec[feed] = Math.max(peer.vec[feed] ?? 0, h.seq);
  }
  tellHave(s) { const v = this.vec(s); for (const [id, p] of s.peers) if (p.pub) this.send(s, id, { k: 'have', v }); }
  soon(s, key, ms, fn) { clearTimeout(s.timers[key]); s.timers[key] = setTimeout(() => { if (this.srv.has(s.info.id)) fn(); }, ms); s.timers[key].unref?.(); }

  afterNew(s) {
    if (s.readv && !s.info.pending) this.readNow(s);
    // Wait for the whole history: an old part of it can show someone as a member who was removed later.
    if (s.info.pending && s.st.isMember(this.pub) && [...s.peers.values()].some((p) => p.pub && Object.keys(p.vec).length && Object.entries(p.vec).every(([f, n]) => (s.heads.get(f)?.seq ?? 0) >= n))) {
      s.info = { id: s.info.id, topic: s.info.topic, name: s.st.name, dev: s.info.dev }; s.problem = '';
      this.store.putServer(s.info);
      for (const l of s.st.messages.keys()) s.read[l] = Math.max(0, ...s.st.messages.get(l).map((m) => m.rx));
      this.store.set(`read:${s.info.id}`, s.read);
      this.shareProfile(s);
    }
    // Someone may have become a member through news from another person.
    for (const [id, p] of s.peers) if (p.pub && !p.ok && s.st.isMember(p.pub)) this.greet(s, id, p);
    this.soon(s, 'have', 120, () => this.tellHave(s));
    this.soon(s, 'files', 200, () => this.files.wantNew(s));
    // Pass news on to people who could not get it directly. Most already have it by then.
    this.soon(s, 'pass', 1500, () => { for (const [id, p] of s.peers) if (p.ok) this.fill(s, id, p); });
    const missing = () => [...s.st.byId.values()].filter((m) => m.h && m.raw == null && !m.del).slice(0, CHUNK).map((m) => m.id);
    if (missing().length) this.soon(s, 'want', 800, () => { const l = missing(); if (l.length) for (const [id, p] of s.peers) if (p.ok) this.send(s, id, { k: 'want', l }); });
    this.changed(s);
  }
  changed(s) {
    this.privacy.inviteFriends(s); this.privacy.meet(s); // who is a member decides the private meeting places
    for (const [id, p] of s.peers) if (p.ok && !s.st.isMember(p.pub)) { p.ok = false; p.voice = null; p.told = ''; this.send(s, id, { k: 'no', why: 'out' }); }
    this.bridge.look(s); this.voice.check(s); if (this.voice.me?.srv === s.info.id) this.voice.tell(s);
    if (s.st.keys.size) this.soon(s, 'keys', 200 + Math.random() * 1500, () => this.shareKeys(s));
    if (s.st.name && s.st.name !== s.info.name) { s.info.name = s.st.name; this.store.putServer(s.info); }
    this.onChange(s.info.id);
  }

  /* ---- what the window shows ---- */
  view(id, ch, limit = 100) {
    // Locked: only what the lock screen needs. Messages still arrive and calls go on behind it.
    if (this.lock.shut) return { locked: true, lock: this.lock.view(), me: { pub: this.pub, name: this.profile?.name ?? '', color: this.profile?.color ?? 0, status: '', pic: '' }, ready: !!this.profile, servers: [], dms: [], dm: null, server: null, voice: null, devices: null, privacy: null };
    const servers = [...this.srv.values()].filter((s) => !s.info.dm).map((s) => ({ id: s.info.id, name: s.st.name || s.info.name, pic: picOf(s.st.pic), pending: !!s.info.pending, asking: !!(s.info.pending && s.info.via && this.privacy.mode === 'hidden' && !this.privacy.mutual(s.info.via)), alone: this.privacy.alone(s), unread: s.info.pending ? 0 : [...s.st.channels.values()].reduce((n, c) => n + (this.visible(s, c.id) ? this.unread(s, c.id) : 0), 0) }));
    const out = { me: { pub: this.pub, name: this.profile?.name ?? '', color: this.profile?.color ?? 0, status: this.profile?.status ?? '', hide: this.hide, mode: this.presence, state: STATES.includes(this.presence) ? this.presence : '', pic: this.profile?.pic ? idOf(this.profile.pic) : '' }, ready: !!this.profile, servers, dms: this.dm.list(picOf), dm: this.dm.show(), devices: this.devices.view(), privacy: this.privacy.view(), server: null, voice: this.voice.view(), voiceWhy: this.voice.why };
    const s = this.srv.get(id); if (!s || s.info.off) return out; const dm = s.info.dm ? this.dm.who(s) : null;
    const online = new Set([...(this.hide ? [] : [this.pub]), ...[...s.peers.values(), ...s.far.values()].filter((p) => p.ok && !p.hide).map((p) => p.pub)]);
    const channels = [...s.st.channels.values()].filter((c) => this.visible(s, c.id)).sort((a, b) => a.pos - b.pos).map((c) => ({ id: c.id, name: c.name, kind: c.kind, cat: c.cat, topic: c.topic, see: c.see, talk: c.talk, ttl: c.ttl ?? 0, write: s.st.canTalk(this.pub, c.id), unread: this.unread(s, c.id), pings: this.unreadPings(s, c.id), ...(c.kind === 'voice' ? { join: this.voice.may(s, this.pub, c.id), people: this.voice.show(s, c.id), from: this.voice.since(s, c.id) } : {}) }));
    const cur = channels.find((c) => c.id === ch && c.kind === 'text') ?? channels.find((c) => c.kind === 'text');
    const list = cur ? (s.st.messages.get(cur.id) ?? []).filter((m) => !m.del) : [];
    for (const m of list.slice(-Math.min(limit, 100))) if (m.f) this.files.want(s, m);
    const rank = s.st.rank(this.pub), tint = (pub) => pub === s.st.owner ? '#f0a868' : s.st.rolesOf(pub).find((r) => r.color)?.color ?? '';
    const members = [...s.st.members].filter(([, m]) => m.active).map(([pub, m]) => ({ pub, key: personKey(pub), status: m.status ?? '', pic: picOf(m.pic), name: m.name, color: m.color, tint: tint(pub), roles: s.st.rolesOf(pub).map((r) => r.id), below: pub !== s.st.owner && s.st.rank(pub) < rank, owner: pub === s.st.owner, online: online.has(pub), state: !online.has(pub) ? '' : pub === this.pub ? STATES.includes(this.presence) ? this.presence : '' : this.stateOf(pub, [s]), hush: !!m.hush, me: pub === this.pub }))
      .sort((a, b) => b.owner - a.owner || a.name.localeCompare(b.name));
    const who = {}; for (const [pub, m] of s.st.members) who[pub] = { name: m.name, color: m.color, pic: picOf(m.pic), tint: tint(pub), gone: !m.active };
    if (dm) { const w = who[dm.pub], m = members.find((x) => x.pub === dm.pub), o = { name: dm.name, color: dm.color, pic: picOf(dm.pic) }; Object.assign(w, o); Object.assign(m, o, { online: dm.online, state: dm.state }); }
    const readers = cur ? members.filter((m) => !m.me && s.st.canSee(m.pub, cur.id)) : [];
    const mine = list.findLast((m) => m.by === this.pub && m.feed === s.feed && !m.o);
    out.server = { id: s.info.id, name: dm?.name ?? (s.st.name || s.info.name), dm: dm && { pub: dm.pub, name: dm.name, color: dm.color, status: dm.status, online: dm.online, state: dm.state }, pic: picOf(s.st.pic), owner: s.st.owner === this.pub, pending: !!s.info.pending, asking: !!(s.info.pending && s.info.via && this.privacy.mode === 'hidden' && !this.privacy.mutual(s.info.via)), alone: this.privacy.alone(s), problem: s.problem, out: this.isOut(s),
      can: Object.fromEntries(PERMS.map((p) => [p, s.st.can(this.pub, p)])),
      roles: [...s.st.roles.values()].sort((a, b) => b.pos - a.pos).map((r) => ({ id: r.id, name: r.name, color: r.color, perms: [...r.perms], below: r.pos < rank, n: members.filter((m) => r.id === 'all' || m.roles.includes(r.id)).length })), far: new Set([...s.far.values()].map((f) => f.pub)).size, peers: [...s.peers].map(([pid, p]) => ({ id: pid, pub: p.pub, ok: p.ok })),
      channels, channel: cur ?? null, members, who, total: list.length, messages: list.slice(-limit).map((m) => this.show(s, m)),
      delivery: mine ? { id: mine.id, waiting: readers.filter((m) => (s.known[m.pub] ?? 0) < mine.seq).map((m) => m.name), others: readers.length } : null };
    return out;
  }
  /** Does this text mention the person here, by name or with @everyone? */
  pings(s, x) {
    if (!x?.includes('@')) return false; const names = [...s.st.members.values()].filter((m) => m.active).map((m) => m.name), me = s.st.members.get(this.pub)?.name, key = me + '\0' + names.join('\0');
    if (s.at?.key !== key) s.at = { key, re: atNames(names), seen: new Map() }; let r = s.at.seen.get(x); if (r === undefined) { if (s.at.seen.size > 5000) s.at.seen.clear(); s.at.seen.set(x, r = mentions(x, s.at.re, me)); } return r;
  }
  unreadPings(s, ch) { const r = s.read[ch] ?? 0; return (s.st.messages.get(ch) ?? []).reduce((n, m) => n + (m.rx > r && m.by !== this.pub && !m.del && !m.o && this.pings(s, this.body(s, m)?.x)), 0); }
  unread(s, ch) { const r = s.read[ch] ?? 0; return (s.st.messages.get(ch) ?? []).reduce((n, m) => n + (m.rx > r && m.by !== this.pub && !m.del && !m.o), 0); }
}
export { DM, TAG };
