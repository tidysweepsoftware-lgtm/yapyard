// Two people without a direct line meet through a friend who has one to both.
import test from 'node:test';
import assert from 'node:assert/strict';
import { ROOM } from '../src/core/voice.js';
import { World, wait } from './world.js';
const V = (p, id) => p.node.view(id).server, names = (p, id, v) => V(p, id).channels.find((c) => c.id === v).people.map((x) => x.name).sort(), man = (p, id, v, n) => p.node.voice.show(p.node.srv.get(id), v).find((x) => x.name === n);
async function four(cut = [['P2', 'P3']]) {
  let skip = 0; const w = new World(), now = () => Date.now() + skip; for (const c of cut) w.blocked.add([...c].sort().join()); const a = w.person('P0', { now }), id = a.node.createServer('Game Night'), all = [a];
  for (const n of ['P1', 'P2', 'P3']) { const p = w.person(n, { now }); p.node.join(a.node.invite(id, 0)); all.push(p); for (let i = 0; i < 60 && V(p, id)?.members.length !== all.length; i++) await wait(50); }
  const v = V(a, id).channels.find((c) => c.kind === 'voice').id; for (const p of all) { p.node.voice.join(id, v); await wait(20); } await wait(400);
  return { w, all, id, v, later: async () => { skip += 7000; for (const p of all) p.node.bridge.look(p.node.srv.get(id)); await wait(30); } };
}
test('everyone sees all four, and the voices come through one friend', async () => {
  const { all, id, v, later } = await four(), [a, b, c, d] = all; for (const p of all) assert.deepEqual(names(p, id, v), ['P0', 'P1', 'P2', 'P3']);
  assert.equal(V(c, id).members.find((m) => m.name === 'P3').online, true); assert.equal(V(c, id).far, 1); assert.equal(V(a, id).far, 0);
  await later(); const carry = (p) => p.node.voice.view().carry; const l = [...carry(a), ...carry(b)], s = l.map((x) => x.to + x.from).sort(); assert.deepEqual(s, [c.id + d.id, d.id + c.id].sort(), 'once each way'); assert.deepEqual([...carry(c), ...carry(d)], []);
  const f = man(c, id, v, 'P3'); assert.equal(f.far, true); assert.deepEqual(f.ids, [d.id]); assert.ok([a.id, b.id].includes(f.via)); assert.equal(man(c, id, v, 'P0').far, undefined);
});
test('muting, sharing and leaving arrive too', async () => {
  const { all: [, , c, d], id, v } = await four(); c.node.voice.state(true, false); await wait(30); assert.equal(man(d, id, v, 'P2').m, true); c.node.voice.video([1080, 60], false); await wait(30); assert.deepEqual(man(d, id, v, 'P2').s, [1080, 60]); c.node.voice.leave(); await wait(30); assert.deepEqual(names(d, id, v), ['P0', 'P1', 'P3']);
});
test('when the friend in between goes, the other one takes over, and without any the person is gone', async () => {
  const { w, all: [a, b, c, d], id, v, later } = await four(); await later(); const via = man(c, id, v, 'P3').via, x = via === a.id ? a : b, y = x === a ? b : a; x.node.voice.leave(); await wait(300); assert.equal(man(c, id, v, 'P3').via, y.id); await later(); assert.equal(y.node.voice.view().carry.length, 2);
  w.off(x); w.off(y); await wait(300); assert.deepEqual(names(c, id, v), ['P2']); assert.equal(c.node.srv.get(id).far.size, 0);
});
test('a direct line that comes later replaces the bridge', async () => {
  const { w, all: [a, b, c, d], id, v, later } = await four(); await later(); w.blocked.clear(); w.link(c, d, id); await wait(400); assert.equal(man(c, id, v, 'P3').far, undefined); assert.deepEqual([a, b].flatMap((p) => p.node.voice.view().carry), []); assert.deepEqual(names(d, id, v), ['P0', 'P1', 'P2', 'P3']);
});
test('the friend in between cannot read, change or repeat it, and strangers are not passed on', async () => {
  const { w, all: [a, b, c, d], id, v } = await four([['P2', 'P3']]), seen = []; for (const p of [a, b]) { const s = p.node.net.send; p.node.net.send = (srv, to, m) => { if (m.k === 'pass') seen.push([p, to, m]); s(srv, to, m); }; }
  c.node.voice.state(true, false); await wait(40); const [p, to, m] = seen.find((x) => x[1] === d.id); assert.ok(!JSON.stringify(m).includes(v)); c.node.voice.state(false, false); await wait(40); assert.equal(man(d, id, v, 'P2').m, false);
  p.node.net.send(id, to, m); await wait(30); assert.equal(man(d, id, v, 'P2').m, false, 'an old message again'); p.node.net.send(id, to, { ...m, b: m.b.slice(0, -4) + 'AAAA' }); p.node.net.send(id, to, { k: 'near', l: [['x', 'nonsense'], 5, null, ['peer-Z', a.node.pub]] }); p.node.net.send(id, to, { k: 'bring', l: 7 }); await wait(30); assert.ok(names(d, id, v).includes('P3'));
  c.node.net.send(id, a.id, { k: 'bring', l: ['nobody', c.id] }); await wait(20); assert.equal(a.node.voice.view().carry.filter((x) => x.to === c.id).length, 0);
});
test('twenty in one call: everyone reaches everyone, and the passing on is spread', { timeout: 120000 }, async () => {
  // P0 to P11 can be reached by all. P12 to P19 refuse each other, which are 28 broken lines.
  const w = new World(); let skip = 0; const now = () => Date.now() + skip, hard = [12, 13, 14, 15, 16, 17, 18, 19]; for (const i of hard) for (const j of hard) if (i < j) w.blocked.add(['P' + i, 'P' + j].sort().join());
  const a = w.person('P0', { now }), id = a.node.createServer('Big'), all = [a], link = a.node.invite(id, 0); for (let i = 1; i < ROOM; i++) { const p = w.person('P' + i, { now }); p.node.join(link); all.push(p); await wait(30); } for (let i = 0; i < 200 && all.some((p) => V(p, id)?.members.length !== ROOM); i++) await wait(100);
  const v = V(a, id).channels.find((c) => c.kind === 'voice').id; for (const p of all) { p.node.voice.join(id, v); await wait(15); } await wait(1500); for (const p of all) assert.equal(names(p, id, v).length, 20, p.name);
  skip += 7000; for (const p of all) p.node.bridge.look(p.node.srv.get(id)); await wait(300); const carry = all.flatMap((p) => p.node.voice.view().carry.map((x) => x.to + '<' + x.from)), by = all.map((p) => p.node.voice.view().carry.length); assert.equal(carry.length, 56); assert.equal(new Set(carry).size, 56);
  console.log('voices passed on per person', by.join(' ')); assert.ok(Math.max(...by) <= 8); assert.equal(new Set(all.map((p) => p.node.voice.since(p.node.srv.get(id), v) !== null)).size, 1);
});
