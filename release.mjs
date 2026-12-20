// Puts a built version together for GitHub: the programs, their checksums, and the signed notes that tell older versions about it.
// node release.mjs          uses the files in dist (Windows setup, and the AppImage, deb and rpm from `npm run linux`) and build/update.key (private, never published; without it no version can be updated from inside the app)
// node release.mjs linux    only the Linux files, for a version whose Windows setup is public already and stays as it is
// node release.mjs --new-key   makes the key once
import crypto from 'node:crypto'; import fs from 'node:fs';
import { KEY, note, readNote } from './src/main/update.js'; import { NEWS, notesFor } from './src/core/news.js';
const file = 'build/update.key';
if (process.argv.includes('--new-key')) { if (fs.existsSync(file)) throw new Error('There is a key already. People who have the app trust only that one.'); const { publicKey, privateKey } = crypto.generateKeyPairSync('ed25519'); fs.writeFileSync(file, privateKey.export({ type: 'pkcs8', format: 'pem' })); console.log(publicKey.export({ type: 'spki', format: 'der' }).toString('base64')); process.exit(); }
const { version } = JSON.parse(fs.readFileSync('package.json')), out = `../release/github/${version}/`, key = fs.readFileSync(file, 'utf8'), only = process.argv.includes('linux'), notes = `../release/github/RELEASE-NOTES-${version}.md`;
if (NEWS[0].v !== version) throw new Error(`The newest entry in src/core/news.js is ${NEWS[0].v}. Write one for ${version} and build again, or the page What's new stays behind.`);
if (!only && NEWS[0].d !== new Date().toLocaleDateString('sv')) console.warn(`Look at the day in src/core/news.js: it says ${NEWS[0].d}.`);
fs.mkdirSync(out, { recursive: true }); if (!fs.existsSync(notes)) { fs.writeFileSync(notes, notesFor(version)); console.log('notes for GitHub in', notes); }
// What was built, and the name it gets online. The app and the website look for exactly these names.
for (const [from, to, tell] of [[`Yapyard-Setup-${version}.exe`, 'Yapyard-Setup.exe', 'update.json'], [`Yapyard-${version}-x86_64.AppImage`, 'Yapyard-x86_64.AppImage', 'update-linux.json'], [`Yapyard-${version}-amd64.deb`, 'Yapyard-amd64.deb'], [`Yapyard-${version}-x86_64.rpm`, 'Yapyard-x86_64.rpm']]) {
  if (only && to.endsWith('.exe')) continue; const b = fs.readFileSync('dist/' + from), sha256 = crypto.createHash('sha256').update(b).digest('hex'); fs.writeFileSync(out + to, b); if (!tell) continue;
  const linux = tell !== 'update.json', u = { version, size: b.length, sha256 }; u.sig = crypto.sign(null, note(u, linux), key).toString('base64'); if (!readNote(JSON.stringify(u), KEY, linux)) throw new Error('The key does not fit the one inside the app.'); fs.writeFileSync(out + tell, JSON.stringify(u, null, 1) + '\n');
}
const sums = fs.readdirSync(out).filter((n) => n.startsWith('Yapyard-')).sort((a, b) => b.endsWith('.exe') - a.endsWith('.exe') || (a < b ? -1 : 1)).map((n) => `${crypto.createHash('sha256').update(fs.readFileSync(out + n)).digest('hex')}  ${n}`);
fs.writeFileSync(out + 'SHA256SUMS.txt', sums.join('\n') + '\n'); console.log('ready in', out); console.log(sums.join('\n'));
