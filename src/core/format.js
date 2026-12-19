// Reads the marks people put in a message, the way Discord does, and returns a tree of plain parts. Nothing here makes HTML.
//   ```ansi with \x1b[1;31m colors```  `code`  **bold**  *italic*  __underline__  ~~strike~~  ||spoiler||  > quote  # heading
const ESC = /(?:[\x1b\u241b]|\\e|\\u001b|\\x1b|\\033)\[([\d;]{0,40})m/g;
const URL_ = /https?:\/\/[^\s<>"]+[^\s<>".,;:!?)\]'*~|]/;
const MARKS = new RegExp(['\\\\([*_~`|\\\\])', '`([^`\\n]+)`', `(${URL_.source})`, '\\|\\|([^|]+(?:\\|[^|]+)*)\\|\\|', '\\*\\*([^*]+(?:\\*[^*]+)*?\\*?)\\*\\*(?!\\*)', '__([^_]+(?:_[^_]+)*?_?)__(?!_)', '~~([^~]+)~~', '\\*(?![\\s*])([^*\\n]*[^\\s*])\\*(?!\\*)', '(?<![\\w_])_(?![\\s_])([^_\\n]*[^\\s_])_(?![\\w_])'].join('|'), 'g');
const KINDS = [null, 'esc', 'code', 'a', 'spoiler', 'b', 'u', 's', 'i', 'i'];

/** Text with color codes as [{ x, c, bg, b, u }]. Colors are 0 to 7, like in a terminal. */
export function ansi(x) {
  const out = []; let now = {}, at = 0; const put = (t) => { if (t) out.push({ ...now, x: t }); };
  for (const m of x.matchAll(ESC)) {
    put(x.slice(at, m.index)); at = m.index + m[0].length;
    for (const n of (m[1] || '0').split(';').map(Number)) {
      if (n === 0) now = {}; else if (n === 1) now = { ...now, b: true }; else if (n === 4) now = { ...now, u: true }; else if (n === 22) now = { ...now, b: false }; else if (n === 24) now = { ...now, u: false };
      else if (n === 39) now = { ...now, c: undefined }; else if (n === 49) now = { ...now, bg: undefined };
      else if ((n >= 30 && n <= 37) || (n >= 90 && n <= 97)) now = { ...now, c: n % 10 }; else if ((n >= 40 && n <= 47) || (n >= 100 && n <= 107)) now = { ...now, bg: n % 10 };
    }
  }
  put(x.slice(at)); return out;
}
function inline(x, deep = 0) {
  if (deep > 5) return [x]; const out = []; let at = 0;
  for (const m of x.matchAll(MARKS)) {
    if (m.index > at) out.push(x.slice(at, m.index)); at = m.index + m[0].length; const i = m.findIndex((v, k) => k > 0 && v !== undefined), t = KINDS[i];
    out.push(t === 'esc' ? m[i] : t === 'code' || t === 'a' ? { t, x: m[i] } : { t, kids: inline(m[i], deep + 1) });
  }
  if (at < x.length) out.push(x.slice(at)); return out;
}
/** Quotes and headings are whole lines. */
function lines(x) {
  const out = []; let run = [], quote = []; const flush = () => { if (run.length) out.push(...inline(run.join('\n'))); run = []; }, endQuote = () => { if (quote.length) out.push({ t: 'q', kids: inline(quote.join('\n')) }); quote = []; };
  for (const l of x.split('\n')) {
    const q = /^> (.*)$/.exec(l), h = /^(#{1,3}) +(\S.*)$/.exec(l);
    if (q) { flush(); quote.push(q[1]); } else { endQuote(); if (h) { flush(); out.push({ t: 'h' + h[1].length, kids: inline(h[2]) }); } else run.push(l); }
  }
  flush(); endQuote(); return out;
}
export function parse(x) {
  const out = []; let at = 0;
  for (const m of x.matchAll(/```(?:([\w+#.-]{1,20})\n)?([\s\S]*?)```/g)) {
    const body = m[2].replace(/^\n+|\s+$/g, ''); if (!body) continue;
    const before = x.slice(at, m.index).replace(/\n$/, ''); if (before) out.push(...lines(before));
    const lang = (m[1] ?? '').toLowerCase(); out.push({ t: 'pre', lang, kids: lang === 'ansi' ? ansi(body) : [{ x: body }] }); at = m.index + m[0].length; if (x[at] === '\n') at++;
  }
  if (at < x.length) out.push(...lines(x.slice(at))); return out;
}
/** The links in a message that get a preview. Links in code and spoilers do not. */
export function links(x) { const out = new Set(), f = (l) => { for (const p of l) if (p.t === 'a') { if (p.x.length <= 1000) out.add(p.x); } else if (p.kids && p.t !== 'pre' && p.t !== 'spoiler') f(p.kids); }; f(parse(x)); return [...out].slice(0, 3); }
/** Finds @Name for the given names, the longest name first, and @everyone. */
export const atNames = (names) => new RegExp(`(?<![\\p{L}\\p{N}_@.])@(${[...new Set(names), 'everyone'].filter(Boolean).sort((a, b) => b.length - a.length).map((n) => n.replace(/[\\^$.*+?()[\]{}|/-]/g, '\\$&')).join('|')})(?![\\p{L}\\p{N}_])`, 'giu');
/** Is this person mentioned? Not in code, like in the chat itself. */
export function mentions(x, names, me) {
  if (!x?.includes('@')) return false; const re = names instanceof RegExp ? names : atNames(names), mine = me?.toLowerCase();
  const f = (l) => l.some((p) => typeof p === 'string' ? [...p.matchAll(re)].some((m) => [mine, 'everyone'].includes(m[1].toLowerCase())) : p.kids && p.t !== 'pre' && f(p.kids)); return f(parse(x));
}
/** Only the words, for notifications. */
export const words = (x) => { const f = (l) => l.map((p) => typeof p === 'string' ? p : p.t === 'spoiler' ? '(spoiler)' : p.kids ? f(p.kids) + (/^(pre|q|h\d)$/.test(p.t) ? '\n' : '') : p.x).join(''); return f(parse(x)).trim(); };
/** The video's id, for every kind of YouTube link. */
export function youtube(url) {
  const u = new URL(url), h = u.hostname.replace(/^(www|m|music)\./, ''), id = h === 'youtu.be' ? u.pathname.slice(1) : h === 'youtube.com' ? u.searchParams.get('v') ?? /^\/(?:shorts|live|embed)\/([^/]+)/.exec(u.pathname)?.[1] : '';
  return /^[\w-]{11}$/.test(id ?? '') ? id : '';
}
/** The address of YouTube's own player for a link, or nothing. A start time in the link is kept. */
export function player(url) {
  let id, at; try { id = youtube(url); at = /^(?:(\d+)h)?(?:(\d+)m)?(?:(\d+)s?)?$/.exec(new URL(url).searchParams.get('t') ?? new URL(url).searchParams.get('start') ?? ''); } catch { return ''; } if (!id) return '';
  const s = at ? (+at[1] || 0) * 3600 + (+at[2] || 0) * 60 + (+at[3] || 0) : 0; return `https://www.youtube-nocookie.com/embed/${id}?autoplay=1&rel=0${s ? '&start=' + s : ''}`;
}
