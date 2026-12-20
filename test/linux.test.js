import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path';
import { Autostart, about, clean, quote, settle } from '../src/main/linux.js';
import { Lists, wires } from '../src/main/linuxsound.js';
const tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'yap-linux-'));
test('starting with the desktop, also when the desktop switched it off', () => {
  const a = new Autostart({ dir: path.join(tmp(), 'autostart'), exe: '/home/x/My Apps/Yapyard.AppImage' }); assert.equal(a.on(), false); a.set(true); assert.equal(a.on(), true); assert.match(a.text(), /Exec="\/home\/x\/My Apps\/Yapyard\.AppImage" --hidden\n/);
  fs.writeFileSync(a.file, a.text().replace('enabled=true', 'enabled=false')); assert.equal(a.on(), false); a.set(true); a.exe = '/moved'; assert.equal(a.on(), false); a.set(false); a.set(false); assert.equal(a.text(), '');
});
test('names with strange characters cannot run anything', () => assert.equal(quote('/a/$(x) "b" 100%'), '"/a/\\\\$(x) \\\\"b\\\\" 100%%"'));
test('the menu entry: made once, follows the file, leaves one made by others alone', () => {
  const dir = tmp(), icon = path.join(dir, 'i.png'), said = [], o = { icon, dir, run: (...x) => said.push(x) }; fs.writeFileSync(icon, 'x'); const f = path.join(dir, 'applications', 'yapyard.desktop');
  assert.equal(settle({ ...o, exe: '' }), false); assert.equal(settle({ ...o, exe: '/a/Y.AppImage' }), true); assert.match(fs.readFileSync(f, 'utf8'), /Exec="\/a\/Y\.AppImage" %U\n[^]*x-scheme-handler\/yapyard;/); assert.equal(said.length, 3);
  assert.equal(settle({ ...o, exe: '/a/Y.AppImage' }), false); assert.equal(settle({ ...o, exe: '/b/Y.AppImage' }), true); fs.writeFileSync(f, '[Desktop Entry]\nName=Yapyard\n'); assert.equal(settle({ ...o, exe: '/c/Y.AppImage' }), false);
});
test('nothing of the AppImage reaches other programs', () => assert.deepEqual(clean({ APPDIR: '/tmp/.mount_Y', APPIMAGE: '/a', PATH: '/tmp/.mount_Y:/usr/bin', LD_LIBRARY_PATH: '/tmp/.mount_Y/usr/lib', HOME: '/h' }), { PATH: '/usr/bin', HOME: '/h' }));
test('the name of the system for a report', () => { assert.equal(about(() => 'NAME=x\nPRETTY_NAME="Bazzite 43"\n', { XDG_CURRENT_DESKTOP: 'KDE', XDG_SESSION_TYPE: 'wayland' }), 'Bazzite 43, KDE, wayland'); assert.equal(about(() => { throw 0; }, {}), 'Linux'); });
const N = (id, p) => [id, { id, type: 'PipeWire:Interface:Node', info: { props: p } }], P = (id, node, direction, ch, x) => [id, { id, type: 'PipeWire:Interface:Port', info: { direction, props: { 'node.id': node, 'audio.channel': ch, ...x } } }], out = 'Stream/Output/Audio';
test('the sound of every other program is led over once, never the own one', () => {
  const all = new Map([N(1, { 'node.name': 'yapyard-share-in', 'media.class': 'Stream/Input/Audio' }), P(10, 1, 'input', 'FL'), P(11, 1, 'input', 'FR'), N(2, { 'media.class': out, 'application.process.id': 50 }), P(20, 2, 'output', 'FL'), P(21, 2, 'output', 'FR'), N(3, { 'media.class': out, 'application.process.id': '99' }), P(30, 3, 'output', 'FL'),
    N(4, { 'media.class': out, 'client.id': 5 }), P(40, 4, 'output', 'MONO'), [5, { id: 5, type: 'PipeWire:Interface:Client', info: { props: { 'pipewire.sec.pid': 60 } } }], N(6, { 'media.class': out, 'application.process.binary': 'yapyard' }), P(60, 6, 'output', 'FL'), N(7, { 'media.class': 'Audio/Sink' }), P(70, 7, 'output', 'FL')]);
  assert.deepEqual(wires(all, (p) => p === 99), [[20, 10], [21, 11], [40, 10], [40, 11]]);
  all.set(80, { id: 80, type: 'PipeWire:Interface:Link', info: { 'output-port-id': 20, 'input-port-id': 10 } }); assert.deepEqual(wires(all, (p) => p === 99 || p === 60), [[21, 11]]); all.delete(1); assert.deepEqual(wires(all, () => false), []);
});
test('lists that arrive in pieces', () => { const got = [], l = new Lists((x) => got.push(x)), t = '[\n  { "id": 1, "a": [ ] }\n]\n[\n  { "id": 2 }\n]\n'; for (const c of t) l.push(c); assert.deepEqual(got.map((x) => x[0].id), [1, 2]); });
test('only what the app needs is packed for Linux, and never a key', () => {
  const b = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url), 'utf8')).build; assert.deepEqual(b.linux.files.filter((x) => x[0] !== '!').sort(), b.files.filter((x) => x[0] !== '!').sort()); assert.ok(!JSON.stringify(b).includes('.key"'));
});
