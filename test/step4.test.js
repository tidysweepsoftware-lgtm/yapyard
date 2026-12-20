// Voice channels: who is where, the size of a room, roles, private channels, muting for everyone.
import test from 'node:test';
import assert from 'node:assert/strict';
import { World, wait } from './world.js';
import { ROOM } from '../src/core/voice.js';

const V = (p, id, ch) => p.node.view(id, ch).server, raw = (p, id) => p.node.srv.get(id);
const inside = (p, id, ch) => V(p, id).channels.find((c) => c.id === ch)?.people.map((x) => x.name);
async function crowd(n) {
  const w = new World(), a = w.person('P0'), id = a.node.createServer('Game Night'), link = a.node.invite(id, 0), all = [a];
  for (let i = 1; i < n; i++) { const p = w.person('P' + i); p.node.join(link); all.push(p); }
  for (let i = 0; i < 60 && !all.every((p) => V(p, id)?.members.length === n); i++) await wait(100);
  const s = V(a, id); return { w, all, id, v: s.channels.find((c) => c.kind === 'voice').id, mod: s.roles.find((r) => r.name === 'Moderator').id };
}

test('people see who is in a voice channel, and who left', async () => {
  const { w, all: [a, b, c], id, v } = await crowd(3);
  a.node.voice.join(id, v); await wait(5); b.node.voice.join(id, v, { m: true }); await wait(50);
  assert.deepEqual(inside(c, id, v), ['P0', 'P1']); assert.equal(V(c, id).channels.find((x) => x.id === v).people[1].m, true);
  assert.equal(a.node.view(id).voice.people.find((p) => p.name === 'P1').ids[0], 'peer-P1'); assert.equal(c.node.view(id).voice, null);
  b.node.voice.state(false, true); await wait(30); assert.deepEqual([inside(c, id, v).length, V(c, id).channels.find((x) => x.id === v).people[1].d], [2, true]);
  a.node.voice.leave(); await wait(30); assert.deepEqual(inside(c, id, v), ['P1']);
  w.off(b); await wait(30); assert.deepEqual(inside(c, id, v), []); w.back(b); await wait(80); assert.deepEqual(inside(c, id, v), ['P1'], 'back in the list after a lost connection');
});
test('someone who comes online later sees the call', async () => {
  const { w, all: [a, b, c], id, v } = await crowd(3); w.off(c); a.node.voice.join(id, v); await wait(5); b.node.voice.join(id, v); await wait(30); w.back(c); await wait(80); assert.deepEqual(inside(c, id, v), ['P0', 'P1']);
});
test('a room holds twenty, and everyone agrees who was too late', async () => {
  const { all, id, v } = await crowd(ROOM + 2), N = ROOM - 1;
  for (const p of all.slice(0, N)) { p.node.voice.join(id, v); await wait(4); } await wait(60);
  // Two people press at the same moment for the last place.
  all[N].node.voice.join(id, v); all[N + 1].node.voice.join(id, v); await wait(400);
  for (const p of all) assert.equal(inside(p, id, v).length, ROOM); assert.equal([N, N + 1].filter((i) => all[i].node.voice.me).length, 1);
  assert.match(all[all[N].node.voice.me ? N + 1 : N].node.view(id).voiceWhy, /full/); assert.throws(() => all[N + 2].node.voice.join(id, v), /full/);
});
test('a slow clock does not push others out of a full room', async () => {
  const { all, id, v } = await crowd(ROOM + 1); for (const p of all.slice(0, ROOM)) { p.node.voice.join(id, v); await wait(4); } await wait(60);
  all[ROOM].node.now = () => 1000; assert.throws(() => all[ROOM].node.voice.join(id, v), /full/);
  const at = all[0].node.voice.me.at; all[3].node.voice.leave(); await wait(100); all[ROOM].node.voice.join(id, v); assert.ok(all[ROOM].node.voice.me.at > at); await wait(200); assert.equal(all.filter((p) => p.node.voice.me).length, ROOM);
});
test('roles decide who may join, also when the app is changed', async () => {
  const { all: [a, b, c], id, v, mod } = await crowd(3);
  a.node.saveChannel(id, { ch: v, name: 'Lounge', kind: 'voice', talk: [mod] }); await wait(250);
  assert.throws(() => b.node.voice.join(id, v), /do not allow/); assert.equal(V(b, id).channels.find((x) => x.id === v).join, false);
  b.node.voice.me = { srv: id, ch: v, m: false, d: false, at: 5 }; b.node.voice.tell(raw(b, id)); await wait(40); assert.deepEqual(inside(c, id, v), []);
  b.node.voice.me = null; a.node.setRoles(id, b.node.pub, [mod]); await wait(250); b.node.voice.join(id, v); await wait(40); assert.deepEqual(inside(c, id, v), ['P1']);
  a.node.setRoles(id, b.node.pub, []); await wait(250); assert.equal(b.node.voice.me, null); assert.match(b.node.view(id).voiceWhy, /no longer/); assert.deepEqual(inside(c, id, v), []);
});
test('a private voice channel stays private', async () => {
  const { all: [a, b, c], id, mod } = await crowd(3); a.node.setRoles(id, b.node.pub, [mod]); await wait(200);
  const got = []; const was = c.node.receive.bind(c.node); c.node.receive = (s, p, m) => { got.push(JSON.stringify(m)); was(s, p, m); };
  const ch = a.node.saveChannel(id, { name: 'Staff Room', kind: 'voice', see: [mod] }); await wait(250); got.length = 0; b.node.voice.join(id, ch); await wait(50);
  assert.deepEqual(inside(a, id, ch), ['P1']); assert.equal(got.some((m) => m.includes(ch)), false); assert.equal(V(c, id).channels.some((x) => x.id === ch), false);
  // Getting the role shows who is inside.
  a.node.setRoles(id, c.node.pub, [mod]); await wait(300); assert.deepEqual(inside(c, id, ch), ['P1']);
  assert.equal(V(a, id).channels.find((x) => x.id === ch).name, 'Staff Room');
});
test('muting for everyone needs the right and a higher role', async () => {
  const { all: [a, b, c], id, v, mod } = await crowd(3); for (const p of [a, b, c]) { p.node.voice.join(id, v); await wait(4); } await wait(50);
  assert.throws(() => b.node.hush(id, c.node.pub, true), /do not allow/); b.node.write(raw(b, id), 'hush', { who: c.node.pub, on: true }); await wait(200); assert.equal(V(a, id).members.find((m) => m.name === 'P2').hush, false);
  a.node.setRoles(id, b.node.pub, [mod]); await wait(250); b.node.hush(id, c.node.pub, true); await wait(200);
  for (const p of [a, b, c]) assert.equal(p.node.view(id).voice.people.find((x) => x.name === 'P2').hush, true); assert.throws(() => b.node.hush(id, a.node.pub, true), /not below/);
  b.node.hush(id, c.node.pub, false); await wait(200); assert.equal(c.node.view(id).voice.people.find((x) => x.name === 'P2').hush, false);
});
test('kicking from a call needs the right and a higher role, and they can come back', async () => {
  const { all: [a, b, c], id, v, mod } = await crowd(3); for (const p of [a, b, c]) { p.node.voice.join(id, v); await wait(4); } await wait(50);
  await assert.rejects(b.node.voice.kick(id, c.node.pub), /do not allow/); const s = raw(b, id); for (const [pid, p] of s.peers) if (p.pub === c.node.pub) b.node.send(s, pid, { k: 'out', ch: v }); await wait(60); assert.ok(c.node.voice.me, 'somebody without the right');
  await a.node.voice.kick(id, c.node.pub); assert.equal(c.node.voice.me, null); assert.match(c.node.view(id).voiceWhy, /P0 took you out/); assert.deepEqual(inside(a, id, v), ['P0', 'P1']); c.node.voice.join(id, v); await wait(50); assert.equal(inside(a, id, v).length, 3);
  a.node.setRoles(id, b.node.pub, [mod]); await wait(250); await b.node.voice.kick(id, c.node.pub); assert.equal(c.node.voice.me, null); await assert.rejects(b.node.voice.kick(id, a.node.pub), /not below/); assert.ok(a.node.voice.me);
});
test('leaving a server, removal and a deleted channel end the call', async () => {
  const { all: [a, b, c], id, v } = await crowd(3); for (const p of [a, b, c]) { p.node.voice.join(id, v); await wait(4); } await wait(50);
  c.node.leave(id); await wait(250); assert.equal(c.node.voice.me, null); assert.deepEqual(inside(a, id, v), ['P0', 'P1']);
  a.node.removePerson(id, b.node.pub); await wait(250); assert.equal(b.node.voice.me, null); assert.deepEqual(inside(a, id, v), ['P0']);
  a.node.removeChannel(id, v); assert.equal(a.node.voice.me, null); assert.match(a.node.view(id).voiceWhy, /deleted/);
});
test('nonsense about voice is ignored', async () => {
  const { all: [a, b], id, v } = await crowd(2); for (const m of [{ ch: 5 }, { ch: v }, { ch: v, at: -1 }, { ch: v, at: 'x' }, { ch: 'x'.repeat(900), at: 5 }, {}]) b.node.send(raw(b, id), 'peer-P0', { k: 'v', ...m }); await wait(60); assert.deepEqual(inside(a, id, v), []);
});
test('a private voice channel for one person', async () => {
  const { all: [a, b, c], id } = await crowd(3), key = (p) => V(a, id).members.find((m) => m.pub === p.node.pub).key;
  const ch = a.node.saveChannel(id, { name: 'Just us', kind: 'voice', see: [key(b)] }); await wait(250); b.node.voice.join(id, ch); await wait(80);
  assert.deepEqual(inside(a, id, ch), ['P1']); assert.equal(V(c, id).channels.some((x) => x.id === ch), false); assert.throws(() => c.node.voice.join(id, ch), /do not allow/);
  a.node.saveChannel(id, { ch, name: 'Just us', kind: 'voice', see: [key(c)] }); await wait(250); assert.deepEqual(inside(a, id, ch), []); assert.equal(V(b, id).channels.some((x) => x.id === ch), false); assert.equal(V(c, id).channels.some((x) => x.id === ch), true);
});

test('the timer of a call starts with the second person and is the same for everyone', async () => {
  const { all: [a, b, c], id, v } = await crowd(3), from = (p) => V(p, id).channels.find((x) => x.id === v).from, near = (x, y, what) => assert.ok(Math.abs(x - y) < 1500, what);
  let t = 1_000_000; const at = (p, d) => { const real = p.node.now; p.node.now = () => real() + t + d; }; at(a, 0); at(b, 7_200_000); at(c, -3_600_000); // three PCs whose clocks are wrong
  a.node.voice.join(id, v); await wait(30); assert.equal(from(a), null); assert.equal(from(b), null);
  t += 500_000; const start = a.node.now(); b.node.voice.join(id, v); await wait(60); near(from(a), start, 'starts when the second person comes'); near(b.node.now() - from(b), 0, 'b'); near(c.node.now() - from(c), 0, 'someone outside sees it too');
  t += 600_000; c.node.voice.join(id, v); await wait(60); for (const p of [a, b, c]) near(p.node.now() - from(p), 600_000, 'the third person sees the whole time');
  a.node.voice.leave(); await wait(40); near(c.node.now() - from(c), 600_000, 'goes on when the first person leaves'); b.node.voice.leave(); await wait(40); assert.equal(from(c), null);
  t += 20_000; b.node.voice.join(id, v); await wait(60); near(c.node.now() - from(c), 620_000, 'a short break does not count'); b.node.voice.leave(); await wait(40);
  t += 90_000; a.node.voice.join(id, v); await wait(60); near(c.node.now() - from(c), 0, 'a new call starts at zero'); near(a.node.now() - from(a), 0, 'on both sides');
});
test('a wrong time from someone else is not taken over', async () => {
  const { all: [a, b], id, v } = await crowd(2); a.node.voice.join(id, v); await wait(20); const s = raw(a, id), peer = [...s.peers.values()][0];
  for (const t of [-5, NaN, 'x', 1e15]) { a.node.voice.receive(s, peer, { k: 'v', ch: v, at: 5, t }); assert.equal(peer.voice.from, null); }
});
