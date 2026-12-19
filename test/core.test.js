// Runs several people against each other over a fake network. `npm test`
import test from 'node:test';
import assert from 'node:assert/strict';
import { Node, TAG } from '../src/core/node.js';
import { World, texts, wait } from './world.js';
import { b64, idOf, newIdentity, pubOf, readLink, signer, userIdOf } from '../src/core/crypto.js';
import { getVerifiedPubKeyRecord } from '../node_modules/@trystero-p2p/core/dist/identity.mjs';

async function pair() {
  const w = new World(), a = w.person('Ann'), b = w.person('Ben');
  const id = a.node.createServer('Game Night'), link = a.node.invite(id, 24);
  b.node.join(link); await wait(300);
  const ch = a.node.view(id).server.channel.id;
  return { w, a, b, id, ch, link };
}

test('our ids match the ones the connection library checks', async () => {
  for (let i = 0; i < 5; i++) { const pub = pubOf(newIdentity()); assert.equal((await getVerifiedPubKeyRecord(pub)).userId, userIdOf(pub)); }
});
test('join with a link and chat both ways', async () => {
  const { a, b, id, ch } = await pair();
  const v = b.node.view(id).server;
  assert.equal(v.name, 'Game Night'); assert.equal(v.pending, false);
  assert.deepEqual(a.node.view(id).server.members.map((m) => [m.name, m.online]), [['Ann', true], ['Ben', true]]);
  a.node.say(id, ch, 'hi'); b.node.say(id, ch, 'hello'); await wait(250);
  assert.deepEqual(texts(a, id, ch).sort(), ['hello', 'hi']); assert.deepEqual(texts(a, id, ch), texts(b, id, ch));
  assert.deepEqual(a.node.view(id).server.delivery.waiting, []);
  assert.equal(b.node.view(null).servers[0].unread, 1); b.node.markRead(id, ch); assert.equal(b.node.view(null).servers[0].unread, 0);
});
test('messages reach someone who was offline, also through a third person', async () => {
  const { w, a, b, id, ch, link } = await pair();
  const c = w.person('Cas'); c.node.join(link); await wait(300);
  w.off(c); a.node.say(id, ch, 'one'); b.node.say(id, ch, 'two'); await wait(200);
  assert.deepEqual(a.node.view(id).server.delivery.waiting, ['Cas']);
  w.off(a); w.back(c); await wait(300);
  assert.deepEqual(texts(c, id, ch), texts(b, id, ch)); assert.equal(texts(c, id, ch).length, 2);
});
test('two people who cannot reach each other still talk through a third', async () => {
  const { w, a, b, id, ch, link } = await pair();
  w.blocked.add('Ann,Cas'); const c = w.person('Cas'); c.node.join(link); await wait(2200);
  a.node.say(id, ch, 'from Ann'); c.node.say(id, ch, 'from Cas'); await wait(2200);
  assert.equal(texts(c, id, ch).length, 2); assert.deepEqual(texts(a, id, ch), texts(c, id, ch)); assert.deepEqual(texts(b, id, ch), texts(c, id, ch));
});
test('writing apart ends in the same order for everyone', async () => {
  const { w, a, b, id, ch } = await pair();
  w.off(b); for (let i = 0; i < 20; i++) { a.node.say(id, ch, 'a' + i); b.node.say(id, ch, 'b' + i); }
  w.back(b); await wait(400);
  assert.equal(texts(a, id, ch).length, 40); assert.deepEqual(texts(a, id, ch), texts(b, id, ch));
});
test('expired, stopped and made-up links let nobody in', async () => {
  let t = Date.now(); const now = () => t; const w = new World(), a = w.person('Ann', { now });
  const id = a.node.createServer('S'), old = a.node.invite(id, 1), stop = a.node.invite(id, 0); a.node.stopInvites(id);
  const b = w.person('Ben', { now }); b.node.join(stop); await wait(100); assert.equal(b.node.view(id).server.problem, 'old');
  const id2 = a.node.createServer('T'), l2 = a.node.invite(id2, 1); t += 2 * 3600_000;
  b.node.join(l2); await wait(100); assert.equal(b.node.view(id2).server.problem, 'old'); assert.equal(b.node.view(id2).server.name, '');
  const l = readLink(l2), fake = 'p2pchat://join/' + b64(Buffer.concat([Buffer.from([1]), Buffer.from(l.srv, 'base64url'), Buffer.from(l.topic, 'base64url'), Buffer.alloc(16, 7)]));
  const c = w.person('Cas', { now }); c.node.join(fake); await wait(100);
  assert.equal(c.node.view(id2).server.problem, 'unknown'); assert.equal(a.node.view(id2).server.members.length, 1);
  assert.equal(c.store.events(id2).length, 0); assert.throws(() => c.node.join('p2pchat://join/abc'), /complete invite link/);
  const good = a.node.invite(id2, 1); b.node.join(good); await wait(300); assert.equal(b.node.view(id2).server.pending, false); assert.ok(old);
});
test('outsiders and forged events are refused', async () => {
  const { w, a, b, id, ch } = await pair(); const n = a.store.events(id).length;
  const x = newIdentity(), p = (o) => JSON.stringify({ v: 1, srv: id, by: pubOf(x), dev: 'abcdefgh', seq: 1, prev: '', lam: 99, ts: Date.now(), t: 'msg', b: { ch, x: 'evil' }, ...o });
  const own = p(); a.node.receive(id, 'peer-Ben', { k: 'ev', l: [{ p: own, s: b64(signer(x)(TAG + own)) }] });
  const asAnn = p({ by: a.node.pub }); b.node.receive(id, 'peer-Ann', { k: 'ev', l: [{ p: asAnn, s: b64(signer(x)(TAG + asAnn)) }] });
  for (const bad of [null, 1, {}, { k: 'ev', l: [null, 1, { p: '{', s: '' }] }, { k: 'have', v: { x: 'y' } }, { k: 'hi', pub: pubOf(x) }]) a.node.receive(id, 'peer-Ben', bad);
  await wait(200); assert.equal(a.store.events(id).length, n); assert.ok(!texts(b, id, ch).includes('evil'));
  // Someone with only the meeting place, no invite, gets nothing.
  const c = w.person('Cas'); c.node.load({ id, topic: 'x', pending: true, dev: 'abcdefgh' }); c.node.net.join({ srv: id }); await wait(200); assert.equal(c.store.events(id).length, 0);
});
test('members cannot manage channels, even with a changed app', async () => {
  const { a, b, id } = await pair();
  assert.throws(() => b.node.saveChannel(id, { name: 'mine' }), /roles do not allow/); assert.throws(() => b.node.setRoles(id, b.node.pub, []), /roles do not allow/);
  b.node.write(b.node.srv.get(id), 'channel', { id: 'zzz', name: 'mine' }); await wait(200);
  assert.deepEqual(a.node.view(id).server.channels.map((c) => c.name), ['general', 'Lounge']);
  const c2 = a.node.saveChannel(id, { name: 'Raid Planning' }); await wait(150); assert.deepEqual(b.node.view(id).server.channels.map((c) => c.name), ['general', 'Lounge', 'raid-planning']);
  a.node.removeChannel(id, c2); await wait(150); assert.equal(b.node.view(id).server.channels.length, 2); assert.throws(() => b.node.say(id, c2, 'x'), /deleted/);
});
test('everything is still there after a restart', async () => {
  const { a, b, id, ch } = await pair(); a.node.say(id, ch, 'keep me'); await wait(250);
  const again = new Node({ store: b.store, net: { join() {}, leave() {}, send() {} }, identity: b.node.jwk });
  assert.deepEqual(again.view(id, ch).server.messages.map((m) => m.x), ['keep me']); assert.equal(again.profile.name, 'Ben'); assert.equal(again.view(id).server.name, 'Game Night');
  again.say(id, ch, 'after restart'); assert.equal(again.view(id, ch).server.messages.length, 2);
});
test('leaving removes the person, and a new link lets them back', async () => {
  const { a, b, id, ch } = await pair(); b.node.say(id, ch, 'bye'); await wait(150); b.node.leave(id); await wait(150);
  assert.deepEqual(a.node.view(id).server.members.map((m) => m.name), ['Ann']); assert.deepEqual(texts(a, id, ch), ['bye']); assert.equal(b.node.view(null).servers.length, 0);
  b.node.join(a.node.invite(id, 1)); await wait(400); assert.equal(b.node.view(id).server.pending, false); b.node.say(id, ch, 'back'); await wait(300);
  assert.deepEqual(texts(a, id, ch), ['bye', 'back']); assert.deepEqual(texts(b, id, ch), ['bye', 'back']);
});
test('ten people stay in step without flooding each other', async () => {
  const { w, a, id, ch, link } = await pair(); const all = [...w.people];
  for (let i = 0; i < 8; i++) { const p = w.person('P' + i); p.node.join(link); all.push(p); }
  await wait(2500); w.sent = 0; for (const p of all) p.node.say(id, ch, 'from ' + p.name); await wait(2500);
  for (const p of all) { assert.equal(texts(p, id, ch).length, 10); assert.deepEqual(texts(p, id, ch), texts(a, id, ch)); assert.equal(p.node.view(id).server.members.length, 10); }
  assert.ok(w.sent < 1200, 'sent ' + w.sent);
});
test('a long history arrives quickly', async () => {
  const { w, a, id, ch, link } = await pair(); for (let i = 0; i < 2000; i++) a.node.say(id, ch, 'line ' + i);
  const c = w.person('Cas'), t = Date.now(); c.node.join(link); while (c.node.view(id).server.total < 2000 && Date.now() - t < 20000) await wait(50);
  assert.equal(c.node.view(id).server.total, 2000); assert.ok(Date.now() - t < 8000, 'took ' + (Date.now() - t)); assert.equal(idOf('a').length, 22);
});
