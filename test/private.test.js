// Private chats: two people, no invite, nobody else, and nothing a changed app could bend.
import test from 'node:test';
import assert from 'node:assert/strict';
import { World, texts, wait } from './world.js';
import { b64, idOf } from '../src/core/crypto.js';
import { TAG } from '../src/core/node.js';

const until = async (f, what) => { for (let i = 0; i < 150; i++) { if (f()) return; await wait(20); } throw new Error('waited for ' + what); };
async function party(n = 3) {
  const w = new World(), ps = Array.from({ length: n }, (_, i) => w.person('P' + i)), id = ps[0].node.createServer('Game Night');
  for (const p of ps.slice(1)) p.node.join(ps[0].node.invite(id, 0)); for (const p of ps) await until(() => p.node.view(id).server?.members.length === n, 'members'); return { w, ps, id };
}
const dms = (p) => p.node.view().dms, got = (p, id, x) => until(() => p.node.srv.has(id) && texts(p, id, 'dm').includes(x), `${p.name} gets ${x}`);

test('a message arrives, both ways, and the third person knows nothing', async () => {
  const { ps: [a, b, c] } = await party(), id = a.node.dm.open(b.node.pub); await wait(80);
  assert.equal(dms(a).length, 1); assert.equal(b.node.srv.has(id), false, 'opening alone tells nobody'); a.node.say(id, 'dm', 'hi there'); await got(b, id, 'hi there');
  const d = dms(b)[0]; assert.deepEqual([d.id, d.name, d.unread, d.last, d.online], [id, 'P0', 1, 'hi there', true]); assert.equal(b.node.view().servers.length, 1, 'not in the list of servers');
  b.node.say(id, 'dm', 'hello'); await got(a, id, 'hello'); await until(() => a.node.view(id).server.delivery?.waiting.length === 0, 'delivered'); assert.equal(dms(b)[0].unread, 0); assert.equal(dms(b)[0].last, 'You: hello');
  assert.equal(c.node.srv.size, 1); assert.equal(dms(c).length, 0); assert.ok(!JSON.stringify(c.store.db.prepare('SELECT p,x FROM events').all()).includes('hi there'));
  const v = b.node.view(id).server; assert.deepEqual([v.name, v.members.length, v.can.send, v.can.channels, v.can.delete, v.channels.length], ['P0', 2, true, false, false, 1]);
});
test('both start at the same time and land in one chat', async () => {
  const { w, ps: [a, b] } = await party(2); w.off(b); const x = a.node.dm.open(b.node.pub), y = b.node.dm.open(a.node.pub); assert.equal(x, y); a.node.say(x, 'dm', 'one'); b.node.say(y, 'dm', 'two'); w.back(b);
  await got(a, x, 'two'); await got(b, x, 'one'); assert.deepEqual(texts(a, x, 'dm'), texts(b, x, 'dm'));
});
test('a message waits for someone who is offline, also when the server is gone', async () => {
  const { w, ps: [a, b], id: srv } = await party(2); w.off(b); const id = a.node.dm.open(b.node.pub); a.node.say(id, 'dm', 'later'); assert.equal(a.node.view(id).server.delivery.waiting.length, 1); w.back(b); await got(b, id, 'later');
  b.node.leave(srv); await wait(60); a.node.say(id, 'dm', 'still here'); await got(b, id, 'still here'); assert.equal(dms(b)[0].name, 'P0', 'the name stays known');
  const again = w.person('P1', { store: b.store, identity: b.node.jwk }); assert.deepEqual(texts(again, id, 'dm'), ['later', 'still here'], 'there after a restart');
});
test('closing hides it until the next message', async () => {
  const { ps: [a, b] } = await party(2), id = a.node.dm.open(b.node.pub); a.node.say(id, 'dm', 'one'); await got(b, id, 'one'); b.node.dm.close(id); assert.equal(dms(b).length, 0); await wait(40); assert.equal(dms(b).length, 0);
  a.node.say(id, 'dm', 'two'); await until(() => dms(b).length === 1, 'back'); assert.equal(dms(b)[0].unread, 1); assert.deepEqual(texts(b, id, 'dm'), ['one', 'two']);
});
test('a blocked person does not get through and is not told, and can be let in again', async () => {
  const { ps: [a, b] } = await party(2), id = a.node.dm.open(b.node.pub); a.node.say(id, 'dm', 'one'); await got(b, id, 'one'); b.node.dm.block(a.node.pub, true); await wait(40);
  a.node.say(id, 'dm', 'two'); await wait(200); assert.equal(dms(b).length, 0); assert.equal(b.node.view(id).server, null); assert.ok(!b.store.db.prepare('SELECT x FROM events').all().some((r) => r.x?.includes('two'))); assert.equal(a.node.view(id).server.delivery.waiting.length, 1);
  assert.throws(() => b.node.dm.open(a.node.pub), /blocked/); assert.equal(b.node.view().dm.blocked[0].name, 'P0'); b.node.dm.block(a.node.pub, false); await got(b, id, 'two');
});
test('with private messages off, nobody new can start one', async () => {
  const { ps: [a, b, c] } = await party(); b.node.dm.put({ allow: false }); const id = a.node.dm.open(b.node.pub); a.node.say(id, 'dm', 'hi'); await wait(200); assert.equal(b.node.srv.has(id), false);
  const own = b.node.dm.open(c.node.pub); b.node.say(own, 'dm', 'hey'); await got(c, own, 'hey'); c.node.say(own, 'dm', 'yes'); await got(b, own, 'yes'); b.node.dm.put({ allow: true });
  a.node.say(id, 'dm', 'again'); await got(b, id, 'hi');
});
test('a third person who knows the place is refused', async () => {
  const { w, ps: [a, b, c] } = await party(), id = a.node.dm.open(b.node.pub); a.node.say(id, 'dm', 'secret'); await got(b, id, 'secret');
  const info = { ...a.node.srv.get(id).info, dev: 'abcdefgh' }; c.node.load(info); c.node.net.join({ srv: id, topic: info.topic }); await wait(200); assert.equal(texts(c, id, 'dm').length, 0); assert.ok([...a.node.srv.get(id).peers.values()].filter((p) => p.pub === c.node.pub).every((p) => !p.ok)); void w;
  const p = JSON.stringify({ v: 1, srv: id, by: c.node.pub, dev: 'abcdefgh', seq: 1, prev: '', lam: 99, ts: Date.now(), t: 'msg', b: { ch: 'dm', x: 'let me in' } }); assert.equal(a.node.accept(a.node.srv.get(id), { p, s: b64(c.node.sign(TAG + p)) }), null);
  assert.notEqual(a.node.dm.placeWith(b.node.pub), c.node.dm.placeWith(b.node.pub)); assert.equal(a.node.dm.placeWith(b.node.pub), b.node.dm.placeWith(a.node.pub)); assert.equal(idOf('x').length, 22);
});
test('a changed app cannot change the chat or the other person’s messages', async () => {
  const { ps: [a, b] } = await party(2), id = a.node.dm.open(b.node.pub); a.node.say(id, 'dm', 'mine'); await got(b, id, 'mine'); const s = b.node.srv.get(id), m = b.node.view(id).server.messages[0].id;
  for (const [t, x] of [['del', { m }], ['leave', {}], ['rename', { name: 'Bad' }], ['role', { id: 'all', perms: [] }], ['channel', { id: 'dm', name: 'bad' }], ['channel-off', { id: 'dm' }], ['kick', { who: a.node.pub }], ['invite', { id: 'i', pub: 'x', exp: 0 }], ['hush', { who: a.node.pub, on: true }], ['admit', { who: 'x' }]]) b.node.write(s, t, x);
  b.node.say(id, 'dm', 'end'); await got(a, id, 'end'); assert.deepEqual(texts(a, id, 'dm'), ['mine', 'end']); const v = a.node.view(id).server; assert.deepEqual([v.members.length, v.channels.length, v.can.send, a.node.srv.get(id).st.invites.size], [2, 1, true, 0]);
  assert.throws(() => b.node.erase(id, m), /do not allow/); assert.throws(() => b.node.invite(id, 0), /do not allow/);
});
test('edit, reactions, pins, deleting and search work inside', async () => {
  const { ps: [a, b] } = await party(2), id = a.node.dm.open(b.node.pub); a.node.say(id, 'dm', 'first draft'); await got(b, id, 'first draft'); const m = a.node.view(id).server.messages[0].id;
  a.node.edit(id, m, 'final'); b.node.react(id, m, '👍'); b.node.pin(id, m, true); await got(b, id, 'final'); await until(() => a.node.view(id).server.messages[0].re.length === 1 && a.node.view(id).server.messages[0].pin, 'reaction and pin'); assert.equal(a.node.search(id, 'final').total, 1); a.node.erase(id, m); await until(() => !texts(b, id, 'dm').length, 'erased');
});
test('who can be written to', async () => {
  const { w, ps: [a, b, c] } = await party(); await until(() => a.node.people().every((p) => p.name !== '?'), 'names'); w.off(c); await wait(40); assert.deepEqual(a.node.people().map((p) => [p.name, p.online, p.servers]), [['P1', true, ['Game Night']], ['P2', false, ['Game Night']]]);
  assert.throws(() => a.node.dm.open(a.node.pub), /cannot/); const x = w.person('Stranger'); assert.throws(() => a.node.dm.open(x.node.pub), /share a server/); void b;
});
