// One person on two PCs, and a friend. Over the fake network of world.js.
import test, { after } from 'node:test';
import assert from 'node:assert/strict';
import { World, texts, wait } from './world.js';
import { Store } from '../src/core/store.js';
import { DAY, PIECE, codeKeys, makeCode, readCode, showCode } from '../src/core/devices.js';
import { pack, unpack } from '../src/main/backup.js';

const worlds = []; class W extends World { constructor() { super(); worlds.push(this); this.ever = []; } person(...a) { const p = super.person(...a); this.ever.push(p); return p; } }
after(() => { for (const w of worlds) for (const p of w.ever) { p.on = false; p.node.stop(); } });
const TABLES = ['kv', 'servers', 'events'];
/** What main.js does with a copy, without files: every table as JSON. */
const copyOf = (p) => async () => { const db = (p.store.locked ? new Store(':memory:', { bytes: p.store.plainCopy() }) : p.store).db, o = { jwk: p.node.jwk }; for (const t of TABLES) o[t] = db.prepare(`SELECT * FROM ${t}`).all(); if (p.big) o.big = p.big; return pack([['all', Buffer.from(JSON.stringify(o))]]); };
function put(o, pc) {
  const s = new Store(':memory:'); for (const t of TABLES) for (const r of o[t]) s.db.prepare(`INSERT INTO ${t}(${Object.keys(r)}) VALUES(${Object.keys(r).map(() => '?')})`).run(...Object.values(r));
  for (const i of s.servers()) s.putServer({ ...i, dev: 'd' + Math.random().toString(36).slice(2, 9).padEnd(7, '0') }); s.db.exec("DELETE FROM kv WHERE k='addpc'"); const d = s.get('devices', {}); s.set('devices', { ...d, on: true, id: pc.id, list: { ...d.list, [pc.id]: { name: pc.name, at: pc.at } } }); return s;
}
/** A new PC takes the account over, the way it goes in the app: copy, then start again with it. */
async function addPc(w, a, name, opt = {}) {
  let got; const fresh = w.person('New ' + name, { ...opt, devices: { name, adopt: async (b, pc) => { got = { o: JSON.parse((await unpack(b)).get('all')), pc }; } } });
  fresh.node.devices.use(opt.code ?? a.node.devices.newCode()); for (let i = 0; i < 100 && !(got && fresh.node.devices.take?.st === 'done'); i++) await wait(30);
  if (!got) return { fresh }; await wait(30); w.off(fresh); w.people.splice(w.people.indexOf(fresh), 1); fresh.node.stop();
  const b = w.person(name, { ...opt, store: put(got.o, got.pc), identity: got.o.jwk, devices: { name, wipe: () => { b.wiped = true; } } }); b.node.start(); return { b, fresh };
}
async function setup() {
  const w = new W(), a = w.person('Ann'), f = w.person('Fay'); Object.assign(a.node.devices, { copy: copyOf(a), added: (n) => { a.added = n; }, wipe: () => { a.wiped = true; } });
  const id = a.node.createServer('Game Night'); f.node.join(a.node.invite(id, 24)); await wait(300); const ch = a.node.view(id).server.channel.id; a.node.say(id, ch, 'before'); f.node.say(id, ch, 'from Fay'); await wait(200); a.node.markRead(id, ch);
  return { w, a, f, id, ch };
}
const names = (p) => p.node.view(null).servers.map((s) => s.name).sort();

test('codes: easy to type, and a slip in writing is forgiven', () => {
  const c = makeCode(); assert.match(showCode(c), /^[0-9A-Z]{4}(-[0-9A-Z]{4}){3}$/); assert.doesNotMatch(c, /[ILOU]/); assert.equal(readCode(showCode(c).toLowerCase().replace(/-/g, ' ')), c);
  assert.equal(readCode('OOOO-1111-LLLL-iiii'), '0000111111111111'); assert.equal(readCode('ABCD-1234'), null); assert.equal(readCode('UUUU-UUUU-UUUU-UUUU'), null); assert.notEqual(codeKeys(c).topic, codeKeys(makeCode()).topic);
});
test('a second PC gets everything, and both stay the same', async () => {
  const { w, a, f, id, ch } = await setup(); a.big = 'x'.repeat(3) + [...Array(6 * PIECE)].map(() => Math.random().toString(36)[2] ?? 'a').join(''); // several pieces
  const { b } = await addPc(w, a, 'Laptop'); assert.equal(a.added, 'Laptop'); await wait(700);
  assert.equal(b.node.pub, a.node.pub); assert.equal(b.node.profile.name, 'Ann'); assert.equal(texts(b, id, ch).length, 2); assert.deepEqual(texts(b, id, ch), texts(a, id, ch)); assert.equal(b.node.view(null).servers[0].unread, 0);
  assert.equal(a.node.view(null).devices.code, null, 'the code is used up');
  assert.deepEqual(a.node.view(null).devices.list.map((d) => [d.name, d.online, d.me]), [['PC', true, true], ['Laptop', true, false]]); assert.deepEqual(b.node.view(null).devices.list.map((d) => d.name), ['Laptop', 'PC']);
  // Written on either PC, seen everywhere, once, and by one person.
  a.node.say(id, ch, 'on PC'); b.node.say(id, ch, 'on laptop'); await wait(300); for (const p of [a, b, f]) assert.deepEqual(texts(p, id, ch).slice(2).sort(), ['on PC', 'on laptop'].sort());
  assert.equal(f.node.view(id).server.members.length, 2); assert.equal(a.node.view(null).servers[0].unread, 0, 'own words are not news');
  // A server made on one PC, a server joined on the other.
  const own = a.node.createServer('Made on PC'); const theirs = f.node.createServer('Fays place'); b.node.join(f.node.invite(theirs, 24)); await wait(1800);
  assert.deepEqual(names(a), ['Fays place', 'Game Night', 'Made on PC']); assert.deepEqual(names(b), names(a)); for (const p of [a, b]) for (const s of p.node.view(null).servers) assert.equal(s.pending, false);
  assert.equal(b.node.view(own).server.owner, true); b.node.saveChannel(own, { name: 'Plans', kind: 'text' }); await wait(300); assert.ok(a.node.view(own).server.channels.some((c) => c.name === 'plans'));
  // Leaving on one PC.
  a.node.leave(theirs); await wait(1200); assert.deepEqual(names(b), ['Game Night', 'Made on PC']); assert.deepEqual(names(a), names(b)); assert.equal(f.node.view(theirs).server.members.length, 1);
  // And coming back to the same server.
  a.node.join(f.node.invite(theirs, 24)); await wait(1800); assert.deepEqual(names(b), ['Fays place', 'Game Night', 'Made on PC']); assert.equal(b.node.view(theirs).server.out, false);
});
test('what is read, private chats, the profile and blocked people follow', async () => {
  const { w, a, f, id, ch } = await setup(), { b } = await addPc(w, a, 'Laptop'); await wait(700); const un = (p, s = id) => p.node.unread(p.node.srv.get(s), s === id ? ch : 'dm');
  f.node.say(id, ch, 'one'); f.node.say(id, ch, 'two'); await wait(300); assert.deepEqual([un(a), un(b)], [2, 2]); b.node.markRead(id, ch); await wait(200); assert.deepEqual([un(a), un(b)], [0, 0]);
  f.node.say(id, ch, 'three'); await wait(300); assert.equal(un(a), 1, 'only what was read counts');
  // Read while the other PC was off.
  w.off(a); f.node.say(id, ch, 'four'); await wait(300); b.node.markRead(id, ch); await wait(100); w.back(a); await wait(700); assert.equal(un(a), 0);
  const dm = b.node.dm.open(f.node.pub); b.node.say(dm, 'dm', 'psst'); await wait(1500); assert.ok(a.node.view(null).dms.some((d) => d.id === dm && d.name === 'Fay')); assert.deepEqual(texts(a, dm, 'dm'), ['psst']);
  f.node.say(dm, 'dm', 'what?'); await wait(300); assert.equal(un(a, dm), 1); a.node.markRead(dm, 'dm'); await wait(200); assert.equal(un(b, dm), 0); b.node.dm.close(dm); await wait(900); assert.equal(a.node.view(null).dms.length, 0);
  b.node.setProfile({ name: 'Annie', color: 3, status: 'hi' }); await wait(900); assert.equal(a.node.profile.name, 'Annie'); assert.equal(f.node.view(id).server.who[a.node.pub].name, 'Annie');
  a.node.dm.block(f.node.pub, true); await wait(900); assert.equal(b.node.dm.blocked(f.node.pub), true); b.node.dm.block(f.node.pub, false); await wait(900); assert.equal(a.node.dm.blocked(f.node.pub), false);
});
test('changes made while the other PC was off arrive later, and old news never wins', async () => {
  const { w, a, id } = await setup(), { b } = await addPc(w, a, 'Laptop'); await wait(700); w.off(b); a.node.createServer('While off'); b.node.setProfile({ name: 'First', color: 1 }); await wait(700); a.node.setProfile({ name: 'Second', color: 2 }); await wait(700);
  w.back(b); await wait(1800); assert.deepEqual(names(b), ['Game Night', 'While off']); assert.equal(b.node.profile.name, 'Second'); assert.equal(a.node.profile.name, 'Second'); assert.ok(id);
});
test('a wrong, used, old or stopped code gives nothing', async () => {
  let t = Date.now(); const now = () => t, w = new W(), a = w.person('Ann', { now }); a.node.devices.copy = copyOf(a); a.node.createServer('Mine');
  const code = a.node.devices.newCode(); assert.equal((await addPc(w, a, 'Thief', { code: showCode(makeCode()), now })).b, undefined); assert.equal(a.node.view(null).devices.code.st, 'wait');
  assert.ok((await addPc(w, a, 'Laptop', { code, now })).b); await wait(500); assert.equal((await addPc(w, a, 'Second', { code, now })).b, undefined, 'only once');
  const old = a.node.devices.newCode(); t += DAY + 1000; assert.equal((await addPc(w, a, 'Late', { code: old, now })).b, undefined, 'not after 24 hours');
  const stop = a.node.devices.newCode(); a.node.devices.stopCode(); assert.equal((await addPc(w, a, 'Stopped', { code: stop, now })).b, undefined);
  assert.throws(() => a.node.devices.use('abc'), /16 letters/);
});
test('only the first PC that knows the code can have the account', async () => {
  const w = new W(), a = w.person('Ann'); a.node.devices.copy = () => new Promise(() => {}); const code = a.node.devices.newCode(), one = w.person('One'), two = w.person('Two'); one.node.devices.use(code); await wait(200); assert.equal(a.node.view(null).devices.code.st, 'copy');
  two.node.devices.use(code); await wait(200); assert.match(two.node.view(null).devices.take.err, /already used/);
});
test('a line that breaks in the middle: the same code goes on with the same PC', async () => {
  const { w, a } = await setup(); a.big = [...Array(20 * PIECE)].map(() => Math.random().toString(36)[2] ?? 'a').join(''); w.slow = 40; let got; const n = w.person('New', { devices: { name: 'Laptop', adopt: async (b, pc) => { got = pc; } } }); n.node.devices.use(a.node.devices.newCode());
  for (let i = 0; i < 100 && !(n.node.devices.take.part > 0.2); i++) await wait(20); assert.ok(!got); w.off(n); await wait(100); assert.equal(n.node.devices.take.st, 'look'); assert.equal(a.node.devices.give.st, 'wait'); w.back(n); for (let i = 0; i < 200 && !got; i++) await wait(30); assert.ok(got);
});
test('a removed PC gives the account back, and a call moves to the PC that joined last', async () => {
  const { w, a, f, id } = await setup(), { b } = await addPc(w, a, 'Laptop'); await wait(700); const v = a.node.view(id).server.channels.find((c) => c.kind === 'voice').id;
  a.node.voice.join(id, v); await wait(100); assert.equal(b.node.view(id).server.channels.find((c) => c.id === v).people.length, 1, 'the other PC shows that you are in a call'); b.node.voice.join(id, v); await wait(150); assert.equal(a.node.voice.me, null); assert.match(a.node.voice.why, /other PC/); assert.equal(f.node.view(id).server.channels.find((c) => c.id === v).people.length, 1);
  a.node.devices.remove(b.node.devices.mine.id); await wait(300); assert.equal(b.wiped, true); assert.ok(!a.wiped); assert.deepEqual(a.node.view(null).devices.list.map((d) => d.name), ['PC']); assert.throws(() => a.node.devices.leave(), /only PC/);
});
test('strangers in the meeting places learn nothing', async () => {
  const { w, a } = await setup(), { b } = await addPc(w, a, 'Laptop'); await wait(500); const x = w.person('Eve'), seen = []; x.node.devices.mine.on = true; x.node.devices.receive = (r, p, m) => seen.push(m); x.rooms.add('my-devices'); for (const o of [a, b]) w.link(x, o, 'my-devices'); await wait(200);
  assert.deepEqual(seen, []); a.node.receive('my-devices', x.id, { k: 'me', dev: 'AAAAAAAA', list: { [a.node.devices.mine.id]: { name: 'x', at: 1, gone: 5 } }, srv: {} }); await wait(50); assert.ok(!a.wiped);
});
