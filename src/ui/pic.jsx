// Choosing a picture for a person or a server: pick a file, move and zoom it, done.
import { useEffect, useRef, useState } from 'preact/hooks';
import { Dialog } from './base.jsx';

const SIZE = 256, MAX = 24000, VIEW = 264;
/** Only the picture itself, without the extra parts Chromium may put around it. */
function plain(b) {
  const v = new DataView(b.buffer, b.byteOffset, b.byteLength), tag = (i) => String.fromCharCode(...b.subarray(i, i + 4));
  for (let i = 12; i + 8 <= b.length;) { const n = v.getUint32(i + 4, true), end = i + 8 + n + (n & 1); if (tag(i) === 'VP8 ') { const o = new Uint8Array(12 + end - i); o.set(b.subarray(0, 12)); o.set(b.subarray(i, end), 12); new DataView(o.buffer).setUint32(4, o.length - 8, true); return o; } i = end; }
  throw new Error('This picture cannot be used. Try another one.');
}
const b64 = async (blob) => { const b = plain(new Uint8Array(await blob.arrayBuffer())); let s = ''; for (const x of b) s += String.fromCharCode(x); return btoa(s); };
/** Draws the chosen part and makes it small enough to travel with the profile. Nothing else of the file is kept, so no place or camera details. */
async function pack(draw) {
  const c = new OffscreenCanvas(SIZE, SIZE); draw(c.getContext('2d', { alpha: false }), SIZE);
  for (const quality of [0.9, 0.8, 0.7, 0.6, 0.45, 0.3, 0.15]) { const r = await b64(await c.convertToBlob({ type: 'image/webp', quality })); if (r.length <= MAX) return r; }
  throw new Error('This picture could not be made small enough. Try another one.');
}
function Crop({ img, round, done, close }) {
  const ref = useRef(), [zoom, setZoom] = useState(1), [at, setAt] = useState({ x: 0.5, y: 0.5 }), [err, setErr] = useState(''), hold = useRef(null);
  const part = Math.min(img.width, img.height) / zoom, keep = (p, side) => { const h = part / 2 / side; return Math.min(1 - h, Math.max(h, p)); }, x = keep(at.x, img.width), y = keep(at.y, img.height);
  const draw = (g, n) => { g.fillStyle = '#2a2c32'; g.fillRect(0, 0, n, n); g.imageSmoothingQuality = 'high'; g.drawImage(img, x * img.width - part / 2, y * img.height - part / 2, part, part, 0, 0, n, n); };
  useEffect(() => { draw(ref.current.getContext('2d'), VIEW * 2); });
  const move = (dx, dy) => setAt({ x: keep(x - dx * part / VIEW / img.width, img.width), y: keep(y - dy * part / VIEW / img.height, img.height) });
  return <Dialog title="Move and zoom" onClose={close}><div class="crop"><canvas ref={ref} width={VIEW * 2} height={VIEW * 2} class={round ? 'round' : ''} tabIndex={0} aria-label="Your picture. Drag it, or use the arrow keys."
    onPointerDown={(e) => { e.currentTarget.setPointerCapture(e.pointerId); hold.current = [e.clientX, e.clientY]; }} onPointerMove={(e) => { if (!hold.current) return; const [a, b] = hold.current; hold.current = [e.clientX, e.clientY]; move(e.clientX - a, e.clientY - b); }} onPointerUp={() => { hold.current = null; }} onPointerCancel={() => { hold.current = null; }}
    onWheel={(e) => { e.preventDefault(); setZoom((z) => Math.min(5, Math.max(1, z * (e.deltaY < 0 ? 1.1 : 1 / 1.1)))); }} onKeyDown={(e) => { const d = { ArrowLeft: [12, 0], ArrowRight: [-12, 0], ArrowUp: [0, 12], ArrowDown: [0, -12] }[e.key]; if (d) { e.preventDefault(); move(...d); } }} />
    <label class="czoom"><span>Zoom</span><input type="range" min="1" max="5" step="0.01" value={zoom} onInput={(e) => setZoom(+e.target.value)} /></label></div>
    {err && <p class="err" role="alert">{err}</p>}<button type="button" class="btn pri" onClick={async () => { try { await done(await pack(draw)); close(); } catch (e) { setErr(e.message); } }}>Use this picture</button></Dialog>;
}
/** The current picture with its buttons. `set` gets the new one, or null to take it away. */
export function PicEdit({ children, has, set, round, now, add = 'Choose a picture' }) {
  const file = useRef(), [img, setImg] = useState(null), [err, setErr] = useState('');
  const open = async (f) => { setErr(''); if (!f) return; try { const b = await createImageBitmap(f); if (b.width < 16 || b.height < 16) throw 0; setImg(b); } catch { setErr('Yapyard cannot open this file. Use a JPG, PNG, WebP or GIF picture.'); } file.current.value = ''; };
  useEffect(() => { if (now) file.current.click(); }, []); // opens the file window right away
  const drop = async () => { setErr(''); try { await set(null); } catch (e) { setErr(e.message); } };
  return <div class="picedit">{children}<div><div class="btns"><button type="button" class="btn" onClick={() => file.current.click()}>{has ? 'Change picture' : add}</button>{has && <button type="button" class="btn" onClick={drop}>Remove</button>}</div>{err && <p class="err" role="alert">{err}</p>}</div>
    <input ref={file} type="file" accept="image/png,image/jpeg,image/webp,image/gif,image/bmp,image/avif" hidden onChange={(e) => open(e.target.files[0])} />{img && <Crop img={img} round={round} done={set} close={() => { img.close(); setImg(null); }} />}</div>;
}
