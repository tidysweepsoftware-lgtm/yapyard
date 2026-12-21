import test from 'node:test';
import assert from 'node:assert/strict';
import { newIdentity, pubOf } from '../src/core/crypto.js';
import { readAccount, encodeAccount, migrateAccount, desktopVault } from '../src/core/account.js';

// A token map simulates OS successes and failures. No OS credentials, files or clipboard.
function fixture(platform = 'linux', backend = 'kwallet6') {
  const store = new Map();
  const os = {
    isEncryptionAvailable: () => true, getSelectedStorageBackend: () => backend,
    encryptString(text) {
      const bytes = Buffer.from('mock:' + store.size);
      store.set(bytes.toString('hex'), text);
      return bytes;
    },
    decryptString(data) {
      const value = store.get(data.toString('hex'));
      if (!value) throw Error('Cannot decrypt');
      return value;
    }
  };
  const key = newIdentity();
  let bytes = Buffer.from(JSON.stringify(key));
  const file = {
    async read() { return Buffer.from(bytes); },
    async replaceIfCurrent(old, next) {
      if (!old.equals(bytes)) return false;
      bytes = Buffer.from(next);
      return true;
    }
  };
  return { os, file, key, vault: desktopVault(os, platform) };
}
const confirmed = { confirmed: true, backupVerified: true };
for (const platform of ['linux', 'win32']) test(platform + ' preserves account and supports repeated startup', async () => {
  const { file, vault, key } = fixture(platform);
  const old = await file.read();
  for (const options of [{ confirmed: true }, { backupVerified: true }, {}]) {
    assert.match(await migrateAccount(file, vault, options), /needs/);
    assert.deepEqual(await file.read(), old);
  }
  assert.equal(await migrateAccount(file, vault, confirmed), 'protected');
  const bytes = await file.read();
  assert.ok(!bytes.includes(key.d));
  assert.deepEqual((await readAccount(bytes, vault)).key, key);
  assert.equal(await migrateAccount(file, vault, confirmed), 'already protected');
  assert.deepEqual(await file.read(), bytes);
});
test('existing raw Windows ciphertext remains readable', async () => {
  const { os, vault, key } = fixture('win32');
  const raw = os.encryptString(JSON.stringify(key));
  assert.deepEqual(await readAccount(raw, vault), { key, protected: true });
});
test('unsafe, missing and unrecognized Linux keyrings prevent migration', async () => {
  for (const backend of ['basic_text', 'unknown', 'new_backend', '']) {
    const { file, vault } = fixture('linux', backend);
    const old = await file.read();
    await assert.rejects(migrateAccount(file, vault, confirmed), /keyring/);
    assert.deepEqual(await file.read(), old);
  }
});
test('locked keyring cannot cause a replacement identity', async () => {
  const { os, file, vault } = fixture();
  await migrateAccount(file, vault, confirmed);
  const old = await file.read();
  os.isEncryptionAvailable = () => false;
  await assert.rejects(migrateAccount(file, vault, confirmed), /keyring/);
  assert.deepEqual(await file.read(), old);
});
test('failed write, read-back mismatch and competing changes leave original intact', async () => {
  for (const failure of ['write', 'mismatch', 'changed']) {
    const { file, vault, os } = fixture();
    const old = await file.read();
    if (failure === 'write') file.replaceIfCurrent = () => { throw Error('full'); };
    if (failure === 'mismatch') os.decryptString = () => JSON.stringify(newIdentity());
    if (failure === 'changed') file.replaceIfCurrent = () => false;
    await assert.rejects(migrateAccount(file, vault, confirmed));
    assert.deepEqual(await file.read(), old);
  }
});
test('reject malformed or mismatched identities and wrong providers', async () => {
  const { vault, key } = fixture();
  for (const b of ['', '{', '{}', 'yapyard-account-v1|android-keystore|QQ==', 'x'.repeat(17000)])
    await assert.rejects(readAccount(Buffer.from(b), vault));
  await assert.rejects(encodeAccount({ ...key, d: newIdentity().d }, vault));
});
test('phone envelope keeps the portable identity', async () => {
  const { vault, key } = fixture();
  const phone = { ...vault, id: 'android-keystore' };
  const data = await encodeAccount(key, phone);
  assert.equal(pubOf((await readAccount(data, phone)).key), pubOf(key));
  await assert.rejects(readAccount(data, vault));
});
