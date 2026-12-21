// The database locked on the disk: nothing readable in the file or its journal, the same data after, the right key only,
// and a lock that stops halfway leaves the database as it was.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { Store, LockedStore } from '../src/core/store.js';
import { newDbKey } from '../src/core/at-rest.js';
import { World, texts, wait } from './world.js';
import { Node } from '../src/core/node.js';

const WORDS = ['zebra-secret-plan', 'Marigold Server', 'holiday-photo.jpg', 'Theodora'];
const dir = () => fs.mkdtempSync(path.join(os.tmpdir(), 'yap-rest-'));
const disk = (file) => ['', '-wal', '-journal'].map((x) => file + x).filter((f) => fs.existsSync(f)).map((f) => fs.readFileSync(f).toString('latin1')).join('');
function fill(s) {
  s.set('profile', { name: 'Theodora', color: 1 }); s.putServer({ id: 'srv1', name: 'Marigold Server', topic: 't' });
  const p = JSON.stringify({ v: 1, by: 'PUB1', dev: 'dev12345', t: 'msg', b: { ch: 'c', h: 'x' } });
  for (let i = 1; i <= 2500; i++) s.addEvent('srv1', { id: 'e' + i, feed: 'PUB1/dev12345', seq: i, lam: i, rts: i, p, s: 'sig', x: i === 7 ? 'zebra-secret-plan' : 'filler ' + i });
  s.putFile({ id: 'f1', size: 3, path: 'C:/x/holiday-photo.jpg', kept: true, type: 'image/jpeg', list: Buffer.from([1, 2, 3]), saved: null }); s.putGet({ id: 'g1', name: 'holiday-photo.jpg' });
}
function same(s) {
  assert.equal(s.get('profile').name, 'Theodora'); assert.equal(s.servers()[0].name, 'Marigold Server'); const ev = s.events('srv1'); assert.ok(ev.length >= 2500); assert.equal(ev[6].x, 'zebra-secret-plan');
  assert.ok(s.after('srv1', 'PUB1/dev12345', 2498, 10).length >= 2); assert.equal(s.file('f1').path, 'C:/x/holiday-photo.jpg'); assert.deepEqual([...s.file('f1').list], [1, 2, 3]); assert.equal(s.files()[0].path, 'C:/x/holiday-photo.jpg'); assert.equal(s.gets()[0].name, 'holiday-photo.jpg');
}
test('locking: nothing readable on the disk, the same data after, and only the right key opens it', () => {
  const f = path.join(dir(), 'chat.db'), key = newDbKey(); let s = new Store(f); fill(s); same(s); assert.ok(disk(f).includes('zebra-secret-plan'));
  s.lock(key); same(s); s.setText('srv1', 'e8', 'Theodora again'); s.close();
  const d = disk(f); for (const w of [...WORDS, 'PUB1/dev12345']) assert.ok(!d.includes(w), 'on the disk: ' + w);
  assert.throws(() => new Store(f), LockedStore); assert.throws(() => new Store(f, { key: newDbKey() }), LockedStore);
  s = new Store(f, { key }); same(s); assert.equal(s.locked, true); s.addEvent('srv1', { id: 'new', feed: 'PUB1/dev12345', seq: 2501, lam: 2501, rts: 1, p: '{"by":"PUB1","dev":"dev12345"}', s: 's', x: 'later words' }); assert.equal(s.after('srv1', 'PUB1/dev12345', 2500, 5)[0].x, 'later words');
  s.lock(null); same(s); s.close(); s = new Store(f); same(s); assert.equal(s.locked, false); s.close();
});
test('a lock that stops halfway leaves everything as it was', () => {
  const f = path.join(dir(), 'chat.db'); const s = new Store(f); fill(s); const run = s.db.prepare.bind(s.db); let n = 0;
  s.db.prepare = (sql) => { const st = run(sql); if (!sql.startsWith('UPDATE events')) return st; return { run: (...a) => { if (++n > 1200) throw new Error('disk full'); return st.run(...a); } }; };
  assert.throws(() => s.lock(newDbKey()), /disk full/); s.db.prepare = run; assert.equal(s.locked, false); same(s); s.close(); const again = new Store(f); same(again); again.close();
});
test('a copy for a backup is unlocked in memory and opens anywhere', () => {
  const f = path.join(dir(), 'chat.db'), key = newDbKey(), s = new Store(f); fill(s); s.lock(key); const before = fs.readdirSync(path.dirname(f));
  const bytes = s.plainCopy(); assert.deepEqual(fs.readdirSync(path.dirname(f)), before, 'no file written'); assert.ok(Buffer.from(bytes).toString('latin1').includes('zebra-secret-plan'));
  const g = path.join(dir(), 'copy.db'); fs.writeFileSync(g, bytes); const c = new Store(g); same(c); assert.equal(c.locked, false); c.close(); same(s); s.close();
});
test('chatting on a locked database, and opening it again', async () => {
  const w = new World(), key = newDbKey(), ls = new Store(':memory:', { key }); ls.lock();
  const a = w.person('Ann', { store: ls }), id = a.node.createServer('Marigold Server'), b = w.person('Ben'); b.node.join(a.node.invite(id, 0)); for (let i = 0; i < 60 && b.node.view(id)?.server?.members.length < 2; i++) await wait(50);
  const ch = a.node.view(id).server.channels.find((c) => c.kind === 'text').id; b.node.say(id, ch, 'zebra-secret-plan'); a.node.say(id, ch, 'hello'); await wait(300);
  assert.deepEqual(texts(a, id, ch).sort(), ['hello', 'zebra-secret-plan']);
  const raw = JSON.stringify(ls.db.prepare('SELECT * FROM events').all()) + JSON.stringify(ls.db.prepare('SELECT * FROM kv').all()) + JSON.stringify(ls.db.prepare('SELECT * FROM servers').all());
  for (const x of ['zebra-secret-plan', 'Marigold Server', '"Ann"']) assert.ok(!raw.includes(x), x);
  const again = new Node({ store: ls, net: { join() {}, leave() {}, send() {}, listen() {}, post() {} }, identity: a.node.jwk }); assert.deepEqual(again.view(id, ch).server.messages.map((m) => m.x).sort(), ['hello', 'zebra-secret-plan']);
});
