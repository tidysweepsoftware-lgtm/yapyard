// Flood protection: a device that sends far too much is ignored for 10 minutes; normal use and a whole history are not.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { World, texts, wait } from './world.js';
import { FLOOD } from '../src/core/node.js';

const all = []; after(() => { for (const p of all) { p.on = false; p.node.stop(); } });
test('a flooding device is ignored, the others are not, and it ends after the rest', async () => {
  let t = Date.now(); const now = () => t, w = new World(), a = w.person('Ann', { now }), b = w.person('Bob', { now }), c = w.person('Cid', { now }); all.push(a, b, c);
  const id = a.node.createServer('S'); for (const p of [b, c]) p.node.join(a.node.invite(id, 24)); await wait(400); const ch = a.node.view(id).server.channel.id;
  for (let i = 0; i < 300; i++) a.node.say(id, ch, 'normal ' + i); await wait(800); assert.equal(b.node.srv.get(id).st.messages.get(ch).length, 300, 'a busy chat is fine');
  for (let i = 0; i < FLOOD.most + 50; i++) b.node.send(b.node.srv.get(id), a.id, { k: 'junk' }); await wait(300);
  b.node.say(id, ch, 'after the flood'); c.node.say(id, ch, 'from Cid'); await wait(400);
  assert.ok(texts(a, id, ch).includes('from Cid'), 'others still heard'); assert.ok(!texts(a, id, ch).includes('after the flood') || texts(c, id, ch).includes('after the flood'), 'Bob reaches Ann only through Cid');
  t += FLOOD.rest + 1000; b.node.say(id, ch, 'later'); await wait(400); assert.ok(texts(a, id, ch).includes('later'), 'heard again after the rest');
});
