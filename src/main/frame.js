// Windows draws a yellow frame around everything an app captures. Chromium asks for a capture without it, but Windows only agrees when the app may do that:
// programs from the website may by default, an app from the Store has to name it in its manifest and ask the person once. Chromium never asks, so this does.
const ANSWER = ['blocked by Windows', 'not in the manifest', 'refused', 'not asked yet', 'allowed'], guid = (s) => { const [a, b, c, d, e] = s.split('-'), o = Buffer.alloc(16); o.writeUInt32LE(parseInt(a, 16), 0); o.writeUInt16LE(parseInt(b, 16), 4); o.writeUInt16LE(parseInt(c, 16), 6); Buffer.from(d + e, 'hex').copy(o, 8); return o; };
let asked = null;
async function ask() {
  const k = (await import('koffi')).default, com = k.load('combase.dll'), out = '_Out_ void **', P = (args) => k.proto(`long __stdcall (${['void *', ...args].join(', ')})`), T = { drop: P([]), as: P(['void *', out]), ask: P(['int', out]), num: P(['_Out_ int *']) };
  const on = (o, i, t, ...a) => k.call(k.decode(k.decode(o, 'void *'), i * 8, 'void *'), T[t], o, ...a), ok = (r, what) => { if (r < 0) throw new Error(`${what} 0x${(r >>> 0).toString(16)}`); };
  const str = com.func('long __stdcall WindowsCreateString(const char16_t *s, uint32_t n, _Out_ void **h)'), free = com.func('long __stdcall WindowsDeleteString(void *h)'), factory = com.func('long __stdcall RoGetActivationFactory(void *h, void *iid, _Out_ void **f)');
  const name = 'Windows.Graphics.Capture.GraphicsCaptureAccess', h = [null], f = [null], op = [null], info = [null], n = [0];
  ok(str(name, name.length, h), 'name'); try { ok(factory(h[0], guid('743ED370-06EC-5040-A58A-901F0F757095'), f), 'factory'); } finally { free(h[0]); }
  try {
    ok(on(f[0], 6, 'ask', 0, op), 'ask'); ok(on(op[0], 0, 'as', guid('00000036-0000-0000-C000-000000000046'), info), 'info');
    for (;;) { ok(on(info[0], 7, 'num', n), 'state'); if (n[0]) break; await new Promise((r) => setTimeout(r, 50)); } // 0: Windows still waits for the answer
    if (n[0] !== 1) throw new Error(`ended with ${n[0]}`); ok(on(op[0], 8, 'num', n), 'answer'); return ANSWER[n[0]] ?? String(n[0]);
  } finally { for (const o of [info[0], op[0], f[0]]) if (o) on(o, 2, 'drop'); }
}
/** Asks Windows to leave the frame away, when the person opens the list of screens for the first time. Windows shows its question once (share.jsx says why) and remembers the answer. Without a yes, or while Windows waits for one, sharing works too, with the frame. */
export function noFrame() {
  if (process.platform !== 'win32') return Promise.resolve('');
  asked ??= ask().catch((e) => { console.error('frame', e.message); return ''; }).then((a) => { if (a !== 'allowed') asked = null; return a; });
  return Promise.race([asked, new Promise((r) => setTimeout(r, 45_000, ''))]);
}
