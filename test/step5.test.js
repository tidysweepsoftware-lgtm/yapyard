// Sharing a screen and a camera: who is told, who may, and the sizes a picture can be sent in.
import test from 'node:test';
import assert from 'node:assert/strict';
import { World, wait } from './world.js';
import { STEPS, camStep, mbps, step, steps } from '../src/ui/steps.js';

const V = (p, id) => p.node.view(id).server, man = (p, id, v, name) => V(p, id).channels.find((c) => c.id === v).people.find((x) => x.name === name);
async function two() {
  const w = new World(), a = w.person('P0'), id = a.node.createServer('Game Night'), b = w.person('P1'); b.node.join(a.node.invite(id, 0));
  for (let i = 0; i < 60 && V(b, id)?.members.length !== 2; i++) await wait(100);
  const v = V(a, id).channels.find((c) => c.kind === 'voice').id; a.node.voice.join(id, v); await wait(5); b.node.voice.join(id, v); await wait(60); return { w, a, b, id, v };
}
test('everyone learns who shares, and when it ends', async () => {
  const { a, b, id, v } = await two(); b.node.voice.video([1440, 60], true); await wait(30);
  assert.deepEqual([man(a, id, v, 'P1').s, man(a, id, v, 'P1').c, man(a, id, v, 'P0').s], [[1440, 60], true, null]);
  b.node.voice.state(true, false); await wait(30); assert.deepEqual([man(a, id, v, 'P1').s, man(a, id, v, 'P1').m], [[1440, 60], true], 'muting does not end it');
  b.node.voice.video(null, false); await wait(30); assert.deepEqual([man(a, id, v, 'P1').s, man(a, id, v, 'P1').c], [null, false]);
  b.node.voice.video([720, 30], false); b.node.voice.leave(); await wait(5); b.node.voice.join(id, v); await wait(30); assert.equal(man(a, id, v, 'P1').s, null, 'a new call starts without it');
});
test('without the right nobody sees it, also when the app is changed', async () => {
  const { a, b, id, v } = await two(); b.node.voice.video([1080, 30], true); await wait(30);
  const all = V(a, id).roles.find((r) => r.id === 'all'); a.node.saveRole(id, { role: 'all', perms: all.perms.filter((p) => p !== 'share') }); await wait(80);
  assert.deepEqual([man(a, id, v, 'P1').s, man(a, id, v, 'P1').c, man(b, id, v, 'P1').s], [null, false, null]); assert.throws(() => b.node.voice.video([1080, 30], false), /do not allow/); b.node.voice.video(null, false);
  b.node.voice.me.s = [1080, 60]; b.node.voice.tell(b.node.srv.get(id)); await wait(30); assert.equal(man(a, id, v, 'P1').s, null); a.node.voice.video([1440, 30], false); await wait(30); assert.deepEqual(man(b, id, v, 'P0').s, [1440, 30], 'the owner still may');
});
test('nonsense about sharing is ignored', async () => {
  const { a, b, id, v } = await two(); const s = b.node.srv.get(id), at = b.node.voice.me.at;
  for (const x of ['a', [9999, 60], [1440], [1440, 'x'], { 0: 720, 1: 30 }, null]) { for (const [peer] of s.peers) b.node.send(s, peer, { k: 'v', ch: v, at, s: x, c: 'yes' }); await wait(15); assert.deepEqual([man(a, id, v, 'P1').s, man(a, id, v, 'P1').c], [null, false]); }
});
test('steps go from the chosen quality down', () => {
  for (const s of STEPS.slice(0, 6)) { const l = steps(s.h, s.fps); assert.equal(l[0], s); assert.ok(l.every((x, i) => !i || (x.h <= l[i - 1].h && x.max < l[i - 1].max && x.fps <= s.fps))); assert.equal(step(l, 0), l.length - 1); assert.equal(step(l, 1e9), 0); }
  assert.deepEqual([mbps(1440, 60), mbps(1080, 60), mbps(720, 30)], [14, 8, 3]); assert.deepEqual([camStep(1).h, camStep(200).h, camStep(400).h, camStep(5000).h], [180, 180, 360, 1440]);
});
test('everyone learns who watches which stream', async () => {
  const { a, b, id, v } = await two(), w = (p, n) => man(p, id, v, n).w; b.node.voice.video([1080, 60], false); await wait(30); assert.deepEqual([w(a, 'P0'), w(b, 'P0')], [[], []], 'nobody watches by themselves');
  a.node.voice.watching([b.node.pub, b.node.pub]); await wait(30); assert.deepEqual([w(a, 'P0'), w(b, 'P0')], [[b.node.pub], [b.node.pub]]);
  a.node.voice.state(true, false); await wait(30); assert.deepEqual(w(b, 'P0'), [b.node.pub], 'muting keeps it');
  a.node.voice.watching([]); await wait(30); assert.deepEqual(w(b, 'P0'), []);
  a.node.voice.watching([b.node.pub]); a.node.voice.leave(); await wait(5); a.node.voice.join(id, v); await wait(30); assert.deepEqual(w(b, 'P0'), [], 'a new call starts without it');
  for (const bad of ['x', null, [1, {}, 'y'.repeat(500)], { length: 3 }]) { a.node.voice.me.w = bad; assert.doesNotThrow(() => a.node.voice.tell(a.node.srv.get(id))); await wait(10); assert.deepEqual(w(b, 'P0'), []); }
});
test('viewers learn that a stream is black on purpose, and when it is over', async () => {
  const { a, b, id, v } = await two(), x = () => man(a, id, v, 'P1').x; b.node.voice.video([1080, 60], false); await wait(30); assert.equal(x(), false); b.node.voice.video([1080, 60], false, true); await wait(30); assert.equal(x(), true); b.node.voice.video([1080, 60], false, false); await wait(30); assert.equal(x(), false); b.node.voice.video(null, false, true); await wait(30); assert.equal(x(), false);
});
