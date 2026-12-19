// Roles, removing people, private channels, deleting, pins, reactions, search, Discord import.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { DatabaseSync } from 'node:sqlite';
import { Store } from '../src/core/store.js';
import { World, texts, wait } from './world.js';
import { readTemplate, templateCode } from '../src/core/discord.js';

const V = (p, id, ch) => p.node.view(id, ch).server;
const raw = (p, id) => p.node.srv.get(id);
/** Ann owns the server; Ben and Cas are in it. */
async function trio() {
  const w = new World(), a = w.person('Ann'), id = a.node.createServer('Game Night'), link = a.node.invite(id, 0), b = w.person('Ben'), c = w.person('Cas');
  b.node.join(link); c.node.join(link); await wait(500);
  const s = V(a, id); return { w, a, b, c, id, link, ch: s.channel.id, mod: s.roles.find((r) => r.name === 'Moderator').id };
}
const same = (id, ...people) => {
  const dump = (p) => { const s = raw(p, id).st; return JSON.stringify([[...s.members].map(([k, m]) => [k, m.active, [...m.roles].sort()]).sort(), [...s.roles.values()].map((r) => [r.id, r.name, [...r.perms], r.pos]).sort(), [...s.channels.values()].map((c) => [c.id, c.name, c.gone]).sort(), [...s.byId.values()].map((m) => [m.id, m.del, !!m.pin]).sort()]); };
  for (const p of people.slice(1)) assert.equal(dump(p), dump(people[0]), `${p.name} and ${people[0].name} see different things`);
};

test('a moderator can manage channels, but not roles or people above', async () => {
  const { a, b, c, id, mod } = await trio();
  assert.throws(() => b.node.saveChannel(id, { name: 'x' }), /do not allow/);
  a.node.setRoles(id, b.node.pub, [mod]); await wait(250);
  assert.equal(V(b, id).can.channels, true); assert.equal(V(c, id).members.find((m) => m.name === 'Ben').tint, '#7fb8f2');
  b.node.saveChannel(id, { name: 'clips', topic: 'Best moments' }); await wait(250); assert.ok(V(c, id).channels.some((x) => x.name === 'clips' && x.topic === 'Best moments'));
  assert.throws(() => b.node.saveRole(id, { name: 'King', perms: ['roles'] }), /do not allow/); assert.throws(() => b.node.removePerson(id, a.node.pub), /not below/);
  // The same with a changed app: everyone else refuses it.
  b.node.write(raw(b, id), 'roles', { who: b.node.pub, roles: [mod, 'all'] }); b.node.write(raw(b, id), 'role', { id: mod, name: 'King', perms: ['roles'], pos: 5000 }); b.node.write(raw(b, id), 'kick', { who: a.node.pub });
  await wait(300); assert.equal(V(a, id).roles.find((r) => r.id === mod).name, 'Moderator'); assert.equal(V(c, id).members.length, 3); same(id, a, b, c);
});
test('someone who manages roles cannot hand out more than they have', async () => {
  const { a, b, c, id } = await trio();
  const top = a.node.saveRole(id, { name: 'Keeper', perms: ['roles', 'pin'] }); let low = a.node.saveRole(id, { name: 'Helper', perms: ['pin'] });
  a.node.setRoles(id, b.node.pub, [top]); await wait(250);
  b.node.setRoles(id, c.node.pub, [low]); await wait(250); assert.equal(V(a, id).members.find((m) => m.name === 'Cas').roles.length, 1);
  assert.throws(() => b.node.saveRole(id, { role: low, perms: ['pin', 'remove'] }), /you have yourself/); assert.throws(() => b.node.setRoles(id, c.node.pub, [top]), /not below/); assert.throws(() => b.node.removeRole(id, top), /not below/);
  assert.throws(() => c.node.setRoles(id, b.node.pub, []), /do not allow/);
  a.node.moveRole(id, low, true); await wait(250); assert.deepEqual(V(c, id).roles.map((r) => r.name), ['Moderator', 'Helper', 'Keeper', 'Everyone']);
  a.node.removeRole(id, low); await wait(250); assert.equal(V(c, id).members.find((m) => m.me).roles.length, 0); same(id, a, b, c);
});
test('removing a person cuts them off and stops old links', async () => {
  const { w, a, b, c, id, ch, link, mod } = await trio(); a.node.setRoles(id, b.node.pub, [mod]); await wait(200);
  b.node.removePerson(id, c.node.pub); await wait(300);
  assert.equal(V(a, id).members.length, 2); assert.equal(V(c, id).out, true);
  a.node.say(id, ch, 'secret now'); await wait(300); assert.ok(!c.store.events(id).some((e) => e.x?.includes('secret now')));
  c.node.join(link); await wait(400); assert.equal(V(c, id).problem, 'old'); assert.equal(V(a, id).members.length, 2);
  const d = w.person('Dee'); d.node.join(link); await wait(300); assert.equal(V(d, id).problem, 'old');
  c.node.join(a.node.invite(id, 1)); await wait(500); assert.equal(V(c, id).pending, false); assert.equal(V(c, id).out, false); c.node.say(id, ch, 'sorry'); await wait(300); assert.ok(texts(a, id, ch).includes('sorry')); same(id, a, b, c);
});
test('removed while offline: they are told when they come back', async () => {
  const { w, a, b, c, id, ch } = await trio(); w.off(c); c.node.say(id, ch, 'never arrives'); a.node.removePerson(id, c.node.pub); await wait(200); w.back(c); await wait(400);
  assert.equal(V(c, id).out, true); assert.ok(!texts(a, id, ch).includes('never arrives')); same(id, a, b);
});
test('back-dating does not get power back', async () => {
  const { w, a, b, c, id, ch, mod } = await trio(); a.node.setRoles(id, b.node.pub, [mod]); await wait(200); a.node.say(id, ch, 'keep'); await wait(250);
  const m = V(a, id).messages.find((x) => x.x === 'keep').id, early = raw(b, id).lam;
  w.off(b); a.node.setRoles(id, b.node.pub, []); await wait(100);
  // Ben's app never saw the change and pretends everything he does is old. Honest messages still count.
  raw(b, id).lam = early; b.node.erase(id, m); b.node.saveChannel(id, { name: 'sneaky' }); b.node.say(id, ch, 'honest talk');
  w.back(b); await wait(1500);
  for (const p of [a, b, c]) { assert.ok(texts(p, id, ch).includes('keep'), p.name); assert.ok(texts(p, id, ch).includes('honest talk'), p.name); assert.ok(!V(p, id).channels.some((x) => x.name === 'sneaky'), p.name); }
  same(id, a, b, c);
  // The same people after a restart.
  const before = JSON.stringify(V(c, id).channels); raw(c, id).st.rebuild(c.store.events(id).map((r) => c.node.parse(r))); assert.equal(JSON.stringify(V(c, id).channels), before); same(id, a, c);
});
test('a huge clock value cannot lock the server', async () => {
  const { a, b, c, id, ch } = await trio(); raw(b, id).lam = Number.MAX_SAFE_INTEGER - 5; b.node.say(id, ch, 'jam'); await wait(200);
  a.node.say(id, ch, 'still fine'); c.node.say(id, ch, 'yes'); await wait(250); assert.deepEqual(texts(c, id, ch).sort(), ['still fine', 'yes']); assert.deepEqual(texts(a, id, ch), texts(c, id, ch));
});
test('events that went missing on the way are sent again', async () => {
  const { w, a, b, id, ch } = await trio(); w.off(b); for (let i = 0; i < 5; i++) a.node.say(id, ch, 'm' + i); const real = b.node.receive.bind(b.node); let lose = true;
  b.node.receive = (s, p, m) => { if (lose && m.k === 'ev' && p === 'peer-Ann') { lose = false; return real(s, p, { ...m, l: m.l.slice(1) }); } if (lose && m.k === 'ev') return; return real(s, p, m); };
  w.blocked.add('Ben,Cas'); w.back(b); await wait(900); assert.deepEqual(texts(b, id, ch), ['m0', 'm1', 'm2', 'm3', 'm4']);
});
test('private channels are unreadable for others, and follow the role', async () => {
  const { w, a, b, c, id, mod } = await trio(); a.node.setRoles(id, b.node.pub, [mod]);
  const p = a.node.saveChannel(id, { name: 'staff', see: [mod] }); a.node.say(id, p, 'for staff only'); await wait(400);
  assert.deepEqual(texts(b, id, p), ['for staff only']); assert.ok(!V(c, id).channels.some((x) => x.id === p)); assert.equal(V(c, id).servers, undefined);
  const inC = c.store.events(id).filter((e) => JSON.parse(e.p).b.ch === p); assert.ok(inC.length > 0); assert.ok(!JSON.stringify(c.store.events(id)).includes('for staff only'));
  for (const e of inC.filter((x) => x.x)) assert.equal(c.node.body(raw(c, id), raw(c, id).st.byId.get(e.id)), null);
  assert.deepEqual(c.node.search(id, 'staff').list, []); assert.equal(c.node.view(null).servers[0].unread, 0); assert.throws(() => c.node.say(id, p, 'x'), /do not allow/);
  // Cas gets the role and can read what was there before.
  a.node.setRoles(id, c.node.pub, [mod]); await wait(2300); assert.deepEqual(texts(c, id, p), ['for staff only']);
  // Cas loses it: the next message uses a new key.
  a.node.setRoles(id, c.node.pub, []); await wait(200); a.node.say(id, p, 'after Cas'); await wait(300);
  const last = [...raw(c, id).st.byId.values()].at(-1); assert.ok(last.raw); assert.equal(c.node.body(raw(c, id), last), null); assert.equal(c.node.keyOf(raw(c, id), p, last.k), null); assert.deepEqual(texts(b, id, p), ['for staff only', 'after Cas']);
  // Open to everyone: old messages become readable.
  a.node.saveChannel(id, { ch: p, name: 'staff', see: null }); await wait(2300); assert.deepEqual(texts(c, id, p), ['for staff only', 'after Cas']); assert.ok(w);
});
test('read-only channels', async () => {
  const { a, b, id, mod } = await trio(); const n = a.node.saveChannel(id, { name: 'news', talk: [mod] }); a.node.say(id, n, 'hello all'); await wait(250);
  assert.equal(V(b, id, n).channel.write, false); assert.throws(() => b.node.say(id, n, 'x'), /writing here/); assert.deepEqual(texts(b, id, n), ['hello all']);
});
test('deleting erases the text from every PC, also for people who were offline', async () => {
  const { w, a, b, c, id, ch, mod } = await trio(); b.node.say(id, ch, 'my mistake zebra'); await wait(250); w.off(c); const m = V(b, id).messages.at(-1).id;
  assert.throws(() => c.node.erase(id, m), /do not allow/); b.node.erase(id, m); await wait(200); w.back(c); await wait(400);
  const d = w.person('Dee'); d.node.join(a.node.invite(id, 0)); await wait(500);
  for (const p of [a, b, c, d]) { assert.ok(!JSON.stringify(p.store.events(id)).includes('zebra'), p.name); assert.deepEqual(texts(p, id, ch), []); }
  c.node.say(id, ch, 'rude'); a.node.setRoles(id, b.node.pub, [mod]); await wait(300); b.node.erase(id, V(b, id).messages[0].id); await wait(250); assert.deepEqual(texts(c, id, ch), []); same(id, a, b, c);
});
test('a text that went missing is asked for again', async () => {
  const { a, b, id, ch } = await trio(); a.node.say(id, ch, 'one'); await wait(250); const r = [...raw(b, id).st.byId.values()][0]; r.raw = null; r.text = null; b.store.setText(id, r.id, null);
  a.node.say(id, ch, 'two'); await wait(1300); assert.deepEqual(texts(b, id, ch), ['one', 'two']); assert.ok(b.store.events(id).some((e) => e.x?.endsWith('one')));
});
test('pins, reactions and search', async () => {
  const { a, b, c, id, ch, mod } = await trio(); a.node.say(id, ch, 'Raid moved to 21:00 in Café Zoë'); b.node.say(id, ch, 'ok raid'); await wait(250); const m = V(a, id).messages.find((x) => x.x.startsWith('Raid')).id;
  assert.throws(() => b.node.pin(id, m, true), /do not allow/); a.node.setRoles(id, b.node.pub, [mod]); await wait(200); b.node.pin(id, m, true);
  b.node.react(id, m, '👍'); c.node.react(id, m, '👍'); c.node.react(id, m, '❤️'); c.node.react(id, m, '<b>'); c.node.react(id, m, '1'); await wait(300);
  assert.deepEqual(a.node.pins(id, ch).map((x) => x.id), [m]); let re = V(c, id).messages.find((x) => x.id === m).re; assert.deepEqual(re.map((r) => [r.e, r.n, r.mine]).sort(), [['❤️', 1, true], ['👍', 2, true]].sort());
  c.node.react(id, m, '👍'); await wait(200); re = V(a, id).messages.find((x) => x.id === m).re; assert.equal(re.find((r) => r.e === '👍').n, 1);
  assert.equal(a.node.search(id, 'raid').total, 2); assert.deepEqual(c.node.search(id, 'cafe zoe').list.map((x) => x.id), [m]); assert.equal(a.node.search(id, '  ').total, 0); assert.equal(a.node.search(id, 'raid nothing').total, 0);
  b.node.pin(id, m, false); await wait(200); assert.equal(a.node.pins(id, ch).length, 0);
});
test('a busy server with roles still ends the same for everyone', async () => {
  const { w, a, b, c, id, ch, mod } = await trio(); a.node.setRoles(id, b.node.pub, [mod]); a.node.setRoles(id, c.node.pub, [mod]); await wait(250);
  for (let round = 0; round < 4; round++) {
    w.off(b); w.off(c); for (const p of [a, b, c]) { for (let i = 0; i < 6; i++) p.node.say(id, ch, `${p.name} ${round} ${i}`); try { p.node.erase(id, V(p, id).messages[round].id); p.node.saveChannel(id, { name: p.name + round }); p.node.pin(id, V(p, id).messages.at(-1).id, true); } catch {} }
    if (round === 1) a.node.saveRole(id, { role: mod, perms: ['pin'] }); if (round === 2) a.node.setRoles(id, c.node.pub, []);
    w.back(b); w.back(c); await wait(500);
  }
  same(id, a, b, c); assert.deepEqual(texts(a, id, ch), texts(c, id, ch)); assert.ok(texts(a, id, ch).length >= 60);
});
test('chats from the first version still open', () => {
  const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'p2pold-')), 'chat.db'), db = new DatabaseSync(f);
  db.exec("CREATE TABLE events(rx INTEGER PRIMARY KEY AUTOINCREMENT, srv TEXT NOT NULL, id TEXT NOT NULL, feed TEXT NOT NULL, seq INTEGER NOT NULL, lam INTEGER NOT NULL, rts INTEGER NOT NULL, p TEXT NOT NULL, s TEXT NOT NULL, UNIQUE(srv,id), UNIQUE(srv,feed,seq)); INSERT INTO events(srv,id,feed,seq,lam,rts,p,s) VALUES('a','b','c',1,1,1,'{}','')"); db.close();
  const s = new Store(f); assert.equal(s.events('a')[0].x, null); s.close(); new Store(f).close();
  const w = new World(), a = w.person('Ann'), id = a.node.createServer('S'), ch = V(a, id).channel.id; a.node.write(raw(a, id), 'msg', { ch, x: 'old style' }); assert.deepEqual(texts(a, id, ch), ['old style']);
});

const TEMPLATE = { code: 'x', name: 'T', serialized_source_guild: { name: 'Raiders', roles: [
  { id: 0, name: '@everyone', permissions: String((1n << 10n) | (1n << 11n) | (1n << 20n) | 1n), color: 0 }, { id: 1, name: 'Member', permissions: '0', color: 0x1f8b4c }, { id: 2, name: 'Admin', permissions: '8', color: 0 }],
channels: [
  { id: 1, type: 4, name: 'Info', position: 0, parent_id: null, permission_overwrites: [] }, { id: 2, type: 0, name: 'rules', position: 0, parent_id: 1, topic: 'Read me', permission_overwrites: [{ id: 0, type: 0, allow: '0', deny: '2048' }] },
  { id: 3, type: 2, name: 'Lounge', position: 0, parent_id: 1, permission_overwrites: [] }, { id: 4, type: 0, name: 'staff', position: 1, parent_id: 1, nsfw: true, permission_overwrites: [{ id: 0, type: 0, allow: '0', deny: '1024' }, { id: 1, type: 0, allow: '1024', deny: '0' }] },
  { id: 5, type: 0, name: 'lobby', position: 3, parent_id: null, permission_overwrites: [] }, { id: 6, type: 99, name: 'odd', position: 9, parent_id: null }] } };
test('a Discord template becomes the same channels, roles and permissions', async () => {
  for (const [t, c] of [['https://discord.new/AbC123xyz', 'AbC123xyz'], ['https://discord.com/template/AbC123xyz', 'AbC123xyz'], ['AbC123xyz', 'AbC123xyz'], ['https://discord.gg/abc', null], ['', null]]) assert.equal(templateCode(t), c);
  const t = readTemplate(TEMPLATE); assert.equal(readTemplate({}), null);
  assert.deepEqual(t.channels.map((c) => [c.name, c.cat, c.kind, c.see, c.talk]), [['lobby', '', 'text', null, null], ['rules', 'Info', 'text', null, ['2']], ['staff', 'Info', 'text', ['1', '2'], null], ['Lounge', 'Info', 'voice', null, null]]);
  assert.deepEqual(t.roles.map((r) => [r.name, r.color, r.perms.length]), [['Admin', '', 12], ['Member', '#1f8b4c', 0]]); assert.deepEqual(t.everyone, ['send', 'join', 'invite']); assert.deepEqual(t.left.sort(), ['age limits', 'some special channels']);
  const w = new World(), a = w.person('Ann'), b = w.person('Ben'), id = a.node.createServer(t.name, t); b.node.join(a.node.invite(id, 0)); await wait(400);
  const s = V(b, id); assert.deepEqual(s.channels.map((c) => c.name), ['lobby', 'rules', 'Lounge']); assert.equal(s.channels[1].write, false); assert.equal(s.channels[1].topic, 'Read me'); assert.deepEqual(s.roles.map((r) => r.name), ['Admin', 'Member', 'Everyone']); assert.equal(V(a, id).channels.length, 4);
});
test('a private channel can let in single people', async () => {
  const { a, b, c, id, mod } = await trio(); const key = (p) => V(a, id).members.find((m) => m.pub === p.node.pub).key, has = (p, ch) => V(p, id).channels.some((x) => x.id === ch);
  const p = a.node.saveChannel(id, { name: 'two', see: [key(b)] }); a.node.say(id, p, 'only Ben'); await wait(400);
  assert.deepEqual(texts(b, id, p), ['only Ben']); assert.equal(has(c, p), false); assert.ok(!JSON.stringify(c.store.events(id)).includes('only Ben')); assert.throws(() => c.node.say(id, p, 'x'), /do not allow/);
  // Added later: older messages come too. Taken out again: nothing new.
  a.node.saveChannel(id, { ch: p, name: 'two', see: [key(b), key(c)] }); await wait(2300); assert.deepEqual(texts(c, id, p), ['only Ben']);
  a.node.saveChannel(id, { ch: p, name: 'two', see: [key(b)] }); await wait(250); a.node.say(id, p, 'without Cas'); await wait(300); assert.equal(has(c, p), false); assert.equal(c.node.body(raw(c, id), [...raw(c, id).st.byId.values()].at(-1)), null); assert.deepEqual(texts(b, id, p), ['only Ben', 'without Cas']);
  // A moderator who makes one is in it, and a role with a made-up id does not open it.
  a.node.setRoles(id, b.node.pub, [mod]); await wait(250); const q = b.node.saveChannel(id, { name: 'mods', see: [] }); await wait(250); assert.equal(has(b, q), true); assert.equal(has(c, q), false);
  a.node.write(raw(a, id), 'role', { id: key(b), name: 'Fake', perms: [], pos: 1 }); a.node.write(raw(a, id), 'roles', { who: c.node.pub, roles: [key(b)] }); await wait(250); assert.equal(has(c, p), false);
  // Removed from the server: off the list too.
  a.node.removePerson(id, b.node.pub); await wait(250); assert.deepEqual(V(a, id).channels.find((x) => x.id === p).see, []);
});
test('an edited message shows the new text everywhere and the old text is erased', async () => {
  const { w, a, b, c, id, ch, mod } = await trio(); b.node.say(id, ch, 'meet at ocelot'); await wait(250); w.off(c); const m = V(b, id).messages.at(-1).id;
  b.node.react(id, m, '👍'); a.node.setRoles(id, a.node.pub, []); b.node.edit(id, m, 'meet at eight'); await wait(200); b.node.edit(id, m, 'meet at nine'); await wait(200); w.back(c); await wait(400);
  const d = w.person('Dee'); d.node.join(a.node.invite(id, 0)); await wait(500);
  for (const p of [a, b, c, d]) { const x = V(p, id, ch).messages; assert.equal(x.length, 1); assert.equal(x[0].id, m); assert.equal(x[0].x, 'meet at nine'); assert.equal(x[0].ed, true); assert.equal(x[0].re.length, 1); assert.ok(!/ocelot|at eight/.test(JSON.stringify(p.store.events(id))), p.name); assert.equal(p.node.search(id, 'ocelot').total, 0); assert.equal(p.node.search(id, 'nine').total, 1); }
  same(id, a, b, c, d); raw(c, id).st.rebuild(c.store.events(id).map((r) => c.node.parse(r))); assert.deepEqual(texts(c, id, ch), ['meet at nine']);
  // Deleting it afterwards leaves nothing.
  b.node.erase(id, m); await wait(250); for (const p of [a, b, c, d]) { assert.deepEqual(texts(p, id, ch), []); assert.ok(!JSON.stringify(p.store.events(id)).includes('nine'), p.name); }
  assert.throws(() => b.node.edit(id, m, 'again'), /deleted/); void mod;
});
test('nobody can edit for someone else, or when they may not write', async () => {
  const { a, b, c, id, ch } = await trio(); b.node.say(id, ch, 'mine'); await wait(250); const m = V(b, id).messages[0].id;
  assert.throws(() => a.node.edit(id, m, 'x'), /your own/); assert.throws(() => b.node.edit(id, m, '  '), /Write something/); assert.throws(() => b.node.edit(id, m, 'x'.repeat(4001)), /4000/);
  a.node.writeText(raw(a, id), 'edit', ch, { m }, 'forged'); await wait(250); for (const p of [a, b, c]) assert.deepEqual(texts(p, id, ch), ['mine']);
  const n = raw(b, id).heads.get(raw(b, id).feed).seq; b.node.edit(id, m, 'mine '); assert.equal(raw(b, id).heads.get(raw(b, id).feed).seq, n);
  a.node.saveChannel(id, { ch, name: 'general', talk: [] }); await wait(250); assert.throws(() => b.node.edit(id, m, 'late'), /do not allow/); b.node.writeText(raw(b, id), 'edit', ch, { m }, 'late'); await wait(250); for (const p of [a, c]) assert.deepEqual(texts(p, id, ch), ['mine']); same(id, a, b, c);
});
test('an edit in a private channel is locked, and an app that does not know edits catches up after its update', async () => {
  const { a, b, c, id, mod } = await trio(); const p1 = a.node.saveChannel(id, { name: 'plans', see: [mod] }); a.node.setRoles(id, b.node.pub, [mod]); await wait(300);
  b.node.say(id, p1, 'first secret'); await wait(300); const m = V(b, id, p1).messages[0].id; b.node.edit(id, m, 'second walrus'); await wait(300);
  assert.deepEqual(texts(a, id, p1), ['second walrus']); assert.ok(!JSON.stringify([a.store.events(id), c.store.events(id)]).includes('walrus')); assert.ok(!V(c, id).channels.some((x) => x.id === p1));
  // Version 1.0.0 keeps the event but not its text. After the update the text is asked for.
  const ch = V(a, id).channels.find((x) => x.name === 'general').id; a.node.say(id, ch, 'old words'); await wait(250); const k = V(a, id, ch).messages[0].id; a.node.edit(id, k, 'new words'); await wait(250);
  const st = raw(c, id).st, e = st.byId.get(k).edit; e.raw = e.body = null; c.store.setText(id, e.id, null); assert.deepEqual(texts(c, id, ch), [null]); a.node.say(id, ch, 'more'); await wait(1300); assert.deepEqual(texts(c, id, ch), ['new words', 'more']);
});
