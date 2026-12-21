// Friends (trust shown as friends): a whole server asked at once, Accept all, and joining with an invite in Direct makes
// the inviter and the joiner friends without a question.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { World, wait } from './world.js';

const all = []; after(() => { for (const p of all) { p.on = false; p.node.stop(); } });
const people = (w, mode, ...names) => names.map((n) => { const p = w.person(n, { mode }); p.node.start(); all.push(p); return p; });
const lines = (w, p, id) => w.people.filter((o) => o !== p && o.on && w.meets(p, o, id) && w.ok(p, o)).map((o) => o.name).sort();
const friend = (p, q) => p.node.privacy.mutual(q.node.pub);
const until = async (f, ms = 4000) => { for (let t = 0; t < ms && !f(); t += 50) await wait(50); return f(); };

test('Hidden: one click asks the whole server, Accept all answers them, and everyone connects', async () => {
  const w = new World(), [a, b, c, d] = people(w, 'hidden', 'A', 'B', 'C', 'D'), id = a.node.createServer('Game Night');
  for (const p of [b, c, d]) { p.node.join(a.node.invite(id, 24)); await until(() => a.node.privacy.view().asks.length); a.node.privacy.letIn(p.node.pub, id); await until(() => friend(a, p) && friend(p, a)); }
  assert.ok([b, c, d].every((p) => friend(a, p)), 'everyone let in is a friend of the inviter');
  await until(() => [b, c, d].every((p) => p.node.srv.get(id)?.st.members.size === 4));
  assert.equal(b.node.privacy.friendServer(id), 2, 'B asks C and D, not A who is already a friend');
  assert.equal(b.node.privacy.friendServer(id), 0, 'asking again sends nothing new');
  await until(() => c.node.privacy.view().people.some((x) => x.pub === b.node.pub && x.them));
  assert.deepEqual(lines(w, b, id), ['A'], 'nothing connects before they accept');
  // D gets a second request too, then accepts both at once.
  c.node.privacy.trust(d.node.pub, true); await until(() => d.node.privacy.view().people.filter((x) => x.them && !x.me).length === 2);
  assert.equal(d.node.privacy.acceptAll(), 2); assert.equal(c.node.privacy.acceptAll(), 1);
  await until(() => lines(w, b, id).length === 3 && lines(w, d, id).length === 3);
  assert.deepEqual(lines(w, b, id), ['A', 'C', 'D']); assert.deepEqual(lines(w, d, id), ['A', 'B', 'C']);
});

test('Direct: someone who joins with your invite becomes your friend without a question', async () => {
  const w = new World(), [a, b] = people(w, 'direct', 'A', 'B'), id = a.node.createServer('Game Night');
  b.node.join(a.node.invite(id, 24)); assert.ok(await until(() => friend(a, b) && friend(b, a)), 'friends both ways');
  assert.equal(a.node.privacy.view().asks.length, 0, 'no question waits');
  // Changing to Hidden later keeps the two connected.
  for (const p of [a, b]) p.node.privacy.choose({ mode: 'hidden' }); assert.ok(await until(() => lines(w, a, id).includes('B')), 'still connected in Hidden');
});

test('a blocked person gets no request from Add everyone as friends', async () => {
  const w = new World(), [a, b, c] = people(w, 'direct', 'A', 'B', 'C'), id = a.node.createServer('S');
  for (const p of [b, c]) p.node.join(a.node.invite(id, 24)); await until(() => [a, b, c].every((p) => p.node.srv.get(id)?.st.members.size === 3));
  b.node.dm.block(c.node.pub, true); assert.equal(b.node.privacy.friendServer(id), 0, 'A is a friend already, C is blocked');
});

test('after the update: members who came with an invite before become friends by themselves, once', async () => {
  const w = new World(), [a, b, c] = people(w, 'direct', 'A', 'B', 'C'), id = a.node.createServer('S');
  for (const p of [b, c]) p.node.join(a.node.invite(id, 24)); await until(() => [a, b, c].every((p) => p.node.srv.get(id)?.st.members.size === 3));
  await until(() => friend(a, b) && friend(a, c));
  // As on a version before the rule: nobody is a friend, nothing was read from the history yet.
  for (const p of [a, b, c]) { p.node.stop(); for (const k of ['trust', 'invited', 'outbox']) p.node.store.set(k, k === 'trust' ? {} : []); p.node.privacy.done = null; p.node.privacy.saved = null; }
  for (const p of [a, b, c]) p.node.start();
  assert.ok(await until(() => friend(a, b) && friend(b, a) && friend(a, c) && friend(c, a)), 'A and the people A invited are friends again');
  assert.ok(!friend(b, c), 'B and C did not invite each other');
  // A removes B: it stays removed after a restart.
  a.node.privacy.trust(b.node.pub, false); await until(() => !friend(b, a)); a.node.stop(); a.node.start(); await wait(300);
  assert.ok(!a.node.privacy.list[b.node.pub]?.me, 'a removed friend is not added again');
});
