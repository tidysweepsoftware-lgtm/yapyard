// Push to talk while another program is in front. It asks Windows about the one chosen key only, so no other typing is ever seen.
// Loaded when first needed: without it everything else in the app still works.
let ask = null, timer = null, turn = 0;
const load = async () => ask ??= (await import('koffi')).default.load('user32.dll').func('short __stdcall GetAsyncKeyState(int vKey)');
export async function watchKey(vk, changed) {
  const n = ++turn; clearInterval(timer); timer = null; if (process.platform !== 'win32' || !Number.isInteger(vk) || vk < 1 || vk > 254) return false;
  try { await load(); } catch (e) { console.error('key', e); return false; }
  if (n !== turn) return false;
  let was = null; const look = () => { const down = (ask(vk) & 0x8000) !== 0; if (down !== was) { was = down; changed(down); } };
  look(); timer = setInterval(look, 15); return true;
}
