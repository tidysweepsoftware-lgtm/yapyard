// Soundboard rights, own sounds, notifications and the account backup.
import test from 'node:test';
import assert from 'node:assert/strict';
import crypto from 'node:crypto';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { World, texts, wait } from './world.js';
import { Store } from '../src/core/store.js';
import { rid } from '../src/core/crypto.js';
import { Sounds } from '../src/main/sounds.js';
import { Notes } from '../src/main/notes.js';
import { isBackup, lock, unlock } from '../src/main/backup.js';

const V = (p, id) => p.node.view(id).server, tmp = () => fs.mkdtempSync(path.join(os.tmpdir(), 'yap6-'));
async function two() {
  const w = new World(), a = w.person('P0'), id = a.node.createServer('Game Night'), b = w.person('P1'); b.node.join(a.node.invite(id, 0));
  for (let i = 0; i < 60 && V(b, id)?.members.length !== 2; i++) await wait(100); return { w, a, b, id, gen: V(a, id).channels.find((c) => c.kind !== 'voice').id };
}
test('the soundboard right reaches the call', async () => {
  const { a, b, id } = await two(), v = V(a, id).channels.find((c) => c.kind === 'voice').id; a.node.voice.join(id, v); b.node.voice.join(id, v); await wait(60);
  const b1 = () => V(a, id).channels.find((c) => c.id === v).people.find((x) => x.name === 'P1').b; assert.equal(b1(), true);
  a.node.saveRole(id, { role: 'all', perms: V(a, id).roles.find((r) => r.id === 'all').perms.filter((p) => p !== 'sound') }); await wait(60); assert.equal(b1(), false); assert.equal(V(b, id).can.sound, false);
});
test('own sounds are kept, named and deleted', () => {
  const dir = tmp(), st = new Store(':memory:'), s = new Sounds(st, path.join(dir, 'sounds')), bytes = new Uint8Array([1, 2, 3]);
  const id = s.add({ name: '  Our\u0007 song ', emoji: '🎉' }, bytes); assert.deepEqual(s.list(), [{ id, name: 'Our song', emoji: '🎉' }]); assert.deepEqual([...s.data(id)], [1, 2, 3]);
  assert.throws(() => s.add({ name: 'Again' }, bytes), /already/); assert.throws(() => s.add({ name: ' ' }, new Uint8Array([4])), /name/); assert.throws(() => s.add({ name: 'x' }, new Uint8Array(400_001)), /too long/); assert.throws(() => s.add({ name: 'x' }), /too long/);
  s.change(id, { name: 'New', emoji: '' }); assert.deepEqual(s.list()[0], { id, name: 'New', emoji: '🎉' }); assert.throws(() => s.data('../chat.db')); assert.throws(() => s.drop('..')); s.drop(id); assert.equal(s.list().length, 0); assert.equal(fs.readdirSync(path.join(dir, 'sounds')).length, 0); fs.rmSync(dir, { recursive: true });
});
test('news comes only for new, readable messages of others', async () => {
  const { a, b, id, gen } = await two(), got = []; b.node.onNews = (srv, name, l) => got.push([srv === id, name, ...l.map((m) => [m.channel, m.name, m.text])]); const mine = []; a.node.onNews = (...x) => mine.push(x);
  a.node.say(id, gen, 'Hello there'); await wait(80); assert.deepEqual(got, [[true, 'Game Night', [V(a, id).channels.find((c) => c.id === gen).name, 'P0', 'Hello there']]]); assert.equal(mine.length, 0, 'not for own messages');
  const r = a.node.saveRole(id, { name: 'Crew', perms: [] }); await wait(40); const role = V(a, id).roles.find((x) => x.name === 'Crew').id; const ch = a.node.saveChannel(id, { name: 'secret', kind: 'text', see: [role] }); await wait(60); got.length = 0; a.node.say(id, ch ?? V(a, id).channels.find((c) => c.name === 'secret').id, 'hidden'); await wait(80); assert.equal(got.length, 0, 'private channel stays quiet'); void r;
});
test('notifications join together and follow the settings', async () => {
  const p = { notify: true, text: true, sound: true, mute: [] }, out = []; let away = true; const n = new Notes({ prefs: () => p, away: () => away, show: (x) => out.push(x), ms: 20 }), m = (name, text, channel = 'general') => ({ ch: 'c-' + channel, channel, name, text });
  n.add('s', 'Crew', [m('Theo', 'Hi')]); await wait(50); assert.deepEqual(out.pop(), { srv: 's', ch: 'c-general', silent: false, title: 'Theo in Crew', body: '#general: Hi' });
  n.add('s', 'Crew', [m('Theo', 'a')]); n.add('s', 'Crew', [m('Juno', 'b'), m('Theo', 'c', 'clips')]); await wait(50); assert.equal(out.length, 1); assert.equal(out.pop().body, '3 new messages from Theo and Juno in 2 channels');
  p.text = false; p.sound = false; n.add('s', 'Crew', [m('Theo', 'secret words')]); await wait(50); const x = out.pop(); assert.ok(x.silent && !/secret/.test(x.body));
  p.mute = ['s']; n.add('s', 'Crew', [m('Theo', 'a')]); p.mute = []; p.notify = false; n.add('s', 'Crew', [m('Theo', 'a')]); p.notify = true; away = false; n.add('s', 'Crew', [m('Theo', 'a')]); away = true; n.add('s', 'Crew', [m('Theo', 'a')]); away = false; await wait(50); assert.equal(out.length, 0);
});
test('a backup opens only with its password', async () => {
  const big = crypto.randomBytes(300_000), f = await lock([['account', Buffer.from('{"d":"key"}')], ['chats', big]], 'correct horse'); assert.ok(isBackup(f)); assert.ok(!f.includes('"key"'));
  const m = await unlock(f, 'correct horse'); assert.equal(m.get('account').toString(), '{"d":"key"}'); assert.ok(m.get('chats').equals(big));
  await assert.rejects(unlock(f, 'Correct horse'), /password/); const bad = Buffer.from(f); bad[bad.length - 30] ^= 1; await assert.rejects(unlock(bad, 'correct horse'), /password/); await assert.rejects(unlock(f.subarray(0, 5000), 'correct horse'), /password/); await assert.rejects(unlock(Buffer.from('hello'), 'x'), /not a Yapyard/); await assert.rejects(lock([], 'short'), /8 characters/);
});
test('an account on two PCs after a backup: both can write and nothing clashes', async () => {
  const { w, a, b, id, gen } = await two(), dir = tmp(); a.node.say(id, gen, 'before'); await wait(60);
  const file = path.join(dir, 'c.db'); if (b.store.locked) fs.writeFileSync(file, b.store.plainCopy()); else b.store.db.prepare('VACUUM INTO ?').run(file); /* like main.js everything() */ b.node.say(id, gen, 'after the backup'); await wait(80);
  const st = new Store(file); for (const i of st.servers()) st.putServer({ ...i, dev: rid(6) });
  const c = w.person('P1 new', { store: st, identity: b.node.jwk }); c.node.start(); await wait(400); assert.ok(texts(c, id, gen).includes('after the backup'), 'gets what came after'); c.node.say(id, gen, 'from the new PC'); await wait(150);
  for (const p of [a, b, c]) assert.deepEqual(texts(p, id, gen), ['before', 'after the backup', 'from the new PC']); b.node.say(id, gen, 'old PC again'); await wait(150); for (const p of [a, b, c]) assert.equal(texts(p, id, gen).at(-1), 'old PC again'); assert.equal(V(a, id).members.length, 2); st.close(); fs.rmSync(dir, { recursive: true });
});
