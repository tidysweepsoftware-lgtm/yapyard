// Authenticator codes against RFC 6238's own test values, and backup codes.
import test from 'node:test';
import assert from 'node:assert/strict';
import * as totp from '../src/core/totp.js';

const K = totp.toB32(Buffer.from('12345678901234567890'));
test('codes match RFC 6238 (SHA-1, six digits)', () => {
  for (const [t, c] of [[59, '287082'], [1111111109, '081804'], [1234567890, '005924'], [2000000000, '279037']]) assert.equal(totp.codeAt(K, Math.floor(t / 30)), c);
  assert.deepEqual(totp.fromB32(K), Buffer.from('12345678901234567890'));
});
test('a code works in its 30 s and the ones beside it, and only once', () => {
  const now = 1111111109e3, s = Math.floor(now / 30e3), c = totp.codeAt(K, s);
  assert.equal(totp.check(K, c, now), s); assert.equal(totp.check(K, c.slice(0, 3) + ' ' + c.slice(3), now + 30e3), s);
  assert.equal(totp.check(K, c, now + 90e3), -1); assert.equal(totp.check(K, c, now, s), -1, 'used'); assert.equal(totp.check(K, '12345', now), -1);
});
test('backup codes: each fits once, kept only as hashes', () => {
  const b = totp.backups(); assert.equal(b.shown.length, 8); assert.ok(!b.kept.some((h) => b.shown.some((c) => h.includes(c.replace('-', '')))));
  assert.equal(totp.findBackup(b.kept, b.shown[3].toLowerCase()), 3); assert.equal(totp.findBackup(b.kept, 'AAAAA-AAAAA'), -1);
  assert.match(totp.link(totp.newKey(), 'Ann'), /^otpauth:\/\/totp\/Yapyard%3AAnn\?secret=[A-Z2-7]{32}&issuer=Yapyard/);
});
