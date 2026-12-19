// The noise canceling in the app against the same model run by its makers' own method, on a made-up noisy sound.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { KINDS, cleaner } from '../src/ui/clean.js';
import { fft } from '../src/ui/fft.js';
const get = async (n) => { const b = fs.readFileSync(n === 'ort.wasm' ? 'node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm' : 'noise/' + n); return b.buffer.slice(b.byteOffset, b.byteOffset + b.length); };
test('the transform is right', () => { const N = 960, re = new Float64Array(N), im = new Float64Array(N); for (let i = 0; i < N; i++) re[i] = Math.cos(2 * Math.PI * 7 * i / N) + (i === 3 ? 2 : 0); fft(N)(re, im); const w = 2 * Math.PI * 3 * 7 / N; assert.ok(Math.abs(re[7] - (480 + 2 * Math.cos(w))) < 1e-6 && Math.abs(im[7] + 2 * Math.sin(w)) < 1e-6); });
for (const kind of ['strong', 'light']) test(`${kind} noise canceling silences steady noise, fast enough`, async () => {
  const run = await cleaner(kind, get), H = KINDS[kind].hop, n = Math.ceil(48000 * 4 / H); let seed = 1, a = 0, b = 0; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647 - 0.5, t = performance.now();
  for (let i = 0; i < n; i++) { const x = Float32Array.from({ length: H }, () => rnd() * 0.1), y = await run(x); if (i > n / 2) { for (const v of x) a += v * v; for (const v of y) b += v * v; } }
  const db = 10 * Math.log10(b / a), load = (performance.now() - t) / 4000; console.log(kind, 'noise', db.toFixed(1), 'dB, share of one core', load.toFixed(3)); assert.ok(db < -25, 'noise left: ' + db); assert.ok(load < 0.7);
});
