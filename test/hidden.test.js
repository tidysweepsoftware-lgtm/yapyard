// Hidden from strangers: people meet only in private places of two people who both said yes. Join and trust requests go
// through the locked mailbox, never over a connection. A and C do not trust each other, B is trusted by both, D has a copied invite.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { World, texts, wait } from './world.js';
import { boxOf, lockLetter, openLetter } from '../src/core/privacy.js';
import { readLink } from '../src/core/crypto.js';

const all = []; after(() => { for (const p of all) { p.on = false; p.node.stop(); } });
const people = (w, ...names) => names.map((n) => { const p = w.person(n, { mode: 'hidden' }); p.node.start(); all.push(p); return p; });
/** Who this person has a line to in this server, by name. */
const lines = (w, p, id) => w.people.filter((o) => o !== p && o.on && w.meets(p, o, id) && w.ok(p, o)).map((o) => o.name).sort();
const member = (p, id, q) => !!p.node.srv.get(id)?.st.members.get(q.node.pub)?.active;

test('letters: only the person they are for can open them, and the sender is proved', () => {
  const w = new World(), [a, b, c] = people(w, 'A', 'B', 'C');
  const x = lockLetter(a.node.jwk, a.node.sign, b.node.pub, { t: 'trust', on: true, id: 'abc', at: 1 });
  assert.deepEqual(openLetter(b.node.pair, b.node.pub, x), { from: a.node.pub, body: { t: 'trust', on: true, id: 'abc', at: 1 } });
  assert.equal(openLetter(c.node.pair, c.node.pub, x), null, 'C cannot open it'); assert.ok(!x.includes(a.node.pub), 'the sender is not readable from outside');
  assert.notEqual(boxOf(a.node.pub), boxOf(b.node.pub));
});
test('old and new invite links', () => {
  const w = new World(), [a] = people(w, 'A'), id = a.node.createServer('S'), link = a.node.invite(id, 24), l = readLink(link);
  assert.equal(l.by, a.node.pub); assert.equal(readLink('Join me: ' + link + ' see you').by, a.node.pub);
  const old = link.split('/').slice(0, 4).join('/'); assert.equal(readLink(old).by, null); assert.equal(readLink(old).srv, id);
});
test('Hidden: nobody meets a stranger, messages travel through the trusted person, a copied invite gives nothing', async () => {
  const w = new World(), [a, b, c, d] = people(w, 'A', 'B', 'C', 'D');
  const id = a.node.createServer('Game Night'); await wait(50); assert.deepEqual(lines(w, a, id), [], 'the owner sits in no shared place');
  const link = a.node.invite(id, 24);
  // B joins: the request waits for A's yes. Nothing connects before.
  b.node.join(link); await wait(100); assert.deepEqual(lines(w, b, id), []); const ask = a.node.privacy.view().asks; assert.equal(ask.length, 1); assert.equal(ask[0].name, 'B');
  a.node.privacy.letIn(b.node.pub, id); await wait(600); assert.ok(member(a, id, b), 'B is let in'); assert.deepEqual(lines(w, a, id), ['B']);
  // C joins with its own link of A's and is let in. B trusts C too, C did not ask A for anything else.
  c.node.join(a.node.invite(id, 24)); await wait(100); a.node.privacy.letIn(c.node.pub, id); await wait(600); assert.ok(member(a, id, c));
  b.node.privacy.trust(c.node.pub, true); await wait(100); assert.deepEqual(lines(w, b, id), ['A'], 'one side alone opens nothing'); assert.equal(c.node.privacy.view().people.find((x) => x.pub === b.node.pub)?.them, true, 'C sees the request');
  c.node.privacy.trust(b.node.pub, true); await wait(400); assert.deepEqual(lines(w, b, id), ['A', 'C']);
  // A and C trust each other through the invite. Next A takes it back, so B becomes the only way between them.
  assert.deepEqual(lines(w, c, id), ['A', 'B']);
  // A takes back trust in C: their place ends at once, and C's messages still reach A through B.
  a.node.privacy.trust(c.node.pub, false); await wait(300); assert.deepEqual(lines(w, a, id), ['B']); assert.deepEqual(lines(w, c, id), ['B']);
  const ch = a.node.view(id).server.channel.id; c.node.say(id, ch, 'hello from C'); await wait(1500); assert.ok(texts(b, id, ch).includes('hello from C'), 'B has it'); assert.ok(texts(a, id, ch).includes('hello from C'), 'through B');
  // D has a copy of C's invite link. It asks A, A never says yes: D meets nobody and learns nothing.
  d.node.join(link); await wait(300); assert.equal(a.node.privacy.view().asks.length, 1); a.node.privacy.refuse(d.node.pub, id); await wait(300);
  assert.deepEqual(lines(w, d, id), []); for (const p of [a, b, c]) assert.ok(!lines(w, p, id).includes('D'));
  // Direct: the shared place again, for those who choose it.
  b.node.privacy.put({ mode: 'direct' }); d.node.privacy.put({ mode: 'direct' }); await wait(300); assert.ok(lines(w, b, id).includes('D'), 'two Direct people meet in the shared place');
  assert.ok(!lines(w, a, id).includes('D') && !lines(w, c, id).includes('D'), 'Hidden people still do not');
});
test('a trust request waits in the outbox until the other one is online', async () => {
  const w = new World(), [a, b] = people(w, 'A', 'B'); w.off(b); a.node.privacy.trust(b.node.pub, true); await wait(50);
  assert.equal(a.node.privacy.view().people[0].waiting, true); w.back(b); a.node.privacy.flush(); await wait(100);
  assert.equal(a.node.privacy.view().people[0].waiting, false, 'B confirmed it'); assert.equal(b.node.privacy.view().people[0].them, true);
});
