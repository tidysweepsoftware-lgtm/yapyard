// Several people on a fake network, for the tests.
import { Store } from '../src/core/store.js';
import { Node } from '../src/core/node.js';

export const wait = (ms) => new Promise((r) => setTimeout(r, ms));
export class World {
  constructor() { this.people = []; this.blocked = new Set(); this.sent = 0; }
  person(name, opt = {}) {
    const w = this, me = { name, rooms: new Set(), on: true };
    const net = {
      join: ({ srv }) => { if (me.rooms.has(srv)) return; me.rooms.add(srv); if (me.on) for (const o of w.people) w.link(me, o, srv); },
      leave: (srv) => { me.rooms.delete(srv); for (const o of w.people) if (o !== me && o.on && o.rooms.has(srv)) o.node.peerLeave(srv, me.id); },
      send: (srv, to, m) => { w.sent++; const o = w.people.find((p) => p.id === to); const copy = JSON.parse(JSON.stringify(m)); setTimeout(() => { if (me.on && o?.on && o.rooms.has(srv) && w.ok(me, o)) o.node.receive(srv, me.id, copy); }, 1); },
    };
    net.data = (srv, to, r, b) => { const o = w.people.find((p) => p.id === to), copy = w.spoil ? w.spoil(me, Uint8Array.from(b)) : Uint8Array.from(b); w.pieces = (w.pieces ?? 0) + 1; return new Promise((done) => setTimeout(() => { if (me.on && o?.on && o.rooms.has(srv) && w.ok(me, o)) o.node.data(srv, me.id, r, copy); done(); }, w.slow ?? 1)); };
    me.store = opt.store ?? new Store(':memory:');
    me.node = new Node({ store: me.store, net, identity: opt.identity, now: opt.now, files: opt.files, devices: opt.devices });
    me.id = 'peer-' + name; this.people.push(me);
    if (!me.node.profile) me.node.setProfile({ name, color: 1 });
    return me;
  }
  ok(a, b) { return !this.blocked.has([a.name, b.name].sort().join()); }
  link(a, b, srv) { if (a === b || !a.on || !b.on || !a.rooms.has(srv) || !b.rooms.has(srv) || !this.ok(a, b)) return; a.node.peerJoin(srv, b.id, b.node.uid); b.node.peerJoin(srv, a.id, a.node.uid); }
  off(a) { a.on = false; for (const srv of a.rooms) for (const o of this.people) if (o !== a && o.on && o.rooms.has(srv)) { o.node.peerLeave(srv, a.id); a.node.peerLeave(srv, o.id); } }
  back(a) { a.on = true; for (const srv of a.rooms) for (const o of this.people) this.link(a, o, srv); }
}
export const texts = (p, id, ch) => p.node.view(id, ch).server.messages.map((m) => m.x);
