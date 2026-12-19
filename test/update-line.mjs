// A download of a new version over a bad line, in the finished app: GitHub is away at first, then the line breaks in the middle. Nothing is installed or shown.
// node test/update-line.mjs [exe or -]
import crypto from 'node:crypto'; import fs from 'node:fs'; import http from 'node:http'; import path from 'node:path'; import { Copy, finish, step, tmp } from './copy.mjs'; import { note } from '../src/main/update.js';
const k = crypto.generateKeyPairSync('ed25519'), key = k.publicKey.export({ type: 'spki', format: 'der' }).toString('base64'), file = crypto.randomBytes(3_000_000), u = { version: '9.0.0', size: file.length, sha256: crypto.createHash('sha256').update(file).digest('hex') }; u.sig = crypto.sign(null, note(u), k.privateKey).toString('base64');
const asked = []; let notes = 0; const server = http.createServer((q, r) => {
  if (q.url.endsWith('.json')) return ++notes < 2 ? q.socket.destroy() : r.end(JSON.stringify(u)); const from = Number(/bytes=(\d+)-/.exec(q.headers.range ?? '')?.[1] ?? 0); asked.push(from);
  r.writeHead(from ? 206 : 200, { 'content-length': file.length - from, ...(from ? { 'content-range': `bytes ${from}-${file.length - 1}/${file.length}` } : {}) }); if (asked.length < 3) { r.write(file.subarray(from, from + 1_000_000)); setTimeout(() => q.socket.destroy(), 300); } else r.end(file.subarray(from));
}); await new Promise((r) => server.listen(0, '127.0.0.1', r)); const prog = path.join(tmp, 'prog'); fs.mkdirSync(prog, { recursive: true }); fs.writeFileSync(path.join(prog, 'Uninstall X.exe'), '');
process.env.P2PCHAT_UNSEEN = '1'; process.env.P2PCHAT_UPDATE = JSON.stringify({ feed: `http://127.0.0.1:${server.address().port}/`, key, exe: path.join(prog, 'X.exe'), waits: [300, 300, 300] }); const a = new Copy('mara', 9741, ['--mute-audio']);
await finish([a], async () => {
  await a.open(); await a.type('.field input', 'Mara'); await a.click('Continue'); await a.js('host.call("checkUpdate")'); await a.until('host.call("view").then(v=>v.update.st==="ready")', 20000, 'the new version'); if (asked.length !== 3 || !asked[1] || asked[2] <= asked[1]) throw new Error('asked for ' + asked); step('downloaded in three pieces, from', asked.join(', ')); server.close();
});
