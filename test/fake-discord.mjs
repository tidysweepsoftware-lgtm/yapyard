// A made-up Discord for the tests: one server, a month of messages, speed limits and a channel the bot may not read.
import http from 'node:http';
export const TOKEN = 'MTAwMDAwMDAwMDAwMDAwMDAx.Gabcde.' + 'a1B2-c3D4_'.repeat(3) + 'zz';
const EPOCH = 1420070400000n, sf = (ms, i = 0) => String(((BigInt(Math.floor(ms)) - EPOCH) << 22n) + BigInt(i)), PNG = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64');
const DAY = 864e5, G = '100000000000000000', who = (n) => ({ id: '7' + n.length, username: n.toLowerCase(), global_name: n });
export class Discord {
  constructor() {
    this.content = true; this.slowed = 0; this.asked = 0; const now = Date.now(), m = (ago, name, content, o = {}) => ({ id: sf(now - ago * DAY), type: 0, author: who(name), content, mentions: [], attachments: [], ...o });
    const file = (filename, size) => ({ filename, size, width: 320, height: 200, url: `https://cdn.discordapp.com/attachments/1/2/${filename}?ex=1` });
    const general = [m(40, 'Kenji', 'too old'), m(29, 'Kenji', 'Who is in for **Friday**?'), m(28.99, 'Kenji', 'I bring snacks'), m(28, 'Sofia', 'me!', { type: 19, referenced_message: { type: 0, content: 'Who is in for Friday?', author: who('Kenji') } }), m(20, 'Ana', '', { type: 7 }), m(12, 'Ana', 'my cat says hi', { attachments: [file('cat.png', PNG.length)] }), m(9, 'Kenji', 'last raid', { attachments: [file('film.mp4', 40 * 2 ** 20)] }), m(5, 'Sofia', 'with reactions', { reactions: [{ count: 3, emoji: { id: null, name: '👍' } }, { count: 1, emoji: { id: '99999', name: 'pog' } }] }), m(3, 'Sofia', 'look https://youtu.be/abcdefghijk?t=9 and https://maxroll.gg/poe2', { embeds: [{ type: 'video', url: 'https://www.youtube.com/watch?v=abcdefghijk', title: 'A raid guide', provider: { name: 'YouTube' }, author: { name: 'Raidy' }, thumbnail: { url: 'https://i.ytimg.com/x.jpg', proxy_url: 'https://images-ext-1.discordapp.net/attachments/x.jpg' } }, { type: 'article', url: 'https://maxroll.gg/poe2', title: 'Planner', provider: { name: 'Maxroll' } }] }), m(2, 'Ana', '@everyone see you tonight')];
    const raids = Array.from({ length: 250 }, (_, i) => m(25 - i / 12, ['Kenji', 'Sofia', 'Ana'][Math.floor(i / 3) % 3], `pull ${i + 1}`)), staff = [m(3, 'Sofia', 'secret plan')];
    const ch = (n, name, l, o = {}) => ({ id: G.slice(0, -1) + n, type: 0, name, position: n, parent_id: null, permission_overwrites: [], l, ...o });
    this.guild = { id: G, name: 'Raid Crew', roles: [{ id: G, name: '@everyone', permissions: String((1 << 10) | (1 << 11)) }] };
    this.list = [ch(1, 'general', general), ch(2, 'Raiding', null, { type: 4 }), ch(3, 'raids', raids, { parent_id: G.slice(0, -1) + 2 }), ch(4, 'staff', staff, { parent_id: G.slice(0, -1) + 2, permission_overwrites: [{ id: G, type: 0, allow: '0', deny: '1024' }] }), ch(5, 'locked', null, { parent_id: G.slice(0, -1) + 2 }), ch(6, 'Lounge', null, { type: 2 })];
    this.inMonth = general.length - 2 + raids.length + staff.length;
    this.fetch = async (url, o = {}) => { if (this.down) throw new Error('offline'); const r = this.answer(new URL(url), o.headers?.Authorization); return new Response(r.body, { status: r.status, headers: r.headers }); };
  }
  answer(u, auth) {
    const json = (status, o, headers = {}) => ({ status, body: JSON.stringify(o), headers: { 'content-type': 'application/json', ...headers } }), p = u.pathname.replace('/api/v10', '');
    if (p.startsWith('/attachments/')) return auth ? json(400, 'the token must not go here') : { status: 200, body: PNG, headers: {} };
    if (auth !== 'Bot ' + TOKEN) return json(401, { message: '401: Unauthorized' });
    if (++this.asked % 4 === 0) { this.slowed++; return json(429, { retry_after: 0.05 }); }
    if (p === '/applications/@me') return json(200, { id: '100000000000000001', name: 'Mover', flags: this.content ? 1 << 19 : 0 });
    if (p === '/users/@me/guilds') return json(200, [{ id: G, name: this.guild.name }]);
    if (p === '/guilds/' + G) return json(200, this.guild); if (p === `/guilds/${G}/channels`) return json(200, this.list.filter((x) => !x.secret).map(({ l, ...c }) => c));
    const c = this.list.find((x) => p === `/channels/${x.id}/messages`); if (!c?.l) return json(403, { code: 50001 });
    const b = u.searchParams.get('before'); return json(200, c.l.filter((m) => !b || BigInt(m.id) < BigInt(b)).reverse().slice(0, 100));
  }
  /** As a real web server, for the app. */
  listen(port) { return new Promise((r) => { this.web = http.createServer((q, s) => { const a = this.answer(new URL(q.url, 'http://x'), q.headers.authorization); s.writeHead(a.status, a.headers); s.end(a.body); }).listen(port, '127.0.0.1', r); for (const c of this.list) for (const m of c.l ?? []) { for (const f of m.attachments) f.url = f.url.replace('https://cdn.discordapp.com', 'http://127.0.0.1:' + port); for (const e of m.embeds ?? []) if (e.thumbnail) e.thumbnail.proxy_url = e.thumbnail.proxy_url.replace('https://images-ext-1.discordapp.net', 'http://127.0.0.1:' + port); } }); }
}
