// The key of the database on this device (at-rest.js), kept by the system's key store: Windows, the Linux keyring or
// Android Keystore, through the same vault as the account key. `io` reads and writes one small file; the new file is
// checked before it takes the place of the old one, so a key that cannot be read back is never used.
import { newDbKey } from './at-rest.js';

const decode = (text) => { const k = Buffer.from(String(text), 'base64'); if (k.length !== 32) throw new Error('The key of the chats on this device is damaged.'); return k; };

/** The key, or null when this device has none yet. Throws when there is one that the key store cannot open now. */
export async function loadDbKey(io, vault) {
  if (!await io.exists()) return null;
  return decode(await vault.reveal(String(await io.read())));
}

/** Keeps a key (a new one by default) and gives it back once it was read back the same. */
export async function saveDbKey(io, vault, key = newDbKey()) {
  await io.writeTmp(await vault.protect(key.toString('base64')));
  if (!decode(await vault.reveal(String(await io.readTmp()))).equals(key)) throw new Error('The key of the chats could not be checked.');
  await io.commit(); return key;
}

/** `io` for a file on a PC. */
export function fileIo(fs, file) {
  const tmp = file + '.tmp';
  return {
    exists: async () => fs.existsSync(file), read: async () => fs.readFileSync(file, 'utf8'), readTmp: async () => fs.readFileSync(tmp, 'utf8'),
    writeTmp: async (data) => { const fd = fs.openSync(tmp, 'w', 0o600); try { fs.writeFileSync(fd, data); fs.fsyncSync(fd); } finally { fs.closeSync(fd); } },
    commit: async () => fs.renameSync(tmp, file),
  };
}
