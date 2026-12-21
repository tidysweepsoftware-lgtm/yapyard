// 2FA when a device is added, and the app lock.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { World, wait } from './world.js';
import { Store } from '../src/core/store.js';
import { Lock } from '../src/core/lock.js';
import { codeAt } from '../src/core/totp.js';
const step = (t) => Math.floor(t / 30e3);
import { pack } from '../src/main/backup.js';

const worlds = []; after(() => { for (const w of worlds) for (const p of w.people) p.node.stop(); });
const copy = async () => pack([['all', Buffer.from('{}')]]);
/** Ann turns the check on; a new device knows the 16-character code and answers the question. */
async function setup() {
  const w = new World(); worlds.push(w); const a = w.person('Ann'); a.node.devices.copy = copy;
  const { key } = a.node.devices.faStart(), k = key.replace(/\s/g, ''); const backups = a.node.devices.faConfirm(codeAt(k, step(Date.now())));
  let got = false; const b = w.person('New', { devices: { name: 'Laptop', adopt: async () => { got = true; } } }); b.node.devices.use(a.node.devices.newCode());
  for (let i = 0; i < 100 && b.node.devices.take?.st !== 'otp'; i++) await wait(30);
  return { w, a, b, k, backups, got: () => got };
}
const until = async (f) => { for (let i = 0; i < 100 && !f(); i++) await wait(30); };

test('the new device must answer; nothing is handed over before', async () => {
  const { a, b, got } = await setup(); assert.equal(b.node.devices.take.st, 'otp'); assert.equal(got(), false); assert.notEqual(a.node.view(null).devices.code.st, 'copy');
});
test('a wrong code is refused, the right one hands over', async () => {
  const { a, b, k, got } = await setup(); b.node.devices.answer('000000'); await until(() => b.node.devices.take.st === 'otp' && b.node.devices.take.left != null); assert.equal(b.node.devices.take.left, 4); assert.equal(got(), false);
  // A code already used to turn it on is not taken again; wait for the next 30 s step if needed.
  const c = codeAt(k, Math.max(step(Date.now()), a.node.devices.fa().last + 1));
  b.node.devices.answer(c); await until(() => got()); assert.ok(got(), 'handed over');
});
test('a backup code works once', async () => {
  const { a, b, backups, got } = await setup(); b.node.devices.answer(backups[0]); await until(() => got()); assert.ok(got()); assert.equal(a.node.view(null).devices.fa.left, 7);
});
test('five wrong codes end the code', async () => {
  const { b } = await setup(); for (let i = 0; i < 5; i++) { b.node.devices.answer('11111' + i); await until(() => b.node.devices.take.st !== 'otp-wait'); }
  assert.match(b.node.devices.take.err, /Too many wrong codes/);
});
test('app lock: PIN, wrong tries wait, turning off', () => {
  let t = 1e12; const s = new Store(':memory:'), l = new Lock(s, () => t);
  assert.equal(l.view().on, false); assert.throws(() => l.set('12'), /4 to 8/); l.set('2468'); assert.equal(l.view().on, true); assert.equal(s.get('lock').hash.includes('2468'), false);
  l.close(); assert.equal(l.view().shut, true); assert.throws(() => l.open('1111'), /does not fit/); l.open('2468'); assert.equal(l.view().shut, false);
  for (let i = 0; i < 5; i++) assert.equal(l.fits('0000'), false); assert.ok(l.view().wait > 0); assert.equal(l.fits('2468'), false, 'not while waiting');
  t += 31_000; assert.equal(l.fits('2468'), true); assert.equal(new Lock(s, () => t).view().shut, true, 'locked again when it opens');
  assert.throws(() => l.set('1357', '0000'), /current PIN/); l.set('1357', '2468'); assert.throws(() => l.off('2468')); l.off('1357'); assert.equal(l.view().on, false);
});
