// Private chats. Each one is a small space of its own for exactly two people. Both PCs work out the same id from the two keys,
// and the same secret meeting place from the key only these two share. So no invite is needed, and nobody else can find it or come in.
import crypto from 'node:crypto';
import { b64, idOf, isPub, rid } from './crypto.js';
import { words } from './format.js';

export const DM = 'dm'; // the one channel inside
const oops = (m) => Object.assign(new Error(m), { shown: true });

export class Private {
  constructor(node) { this.node = node; }
  get prefs() { return { allow: true, blocked: [], ...this.node.store.get('private', {}) }; }
  put(o) { this.node.store.set('private', { ...this.prefs, ...o }); this.node.onChange(); }
  blocked(pub) { return this.prefs.blocked.includes(pub); }

  idWith(pub) { return idOf('yapyard-private-1|' + [this.node.pub, pub].sort().join('|')); }
  placeWith(pub) { return b64(crypto.createHmac('sha256', this.node.pair(pub)).update('yapyard-private-place-1').digest().subarray(0, 16)); }
  fits(id, pub) { return isPub(pub) && pub !== this.node.pub && this.idWith(pub) === id; }
  other(s) { return s.info.dm.find((p) => p !== this.node.pub) ?? this.node.pub; }
  servers() { return [...this.node.srv.values()].filter((s) => !s.info.dm && !s.info.pending); }
  /** What is known about a person from the servers shared with them. */
  face(pub) { let f = null; for (const s of this.servers()) { const m = s.st.members.get(pub); if (m && m.name !== '?' && (!f || (m.active && !f.active))) f = m; } return f; }
  online(pub) { return [...this.node.srv.values()].some((s) => [...s.peers.values()].some((p) => p.ok && !p.hide && p.pub === pub)); }

  state(pub) { return this.node.stateOf(pub, this.node.srv.values()); }

  /** The chat with this person, made when there is none yet. */
  ensure(pub) {
    const n = this.node, id = this.idWith(pub), have = n.srv.get(id); if (have) return have;
    const f = this.face(pub), info = { id, topic: this.placeWith(pub), name: '', dev: rid(6), dm: [n.pub, pub].sort(), peer: { name: f?.name ?? '', color: f?.color ?? 0 } };
    n.store.putServer(info); const s = n.load(info); n.shareProfile(s); n.privacy.meet(s); return s;
  }
  save(s, o) { s.info = { ...s.info, ...o }; this.node.store.putServer(s.info); this.node.onChange(s.info.id); }
  open(pub) {
    if (!isPub(pub) || pub === this.node.pub) throw oops('This person cannot be messaged.');
    if (this.blocked(pub)) throw oops('You blocked this person. Unblock them first.');
    if (!this.node.srv.has(this.idWith(pub)) && !this.servers().some((s) => s.st.isMember(pub))) throw oops('You need to share a server with this person.');
    const s = this.ensure(pub); this.save(s, { open: true }); return s.info.id;
  }
  /** Takes a chat out of the list. It comes back with the next message. */
  close(id) { const s = this.need(id); this.node.markRead(id, DM); this.save(s, { open: false, shut: s.st.messages.get(DM)?.reduce((m, x) => Math.max(m, x.rx), 0) ?? 0 }); }
  need(id) { const s = this.node.need(id); if (!s.info.dm) throw oops('This is not a private chat.'); return s; }
  /** Nothing comes in from a blocked person, and they are not told. */
  block(pub, on) {
    if (!isPub(pub) || pub === this.node.pub) return; const n = this.node, s = n.srv.get(this.idWith(pub)), l = this.prefs.blocked.filter((p) => p !== pub);
    if (on) { const f = this.face(pub) ?? s?.info.peer; l.push(pub); this.put({ blocked: l.slice(-500), names: { ...this.prefs.names, [pub]: f?.name ?? '?' } }); if (s && !s.info.off) { this.save(s, { off: true }); for (const id of [...s.peers.keys()]) n.peerLeave(s.info.id, id); n.net.leave(s.info.id); } }
    else { this.put({ blocked: l }); if (s?.info.off) { this.save(s, { off: false }); n.privacy.forget(s.info.id); n.privacy.meet(s); this.node.onChange(); } }
  }

  /* ---- finding each other ----
     The first message is announced over a server both are in. After that both know the meeting place and come there by themselves. */
  hasMine(s) { return (s.st.messages.get(DM) ?? []).some((m) => m.by === this.node.pub); }
  announce(s) {
    const pub = this.other(s); if (s.info.off || [...s.peers.values()].some((p) => p.ok && p.pub === pub)) return;
    for (const o of this.servers()) for (const [id, p] of o.peers) if (p.ok && p.pub === pub) return void this.node.send(o, id, { k: 'dm' });
  }
  /** Someone in a shared server came online. */
  met(pub) { const s = this.node.srv.get(this.idWith(pub)); if (s && this.hasMine(s)) this.announce(s); }
  asked(pub) { if (pub === this.node.pub || this.blocked(pub) || (!this.prefs.allow && !this.node.srv.has(this.idWith(pub)))) return; this.ensure(pub); }

  /* ---- what the window shows ---- */
  who(s) { const pub = this.other(s), m = s.st.members.get(pub), f = this.face(pub), known = m && m.name !== '?' && m.said; const x = known ? m : f ?? m; return { pub, name: x?.name && x.name !== '?' ? x.name : s.info.peer?.name || 'Someone', color: x?.color ?? 0, status: x?.status ?? '', pic: m?.pic ?? f?.pic ?? null, online: this.online(pub), state: this.state(pub) }; }
  list(pic) {
    const n = this.node, out = [];
    for (const s of n.srv.values()) if (s.info.dm && !s.info.off) {
      const l = s.st.messages.get(DM) ?? [], m = l.findLast((x) => !x.del); if (!s.info.open && !l.some((x) => !x.del && x.rx > (s.info.shut ?? 0))) continue;
      const b = m && n.body(s, m), w = this.who(s);
      out.push({ id: s.info.id, ...w, pic: pic(w.pic), unread: n.unread(s, DM), ts: m?.ts ?? 0, last: m ? (m.by === n.pub ? 'You: ' : '') + (b ? words(b.x).slice(0, 80) || (b.f.some((f) => /^image\//.test(f?.t ?? '')) ? 'A picture' : 'A file') : 'New message') : '' });
    }
    return out.sort((a, b) => b.ts - a.ts || a.name.localeCompare(b.name));
  }
  /** Everyone who can be written to, for "New message". */
  people(pic) {
    const all = new Map(); for (const s of this.servers()) for (const [pub, m] of s.st.members) if (m.active && pub !== this.node.pub && !all.has(pub) && !this.blocked(pub)) { const f = this.face(pub); all.set(pub, { pub, name: f?.name ?? m.name, color: f?.color ?? m.color, pic: pic(f?.pic), online: this.online(pub), state: this.state(pub), servers: [] }); }
    for (const s of this.servers()) for (const [pub, m] of s.st.members) if (m.active) all.get(pub)?.servers.push(s.st.name || s.info.name);
    return [...all.values()].sort((a, b) => b.online - a.online || a.name.localeCompare(b.name));
  }
  show() { const p = this.prefs; return { allow: p.allow, blocked: p.blocked.map((pub) => ({ pub, name: this.face(pub)?.name ?? p.names?.[pub] ?? '?' })) }; }
}
