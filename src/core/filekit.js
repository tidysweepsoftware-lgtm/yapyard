// Small tools for files: safe names, what a file really is, and taking private details out of photos.
import { b64, sha } from './crypto.js';

export const PIECE = 1 << 20, MAX_FILE = 10 * 2 ** 30, MAX_FILES = 10;
/** A file's id is made from its size and the fingerprints of all its pieces, so every piece can be checked alone. */
export const fileId = (size, list) => b64(sha(Buffer.concat([Buffer.from(`p2pchat-file-1|${size}|`), list])));
export const pieces = (size) => Math.ceil(size / PIECE);

/** A name that is safe on Windows and cannot pretend to be another type with hidden characters. */
export function fileName(n) {
  n = String(n ?? '').normalize('NFC').replace(/[\u0000-\u001f\u007f-\u009f\u00ad\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, '').replace(/[<>:"/\\|?*]/g, '_').replace(/\s+/g, ' ').replace(/^\s+|[. ]+$/g, '');
  const dot = n.lastIndexOf('.'), ext = dot > 0 && n.length - dot <= 12 ? n.slice(dot) : '', base = [...(ext ? n.slice(0, dot) : n)].slice(0, 110).join('').trim();
  n = (base || 'file') + ext;
  return /^(con|prn|aux|nul|com\d|lpt\d)(\.|$)/i.test(n) ? '_' + n : n;
}

const TYPES = ['image/png', 'image/jpeg', 'image/gif', 'image/webp', 'image/avif', 'video/mp4', 'video/webm', 'audio/mpeg', 'audio/mp4', 'audio/ogg', 'audio/wav', 'audio/flac'];
/** The type from the first bytes, only for kinds the app shows itself. Everything else is '' and stays a plain file. */
export function sniff(b) {
  const s = (a, z) => b.toString('latin1', a, z);
  if (b.length < 12) return '';
  if (s(0, 8) === '\x89PNG\r\n\x1a\n') return 'image/png';
  if (b[0] === 0xff && b[1] === 0xd8 && b[2] === 0xff) return 'image/jpeg';
  if (/^GIF8[79]a$/.test(s(0, 6))) return 'image/gif';
  if (s(0, 4) === 'RIFF') return { WEBP: 'image/webp', WAVE: 'audio/wav' }[s(8, 12)] ?? '';
  if (s(4, 8) === 'ftyp') { const k = s(8, 12); return /^avi[fs]$/.test(k) ? 'image/avif' : /^(hei|hev|mif|msf)/.test(k) ? '' : /^M4[AB] /.test(k) ? 'audio/mp4' : 'video/mp4'; }
  if (b.readUInt32BE(0) === 0x1a45dfa3) return 'video/webm';
  if (s(0, 3) === 'ID3' || (b[0] === 0xff && (b[1] & 0xe6) === 0xe2)) return 'audio/mpeg';
  return { OggS: 'audio/ogg', fLaC: 'audio/flac' }[s(0, 4)] ?? '';
}

const side = (v) => Number.isInteger(v) && v > 0 && v <= 20000 ? v : 0;
export const ONLINE = /^https:\/\/static\.klipy\.com\/[\w./-]{1,200}\.(webp|gif)$/;
const line = (t, n) => typeof t === 'string' ? [...t.replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g, ' ').replace(/\s+/g, ' ').trim()].slice(0, n).join('') : '';
/** A link preview: the link `u`, its title `c` and its site `o`. With a picture it is also a file, so older versions show that. */
export function readCard(f) { if (typeof f?.u !== 'string' || f.u.length > 1000 || !/^https?:\/\/[^\s<>"]+$/i.test(f.u) || !URL.canParse(f.u)) return null; const c = line(f.c, 200); return c ? { u: f.u, c, o: line(f.o, 80) } : null; }
/** Reads the file list someone else put in a message. Anything odd is left out. */
export function readEntries(l, max) {
  if (!Array.isArray(l)) return [];
  return l.slice(0, Math.min(max, MAX_FILES)).map((f) => {
    if (!f || typeof f !== 'object') return null;
    const w = side(f.w), t = side(f.l), size = w && t ? { w, l: t } : { w: 0, l: 0 };
    if (typeof f.g === 'string') return ONLINE.test(f.g) && !f.g.includes('..') ? { g: f.g, n: fileName(f.n), ...size } : null;
    const card = readCard(f); if (card && f.h === undefined) return { n: card.c, ...card };
    if (typeof f.h !== 'string' || !/^[\w-]{43}$/.test(f.h) || !Number.isSafeInteger(f.s) || f.s < 0 || f.s > MAX_FILE) return null;
    return { n: fileName(f.n), s: f.s, h: f.h, t: TYPES.includes(f.t) ? f.t : '', ...size, ...(/^image\//.test(f.t) && card) };
  });
}

/* ---- photos carry where and when they were taken. That is nobody's business. ---- */
/** Returns the picture without its private details, or the same bytes when there is nothing to take out. */
export function cleanPhoto(b, type, strict = false) {
  try { return type === 'image/jpeg' ? jpeg(b) : type === 'image/png' ? png(b) : type === 'image/webp' ? webp(b) : b; } catch { return strict ? null : b; }
}
function turned(exif) {
  const t = exif.subarray(6), le = t.toString('latin1', 0, 2) === 'II', u16 = (o) => le ? t.readUInt16LE(o) : t.readUInt16BE(o), at = le ? t.readUInt32LE(4) : t.readUInt32BE(4);
  for (let i = 0, n = u16(at); i < n; i++) { const o = at + 2 + i * 12; if (u16(o) === 0x112) { const v = u16(o + 8); return v >= 2 && v <= 8 ? v : 0; } }
  return 0;
}
function jpeg(b) {
  const keep = []; let i = 2, turn = 0;
  for (;;) {
    if (b[i] !== 0xff) throw new Error('not a marker');
    while (b[i + 1] === 0xff) i++;
    const k = b[i + 1];
    if (k === 0xd9) { keep.push(b.subarray(i, i + 2)); break; } // anything after the end is a second copy or hidden data
    const len = b.readUInt16BE(i + 2), seg = b.subarray(i, i + 2 + len); if (len < 2 || seg.length !== len + 2) throw new Error('cut off');
    const head = seg.toString('latin1', 4, 10);
    if (k === 0xe1) { if (head.startsWith('Exif\0')) try { turn = turned(seg.subarray(4)); } catch {} }
    else if (k === 0xe0 && head.startsWith('JFIF\0')) {
      // Keep JFIF density but remove any thumbnail, including its dimensions.
      if (seg.length >= 18) {
        const hdr = Buffer.from(seg.subarray(0, 18));
        hdr.writeUInt16BE(16, 2); hdr[16] = hdr[17] = 0; keep.push(hdr);
      } else if (seg.length === 9) keep.push(seg);
    } else if ((k === 0xe2 && seg.toString('latin1', 4, 16) === 'ICC_PROFILE\0') ||
               (k === 0xee && head.startsWith('Adobe') && seg.length === 16) ||
               ((k < 0xe0 || k > 0xef) && k !== 0xfe)) keep.push(seg);
    i += len + 2;
    if (k === 0xda) { const from = i; for (;;) { i = b.indexOf(0xff, i); if (i < 0 || i + 1 >= b.length) throw new Error('cut off'); const n = b[i + 1]; if (n === 0 || (n >= 0xd0 && n <= 0xd7)) i += 2; else if (n === 0xff) i++; else break; } keep.push(b.subarray(from, i)); }
  }
  // Which way up the photo goes is the one detail worth keeping.
  const up = turn ? [Buffer.from([0xff, 0xe1, 0, 34, ...Buffer.from('Exif\0\0MM\0*'), 0, 0, 0, 8, 0, 1, 1, 0x12, 0, 3, 0, 0, 0, 1, 0, turn, 0, 0, 0, 0, 0, 0])] : [];
  return Buffer.concat([b.subarray(0, 2), ...up, ...keep]);
}
function png(b) {
  const keep = [b.subarray(0, 8)];
  for (let i = 8; ;) { const end = i + 12 + b.readUInt32BE(i), k = b.toString('latin1', i + 4, i + 8); if (end > b.length) throw new Error('cut off'); if (!['eXIf', 'tEXt', 'iTXt', 'zTXt', 'tIME'].includes(k)) keep.push(b.subarray(i, end)); i = end; if (k === 'IEND') return Buffer.concat(keep); }
}
function webp(b) {
  const keep = [];
  for (let i = 12; i + 8 <= b.length;) {
    const len = b.readUInt32LE(i + 4), end = i + 8 + len + (len & 1), k = b.toString('latin1', i, i + 4); if (end > b.length) throw new Error('cut off');
    if (k === 'VP8X') { const c = Buffer.from(b.subarray(i, end)); c[8] &= ~0x0c; keep.push(c); } else if (k !== 'EXIF' && k !== 'XMP ') keep.push(b.subarray(i, end));
    i = end;
  }
  const body = Buffer.concat(keep), head = Buffer.from(b.subarray(0, 12)); head.writeUInt32LE(body.length + 4, 4); return Buffer.concat([head, body]);
}

/** Reads the answer of the online GIF search. Paid results are left out. */
export function readGifs(j) {
  const l = j?.result === true && Array.isArray(j.data?.data) ? j.data.data : [];
  const pick = (f, ks) => { for (const k of ks) for (const t of ['webp', 'gif']) { const v = f?.[k]?.[t]; if (v && ONLINE.test(v.url)) return v; } return null; };
  return { more: !!j?.data?.has_next, list: l.filter((g) => g?.type === 'gif').map((g) => { const big = pick(g.file, ['md', 'hd', 'sm']), small = pick(g.file, ['sm', 'xs', 'md']); return big && small && { g: big.url, small: small.url, w: side(big.width), l: side(big.height), n: fileName(g.title || 'GIF') }; }).filter(Boolean) };
}
