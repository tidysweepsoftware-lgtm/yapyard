// Two people whose networks refuse a direct line still meet in a call, through a friend who has a line to both.
// Everyone says whom they reach ('near'). What the two tell each other is locked with a key only they share ('pass'), so the friend
// can neither read nor change it. Their voices go through a friend who is in the same call and hears both anyway ('bring').
import { idOf, isPub, open, seal } from './crypto.js';
import { ROOM } from './voice.js';
const ID = /^[\w-]{1,64}$/, MOST = 100, LATE = 6000;
/** Passing on more voices than this is a lot for one PC and its upload. Then others are asked first. */
const MANY = 8;

export class Bridge {
  constructor(node) { this.node = node; }
  about(s, from, to) { return `far|${s.info.id}|${from}|${to}`; }
  /** Tells everyone connected who else is connected here, shortly after it changed. */
  soon(s) { const now = [...s.peers].filter(([, p]) => p.ok).map(([id]) => id).join(); if (now !== s.nearBy) { s.nearBy = now; this.node.soon(s, 'near', 200, () => this.near(s)); } }
  near(s) {
    const l = [...s.peers].filter(([, p]) => p.ok).map(([id, p]) => p.st ? [id, p.pub, p.hide ? 1 : 0, p.st] : p.hide ? [id, p.pub, 1] : [id, p.pub]).slice(0, MOST);
    for (const [id, p] of s.peers) if (p.ok) { const m = l.filter((x) => x[0] !== id), key = JSON.stringify(m); if (p.nearTold !== key && (m.length || p.nearTold)) { p.nearTold = key; this.node.send(s, id, { k: 'near', l: m }); } }
  }
  /** A friend who can pass things on to this one. Somebody in the same call comes first, because only they have the voices.
   *  Which one is drawn from the names, so in a large call the work is spread over all who can do it, and both sides choose the same. */
  way(s, id, pub, was, busy) {
    const l = [...s.peers].filter(([, p]) => p.ok && p.near?.get(id) === pub), v = this.node.voice.me, call = v?.srv === s.info.id ? l.filter(([, p]) => p.voice?.ch === v.ch) : [], free = call.filter(([x]) => !busy?.has(x)), from = free.length ? free : call.some(([x]) => x === was) ? call.filter(([x]) => x === was) : call.length ? call : l;
    if (from.length < 2 || from.some(([x]) => x === was)) return from.length < 2 ? from[0]?.[0] ?? null : was;
    const two = [pub, this.node.pub].sort().join(), lot = new Map(from.map(([x, p]) => [x, idOf(two + p.pub)])); return from.sort((a, b) => (lot.get(a[0]) < lot.get(b[0]) ? -1 : 1))[0][0];
  }
  /** Everyone in this call who has a line to this person and to here, the one who passes on the voice first. */
  ways(s, id, pub, ch, first) { return [...s.peers].filter(([, p]) => p.ok && p.voice?.ch === ch && p.near?.get(id) === pub).map(([x]) => x).sort((a, b) => (b === first) - (a === first)); }
  /** Something from the soundboard for a person without a direct line. */
  hand(srv, id, m) { const s = this.node.srv.get(srv), f = s?.far.get(id), x = JSON.stringify(m) ?? ''; if (f && x.length <= 4200 && f.voice && f.voice.ch === this.node.voice.me?.ch) this.say(s, id, f, { k: 's', m }); }
  /** Works out again who is only reached through a friend. */
  look(s) {
    if (s.info.dm) return; this.soon(s); const all = new Map(), far = s.far; let news = false;
    for (const p of s.peers.values()) if (p.ok) for (const [id, pub] of p.near ?? []) if (pub !== this.node.pub && !s.peers.get(id)?.ok && s.st.isMember(pub)) all.set(id, pub);
    for (const id of far.keys()) if (!all.has(id)) { far.delete(id); news = true; }
    for (const [id, pub] of all) {
      const hide = [...s.peers.values()].some((p) => p.ok && p.hid?.has(id)), st = [...s.peers.values()].find((p) => p.ok && p.sts?.has(id))?.sts.get(id) ?? 0, f = far.get(id), via = this.way(s, id, pub, f?.via, f?.busy); if (f) { f.via = via; if (f.hide !== hide || f.st !== st) { f.hide = hide; f.st = st; news = true; } continue; } if (!via) continue;
      const n = { pub, via, ok: true, hide, st, voice: null, told: '', last: 0, at: this.node.now() }; far.set(id, n); news = true; this.say(s, id, n, { k: 'hey' }); this.node.voice.tell(s, id);
    }
    this.bring(s); if (news) { this.node.voice.clock(s); this.node.onChange(s.info.id); }
  }
  say(s, id, f, m) { const t = f.sent = Math.max(this.node.now(), (f.sent ?? 0) + 1); this.node.send(s, f.via, { k: 'pass', to: id, b: seal(this.node.pair(f.pub), Buffer.from(JSON.stringify({ m, t })), this.about(s, this.node.pub, f.pub)) }); }
  /** Asks the friends in this call for the voices that do not come by themselves. A direct line that is only slow gets a few seconds first. */
  bring(s) {
    const v = this.node.voice.me, here = v?.srv === s.info.id, want = new Map(), now = this.node.now(); let wait = 0;
    if (here) for (const [id, f] of s.far) if (f.voice?.ch === v.ch && s.peers.get(f.via)?.voice?.ch === v.ch) { const left = f.at + LATE - now; if (left > 0) wait = Math.max(wait, left); else want.set(f.via, [...(want.get(f.via) ?? []), id]); }
    for (const [id, p] of s.peers) if (p.ok) { const l = (want.get(id) ?? []).sort(), key = l.join(); if (key !== (p.asked ?? '')) { p.asked = key; this.node.send(s, id, { k: 'bring', l }); } }
    if (wait) this.node.soon(s, 'bring', wait + 50, () => this.bring(s));
  }
  receive(s, peerId, peer, m) {
    if (s.info.dm) return;
    if (m.k === 'near') { if (Array.isArray(m.l)) { const l = m.l.slice(0, MOST).filter((x) => Array.isArray(x) && typeof x[0] === 'string' && ID.test(x[0]) && x[0] !== peerId && isPub(x[1])); peer.near = new Map(l.map((x) => [x[0], x[1]])); peer.hid = new Set(l.filter((x) => x[2] === 1).map((x) => x[0])); peer.sts = new Map(l.filter((x) => x[3] === 1 || x[3] === 2).map((x) => [x[0], x[3]])); this.look(s); } return; }
    // Passing on voices was turned off here (Settings, Privacy & Security, or a phone on mobile data): others ask someone else.
    if (m.k === 'bring' && Array.isArray(m.l) && !this.willing()) { peer.bring = []; const l = m.l.filter((x) => typeof x === 'string').slice(0, ROOM); if (l.length) this.node.send(s, peerId, { k: 'busy', l }); return; }
    if (m.k === 'bring') { if (Array.isArray(m.l)) { peer.bring = [...new Set(m.l.filter((x) => typeof x === 'string'))].slice(0, ROOM); const all = this.carry(s), own = all.filter((x) => x.to === peerId).map((x) => x.from), over = Math.min(own.length, all.length - MANY); if (over > 0) this.node.send(s, peerId, { k: 'busy', l: own.slice(-over) }); this.node.onChange(s.info.id); } return; }
    if (m.k === 'busy') { if (Array.isArray(m.l)) { for (const id of m.l.slice(0, ROOM)) { const f = s.far.get(id); if (f?.via === peerId) (f.busy ??= new Set()).add(peerId); } this.look(s); } return; }
    if (typeof m.b !== 'string' || m.b.length > 6000) return;
    if (typeof m.to === 'string') { // to be passed on, and not more than a person in a call has to say
      const now = this.node.now(); if (now - (peer.passAt ?? 0) > 10_000) { peer.passAt = now; peer.passed = 0; } if (++peer.passed > 400) return;
      if (m.to !== peerId && s.peers.get(m.to)?.ok) this.node.send(s, m.to, { k: 'pass', from: peerId, b: m.b }); return;
    }
    if (typeof m.from !== 'string') return; const f = s.far.get(m.from); if (!f || peer.near?.get(m.from) !== f.pub) return;
    let d; try { d = JSON.parse(open(this.node.pair(f.pub), m.b, this.about(s, f.pub, this.node.pub))); } catch { return; }
    // The same words cannot be played again later.
    if (!d?.m || !Number.isSafeInteger(d.t) || d.t <= f.last) return; f.last = d.t;
    if (d.m.k === 'hey') { f.told = ''; return this.node.voice.tell(s, m.from); }
    if (d.m.k === 'v') return this.node.voice.receive(s, f, d.m);
    if (d.m.k === 'out') return this.node.voice.kicked(s, f.pub, d.m);
    if (d.m.k === 's' && f.voice && f.voice.ch === this.node.voice.me?.ch && s.info.id === this.node.voice.me?.srv) this.node.net.far?.(s.info.id, m.from, d.m.m);
  }
  willing() { return this.node.privacy?.prefs.carry !== false && !this.node.metered; }
  /** Whose voices this PC passes on: [{ to, from }], only within the own call. */
  carry(s) {
    const v = this.node.voice.me; if (v?.srv !== s.info.id || !this.willing()) return []; const here = new Set(this.node.voice.people(s, v.ch).flatMap((p) => p.ids)), out = [];
    for (const [to, p] of s.peers) if (p.ok && here.has(to)) for (const from of p.bring ?? []) if (from !== to && here.has(from) && s.peers.get(from)?.ok) out.push({ to, from });
    return out;
  }
}
