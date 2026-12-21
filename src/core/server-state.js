// Turns a server's signed events into what people see. Every member's app runs the same rules over
// the same events in the same order, so everyone ends up with the same server.
import { checkInvite, idOf, isPub } from './crypto.js';

export const LIMIT = { msg: 4000, name: 40, channel: 32, topic: 300, status: 60, roles: 250, emoji: 20 };
export const COLORS = 8;
/** Everything a role can allow. */
export const PERMS = ['send', 'files', 'pin', 'delete', 'join', 'share', 'sound', 'mute', 'invite', 'channels', 'roles', 'remove'];
export const EVERYONE = ['send', 'files', 'join', 'share', 'sound', 'invite'];
export const MODERATOR = PERMS.filter((p) => p !== 'roles');
/** Disappearing messages: how long a message stays, in seconds, counted from when it was written. 0 is off. */
export const TTLS = [3600, 86400, 604800];
const ttlOk = (v) => v === 0 || TTLS.includes(v);

const str = (v, max) => typeof v === 'string' && v.length > 0 && v.length <= max;
export const cleanName = (s, max = LIMIT.name) => [...String(s ?? '').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim()].slice(0, max).join('').trim();
export const isEmoji = (e) => typeof e === 'string' && e.length <= 32 && /^[\p{Emoji}\p{Emoji_Component}\u200d\ufe0f]+$/u.test(e) && !/^[\d#*]+$/.test(e);
export const order = (a, b) => a.lam - b.lam || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
/** The place in a channel. Messages from Discord (`o` is when they were written there) go between the others by time. */
const before = (a, b) => a.o && b.o ? a.o - b.o || order(a, b) : a.o || b.o ? (a.o || a.at) - (b.o || b.at) : order(a, b);
const shorts = new Map();
/** A short name for one person's list of events. */
export const feedKey = (feed) => { let k = shorts.get(feed); if (!k) shorts.set(feed, k = idOf(feed).slice(0, 12)); return k; };
/** One person in a channel's list of who may come in. Roles have their own ids, and those never start with @. */
const persons = new Map();
export const personKey = (pub) => { let k = persons.get(pub); if (!k) persons.set(pub, k = '@' + idOf(pub)); return k; };
const idList = (v) => v === null ? null : Array.isArray(v) && v.length <= LIMIT.roles && v.every((x) => str(x, 24)) ? [...new Set(v)] : undefined;

export class ServerState {
  /** `dm` makes it a private chat: { people, names }. Two members, one channel, and nobody can change that. */
  constructor(id, dm = null) { this.id = id; this.dm = dm; this.binds = new Map(); this.last = null; this.now = Date.now; this.reset(); }
  reset() {
    this.name = ''; this.pic = null; this.owner = null; this.topic = null; this.again = false;
    this.channels = new Map(); this.members = new Map(); this.invites = new Map();
    this.roles = new Map([['all', { id: 'all', name: 'Everyone', color: '', perms: new Set(EVERYONE), pos: 0 }]]);
    this.messages = new Map(); this.byId = new Map(); this.keys = new Map(); this.ends = new Set();
    this.top = new Map(); this.erased = [];
    if (this.dm) {
      this.roles.get('all').perms = new Set(['send', 'files', 'pin']);
      for (const p of this.dm.people) this.members.set(p, { name: this.dm.names[p] || '?', color: 0, active: true, since: 0, roles: new Set() });
      this.channels.set('dm', { id: 'dm', name: '', kind: 'text', cat: '', topic: '', pos: 0, see: null, talk: null, gone: false, ttl: 0 });
    }
  }

  /* ---- who may do what ---- */
  isMember(pub) { return this.members.get(pub)?.active === true; }
  /** True for everyone who was ever let in, so old messages of people who left still arrive. */
  isKnown(pub) { return this.members.has(pub); }
  rolesOf(pub) { return [...this.members.get(pub)?.roles ?? []].map((r) => this.roles.get(r)).filter(Boolean).sort((a, b) => b.pos - a.pos); }
  can(pub, what) {
    if (!this.isMember(pub)) return false;
    return pub === this.owner || this.roles.get('all').perms.has(what) || this.rolesOf(pub).some((r) => r.perms.has(what));
  }
  rank(pub) { return pub === this.owner ? Infinity : this.rolesOf(pub)[0]?.pos ?? 0; }
  allowed(pub, list) { return list === null || pub === this.owner || list.some((r) => r[0] === '@' ? r === personKey(pub) : this.roles.has(r) && this.members.get(pub)?.roles.has(r)); }
  /** A disappearing message whose time is up: its text and files are erased, as if deleted, and cannot come back. */
  gone(m) { if (!m.del) { this.dropText(m); m.del = true; m.pin = null; } this.ends.delete(m); }
  /** Erases what is due. True when something went. */
  expire(now = this.now()) { let n = 0; for (const m of this.ends) if (m.del) this.ends.delete(m); else if (m.end <= now) { this.gone(m); n++; } return n > 0; }
  /** Erases the text a message has now. */
  dropText(m) {
    for (const t of [m, m.edit]) if (t && !t.del) { t.x = t.raw = t.body = null; this.erased.push(t.id); }
    if (m.edit) m.edit.del = true; m.h = null;
  }
  /** A new picture for a person or the server. The old one is erased from every PC. */
  setPic(to, e) {
    const old = to.pic; if (old) { old.del = true; old.raw = null; this.erased.push(old.id); } to.pic = null;
    if (e.b.h) this.byId.set(e.id, to.pic = { id: e.id, lam: e.lam, ch: null, by: e.by, f: 0, h: e.b.h, raw: e.x ?? null, re: new Map(), del: false });
  }
  /** Someone who left or was removed has to be let into private channels again. */
  strike(pub) { const k = personKey(pub), f = (l) => l?.includes(k) ? l.filter((x) => x !== k) : l; for (const c of this.channels.values()) { c.see = f(c.see); c.talk = f(c.talk); } }
  canSee(pub, ch) { const c = this.channels.get(ch); return !!c && this.isMember(pub) && this.allowed(pub, c.see); }
  canTalk(pub, ch) { return this.canSee(pub, ch) && this.can(pub, 'send') && this.allowed(pub, this.channels.get(ch).talk); }
  inviteOk(id, ts) { const i = this.invites.get(id); return !!i && !i.off && (!i.exp || ts <= i.exp); }
  proofOk(inviteId, who, proof) { const i = this.invites.get(inviteId); return !!i && checkInvite(i.pub, this.id, who, proof); }

  /* ---- running the events ----
     Losing power must not be dodged by back-dating. An event that takes power away says how much of the person's
     list its writer had seen (`upto`). Anything beyond that counts as written after it, whatever its own clock says. */
  rebuild(events) {
    this.binds = new Map();
    do this.reset(); while (!this.run(events));
    this.last = events.at(-1) ?? null;
  }
  run(events) {
    for (const c of this.binds.values()) { c.wait = []; c.done = false; }
    const step = (e) => {
      for (const c of this.binds.values()) if (!c.done && c.id !== e.id && c.who.has(e.by) && e.seq > (c.upto[feedKey(e.feed)] ?? 0)) { c.wait.push(e); return true; }
      this.one(e); if (this.again) return false;
      const c = this.binds.get(e.id); if (c && !c.done) { c.done = true; for (const w of c.wait) if (!step(w)) return false; }
      return true;
    };
    for (const e of events) if (!step(e)) return false;
    for (const c of this.binds.values()) if (!c.done) { c.done = true; for (const w of c.wait) if (!step(w)) return false; }
    return true;
  }
  /** Adds one event that comes after all earlier ones. False means everything has to be run again. */
  apply(e) { this.last = e; this.one(e); return !this.again; }
  bind(e, targets) {
    const upto = e.b.upto && typeof e.b.upto === 'object' ? e.b.upto : {}, c = this.binds.get(e.id);
    for (const who of targets) {
      if (who === this.owner || who === e.by || c?.who.has(who)) continue;
      for (const [f, seq] of this.top.get(who) ?? []) if (seq > (Number(upto[f]) || 0)) {
        if (!this.binds.has(e.id)) this.binds.set(e.id, { id: e.id, upto, who: new Set(), wait: [], done: false });
        this.binds.get(e.id).who.add(who); this.again = true; break;
      }
    }
  }
  holders(role) { return [...this.members].filter(([, m]) => role === 'all' || m.roles.has(role)).map(([p]) => p); }

  /** Runs one event. Events that break a rule change nothing. */
  one(e) {
    const b = e.b, by = e.by;
    if (!this.top.has(by)) this.top.set(by, new Map());
    this.top.get(by).set(feedKey(e.feed), e.seq);
    if (e.t === 'server') {
      if (e.id !== this.id) return;
      this.name = cleanName(b.name); this.topic = b.topic; this.owner = by;
      this.members.set(by, { name: '?', color: 0, active: true, since: e.ts, roles: new Set() });
      return;
    }
    if (e.t === 'admit') {
      if (!this.isMember(by) || !isPub(b.who) || !this.inviteOk(b.invite, e.ts) || !this.proofOk(b.invite, b.who, b.proof)) return;
      const m = this.members.get(b.who), via = this.invites.get(b.invite).by; // whose invite they came with: the two become friends (core/privacy.js)
      if (m) { m.active = true; m.via ??= via; } else this.members.set(b.who, { name: '?', color: 0, active: true, since: e.ts, roles: new Set(), via });
      return;
    }
    if (!this.isMember(by)) return;
    const mem = this.members.get(b.who), any = this.byId.get(b.m), msg = any?.ch ? any : undefined; // pictures and edits are in there too, without a channel
    switch (e.t) {
      case 'profile': {
        const m = this.members.get(by), name = cleanName(b.name); m.said = true;
        if (name) m.name = name;
        if (Number.isInteger(b.color) && b.color >= 0 && b.color < COLORS) m.color = b.color;
        if (typeof b.status === 'string') m.status = cleanName(b.status, LIMIT.status);
        return;
      }
      case 'leave': if (by !== this.owner && !this.dm) { const m = this.members.get(by); m.active = false; m.roles = new Set(); this.strike(by); } return;
      case 'pic': if ((b.h === '' || str(b.h, 24)) && (b.of === 'me' || (b.of === 'server' && by === this.owner))) this.setPic(b.of === 'me' ? this.members.get(by) : this, e); return;
      case 'rename': if (by === this.owner && cleanName(b.name)) this.name = cleanName(b.name); return;

      case 'role': {
        const old = this.roles.get(b.id), rank = this.rank(by), all = b.id === 'all';
        if (!this.can(by, 'roles') || !str(b.id, 24) || !Array.isArray(b.perms) || (old && old.pos >= rank) || (!old && this.roles.size >= LIMIT.roles)) return;
        const pos = all ? 0 : b.pos, name = all ? 'Everyone' : cleanName(b.name), perms = new Set(PERMS.filter((p) => b.perms.includes(p)));
        if (!name || (!all && !(Number.isFinite(pos) && pos > 0 && pos < rank))) return;
        const had = old?.perms ?? new Set();
        if (PERMS.some((p) => had.has(p) !== perms.has(p) && !this.can(by, p))) return;
        if (old && (pos < old.pos || [...had].some((p) => !perms.has(p)))) { this.bind(e, this.holders(b.id)); if (this.again) return; }
        this.roles.set(b.id, { id: b.id, name, color: /^#[0-9a-f]{6}$/.test(b.color) ? b.color : '', perms, pos });
        return;
      }
      case 'role-off': {
        const r = this.roles.get(b.id);
        if (!r || b.id === 'all' || !this.can(by, 'roles') || r.pos >= this.rank(by)) return;
        this.bind(e, this.holders(b.id)); if (this.again) return;
        this.roles.delete(b.id); for (const m of this.members.values()) m.roles.delete(b.id);
        return;
      }
      case 'roles': {
        const rank = this.rank(by), list = idList(b.roles);
        if (!mem?.active || !list || !this.can(by, 'roles') || (b.who !== by && this.rank(b.who) >= rank)) return;
        const now = new Set(list.filter((r) => r !== 'all' && this.roles.has(r))), diff = [...this.roles.keys()].filter((r) => now.has(r) !== mem.roles.has(r));
        if (diff.some((r) => this.roles.get(r).pos >= rank)) return;
        if (diff.some((r) => !now.has(r))) { this.bind(e, [b.who]); if (this.again) return; }
        mem.roles = now; return;
      }
      case 'kick':
        if (!mem?.active || b.who === this.owner || !this.can(by, 'remove') || this.rank(b.who) >= this.rank(by)) return;
        this.bind(e, [b.who]); if (this.again) return;
        mem.active = false; mem.roles = new Set(); this.strike(b.who);
        // Old links would let the same person straight back in.
        for (const i of this.invites.values()) i.off = true;
        return;

      // Nobody's app plays a person who is muted for everyone.
      case 'hush': if (mem?.active && this.can(by, 'mute') && b.who !== this.owner && (by === this.owner || this.rank(by) > this.rank(b.who))) mem.hush = b.on === true; return;

      case 'channel': {
        const old = this.channels.get(b.id), name = cleanName(b.name, LIMIT.channel);
        if (!this.can(by, 'channels') || !str(b.id, 24) || !name || (old && !this.allowed(by, old.see))) return;
        const see = idList(b.see), talk = idList(b.talk);
        this.channels.set(b.id, {
          id: b.id, name, kind: old?.kind ?? (b.kind === 'voice' ? 'voice' : 'text'), cat: typeof b.cat === 'string' ? cleanName(b.cat) : old?.cat ?? '',
          topic: typeof b.topic === 'string' ? cleanName(b.topic, LIMIT.topic) : old?.topic ?? '', pos: Number.isFinite(b.pos) ? b.pos : old?.pos ?? this.channels.size,
          see: see === undefined ? old?.see ?? null : see, talk: talk === undefined ? old?.talk ?? null : talk, gone: false, ttl: old?.ttl ?? 0,
        });
        return;
      }
      // Disappearing messages for a text channel. In a private chat either person may change it.
      case 'ttl': { const c = this.channels.get(b.ch); if (c && c.kind === 'text' && ttlOk(b.v) && (this.dm ? this.isMember(by) : this.can(by, 'channels') && this.allowed(by, c.see))) c.ttl = b.v; return; }
      case 'channel-off': if (this.can(by, 'channels') && this.channels.has(b.id) && this.allowed(by, this.channels.get(b.id).see)) this.channels.get(b.id).gone = true; return;
      case 'key': {
        // A private channel's key, locked separately for each person who may read it.
        if (!this.canSee(by, b.ch) || !str(b.id, 24) || !b.to || typeof b.to !== 'object') return;
        if (!this.keys.has(b.ch)) this.keys.set(b.ch, new Map());
        const ks = this.keys.get(b.ch); if (!ks.has(b.id)) ks.set(b.id, { id: b.id, to: new Map() });
        const to = ks.get(b.id).to;
        for (const [who, w] of Object.entries(b.to)) if (isPub(who) && str(w, 100)) { const l = to.get(who) ?? []; if (l.length < 4) to.set(who, [...l, { by, w }]); }
        return;
      }

      case 'invite':
        if (this.can(by, 'invite') && str(b.id, 24) && str(b.pub, 60) && Number.isFinite(b.exp) && !this.invites.has(b.id)) this.invites.set(b.id, { id: b.id, pub: b.pub, exp: b.exp, off: false, by });
        return;
      case 'invite-off': { const i = this.invites.get(b.id); if (i && (i.by === by || this.can(by, 'remove'))) i.off = true; return; }

      case 'msg': {
        // `h` is the hash of text kept beside the event, so the text can be erased later. `x` is the first version's way.
        // `f` says how many files come with it, so the right to send files can be checked without reading the text.
        const f = Number.isInteger(b.f) && b.f > 0 && b.f <= 10 ? b.f : 0;
        if (!this.canTalk(by, b.ch) || (b.f && !(f && this.can(by, 'files'))) || !(str(b.x, LIMIT.msg) || str(b.h, 24))) return;
        if (!this.messages.has(b.ch)) this.messages.set(b.ch, []);
        // Only the owner can bring old messages over. They say whose words they are, so nobody else may.
        const l = this.messages.get(b.ch), o = by === this.owner && Number.isSafeInteger(b.o) && b.o > 0 && b.o < e.ts ? b.o : 0;
        const m = { id: e.id, lam: e.lam, ch: b.ch, by, feed: e.feed, seq: e.seq, f, h: b.h, k: str(b.k, 24) ? b.k : null, x: b.h ? null : b.x, raw: b.h ? e.x ?? null : null, o, at: e.ts, ts: o || Math.min(e.ts, e.rts), rx: e.rx, pin: null, re: new Map(), del: false };
        const at = l.findLastIndex((x) => before(x, m) < 0) + 1; if (at === l.length) l.push(m); else l.splice(at, 0, m);
        this.byId.set(e.id, m);
        // The writer says how long it stays; an older app says nothing, and then the chat's setting decides. The clock starts when it was written.
        const ttl = o ? 0 : ttlOk(b.ttl) ? b.ttl : this.channels.get(b.ch)?.ttl ?? 0; if (ttl) { m.end = m.ts + ttl * 1000; if (m.end <= this.now()) this.gone(m); else this.ends.add(m); }
        return;
      }
      case 'del':
        if (!msg || msg.del || !(msg.by === by || (this.can(by, 'delete') && this.canSee(by, msg.ch)))) return;
        this.dropText(msg); msg.del = true; msg.pin = null; return;
      // New text for an own message. It takes the place of the old text, which is erased like a deleted one.
      case 'edit':
        if (!msg || msg.del || msg.o || msg.by !== by || !this.canTalk(by, msg.ch) || !str(b.h, 24)) return;
        this.dropText(msg); this.byId.set(e.id, msg.edit = { id: e.id, lam: e.lam, ch: null, by, f: 0, h: b.h, k: str(b.k, 24) ? b.k : null, raw: e.x ?? null, re: new Map(), del: false });
        return;
      case 'pin': if (msg && !msg.del && this.can(by, 'pin') && this.canSee(by, msg.ch)) msg.pin = b.on ? { by, ts: Math.min(e.ts, e.rts) } : null; return;
      case 'react': {
        if (!msg || msg.del || !this.canSee(by, msg.ch) || !isEmoji(b.e)) return;
        const set = msg.re.get(b.e);
        if (b.on) { if (set) set.add(by); else if (msg.re.size < LIMIT.emoji) msg.re.set(b.e, new Set([by])); }
        else if (set) { set.delete(by); if (!set.size) msg.re.delete(b.e); }
      }
    }
  }
}
