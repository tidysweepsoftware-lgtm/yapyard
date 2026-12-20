// Linux: the AppImage as a person uses it, looked at from outside. Menu entry, invite link, closing, updating itself.
// node test/linux-life.mjs X.AppImage [pictures]      Needs sway, and a HOME in /tmp that is thrown away.
import { execFileSync, spawn } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { Updater, note } from '../src/main/update.js';
const H = process.env.HOME, pics = process.argv[3]; if (!H.startsWith('/tmp/')) throw new Error('needs a HOME in /tmp');
const app = path.join(H, 'My Apps', 'Yapyard (1) $HOME.AppImage'); fs.mkdirSync(path.dirname(app), { recursive: true }); fs.copyFileSync(process.argv[2], app); fs.chmodSync(app, 0o755);
const wait = (ms) => new Promise((r) => setTimeout(r, ms)), run = (c, ...a) => { try { return execFileSync(c, a, { stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim(); } catch (e) { return (e.stdout + '' + e.stderr).trim(); } }, step = (n, x = '') => console.log('ok  ', n, x), must = (x, what) => { if (!x) throw new Error(what); };
let log = ''; const open = (...a) => { const p = spawn(app, a, { stdio: ['ignore', 'pipe', 'pipe'] }); for (const s of [p.stdout, p.stderr]) s.on('data', (d) => { log += d; }); return p; };
const main = () => fs.readdirSync('/proc').filter((x) => /^\d+$/.test(x)).filter((x) => { try { return /\/yapyard$/.test(fs.readlinkSync(`/proc/${x}/exe`)) && !fs.readFileSync(`/proc/${x}/cmdline`, 'utf8').includes('--type='); } catch { return false; } });
const windows = () => { const l = []; (function go(n) { if (n.app_id) l.push(n.app_id); for (const x of [...n.nodes, ...n.floating_nodes]) go(x); })(JSON.parse(run('swaymsg', '-t', 'get_tree'))); return l; }, until = async (f, ms, what) => { const t = Date.now(); while (!await f()) { if (Date.now() - t > ms) throw new Error('waited for ' + what); await wait(200); } return Date.now() - t + ' ms'; }, shot = (n) => pics && run('grim', path.join(pics, n + '.png'));
const A = path.join(H, '.local/share/applications/yapyard.desktop'), D = path.join(H, '.config/Yapyard'), mode = (f) => (fs.statSync(f).mode & 0o777).toString(8);
try {
  open(); step('a window after', await until(() => windows().length, 20000, 'the window')); must(windows()[0] === 'yapyard', 'wrong window name ' + windows()); await wait(3000); shot('1 first start');
  must(fs.existsSync(A), 'no menu entry'); step('menu entry', fs.readFileSync(A, 'utf8').split('\n').find((l) => l.startsWith('Exec')) + ' ' + run('desktop-file-validate', A)); must(fs.existsSync(path.join(H, '.local/share/icons/hicolor/256x256/apps/yapyard.png')), 'no icon'); step('invite links belong to', run('xdg-mime', 'query', 'default', 'x-scheme-handler/yapyard'));
  step('who can read the folder', mode(D) + ' ' + fs.readdirSync(D).filter((f) => /key|json|db/.test(f)).map((f) => f + ' ' + mode(path.join(D, f)))); must(mode(D) === '700', 'others can read the folder');
  run('swaymsg', '[app_id="yapyard"]', 'kill'); await wait(4000); must(main().length === 1, 'closing ended the app'); step('closing keeps it running, windows left:', windows().length);
  step('opened from the menu with an invite link', run('gio', 'launch', A, 'yapyard://join/test')); await until(() => windows().length, 8000, 'the window again'); await wait(1500); must(main().length === 1, 'two copies run: ' + main()); shot('2 from a link'); step('the same copy shows its window');
  const sock = run('ls', D).includes('SingletonLock'); process.kill(Number(main()[0]), 'SIGTERM'); await until(() => !main().length, 8000, 'the end'); step('ends when the PC shuts down', sock);
  const k = crypto.generateKeyPairSync('ed25519'), file = fs.readFileSync(process.argv[2]), u = { version: '9.0.0', size: file.length, sha256: crypto.createHash('sha256').update(file).digest('hex') }; fs.appendFileSync(app, 'old'); u.sig = crypto.sign(null, note(u, true), k.privateKey).toString('base64'); open(); await until(() => windows().length, 20000, 'the old version'); await wait(1500);
  const x = new Updater({ version: '1.0.0', dir: path.join(H, 'up'), exe: app, linux: true, mode: () => 'auto', key: k.publicKey.export({ type: 'spki', format: 'der' }).toString('base64'), onChange() {}, quit() { process.kill(Number(main()[0]), 'SIGTERM'); }, fetch: async (a) => new Response(a.endsWith('.json') ? JSON.stringify(u) : file) });
  x.again_ = (exe) => spawn('/bin/sh', ['-c', 'while kill -0 "$0" 2>/dev/null; do sleep 0.1; done; exec "$@"', main()[0], exe], { detached: true, stdio: 'ignore' }).unref();
  await x.check(); await until(() => x.state.st === 'ready', 20000, 'the download'); const old = main()[0]; await x.install(); await until(() => main().length === 1 && main()[0] !== old && windows().length, 20000, 'the new version'); must(fs.statSync(app).size === file.length, 'not replaced'); step('replaced while it ran, and opened again');
} catch (e) { console.log('FAIL', e.message, '\n', log.slice(-2500)); process.exitCode = 1; }
for (const p of main()) process.kill(Number(p), 'SIGKILL'); await wait(800); process.exit();
