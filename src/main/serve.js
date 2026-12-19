// Lets the window show pictures, videos and sounds by message, never by path. Addresses look like yapfile://f/m/<server>/<message>/<number>.
import fs from 'node:fs';
import { Readable } from 'node:stream';

export function serve(files, req) {
  const no = (status) => new Response(null, { status });
  let kind, rest; try { [kind, ...rest] = new URL(req.url).pathname.slice(1).split('/').map(decodeURIComponent); } catch { return no(400); }
  const row = files.source(kind, ...rest); if (!row) return no(404);
  const head = { 'Content-Type': row.type, 'X-Content-Type-Options': 'nosniff', 'Content-Security-Policy': "default-src 'none'", 'Accept-Ranges': 'bytes', 'Cache-Control': 'no-store' };
  // Players ask for parts, so people can jump around in a video.
  const m = /^bytes=(\d*)-(\d*)$/.exec(req.headers.get('range') ?? ''); let a = 0, z = row.size - 1;
  if (m && (m[1] || m[2])) { if (m[1]) { a = +m[1]; if (m[2]) z = Math.min(z, +m[2]); } else a = Math.max(0, row.size - +m[2]); if (a > z) return new Response(null, { status: 416, headers: { 'Content-Range': `bytes */${row.size}` } }); head['Content-Range'] = `bytes ${a}-${z}/${row.size}`; }
  head['Content-Length'] = String(z - a + 1);
  const s = fs.createReadStream(row.path, { start: a, end: z }); s.on('error', () => {});
  return new Response(Readable.toWeb(s), { status: m ? 206 : 200, headers: head });
}
