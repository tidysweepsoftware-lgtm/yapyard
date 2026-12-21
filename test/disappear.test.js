// Disappearing messages: a timer per chat, counted from when a message was written. When it is up, the text and files go
// everywhere, also on a device that was offline, and a late copy cannot bring them back.
import test from 'node:test';
import assert from 'node:assert/strict';
import { World, texts, wait } from './world.js';
const H = 3600e3;
async function three() {
  let skip = 0; const w = new World(), now = () => Date.now() + skip, a = w.person('Ann', { now }), id = a.node.createServer('Game Night'), b = w.person('Ben', { now }), c = w.person('Cas', { now });
  for (const p of [b, c]) { p.node.join(a.node.invite(id, 0)); for (let i = 0; i < 60 && p.node.view(id)?.server?.members.length < 2; i++) await wait(50); } await wait(300);
  const ch = a.node.view(id).server.channels.find((x) => x.kind === 'text').id;
  return { w, a, b, c, id, ch, later: async (ms) => { skip += ms; for (const p of [a, b, c]) p.node.expire(); await wait(50); } };
}
const plain = (p, id, word) => p.store.db.prepare('SELECT count(*) n FROM events WHERE srv=? AND x LIKE ?').get(id, '%' + word + '%').n;
test('a message disappears everywhere when its time is up, also for someone who was offline', async () => {
  const { w, a, b, c, id, ch, later } = await three();
  assert.throws(() => b.node.setTtl(id, ch, 3600), /roles/); a.node.setTtl(id, ch, 3600); await wait(200);
  assert.equal(b.node.view(id, ch).server.channel.ttl, 3600);
  w.off(c); const news = []; c.node.onNews = (...x) => news.push(x);
  a.node.say(id, ch, 'secret plan'); await wait(200);
  const m = b.node.view(id, ch).server.messages.find((x) => x.x === 'secret plan'); assert.ok(m?.end > Date.now() + H - 60e3, 'it says when it goes');
  await later(H - 60e3); assert.ok(texts(b, id, ch).includes('secret plan'), 'not yet');
  await later(2 * 60e3); assert.ok(!texts(a, id, ch).includes('secret plan')); assert.ok(!texts(b, id, ch).includes('secret plan'));
  assert.equal(plain(a, id, 'secret'), 0); assert.equal(plain(b, id, 'secret'), 0);
  w.back(c); await wait(600); assert.ok(!texts(c, id, ch).includes('secret plan'), 'offline device never shows it'); assert.equal(plain(c, id, 'secret'), 0); assert.equal(news.length, 0, 'no notification');
});
test('an older app that says nothing follows the chat setting; turning it off keeps new messages', async () => {
  const { a, b, id, ch, later } = await three(); a.node.setTtl(id, ch, 86400); await wait(200);
  a.node.writeText(a.node.srv.get(id), 'msg', ch, { ch }, 'from an older app'); await wait(200); assert.ok(texts(b, id, ch).includes('from an older app'));
  a.node.say(id, ch, 'with timer'); await wait(100); a.node.setTtl(id, ch, 0); await wait(100); a.node.say(id, ch, 'kept'); await wait(200);
  await later(25 * H); assert.deepEqual(texts(b, id, ch).filter((x) => x !== 'from an older app' || true).filter((x) => ['from an older app', 'with timer', 'kept'].includes(x)), ['kept']);
});
test('in a private chat either person sets it, edits go with the message, and a restart keeps it gone', async () => {
  const { a, b, id, ch, later } = await three(); const dm = a.node.dm.open(b.node.pub); await wait(80);
  a.node.say(dm, 'dm', 'hi'); for (let i = 0; i < 100 && !b.node.srv.has(dm); i++) await wait(20); await wait(300); b.node.setTtl(dm, 'dm', 3600); await wait(300);
  assert.equal(a.node.view(dm, 'dm').server.channel.ttl, 3600);
  a.node.say(dm, 'dm', 'first'); await wait(200); const m = a.node.view(dm, 'dm').server.messages.find((x) => x.x === 'first'); a.node.edit(dm, m.id, 'changed'); await wait(200);
  assert.ok(texts(b, dm, 'dm').includes('changed'));
  await later(H + 1000); assert.ok(!texts(b, dm, 'dm').includes('changed')); assert.equal(plain(b, dm, 'changed'), 0); assert.equal(plain(b, dm, 'first'), 0);
  a.node.setTtl(id, ch, 3600); await wait(100); a.node.say(id, ch, 'pinned one'); await wait(100); const p = a.node.view(id, ch).server.messages.find((x) => x.x === 'pinned one'); a.node.pin(id, p.id, true); await wait(100); assert.equal(a.node.pins(id, ch).length, 1);
  await later(H + 1000); a.node.srv.get(id).st.rebuild(a.store.events(id).map((r) => a.node.parse(r))); assert.ok(!texts(a, id, ch).includes('pinned one'), 'gone after a rebuild too'); assert.equal(a.node.pins(id, ch).length, 0); assert.equal(a.node.search(id, 'pinned').length ?? a.node.search(id, 'pinned').hits?.length ?? 0, 0);
});
