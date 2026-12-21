// Small parts every screen uses.
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { atNames, parse } from '../core/format.js';
import { tipOf } from './tips.js';

export const host = window.host, call = host.call, LINUX = !!host.linux, OS = LINUX ? 'Linux' : 'Windows', OWN_SOUND = 'Yapyard computer sound';
export const COLORS = ['#d98a5b', '#5b9bd9', '#6bb58a', '#c97fb5', '#c9b45b', '#8d86d6', '#d97070', '#5bb8bd'];
export const NAMES = ['Orange', 'Blue', 'Green', 'Pink', 'Yellow', 'Purple', 'Red', 'Teal'];
export const SRV = ['#b4552d', '#3f6f8f', '#6a4a9c', '#3f7d58', '#9c3f5d', '#7a6a2c'];
export const hash = (s) => { let h = 7; for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0; return h; };
export const ICONS = {
  horn: 'M4 10v4.500h3.500L17 19V5.500L7.500 10zM8 14.500l1.300 5h2.700l-1.200-3.700M19.500 10.200a3 3 0 0 1 0 4',
  pc: 'M3 5h18v11.5H3zM9 20h6M12 16.5V20',
  help: 'M12 3.500a8.500 8.500 0 1 1 0 17 8.500 8.500 0 0 1 0-17zM9.600 9.600a2.450 2.450 0 1 1 3.600 2.150c-.8.45-1.200.95-1.200 1.750M12 16.400h.01',
  friends: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM2.5 20c.5-3.5 3.2-5.5 6.5-5.5s6 2 6.5 5.5M16 4.5a3.5 3.5 0 0 1 0 6.8M18 14.8c2 .6 3.3 2.4 3.6 5.2',
  chat: 'M5.500 5h13A1.500 1.500 0 0 1 20 6.500v8a1.500 1.500 0 0 1-1.500 1.500H11l-4.500 3.500V16h-1A1.500 1.500 0 0 1 4 14.500v-8A1.500 1.500 0 0 1 5.500 5zM8 9h8M8 12h5',
  eye: 'M2.500 12S6 5.500 12 5.500 21.500 12 21.500 12 18 18.500 12 18.500 2.500 12 2.500 12ZM12 9a3 3 0 1 0 0 6 3 3 0 0 0 0-6Z',
  back: 'M11 5.500 4.500 12l6.500 6.500M5 12h15',
  board: 'M4 4h7v7H4zM13 4h7v7h-7zM4 13h7v7H4zM15.500 19.500V14l4-1v5',
  screen: 'M3 5h18v11.5H3zM9 20h6M12 16.5V20M12 13.500V8.500M9.500 10.500 12 8l2.500 2.500', cam: 'M3.500 7h11v10h-11zM14.500 11l6-3v8l-6-3', full: 'M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5',
  mic: 'M12 3.5a2.8 2.8 0 0 1 2.8 2.8v5a2.8 2.8 0 0 1-5.6 0v-5A2.8 2.8 0 0 1 12 3.5zM5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3', micoff: 'M12 3.5a2.8 2.8 0 0 1 2.8 2.8v5a2.8 2.8 0 0 1-5.6 0v-5A2.8 2.8 0 0 1 12 3.5zM5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v3M4 3l16 18', head: 'M4 15v-2.5a8 8 0 0 1 16 0V15M4 14.5h3.5V20H4zM20 14.5h-3.5V20H20z', wave: 'M3 12h2M7.500 8v8M12 4.500v15M16.500 8.500v7M19.500 12h2', hang: 'M3 14.500c5-5 13-5 18 0l-2.500 3-4-1.500v-2.500c-1.700-.5-3.300-.5-5 0V16l-4 1.500z', headoff: 'M4 15v-2.5a8 8 0 0 1 16 0V15M4 14.5h3.5V20H4zM20 14.5h-3.5V20H20zM4 3l16 18',
  file: 'M7 4h7l4 4v12H7zM14 4v4h4', get: 'M12 4v11M7.500 11l4.500 4.500L16.500 11M5 20h14', folder: 'M4 7a1 1 0 0 1 1-1h4.500l2 2.500H19a1 1 0 0 1 1 1V18a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1z', clip: 'M18.500 11.500l-6.800 6.800a4 4 0 0 1-5.700-5.700l7.500-7.500a2.700 2.700 0 0 1 3.800 3.800l-7.400 7.400a1.300 1.300 0 0 1-1.900-1.900l6.700-6.700', star: 'M12 4.500l2.300 4.800 5.200.7-3.800 3.600.9 5.200L12 16.300l-4.600 2.500.9-5.200L4.500 10l5.200-.7z',
  hash: 'M9 4 7 20M17 4l-2 16M4.5 9h16M3.5 15h16', vol: 'M4 9.5v5h3.5L12 19V5L7.5 9.5zM15.5 9a4 4 0 0 1 0 6M18.5 6.5a8 8 0 0 1 0 11', pen: 'M4 20l1-4.500L16.500 4l3.500 3.500L8.500 19zM14 6.500l3.500 3.500', volx: 'M4 9.5v5h3.5L12 19V5L7.5 9.5zM16 9.5l5 5M21 9.5l-5 5', add: 'M12 5v14M5 12h14', x: 'M6 6l12 12M18 6 6 18', down: 'm7 10 5 5 5-5', send: 'M4 12 20 4.5 15 20l-3.5-6.5z',
  ok: 'M5 12.5l4.5 4.5L19 7.5', clock: 'M12 4a8 8 0 1 1 0 16 8 8 0 0 1 0-16zM12 8v4.5l3 2', pin: 'M9 4h6l-.8 6 3.3 3.5h-11L9.8 10zM12 13.500V21', search: 'M11 5a6 6 0 1 1 0 12 6 6 0 0 1 0-12zM15.500 15.500 20 20', smile: 'M12 4a8 8 0 1 1 0 16 8 8 0 0 1 0-16zM8.800 14c1.700 2 4.700 2 6.400 0M9.300 10h.01M14.700 10h.01',
  trash: 'M5 7h14M10 4h4M7 7l.8 12.500h8.400L17 7M10.300 10.500v5.500M13.700 10.500v5.500', lock: 'M7 11h10a1.500 1.500 0 0 1 1.500 1.500v6a1.500 1.500 0 0 1-1.500 1.500H7a1.500 1.500 0 0 1-1.500-1.500v-6A1.500 1.500 0 0 1 7 11zM8.500 11V8.500a3.500 3.500 0 0 1 7 0V11',
  gear: 'M4 7h9M17.2 7H20M4 17h2.8M11.2 17H20M15 4.8a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4zM9 14.8a2.2 2.2 0 1 1 0 4.4 2.2 2.2 0 0 1 0-4.4z',
  invite: 'M9 5a3.2 3.2 0 1 1 0 6.4A3.2 3.2 0 0 1 9 5zM3 19.500c0-3.400 2.500-5.500 6-5.500s6 2.100 6 5.500M18.500 8v6M15.500 11h6',
};
export const Icon = ({ n, s = 20 }) => <svg class="ic" width={s} height={s} viewBox="0 0 24 24" aria-hidden="true"><path d={ICONS[n]} /></svg>;
/** The head of a full page. Back: the page before this one, inside the menu. X: close the whole menu. */
export const Head = ({ title, back, close, what }) => <div class="dh"><IB icon="back" label="Back" disabled={!back} onClick={back} /><h1>{title}</h1><IB icon="x" label={`Close ${what}`} onClick={close} /></div>;
/** The page that is open and the ones before it. */
export function useTrail(first) { const [l, set] = useState([first]); return [l.at(-1), (p) => set((x) => x.at(-1) === p ? x : [...x.slice(-30), p]), l.length > 1 ? () => set((x) => x.slice(0, -1)) : null]; }
export const IB = ({ icon, label, size, ...p }) => { const tip = p.disabled ? undefined : tipOf(label); return <button type="button" {...p} class={`ib ${p.class ?? ''}`} title={tip ? undefined : label} aria-label={label} aria-description={tip} data-tip={tip}><Icon n={icon} s={size} /></button>; };
/* ---- pictures of people and servers: the window knows their hash, and asks for each one once ---- */
const faces = new Map(), pics = new Map();
export const setFace = (pub, pic) => faces.set(pub, pic);
export const setFaces = (v) => { for (const d of v.dms) faces.set(d.pub, d.pic); for (const [pub, w] of Object.entries(v.server?.who ?? {})) faces.set(pub, w.pic); faces.set(v.me.pub, v.me.pic); };
export const picUrl = (raw) => 'data:image/webp;base64,' + raw;
export function usePic(h) {
  const [, again] = useState(0);
  useEffect(() => { if (!h || pics.has(h)) return; let live = true; call('picture', h).then((r) => { if (r) { pics.set(h, picUrl(r)); if (live) again((n) => n + 1); } }); return () => { live = false; }; }, [h]);
  return h ? pics.get(h) ?? '' : '';
}
export function SrvIcon({ x, s = 44 }) { const src = usePic(x.pic); return <b class="si" style={{ background: src ? undefined : SRV[hash(x.id) % SRV.length], '--s': s + 'px' }}>{src ? <img src={src} alt="" draggable={false} /> : x.name ? initials(x.name) : '…'}</b>; }
/** A person's own picture, or a drawn face in their color. `drawn` always shows the face, `src` shows a picture that is not saved yet. */
export function Avatar({ id, color = 0, s = 40, drawn, src }) {
  const pic = usePic(drawn || src !== undefined ? '' : faces.get(id)), url = src || pic; if (url && !drawn) return <span class="av" style={{ '--s': s + 'px' }}><img src={url} alt="" draggable={false} /></span>;
  const h = hash(id || 'x'), r = (h % 33) - 16, y = (h >> 6) % 4, m = (h >> 9) % 2 ? 4 : 2;
  return <span class="av" style={{ '--s': s + 'px' }}><svg viewBox="0 0 40 40" aria-hidden="true"><rect width="40" height="40" fill={COLORS[color] ?? COLORS[0]} /><g transform={`rotate(${r} 20 20)`}><rect x="6" y={9 + y} width="29" height="40" rx={11 + y} fill="#1b1720" opacity=".82" /><circle cx="16" cy={20 + y} r="2.3" fill="#fff" /><circle cx="26" cy={20 + y} r="2.3" fill="#fff" /><path d={`M17 ${25.5 + y}q4 ${m} 8 0`} stroke="#fff" stroke-width="1.8" fill="none" stroke-linecap="round" /></g></svg></span>;
}
/** Two letters for a name. Emoji are left out, unless the name has nothing else. */
export const initials = (n) => { const w = n.split(/\s+/).map((x) => x.match(/[\p{L}\p{N}]/gu)).filter(Boolean); return w.length ? ((w[0][0]) + (w[1]?.[0] ?? w[0][1] ?? '')).toUpperCase() : [...new Intl.Segmenter().segment(n.trim())][0]?.segment ?? '?'; };
/** The new data, with every part that did not change taken from the old data, so the window can see what is really new. Lists are matched by id. */
export function keep(a, b) {
  if (a === b || !a || !b || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) !== Array.isArray(b)) return b;
  if (Array.isArray(b)) { const ids = b[0]?.id !== undefined && a.length ? new Map(a.map((x) => [x?.id, x])) : null, out = b.map((x, i) => keep(ids ? ids.get(x?.id) : a[i], x)); return out.length === a.length && out.every((x, i) => x === a[i]) ? a : out; }
  const k = Object.keys(b), out = {}; let same = k.length === Object.keys(a).length; for (const x of k) { out[x] = keep(a[x], b[x]); if (out[x] !== a[x] || !(x in a)) same = false; } return same ? a : out;
}
export const time = (t) => new Date(t).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
export const dayKey = (t) => new Date(t).toDateString();
export const dayName = (t) => { const d = dayKey(t), n = Date.now(); return d === dayKey(n) ? 'Today' : d === dayKey(n - 864e5) ? 'Yesterday' : new Date(t).toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }); };
export const list = (a) => a.length < 2 ? a.join('') : a.length > 3 ? `${a[0]}, ${a[1]} and ${a.length - 2} others` : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`;
const Spoiler = ({ children }) => { const [on, setOn] = useState(false); return on ? <span class="spo on">{children}</span> : <button type="button" class="spo" aria-label="Spoiler. Click to show" onClick={() => setOn(true)}><span aria-hidden="true">{children}</span></button>; };
/** Marks @Name in plain text. `at` is { names, me }. */
const tags = (x, at) => { if (!at || !x.includes('@')) return x; const out = []; let n = 0; for (const m of x.matchAll(at.re ??= atNames(at.names))) { const k = m[1].toLowerCase(); out.push(x.slice(n, m.index), <span class={`tag-at ${k === 'everyone' || k === at.me?.toLowerCase() ? 'mine' : ''}`}>{m[0]}</span>); n = m.index + m[0].length; } out.push(x.slice(n)); return out; };
const part = (at) => (p) => {
  if (typeof p === 'string') return tags(p, at); const k = p.kids?.map(p.t === 'pre' ? (c) => <span class={[c.c !== undefined && 'c' + c.c, c.bg !== undefined && 'k' + c.bg, c.b && 'cb', c.u && 'cu'].filter(Boolean).join(' ') || undefined}>{c.x}</span> : part(at));
  switch (p.t) {
    case 'a': return <a href={p.x} onClick={(e) => { e.preventDefault(); call('open', p.x); }}>{p.x}</a>; case 'code': return <code>{p.x}</code>; case 'pre': return <code class="pre">{k}</code>;
    case 'spoiler': return <Spoiler>{k}</Spoiler>; case 'q': return <span class="quo">{k}</span>; case 'h1': case 'h2': case 'h3': return <strong class={'hd ' + p.t}>{k}</strong>; default: return <p.t>{k}</p.t>;
  }
};
/** A message with its links, text styles and color codes. */
export function Text({ x, at }) { return useMemo(() => parse(x).map(part(at)), [x, at]); }

/* ---- windows on top ---- */
export function Dialog({ title, onClose, children }) {
  const ref = useRef();
  useLayoutEffect(() => { ref.current.showModal(); }, []);
  return <dialog ref={ref} class="dlg" aria-label={title} onClose={onClose} onMouseDown={(e) => { if (e.target === ref.current) ref.current.close(); }}>
    <div class="dlgin"><div class="dh"><h1>{title}</h1><IB icon="x" label="Close" onClick={() => ref.current.close()} /></div>{children}</div></dialog>;
}
/** A form that shows what went wrong under its fields and cannot be sent twice. */
export function Form({ go, button, danger, children }) {
  const [err, setErr] = useState(''), [busy, setBusy] = useState(false);
  return <form onSubmit={async (e) => { e.preventDefault(); if (busy) return; setBusy(true); setErr(''); try { await go(); } catch (x) { setErr(x.message); setBusy(false); } }}>
    {children}{err && <p class="err" role="alert">{err}</p>}<button class={`btn pri ${danger ? 'danger' : ''}`} disabled={busy}>{button}</button></form>;
}
export const Field = ({ label, ...p }) => <label class="field"><span>{label}</span><input autocomplete="off" {...p} /></label>;
export const Pick = ({ value, set, pub }) => <div class="pick" role="radiogroup" aria-label="Avatar color">{COLORS.map((c, i) => <button type="button" role="radio" aria-checked={i === value} aria-label={NAMES[i]} title={NAMES[i]} class={i === value ? 'on' : ''} onClick={() => set(i)}><Avatar id={pub} color={i} s={36} drawn /></button>)}</div>;
export const TTL = [[0, 'Off'], [3600, '1 hour'], [86400, '1 day'], [604800, '7 days']], ttlName = (v) => TTL.find((x) => x[0] === v)?.[1] ?? 'Off';
export const TTL_HELP = 'New messages disappear for everyone this long after they are sent, with their files. Messages already here keep their own time. Anyone can still take a screenshot or save a file first, and people on an older Yapyard keep them.';
export const Seg = ({ label, value, options, set }) => <div class="seg" role="group" aria-label={label}>{options.map(([v, n]) => <button type="button" aria-pressed={v === value} class={v === value ? 'on' : ''} onClick={() => set(v)}>{n}</button>)}</div>;
/** Role colors can be very dark. This lifts them until they are readable on the dark background. */
export const tint = (w) => {
  if (!w?.tint) return COLORS[w?.color] ?? COLORS[0];
  let c = [1, 3, 5].map((i) => parseInt(w.tint.slice(i, i + 2), 16)); const lum = () => c.reduce((s, v, i) => s + [0.2126, 0.7152, 0.0722][i] * (v / 255) ** 2.2, 0);
  while (lum() < 0.26) c = c.map((v) => Math.min(255, v + (255 - v) * 0.12 + 1)); return `rgb(${c.map(Math.round).join(' ')})`;
};
/** One choice that can be on or off, in a list. */
export const Check = ({ on, set, disabled, children }) => <label class={`check ${disabled ? 'no' : ''}`}><input type="checkbox" checked={on} disabled={disabled} onChange={(e) => set(e.target.checked)} /><span>{children}</span></label>;
/** Who to show as the writer of a message. Old messages from Discord keep the name they had there, with a drawn face. */
export const writer = (srv, m) => m.old !== undefined ? { id: 'discord ' + m.old, name: m.old, color: hash(m.old) % COLORS.length, old: true } : { id: m.by, ...(srv.who[m.by] ?? { name: '?', color: 0 }) };
