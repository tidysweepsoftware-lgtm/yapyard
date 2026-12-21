// Hidden test profile only. The main process supplies an in-memory clipboard for test copies.
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { Copy, finish, step } from './copy.mjs';
import { newIdentity, pubOf } from '../src/core/crypto.js';
import { safetyNumber } from '../src/core/protection.js';

process.env.P2PCHAT_UNSEEN = '1';
const c = new Copy('privacy-check', 9758, ['--mute-audio', '--use-fake-device-for-media-stream']);
function verifyWindow(on) {
  if (process.platform !== 'win32' || !process.env.YAP_TEST_PWSH) return;
  const script = fileURLToPath(new URL('./window-affinity.ps1', import.meta.url));
  const value = execFileSync(process.env.YAP_TEST_PWSH, ['-NoProfile', '-NonInteractive', '-File', script, String(c.p.pid)], {windowsHide:true, encoding:'utf8'}).trim();
  assert.equal(value, on ? '17' : '0', 'Windows display affinity');
  step('Windows capture exclusion ' + (on ? 'on' : 'off'));
}
const call = (name, ...args) => c.js('host.call(' + JSON.stringify(name) + ', ...' + JSON.stringify(args) + ')');
await finish([c], async () => {
  await c.open();
  const me = (await call('view')).me.pub, other = pubOf(newIdentity());
  assert.equal(await call('safetyNumber', other), safetyNumber(other, me));
  step('desktop identity comparison');
  await call('setAppSettings', { privateScreen: true });
  verifyWindow(true);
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
  verifyWindow(true);
  await call('setAppSettings',{ privateScreen:false });
  verifyWindow(false);
  assert.equal((await call('appSettings')).privateScreen, false);
  step('screen privacy, test clipboard, lock and restart');
});
