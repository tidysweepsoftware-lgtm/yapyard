// Everything that Linux does differently from Windows. On Windows none of this runs.
import { execFile, spawn } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';

export const LINUX = process.platform === 'linux';
/** Under Wayland an app cannot see other windows. The desktop itself asks the person what to share. The same question decides in Chromium. */
export const WAYLAND = LINUX && /^wayland/.test(process.env.XDG_SESSION_TYPE ?? '') && !!process.env.WAYLAND_DISPLAY;
/** The file the person starts. An AppImage runs from a folder that is gone after it ends, so its own path counts. */
export const SELF = (LINUX && process.env.APPIMAGE) || process.execPath;
const home = os.homedir(), conf = () => process.env.XDG_CONFIG_HOME || path.join(home, '.config');
export const share = () => process.env.XDG_DATA_HOME || path.join(home, '.local', 'share');

/** One word of an Exec line, see the Desktop Entry Specification. */
export const quote = (s) => `"${String(s).replace(/[\\"`$]/g, '\\$&').replace(/\\/g, '\\\\').replace(/%/g, '%%')}"`;
const entry = (l) => '[Desktop Entry]\n' + Object.entries(l).map(([k, v]) => `${k}=${v}\n`).join('');

/** Starting together with the desktop. */
export class Autostart {
  constructor({ name = 'yapyard', dir = path.join(conf(), 'autostart'), exe = SELF } = {}) { this.file = path.join(dir, name + '.desktop'); this.exe = exe; }
  text() { try { return fs.readFileSync(this.file, 'utf8'); } catch { return ''; } }
  /** Desktops switch an entry off by writing into it. */
  on() { const t = this.text(); return !!t && !/^Hidden=true|^X-GNOME-Autostart-enabled=false/m.test(t) && t.includes(`Exec=${quote(this.exe)} `); }
  set(on) { if (!on) return fs.rmSync(this.file, { force: true }); fs.mkdirSync(path.dirname(this.file), { recursive: true }); fs.writeFileSync(this.file, entry({ Type: 'Application', Name: 'Yapyard', Exec: quote(this.exe) + ' --hidden', Icon: 'yapyard', Terminal: 'false', 'X-GNOME-Autostart-enabled': 'true' })); }
}

/** An AppImage is only a file. This puts it into the menu of the desktop, gives the window its icon, and lets invite links open it. Packages bring all this with them. */
export function settle({ icon, exe = process.env.APPIMAGE, dir = share(), run = (c, a) => execFile(c, a, () => {}) } = {}) {
  if (!exe) return false; const apps = path.join(dir, 'applications'), file = path.join(apps, 'yapyard.desktop'), pic = path.join(dir, 'icons', 'hicolor', '256x256', 'apps', 'yapyard.png');
  const text = entry({ Type: 'Application', Name: 'Yapyard', Comment: 'Private chat between friends', Exec: quote(exe) + ' %U', TryExec: exe, Icon: 'yapyard', Terminal: 'false', Categories: 'Network;InstantMessaging;Chat;', MimeType: 'x-scheme-handler/yapyard;x-scheme-handler/p2pchat;', StartupWMClass: 'yapyard', StartupNotify: 'true', 'X-Yapyard': 'made by the app' });
  let was = ''; try { was = fs.readFileSync(file, 'utf8'); } catch {}
  if (was === text && fs.existsSync(pic)) return false; if (was && !was.includes('X-Yapyard=')) return false; // somebody, or a tool like Gear Lever, made their own
  fs.mkdirSync(apps, { recursive: true }); fs.mkdirSync(path.dirname(pic), { recursive: true }); fs.copyFileSync(icon, pic); fs.writeFileSync(file, text);
  run('update-desktop-database', [apps]); for (const s of ['yapyard', 'p2pchat']) run('xdg-mime', ['default', 'yapyard.desktop', 'x-scheme-handler/' + s]); return true;
}

/** What an AppImage put into the environment must not reach the next program. */
export function clean(env = process.env) {
  const e = { ...env }, dir = env.APPDIR; for (const k of ['APPDIR', 'APPIMAGE', 'ARGV0', 'OWD', 'APPIMAGE_UUID']) delete e[k]; if (!dir) return e;
  for (const k of ['PATH', 'LD_LIBRARY_PATH', 'XDG_DATA_DIRS', 'GSETTINGS_SCHEMA_DIR']) if (e[k]) { e[k] = e[k].split(':').filter((x) => x && !x.startsWith(dir)).join(':'); if (!e[k]) delete e[k]; } return e;
}
/** Opens the app again once this one has ended. */
export const reopen = (args = [], exe = SELF) => spawn('/bin/sh', ['-c', 'n=0; while kill -0 "$0" 2>/dev/null && [ $n -lt 300 ]; do sleep 0.1; n=$((n+1)); done; exec "$@"', String(process.pid), exe, ...args], { detached: true, stdio: 'ignore', cwd: home, env: clean() }).unref();

/** Some desktops, like GNOME without an extension, have no place for small icons. A hidden window could then not be found again. */
export const hasTray = () => new Promise((done) => execFile('busctl', ['--user', 'get-property', 'org.kde.StatusNotifierWatcher', '/StatusNotifierWatcher', 'org.kde.StatusNotifierWatcher', 'IsStatusNotifierHostRegistered'], { timeout: 4000, env: clean() }, (e, out) => {
  if (!e) return done(/true/.test(out)); if (e.code !== 'ENOENT') return done(false);
  execFile('gdbus', ['call', '--session', '-d', 'org.kde.StatusNotifierWatcher', '-o', '/StatusNotifierWatcher', '-m', 'org.freedesktop.DBus.Properties.Get', 'org.kde.StatusNotifierWatcher', 'IsStatusNotifierHostRegistered'], { timeout: 4000, env: clean() }, (e2, o) => done(!e2 && /true/.test(o)));
}));

/** "Bazzite 43, KDE, wayland", for a report that the person reads first. */
export function about(read = () => fs.readFileSync('/etc/os-release', 'utf8'), env = process.env) {
  let name = 'Linux'; try { name = /^PRETTY_NAME="?([^"\n]+)"?$/m.exec(read())?.[1] ?? name; } catch {} return [name, env.XDG_CURRENT_DESKTOP, env.XDG_SESSION_TYPE].filter(Boolean).join(', ');
}
