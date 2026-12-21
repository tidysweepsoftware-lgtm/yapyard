// One person on several PCs. All of them hold the same account key, are equal, and keep each other up to date without a server.
//
// Adding a PC: the old one shows a code that works once and for 24 hours. Both make the same secret meeting place from it, prove to each
// other that they know it, and the old one hands over a locked copy of the account. The code itself never travels.
// With an authenticator turned on, the new device must also give its six digits (or a backup code), and the old one checks them.
// Afterwards they meet in a place only this account's key leads to. Messages come through the servers as for everyone else.
// What belongs to the person is told here: which servers and private chats there are, what is read, the profile, blocked people.
import crypto from 'node:crypto';
import { b64, idOf, rid, sha, unb64 } from './crypto.js';
import { cleanName } from './server-state.js';
import { deviceChanges } from './protection.js';
import * as totp from './totp.js';

export const DAY = 24 * 3600e3, PIECE = 256 * 1024, HOME = 'my-devices';
const ABC = '0123456789ABCDEFGHJKMNPQRSTVWXYZ', LEN = 16, AT_ONCE = 4, MOST = 4e9, SLOW = 45_000, TRIES = 5;
const oops = (m) => Object.assign(new Error(m), { shown: true });
const num = (n) => Number.isSafeInteger(n) && n >= 0, obj = (x) => x && typeof x === 'object' && !Array.isArray(x);
const cleanTrust = (o) => Object.fromEntries(Object.entries(o).slice(0, 2000).filter(([p, t]) => /^[A-Za-z0-9_-]{43}\.[A-Za-z0-9_-]{43}$/.test(p) && obj(t)).map(([p, t]) => [p, { me: t.me === true, them: t.them === true, at: num(t.at) ? t.at : 0, name: cleanName(t.name ?? '') }]));
const same = (a, b) => { const x = Buffer.from(String(a)), y = Buffer.from(String(b)); return x.length === y.length && crypto.timingSafeEqual(x, y); };

/** 80 random bits, in letters and numbers that cannot be mixed up. */
export const makeCode = () => [...crypto.randomBytes(LEN)].map((b) => ABC[b & 31]).join('');
export const showCode = (c) => c.match(/.{4}/g).join('-');
export function readCode(t) { const c = String(t).toUpperCase().replace(/[^0-9A-Z]/g, '').replace(/O/g, '0').replace(/[IL]/g, '1'); return c.length === LEN && [...c].every((x) => ABC.includes(x)) ? c : null; }
export function codeKeys(code) {
  const k = crypto.scryptSync(code, 'yapyard-add-pc-1', 32, { N: 2 ** 15, r: 8, p: 1, maxmem: 2 ** 26 }), part = (x, n = 32) => crypto.createHmac('sha256', k).update(x).digest().subarray(0, n), topic = b64(part('place', 16));
  return { topic, room: 'add-' + idOf(topic), proof: (...l) => b64(crypto.createHmac('sha256', part('proof')).update(JSON.stringify(l)).digest()), box: (...l) => crypto.createHmac('sha256', part('box')).update(JSON.stringify(l)).digest() };
}
const lock = (key, data) => { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key, iv); return Buffer.concat([iv, c.update(data), c.final(), c.getAuthTag()]); };
const unlock = (key, box) => { const d = crypto.createDecipheriv('aes-256-gcm', key, box.subarray(0, 12), { authTagLength: 16 }); d.setAuthTag(box.subarray(-16)); return Buffer.concat([d.update(box.subarray(12, -16)), d.final()]); };

export class Devices {
  /** `copy()` gives the account as bytes, `adopt(bytes, device)` takes it over, `wipe()` removes the account from this PC, `added(name)` tells the person. */
  constructor(node, { name = 'PC', copy, adopt, wipe, added } = {}) {
    Object.assign(this, { node, copy, adopt, wipe, added }); this.peers = new Map(); this.give = null; this.take = null;
    this.mine = { on: false, list: {}, srv: {}, t: {}, ...node.store.get('devices', {}) };
    if (!this.mine.id) { this.mine.id = rid(6); this.mine.list[this.mine.id] = { name: cleanName(name) || 'PC', at: node.now() }; }
    // fa: this device asks for the authenticator code before it hands over the account. Devices with older versions do not.
    if (!this.mine.list[this.mine.id].fa) { this.mine.list[this.mine.id].fa = 1; this.save(); } this.code = node.store.get('addpc', null);
  }
  save() { this.node.store.set('devices', this.mine); }
  get place() { return b64(crypto.createHmac('sha256', sha('yapyard-my-devices-1|' + this.node.jwk.d)).update('place').digest().subarray(0, 16)); }
  owns(room) { return room === HOME || room === this.give?.keys.room || room === this.take?.keys.room; }
  now() { return this.node.now(); }

  start() { this.peers.clear(); if (this.mine.on) this.node.net.join({ srv: HOME, topic: this.place }); if (this.code) this.offer(); if (this.take && this.take.st !== 'done') this.node.net.join({ srv: this.take.keys.room, topic: this.take.keys.topic }); }
  stop() { clearTimeout(this.timer); clearTimeout(this.end); clearTimeout(this.slow); }
  turnOn() { if (this.mine.on) return; this.mine.on = true; this.look(true); this.save(); this.node.net.join({ srv: HOME, topic: this.place }); }

  /* ---- the old PC: showing a code ---- */
  newCode() { this.stopCode(); this.code = { code: makeCode(), until: this.now() + DAY, by: null }; this.node.store.set('addpc', this.code); this.offer(); this.node.onChange(); return showCode(this.code.code); }
  stopCode() { clearTimeout(this.end); if (this.give) this.node.net.leave(this.give.keys.room); this.give = null; this.code = null; this.node.store.set('addpc', null); this.node.onChange(); }
  offer() {
    const left = this.code.until - this.now(); if (left <= 0 || left > DAY) return this.stopCode();
    this.give ??= { keys: codeKeys(this.code.code), st: 'wait', part: 0 }; clearTimeout(this.end); this.end = setTimeout(() => this.stopCode(), left); this.end.unref?.(); this.node.net.join({ srv: this.give.keys.room, topic: this.give.keys.topic });
  }
  async asked(id, peer, m) {
    const g = this.give, n = this.node; if (!g || typeof m.n !== 'string' || m.n.length > 40 || typeof m.name !== 'string' || this.code.until <= this.now()) return;
    if (!same(m.mac, g.keys.proof('new', peer.uid, n.uid, m.n, m.name))) return;
    // The first PC that proves it knows the code is the only one that can use it.
    if (this.code.by && this.code.by !== peer.uid) return void n.net.send(g.keys.room, id, { k: 'used' }); this.look(true); this.save(); if (!this.code.by) { this.code.by = peer.uid; n.store.set('addpc', this.code); }
    Object.assign(g, { part: 0, peer: id, uid: peer.uid, n: m.n, name: cleanName(m.name) || 'PC' });
    // The authenticator code is checked here, on the device that has the account, so a changed app on the new one cannot skip it.
    if (this.fa().on && g.ok !== peer.uid) { g.st = 'otp'; n.onChange(); return void n.net.send(g.keys.room, id, { k: 'otp?', mac: g.keys.proof('otp?', n.uid, peer.uid, m.n) }); }
    return this.hand(id);
  }
  async hand(id) {
    const g = this.give, n = this.node; g.st = 'copy'; n.onChange();
    const box = lock(g.keys.box(g.uid, n.uid, g.n), await this.copy()), h = b64(sha(box)); if (this.give !== g || g.peer !== id) return; g.box = box;
    n.net.send(g.keys.room, id, { k: 'copy', size: box.length, h, mac: g.keys.proof('old', n.uid, g.uid, g.n, box.length, h) });
  }
  /** The new device's answer. Five wrong ones and the code is used up. */
  otp(id, m) {
    const g = this.give, n = this.node; if (g?.st !== 'otp' || g.peer !== id || typeof m.c !== 'string' || m.c.length > 20 || !same(m.mac, g.keys.proof('otp', g.uid, n.uid, g.n, m.c))) return;
    if (this.faCheck(m.c)) { g.ok = g.uid; return void this.hand(id).catch((e) => { console.error('copy', e); g.st = 'wait'; n.onChange(); }); }
    this.code.wrong = (this.code.wrong ?? 0) + 1; n.store.set('addpc', this.code);
    if (this.code.wrong >= TRIES) { n.net.send(g.keys.room, id, { k: 'locked' }); return void setTimeout(() => this.stopCode(), 300); }
    n.net.send(g.keys.room, id, { k: 'otp-no', left: TRIES - this.code.wrong }); n.onChange();
  }
  async piece(id, m) {
    const g = this.give; if (!g?.box || g.peer !== id || !num(m.i) || typeof m.r !== 'string' || m.r.length > 20 || m.i * PIECE >= g.box.length) return;
    await this.node.net.data(g.keys.room, id, m.r, g.box.subarray(m.i * PIECE, (m.i + 1) * PIECE)); if (this.give !== g) return;
    g.part = Math.max(g.part, Math.min(1, (m.i + 1) * PIECE / g.box.length)); if (g.part === 1) this.turnOn(); this.node.onChange();
  }
  /** The new PC has everything. The code is used up. */
  handed(m) {
    const g = this.give; if (!g?.box) return; const name = g.name; if (typeof m.id === 'string' && /^[\w-]{8}$/.test(m.id)) this.mine.list[m.id] ??= { name, at: this.now() };
    this.save(); this.stopCode(); this.turnOn(); this.added?.(name);
  }

  /* ---- the new PC: using a code ---- */
  use(text) {
    const code = readCode(text); if (!code) throw oops('This code is not complete. It has 16 letters and numbers.');
    this.drop(); this.take = { code, keys: codeKeys(code), st: 'look', part: 0, n: rid(12) }; this.node.net.join({ srv: this.take.keys.room, topic: this.take.keys.topic });
    this.slow = setTimeout(() => { if (this.take?.st === 'look') { this.take.late = true; this.node.onChange(); } }, SLOW); this.slow.unref?.(); this.node.onChange();
  }
  /** The other device asks for the authenticator code. */
  asksOtp(id, peer, m) {
    const t = this.take; if (!t || (t.st !== 'look' && t.st !== 'otp-wait') || !same(m.mac, t.keys.proof('otp?', peer.uid, this.node.uid, t.n))) return;
    clearTimeout(this.slow); Object.assign(t, { st: 'otp', peer: id, uid: peer.uid, late: false }); this.node.onChange();
  }
  answer(text) {
    const t = this.take, c = String(text ?? '').replace(/\s/g, '').toUpperCase(); if (t?.st !== 'otp') throw oops('Your other device is not asking for a code right now.');
    if (!/^\d{6}$/.test(c) && !totp.readBackup(c)) throw oops('Type the 6 digits from Google Authenticator, or one of your backup codes.');
    t.st = 'otp-wait'; this.node.net.send(t.keys.room, t.peer, { k: 'otp', c, mac: t.keys.proof('otp', this.node.uid, t.uid, t.n, c) }); this.node.onChange();
  }
  drop() { clearTimeout(this.slow); if (this.take && this.take.st !== 'done') { this.node.net.leave(this.take.keys.room); this.take = null; this.node.onChange(); } }
  fail(err) { this.drop(); this.take = { keys: { room: '' }, st: 'done', err }; this.node.onChange(); }
  offered(id, peer, m) {
    const t = this.take, n = this.node; if (!t || t.st === 'done' || !num(m.size) || m.size < 30 || m.size > MOST || typeof m.h !== 'string') return;
    if (!same(m.mac, t.keys.proof('old', peer.uid, n.uid, t.n, m.size, m.h))) return;
    Object.assign(t, { st: 'copy', peer: id, uid: peer.uid, size: m.size, h: m.h, got: [], next: 0, have: 0, part: 0, turn: rid(4) }); for (let i = 0; i < AT_ONCE; i++) this.more(); n.onChange();
  }
  more() { const t = this.take; if (t.next * PIECE >= t.size) return; const i = t.next++; this.node.net.send(t.keys.room, t.peer, { k: 'fq', r: `${t.turn}.${i}`, i }); }
  async data(id, r, bytes) {
    const t = this.take; if (t?.st !== 'copy' || id !== t.peer) return; const [turn, n] = String(r).split('.'), i = Number(n); if (turn !== t.turn || !num(i) || i >= t.next || t.got[i] || bytes.length !== Math.min(PIECE, t.size - i * PIECE)) return;
    t.got[i] = Buffer.from(bytes); t.have += bytes.length; t.part = t.have / t.size; this.node.onChange(); if (t.have < t.size) return this.more();
    t.st = 'open'; const all = Buffer.concat(t.got); t.got = [];
    if (b64(sha(all)) !== t.h) return this.fail('The copy arrived damaged. Try again with a new code.');
    const me = { id: rid(6), name: this.mine.list[this.mine.id].name, at: this.now() };
    try { const plain = unlock(t.keys.box(this.node.uid, t.uid, t.n), all); await this.adopt(plain, me); } catch (e) { console.error('take over', e); return this.fail('The account could not be taken over. Try again with a new code.'); }
    this.node.net.send(t.keys.room, id, { k: 'thanks', id: me.id }); t.st = 'done'; this.node.onChange();
  }

  /* ---- talking ---- */
  peerJoin(room, id, uid) {
    if (room === HOME) { if (uid !== this.node.uid) return; this.peers.set(id, { uid, dev: null }); return this.tell(id); }
    const g = room === this.give?.keys.room ? this.give : this.take; (g.ps ??= new Map()).set(id, { uid });
    if (g === this.take && g.st === 'look') { const name = this.mine.list[this.mine.id].name; this.node.net.send(room, id, { k: 'add', n: g.n, name, mac: g.keys.proof('new', this.node.uid, uid, g.n, name) }); }
  }
  peerLeave(room, id) {
    if (room === HOME) { if (this.peers.delete(id)) this.node.onChange(); return; }
    const g = room === this.give?.keys.room ? this.give : this.take; g?.ps?.delete(id); if (g?.peer !== id) return;
    // The line broke in between. Both go back one step and start the copy again when they meet.
    if (['copy', 'otp', 'otp-wait'].includes(g.st)) { Object.assign(g, { st: g === this.give ? 'wait' : 'look', peer: null, box: null, part: 0 }); if (g === this.take) g.n = rid(12); this.node.onChange(); }
  }
  receive(room, id, m) {
    if (!obj(m)) return;
    if (room !== HOME) {
      const g = room === this.give?.keys.room ? this.give : this.take, peer = g?.ps?.get(id); if (!peer) return;
      if (g === this.give) { if (m.k === 'add') this.asked(id, peer, m).catch((e) => { console.error('copy', e); g.st = 'wait'; this.node.onChange(); }); else if (m.k === 'fq') this.piece(id, m).catch(() => {}); else if (m.k === 'otp') this.otp(id, m); else if (m.k === 'thanks' && g.peer === id) this.handed(m); }
      else if (m.k === 'copy') this.offered(id, peer, m); else if (m.k === 'otp?') this.asksOtp(id, peer, m);
      else if (m.k === 'otp-no' && this.take?.st === 'otp-wait' && this.take.peer === id) { Object.assign(this.take, { st: 'otp', left: num(m.left) ? m.left : 0 }); this.node.onChange(); }
      else if (m.k === 'locked') this.fail('Too many wrong codes. Make a new code on your other device and try again.');
      else if (m.k === 'used') this.fail('This code was already used. Make a new one on your other PC.'); return;
    }
    const p = this.peers.get(id); if (!p) return; if (m.k === 'me') this.learn(p, m); else if (m.k === 'read') this.readThere(m); else if (m.k === 'call') this.calling(m);
  }
  all(m) { for (const id of this.peers.keys()) this.node.net.send(HOME, id, m); }

  /* ---- staying the same ---- */
  /** Called after every change. Notes what is new here and tells the other PCs. */
  soon() { if (!this.mine.on || this.out) return; clearTimeout(this.timer); this.timer = setTimeout(() => { if (this.look()) { this.save(); this.tell(); } }, 400); this.timer.unref?.(); }
  /** Compares what is here with what was noted last. */
  look(quiet) {
    let news = false; const n = this.node, now = this.now(), l = this.mine.srv;
    for (const s of n.srv.values()) { if (s.info.pending) continue; const o = l[s.info.id], open = s.info.dm ? !!s.info.open : undefined; if (!o || o.gone || o.open !== open) { l[s.info.id] = { t: now, ...(s.info.dm ? { open } : {}) }; news = true; } }
    for (const [id, o] of Object.entries(l)) if (!o.gone && !n.srv.has(id)) { l[id] = { t: now, gone: true }; news = true; }
    for (const [k, v] of [['profile', n.profile], ['private', n.store.get('private', null)], ['trust', n.store.get('trust', null)], ['presence', n.store.get('presence', null)]]) { const h = v ? idOf(JSON.stringify(v)) : ''; if (h && this.mine.t[k]?.h !== h) { this.mine.t[k] = { h, t: quiet ? 1 : now }; news = true; } }
    return news;
  }
  state() {
    const n = this.node, srv = {}, read = {}; for (const [id, o] of Object.entries(this.mine.srv)) { const s = n.srv.get(id); if (o.gone) srv[id] = o; else if (s) { srv[id] = { ...o, topic: s.info.topic, name: s.info.name, ...(s.info.dm ? { dm: s.info.dm, peer: s.info.peer } : {}) }; if (s.readv) read[id] = s.readv; } }
    const fa = this.fa(); return { k: 'me', dev: this.mine.id, list: this.mine.list, srv, read, profile: n.profile, private: n.store.get('private', null), trust: n.store.get('trust', null), presence: n.store.get('presence', null), twofa: fa, t: { profile: this.mine.t.profile?.t ?? 0, private: this.mine.t.private?.t ?? 0, trust: this.mine.t.trust?.t ?? 0, presence: this.mine.t.presence?.t ?? 0, twofa: fa.t ?? 0 } };
  }
  tell(only) { if (this.look()) this.save(); const m = this.state(); if (only) this.node.net.send(HOME, only, m); else this.all(m); }
  learn(p, m) {
    const n = this.node, me = this.mine, before = JSON.stringify(me.list), known = { ...me.list }; let news = false; if (typeof m.dev !== 'string' || !obj(m.list) || !obj(m.srv)) return;
    for (const [id, d] of Object.entries(m.list).slice(0, 50)) if (/^[\w-]{8}$/.test(id) && obj(d) && num(d.at)) { const o = me.list[id], gone = Math.max(o?.gone ?? 0, num(d.gone) ? d.gone : 0); me.list[id] = { name: o && id === me.id ? o.name : cleanName(d.name) || 'PC', at: d.at, ...(gone ? { gone } : {}), ...(o?.fa || d.fa === 1 ? { fa: 1 } : {}) }; }
    p.dev = m.dev; if (me.list[me.id].gone) { this.save(); this.out = true; return void this.wipe?.(); }
    if (me.list[m.dev]?.gone) { this.save(); return this.node.onChange(); } // it learns the same from us and goes
    const added = deviceChanges(known, me.list, me.id).filter(e => e.kind === 'added');
    if (added.length && this.give) this.stopCode();
    for (const [id, o] of Object.entries(obj(m.read) ? m.read : {})) this.keepRead(id, o);
    if (this.look()) this.save();
    for (const [id, o] of Object.entries(m.srv).slice(0, 2000)) if (/^[\w-]{22}$/.test(id) && obj(o) && num(o.t) && o.t > (me.srv[id]?.t ?? 0) && o.t < this.now() + DAY) { this.follow(id, o); news = true; }
    for (const k of ['profile', 'private', 'trust', 'presence']) if (obj(m[k]) && num(m.t?.[k]) && m.t[k] > (me.t[k]?.t ?? 0) && m.t[k] < this.now() + DAY) try {
      // Whom this account trusts is the same on all its devices: the private meeting places follow at once.
      if (k === 'profile') n.setProfile(m.profile); else if (k === 'presence') n.setPresence(m.presence.hide === true ? 'off' : ['away', 'dnd'].includes(m.presence.mode) ? m.presence.mode : 'on'); else if (k === 'trust') { n.store.set('trust', cleanTrust(m.trust)); n.privacy.meetAll(); } else this.follow2(m.private); const v = k === 'profile' ? n.profile : n.store.get(k, null); me.t[k] = { h: idOf(JSON.stringify(v)), t: m.t[k] }; news = true;
    } catch (e) { console.warn('from my other PC', e.message); }
    if (this.faLearn(m.twofa, m.t?.twofa)) news = true;
    this.save();
    for (const { id } of added) this.added?.(me.list[id].name);
    if (news || before !== JSON.stringify(me.list)) this.tell(); n.onChange();
  }
  /** A server or private chat was added or left on the other PC. */
  follow(id, o) {
    const n = this.node, s = n.srv.get(id), note = { t: o.t, ...(o.gone ? { gone: true } : 'open' in o ? { open: !!o.open } : {}) };
    if (o.gone) { if (s) n.leave(id, true); this.mine.srv[id] = note; return; }
    if (Array.isArray(o.dm)) {
      const pub = o.dm.find((x) => x !== n.pub); if (!pub || !n.dm.fits(id, pub)) return; const c = s ?? n.dm.ensure(pub); if (!c.info.peer?.name && typeof o.peer?.name === 'string') c.info.peer = { name: cleanName(o.peer.name), color: Number(o.peer.color) || 0 };
      n.dm.save(c, { open: !!o.open, ...(o.open ? {} : { shut: c.st.messages.get('dm')?.reduce((m, x) => Math.max(m, x.rx), 0) ?? 0 }) }); n.readNow(c);
    } else if (!s) {
      if (typeof o.topic !== 'string' || unb64(o.topic).length !== 16) return;
      // Like joining with a link, only that no invitation is needed: this person is a member already.
      const info = { id, topic: o.topic, name: cleanName(o.name), pending: true, dev: rid(6) }; n.leaving.get(id)?.(); n.store.putServer(info); n.privacy.meet(n.load(info));
    }
    this.mine.srv[id] = note;
  }
  follow2(v) {
    const n = this.node, l = (Array.isArray(v.blocked) ? v.blocked : []).filter((x) => typeof x === 'string').slice(0, 500), was = n.dm.prefs.blocked;
    for (const pub of l) if (!was.includes(pub)) n.dm.block(pub, true); for (const pub of was) if (!l.includes(pub)) n.dm.block(pub, false);
    n.dm.put({ allow: v.allow !== false, blocked: l, names: obj(v.names) ? Object.fromEntries(Object.entries(v.names).map(([k, x]) => [k, cleanName(x)])) : {} });
  }
  /* What is read is told as "up to this message of each person's list", because every PC numbers what arrives in its own way. */
  read(s, ch) {
    if (!this.mine.on) return; const v = {}; for (const m of s.st.messages.get(ch) ?? []) if (m.rx <= s.read[ch]) v[m.feed] = Math.max(v[m.feed] ?? 0, m.seq);
    (s.readv ??= {})[ch] = v; this.node.store.set(`readv:${s.info.id}`, s.readv); this.all({ k: 'read', srv: s.info.id, v: { [ch]: v } });
  }
  keepRead(id, o) {
    if (!/^[\w-]{22}$/.test(id) || !obj(o)) return false; const s = this.node.srv.get(id), have = s?.readv ?? this.node.store.get(`readv:${id}`, {}); let news = false;
    for (const [ch, v] of Object.entries(o).slice(0, 1000)) if (ch.length <= 24 && obj(v)) for (const [f, q] of Object.entries(v)) if (num(q) && f.length < 120 && q > (have[ch]?.[f] ?? 0)) { (have[ch] ??= {})[f] = q; news = true; }
    if (news) { this.node.store.set(`readv:${id}`, have); if (s) { s.readv = have; this.node.readNow(s); } } return news;
  }
  readThere(m) { if (typeof m.srv === 'string' && this.keepRead(m.srv, m.v)) this.node.onChange(m.srv); }
  /** In a call only one of the PCs at a time, the one that joined last. */
  call(at) { if (this.mine.on) this.all({ k: 'call', at }); }
  calling(m) { const v = this.node.voice.me; if (v && num(m.at) && m.at > v.at) this.node.voice.leave('You joined a call on your other PC, so this one left.'); }

  /* ---- the authenticator (2FA). It belongs to the account: every device of it has the same and can check a code. ---- */
  fa() { return this.node.store.get('twofa', null) ?? { on: false, t: 0 }; }
  faPut(v) { this.node.store.set('twofa', { ...v, t: Math.max(this.now(), (this.fa().t ?? 0) + 1) }); this.tell(); this.node.onChange(); }
  faLearn(v, t) {
    if (!obj(v) || !num(t) || t <= (this.fa().t ?? 0) || t > this.now() + DAY || v.t !== t) return false;
    if (v.on !== true) this.node.store.set('twofa', { on: false, t });
    else if (typeof v.key === 'string' && totp.fromB32(v.key)?.length === 20 && Array.isArray(v.backup) && v.backup.length <= totp.BACKUPS && v.backup.every((x) => typeof x === 'string' && x.length === 43))
      this.node.store.set('twofa', { on: true, key: v.key, backup: v.backup, last: Math.max(num(v.last) ? v.last : -1, this.fa().last ?? -1), t });
    else return false; return true;
  }
  /** A six-digit code (each works once) or a backup code (then it is used up). */
  faCheck(text) {
    const f = this.fa(); if (!f.on) return false; const s = totp.check(f.key, text, this.now(), f.last ?? -1);
    if (s >= 0) { this.node.store.set('twofa', { ...f, last: s }); return true; }
    const i = totp.findBackup(f.backup, text); if (i < 0) return false; this.faPut({ ...f, backup: f.backup.filter((_, k) => k !== i) }); return true;
  }
  /** Turning it on, step one: a new key for the authenticator app. Nothing changes until a code from it is typed. */
  faStart() { const key = totp.newKey(); this.faNew = { key, until: this.now() + 15 * 60e3 }; return { key: totp.showKey(key), link: totp.link(key, this.node.profile?.name) }; }
  faConfirm(text) {
    const k = this.faNew; if (!k || k.until < this.now()) throw oops('This took too long. Start again.'); const s = totp.check(k.key, text, this.now());
    if (s < 0) throw oops('That code does not fit. Check that the app shows Yapyard and type the code it shows now.');
    const b = totp.backups(); this.faNew = null; this.faPut({ on: true, key: k.key, backup: b.kept, last: s }); return b.shown;
  }
  faOff(text) { if (!this.faCheck(text)) throw oops('That code does not fit.'); this.faPut({ on: false }); }
  faBackups(text) { if (!this.faCheck(text)) throw oops('That code does not fit.'); const b = totp.backups(); this.faPut({ ...this.fa(), backup: b.kept }); return b.shown; }
  faView() { const f = this.fa(); return { on: !!f.on, left: f.backup?.length ?? 0, old: this.others().filter(([, d]) => !d.fa).map(([, d]) => d.name) }; }

  /* ---- the list ---- */
  remove(id) { const d = this.mine.list[id]; if (!d || id === this.mine.id) return; d.gone = this.now(); this.save(); this.tell(); this.node.onChange(); }
  rename(name) { name = cleanName(name); if (!name) throw oops('Enter a name.'); const d = this.mine.list[this.mine.id]; d.name = name; this.save(); this.tell(); this.node.onChange(); }
  /** Takes the account off this PC. The others stay. */
  leave() { if (!this.others().length) throw oops('This is the only PC with your account.'); this.mine.list[this.mine.id].gone = this.now(); this.save(); this.tell(); this.out = true; setTimeout(() => this.wipe?.(), 600); }
  others() { return Object.entries(this.mine.list).filter(([id, d]) => id !== this.mine.id && !d.gone); }
  view() {
    const on = new Set([...this.peers.values()].map((p) => p.dev)), g = this.give, t = this.take;
    return { list: [[this.mine.id, this.mine.list[this.mine.id]], ...this.others()].map(([id, d]) => ({ id, name: d.name, at: d.at, me: id === this.mine.id, online: id === this.mine.id || on.has(id) })), code: g && this.code ? { x: showCode(this.code.code), until: this.code.until, st: g.st, part: g.part, name: g.name } : null, take: t ? { st: t.st, part: t.part, late: !!t.late, err: t.err ?? '', left: t.left ?? null } : null, fa: this.faView() };
  }
}
