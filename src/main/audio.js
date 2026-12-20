// What Windows knows about microphones and speakers: which ones are connected, which is the default, and which are muted.
// Chromium does not tell about every one of these changes. Only reads, opens no microphone. Without it the rest still works.
let api = null, timer = null, turn = 0;
const guid = (s) => { const [a, b, c, d, e] = s.split('-'), o = Buffer.alloc(16); o.writeUInt32LE(parseInt(a, 16), 0); o.writeUInt16LE(parseInt(b, 16), 4); o.writeUInt16LE(parseInt(c, 16), 6); Buffer.from(d + e, 'hex').copy(o, 8); return o; };
async function load() {
  if (api) return api; const k = (await import('koffi')).default, ole = k.load('ole32.dll'), P = (args) => k.proto(`long __stdcall (${['void *', ...args].join(', ')})`);
  const init = ole.func('long __stdcall CoInitializeEx(void *r, uint32_t f)'), make = ole.func('long __stdcall CoCreateInstance(void *c, void *o, uint32_t x, void *i, _Out_ void **p)'), free = ole.func('void __stdcall CoTaskMemFree(void *p)'), clear = ole.func('long __stdcall PropVariantClear(void *p)');
  const out = '_Out_ void **', T = { drop: P([]), list: P(['int', 'uint32_t', out]), def: P(['int', 'int', out]), count: P(['_Out_ uint32_t *']), item: P(['uint32_t', out]), open: P(['void *', 'uint32_t', 'void *', out]), store: P(['uint32_t', out]), id: P([out]), value: P(['void *', 'void *']), mute: P(['_Out_ int *']) };
  const on = (o, i, t, ...a) => k.call(k.decode(k.decode(o, 'void *'), i * 8, 'void *'), T[t], o, ...a), drop = (o) => { if (o) on(o, 2, 'drop'); }, get = (o, i, t, ...a) => { const p = [null]; return on(o, i, t, ...a, p) >= 0 ? p[0] : null; };
  init(null, 2); const p = [null]; if (make(guid('BCDE0395-E52F-467C-8E3D-C4579291692E'), null, 23, guid('A95664D2-9614-4F35-A746-DE8DB63617E6'), p) < 0) throw new Error('no device list');
  const NAME = Buffer.concat([guid('A45C254E-DF1C-4EFD-8020-67D146A850E0'), Buffer.from([14, 0, 0, 0])]), VOLUME = guid('5CDF2C82-841E-4546-9722-0CF74078229A'), root = p[0];
  const idOf = (d) => { const s = get(d, 5, 'id'); if (!s) return ''; const t = k.decode(s, 'char16_t', -1); free(s); return t; };
  const one = (d) => { const st = get(d, 4, 'store', 0), v = Buffer.alloc(24); let name = ''; if (st) { if (on(st, 5, 'value', NAME, v) >= 0 && v.readUInt16LE(0) === 31) name = k.decode(v, 8, 'char16_t *'); clear(v); drop(st); } const vol = get(d, 3, 'open', VOLUME, 23, null), m = [0]; if (vol) { on(vol, 15, 'mute', m); drop(vol); } return { id: idOf(d), name, mute: !!m[0] }; };
  const all = (flow) => { const c = get(root, 3, 'list', flow, 1), n = [0], l = []; if (!c) return l; on(c, 3, 'count', n); for (let i = 0; i < n[0]; i++) { const d = get(c, 4, 'item', i); if (d) { l.push(one(d)); drop(d); } } drop(c); return l; }, def = (flow) => { const d = get(root, 4, 'def', flow, 0), id = d ? idOf(d) : ''; drop(d); return id; };
  return api = () => ({ mics: all(1), outs: all(0), mic: def(1), out: def(0) });
}
export const audioNow = async () => (await load())();
export async function watchAudio(on, changed) {
  const n = ++turn; clearInterval(timer); timer = null; if (!on || process.platform !== 'win32') return false;
  try { await load(); } catch (e) { console.error('audio', e.message); return false; } if (n !== turn) return false;
  let was = ''; const look = () => { let s; try { s = api(); } catch (e) { clearInterval(timer); return console.error('audio', e.message); } const t = JSON.stringify(s); if (t !== was) { was = t; changed(s); } };
  look(); timer = setInterval(look, 1000); return true;
}
