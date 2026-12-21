import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { newIdentity } from '../src/core/crypto.js';
import { readAccount } from '../src/core/account.js';
import { protectLocalAccount } from '../src/main/local-account.js';
import { seal, unseal, usesKeyring } from '../src/main/safety.js';
import { privateCopy, testClipboard } from '../src/main/private-copy.js';
import { stagePicked, allowAttachment } from '../src/ui/file-privacy.js';
import { World, wait } from './world.js';

function directory(t) {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'yapyard-protection-'));
  t.after(() => fs.rmSync(dir, { recursive: true, force: true, maxRetries: 3 }));
  return dir;
}
test('keyring protects the same identity and local recovery copy, preserves chat data', async t => {
  const dir = directory(t), key = newIdentity(), file = path.join(dir,'account.key');
  const safety = { file: path.join(dir,'account.safe') };
  const original = Buffer.from(JSON.stringify(key));
  const parts = [['account', original], ['chats', Buffer.from('local test')]];
  fs.writeFileSync(file, original);
  fs.writeFileSync(safety.file, await seal(parts));
  const records = new Map();
  const ring = {
    id: 'linux-keyring',
    protect(text) { const token = Buffer.from('mock' + records.size).toString('base64'); records.set(token,text); return token; },
    reveal(token) { return records.get(token); }
  };
  await assert.rejects(protectLocalAccount(file, safety, ring, newIdentity()));
  assert.deepEqual(fs.readFileSync(file), original);
  assert.equal(usesKeyring(fs.readFileSync(safety.file)), false);
  await protectLocalAccount(file, safety, ring, key);
  const bytes = fs.readFileSync(file), copy = fs.readFileSync(safety.file);
  assert.ok(!bytes.includes(key.d) && usesKeyring(copy));
  assert.deepEqual((await readAccount(bytes, ring)).key, key);
  assert.deepEqual([...(await unseal(copy, ring))], parts);
  assert.deepEqual(fs.readdirSync(dir).sort(), ['account.key','account.safe']);
  records.clear();
  await assert.rejects(readAccount(bytes, ring));
  await assert.rejects(unseal(copy, ring));
});

test('clipboard expiry respects a replaced item, including identical text', async () => {
  class Item {
    constructor(data) { this.data = data; this.types = Object.keys(data); }
    async getType(type) { return new Blob([this.data[type]]); }
  }
  const memory = testClipboard(), clip = privateCopy(memory, Item);
  await clip.copy('A<B&');
  assert.equal(await memory.readText(), 'A<B&');
  await memory.write([new Item({ 'text/plain': 'A<B&' })]);
  assert.equal(await clip.onLock(), 'changed');
  assert.equal(await memory.readText(), 'A<B&');
  await clip.copy('another');
  assert.equal(await clip.onLock(), 'cleared');
  assert.deepEqual(await memory.read(), []);
});

test('a photo that fails cleanup needs specific consent, no temp files left when declined', async t => {
  const dir = directory(t), w = new World();
  const a = w.person('A', { files: { dir } });
  t.after(() => { a.node.stop(); a.store.close(); });
  const bad = Buffer.concat([Buffer.from([255,216,255,225,255,255]), Buffer.from('location')]);
  const host = { stage: (file, photo) => a.node.files.stage({ ...file, photo }) };
  for (const name of ['bad.jpg','camera.heic']) {
    const file = { name, bytes: name.endsWith('heic') ? Buffer.from('heic') : bad };
    await assert.rejects(stagePicked(host, file, () => false), /skipped/);
    assert.deepEqual(fs.readdirSync(dir), []);
  }
  const f = await stagePicked(host, { name: 'bad.jpg', bytes: bad }, () => true);
  assert.deepEqual(fs.readFileSync(path.join(dir, f.id)), bad);
});
test('new transport session rejoins a saved room, protected mode does not restore direct topic', t => {
  const p = new World().person('Local'), n = p.node;
  t.after(() => { n.stop(); p.store.close(); });
  const id = n.createServer('Study');
  const joins = [];
  n.net.join = m => joins.push(m);
  n.start();
  assert.ok(joins.find(m => m.srv === id && m.topic));
  n.privacy.choose({ mode: 'hidden' });
  joins.length = 0;
  n.start();
  assert.ok(joins.find(m => m.srv === id && !m.topic && !m.pairs.length));
});
test('an already linked peer reports all new devices once without an active pairing code', t => {
  const p = new World().person('Local'), d = p.node.devices, notes = [];
  t.after(() => { p.node.stop(); p.store.close(); });
  d.added = n => notes.push(n);
  d.mine.list.device01 = { name: 'First', at: 1 };
  const message = { dev:'device01', srv:{}, list:{ device02:{ name:'Second',at:2 },device03:{ name:'Third',at:3 } } };
  d.learn({}, message); d.learn({}, message);
  assert.deepEqual(notes, ['Second','Third']);
});

test('disguised programs stay in private storage and risky names require confirmation', async t => {
  const w = new World(), dir = directory(t);
  const a = w.person('Sender', { files: { dir: path.join(dir, 'a') } });
  const b = w.person('Reader', { files: { dir: path.join(dir,'b'), saveDir: () => dir, auto: () => 0 } });
  t.after(async () => { for (const p of [a,b]) { p.on = false; p.node.stop(); } await wait(60); for (const p of [a,b]) p.store.close(); });
  const id = a.node.createServer('Room'), ch = a.node.view(id).server.channel.id;
  b.node.join(a.node.invite(id,1));
  const until = async fn => { for (let i=0;i<200;i++) { if (fn()) return; await wait(20); } throw Error('timeout'); };
  await until(() => b.node.view(id).server?.members.length === 2);
  const staged = await a.node.files.stage({ name: 'report.txt', bytes: Buffer.from('MZ synthetic data') });
  a.node.say(id,ch,'report',[{key: staged.key}]);
  const msg = () => b.node.view(id,ch).server.messages.at(-1);
  await until(() => msg()?.f?.length);
  b.node.files.get(id, msg().id, 0, true);
  await until(() => msg().f[0].st === 'here');
  assert.equal(msg().f[0].warning,'program-content');
  assert.equal(msg().f[0].saved,false);
  assert.equal(fs.existsSync(path.join(dir,'report.txt')),false);
  assert.equal(allowAttachment(msg().f[0], () => false),false);
  assert.equal(allowAttachment(msg().f[0], () => true),true);
});
