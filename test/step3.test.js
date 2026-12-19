// Files: sending, getting, going on after a break, bad data, permissions, tidying up, photos and GIFs.
import { after, test } from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { World, wait } from './world.js';
import { cleanPhoto, fileName, pieces, readEntries, readGifs, sniff } from '../src/core/filekit.js';

const MB = 2 ** 20, tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'p2pfiles-')), worlds = [];
after(async () => { for (const w of worlds) for (const p of w.people) { p.on = false; p.node.stop(); } await wait(60); for (const w of worlds) for (const p of w.people) { p.node.stop(); p.store.close(); } fs.rmSync(tmp, { recursive: true, force: true, maxRetries: 5 }); });
let n = 0;
const until = async (fn, what, ms = 8000) => { for (const end = Date.now() + ms; Date.now() < end; await wait(15)) if (await fn()) return; throw new Error('waited for: ' + what); };
const make = (size, head = '') => { const b = crypto.randomBytes(size); b.write(head, 0, 'latin1'); return b; };
const GIF = 'GIF89a', disk = (b, name = 'run.bin') => { const p = path.join(tmp, ++n + name); fs.writeFileSync(p, b); return p; };
/** Some people in one server. Each has an app folder and a folder of their own. */
async function party(names, auto = 0) {
  const w = new World(); worlds.push(w); const ps = names.map((name) => { const dir = path.join(tmp, ++n + name); const own = path.join(dir, 'own'); fs.mkdirSync(own, { recursive: true }); const me = w.person(name, { files: { dir: path.join(dir, 'app'), saveDir: () => own, auto: () => me?.auto ?? auto } }); me.own = own; me.app = path.join(dir, 'app'); return me; });
  const id = ps[0].node.createServer('Files'), ch = ps[0].node.view(id).server.channel.id;
  for (const p of ps.slice(1)) { p.node.join(ps[0].node.invite(id, 1)); await until(() => p.node.view(id).server?.members.length && !p.node.view(id).server.pending, 'joining'); }
  await until(() => ps.every((p) => p.node.view(id).server.members.length === ps.length), 'everyone');
  return { w, ps, id, ch };
}
const last = (p, id, ch) => p.node.view(id, ch).server.messages.at(-1);
const send = async (p, id, ch, file, x = '') => { const s = await p.node.files.stage(typeof file === 'string' ? { file } : file); p.node.say(id, ch, x, [{ key: s.key }]); return last(p, id, ch).id; };
const gets = (p, id, ch, m) => until(() => last(p, id, ch)?.id === m, 'the message');

test('a file arrives whole in the own folder, with the Windows mark', async () => {
  const { ps: [a, b], id, ch } = await party(['a', 'b']), data = make(3 * MB + 77), m = await send(a, id, ch, disk(data, 'plan.zip'), 'here you go');
  await gets(b, id, ch, m); const f = last(b, id, ch).f[0]; assert.equal(f.st, 'none'); assert.equal(f.s, data.length); assert.match(f.n, /plan\.zip$/); assert.equal(last(b, id, ch).x, 'here you go');
  b.node.files.get(id, m, 0, true); await until(() => last(b, id, ch).f[0].st === 'here', 'the file');
  const got = path.join(b.own, f.n); assert.ok(fs.readFileSync(got).equals(data)); assert.equal(last(b, id, ch).f[0].saved, true); assert.deepEqual(fs.readdirSync(b.own), [f.n]);
  if (process.platform === 'win32') assert.match(fs.readFileSync(got + ':Zone.Identifier', 'utf8'), /ZoneId=3/);
  assert.equal(b.node.search(id, 'plan.zip').total, 1);
});
test('small files come by themselves and can be passed on when the sender is gone', async () => {
  const { w, ps: [a, b, c], id, ch } = await party(['a', 'b', 'c'], 25 * MB); c.auto = 0;
  const data = make(2 * MB, GIF), m = await send(a, id, ch, { bytes: data, name: 'wave.gif' });
  await until(() => last(b, id, ch)?.f[0]?.st === 'here', 'by itself'); assert.equal(last(c, id, ch).f[0].st, 'none');
  w.off(a); c.node.files.get(id, m, 0); await until(() => last(c, id, ch).f[0].st === 'here', 'from b'); assert.equal(c.node.files.source('m', id, m, 0).type, 'image/gif');
});
test('an empty file works', async () => {
  const { ps: [a, b], id, ch } = await party(['a', 'b']), m = await send(a, id, ch, disk(Buffer.alloc(0), 'empty.txt')); await gets(b, id, ch, m);
  b.node.files.get(id, m, 0, true); await until(() => last(b, id, ch).f[0].st === 'here', 'the empty file'); assert.equal(fs.statSync(path.join(b.own, last(b, id, ch).f[0].n)).size, 0);
});
test('a break keeps what arrived, also after closing the app', async () => {
  const { w, ps: [a, b], id, ch } = await party(['a', 'b']), data = make(40 * MB), m = await send(a, id, ch, disk(data)); await gets(b, id, ch, m); w.slow = 8;
  b.node.files.get(id, m, 0, true); await until(() => last(b, id, ch).f[0].part > 0.3, 'a third'); w.off(b); const part = last(b, id, ch).f[0].part; assert.equal(last(b, id, ch).f[0].st, 'wait');
  b.node.stop(); await wait(100);
  const { Node } = await import('../src/core/node.js'), old = b.node; let net = old.net; b.node = new Node({ store: b.store, net, identity: old.jwk, files: { dir: b.app, saveDir: () => b.own, auto: () => 0 } });
  const before = w.pieces; w.back(b); await until(() => last(b, id, ch).f[0].st === 'here', 'the rest', 20000);
  assert.ok(fs.readFileSync(path.join(b.own, last(b, id, ch).f[0].n)).equals(data)); assert.ok(w.pieces - before < 40 * (1 - part) + 8, `asked again for ${w.pieces - before} of 40`); assert.equal(fs.readdirSync(b.own).length, 1);
});
test('several people share the work, and one who sends rubbish is left out', async () => {
  const { w, ps: [a, b, c], id, ch } = await party(['a', 'b', 'c']), data = make(24 * MB), m = await send(a, id, ch, disk(data)); await gets(b, id, ch, m); await gets(c, id, ch, m);
  b.node.files.get(id, m, 0, true); await until(() => last(b, id, ch).f[0].st === 'here', 'b has it');
  let bad = 0; w.spoil = (from, x) => { if (from === b && x.length === MB) { x[5] ^= 1; bad++; } return x; };
  c.node.files.get(id, m, 0, true); await until(() => last(c, id, ch).f[0].st === 'here', 'c has it'); assert.ok(bad > 0 && bad <= 8, 'bad pieces: ' + bad); assert.ok(fs.readFileSync(path.join(c.own, last(c, id, ch).f[0].n)).equals(data));
});
test('a changed or moved original is never handed out', async () => {
  const { ps: [a, b], id, ch } = await party(['a', 'b']), file = disk(Buffer.alloc(0)); fs.writeFileSync(file, make(101 * MB)); const m = await send(a, id, ch, file); await gets(b, id, ch, m);
  assert.equal(fs.readdirSync(a.app).length, 0, 'big files are not copied'); const fh = fs.openSync(file, 'r+'); fs.writeSync(fh, Buffer.from('changed'), 0, 7, 0); fs.closeSync(fh);
  b.node.files.get(id, m, 0, true); await until(() => last(a, id, ch).f[0].st === 'none', 'a notices'); await wait(100); assert.notEqual(last(b, id, ch).f[0].st, 'here'); assert.ok(fs.existsSync(file), 'the own file stays');
});
test('only people who may read the channel get its files', async () => {
  const { w, ps: [a, b, c], id } = await party(['a', 'b', 'c']), mod = a.node.view(id).server.roles.find((r) => r.name === 'Moderator').id; a.node.setRoles(id, b.node.pub, [mod]);
  const ch = a.node.saveChannel(id, { name: 'staff', see: [mod] }); await until(() => b.node.view(id, ch).server.channel.id === ch, 'the channel'); const m = await send(a, id, ch, { bytes: make(MB), name: 'secret.bin' });
  await gets(b, id, ch, m); await until(() => c.node.srv.get(id).st.byId.get(m), 'the sealed event'); assert.equal(c.node.body(c.node.srv.get(id), c.node.srv.get(id).st.byId.get(m)), null); assert.ok(!JSON.stringify(c.store.events(id)).includes('secret.bin'));
  const heard = [], old = c.node.receive.bind(c.node); c.node.receive = (s, p, x) => { heard.push(x.k); old(s, p, x); }; const before = w.pieces ?? 0;
  const s = c.node.srv.get(id); for (const [pid] of s.peers) { c.node.send(s, pid, { k: 'fh', m, i: 0 }); c.node.send(s, pid, { k: 'fq', r: 'x', m, i: 0, n: 0 }); } await wait(150);
  assert.ok(!heard.includes('fy') && heard.includes('fx')); assert.equal(w.pieces ?? 0, before); b.node.files.get(id, m, 0); await until(() => last(b, id, ch).f[0].st === 'here', 'staff gets it');
});
test('without the right to send files a message with files is refused everywhere', async () => {
  const { ps: [a, b], id, ch } = await party(['a', 'b']), all = a.node.view(id).server.roles.find((r) => r.id === 'all'); a.node.saveRole(id, { role: 'all', perms: all.perms.filter((p) => p !== 'files') }); await until(() => !b.node.view(id).server.can.files, 'the rule');
  const s = await b.node.files.stage({ bytes: make(20), name: 'x' }); assert.throws(() => b.node.say(id, ch, 'hi', [{ key: s.key }]), /do not allow/);
  const { sha, b64, idOf } = await import('../src/core/crypto.js'); void sha; void b64; const sv = b.node.srv.get(id), list = JSON.stringify([{ n: 'x', s: 20, h: s.id }]);
  let raw = 'abcdefghijkl' + 'sneaky\0' + list; b.node.write(sv, 'msg', { ch, h: idOf(raw), f: 1 }, raw); raw = 'abcdefghijkl' + 'hidden\0' + list; b.node.write(sv, 'msg', { ch, h: idOf(raw) }, raw); await wait(100);
  const l = a.node.view(id, ch).server.messages; assert.deepEqual(l.map((m) => [m.x, m.f.length]), [['hidden', 0]]);
});
test('deleting a message removes the app’s copies, never the person’s own files', async () => {
  const { ps: [a, b], id, ch } = await party(['a', 'b'], 25 * MB), file = disk(make(MB, GIF), 'x.gif'), m = await send(a, id, ch, file); await until(() => last(b, id, ch)?.f[0]?.st === 'here', 'arrived');
  const copy = await b.node.files.saveCopy(id, m, 0); assert.equal(fs.readdirSync(b.app).length, 1); a.node.erase(id, m); await until(() => !fs.readdirSync(a.app).length && !fs.readdirSync(b.app).length, 'cleaning'); assert.ok(fs.existsSync(file) && fs.existsSync(copy)); assert.ok(!JSON.stringify(b.store.events(id)).includes('x.gif'));
});
test('own GIFs stay after the message is deleted, and freeing space keeps what is mine', async () => {
  const { ps: [a, b], id, ch } = await party(['a', 'b'], 25 * MB), m = await send(a, id, ch, { bytes: make(3000, GIF), name: 'cat.gif' }); await until(() => last(b, id, ch)?.f[0]?.st === 'here', 'arrived');
  await b.node.files.keepGif(id, m, 0); await send(a, id, ch, { bytes: make(4000), name: 'other.bin' }); await until(() => last(b, id, ch).f[0].n === 'other.bin' && last(b, id, ch).f[0].st === 'here', 'second'); b.node.files.clear(); assert.equal(fs.readdirSync(b.app).length, 1); assert.equal(last(b, id, ch).f[0].st, 'none');
  a.node.erase(id, m); await wait(700); const g = b.node.files.gifs()[0]; assert.equal(g.name, 'cat.gif'); b.node.say(id, ch, '', [{ gif: g.id }]); await until(() => last(a, id, ch).f[0]?.n === 'cat.gif' && last(a, id, ch).f[0].st === 'here', 'sent again');
  a.node.files.clear(); b.node.files.dropGif(g.id); await wait(700); assert.equal(last(b, id, ch).f[0].st, 'here', 'still used by my message');
});
test('cancelling removes the part and does not start again by itself', async () => {
  const { w, ps: [a, b], id, ch } = await party(['a', 'b'], 25 * MB); w.slow = 20; const m = await send(a, id, ch, disk(make(20 * MB))); await gets(b, id, ch, m); await until(() => last(b, id, ch).f[0].part > 0, 'started'); b.node.files.cancel(id, m, 0); await wait(400);
  assert.equal(last(b, id, ch).f[0].st, 'none'); assert.deepEqual(fs.readdirSync(b.app), []); w.slow = 1; b.node.files.get(id, m, 0, true); await until(() => last(b, id, ch).f[0].st === 'here', 'asked again');
});
test('many downloads at once all finish', async () => {
  const { ps: [a, b], id, ch } = await party(['a', 'b']); const keys = []; for (let i = 0; i < 10; i++) keys.push({ key: (await a.node.files.stage({ bytes: make(2 * MB + i), name: `same.bin` })).key }); a.node.say(id, ch, '', keys); await until(() => last(b, id, ch)?.f.length === 10, 'message');
  const m = last(b, id, ch).id; for (let i = 0; i < 10; i++) b.node.files.get(id, m, i, true); await until(() => last(b, id, ch).f.every((f) => f.st === 'here'), 'all ten'); assert.equal(fs.readdirSync(b.own).length, 10); await assert.rejects(a.node.files.stage({ file: tmp }), /Folders/);
  assert.throws(() => a.node.say(id, ch, '', [...keys, {}]), /up to 10/);
});

test('file names cannot trick anyone', () => {
  assert.equal(fileName('..\\..\\windows\\a.txt'), '.._.._windows_a.txt'); assert.equal(fileName('photo\u202Egpj.exe'), 'photogpj.exe'); assert.equal(fileName('con.txt'), '_con.txt'); assert.equal(fileName('a.exe. . '), 'a.exe'); assert.equal(fileName(''), 'file'); assert.equal(fileName('a:b'), 'a_b'); assert.ok(fileName('x'.repeat(500) + '.pdf').length < 125 && fileName('x'.repeat(500) + '.pdf').endsWith('.pdf'));
  assert.deepEqual(readEntries([{ g: 'https://evil.example/x.gif', n: 'a' }, { h: 'short', s: 1 }, { h: 'a'.repeat(43), s: -1 }, { g: 'https://static.klipy.com/ii/a/b.webp', n: 'ok', w: 9, l: 9 }], 10).map((x) => x?.g ?? null), [null, null, null, 'https://static.klipy.com/ii/a/b.webp']); assert.equal(sniff(Buffer.from('<svg onload=alert(1)>')), ''); assert.equal(pieces(MB + 1), 2);
});
test('photos lose their place and time, but stay the right way up', () => {
  const seg = (k, b) => Buffer.concat([Buffer.from([0xff, k, (b.length + 2) >> 8, (b.length + 2) & 255]), b]), exif = Buffer.concat([Buffer.from('Exif\0\0II*\0'), Buffer.from([8, 0, 0, 0, 1, 0, 0x12, 1, 3, 0, 1, 0, 0, 0, 6, 0, 0, 0, 0, 0, 0, 0]), Buffer.from('GPS 42.69,23.32')]);
  const jpg = Buffer.concat([Buffer.from([0xff, 0xd8]), seg(0xe0, Buffer.from('JFIF\0')), seg(0xe1, exif), seg(0xda, Buffer.from([1, 2, 3])), Buffer.from([1, 0xff, 0, 2, 0xff, 0xd0, 3]), Buffer.from([0xff, 0xd9]), Buffer.from('GPS again')]), out = cleanPhoto(jpg, 'image/jpeg');
  assert.ok(!out.includes('GPS') && out.includes('JFIF')); assert.ok(out.includes(Buffer.from([0x12, 0, 3, 0, 0, 0, 1, 0, 6]))); assert.ok(cleanPhoto(out, 'image/jpeg').equals(out), 'cleaning twice changes nothing');
  const chunk = (k, b) => { const l = Buffer.alloc(4); l.writeUInt32BE(b.length); return Buffer.concat([l, Buffer.from(k), b, Buffer.alloc(4)]); }, png = Buffer.concat([Buffer.from('\x89PNG\r\n\x1a\n', 'latin1'), chunk('IHDR', Buffer.alloc(13)), chunk('eXIf', Buffer.from('GPS')), chunk('IDAT', Buffer.from('pic')), chunk('IEND', Buffer.alloc(0))]); const p = cleanPhoto(png, 'image/png'); assert.ok(!p.includes('GPS') && p.includes('pic'));
  const bad = Buffer.from([0xff, 0xd8, 0xff, 0xe1, 0xff]); assert.equal(cleanPhoto(bad, 'image/jpeg'), bad);
});
test('the online GIF answer is read as documented, without adverts', () => {
  const v = (u) => ({ url: 'https://static.klipy.com/ii/' + u, width: 498, height: 300, size: 5 }), file = { hd: { gif: v('h.gif') }, md: { webp: v('m.webp') }, sm: { webp: v('s.webp') } };
  const r = readGifs({ result: true, data: { data: [{ type: 'gif', title: 'Hello', file }, { type: 'ad', content: '<b>' }, { type: 'gif', title: 'x', file: { md: { webp: { url: 'https://elsewhere.example/x.webp' } } } }], has_next: true } });
  assert.deepEqual(r, { more: true, list: [{ g: 'https://static.klipy.com/ii/m.webp', small: 'https://static.klipy.com/ii/s.webp', w: 498, l: 300, n: 'Hello' }] }); assert.deepEqual(readGifs({ result: false }).list, []);
});
test('with no limit large files come by themselves too, but never fill the disk', async () => {
  const { w, ps: [a, b], id, ch } = await party(['a', 'b'], 1 * MB), GB = 2 ** 30; let free = 500 * GB; b.node.files.disk = () => ({ bavail: free, bsize: 1 }); void w;
  const one = make(3 * MB), m = await send(a, id, ch, disk(one, 'one.bin')); await gets(b, id, ch, m); await wait(200); assert.equal(last(b, id, ch).f[0].st, 'none');
  b.auto = 10 * GB; last(b, id, ch); await until(() => last(b, id, ch).f[0].st === 'here', 'the large file');
  // More than 5 GB together is fine now, and 10 GB of the disk stay free.
  b.node.files.used = () => 50 * GB; const m2 = await send(a, id, ch, disk(make(2 * MB), 'two.bin')); await gets(b, id, ch, m2); await until(() => last(b, id, ch).f[0].st === 'here', 'past five gigabytes');
  free = 10 * GB + MB; const m3 = await send(a, id, ch, disk(make(2 * MB), 'three.bin')); await gets(b, id, ch, m3); await wait(200); assert.equal(last(b, id, ch).f[0].st, 'none');
  // It can still be fetched by hand. With a limit the five gigabytes count again.
  b.node.files.get(id, m3, 0, false); await until(() => last(b, id, ch).f[0].st === 'here', 'by hand'); free = 500 * GB; b.auto = 5 * MB; const m4 = await send(a, id, ch, disk(make(MB), 'four.bin')); await gets(b, id, ch, m4); await wait(200); assert.equal(last(b, id, ch).f[0].st, 'none');
});
test('editing the text of a message with files keeps the files', async () => {
  const { ps: [a, b], id, ch } = await party(['a', 'b'], 1 * MB), data = make(200_000), m = await send(a, id, ch, disk(data, 'plan.zip'), 'old text'); await gets(b, id, ch, m); await until(() => last(b, id, ch).f[0].st === 'here', 'the file');
  a.node.edit(id, m, 'new text'); await until(() => last(b, id, ch).x === 'new text', 'the edit'); assert.equal(last(b, id, ch).f.length, 1); assert.equal(last(b, id, ch).f[0].st, 'here'); b.node.files.sweep(); assert.equal(last(b, id, ch).f[0].st, 'here');
  a.node.edit(id, m, ''); await until(() => last(b, id, ch).x === '', 'no text'); assert.equal(last(b, id, ch).f[0].st, 'here'); assert.ok(fs.readFileSync(b.node.files.source('m', id, m, 0)?.path ?? b.store.files()[0].path).equals(data));
});
test('a file in a private chat', async () => {
  const { ps: [a, b, c] } = await party(['a', 'b', 'c']), id = a.node.dm.open(b.node.pub), bytes = make(2 * MB + 5); const m = await send(a, id, 'dm', { bytes, name: 'private.bin' }, 'for you');
  await until(() => b.node.srv.has(id) && last(b, id, 'dm')?.x === 'for you', 'message'); b.node.files.get(id, m, 0, true); await until(() => last(b, id, 'dm').f[0].st === 'here', 'file'); assert.ok(fs.readFileSync(path.join(b.own, 'private.bin')).equals(Buffer.from(bytes))); assert.equal(c.node.srv.has(id), false);
});
