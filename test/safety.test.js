import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { Safety, seal, unseal } from '../src/main/safety.js';
const dir = () => path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'yapsafe-')), 'a', 'b'), parts = () => [['account', Buffer.from('secret key')], ['chats', Buffer.alloc(300_000, 7)]];
test('locked by Windows, opened again, and a changed copy is refused', async () => {
  const b = await seal(parts()); assert.ok(!b.includes('secret key')); const o = await unseal(b); assert.equal(o.get('account').toString(), 'secret key'); assert.equal(o.get('chats').length, 300_000);
  for (const i of [20, 60, b.length - 5]) { const c = Buffer.from(b); c[i] ^= 1; await assert.rejects(unseal(c)); } await assert.rejects(unseal(Buffer.from('nothing')));
});
test('saves on a change only, and finds it again', async () => {
  let me = null, on = true, n = 0; const s = new Safety({ dir: dir(), about: () => me, parts: () => { n++; return parts(); }, on: () => on });
  await s.look(); assert.equal(n, 0); assert.equal(await s.find(), null); me = { name: 'Mara', servers: 2, sig: 'a' }; await s.look(); await s.look(); assert.equal(n, 1); me = { ...me, sig: 'b' }; await s.look(); assert.equal(n, 2);
  const t = new Safety({ dir: s.dir, about: () => null, parts, on: () => true }); assert.deepEqual(await t.find(), { name: 'Mara', servers: 2 }); assert.equal(t.found.get('account').toString(), 'secret key');
  on = false; s.drop(); await s.look(); assert.ok(!fs.existsSync(s.dir)); assert.equal(await t.find(), null); on = true; await s.look(); assert.equal(n, 3); fs.writeFileSync(s.file, 'broken'); assert.equal(await t.find(), null);
});
