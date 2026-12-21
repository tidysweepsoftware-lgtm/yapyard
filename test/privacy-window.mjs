// Hidden test profile only. The main process supplies an in-memory clipboard for test copies.
import assert from 'node:assert/strict';
import { Copy, finish, step } from './copy.mjs';
import { newIdentity, pubOf } from '../src/core/crypto.js';
import { safetyNumber } from '../src/core/protection.js';

process.env.P2PCHAT_UNSEEN = '1';
const c = new Copy('privacy-check', 9758, ['--mute-audio', '--use-fake-device-for-media-stream']);
const call = (name, ...args) => c.js('host.call(' + JSON.stringify(name) + ', ...' + JSON.stringify(args) + ')');
await finish([c], async () => {
  await c.open();
  const me = (await call('view')).me.pub, other = pubOf(newIdentity());
  assert.equal(await call('safetyNumber', other), safetyNumber(other, me));
  step('desktop identity comparison');
  await call('setAppSettings', { privateScreen: true });
  assert.equal((await call('appSettings')).privateScreen, true);
  await call('copySecret', 'synthetic secret');
  await call('setLock','2468');
  await call('lockNow');
  assert.equal((await call('view')).locked, true);
  await call('unlock','2468');
  await c.close();
  await c.open();
  assert.equal((await call('appSettings')).privateScreen, true);
  await call('unlock','2468');
  assert.equal((await call('view')).me.pub, me);
  await call('setAppSettings',{ privateScreen:false });
  assert.equal((await call('appSettings')).privateScreen, false);
  step('screen privacy, test clipboard, lock and restart');
});
