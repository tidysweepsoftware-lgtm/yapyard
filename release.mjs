// Puts a built version together for GitHub: the setup, its checksum, and the signed note that tells older versions about it.
// node release.mjs          uses dist/Yapyard-Setup-<version>.exe and build/update.key (private, never published; without it no version can be updated from inside the app)
// node release.mjs --new-key   makes the key once
import crypto from 'node:crypto'; import fs from 'node:fs';
import { KEY, note, readNote } from './src/main/update.js';
const file = 'build/update.key';
if (process.argv.includes('--new-key')) { if (fs.existsSync(file)) throw new Error('There is a key already. People who have the app trust only that one.'); const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519'); fs.writeFileSync(file, privateKey.export({ type: 'pkcs8', format: 'pem' })); console.log(publicKey.export({ type: 'spki', format: 'der' }).toString('base64')); process.exit(); }
const { version } = JSON.parse(fs.readFileSync('package.json')), exe = fs.readFileSync(`dist/Yapyard-Setup-${version}.exe`), out = `../release/github/${version}/`, sha256 = crypto.createHash('sha256').update(exe).digest('hex');
const u = { version, size: exe.length, sha256 }; u.sig = crypto.sign(null, note(u), fs.readFileSync(file, 'utf8')).toString('base64'); if (!readNote(JSON.stringify(u), KEY)) throw new Error('The key does not fit the one inside the app.');
fs.mkdirSync(out, { recursive: true }); fs.writeFileSync(out + 'Yapyard-Setup.exe', exe); fs.writeFileSync(out + 'SHA256SUMS.txt', `${sha256}  Yapyard-Setup.exe\n`); fs.writeFileSync(out + 'update.json', JSON.stringify(u, null, 1) + '\n'); console.log('ready in', out, sha256);
