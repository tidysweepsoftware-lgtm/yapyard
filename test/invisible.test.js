// Appear offline: the others show this person as offline, messages still go both ways, and friends who pass things on say so too.
import test from 'node:test';
import assert from 'node:assert/strict';
import { World, texts, wait } from './world.js';
const V = (p, id) => p.node.view(id).server, on = (p, id, name) => V(p, id).members.find((m) => m.name === name).online;
async function four() {
  const w = new World(); w.blocked.add(['P2', 'P3'].sort().join()); const a = w.person('P0'), id = a.node.createServer('Game Night'), all = [a];
  for (const n of ['P1', 'P2', 'P3']) { const p = w.person(n); p.node.join(a.node.invite(id, 0)); all.push(p); for (let i = 0; i < 60 && V(p, id)?.members.length !== all.length; i++) await wait(50); }
  await wait(300); return { w, all, id };
}
test('appear offline: shown offline directly and through a friend, messages still arrive, and back again', async () => {
  const { all: [a, b, c, d], id } = await four();
  assert.equal(on(c, id, 'P3'), true, 'P3 is seen through a friend'); assert.equal(on(a, id, 'P3'), true);
  d.node.setHide(true); await wait(600);
  assert.equal(on(a, id, 'P3'), false, 'direct'); assert.equal(on(c, id, 'P3'), false, 'through a friend'); assert.equal(on(d, id, 'P3'), false, 'itself too');
  assert.equal(d.node.view(id).me.hide, true);
  const ch = V(a, id).channels.find((x) => x.kind === 'text').id; a.node.say(id, ch, 'hello hidden'); await wait(300);
  assert.ok(texts(d, id, ch).includes('hello hidden'), 'messages still arrive');
  d.node.say(id, ch, 'still here'); await wait(300); assert.ok(texts(a, id, ch).includes('still here'));
  d.node.setHide(false); await wait(600); assert.equal(on(a, id, 'P3'), true); assert.equal(on(c, id, 'P3'), true);
});
test('appear offline holds for someone who connects later', async () => {
  const { w, all: [a, , , d], id } = await four(); d.node.setHide(true); await wait(300);
  const e = w.person('P4'); e.node.join(a.node.invite(id, 0)); for (let i = 0; i < 80 && V(e, id)?.members.length !== 5; i++) await wait(50); await wait(400);
  assert.equal(on(e, id, 'P3'), false); assert.equal(on(e, id, 'P0'), true);
});
