// Old messages from Discord: reading them from a made-up Discord, and keeping them in a server.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { History, MAX, textOf } from '../src/core/history.js';
import { World, wait } from './world.js';
import { Discord, TOKEN } from './fake-discord.mjs';

const quick = (d, o) => new History({ fetch: d.fetch, wait: () => Promise.resolve(), ...o });
const into = (p, id) => ({
  channel: (c) => p.node.sameChannel(id, c)?.id ?? p.node.saveChannel(id, { name: c.name, kind: 'text', cat: c.cat, topic: '', see: c.hidden ? [] : null, talk: null }),
  has: (ch) => p.node.oldTimes(id, ch), bare: (ch) => p.node.oldBare(id, ch), drop: (k) => p.node.files.unstage(k), picture: async (bytes) => ({ ...await p.node.files.stage({ bytes, name: 'Link picture.jpg' }), w: 320, l: 180 }), file: (bytes, name) => p.node.files.stage({ bytes, name }), save: (ch, l) => p.node.saveOld(id, ch, l),
});
const chan = (p, id, name) => [...p.node.srv.get(id).st.channels.values()].find((c) => c.name === name)?.id;
const seen = (p, id, name, n = 1e6) => p.node.view(id, chan(p, id, name), n).server.messages;
const until = async (f, what) => { for (let i = 0; i < 400; i++) { if (f()) return; await wait(20); } throw new Error('waited for ' + what); };

test('Discord text becomes plain text', () => {
  const names = { channels: new Map([['11111', 'raids']]), roles: new Map([['22222', 'Lead']]) }, f = (m) => textOf({ type: 0, ...m }, names);
  assert.equal(f({ content: 'hi <@55555> and <@!66666> in <#11111> for <@&22222> <:pog:99999>', mentions: [{ id: '55555', username: 'theo', global_name: 'Theo' }] }), 'hi @Theo and @someone in #raids for @Lead :pog:');
  assert.equal(f({ type: 19, content: 'yes', referenced_message: { type: 0, content: 'are you\nthere?', author: { username: 'mara' } } }), '> mara: are you there?\nyes');
  assert.equal(textOf({ type: 7, content: '' }, names), null, 'joining is not a message');
  assert.equal(f({ content: '', poll: { question: { text: 'When?' }, answers: [{ answer_id: 1, poll_media: { text: 'Today' } }], results: { answer_counts: [{ id: 1, count: 4 }] } } }), '**When?**\n- Today (4)');
});

test('a month comes over: names, dates, order, reactions, pictures, private channels, only once', async () => {
  const d = new Discord(), w = new World(), dir = fs.mkdtempSync(path.join(os.tmpdir(), 'yap-')), dir2 = fs.mkdtempSync(path.join(os.tmpdir(), 'yap-'));
  const a = w.person('Mara', { files: { dir } }), b = w.person('Theo', { files: { dir: dir2 } }), c = w.person('Ines');
  const id = a.node.createServer('Game Night'), link = a.node.invite(id, 0); for (const p of [b, c]) p.node.join(link); await until(() => [b, c].every((p) => p.node.srv.get(id).st.channels.size > 1), 'friends');
  a.node.say(id, chan(a, id, 'general'), 'written here'); await until(() => seen(b, id, 'general').length === 1, 'first message');
  let news = 0; b.node.onNews = () => news++;
  const h = quick(d), bot = await h.connect(' ' + TOKEN + '\n'); assert.ok(bot.content); assert.match(bot.invite, /permissions=66560$/); assert.deepEqual(bot.servers.map((s) => s.name), ['Raid Crew']);
  const l = await h.channels(bot.servers[0].id); assert.deepEqual(l.channels.map((x) => [x.name, x.hidden]), [['general', false], ['raids', false], ['staff', true], ['locked', false]]);
  const ids = l.channels.map((x) => x.id); await h.start({ ids, days: 30, files: true }, into(a, id));
  assert.equal(h.state.st, 'done', h.state.err); assert.equal(h.token, '', 'token is forgotten'); assert.deepEqual(h.state.closed, ['locked']); assert.equal(h.state.n, d.inMonth); assert.equal(h.state.pics, 1); assert.equal(h.state.missed, 1); assert.ok(d.slowed > 0, 'waited when asked to');
  await until(() => seen(b, id, 'raids').length === seen(a, id, 'raids').length && seen(b, id, 'general').length === seen(a, id, 'general').length, 'all of it at Theo');
  for (const p of [a, b]) {
    const g = seen(p, id, 'general'); assert.equal(g.at(-1).x, 'written here', 'older ones come first'); assert.equal(g.at(-1).old, undefined);
    assert.ok(g.every((m, i) => !i || m.ts >= g[i - 1].ts), 'in order of time'); assert.equal(g[0].old, 'Kenji'); assert.ok(g[0].ts > Date.now() - 30 * 864e5 && g[0].ts < Date.now() - 864e5);
    const r = g.find((m) => m.x.startsWith('with reactions')); assert.deepEqual(r.re.map((x) => [x.e, x.n, x.mine]), [['👍', 3, false]]);
    assert.ok(g.some((m) => /File not copied: film\.mp4, 40 MB/.test(m.x))); assert.equal(g.find((m) => m.f.length).f[0].n, 'cat.png');
    const v = g.find((m) => m.x.startsWith('look ')); assert.deepEqual(v.f.map((f) => [f.u, f.c, f.o, !!f.id]), [['https://youtu.be/abcdefghijk?t=9', 'A raid guide', 'YouTube · Raidy', true], ['https://maxroll.gg/poe2', 'Planner', 'Maxroll', false]]);
    assert.equal(p.node.view(id).servers[0].unread, p === a ? 0 : 1, 'only the new message is unread'); assert.ok(g.every((m) => !m.ping));
  }
  assert.equal(news, 0, 'no notifications'); assert.equal(seen(b, id, 'raids').length, 250);
  assert.equal(chan(b, id, 'staff') && b.node.visible(b.node.srv.get(id), chan(b, id, 'staff')), false, 'a private channel stays private');
  assert.ok(!JSON.stringify(b.store.events(id)).includes('secret plan'), 'and its text cannot be read by others');
  await until(() => b.node.files.here(seen(b, id, 'general').find((m) => m.f.length).f[0].id), 'the picture at Theo');
  // Reactions here add to the old ones. Old words cannot be changed, but deleted.
  const old = seen(b, id, 'general').find((m) => m.x.startsWith('with reactions')); b.node.react(id, old.id, '👍'); await until(() => seen(a, id, 'general').find((m) => m.id === old.id).re[0].n === 4, 'a new reaction');
  assert.throws(() => a.node.edit(id, old.id, 'changed'), /your own/); a.node.erase(id, old.id);
  // Again: nothing comes twice, and what was deleted stays deleted.
  const n = seen(a, id, 'general').length; await h.connect(TOKEN); await h.channels(bot.servers[0].id); await h.start({ ids, days: 30, files: true }, into(a, id));
  assert.equal(h.state.st, 'done'); assert.equal(h.state.n, 0); assert.equal(seen(a, id, 'general').length, n);
  // Messages that came without previews get them when the import runs again. Their pictures stay, nothing doubles.
  const bare = seen(a, id, 'general').find((m) => m.x.startsWith('look ')), gen = chan(a, id, 'general'); a.node.erase(id, bare.id); a.node.saveOld(id, gen, [{ name: 'Sofia', ts: bare.ts, x: bare.x, files: [], re: [] }]); assert.equal(a.node.oldBare(id, gen).size, 1);
  for (let i = 0; i < 2; i++) { await h.connect(TOKEN); await h.channels(bot.servers[0].id); await h.start({ ids, days: 30, files: true }, into(a, id)); assert.equal(h.state.fixed, i ? 0 : 1); assert.equal(h.state.n, 0); assert.equal(seen(a, id, 'general').length, n); assert.equal(seen(a, id, 'general').find((m) => m.ts === bare.ts).f.length, 2); }
  // Someone who joins later and a restart both end up with the same.
  const e = w.person('Late'); e.node.join(link); await until(() => seen(e, id, 'raids')?.length === 250, 'a late friend'); assert.deepEqual(seen(e, id, 'raids').map((m) => m.id), seen(a, id, 'raids').map((m) => m.id));
  const ord = seen(a, id, 'general').map((m) => m.id); a.node.load(a.node.srv.get(id).info); assert.deepEqual(seen(a, id, 'general').map((m) => m.id), ord);
  for (const p of w.people) { p.node.stop(); await p.node.files.stop(); }
});

test('only the owner can put words in someone’s mouth', async () => {
  const w = new World(), a = w.person('Mara'), b = w.person('Theo'), id = a.node.createServer('S'); b.node.join(a.node.invite(id, 0)); await until(() => b.node.srv.get(id).st.channels.size > 1, 'joining');
  const ch = chan(b, id, 'general'); assert.throws(() => b.node.saveOld(id, ch, [{ name: 'Mara', ts: 1e12, x: 'fake', files: [], re: [] }]), /owner/);
  const s = b.node.srv.get(id); b.node.writeText(s, 'msg', ch, { ch, o: 1e12 }, 'fake\0[{"d":"Mara"}]'); await until(() => seen(a, id, 'general').length === 1, 'it');
  const m = seen(a, id, 'general')[0]; assert.equal(m.old, undefined); assert.equal(m.by, b.node.pub); assert.ok(m.ts > 1.5e12);
});

test('wrong tokens, a missing switch, stopping, and too many messages', async () => {
  const d = new Discord(), h = quick(d); await assert.rejects(h.connect('hello'), /not a bot token/); await assert.rejects(h.connect(TOKEN.replace(/.$/, 'x')), /does not accept/); assert.equal(h.token, '');
  d.content = false; assert.equal((await h.connect(TOKEN)).content, false); d.content = true;
  const run = async (to) => { await h.connect(TOKEN); const l = await h.channels(d.guild.id); await h.start({ ids: l.channels.map((x) => x.id), days: 30, files: false }, to); };
  let saved = 0; const to = { channel: (c) => c.id, has: () => new Set(), bare: () => new Map(), save: (c, l) => { saved += l.length; if (saved >= 100) h.stop(); } }; await run(to); assert.equal(h.state.st, 'bad'); assert.equal(h.state.err, ''); assert.ok(saved < d.inMonth);
  const was = MAX.messages; MAX.messages = 200; saved = -1e9; try { await run(to); } finally { MAX.messages = was; } assert.equal(h.state.st, 'done'); assert.ok(h.state.cut.includes('raids'));
  d.down = true; await assert.rejects(h.connect(TOKEN), /could not be reached/);
});
