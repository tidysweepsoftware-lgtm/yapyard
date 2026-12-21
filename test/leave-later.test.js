// Leaving while nobody else is online: the goodbye is kept and handed over later, so the others stop listing this person.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { World, wait } from './world.js';

const all = []; after(() => { for (const p of all) { p.on = false; p.node.stop(); } });
const listed = (p, id, pub) => p.node.view(id).server.members.some((m) => m.pub === pub);
test('a goodbye said while the others are away arrives when they come back', async () => {
  const w = new World(), a = w.person('Ann'), f = w.person('Fay'); all.push(a, f);
  const id = a.node.createServer('Game Night'); f.node.join(a.node.invite(id, 24)); await wait(400); assert.ok(listed(a, id, f.node.pub));
  w.off(a); await wait(100); f.node.leave(id); await wait(1500);
  assert.equal(f.node.view(null).servers.length, 0, 'gone from Fay at once'); assert.ok(f.node.store.get('byes', {})[id], 'the goodbye waits');
  w.back(a); await wait(1500);
  assert.equal(listed(a, id, f.node.pub), false, 'Ann no longer lists Fay'); assert.equal(f.node.store.get('byes', {})[id], undefined, 'delivered, the place is left');
});
test('a goodbye with others online goes at once', async () => {
  const w = new World(), a = w.person('Ann'), f = w.person('Fay'); all.push(a, f);
  const id = a.node.createServer('Game Night'); f.node.join(a.node.invite(id, 24)); await wait(400); f.node.leave(id); await wait(800);
  assert.equal(listed(a, id, f.node.pub), false); assert.equal(f.node.store.get('byes', {})[id], undefined);
});
