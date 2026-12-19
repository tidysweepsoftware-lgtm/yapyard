// The tiles of a call: everyone fits, at every window size. Prints the sizes.
import * as esbuild from 'esbuild'; import fs from 'node:fs';
const src = fs.readFileSync('src/ui/call.jsx', 'utf8'), fn = src.slice(src.indexOf('export function fit'), src.indexOf('function Tiles')); const { fit } = await import('data:text/javascript,' + encodeURIComponent(fn));
for (const [w, h] of [[716, 625], [340, 420], [1500, 900], [2200, 1250], [480, 300]]) { const l = []; for (let n = 1; n <= 10; n++) { const t = fit(n, w, h), rows = Math.ceil(n / t.cols); if (t.cols * t.w + (t.cols - 1) * 12 > w || rows * t.h + (rows - 1) * 12 > h) throw new Error(`does not fit: ${n} in ${w}x${h}`); l.push(`${t.cols}x${rows}:${t.w}`); } console.log(w + 'x' + h, l.join(' ')); }
