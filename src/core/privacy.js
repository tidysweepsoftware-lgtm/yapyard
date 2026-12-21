// Who can see this device's IP address. Two ways:
//   'hidden' (Hidden from strangers): no shared meeting place of a server is ever joined. For each person both sides trust
//            there is a private place, made from the key only those two share. Everything else arrives through them.
//   'direct': the shared place of each server, as before, plus the private places (so hidden friends still reach us).
// Until the person has chosen (first start, or the first start after the update), nothing connects at all.
//
// Trust (shown as "friends") is mutual and asked for first. Joining with someone's invite makes the two friends: in Hidden
// after the inviter's yes, in Direct at once. A whole server can be asked at once (trustMany), and all requests accepted at once.
// Trust is mutual and asked for first. A request never opens a connection: it goes as a locked letter through the public
// helpers that already help devices find each other (a "mailbox"). Only the person it is for can open it, the sender is
// proved inside, and the helpers see neither. A connection starts only after both said yes. See SECURITY-PLAN.md.
import crypto from 'node:crypto';
import { b64, isPub, newIdentity, open, pairKeys, pubOf, rid, seal, sha, verify } from './crypto.js';
import { cleanName } from './server-state.js';

const ABOUT = 'yapyard-box-1', WEEK = 7 * 864e5, AGAIN = 60e3, MOST = 200;
const oops = (m) => Object.assign(new Error(m), { shown: true });
const obj = (x) => x && typeof x === 'object' && !Array.isArray(x);
/** The mailbox of a person: anyone who knows the key can post there, only its owner can read what is posted. */
export const boxOf = (pub) => b64(sha('yapyard-box-1|' + pub).subarray(0, 16));
/** The private meeting place of two people in one server. */
export const pairPlace = (pairKey, srv) => b64(crypto.createHmac('sha256', pairKey).update('yapyard-pair-1|' + srv).digest().subarray(0, 16));

/** A letter for `to`, locked with a key made for this letter only, so the helpers cannot tell who wrote it. */
export function lockLetter(jwk, sign, to, body) {
  const one = newIdentity(), key = pairKeys(one)(to), from = pubOf(jwk), text = JSON.stringify(body);
  const sig = b64(sign(`${ABOUT}|${to}|${text}`));
  return JSON.stringify({ e: pubOf(one), c: seal(key, JSON.stringify({ from, text, sig }), ABOUT) });
}
/** Opens a letter for this device, or null. Gives the proven sender and the body. */
export function openLetter(pair, me, data) {
  try {
    const o = JSON.parse(data); if (!obj(o) || !isPub(o.e) || typeof o.c !== 'string' || o.c.length > 20000) return null;
    const raw = open(pair(o.e), o.c, ABOUT); if (!raw) return null; const { from, text, sig } = JSON.parse(raw.toString());
    if (!isPub(from) || typeof text !== 'string' || !verify(from, `${ABOUT}|${me}|${text}`, sig)) return null;
    const body = JSON.parse(text); return obj(body) ? { from, body } : null;
  } catch { return null; }
}

export class Privacy {
  constructor(node) { this.node = node; this.met = new Map(); this.pair = node.pair; }
  /** `fallback`: only the phone's test app sets it (never stored), so its older tests need no first-start choice. */
  get prefs() { const p = this.node.store.get('privacy', {}); return { ask: true, carry: true, ...p, mode: p.mode ?? this.fallback ?? null }; }
  /** From Settings: only the known choices are taken. */
  choose(o) { const x = {}; if (o?.mode === 'hidden' || o?.mode === 'direct') x.mode = o.mode; if (typeof o?.flood === 'boolean') x.flood = o.flood; if (typeof o?.carry === 'boolean') x.carry = o.carry; this.put(x); if ('carry' in x) for (const srv of this.node.srv.values()) this.node.voice.clock?.(srv); return this.view(); }
  put(o) {
    const was = this.prefs.mode; this.node.store.set('privacy', { ...this.node.store.get('privacy', {}), ...o }); // the test app's fallback is never stored
    if (was !== this.prefs.mode) this.meetAll(); this.node.onChange();
  }
  get mode() { return this.prefs.mode; }
  get list() { return this.node.store.get('trust', {}); }
  keep(l) { this.node.store.set('trust', l); }
  mutual(pub) { const t = this.list[pub]; return !!(t?.me && t?.them); }

  /* ---- where to meet ---- */
  /** The meeting places of a server: { topic, pairs }, or null for none. */
  places(s) {
    const mode = this.mode, me = this.node.pub; if (!mode || s.info.left || s.info.off) return null;
    if (s.info.dm) { const other = s.info.dm.find((p) => p !== me) ?? me; return mode === 'direct' || this.mutual(other) ? { topic: s.info.topic, pairs: [] } : null; }
    const pubs = new Set(), joiners = this.node.store.get(`joiners:${s.info.id}`, {});
    for (const [pub, t] of Object.entries(this.list)) if (t.me && t.them && pub !== me && (s.st.members.get(pub)?.active || joiners[pub] > this.node.now() || pub === s.info.via)) pubs.add(pub);
    const pairs = [...pubs].sort().map((pub) => pairPlace(this.pair(pub), s.info.id));
    return { topic: mode === 'direct' ? s.info.topic : null, pairs };
  }
  meet(s) {
    const p = this.places(s), k = JSON.stringify(p); if (this.met.get(s.info.id) === k) return; this.met.set(s.info.id, k);
    if (p) this.node.net.join({ srv: s.info.id, ...p }); else if (this.met.has(s.info.id)) this.node.net.join({ srv: s.info.id, topic: null, pairs: [] });
  }
  meetAll() { for (const s of this.node.srv.values()) this.meet(s); }
  forget(id) { this.met.delete(id); }
  /** Hidden, and nobody this device trusts is in this server: nothing can arrive now. */
  alone(s) { if (this.mode !== 'hidden' || s.info.dm || s.info.pending || ![...s.st.members].some(([pub, m]) => m.active && pub !== this.node.pub)) return false; const p = this.places(s); return !p?.pairs.length; }

  /* ---- the mailbox ---- */
  start() { this.node.net.listen?.([boxOf(this.node.pub)]); clearInterval(this.timer); this.timer = setInterval(() => this.flush(), AGAIN); this.timer.unref?.(); this.flush(); }
  stop() { clearInterval(this.timer); }
  /** A letter stays in the outbox, sent again every minute, until the other side says it got it, or for a week. */
  post(to, body) {
    const out = this.node.store.get('outbox', []).filter((x) => x.until > this.node.now() && !(x.to === to && x.body.t === body.t && x.body.srv === body.srv));
    out.push({ to, body: { ...body, id: rid(8), at: this.node.now() }, until: this.node.now() + WEEK }); this.node.store.set('outbox', out.slice(-MOST * 5)); this.flush();
  }
  flush() {
    const now = this.node.now(), out = this.node.store.get('outbox', []).filter((x) => x.until > now); this.node.store.set('outbox', out);
    for (const x of out) this.node.net.post?.(boxOf(x.to), lockLetter(this.node.jwk, this.node.sign, x.to, x.body));
  }
  waiting(pub) { return this.node.store.get('outbox', []).some((x) => x.to === pub && x.body.t !== 'got'); }
  /** A letter arrived in this device's mailbox. */
  letter(tag, data) {
    if (tag !== boxOf(this.node.pub) || typeof data !== 'string' || data.length > 30000) return;
    const l = openLetter(this.pair, this.node.pub, data); if (!l || l.from === this.node.pub) return; const { from, body } = l, now = this.node.now();
    if (typeof body.id !== 'string' || typeof body.at !== 'number' || body.at < now - WEEK || body.at > now + 864e5) return;
    if (body.t === 'got') { this.node.store.set('outbox', this.node.store.get('outbox', []).filter((x) => !(x.to === from && x.body.id === body.got))); return this.node.onChange(); }
    // Every letter is answered, also a repeated one, so the sender can stop. Only once is it acted on.
    this.node.net.post?.(boxOf(from), lockLetter(this.node.jwk, this.node.sign, from, { t: 'got', got: body.id, id: rid(8), at: now }));
    const seen = this.node.store.get('seen', {}); if (seen[body.id]) return; seen[body.id] = body.at;
    for (const [k, t] of Object.entries(seen)) if (t < now - WEEK) delete seen[k]; this.node.store.set('seen', seen);
    if (this.node.dm.blocked(from)) return;
    if (body.t === 'trust') this.told(from, body.on === true, cleanName(body.name));
    else if (body.t === 'join') this.joinAsked(from, body);
  }

  /* ---- trust ---- */
  /** This device's side: ask (or accept), or take it back. Taking it back ends the private places at once. */
  trust(pub, on, srv) {
    if (!isPub(pub) || pub === this.node.pub) throw oops('This person cannot be trusted here.');
    const l = this.list, t = l[pub] ?? { them: false }; l[pub] = { ...t, me: !!on, at: this.node.now(), name: t.name || this.nameOf(pub) }; if (!on && !t.them) delete l[pub]; this.keep(l);
    this.post(pub, { t: 'trust', on: !!on, name: this.node.profile?.name ?? '', ...(srv ? { srv } : {}) }); this.meetAll(); this.node.onChange();
  }
  /** Friend requests to many at once (a whole server): one save, one reconnect. Gives how many were asked. */
  trustMany(pubs) {
    const l = this.list, me = this.node.pub, name = this.node.profile?.name ?? '', asked = [];
    for (const pub of new Set(pubs)) { if (!isPub(pub) || pub === me || l[pub]?.me || this.node.dm.blocked(pub)) continue; const t = l[pub] ?? { them: false }; l[pub] = { ...t, me: true, at: this.node.now(), name: t.name || this.nameOf(pub) }; asked.push(pub); }
    if (!asked.length) return 0; this.keep(l); const now = this.node.now(), out = this.node.store.get('outbox', []).filter((x) => !(asked.includes(x.to) && x.body.t === 'trust'));
    for (const pub of asked) out.push({ to: pub, body: { t: 'trust', on: true, name, id: rid(8), at: now }, until: now + WEEK });
    this.node.store.set('outbox', out.slice(-MOST * 5)); this.flush(); this.meetAll(); this.node.onChange(); return asked.length;
  }
  /** Friend requests to everyone in a server who is not a friend yet. */
  friendServer(id) { const s = this.node.srv.get(id); if (!s || s.info.dm) return 0; return this.trustMany([...s.st.members].filter(([, m]) => m.active).map(([pub]) => pub)); }
  /** Joining with someone's invite makes the two friends, also for joins from before this rule (1.0.21): each side reads
   *  from the server's history whose invite a member came with, and sends the friend request itself. Once per person,
   *  so a friend removed later stays removed. Nothing happens before the first-start choice. */
  inviteFriends(s) {
    if (!this.mode || s.info.dm || s.info.pending) return 0; const me = this.node.pub, l = this.list, mine = s.st.members.get(me), add = [];
    if (!mine?.active) return 0; this.done ??= new Set(this.node.store.get('invited', []));
    for (const [pub, m] of s.st.members) {
      const other = pub === me ? m.via : m.via === me ? pub : null;
      if (!other || other === me || this.done.has(other) || !s.st.members.get(other)?.active) continue;
      this.done.add(other); if (!l[other]?.me) add.push(other);
    }
    if (this.done.size !== (this.saved ?? -1)) { this.saved = this.done.size; this.node.store.set('invited', [...this.done].slice(-5000)); }
    return add.length ? this.trustMany(add) : 0;
  }
  /** Says yes to every friend request that waits. */
  acceptAll() { return this.trustMany(Object.entries(this.list).filter(([, t]) => t.them && !t.me).map(([pub]) => pub)); }
  told(from, on, name) {
    const l = this.list, t = l[from] ?? { me: false }; if (!on && !t.me) { delete l[from]; this.keep(l); this.meetAll(); return this.node.onChange(); }
    l[from] = { ...t, them: on, at: this.node.now(), name: this.nameOf(from) || name || t.name || 'Someone' }; this.keep(l); this.meetAll(); this.node.onChange();
  }
  nameOf(pub) { return this.node.dm.face(pub)?.name ?? ''; }

  /* ---- joining a server in Hidden: ask the person who made the invite, through the mailbox ---- */
  /** The joiner: the request carries the invite proof. Nothing connects until the inviter says yes. */
  askJoin(s, by) { const l = this.list; l[by] = { them: false, ...l[by], me: true, at: this.node.now() }; this.keep(l); this.post(by, { t: 'join', srv: s.info.id, proof: this.node.inviteProof(s), name: this.node.profile?.name ?? '' }); }
  /** The inviter: a join request waits for a yes. Only a request with a valid, current invite of this device shows. */
  joinAsked(from, b) {
    const s = this.node.srv.get(b.srv); if (!s || s.info.dm || typeof b.proof !== 'string' || !this.node.inviteFits(s, from, b.proof)) return;
    // Direct: they are already in, and they came with a link of yours, so you become friends without a question.
    if (this.mode !== 'hidden') { const asks = this.node.store.get('asks', {}); asks[from + '|' + b.srv] = { pub: from, srv: b.srv, name: cleanName(b.name) || 'Someone', at: this.node.now() }; this.node.store.set('asks', asks); return this.letIn(from, b.srv); }
    const asks = this.node.store.get('asks', {}); asks[from + '|' + b.srv] = { pub: from, srv: b.srv, name: cleanName(b.name) || 'Someone', at: this.node.now() }; this.node.store.set('asks', asks); this.node.onChange();
  }
  /** The inviter says yes: both trust each other, and the joiner's place stays open for a day while it is let in. */
  letIn(pub, srv) {
    const asks = this.node.store.get('asks', {}), a = asks[pub + '|' + srv]; if (!a) return; delete asks[pub + '|' + srv]; this.node.store.set('asks', asks);
    const j = this.node.store.get(`joiners:${srv}`, {}); j[pub] = this.node.now() + 864e5; this.node.store.set(`joiners:${srv}`, j);
    const l = this.list; l[pub] = { ...(l[pub] ?? {}), name: a.name, them: true, at: this.node.now() }; this.keep(l); this.trust(pub, true, srv);
  }
  refuse(pub, srv) { const asks = this.node.store.get('asks', {}); delete asks[pub + '|' + srv]; this.node.store.set('asks', asks); this.node.onChange(); }

  view() {
    const l = this.list, asks = Object.values(this.node.store.get('asks', {}));
    return {
      ...this.prefs,
      people: Object.entries(l).map(([pub, t]) => ({ pub, name: this.nameOf(pub) || t.name || 'Someone', me: !!t.me, them: !!t.them, waiting: this.waiting(pub) })),
      asks: asks.map((a) => ({ ...a, server: this.node.srv.get(a.srv)?.st.name ?? '' })),
    };
  }
}
