import test from 'node:test';
import assert from 'node:assert/strict';
import { player } from '../src/core/format.js';
import { isInside, readLink, readPage, youtube } from '../src/core/links.js';
import { links, mentions } from '../src/core/format.js';
import { readEntries } from '../src/core/filekit.js';
import { pack, unpack } from '../src/main/pack.js';
test('a preview never reads an address inside the own network', async () => {
  for (const ip of ['127.0.0.1', '10.1.2.3', '192.168.1.1', '172.20.0.1', '169.254.1.1', '::1', '::ffff:192.168.1.1', 'fe80::1', 'fd00::1', '0.0.0.0']) assert.ok(isInside(ip), ip); assert.ok(!isInside('142.250.1.1') && !isInside('2a00:1450::1'));
  let asked = 0; const fetch = async () => { asked++; return new Response('', { status: 302, headers: { location: 'http://home.test/' } }); }, lookup = async (h) => [{ address: h === 'home.test' ? '192.168.1.1' : '8.8.8.8' }];
  assert.equal(await readLink('http://out.test/', { fetch, lookup }), null); assert.equal(asked, 1); assert.equal(await readLink('http://127.0.0.1/', { fetch, lookup }), null); assert.equal(asked, 1);
});
test('title and picture of a page', () => { const p = readPage(`<title>x</title><meta content="Tom &amp; Jerry&#39;s" property='og:title'><meta property="og:image" content="/a.png">`); assert.deepEqual([p.c, p.pic], ["Tom & Jerry's", '/a.png']); });
test('every kind of YouTube link', () => { for (const u of ['https://www.youtube.com/watch?v=jNQXAC9IVRw&t=3', 'https://youtu.be/jNQXAC9IVRw?si=x', 'https://m.youtube.com/shorts/jNQXAC9IVRw']) assert.equal(youtube(u), 'jNQXAC9IVRw'); assert.equal(youtube('https://youtube.com/@name'), ''); });
test('links that get a preview', () => assert.deepEqual(links('a https://a.com/x, `https://b.com` ||https://c.com|| **https://d.com** https://a.com/x'), ['https://a.com/x', 'https://d.com']));
test('who is mentioned', () => { const n = ['Nora', 'Ann', 'Ann Lee', 'a+b']; assert.ok(mentions('hey @nora!', n, 'Nora')); assert.ok(mentions('**@Everyone** hi', n, 'Nora')); assert.ok(mentions('@a+b', n, 'a+b')); assert.ok(!mentions('@Ann Lee', n, 'Ann')); for (const x of ['me@nora.com', '@norax', '`@nora`', 'nora']) assert.ok(!mentions(x, n, 'Nora'), x); });
test('a bad preview from someone else is left out', () => { const h = 'a'.repeat(43); assert.deepEqual(readEntries([{ u: 'javascript:alert(1)', c: 'x' }, { u: 'https://a.com', c: '' }], 5), [null, null]); assert.deepEqual(readEntries([{ u: 'https://a.com', c: 'A\u202eb' }], 5), [{ n: 'A b', u: 'https://a.com', c: 'A b', o: '' }]); assert.equal(readEntries([{ u: 'https://a.com', c: 'A', h, s: 5, t: 'image/jpeg', n: 'p.jpg' }], 5)[0].c, 'A'); });
test('the packed key comes back and is not readable', () => { const b = pack('secret-key'); assert.equal(unpack(b), 'secret-key'); assert.ok(!b.includes('secret')); });
test('the player of a YouTube link', () => { const p = 'https://www.youtube-nocookie.com/embed/jNQXAC9IVRw?autoplay=1&rel=0'; assert.equal(player('https://www.youtube.com/watch?v=jNQXAC9IVRw'), p); assert.equal(player('https://youtu.be/jNQXAC9IVRw?t=1m5s'), p + '&start=65'); assert.equal(player('https://youtu.be/jNQXAC9IVRw?t=90'), p + '&start=90'); for (const u of ['https://youtube.com/@name', 'https://example.com/watch?v=jNQXAC9IVRw', 'https://youtube.com.example.com/watch?v=jNQXAC9IVRw', 'nothing']) assert.equal(player(u), ''); });
