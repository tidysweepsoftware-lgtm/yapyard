// Several people on a fake network, for the tests.
import { Store } from '../src/core/store.js';
import { Node } from '../src/core/node.js';

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export class World {
  constructor() { this.people = []; this.blocked = new Set(); this.sent = 0; }
  person(name, opt = {}) {
    // Like transport.js: a server can have several meeting places (topics); two people meet when they share one.
    const w = this, me = { name, rooms: new Set(), topics: new Map(), on: true, tags: [] };
    const net = {
      join: ({ srv, topic, pairs = [] }) => {
        const before = w.people.filter((o) => w.meets(me, o, srv)); me.rooms.add(srv); me.topics.set(srv, new Set([topic, ...pairs].filter(Boolean)));
        if (!me.on) return; for (const o of w.people) { const now = w.meets(me, o, srv), was = before.includes(o); if (now && !was) w.link(me, o, srv); else if (!now && was) { o.node.peerLeave(srv, me.id); me.node.peerLeave(srv, o.id); } }
      },
      leave: (srv) => { const before = w.people.filter((o) => w.meets(me, o, srv)); me.rooms.delete(srv); me.topics.delete(srv); for (const o of before) if (o !== me && o.on) o.node.peerLeave(srv, me.id); },
      listen: (tags) => { me.tags = tags; },
      post: (tag, data) => { w.letters = (w.letters ?? 0) + 1; setTimeout(() => { if (!me.on) return; for (const o of w.people) if (o !== me && o.on && o.tags.includes(tag) && w.ok(me, o)) o.node.privacy.letter(tag, data); }, 1); },
      send: (srv, to, m) => { w.sent++; const o = w.people.find((p) => p.id === to); const copy = JSON.parse(JSON.stringify(m)); setTimeout(() => { if (me.on && o?.on && w.meets(me, o, srv) && w.ok(me, o)) o.node.receive(srv, me.id, copy); }, 1); },
    };
    net.data = (srv, to, r, b) => { const o = w.people.find((p) => p.id === to), copy = w.spoil ? w.spoil(me, Uint8Array.from(b)) : Uint8Array.from(b); w.pieces = (w.pieces ?? 0) + 1; return new Promise((done) => setTimeout(() => { if (me.on && o?.on && o.rooms.has(srv) && w.ok(me, o)) o.node.data(srv, me.id, r, copy); done(); }, w.slow ?? 1)); };
    // YAP_LOCKED=1 runs every test on locked databases (at-rest.js).
    me.store = opt.store ?? (process.env.YAP_LOCKED ? (() => { const st = new Store(':memory:', { key: Buffer.alloc(32, name.length) }); st.lock(); return st; })() : new Store(':memory:')); if (!me.store.get('privacy', null)) me.store.set('privacy', { mode: opt.mode ?? 'direct' });
    me.node = new Node({ store: me.store, net, identity: opt.identity, now: opt.now, files: opt.files, devices: opt.devices });
    me.id = 'peer-' + name; this.people.push(me);
    if (!me.node.profile) me.node.setProfile({ name, color: 1 });
    return me;
  }
  ok(a, b) { return !this.blocked.has([a.name, b.name].sort().join()); }
  /** Two people meet in a server when they share one of its meeting places (a room joined without topics counts as everywhere). */
  meets(a, b, srv) { if (a === b || !a.rooms.has(srv) || !b.rooms.has(srv)) return false; const x = a.topics.get(srv), y = b.topics.get(srv); return !x || !y || [...x].some((t) => y.has(t)); }
  link(a, b, srv) { if (!a.on || !b.on || !this.meets(a, b, srv) || !this.ok(a, b)) return; a.node.peerJoin(srv, b.id, b.node.uid); b.node.peerJoin(srv, a.id, a.node.uid); }
  off(a) { a.on = false; for (const srv of a.rooms) for (const o of this.people) if (o !== a && o.on && this.meets(a, o, srv)) { o.node.peerLeave(srv, a.id); a.node.peerLeave(srv, o.id); } }
  back(a) { a.on = true; for (const srv of a.rooms) for (const o of this.people) this.link(a, o, srv); }
}
export const texts = (p, id, ch) => p.node.view(id, ch).server.messages.map((m) => m.x);
