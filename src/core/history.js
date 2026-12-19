// Brings old messages over from a Discord server. The server's owner makes a small bot of their own there, and this PC
// reads with it. The bot's token stays in memory until the work is done and is never written down or logged.
import { links, youtube } from './format.js';
import { isEmoji, cleanName } from './server-state.js';

const oops = (m) => Object.assign(new Error(m), { shown: true });
const MB = 2 ** 20, EPOCH = 1420070400000n, VIEW = 1n << 10n, ADMIN = 1n << 3n;
export const MAX = { messages: 10_000, file: 10 * MB, files: 500 * MB };
/** Only reading: seeing channels and their history. */
const RIGHTS = 1024 + 65536, CONTENT = (1 << 18) | (1 << 19);
const big = (v) => { try { return BigInt(v ?? 0); } catch { return 0n; } };
const isId = (v) => typeof v === 'string' && /^\d{5,25}$/.test(v);
export const timeOf = (id) => Number((BigInt(id) >> 22n) + EPOCH);
const size = (n) => n >= MB ? `${Math.round(n / MB)} MB` : `${Math.max(1, Math.round(n / 1024))} KB`;
const nameOf = (u) => cleanName(u?.global_name || u?.username) || 'Someone';
const line = (t, max) => { const c = [...String(t ?? '').replace(/\s+/g, ' ').trim()]; return c.length > max ? c.slice(0, max).join('') + '…' : c.join(''); };

/** A Discord message as plain Yapyard text. `names` knows the server's channels and roles. Null for "x joined" and the like. */
export function textOf(m, names, deep = 0) {
  if (![0, 19, 20, 23].includes(m.type ?? 0)) return null;
  const people = new Map((m.mentions ?? []).map((u) => [u.id, nameOf(u)]));
  const plain = (t) => String(t ?? '').replace(/<@!?(\d+)>/g, (_, i) => '@' + (people.get(i) ?? 'someone')).replace(/<@&(\d+)>/g, (_, i) => '@' + (names.roles.get(i) ?? 'role')).replace(/<#(\d+)>/g, (_, i) => '#' + (names.channels.get(i) ?? 'channel'))
    .replace(/<a?:(\w{1,40}):\d+>/g, ':$1:').replace(/<\/([^:>]{1,100}):\d+>/g, '/$1').replace(/<t:(-?\d{1,12})(?::\w)?>/g, (_, s) => new Date(s * 1000).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' }));
  const out = [], ref = m.referenced_message, sent = m.message_snapshots?.[0]?.message;
  if (ref && !deep) out.push(`> ${nameOf(ref.author)}: ${line(textOf(ref, names, 1) || 'a file', 120)}`);
  if (sent) out.push('> Forwarded: ' + line(plain(sent.content) || 'a file', 1000));
  if (m.content) out.push(plain(m.content));
  if (m.poll) { const n = new Map((m.poll.results?.answer_counts ?? []).map((a) => [a.id, a.count])); out.push(`**${line(m.poll.question?.text, 300) || 'Poll'}**`, ...(m.poll.answers ?? []).map((a) => `- ${line(a.poll_media?.text, 80)} (${n.get(a.answer_id) ?? 0})`)); }
  for (const s of m.sticker_items ?? []) out.push(`[Sticker: ${line(s.name, 40)}]`);
  if (!m.content) for (const e of m.embeds ?? []) { const t = [e.title && `**${line(e.title, 250)}**`, e.description && plain(e.description), ...(e.fields ?? []).map((f) => `**${line(f.name, 250)}** ${plain(f.value)}`), e.url].filter(Boolean).join('\n'); if (t) out.push(t); }
  return out.join('\n');
}
/** A name for a link without a title: the last part of its address, or the website. */
const lastOf = (u) => { try { const x = new URL(u); return line(decodeURIComponent(/([^/]+)\/?$/.exec(x.pathname)?.[1] ?? ''), 190) || x.hostname; } catch { return 'Link'; } };
const sameVideo = (a, b) => { try { const id = youtube(a); return !!id && id === youtube(b); } catch { return false; } };
/** The previews Discord shows under a message: { u: link, c: title, o: site, pic: address of the picture or '' }. */
export function cardsOf(m, text) {
  const l = m.content ? links(text) : [], es = (m.embeds ?? []).filter((e) => typeof e?.url === 'string');
  return l.map((u, i) => {
    const e = es.find((x) => x.url === u) ?? es.find((x) => sameVideo(x.url, u)) ?? (es.length === l.length ? es[i] : null); if (!e) return null;
    const site = line(e.provider?.name, 40), by = line(e.author?.name, 36), t = e.thumbnail ?? e.image;
    return { u, c: line(e.title || e.description || by || lastOf(u), 190), o: by && by !== site ? `${site}${site ? ' · ' : ''}${by}` : site, pic: String(t?.proxy_url ?? '') };
  }).filter(Boolean);
}
const reactions = (m) => (m.reactions ?? []).filter((r) => !r.emoji?.id && isEmoji(r.emoji?.name) && r.count > 0).slice(0, 20).map((r) => [r.emoji.name, r.count]);

export class History {
  /** `fetch` reaches the internet. `api` and `files` are only changed by tests. */
  constructor({ fetch, api = 'https://discord.com/api/v10', files = /^https:\/\/(cdn\.discordapp\.com|media\.discordapp\.net|images-ext-\d+\.discordapp\.net)\//, wait = (ms) => new Promise((r) => setTimeout(r, ms)) }) {
    Object.assign(this, { fetch, api, fileAt: typeof files === 'string' ? new RegExp(files) : files, wait }); this.token = ''; this.state = { st: 'idle' };
  }
  forget() { this.token = ''; this.guild = null; }
  get busy() { return this.state.st === 'read' || this.state.st === 'save'; }

  async get(path) {
    for (let i = 0; i < 8; i++) {
      if (this.stopped) throw oops('Stopped.');
      let r; try { r = await this.fetch(this.api + path, { credentials: 'omit', redirect: 'error', headers: { Authorization: 'Bot ' + this.token, 'User-Agent': 'DiscordBot (https://tidysweepsoftware.com, 1)' }, signal: AbortSignal.timeout(20_000) }); } catch { if (i > 2) throw oops('Discord could not be reached. Check your internet connection and try again.'); await this.wait(1500); continue; }
      // Discord says how fast it may be asked. Going slower than that keeps the bot welcome.
      if (r.status === 429) { const b = await r.json().catch(() => ({})), s = Number(b.retry_after ?? r.headers.get('retry-after')) || 2; if (s > 120) throw oops('Discord asks this bot to wait for a while. Try again later.'); await this.wait(s * 1000 + 250); continue; }
      if (r.status >= 500) { await this.wait(1500); continue; }
      if (r.status === 401) throw oops('Discord does not accept this token. Press Reset Token on the Bot page and copy the new one.');
      if (r.status === 403 || r.status === 404) return null;
      if (!r.ok) throw oops(`Discord answered with an error (${r.status}). Try again later.`);
      if (r.headers.get('x-ratelimit-remaining') === '0') await this.wait(Math.min(10, Number(r.headers.get('x-ratelimit-reset-after')) || 1) * 1000);
      return r.json();
    }
    throw oops('Discord is too busy right now. Try again later.');
  }

  /** Looks at the bot: may it read messages, and which servers is it in? */
  async connect(token) {
    if (this.busy) throw oops('Messages are being brought over right now.');
    if (token !== undefined) { token = String(token).trim().replace(/^Bot\s+/i, ''); if (!/^[\w-]{20,40}\.[\w-]{4,12}\.[\w-]{20,60}$/.test(token)) throw oops('This is not a bot token. It is the long text that appears after pressing Reset Token on the Bot page.'); this.token = token; }
    if (!this.token) throw oops('Paste the token of your bot first.');
    this.stopped = false;
    try {
      const a = await this.get('/applications/@me'); if (!a || !isId(a.id)) throw oops('Discord did not answer as expected. Try again later.');
      const l = await this.get('/users/@me/guilds') ?? [];
      return { name: cleanName(a.name) || 'Your bot', page: `https://discord.com/developers/applications/${a.id}/bot`, content: !!(Number(a.flags) & CONTENT), invite: `https://discord.com/oauth2/authorize?client_id=${a.id}&scope=bot&permissions=${RIGHTS}`, servers: l.filter((g) => isId(g?.id)).map((g) => ({ id: g.id, name: String(g.name ?? '').slice(0, 100) })) };
    } catch (e) { if (/accept this token/.test(e.message)) this.forget(); throw e; }
  }
  /** The text channels of one server, in Discord's order. `hidden` ones are not open to everyone there. */
  async channels(id) {
    if (this.busy || !isId(id)) throw oops('Choose a server.');
    const g = await this.get('/guilds/' + id), l = g && await this.get(`/guilds/${id}/channels`); if (!l) throw oops('The bot is not in this server any more.');
    const base = big(g.roles?.find((r) => r.id === id)?.permissions), pos = (a, b) => (a.position ?? 0) - (b.position ?? 0);
    const open = (c) => { if (base & ADMIN) return true; const o = (c.permission_overwrites ?? []).find((x) => x.id === id); return !!(((base & ~big(o?.deny)) | big(o?.allow)) & VIEW); };
    const cats = [null, ...l.filter((c) => c.type === 4).sort(pos)], channels = [];
    for (const cat of cats) for (const c of l.filter((x) => (x.type === 0 || x.type === 5) && isId(x.id) && (x.parent_id ?? null) === (cat?.id ?? null)).sort(pos)) channels.push({ id: c.id, name: String(c.name ?? ''), cat: cat ? String(cat.name ?? '') : '', hidden: !open(c) });
    this.guild = { id, channels, names: { channels: new Map(l.map((c) => [c.id, String(c.name ?? '')])), roles: new Map((g.roles ?? []).map((r) => [r.id, String(r.name ?? '').replace(/^@/, '')])) } };
    return { channels, left: [l.some((c) => c.type === 15 || c.type === 16) && 'forums', 'threads'].filter(Boolean) };
  }

  /** Brings the chosen channels over. `to` puts things into Yapyard: has(ch), bare(ch), channel(c), file(bytes, name), picture(bytes), save(ch, list). */
  start({ ids, days, files }, to) {
    if (this.busy) throw oops('Messages are being brought over right now.');
    const list = this.guild?.channels.filter((c) => ids.includes(c.id)) ?? []; if (!list.length) throw oops('Choose at least one channel.');
    this.stopped = false; this.state = { st: 'read', n: 0, part: 0 };
    return this.run(list, Date.now() - Math.min(365, Math.max(1, Number(days) || 30)) * 864e5, !!files, to)
      .catch((e) => { if (!e.shown) console.error(e.message); this.state = { ...this.state, st: 'bad', err: this.stopped ? '' : e.shown ? e.message : 'Something went wrong. What is already here stays. You can start again, and nothing comes twice.' }; })
      .finally(() => this.forget());
  }
  stop() { this.stopped = true; }

  async run(list, from, files, to) {
    const all = list.map((c) => ({ c, l: [], done: false, cut: false })), closed = []; let n = 0;
    // One page of every channel in turn, newest first. If there is too much, every channel keeps its newest part.
    while (all.some((x) => !x.done)) for (const x of all) if (!x.done) {
      if (n >= MAX.messages) { x.done = x.cut = true; continue; }
      const last = x.l.at(-1)?.id, page = await this.get(`/channels/${x.c.id}/messages?limit=100${last ? '&before=' + last : ''}`);
      if (!Array.isArray(page)) { x.done = true; if (!x.l.length) closed.push(x.c.name); continue; }
      for (const m of page) if (isId(m?.id) && timeOf(m.id) >= from) { x.l.push(m); n++; } else x.done = true;
      if (page.length < 100) x.done = true;
      this.state = { st: 'read', n, part: 0 };
    }
    let at = 0, kept = 0, pics = 0, bytes = 0, missed = 0, twice = 0, fixed = 0;
    for (const x of all) {
      if (!x.l.length) continue;
      const ch = to.channel(x.c), has = to.has(ch), bare = to.bare(ch); let batch = [];
      const put = async () => { if (batch.length) to.save(ch, batch); const f = batch.filter((m) => m.swap).length; fixed += f; kept += batch.length - f; batch = []; this.state = { st: 'save', n, part: at / n, pics }; await this.wait(5); };
      for (const m of x.l.reverse()) {
        if (this.stopped) { await put(); throw oops('Stopped.'); }
        at++; const ts = timeOf(m.id); let t = textOf(m, this.guild.names); if (t === null) continue;
        // Messages that came without link previews before are put in again with them. Everything else comes only once.
        const cards = cardsOf(m, t), old = cards.length ? bare.get(ts) : null; if (has.has(ts) && !old) { twice++; continue; }
        const fs = [], lost = missed;
        for (const a of (m.attachments ?? []).slice(0, 10)) {
          let f = null; if (files && a.size <= MAX.file && bytes + a.size <= MAX.files) f = await this.file(a, to); if (f) { fs.push({ key: f.key, w: Number(a.width) || 0, l: Number(a.height) || 0 }); bytes += a.size; pics++; }
          else { missed++; t += `${t ? '\n' : ''}[File not copied: ${line(a.filename, 80)}, ${size(Number(a.size) || 0)}]`; }
        }
        if (old && fs.length < old.files) { for (const f of fs) to.drop(f.key); missed = lost; twice++; continue; } // a picture that is here already must not get lost
        for (const { pic, ...c } of cards.slice(0, 10 - fs.length)) { const p = files && pic && bytes < MAX.files ? await this.file({ url: pic }, { file: to.picture }) : null; if (p) bytes += p.size ?? 0; fs.push(p ? { ...c, key: p.key, w: p.w, l: p.l } : c); }
        if (t || fs.length) batch.push({ name: nameOf(m.author), ts, x: t, files: fs, re: reactions(m), ...(old ? { swap: old.id } : {}) });
        if (batch.length >= 100 || fs.length) await put();
      }
      await put();
    }
    this.state = { st: 'done', n: kept, pics, missed, twice, fixed, closed, cut: all.filter((x) => x.cut).map((x) => x.c.name) };
  }
  async file(a, to) {
    if (typeof a.url !== 'string' || !this.fileAt.test(a.url)) return null;
    for (let i = 0; i < 2; i++) try {
      const r = await this.fetch(a.url, { credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(60_000) }); if (!r.ok) return null;
      const b = Buffer.from(await r.arrayBuffer()); if (b.length > MAX.file) return null; return await to.file(b, String(a.filename ?? 'file'));
    } catch (e) { if (this.stopped || e.shown) return null; await this.wait(800); }
    return null;
  }
}
