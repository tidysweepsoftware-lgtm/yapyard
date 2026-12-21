import { protectLocalAccount } from './local-account.js';
import { desktopVault, encodeAccount, readAccount } from '../core/account.js';
import { privateCopy, testClipboard } from './private-copy.js';
import { safetyNumber } from '../core/protection.js';
import { app, net as web, protocol, BrowserWindow, dialog, ipcMain, safeStorage, shell, clipboard, ClipboardItem, powerMonitor, session, desktopCapturer, Menu, Tray, Notification, nativeImage, screen } from 'electron';
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { LockedStore, Store } from '../core/store.js';
import { fileIo, loadDbKey, saveDbKey } from '../core/db-key.js';
import { Node, TAG } from '../core/node.js';
import { readTemplate, templateCode } from '../core/discord.js';
import { History } from '../core/history.js';
import { MAX_FILE, readGifs, sniff } from '../core/filekit.js';
import { serve } from './serve.js';
import { watchKey } from './key.js';
import { service, watchShare, windows } from './protect.js';
import { noFrame } from './frame.js';
import { watchAudio } from './audio.js';
import { fixFirewall, look as netLook, outside } from './netcheck.js';
import { Router } from './router.js';
import { Notes } from './notes.js';
import { Sounds } from './sounds.js';
import os from 'node:os';
import { isBackup, lock as lockFile, pack, unlock as unlockFile, unpack } from './backup.js';
import { readLink as readWeb } from '../core/links.js';
import { Help, RELAY } from './help.js';
import { Updater } from './update.js';
import { Safety } from './safety.js';
import { SHOP, family, home, safeHome, trial } from './shop.js';
import { Autostart, LINUX, SELF, WAYLAND, about as linuxName, hasTray, reopen, settle, share } from './linux.js';
import { shareSound } from './linuxsound.js';
import { MAIL, mailLink, reportText } from '../core/report.js';
import { newIdentity, readLink, rid, userIdOf } from '../core/crypto.js';

// Linux keyrings vary across desktop and gaming sessions. Require opt-in with a verified portable backup.
const accountVault = desktopVault(safeStorage, LINUX ? 'linux' : 'win32');
const keyring = LINUX ? accountVault : null;
let protectedKey = false;
/** The chats on this PC are locked with a key that Windows keeps, or on Linux the keyring when the person chose it for the account. */
const canLockChats = async (ring = protectedKey) => LINUX ? ring : !!safeStorage.isEncryptionAvailable();
const chatKeyIo = (dir) => fileIo(fs, path.join(dir, 'chat.key'));
/** Locks the chats now, when this PC can and they are not yet. They stay unlocked (and work) when it fails, and it is tried again next time. */
async function lockChats(dir, s = store, ring) {
  if (s.locked || !await canLockChats(ring)) return;
  try {
    const key = s.wanted ?? await saveDbKey(chatKeyIo(dir), accountVault);
    let room = true; try { const st = fs.statfsSync(dir), size = fs.statSync(path.join(dir, 'chat.db')).size; room = st.bavail * st.bsize > size * 2 + 50e6; } catch {}
    s.lock(key, { rebuild: room });
  } catch (e) { console.warn('the chats stay unlocked for now:', e.message); }
}
const vault = LINUX ? { isEncryptionAvailable: () => false, decryptString: () => { throw new Error('locked on another system'); } } : safeStorage;
const here = path.dirname(fileURLToPath(import.meta.url)), root = path.join(here, '..', '..');
// A second profile is a second person on the same PC, with its own account and chats.
const arg = (n) => process.argv.find((a) => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const profile = (arg('profile') ?? '').replace(/[^\w-]/g, '').slice(0, 20);
const base = process.env.P2PCHAT_HOME || home || app.getPath('appData'), tail = profile ? ` - ${profile}` : '';
// Developer switches could show the addresses of friends. The installed app does not start with them; only the tests may.
if (app.isPackaged && !process.env.P2PCHAT_HOME && !trial && ['remote-debugging-port', 'remote-debugging-pipe', 'log-net-log', 'webrtc-event-logging', 'enable-logging'].some((x) => app.commandLine.hasSwitch(x))) process.exit(3);
// The first versions were called P2P Chat. Their accounts and chats move over once.
let data = path.join(base, 'Yapyard' + tail); const old = path.join(base, 'P2P Chat' + tail);
if (!fs.existsSync(path.join(data, 'account.key')) && fs.existsSync(path.join(old, 'account.key'))) try { fs.rmSync(data, { recursive: true, force: true }); fs.renameSync(old, data); } catch { data = old; }
app.setPath('userData', data); if (LINUX) { fs.mkdirSync(data, { recursive: true, mode: 0o700 }); fs.chmodSync(data, 0o700); }
// The graphics card can only be left out before the app starts, so this choice is a small file and not in the database.
const gpuFile = path.join(data, 'no-gpu'), noGpu = fs.existsSync(gpuFile); if (noGpu) app.disableHardwareAcceleration();
// Windows shows notifications under the name of the program with this id. A package from the Store has its own.
if (!family) app.setAppUserModelId('com.tidysweepsoftware.p2pchat' + (process.env.P2PCHAT_HOME ? '.test' : '')); // A test copy must not share the taskbar button of the installed app.
// A call that comes back after the window reloads must be heard without a click.
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
// Chromium can make AV1 on the graphics card, but leaves it off on Windows for calls.
app.commandLine.appendSwitch('enable-features', 'WebRtcAV1HWEncode,kWebRtcAV1HWEncode');
if (!app.requestSingleInstanceLock()) app.exit(0);
protocol.registerSchemesAsPrivileged([{ scheme: 'yapfile', privileges: { standard: true, secure: true, stream: true } }]);

const testing = !!process.env.P2PCHAT_HOME; // a throw-away folder: no tray icon, no real notifications
const again = !testing || !!process.env.P2PCHAT_AGAIN; // opens again by itself after an account came or went
let updater, safety, help, win, node, store, sounds, notes, tray = null, quitting = false, backup = null, uiReady = false, waitingLink = findLink(process.argv);
function findLink(args) { const a = args.find((x) => /^(yapyard|p2pchat):\/\//i.test(x)); return a && readLink(a) ? a : null; }
const relayOn = testing ? !!process.env.P2PCHAT_HELP : RELAY; // tests can bring a relay of their own
const tell = (ch, ...a) => { if (win && !win.isDestroyed()) win.webContents.send(ch, ...a); };

async function identity(dir) {
  const file = path.join(dir, 'account.key');
  if (fs.existsSync(file)) {
    const raw = fs.readFileSync(file);
    const result = await readAccount(raw, accountVault);
    protectedKey = result.protected;
    return result.key;
  }
  if (store.get('profile') || store.servers().length) throw Error('Missing account file');
  const jwk = newIdentity();
  fs.writeFileSync(file + '.tmp', LINUX ? JSON.stringify(jwk) : await encodeAccount(jwk, accountVault), { mode: 0o600, flush: true });
  protectedKey = !LINUX;
  fs.renameSync(file + '.tmp', file);
  return jwk;
}

let pending = new Set(), timer = null;
function changed(id) {
  pending.add(id ?? '*');
  timer ??= setTimeout(() => { timer = null; tell('changed', [...pending]); pending = new Set(); }, 30);
}

// The app holds no KLIPY key. Our helper server asks for it. Somebody who entered a key of their own can still search when that server is away.
const prefs = () => ({ dir: process.env.P2PCHAT_HOME ? path.join(base, 'Downloads') : app.getPath('downloads'), auto: 25 * 2 ** 20, online: true, links: true, days: 0, room: 5, key: '', ...store.get('files', {}) });
const showPrefs = () => { const p = prefs(); return { dir: p.dir, auto: p.auto, online: p.online, links: p.links, key: !!p.key, used: node.files.used() }; };
const setPrefs = (o) => { store.set('files', { ...store.get('files', {}), ...o }); changed(); return showPrefs(); };
const lock = (t) => vault.isEncryptionAvailable() ? 'e' + vault.encryptString(t).toString('base64') : 'p' + t, unlock = (t) => t[0] === 'e' ? vault.decryptString(Buffer.from(t.slice(1), 'base64')) : t.slice(1);

/* ---- how the app behaves on this PC ---- */
const DAYS = [0, 30, 90, 365], ROOMS = [1, 5, 20, 100]; // how long files stay, and how many GB of them
const ZOOMS = [0.9, 1, 1.1, 1.25];
const look = () => ({ tray: !testing, quietly: true, privateScreen: false, notify: true, text: true, sound: true, ping: true, mute: [], zoom: 1, compact: false, updates: 'auto', safe: true, ...store.get('app', {}) });
const probe = testing && process.env.P2PCHAT_START, auto = LINUX ? new Autostart(probe ? { name: probe, dir: path.join(base, 'autostart') } : {}) : null, atStart = { path: process.execPath, args: ['--hidden'], name: probe || 'Yapyard' }, canStart = !SHOP && (!!probe || (app.isPackaged && !profile && !testing));
/** On means: Windows really starts it. Somebody may have switched it off in the Task Manager. */
const boots = () => auto ? auto.on() : app.getLoginItemSettings({ path: atStart.path }).launchItems.some((x) => x.name === atStart.name && x.enabled && x.path.toLowerCase() === atStart.path.toLowerCase()); // openAtLogin is always false with arguments
/** After a move to another folder, Windows has to learn the new place. */
const setBoot = (on) => { if (auto) auto.set(on); else app.setLoginItemSettings({ ...atStart, openAtLogin: on }); store.set('boot', on ? SELF : ''); };
const keepBoot = () => { if (canStart && store.get('boot', '') && store.get('boot', '') !== SELF) setBoot(true); };
const showLook = () => ({ ...look(), boot: canStart && boots(), canBoot: canStart, gpu: !fs.existsSync(gpuFile), gpuNow: !noGpu, gpuWorks: /^enabled/.test(app.getGPUFeatureStatus().gpu_compositing) });
const SWITCH = ['tray', 'quietly', 'notify', 'text', 'sound', 'ping', 'compact', 'safe', 'privateScreen'];
function setLook(o) {
  const p = look(), n = {}; for (const k of SWITCH) if (typeof o[k] === 'boolean') n[k] = o[k]; if (ZOOMS.includes(o.zoom)) n.zoom = o.zoom;
  if (typeof o.quiet === 'string') n.mute = p.mute.includes(o.quiet) ? p.mute.filter((x) => x !== o.quiet) : [...p.mute, o.quiet];
  if (['auto', 'ask', 'off'].includes(o.updates)) n.updates = o.updates;
  if (typeof o.gpu === 'boolean') { if (o.gpu) fs.rmSync(gpuFile, { force: true }); else fs.writeFileSync(gpuFile, ''); }
  if (typeof o.boot === 'boolean' && canStart) setBoot(o.boot);
  if ('privateScreen' in n) {
    if (!LINUX) win.setContentProtection(n.privateScreen);
    if (n.privateScreen) for (const note of held) note.close();
  }
  store.set('app', { ...store.get('app', {}), ...n }); if ('zoom' in n) zoom(); if ('tray' in n) setTray(); if (n.safe === false) safety.drop(); else if (n.safe) safety.look(); changed(); return showLook();
}
function zoom() { const z = look().zoom; win.webContents.setZoomFactor(z); win.setTitleBarOverlay({ height: Math.round(32 * z) }); }
const showWin = () => { if (!win || win.isDestroyed()) return; if (win.isMinimized()) win.restore(); win.show(); win.focus(); };
const iconFile = path.join(root, 'dist-ui', 'icon.png');
function setTray() {
  if (!look().tray) { tray?.destroy(); tray = null; return; } if (tray) return;
  try { tray = new Tray(nativeImage.createFromPath(path.join(root, 'dist-ui', 'tray.png'))); } catch (e) { return console.error('tray', e); }
  tray.setToolTip('Yapyard' + (profile ? ` (${profile})` : '')); tray.on('click', showWin); tray.setContextMenu(Menu.buildFromTemplate([{ label: 'Open Yapyard', click: showWin }, { type: 'separator' }, { label: 'Quit Yapyard', click: () => app.quit() }]));
}
const secrets = privateCopy(testing ? testClipboard() : clipboard, ClipboardItem);
const opened = [], said = []; // what a test would have seen
function notify(n) {
  if (testing) { said.push(n); return; } if (!Notification.isSupported()) return;
  const x = new Notification({ title: n.title, body: n.body, silent: n.silent, icon: iconFile }); x.on('click', () => { showWin(); if (n.srv) tell('goto', n.srv, n.ch); }); held.add(Object.assign(x, { at: n.srv + n.ch })); x.on('close', () => held.delete(x)); setTimeout(() => held.delete(x), 600_000).unref(); x.show();
}
const held = new Set();
/* ---- the red number on the taskbar ----
   Windows can lose a change while the taskbar is busy or the window is hidden. So it is said again a little later, and whenever the window comes up or goes away. */
const mark = { n: 0, pic: null, t: [], said: [] };
function paintMark() {
  if (LINUX) app.setBadgeCount(mark.n); // only some desktops show it
  if (testing) return void mark.said.push(mark.n); if (process.platform !== 'win32' || !win || win.isDestroyed()) return;
  win.setOverlayIcon(mark.pic, mark.n ? `${mark.n} unread` : '');
}
function setMark(n, pic) {
  mark.n = n; mark.pic = n && typeof pic === 'string' && pic.startsWith('data:image/png') ? nativeImage.createFromDataURL(pic) : null;
  for (const t of mark.t) clearTimeout(t); paintMark(); mark.t = [1000, 5000].map((ms) => { const t = setTimeout(paintMark, ms); t.unref?.(); return t; });
  tray?.setToolTip(`Yapyard${profile ? ` (${profile})` : ''}${n ? `, ${n} unread` : ''}`);
}
/** A restart that the person asked for, for example for an update, goes back into the call afterwards. */
const keepCall = () => { const m = node.voice.me; store.set('rejoin', m ? { srv: m.srv, ch: m.ch, at: Date.now() } : null); };
function lastCall() { const r = store.get('rejoin', null); if (r) store.set('rejoin', null); const age = Date.now() - r?.at; return age >= 0 && age < 10 * 60_000 ? [r.srv, r.ch] : null; }

/* ---- backup ---- */
async function saveBackup(password, protect = false) {
  if (String(password).length < 8) throw shown('Use a password with at least 8 characters.');
  const day = new Date().toLocaleDateString('sv'), r = testing ? { filePath: path.join(base, 'test.yapyard-backup') } : await dialog.showSaveDialog(win, { title: 'Save your backup', defaultPath: path.join(app.getPath('documents'), `Yapyard ${day}.yapyard-backup`), filters: [{ name: 'Yapyard backup', extensions: ['yapyard-backup'] }] });
  if (r.canceled || !r.filePath) return null;
  fs.writeFileSync(r.filePath + '.tmp', await lockFile(everything(), String(password))); fs.renameSync(r.filePath + '.tmp', r.filePath); store.set('backup', Date.now());
  if (LINUX && protect === true && !protectedKey) {
    try {
      const check = await unlockFile(fs.readFileSync(r.filePath), String(password));
      if (JSON.parse(check.get('account').toString()).d !== node.jwk.d || node.lock.shut) throw Error('Account changed');
      await protectLocalAccount(path.join(app.getPath('userData'), 'account.key'), safety, keyring, node.jwk);
      protectedKey = true;
      changed();
    } catch { throw shown('Backup saved. Keyring protection could not be confirmed. Keep the backup, unlock your desktop keyring and try again.'); }
  }
  return path.basename(r.filePath);
}
/** The account, the chats and the own sounds, as named pieces. */
function everything() {
  const tmp = path.join(app.getPath('userData'), 'copy.tmp'); fs.rmSync(tmp, { force: true });
  // A locked database is copied unlocked in memory: the backup has its own password, and the device it goes to locks it again with its own key.
  try { const chats = store.locked ? Buffer.from(store.plainCopy()) : (store.db.prepare('VACUUM INTO ?').run(tmp), fs.readFileSync(tmp)); return [['account', Buffer.from(JSON.stringify(node.jwk))], ['chats', chats], ...sounds.list().map((x) => ['sound/' + x.id, Buffer.from(sounds.data(x.id))])]; } finally { fs.rmSync(tmp, { force: true }); }
}
async function openBackup() {
  const r = testing ? { filePaths: [path.join(base, 'test.yapyard-backup')] } : await dialog.showOpenDialog(win, { title: 'Choose your backup', properties: ['openFile'], filters: [{ name: 'Yapyard backup', extensions: ['yapyard-backup'] }] });
  if (r.canceled || !r.filePaths[0]) return null; const b = fs.readFileSync(r.filePaths[0]); if (!isBackup(b)) throw shown('This is not a Yapyard backup file.'); backup = b; return path.basename(r.filePaths[0]);
}
/** Only on a fresh start, so an account on this PC can never be replaced by accident. The swap happens when the app opens again. */
async function restore(password) {
  if (node.profile) throw shown('This PC already has an account.'); if (!backup) throw shown('Choose the backup file again.');
  return moveIn(await unlockFile(backup, String(password)));
}
/** Opens the app again after it ended. */
const openAgain = (args) => LINUX && app.isPackaged ? reopen(args ?? process.argv.slice(1)) : app.relaunch(args ? { args } : undefined);
/** Gets an account ready to take the place of the one here. `pc` is this PC's entry in the list of the person's PCs, when it comes from another one that stays in use. `same` means this very PC had the account before. */
async function moveIn(parts, pc, same, useRing = protectedKey) {
  const jwk = JSON.parse(parts.get('account').toString()), dir = path.join(app.getPath('userData'), 'restore'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(path.join(dir, 'sounds'), { recursive: true });
  const bytes = LINUX && !useRing ? JSON.stringify(jwk) : await encodeAccount(jwk, accountVault);
  fs.writeFileSync(path.join(dir, 'account.key'), bytes, { mode: 0o600, flush: true }); fs.writeFileSync(path.join(dir, 'chat.db'), parts.get('chats'));
  for (const [n, b] of parts) if (/^sound\/[\w-]{20}$/.test(n)) fs.writeFileSync(path.join(dir, 'sounds', n.slice(6)), b);
  const s = new Store(path.join(dir, 'chat.db'));
  // This PC starts its own list of events, so it never clashes with what the old PC wrote after the backup. Files are fetched again.
  try { for (const i of s.servers()) s.putServer({ ...i, dev: rid(6) }); s.db.exec("DELETE FROM files; DELETE FROM gets; DELETE FROM kv WHERE k IN ('window','gifs','backup','boot','pass','addpc')"); const d = s.get('devices', {}); if (pc) Object.assign(d, { on: true, id: pc.id, list: { ...d.list, [pc.id]: { name: pc.name, at: pc.at } } }); else if (!same) delete d.id; s.set('devices', d); const f = s.get('files', {}); delete f.dir; delete f.key; s.set('files', f); s.db.exec('PRAGMA wal_checkpoint(TRUNCATE); PRAGMA journal_mode=DELETE'); await lockChats(dir, s, useRing); } finally { s.close(); }
  fs.writeFileSync(path.join(dir, 'ready'), ''); if (again) openAgain(); setTimeout(() => { quitting = true; app.quit(); }, pc ? 1500 : 300);
}
/** The pieces of the safety copy. Very long chats would block the app while they are copied: then only the account and the list of servers are kept, and the messages come from friends again. */
const SAFE_MOST = testing && process.env.P2PCHAT_SAFE_MOST ? Number(process.env.P2PCHAT_SAFE_MOST) : 60e6;
function safeParts() {
  if (fs.statSync(path.join(app.getPath('userData'), 'chat.db')).size <= SAFE_MOST) return everything();
  const tmp = path.join(app.getPath('userData'), 'safe.tmp'), clean = () => { for (const x of ['', '-wal', '-shm']) fs.rmSync(tmp + x, { force: true }); }; clean();
  try {
    const s = new Store(tmp); try { for (const i of store.servers()) if (!i.dm) s.putServer({ ...i, pending: true }); for (const [k, v] of store.pairs((k) => k.startsWith('read:') || k.startsWith('known:'))) s.set(k, v); s.db.exec('PRAGMA wal_checkpoint(TRUNCATE); PRAGMA journal_mode=DELETE'); } finally { s.close(); }
    return [['account', Buffer.from(JSON.stringify(node.jwk))], ['chats', fs.readFileSync(tmp)]];
  } finally { clean(); }
}
/** Somebody who is here already, for the copy. Null before the first name was chosen. */
const aboutMe = () => { const p = node.profile; if (!p) return null; const l = [...node.srv.values()].filter((s) => !s.info.dm); return { name: p.name, color: p.color, pub: node.pub, pic: p.pic ?? null, servers: l.length, sig: JSON.stringify([node.pub, p, [...node.srv.keys()]]) }; };
const safeFound = async () => node.profile || node.srv.size ? null : safety.find();
/** Only on a fresh start, like a backup. */
function useSafe() { if (node.profile) throw shown('This PC already has an account.'); if (!safety.found) throw shown('The safety copy could not be opened.'); safety.out = true; return moveIn(safety.found, null, !safety.other, safety.foundProtected || protectedKey); }
/** Removes the account from this PC. What was saved to a folder of the person's choice stays. */
function moveOut() { safety.out = true; safety.drop(); const dir = path.join(app.getPath('userData'), 'restore'); fs.rmSync(dir, { recursive: true, force: true }); fs.mkdirSync(dir); fs.writeFileSync(path.join(dir, 'ready'), ''); fs.writeFileSync(path.join(dir, 'empty'), ''); if (canStart && store.get('boot', '')) setBoot(false); if (again) openAgain(); setTimeout(() => { quitting = true; app.quit(); }, 300); }
function finishRestore(dir) {
  const from = path.join(dir, 'restore'); if (!fs.existsSync(from)) return;
  if (fs.existsSync(path.join(from, 'ready'))) { for (const f of ['account.key', 'chat.key', 'chat.db', 'chat.db-wal', 'chat.db-shm', 'sounds']) { fs.rmSync(path.join(dir, f), { recursive: true, force: true }); if (fs.existsSync(path.join(from, f))) fs.renameSync(path.join(from, f), path.join(dir, f)); } }
  if (fs.existsSync(path.join(from, 'empty'))) fs.rmSync(path.join(dir, 'files'), { recursive: true, force: true });
  fs.rmSync(from, { recursive: true, force: true });
}

let template = null, source = null;
/** Makes the picture of a link preview small and gets it ready to send. Null when it is not a picture. */
const linkPic = async (img) => {
  const pic = nativeImage.createFromBuffer(img), z = pic.getSize(); let bytes = img, w, l; if (!pic.isEmpty()) { const p = z.width > 800 ? pic.resize({ width: 800, quality: 'good' }) : pic; ({ width: w, height: l } = p.getSize()); bytes = p.toJPEG(82); } else if (sniff(img) !== 'image/webp') return null;
  const f = await node.files.stage({ bytes, name: 'Link picture.' + (w ? 'jpg' : 'webp') }); return { key: f.key, w, l, size: f.size };
};
const past = new History({ fetch: (...a) => web.fetch(...a), ...(testing && process.env.P2PCHAT_DISCORD ? JSON.parse(process.env.P2PCHAT_DISCORD) : {}) });
const router = new Router(testing && process.env.P2PCHAT_ROUTER ? JSON.parse(process.env.P2PCHAT_ROUTER) : null, async () => /^(\d+\.\d+\.\d+\.\d+):/.exec((await outside(4)).ports.find((x) => !x.startsWith('v6')) ?? '')?.[1] ?? null);
const shown = (m) => Object.assign(new Error(m), { shown: true });
const report = (o) => reportText(o && typeof o === 'object' ? { ...o, files: Array.isArray(o.files) ? o.files : [] } : {}, { version: app.getVersion() + (SHOP ? ' (Microsoft Store)' : ''), windows: LINUX ? linuxName() : `${os.version()} (${os.release()})` });
const CALLS = {
  view: (id, ch, limit) => ({ ...node.view(id, ch, Math.min(Number(limit) || 100, 50_000)), profile, protectedKey, chatsLocked: store.locked, version: app.getVersion(), online: prefs().online, look: look(), update: updater.state }),
  // Pages of Windows that the version from the Store needs.
  windowsPage: (n) => { const u = { store: 'ms-windows-store://downloadsandupdates', start: 'ms-settings:startupapps' }[n]; if (!u) return; if (testing) opened.push(u); else shell.openExternal(u); },
  checkUpdate: () => updater.check(true), getUpdate: () => { updater.get(); }, installUpdate: () => updater.install(), updatePage: () => shell.openExternal('https://github.com/tidysweepsoftware-lgtm/yapyard/releases/latest'),
  ...Object.fromEntries(['setProfile', 'setServerPic', 'picture', 'saveChannel', 'setTtl', 'removeChannel', 'renameServer', 'invite', 'stopInvites', 'join', 'say', 'leave', 'saveRole', 'moveRole', 'removeRole', 'setRoles', 'removePerson', 'erase', 'edit', 'pin', 'react', 'search', 'pins', 'back', 'hush'].map((m) => [m, (...a) => node[m](...a)])),
  unstage: (key) => node.files.unstage(key),
  getFile: (srv, m, i, save) => node.files.get(srv, m, i, !!save),
  cancelFile: (srv, m, i) => node.files.cancel(srv, m, i),
  saveFile: async (srv, m, i) => { await node.files.saveCopy(srv, m, i); },
  showFile: (srv, m, i) => { const p = node.files.place(srv, m, i); if (!p || !fs.existsSync(p)) throw shown('This file was moved or deleted.'); shell.showItemInFolder(p); },
  gifs: () => node.files.gifs(), addGif: (key, w, l) => node.files.addStaged(key, w, l), dropGif: (id) => { node.files.dropGif(id); changed(); },
  keepGif: async (srv, m, i, on) => { if (on) await node.files.keepGif(srv, m, i); else { const f = node.files.entry(srv, m, i); node.files.dropGif(f?.g ?? node.files.need(srv, m, i).h); } changed(srv); },
  keepOnline: (o, on) => { if (on) node.files.keepOnline(o); else node.files.dropGif(o?.g); changed(); },
  linkCard: async (url) => {
    if (!prefs().links) return null; const r = await readWeb(String(url)); if (!r) return null; const { img, ...card } = r; if (!img) return card;
    try { const f = await linkPic(img); return f ? { ...card, ...f } : card; } catch { return card; }
  },
  fileSettings: showPrefs,
  needAnswer: () => { if (!(testing && process.env.P2PCHAT_UNSEEN)) showWin(); }, quitApp: () => { setTimeout(() => { quitting = true; app.quit(); }, 50); },
  restart: () => { keepCall(); if (!testing) openAgain(process.argv.slice(1).filter((x) => x !== '--hidden')); setTimeout(() => { quitting = true; app.quit(); }, 200); },
  storage: async () => { const u = node.files.usage(), d = await fs.promises.statfs(app.getPath('userData')), f = (l) => l.map((x) => [x.ts, x.size]), p = prefs(); return { others: f(u.others), mine: f(u.mine), fixed: f(u.fixed), chats: store.bytes(), cache: await session.defaultSession.getCacheSize(), free: d.bavail * d.bsize, days: p.days, room: p.room, all: p.auto >= MAX_FILE }; },
  setStorage: (o) => { setPrefs({ ...(DAYS.includes(o.days) ? { days: o.days } : {}), ...(ROOMS.includes(o.room) ? { room: o.room } : {}) }); node.files.tidy(); },
  freeSpace: async (days, own) => { node.files.clear({ days: DAYS.includes(days) ? days : 0, own: own === true }); await session.defaultSession.clearCache(); store.shrink(); },
  setFileSettings: (o) => setPrefs({ ...(typeof o.auto === 'number' ? { auto: o.auto } : {}), ...(typeof o.online === 'boolean' ? { online: o.online } : {}), ...(typeof o.links === 'boolean' ? { links: o.links } : {}), ...(typeof o.key === 'string' ? { key: o.key.trim() ? lock(o.key.trim()) : '' } : {}) }),
  chooseFolder: async () => { const r = await dialog.showOpenDialog(win, { title: 'Save files to', defaultPath: prefs().dir, properties: ['openDirectory', 'createDirectory'] }); return r.canceled ? showPrefs() : setPrefs({ dir: r.filePaths[0] }); },
  searchGifs: async (q) => {
    const p = prefs(), key = p.key && unlock(p.key), words = String(q ?? '').trim().slice(0, 100); if (!p.online) throw shown('Online search is off.');
    const j = await help.gifs(words); if (j.result === true) return readGifs(j).list;
    if (!key) throw shown(j.error === 'busy' ? 'Too many GIF searches right now. Try again in a minute.' : 'The GIF search is not available right now. Your own GIFs still work.');
    const ask = new URLSearchParams({ ...(words && { q: words }), page: '1', per_page: '24', content_filter: 'medium', format_filter: 'webp,gif' });
    let r; try { r = await web.fetch(`https://api.klipy.com/api/v1/${encodeURIComponent(key)}/gifs/${words ? 'search' : 'trending'}?${ask}`, { credentials: 'omit', signal: AbortSignal.timeout(15000) }); } catch { throw shown('KLIPY could not be reached. Check your internet connection.'); }
    if (r.status === 429) throw shown('Too many GIF searches right now. Try again in a few minutes.');
    if (r.status >= 400 && r.status < 500) throw shown('KLIPY did not accept the search. Check the key in Settings, Files.');
    if (!r.ok) throw shown('KLIPY has a problem. Try again later.'); return readGifs(await r.json().catch(() => null)).list;
  },
  openDm: (pub) => node.dm.open(pub), closeDm: (id) => node.dm.close(id), blockPerson: (pub, on) => node.dm.block(pub, on === true), allowDm: (on) => node.dm.put({ allow: on === true }), people: () => node.people(),
  faStart: () => node.devices.faStart(), faConfirm: (c) => node.devices.faConfirm(c), faOff: (c) => node.devices.faOff(c), faBackups: (c) => node.devices.faBackups(c), answerPc: (c) => node.devices.answer(c),
  lockView: () => node.lock.view(), setLock: (pin, old) => { node.lock.set(pin, old); node.onChange(); }, lockOff: (pin) => { node.lock.off(pin); node.onChange(); }, unlock: (pin) => { node.lock.open(pin); node.onChange(); }, lockNow: () => { secrets.onLock().catch(() => {}); for (const note of held) note.close(); node.lock.close(); node.onChange(); },
  createServer: (name) => node.createServer(name),
  safetyNumber: (pub) => safetyNumber(node.pub, pub),
  setHide: (on) => node.setHide(on === true), setPresence: (mode) => node.setPresence(mode), privacy: () => node.privacy.view(), setPrivacy: (o) => node.privacy.choose(o), trustPerson: (pub, on) => node.privacy.trust(pub, on === true), friendServer: (id) => node.privacy.friendServer(id), acceptAll: () => node.privacy.acceptAll(), letIn: (pub, srv) => node.privacy.letIn(pub, srv), refuseJoin: (pub, srv) => node.privacy.refuse(pub, srv),
  joinVoice: (srv, ch, o) => node.voice.join(srv, ch, o ?? {}), leaveVoice: () => node.voice.leave(), kickVoice: (srv, pub) => node.voice.kick(srv, pub), voiceState: (m, d) => node.voice.state(m, d),
  appSettings: showLook, setAppSettings: setLook, saveBackup, openBackup, restoreBackup: restore, safeFound, useSafe, lastBackup: () => store.get('backup', 0),
  addPc: () => node.devices.newCode(), stopAddPc: () => node.devices.stopCode(), usePc: (code, sure) => { if (node.srv.size && !sure) throw shown('This PC already has an account with servers.'); node.devices.use(code); }, dropPc: () => { node.devices.drop(); node.devices.take = null; changed(); }, removePc: (id) => node.devices.remove(id), namePc: (name) => node.devices.rename(name), leavePc: () => node.devices.leave(),
  sounds: () => sounds.list(), soundData: (id) => sounds.data(id), addSound: (o, bytes) => sounds.add(o ?? {}, bytes), changeSound: (id, o) => sounds.change(id, o ?? {}), dropSound: (id) => sounds.drop(id),
  badge: (n, pic) => setMark(Number(n) || 0, pic),
  markRead: (srv, ch) => { node.markRead(srv, ch); for (const x of [...held]) if (x.at === srv + ch) x.close(); },
  showLicenses: () => { const f = path.join(app.getPath(family ? 'userData' : 'temp'), 'Yapyard licenses.txt'); fs.copyFileSync(path.join(root, 'dist-ui', 'licenses.txt'), f); shell.openPath(f); },
  showData: () => { shell.openPath(app.getPath('userData')); },
  ...(testing ? { testLoad: () => app.getAppMetrics().map((p) => [p.serviceName ?? p.type, Math.round(p.cpu.percentCPUUsage * 10) / 10]), testNotes: () => said, testOpened: () => opened, testMarks: () => mark.said, testWindow: () => ({ shown: win.isVisible(), tray: !!tray }), testHide: (on) => on ? win.hide() : showWin(), testClose: () => win.close(), testSize: (w, h) => { if (!w) win.maximize(); else { win.unmaximize(); win.setContentSize(w, h); } return win.getContentSize(); }, testGoto: () => tell('goto', said.at(-1).srv, said.at(-1).ch), quit: () => { setTimeout(() => app.quit(), 50); } } : {}),
  videoState: (s, c, x) => node.voice.video(s, c, x), watching: (l) => node.voice.watching(l), seenBy: (l) => node.voice.seenBy(l), farSay: (srv, peer, m) => node.bridge.hand(srv, peer, m),
  sources: async () => {
    if (testing && process.env.P2PCHAT_SOURCES) return JSON.parse(process.env.P2PCHAT_SOURCES); // made-up screens, so a test never captures the real ones
    if (WAYLAND) return [{ id: 'portal', portal: true, black: '', screen: true, name: 'What you chose', pic: '', icon: '' }];
    if (family) await noFrame();
    const l = await desktopCapturer.getSources({ types: ['screen', 'window'], thumbnailSize: { width: 400, height: 225 }, fetchWindowIcons: true }), own = win.getMediaSourceId(), screens = l.filter((x) => x.id.startsWith('screen')), films = new Map((await windows()).map((w) => [w.id, service(w.title, w.kind)]));
    return l.filter((x) => x.id !== own && x.name !== 'NVIDIA GeForce Overlay' && (x.id.startsWith('screen') || !x.thumbnail.isEmpty())).map((x) => { const n = screens.indexOf(x); const black = n < 0 ? films.get(Number(x.id.split(':')[1])) ?? '' : ''; return { id: x.id, black, screen: n >= 0, name: n < 0 ? x.name : screens.length > 1 ? `Screen ${n + 1}` : 'Whole screen', pic: black || x.thumbnail.isEmpty() ? '' : 'data:image/jpeg;base64,' + x.thumbnail.toJPEG(82).toString('base64'), icon: n < 0 && x.appIcon && !x.appIcon.isEmpty() ? x.appIcon.resize({ width: 32 }).toDataURL() : '' }; });
  },
  /** A very small fresh picture of one screen or window. */
  glance: async (id) => { if (typeof id !== 'string' || !/^(screen|window):/.test(id)) return null; const x = (await desktopCapturer.getSources({ types: [id.split(':')[0]], thumbnailSize: { width: 64, height: 36 } })).find((y) => y.id === id); return !x || x.thumbnail.isEmpty() ? null : x.thumbnail.toBitmap(); },
  /** Which streaming service makes the shared picture black and the sound silent. Changes come as 'protect'. Without an id it stops looking. */
  protect: (id) => {
    const [kind, n] = typeof id === 'string' ? id.split(':') : []; if (kind === 'window') return watchShare(() => ({ win: Number(n) }), (s) => tell('protect', s)); if (kind !== 'screen') return watchShare(null);
    let shown = ''; desktopCapturer.getSources({ types: ['screen'], thumbnailSize: { width: 0, height: 0 } }).then((l) => { shown = l.find((x) => x.id === id)?.display_id ?? ''; }, () => {});
    // Until it is known which screen it is, a service on any screen counts.
    return watchShare(() => { const d = shown && screen.getAllDisplays().find((x) => String(x.id) === shown); if (!d) return { screen: null }; const r = screen.dipToScreenRect(null, d.bounds); return { screen: [r.x, r.y, r.x + r.width, r.y + r.height] }; }, (s) => tell('protect', s));
  },
  pickSource: (id, sound) => { source = typeof id === 'string' && /^(screen|window):|^portal$/.test(id) ? { id, sound: !!sound } : null; },
  /** Linux: the sound of all other programs, as a source with a name of its own. */
  shareSound: (on) => LINUX && shareSound(on === true, (pid) => pid === process.pid || app.getAppMetrics().some((m) => m.pid === pid)),
  relay: () => ({ off: !relayOn, ice: help.pass?.ice ?? [], why: help.why, call: !!node.voice.me }),
  relayNow: () => help.renew(true),
  netCheck: () => netLook(router), fixFirewall: () => fixFirewall(),
  openPort: async (port) => { const r = await router.let(port); return r && { ip: r.ip, port: r.port }; }, closePort: (port) => router.shut(port),
  watchAudio: (on) => watchAudio(on === true, (s) => tell('audio', s)),
  talkKey: (vk) => watchKey(vk, (down) => tell('key', down)),
  readDiscord: async (link) => {
    const code = templateCode(link); if (!code) throw shown('This is not a Discord template link. It looks like https://discord.new/ followed by letters.');
    let r; try { r = await web.fetch(`https://discord.com/api/v10/guilds/templates/${code}`, { credentials: 'omit', signal: AbortSignal.timeout(15000) }); } catch { throw shown('Discord could not be reached. Check your internet connection and try again.'); }
    if (r.status === 404) throw shown('Discord does not know this template. Check the link, or make a new one.');
    if (r.status === 429) throw shown('Discord asks to wait a moment. Try again in a minute.');
    template = r.ok ? readTemplate(await r.json()) : null; if (!template) throw shown('Discord did not send the template. Try again later.');
    return template;
  },
  importDiscord: ({ name, channels, roles }) => node.createServer(name, { everyone: roles ? template.everyone : null, roles: roles ? template.roles : [], channels: template.channels.filter((c) => channels.includes(c.key)) }),
  oldState: () => ({ ...past.state, srv: past.srv }), oldConnect: (token) => past.connect(token), oldStop: () => past.stop(),
  oldForget: () => { if (!past.busy) past.forget(); }, oldDone: () => { if (!past.busy) past.state = { st: 'idle' }; },
  oldChannels: async (srv, id) => {
    if (past.busy) throw shown('Messages are being brought over right now.'); const r = await past.channels(id);
    return { ...r, channels: r.channels.map((c) => { const x = node.sameChannel(srv, c); return { ...c, to: x?.name ?? '', open: !!x && x.see === null }; }) };
  },
  oldStart: (srv, o) => {
    const s = node.need(srv); node.mustOwn(s); if (past.busy) throw shown('Messages are being brought over right now.');
    past.start({ ids: Array.isArray(o?.ids) ? o.ids : [], days: o?.days, files: o?.files }, {
      channel: (c) => node.sameChannel(srv, c)?.id ?? node.saveChannel(srv, { name: c.name, kind: 'text', cat: c.cat, topic: '', see: c.hidden ? [] : null, talk: null }),
      has: (ch) => node.oldTimes(srv, ch), bare: (ch) => node.oldBare(srv, ch), picture: linkPic, drop: (key) => node.files.unstage(key), file: (bytes, name) => node.files.stage({ bytes, name }), save: (ch, l) => node.saveOld(srv, ch, l),
    }); past.srv = srv;
  },
  copySecret: (text) => secrets.copy(text),
  copy: (text) => clipboard.writeText(String(text)),
  reportText: (o) => report(o),
  /** Opens the person's own email program with the report, or copies it. The app itself sends nothing. */
  sendReport: (o, how) => { const t = report(o), put = (x) => { if (testing) opened.push(x); else clipboard.writeText(x); }; if (how === 'copy') { put(`To: ${MAIL}\n\n${t}`); return { whole: true }; } const m = mailLink(t); if (!m.whole) put(t); if (testing) opened.push(m.url); else shell.openExternal(m.url).catch(() => {}); return { whole: m.whole }; },
  open: (url) => { if (!/^https?:\/\//i.test(url)) return; if (testing) opened.push(url); else shell.openExternal(url); },
  secondCopy: () => {
    const args = (app.isPackaged ? [] : [root]).concat('--profile=Test-friend');
    spawn(SELF, args, { detached: true, stdio: 'ignore' }).unref();
  },
};

const PLAYER = 'https://www.youtube-nocookie.com/embed/';
function createWindow() {
  const b = store.get('window', { width: 1280, height: 800 });
  win = new BrowserWindow({
    width: b.width, height: b.height, minWidth: 820, minHeight: 520, backgroundColor: '#111214', show: false, title: 'Yapyard',
    titleBarStyle: 'hidden', titleBarOverlay: { color: '#111214', symbolColor: '#a1a4ad', height: 32 },
    webPreferences: { preload: path.join(here, 'preload.cjs'), contextIsolation: true, sandbox: true, devTools: testing || !app.isPackaged, nodeIntegration: false, spellcheck: false, backgroundThrottling: false },
  });
  if (!LINUX && look().privateScreen) win.setContentProtection(true);
  if (b.max) win.maximize();
  win.once('ready-to-show', () => { if (testing && process.env.P2PCHAT_UNSEEN) return; if (!process.argv.includes('--hidden') || !look().tray || !look().quietly) win.show(); });
  win.webContents.on('did-finish-load', zoom);
  win.webContents.setWindowOpenHandler(({ url }) => { CALLS.open(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e) => e.preventDefault());
  win.webContents.on('will-frame-navigate', (e) => { if (!e.isMainFrame && !e.url.startsWith(PLAYER)) e.preventDefault(); });
  for (const e of ['query-session-end', 'session-end']) win.on(e, () => { quitting = true; });
  for (const e of ['show', 'restore', 'focus', 'minimize', 'hide', 'blur']) win.on(e, () => setTimeout(paintMark, 300).unref());
  win.on('close', (e) => {
    if (!quitting && look().tray && tray) {
      e.preventDefault(); if (LINUX) return void hasTray().then((x) => { if (x) win.hide(); else win.minimize(); }); win.hide(); if (store.get('told', false)) return; store.set('told', true);
      return notify({ title: 'Yapyard is still running', body: 'Friends can still reach you. To close it, right-click its icon next to the clock. You can change this in Settings, General.', silent: true });
    } const max = win.isMaximized(), r = win.getNormalBounds(); store.set('window', { width: r.width, height: r.height, max }); });
  win.webContents.on('context-menu', (_e, p) => {
    const t = [];
    if (p.isEditable) t.push({ role: 'cut' }, { role: 'copy' }, { role: 'paste' }); else if (p.selectionText) t.push({ role: 'copy' });
    if (t.length) Menu.buildFromTemplate(t).popup();
  });
  const front = () => tell('front', win.isVisible() && !win.isMinimized()); for (const e of ['minimize', 'restore', 'hide', 'show']) win.on(e, front);
  win.loadFile(path.join(root, 'dist-ui', 'index.html'));
}

app.on('second-instance', (_e, args) => {
  if (!win) return;
  showWin();
  const l = findLink(args); if (l) uiReady ? tell('link', l) : (waitingLink = l);
});

app.whenReady().then(async () => {
  Menu.setApplicationMenu(null);
  // What the window may use: microphone, camera, speakers, a screen the person picked, and the full screen. Nothing else.
  // The YouTube player inside a message may only use the full screen.
  const may = (w, p, d) => w === win?.webContents && (p === 'fullscreen' || (d?.isMainFrame !== false && ['media', 'speaker-selection', 'display-capture'].includes(p)));
  session.defaultSession.setPermissionRequestHandler((w, p, cb, d) => cb(may(w, p, d)));
  session.defaultSession.setPermissionCheckHandler((w, p, _o, d) => may(w, p, d));
  // YouTube wants to know which app shows its player. A page from the disk has no address, so the app names its maker's website.
  session.defaultSession.webRequest.onBeforeSendHeaders({ urls: [PLAYER + '*'] }, (d, cb) => cb({ requestHeaders: { ...d.requestHeaders, Referer: 'https://tidysweepsoftware.com/' } }));
  // Only what was picked in the app's own list is captured, once. The sound is everything this PC plays, without Yapyard itself, so friends never hear themselves.
  session.defaultSession.setDisplayMediaRequestHandler(async (req, cb) => {
    const pick = source; source = null; if (!pick || req.frame !== win?.webContents.mainFrame) return cb({});
    if (family) await noFrame();
    const s = (await desktopCapturer.getSources({ types: ['screen', 'window'], thumbnailSize: { width: 0, height: 0 } }).catch(() => [])).find((x) => x.id === pick.id || pick.id === 'portal');
    cb(s ? { video: s, ...(pick.sound && req.audioRequested ? { audio: 'loopbackWithoutChrome' } : {}) } : {});
  });
  const dir = app.getPath('userData'); fs.mkdirSync(dir, { recursive: true });
  finishRestore(dir);
  // Locked chats open only with their key from the key store. When that is not possible now, nothing starts over them.
  try { store = new Store(path.join(dir, 'chat.db'), { key: await loadDbKey(chatKeyIo(dir), accountVault) }); } catch (e) {
    console.error(e);
    dialog.showErrorBox('Yapyard cannot open your chats', e instanceof LockedStore ? 'The chats on this PC are locked, and the key for them is missing. Keep your files, and restore your password-protected backup in a fresh profile.' : LINUX ? 'Unlock your original desktop keyring and reopen Yapyard in the same Linux session. Keep your files.' : 'Windows could not open the key of your chats. Sign in to Windows as the same user and reopen Yapyard. Keep your files.');
    return app.exit(1);
  }
  sounds = new Sounds(store, path.join(dir, 'sounds'));
  notes = new Notes({ prefs: () => node?.presence === 'dnd' ? { ...look(), notify: false } : look(), away: () => !win?.isFocused() || !!node?.lock.shut, show: (n) => notify(node?.lock.shut || look().privateScreen ? { ...n, title: 'Yapyard', body: 'New messages' } : n) }); // locked: no names, no text
  let key;
  try { key = await identity(dir); } catch (e) {
    console.error(e);
    dialog.showErrorBox('Yapyard cannot open your account', LINUX ? 'Unlock your original desktop keyring and reopen Yapyard in the same Linux session. Keep your files. If the keyring is lost, restore your password-protected backup in a fresh profile.' : 'The account file on this PC could not be read. This happens when it was copied from another PC or another user.\n\nYour chats were not changed. The file is:\n' + path.join(dir, 'account.key'));
    store.close(); return app.exit(1);
  }
  await lockChats(dir);
  // Others ignore a connection id they saw leave for up to a minute. A reloaded window gets a new id, so coming back is quick.
  let sendings = 0; const sending = new Map();
  const left = new Set();
  const fresh = () => { left.clear(); uiReady = false; watchKey(0); watchShare(null); watchAudio(false); if (LINUX) shareSound(false); if (win && !win.isDestroyed()) win.webContents.reload(); };
  const net = { join: (o) => left.has(o.srv) ? setTimeout(fresh, 300) : tell('net', { k: 'join', ...o }), leave: (srv) => { left.add(srv); tell('net', { k: 'leave', srv }); }, far: (srv, peer, m) => tell('net', { k: 'far', srv, peer, m }), post: (tag, data) => tell('net', { k: 'post', tag, data }), listen: (tags) => tell('net', { k: 'listen', tags }), send: (srv, peer, m) => tell('net', { k: 'send', srv, peer, m }),
    data: (srv, peer, r, data) => new Promise((done) => { const id = ++sendings; sending.set(id, done); tell('net', { k: 'data', srv, peer, r, data, id }); }) };
  // Tests choose how a copy connects; a real install asks the person first (privacy.jsx).
  if (testing && ['hidden', 'direct'].includes(process.env.P2PCHAT_MODE) && !store.get('privacy', {}).mode) store.set('privacy', { ...store.get('privacy', {}), mode: process.env.P2PCHAT_MODE });
  node = new Node({ store, net, onChange: changed, onNews: (srv, name, l) => { notes.add(srv, name, l); const p = look(); if (node.presence !== 'dnd' && l.some((m) => m.dm) && p.sound && p.ping && !p.mute.includes(srv)) tell('chime', srv); }, identity: key, files: { dir: path.join(dir, 'files'), saveDir: () => prefs().dir, auto: () => prefs().auto, days: () => prefs().days, room: () => prefs().room * 2 ** 30 },
    devices: { name: testing ? profile || 'Test PC' : os.hostname(), copy: () => pack(everything()), adopt: async (b, pc) => moveIn(await unpack(b), pc), wipe: moveOut, added: (name) => notify(node.lock.shut || look().privateScreen || !look().text ? { title: 'Yapyard', body: 'Review My devices in Settings.' } : { title: 'A new PC uses your account', body: `${name} now has your servers and chats. Not yours? Remove it in Settings, My devices.` }) } });
  protocol.handle('yapfile', (req) => serve(node.files, req));

  const mine = (e) => e.sender === win?.webContents;
  ipcMain.handle('call', async (e, name, args) => {
    if (!mine(e) || !Object.hasOwn(CALLS, name) || !Array.isArray(args)) return { error: 'Not allowed.' };
    try { return { ok: await CALLS[name](...args) }; } catch (err) { if (!err.shown) console.error(err); return { error: err.shown ? err.message : 'Something went wrong. Please try again.' }; }
  });
  // Only the preload script can call this, and it takes the path from a file the person picked, dropped or pasted.
  ipcMain.handle('stage', async (e, o) => { if (!mine(e)) return { error: 'Not allowed.' }; try { return { ok: await node.files.stage(o) }; } catch (err) { if (!err.shown) console.error(err); return { error: err.shown ? err.message : 'This file could not be read.' }; } });
  // The window asks for proof signatures for its connections. It can never get a chat event signed this way.
  ipcMain.handle('sign', (e, bytes) => { const buf = Buffer.from(bytes); if (!mine(e) || buf.toString('utf8').startsWith(TAG.trim())) throw new Error('refused'); return node.sign(buf); });
  ipcMain.handle('ready', (e) => {
    if (!mine(e)) return null;
    node.voice.me = null; node.voice.why = ''; watchKey(0);
    for (const s of node.srv.values()) s.peers.clear();
    node.files.allLeft(); for (const done of sending.values()) done(); sending.clear();
    uiReady = true; setTimeout(() => node.start(), 0);
    const link = waitingLink; waitingLink = null;
    const [x, y] = node.pub.split('.');
    return { uid: userIdOf(node.pub), jwk: { kty: 'EC', crv: 'P-256', x, y }, link, call: lastCall() };
  });
  ipcMain.on('net', (e, m) => {
    if (!mine(e)) return;
    if (m.k === 'box') node.privacy.letter(m.tag, m.data); else if (m.k === 'join') node.peerJoin(m.srv, m.peer, m.uid); else if (m.k === 'leave') node.peerLeave(m.srv, m.peer); else if (m.k === 'msg') node.receive(m.srv, m.peer, m.m); else if (m.k === 'data') node.data(m.srv, m.peer, m.r, m.data); else if (m.k === 'sent') { sending.get(m.id)?.(); sending.delete(m.id); }
  });
  // Nobody wants an open microphone on a PC that just woke up.
  powerMonitor.on('suspend', () => { node.voice.leave(); tell('hangup'); }); powerMonitor.on('resume', () => { secrets.onResume().catch(() => {}); fresh(); });
  // Tests bring their own server and key. The normal app trusts only the built-in key.
  updater = new Updater({ version: app.getVersion(), dir: path.join(dir, 'update'), exe: SELF, linux: LINUX, mode: () => look().updates, fetch: (...a) => web.fetch(...a), onChange: changed, quit: () => { keepCall(); quitting = true; app.quit(); }, ...(testing && process.env.P2PCHAT_UPDATE ? JSON.parse(process.env.P2PCHAT_UPDATE) : {}) });
  // The pass is worth nothing after two days, and is locked for the Windows user like every other secret.
  help = new Help({ fetch: (...a) => web.fetch(...a), load: () => { try { return JSON.parse(unlock(store.get('pass', ''))); } catch { return null; } }, save: (p) => store.set('pass', lock(JSON.stringify(p))), ...(testing && process.env.P2PCHAT_HELP ? JSON.parse(process.env.P2PCHAT_HELP) : {}) });
  if (relayOn) help.start();
  const usual = path.join(LINUX ? share() : process.env.LOCALAPPDATA, 'TidySweep Software', 'Yapyard account' + tail);
  safety = new Safety({ keyring, protectedKey: () => protectedKey, dir: testing ? path.join(base, 'Safety') : safeHome ? safeHome + tail : usual, also: !testing && safeHome && !trial ? usual : null, about: aboutMe, parts: safeParts, on: () => look().safe }); safety.start(testing ? 1000 : undefined);
  createWindow(); setTray(); keepBoot(); if (LINUX && !testing) { if (process.argv.includes('--hidden')) setTimeout(async () => { if (!win.isDestroyed() && !win.isVisible() && !await hasTray()) { win.showInactive(); win.minimize(); } }, 20_000); if (app.isPackaged && !profile) try { settle({ icon: iconFile }); } catch (e) { console.error('menu', e.message); } } if (!testing && app.isPackaged && !SHOP) updater.start();
});
app.on('before-quit', () => { quitting = true; secrets.onLock().catch(() => {}); });
// Paths in the router are closed before the app ends.
app.on('will-quit', (e) => { if (router.open.size) { e.preventDefault(); router.shutAll().finally(() => app.quit()); } });
app.on('window-all-closed', () => { node?.stop(); store?.close(); app.quit(); });
