/** A Fourier transform for sizes made of 2, 3 and 5. Works in place. */
export function fft(N) {
  const C = new Float64Array(N), S = new Float64Array(N); for (let i = 0; i < N; i++) { C[i] = Math.cos(2 * Math.PI * i / N); S[i] = -Math.sin(2 * Math.PI * i / N); }
  const fs = []; for (let n = N; n > 1;) { const p = [4, 2, 3, 5].find((q) => n % q === 0); if (!p) throw new Error('size'); fs.push(p); n /= p; }
  const ar = new Float64Array(N), ai = new Float64Array(N), tr = new Float64Array(5), ti = new Float64Array(5);
  // out[o..] becomes the transform of in[i], in[i + step], ...
  const go = (re, im, i, step, o, n, d) => {
    if (n === 1) { ar[o] = re[i]; ai[o] = im[i]; return; }
    const p = fs[d], m = n / p; for (let k = 0; k < p; k++) go(re, im, i + k * step, step * p, o + k * m, m, d + 1);
    for (let k = 0; k < m; k++) {
      for (let q = 0; q < p; q++) { const w = q * k * step % N, a = ar[o + q * m + k], b = ai[o + q * m + k]; tr[q] = a * C[w] - b * S[w]; ti[q] = a * S[w] + b * C[w]; }
      for (let r = 0; r < p; r++) { let x = 0, y = 0; for (let q = 0; q < p; q++) { const w = q * r * (N / p) % N; x += tr[q] * C[w] - ti[q] * S[w]; y += tr[q] * S[w] + ti[q] * C[w]; } ar[o + r * m + k] = x; ai[o + r * m + k] = y; }
    }
  };
  return (re, im) => { go(re, im, 0, 1, 0, N, 0); re.set(ar); im.set(ai); };
}
