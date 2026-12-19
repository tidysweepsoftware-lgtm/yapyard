// Pictures of people and servers, and the status line.
import assert from 'node:assert/strict';
import test from 'node:test';
import { isPicture } from '../src/core/picture.js';
import { World, wait } from './world.js';

/** A file that looks like a WebP of this size. */
const pic = (n, w = 256, h = 256, kind = 'VP8 ') => { const b = Buffer.alloc(900, n); b.write('RIFF'); b.writeUInt32LE(892, 4); b.write('WEBP' + kind, 8, 'latin1'); b.writeUInt32LE(880, 16); b[23] = 0x9d; b[24] = 1; b[25] = 0x2a; b.writeUInt16LE(w, 26); b.writeUInt16LE(h, 28); return b.toString('base64'); };
const V = (p, id) => p.node.view(id).server, of = (p, id, q) => V(p, id).members.find((m) => m.pub === q.node.pub);

test('only small plain pictures are let through', () => {
  assert.equal(isPicture(pic(1)), true); assert.equal(isPicture(pic(1, 9000, 9000)), false); assert.equal(isPicture(pic(1, 256, 256, 'VP8X')), false); assert.equal(isPicture('<svg onload=x>'.repeat(9)), false); assert.equal(isPicture(null), false); assert.equal(isPicture(pic(1) + 'A'.repeat(30000)), false);
});
test('pictures and status reach friends, also later ones, and old pictures are erased', async () => {
  const w = new World(), a = w.person('Ann'), b = w.person('Ben'); const id = a.node.createServer('Yard'); a.node.setProfile({ name: 'Ann', color: 2, pic: pic(1), status: 'Back at 8' });
  b.node.join(a.node.invite(id, 24)); await wait(500); const h = of(b, id, a).pic; assert.ok(h); assert.equal(b.node.picture(h), pic(1)); assert.equal(of(b, id, a).status, 'Back at 8');
  a.node.setServerPic(id, pic(2)); b.node.setProfile({ name: 'Ben', color: 1, pic: pic(3) }); await wait(250); assert.equal(b.node.picture(V(b, id).pic), pic(2)); assert.equal(b.node.view(null).servers[0].pic, V(a, id).pic); assert.equal(a.node.picture(of(a, id, b).pic), pic(3));
  // A name change keeps the picture. A new picture erases the old one everywhere.
  a.node.setProfile({ name: 'Anna', color: 2 }); await wait(150); assert.equal(of(b, id, a).pic, h); assert.equal(of(b, id, a).status, 'Back at 8');
  a.node.setProfile({ name: 'Anna', color: 2, pic: pic(4) }); await wait(250); assert.equal(b.node.picture(of(b, id, a).pic), pic(4)); assert.equal(b.node.picture(h), null); for (const p of [a, b]) assert.ok(!JSON.stringify(p.store.events(id)).includes(pic(1)));
  // Someone who joins later gets today's pictures from Ben alone.
  const link = a.node.invite(id, 24); await wait(150); w.off(a); const c = w.person('Cas'); c.node.join(link); await wait(600); assert.equal(c.node.picture(of(c, id, a).pic), pic(4)); assert.equal(c.node.picture(V(c, id).pic), pic(2));
  // Taken away again.
  b.node.setProfile({ name: 'Ben', color: 1, pic: null }); await wait(250); assert.equal(of(c, id, b).pic, '');
  // Only the host changes the server's picture, also with a changed app. Bad files are refused.
  assert.throws(() => b.node.setServerPic(id, pic(5)), /./); const raw = b.node.srv.get(id), was = V(c, id).pic; b.node.writePic(raw, 'server', pic(5)); await wait(250); assert.equal(V(c, id).pic, was); assert.throws(() => a.node.setProfile({ name: 'Anna', color: 2, pic: 'x' }), /cannot be used/);
  b.node.writePic(raw, 'me', pic(6, 9000, 9000)); await wait(250); assert.equal(of(c, id, b).pic, '');
});
