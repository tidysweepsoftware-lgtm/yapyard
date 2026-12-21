import fs from 'node:fs';
import { randomUUID } from 'node:crypto';
import { migrateAccount, readAccount } from '../core/account.js';
import { seal, unseal } from './safety.js';

// Only called under Electron's single-instance lock, after verifying the portable backup.
export async function protectLocalAccount(file, safety, ring, account) {
  if (safety.out || safety.busy || !ring) throw Error('Account storage unavailable');
  safety.busy = true;
  const temp = [];
  function stage(path, bytes) {
    const name = path + '.' + randomUUID() + '.tmp';
    const fd = fs.openSync(name, 'wx', 0o600);
    temp.push(name);
    try { fs.writeFileSync(fd, bytes); fs.fsyncSync(fd); } finally { fs.closeSync(fd); }
    return name;
  }
  try {
    const read = () => fs.readFileSync(file);
    const replaceIfCurrent = async (before, next) => {
      const primary = stage(file, next);
      const check = await readAccount(fs.readFileSync(primary), ring);
      if (!check.protected || check.key.d !== account.d) throw Error('Wrong profile');
      let copy, previous;
      if (fs.existsSync(safety.file)) {
        previous = fs.readFileSync(safety.file);
        const parts = await unseal(previous, ring);
        if (JSON.parse(parts.get('account').toString()).d !== account.d) throw Error('Different safety copy');
        copy = stage(safety.file, await seal([...parts], ring));
        const verified = await unseal(fs.readFileSync(copy), ring);
        if (verified.size !== parts.size || [...parts].some(([name, value]) => !value.equals(verified.get(name))))
          throw Error('Recovery check failed');
      }
      if (safety.out || !read().equals(before) || !!copy !== fs.existsSync(safety.file) ||
          (copy && !previous.equals(fs.readFileSync(safety.file)))) return false;
      // Both files remain independently readable, even across a crash between these renames.
      if (copy) fs.renameSync(copy, safety.file);
      fs.renameSync(primary, file);
      return true;
    };
    return await migrateAccount({ read, replaceIfCurrent }, ring, { confirmed: true, backupVerified: true });
  } finally {
    safety.busy = false;
    for (const name of temp) fs.rmSync(name, { force: true });
  }
}
