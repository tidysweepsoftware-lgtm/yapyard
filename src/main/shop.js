// What is different in the version from the Microsoft Store. `npm run store` builds it and leaves the file "dist-ui/store" as a mark.
// Windows keeps a Store app apart from the rest of the PC: it can not replace itself, has its own folder, and starts with Windows in its own way.
import fs from 'node:fs';
import path from 'node:path';
import { createRequire } from 'node:module';
import { fileURLToPath } from 'node:url';

export const SHOP = fs.existsSync(path.join(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'dist-ui', 'store'));
/** The name Windows gave the installed package, or '' when this copy was not installed as one. */
export const family = !SHOP ? '' : (() => {
  try { const k = createRequire(import.meta.url)('koffi'), n = [0], f = k.load('kernel32.dll').func('long __stdcall GetCurrentPackageFamilyName(_Inout_ uint32_t *n, void *s)'); f(n, null); if (!n[0]) return ''; const b = Buffer.alloc(n[0] * 2); return f(n, b) === 0 ? b.toString('utf16le', 0, (n[0] - 1) * 2) : ''; } catch (e) { console.error('package', e.message); return ''; }
})();
/** `npm run store -- --trial`: never near the real account of this PC. */
export const trial = family.startsWith('TidySweepSoftware.YapProbe');
/** The app's own folder. Files in the usual place would be split between that place and a hidden one when the version from the website is there too. */
export const home = family ? path.join(process.env.LOCALAPPDATA, 'Packages', family, 'LocalState') : '';
/** Windows deletes the app's folder with the app, so the safety copy of the account lies in the person's own folder. */
export const safeHome = family ? path.join(process.env.USERPROFILE, 'TidySweep Software', trial ? 'Yap Probe account' : 'Yapyard account') : '';
