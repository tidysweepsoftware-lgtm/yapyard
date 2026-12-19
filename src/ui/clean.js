// Noise canceling. Runs in its own thread, so it never makes the window stutter. Sound comes in pieces of one step and goes back the same way.
//   strong: DPDFNet-2, 48 kHz (Ceva, Apache-2.0)        light: FastEnhancer-S, 48 kHz (aask1357, MIT)
import * as ort from 'onnxruntime-web/wasm';
import { fft } from './fft.js';
import { KINDS } from './kinds.js';

export { KINDS };

async function open(kind, get) {
  ort.env.wasm.numThreads = 1; ort.env.wasm.wasmBinary = await get('ort.wasm');
  return ort.InferenceSession.create(new Uint8Array(await get(KINDS[kind].file)), { executionProviders: ['wasm'], graphOptimizationLevel: 'all' });
}
const T = (a, d) => new ort.Tensor('float32', a, d);

/** Gives back a function that cleans one step of sound. `get` reads a file that comes with the app. */
export async function cleaner(kind, get) {
  const s = await open(kind, get);
  if (kind === 'light') {
    const first = () => s.inputNames.slice(1).map((n, i) => { const d = s.inputMetadata[i + 1].shape.map(Number); return T(new Float32Array(d.reduce((a, b) => a * b)), d); });
    let mem = first(), size = KINDS.light.hop;
    return async (x) => { const r = await s.run({ wav_in: T(x, [1, size]), ...Object.fromEntries(mem.map((m, i) => [s.inputNames[i + 1], m])) }); mem = mem.map((_, i) => r[s.outputNames[i + 1]]); return r.wav_out.data; };
  }
  const N = 960, H = 480, start = JSON.parse(new TextDecoder().decode(await get('strong.json'))), f = fft(N), win = Float32Array.from({ length: N }, (_, n) => Math.sin(Math.PI / 2 * Math.sin(Math.PI * (n + 0.5) / N) ** 2));
  let mem = new Float32Array(start.size); mem.set(start.erb); mem.set(start.spec, start.erb.length); mem = T(mem, [start.size]);
  const last = new Float32Array(N), tail = new Float32Array(H), re = new Float64Array(N), im = new Float64Array(N);
  return async (x) => {
    last.copyWithin(0, H); last.set(x, H);
    for (let i = 0; i < N; i++) { re[i] = last[i] * win[i]; im[i] = 0; }
    f(re, im); const spec = new Float32Array((H + 1) * 2); for (let i = 0; i <= H; i++) { spec[2 * i] = re[i]; spec[2 * i + 1] = im[i]; }
    const r = await s.run({ spec: T(spec, [1, 1, H + 1, 2]), state_in: mem }); mem = r.state_out; const e = r.spec_e.data;
    // Back to sound. With swapped parts, the same transform runs the other way.
    for (let i = 0; i <= H; i++) { re[i] = e[2 * i + 1]; im[i] = e[2 * i]; } im[0] = e[0]; re[0] = re[H] = 0;
    for (let i = 1; i < H; i++) { re[N - i] = -re[i]; im[N - i] = im[i]; }
    f(re, im); const out = new Float32Array(H);
    for (let i = 0; i < H; i++) { out[i] = tail[i] + im[i] / N * win[i]; tail[i] = im[i + H] / N * win[i + H]; }
    return out;
  };
}

/* ---- as a worker ---- */
if (typeof WorkerGlobalScope !== 'undefined' && self instanceof WorkerGlobalScope) self.onmessage = async ({ data: { kind, port } }) => {
  const get = async (n) => (await fetch(new URL('noise/' + n, self.location.href))).arrayBuffer(), step = 1000 * KINDS[kind].hop / 48000;
  let run; try { run = await cleaner(kind, get); await run(new Float32Array(KINDS[kind].hop)); } catch (e) { return self.postMessage({ bad: String(e?.message ?? e) }); }
  const line = []; let busy = false, spent = 0, n = 0;
  const work = async () => {
    if (busy) return; busy = true;
    try {
      while (line.length) {
        // Far behind: skip to now, or the delay would keep growing.
        if (line.length > 12) line.splice(0, line.length - 2);
        const t = performance.now(), y = Float32Array.from(await run(line.shift())); spent += performance.now() - t; port.postMessage(y, [y.buffer]);
        if (++n === 200) { self.postMessage({ load: spent / n / step }); spent = n = 0; }
      }
    } catch (e) { self.postMessage({ bad: String(e?.message ?? e) }); }
    busy = false;
  };
  port.onmessage = ({ data }) => { line.push(data); work(); };
  self.postMessage({ ready: true });
};
