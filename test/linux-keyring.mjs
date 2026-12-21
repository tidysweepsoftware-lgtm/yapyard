// Run only under linux-keyring.sh, never against a personal login keyring.
import { Copy, finish, tmp } from './copy.mjs';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { once } from 'node:events';

assert.equal(process.platform, 'linux');
assert.equal(process.env.YAP_TEST_RING, 'isolated');
const make = (name, port) => new Copy(name, port, ['--mute-audio', '--password-store=gnome-libsecret']);
const a = make('original', 9546), b = make('recovered', 9547);
const call = (c, ...args) => c.js('host.call(...' + JSON.stringify(args) + ')');
const file = c => path.join(tmp, c.name, 'test.yapyard-backup');
const pass = randomUUID(), marker = randomUUID();
await finish([a,b], async () => {
  await a.open();
  await call(a, 'setProfile', {name:'Keyring test', color:1});
  const id = await call(a, 'createServer', 'Recovery test');
  const v = await call(a, 'view', id);
  const ch = v.server.channel.id;
  await call(a, 'say', id, ch, marker);
  assert.equal(v.protectedKey, false);
  await call(a, 'saveBackup', pass, true);
  assert.ok(!fs.readFileSync(file(a)).includes(marker));
  await a.close();
  async function check(c, locked) {
    await c.open();
    const restored = await call(c, 'view', id, ch);
    assert.equal(restored.protectedKey, locked);
    assert.equal(restored.chatsLocked, locked);
    assert.equal(restored.me.pub, v.me.pub);
    assert.ok(restored.server.messages.some(m => m.x === marker));
  }
  await check(a, true);
  console.log('Protected account and chat reopened');
  await call(a, 'saveBackup', pass);
  await a.close();
  await b.open();
  fs.copyFileSync(file(a), file(b));
  await call(b, 'openBackup');
  await assert.rejects(call(b, 'restoreBackup', randomUUID()));
  assert.ok(!(await call(b, 'view')).ready);
  await call(b, 'openBackup');
  const exited = once(b.p, 'exit', {signal: AbortSignal.timeout(20000)});
  await call(b, 'restoreBackup', pass);
  await exited;
  await check(b, false);
  console.log('Wrong password refused, clean recovery matched identity and chat');
  await call(b, 'saveBackup', pass, true);
  await b.close();
  await check(b, true);
  await b.close();
  console.log('Recovered profile protected and reopened');
});
