// node ios/build-www.mjs: the phone screens and core from ../android, built for the iPhone's browser engine, into ios/www (the app) and ios/trial (the self-test page).
import fs from 'node:fs'; import path from 'node:path'; import { execFileSync } from 'node:child_process'; import { createRequire } from 'node:module'; import { fileURLToPath } from 'node:url';
const here = path.dirname(fileURLToPath(import.meta.url)), core = path.join(here, '../android/core'), ui = path.join(here, '../android/ui'), app = path.join(here, '../app'), www = path.join(here, 'www'), trial = path.join(here, 'trial');
const { build } = createRequire(path.join(app, 'package.json'))('esbuild'), target = 'safari16.4', page = (body) => `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover">${body}</html>`;
const alias = Object.fromEntries(Object.entries({ crypto: 'crypto.js', sqlite: 'sqlite.js', fs: 'fs.js', 'fs/promises': 'fs-promises.js', path: 'path.js', net: 'net.js', 'dns/promises': 'dns.js' }).map(([a, b]) => ['node:' + a, path.join(core, b)]));
for (const d of [www, trial]) { fs.rmSync(d, { recursive: true, force: true }); fs.mkdirSync(d); }
await Promise.all([
  build({ entryPoints: [path.join(core, 'worker.js')], bundle: true, format: 'esm', platform: 'browser', target, outfile: path.join(www, 'core-worker.js'), alias, inject: ['buffer-global.js', 'process-global.js'].map((f) => path.join(core, f)), nodePaths: [path.join(core, 'node_modules')], logLevel: 'warning' }),
  build({ entryPoints: [path.join(ui, 'app.jsx')], bundle: true, format: 'iife', platform: 'browser', target, outfile: path.join(www, 'app.js'), define: { SHOP: 'false' }, nodePaths: [path.join(app, 'node_modules')], jsx: 'automatic', jsxImportSource: 'preact', logLevel: 'warning' }),
  build({ entryPoints: [path.join(here, 'kit/trial.js')], bundle: true, format: 'iife', platform: 'browser', target, outfile: path.join(trial, 'trial.js'), logLevel: 'warning' }),
]);
fs.writeFileSync(path.join(www, 'app.css'), fs.readFileSync(path.join(ui, 'phone.css'), 'utf8') + '\n' + fs.readFileSync(path.join(here, 'kit/iphone.css'), 'utf8'));
fs.copyFileSync(path.join(here, 'kit/iphone.js'), path.join(www, 'iphone.js'));
fs.writeFileSync(path.join(www, 'index.html'), page('<title>Yapyard</title><link rel="stylesheet" href="app.css"></head><body><script src="iphone.js"></script><script src="app.js"></script></body>'));
fs.copyFileSync(path.join(core, 'node_modules/@sqlite.org/sqlite-wasm/dist/sqlite3.wasm'), path.join(www, 'sqlite3.wasm'));
execFileSync(process.execPath, ['build-ui.mjs'], { cwd: app, stdio: 'ignore' });
for (const f of ['worklet.js', 'clean.js', 'noise', 'sounds']) fs.cpSync(path.join(app, 'dist-ui', f), path.join(www, f), { recursive: true });
fs.writeFileSync(path.join(trial, 'index.html'), page('<title>Yapyard trial</title><style>body{background:#17181c;color:#eee;font:13px/1.5 -apple-system;padding:60px 14px}pre{white-space:pre-wrap}</style></head><body><pre id="o">Testing…</pre><script src="trial.js"></script></body>'));
fs.copyFileSync(path.join(here, 'kit/trial-worker.js'), path.join(trial, 'trial-worker.js'));
// Private keys must never be in what goes to the cloud Mac.
const files = fs.readdirSync(www, { recursive: true }).map(String), secret = ['klipy.key', 'update.key'].map((k) => path.join(app, 'build', k)).filter(fs.existsSync).map((k) => fs.readFileSync(k, 'utf8').trim().split('\n').filter((l) => l.length > 15 && !l.startsWith('---')));
for (const f of files) { const p = path.join(www, f); if (fs.statSync(p).isDirectory()) continue; const b = fs.readFileSync(p); if (/\.(key|jks)$/.test(f) || secret.flat().some((s) => b.includes(s))) throw new Error('A private key is inside ' + f); }
console.log('ready:', files.length, 'files,', Math.round(files.reduce((n, f) => n + fs.statSync(path.join(www, f)).size, 0) / 1e5) / 10, 'MB, no keys inside');
