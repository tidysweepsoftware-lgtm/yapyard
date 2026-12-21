// Account serialization for the desktop main process and phone worker. No automatic writes.
import { isPub, pubOf, rid, signer, verify } from './crypto.js';

const prefix = 'yapyard-account-v1|';
const providers = ['linux-keyring', 'android-keystore', 'windows'];
function validate(text) {
  try {
    const k = JSON.parse(text);
    if (k.kty !== 'EC' || k.crv !== 'P-256' || !isPub(pubOf(k)) || !/^[\w-]{43}$/.test(k.d)) throw Error();
    const nonce = Buffer.from('yapyard-local-key-check:' + rid());
    if (!verify(pubOf(k), nonce, signer(k)(nonce).toString('base64url'))) throw Error();
    return k;
  } catch { throw Error('Cannot verify this account. Keep the existing file and use recovery.'); }
}

// Call only after Electron is ready. Linux users may switch desktop sessions.
export function desktopVault(storage, platform) {
  const linux = platform === 'linux';
  if (!linux && platform !== 'win32') throw Error('Unsupported key store');
  const ready = async () => (await (storage.isAsyncEncryptionAvailable?.() ?? storage.isEncryptionAvailable())) && (!linux ||
    ['gnome_libsecret', 'kwallet', 'kwallet5', 'kwallet6'].includes(storage.getSelectedStorageBackend()));
  return {
    id: linux ? 'linux-keyring' : 'windows',
    async protect(text) {
      if (!await ready()) throw Error('Unlock the system keyring first.');
      return (await (storage.encryptStringAsync?.(text) ?? storage.encryptString(text))).toString('base64');
    },
    async reveal(data) {
      if (!await ready()) throw Error('Unlock the system keyring first.');
      const raw = Buffer.from(data, 'base64');
      return storage.decryptStringAsync ? (await storage.decryptStringAsync(raw)).result : storage.decryptString(raw);
    }
  };
}

export async function readAccount(bytes, vault) {
  const raw = Buffer.from(bytes);
  if (!raw.length || raw.length > 16384) throw Error('Invalid account file');
  const text = raw.toString('utf8');
  if (text.startsWith('{')) return { key: validate(text), protected: false };
  let data;
  if (text.startsWith(prefix)) {
    const parts = text.slice(prefix.length).split('|');
    if (parts.length !== 2 || !providers.includes(parts[0]) || parts[0] !== vault.id ||
        !/^[A-Za-z0-9+/]+={0,2}$/.test(parts[1])) throw Error('Wrong or invalid key store');
    data = parts[1];
  } else if (vault.id === 'windows') {
    // Existing Windows installs use Electron's binary format directly.
    data = raw.toString('base64');
  } else throw Error('Unknown account format');
  return { key: validate(await vault.reveal(data)), protected: true };
}

export async function encodeAccount(key, vault) {
  if (!providers.includes(vault.id)) throw Error('Unsupported key store');
  const text = JSON.stringify(key);
  validate(text);
  const data = await vault.protect(text);
  if (typeof data !== 'string' || !/^[A-Za-z0-9+/]+={0,2}$/.test(data) || data.length > 16000)
    throw Error('Cannot protect account');
  const result = vault.id === 'windows' ? Buffer.from(data, 'base64') : Buffer.from(prefix + vault.id + '|' + data);
  const check = await readAccount(result, vault);
  if (!check.protected || JSON.stringify(check.key) !== text) throw Error('Account verification failed');
  return result;
}

// Storage must hold an exclusive profile lock. replaceIfCurrent must be atomic.
// No attempt to create, recover or overwrite an unreadable account.
export async function migrateAccount(storage, vault, { confirmed = false, backupVerified = false } = {}) {
  const original = await storage.read();
  const account = await readAccount(original, vault);
  if (account.protected) return 'already protected';
  if (!confirmed || !backupVerified) return 'needs confirmation and recovery backup';
  const next = await encodeAccount(account.key, vault);
  if (!await storage.replaceIfCurrent(original, next)) throw Error('Account changed during migration');
  return 'protected';
}
