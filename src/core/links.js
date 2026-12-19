// Link previews. The sender's PC reads the page once and sends title and picture along, so friends who only read a message never contact the website.
import dns from 'node:dns/promises';
import net from 'node:net';

const inside = new net.BlockList();
for (const [a, n] of [['0.0.0.0', 8], ['10.0.0.0', 8], ['100.64.0.0', 10], ['127.0.0.0', 8], ['169.254.0.0', 16], ['172.16.0.0', 12], ['192.168.0.0', 16], ['224.0.0.0', 3]]) inside.addSubnet(a, n, 'ipv4');
for (const [a, n] of [['::', 127], ['fc00::', 7], ['fe80::', 10], ['ff00::', 8]]) inside.addSubnet(a, n, 'ipv6');
/** Addresses at home or at work are never read, so a preview cannot show a friend what is in this network. */
export const isInside = (ip) => { const v4 = /^::ffff:(\d+\.\d+\.\d+\.\d+)$/i.exec(ip)?.[1] ?? ip; return inside.check(v4, net.isIPv6(v4) ? 'ipv6' : 'ipv4'); };
async function open(url, { accept, max, cut }, o) {
  let u = new URL(url);
  for (let i = 0; i < 5; i++) {
    if (!/^https?:$/.test(u.protocol) || u.username || u.password) return null;
    const host = u.hostname.replace(/^\[|\]$/g, ''), ips = net.isIP(host) ? [host] : (await o.lookup(host)).map((x) => x.address); if (!ips.length || ips.some(isInside)) return null;
    const r = await o.fetch(u.href, { redirect: 'manual', credentials: 'omit', signal: AbortSignal.timeout(6000), headers: { accept, 'accept-language': 'en', 'user-agent': 'Mozilla/5.0 (compatible; LinkPreview/1.0)' } });
    if (r.status >= 300 && r.status < 400 && r.headers.get('location')) { r.body?.cancel().catch(() => {}); u = new URL(r.headers.get('location'), u); continue; }
    if (!r.ok || !r.body) return null;
    const list = []; let n = 0; for await (const b of r.body) { list.push(b); n += b.length; if (n > max) { if (!cut) return null; break; } }
    return { url: u, type: r.headers.get('content-type') ?? '', data: Buffer.concat(list) };
  }
  return null;
}
const NAMED = { amp: '&', lt: '<', gt: '>', quot: '"', apos: "'", nbsp: ' ' };
const plain = (t) => t?.replace(/&(?:#(\d{1,7})|#x([\da-f]{1,6})|(\w{2,6}));/gi, (m, d, h, n) => { if (n) return NAMED[n.toLowerCase()] ?? m; const c = d ? +d : parseInt(h, 16); return c > 0 && c < 0x110000 ? String.fromCodePoint(c) : ''; }).replace(/\s+/g, ' ').trim();
/** Title, site and picture a page gives for previews. */
export function readPage(html) {
  const meta = {}; for (const [tag] of html.matchAll(/<meta\s[^>]*>/gi)) {
    const at = {}; for (const m of tag.matchAll(/([\w:-]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'>]+))/g)) at[m[1].toLowerCase()] = m[2] ?? m[3] ?? m[4];
    const k = (at.property ?? at.name)?.toLowerCase(); if (k && at.content && !(k in meta)) meta[k] = plain(at.content);
  }
  return { c: meta['og:title'] || meta['twitter:title'] || plain(/<title[^>]*>([^<]*)/i.exec(html)?.[1]) || '', o: meta['og:site_name'] || '', pic: meta['og:image:secure_url'] || meta['og:image'] || meta['twitter:image'] || '' };
}
/** The video's id, for every kind of YouTube link. */
export function youtube(url) {
  const u = new URL(url), h = u.hostname.replace(/^(www|m|music)\./, ''), id = h === 'youtu.be' ? u.pathname.slice(1) : h === 'youtube.com' ? u.searchParams.get('v') ?? /^\/(?:shorts|live|embed)\/([^/]+)/.exec(u.pathname)?.[1] : '';
  return /^[\w-]{11}$/.test(id ?? '') ? id : '';
}
/** Gives { u, c: title, o: site, img: picture bytes or null }, or null when there is nothing to show. */
export async function readLink(url, o = {}) {
  o = { fetch: globalThis.fetch, lookup: (h) => dns.lookup(h, { all: true }), ...o };
  const picture = async (p) => { try { return (await open(p, { accept: 'image/jpeg,image/png,image/webp;q=0.8', max: 6e6 }, o))?.data ?? null; } catch { return null; } };
  try {
    const id = youtube(url);
    if (id) {
      const r = await open('https://www.youtube.com/oembed?format=json&url=' + encodeURIComponent('https://www.youtube.com/watch?v=' + id), { accept: 'application/json', max: 1e5 }, o), j = r && JSON.parse(r.data.toString('utf8')); if (!j?.title) return null;
      return { u: url, c: j.title, o: j.author_name ? `YouTube · ${j.author_name}` : 'YouTube', img: await picture(`https://i.ytimg.com/vi/${id}/hq720.jpg`) ?? await picture(`https://i.ytimg.com/vi/${id}/mqdefault.jpg`) };
    }
    const r = await open(url, { accept: 'text/html,application/xhtml+xml', max: 1.5e6, cut: true }, o); if (!r || !/html/i.test(r.type)) return null;
    let enc = /charset=["']?([\w-]+)/i.exec(r.type)?.[1] ?? /<meta[^>]+charset=["']?([\w-]+)/i.exec(r.data.toString('latin1', 0, 2048))?.[1] ?? 'utf-8', text; try { text = new TextDecoder(enc).decode(r.data); } catch { text = r.data.toString('utf8'); }
    const p = readPage(text); if (!p.c) return null; let pic = null; try { pic = p.pic && new URL(p.pic, r.url).href; } catch { /* no usable picture */ }
    return { u: url, c: p.c, o: p.o, img: pic ? await picture(pic) : null };
  } catch { return null; }
}
