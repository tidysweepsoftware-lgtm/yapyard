// Files, pictures and GIFs in the chat.
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Dialog, Form, Field, IB, Icon, Seg, call, host } from './base.jsx';
import { Pop } from './panels.jsx';

export const size = (n) => n < 1024 ? `${n} bytes` : n < 1024 ** 2 ? `${Math.round(n / 1024)} KB` : n < 1024 ** 3 ? `${(n / 1024 ** 2).toFixed(n < 10 * 1024 ** 2 ? 1 : 0)} MB` : `${(n / 1024 ** 3).toFixed(1)} GB`;
const url = (...a) => 'yapfile://f/' + a.map(encodeURIComponent).join('/');
const isGif = (t) => t === 'image/gif' || t === 'image/webp', kind = (t) => (t ?? '').split('/')[0];
/** The size a picture gets in the chat, known before it arrives, so nothing jumps. */
const fit = (f, w = 400, h = 300) => { if (!f.w || !f.l) return {}; const k = Math.min(1, w / f.w, h / f.l); return { width: Math.max(40, Math.round(f.w * k)) + 'px', aspectRatio: `${f.w} / ${f.l}` }; };

/* ---- getting files ready ---- */
const trays = new Map(); let count = 0;
const measure = (src, video) => new Promise((done) => { const t = setTimeout(() => done({}), 4000), end = (w, l) => { clearTimeout(t); done(w && l ? { w, l } : {}); }, e = video ? document.createElement('video') : new Image(); e.onerror = () => end(); if (video) e.onloadedmetadata = () => end(e.videoWidth, e.videoHeight); else e.onload = () => end(e.naturalWidth, e.naturalHeight); e.src = src; });
async function ready(file) {
  const f = await host.stage(file) ?? await host.stageBytes(new Uint8Array(await file.arrayBuffer()), file.name || 'picture.png');
  return { ...f, ...(kind(f.type) === 'image' || kind(f.type) === 'video' ? await measure(url('s', f.key), kind(f.type) === 'video') : {}) };
}
/** The files waiting above the message box. Each channel keeps its own. */
export function useTray(key) {
  const [, draw] = useState(0), alive = useRef(true), l = trays.get(key) ?? [];
  useEffect(() => () => { alive.current = false; }, []);
  const set = (k, v) => { v.length ? trays.set(k, v) : trays.delete(k); if (alive.current) draw(++count); };
  const add = (files) => { for (const file of [...files].slice(0, 10 - (trays.get(key) ?? []).length)) { const id = ++count; set(key, [...trays.get(key) ?? [], { id, name: file.name || 'picture.png', size: file.size, busy: true }]); const put = (v) => { const now = trays.get(key) ?? []; if (!now.some((x) => x.id === id)) return v.key && call('unstage', v.key); set(key, now.map((x) => x.id === id ? { ...x, busy: false, ...v } : x)); }; ready(file).then(put, (e) => put({ err: e.message })); } };
  return { l, add, busy: l.some((x) => x.busy), files: l.filter((x) => x.key).map(({ key: k, w, l: t }) => ({ key: k, w, l: t })), drop: (x) => { set(key, l.filter((y) => y !== x)); if (x.key) call('unstage', x.key); }, clear: () => set(key, []) };
}
export function Tray({ t }) {
  return t.l.length > 0 && <div class="tray" aria-label="Files to send">{t.l.map((x) => <div key={x.id} class={x.err ? 'bad' : ''}>{x.key && kind(x.type) === 'image' ? <img src={url('s', x.key)} alt="" /> : <Icon n="file" s={22} />}<span><b title={x.name}>{x.name}</b><small>{x.err ?? (x.busy ? 'Getting ready…' : size(x.size) + (x.stays ? ', keep it where it is so others can get it' : ''))}</small></span><IB icon="x" size={16} label={`Take out ${x.name}`} onClick={() => t.drop(x)} /></div>)}</div>;
}
export const Choose = ({ add, accept, children }) => { const r = useRef(); return <><input ref={r} type="file" multiple accept={accept} hidden onChange={(e) => { add([...e.target.files]); e.target.value = ''; }} />{children(() => r.current.click())}</>; };

/* ---- files inside a message ---- */
function status(f) {
  if (f.err) return f.err;
  if (f.st === 'get') return `${Math.floor(f.part * 100)}% of ${size(f.s)}${f.rate ? `, ${size(f.rate)}/s` : ''}`;
  if (f.st === 'wait') return `${f.part ? Math.floor(f.part * 100) + '% here. ' : ''}Waiting for someone who has it`;
  return f.st === 'queue' ? 'Waiting for other downloads' : size(f.s);
}
function Row({ at, f, own, act }) {
  const busy = f.st !== 'here' && f.st !== 'none', go = (name, ...a) => () => act(name, ...at, ...a);
  return <div class="file"><Icon n="file" s={24} /><div><strong title={f.n}>{f.n}</strong><small class={f.err ? 'warn' : ''}>{own && f.st === 'none' && !f.err ? `${size(f.s)}, moved or changed on this PC` : status(f)}</small>{busy && <progress max="1" value={f.part} aria-label={`Download of ${f.n}`} />}</div>
    {busy ? <IB icon="x" label="Cancel download" onClick={go('cancelFile')} /> : f.st === 'none' ? <IB icon="get" label="Download" onClick={go('getFile', true)} /> : f.saved ? <IB icon="folder" label="Show in folder" onClick={go('showFile')} /> : <IB icon="get" label="Save to my folder" onClick={go('saveFile')} />}</div>;
}
function Online({ f, show }) {
  const [on, setOn] = useState(false), [bad, setBad] = useState(false);
  if (bad) return <div class="pic none" style={fit(f, 320, 260)}><span>This GIF is no longer online.</span></div>;
  return show || on ? <figure class="pic" style={fit(f, 320, 260)}><img src={f.g} alt={f.n} onError={() => setBad(true)} /><figcaption>KLIPY</figcaption></figure> : <div class="pic none" style={fit(f, 320, 260)}><span>GIF from KLIPY</span><button class="btn" onClick={() => setOn(true)}>Show</button><small>KLIPY sees your IP address</small></div>;
}
export function Attached({ srv, m, own, act, zoom, online }) {
  const [broken, setBroken] = useState({});
  return m.f.map((f) => {
    if (f.g) return <Online key={f.i} f={f} show={online} />;
    const at = [m.id, f.i], k = broken[f.i] ? '' : kind(f.t), src = url('m', srv.id, m.id, f.i), bad = () => setBroken((b) => ({ ...b, [f.i]: true })), row = <Row at={at} f={f} own={own} act={act} />;
    if (k === 'image' && f.st === 'here') return <button key={f.i} type="button" class="pic" style={fit(f)} aria-label={`Open ${f.n}`} onClick={() => zoom({ m, i: f.i })}><img src={src} alt={f.n} onError={bad} /></button>;
    if (k === 'image' && f.w && !own) return <div key={f.i} class="pic none" style={fit(f)}><span title={f.n}>{status(f)}</span>{f.st === 'none' ? <button class="btn" onClick={() => act('getFile', ...at, false)}>Show picture</button> : <><progress max="1" value={f.part} aria-label={`Download of ${f.n}`} /><button class="btn" onClick={() => act('cancelFile', ...at)}>Cancel</button></>}</div>;
    if (f.st === 'here' && k === 'video') return <div key={f.i} class="media"><video src={src} controls preload="metadata" style={fit(f, 480, 320)} onError={bad} />{row}</div>;
    if (f.st === 'here' && k === 'audio') return <div key={f.i} class="media"><audio src={src} controls preload="metadata" onError={bad} />{row}</div>;
    return <div key={f.i}>{row}</div>;
  });
}
export const gifOf = (m) => m.f.find((f) => f.id && f.st === 'here' && isGif(f.t));
/** One picture, as large as the window allows. */
export function Zoom({ srv, at, act, close }) {
  const ref = useRef(), m = srv.messages.find((x) => x.id === at.m.id), f = m?.f.find((x) => x.i === at.i);
  useEffect(() => { ref.current?.showModal(); }, []); useEffect(() => { if (!f) close(); }, [!f]); if (!f) return null;
  return <dialog ref={ref} class="zoom" aria-label={f.n} onClose={close} onClick={(e) => { if (e.target === ref.current || e.target.tagName === 'FIGURE') ref.current.close(); }}><figure><img src={url('m', srv.id, m.id, f.i)} alt={f.n} /></figure>
    <div><span title={f.n}>{f.n}</span><small>{size(f.s)}</small>{f.saved ? <button class="btn" onClick={() => act('showFile', m.id, f.i)}>Show in folder</button> : <button class="btn" onClick={() => act('saveFile', m.id, f.i)}>Save</button>}<IB icon="x" label="Close" onClick={() => ref.current.close()} /></div></dialog>;
}

/* ---- GIFs ---- */
export function Gifs({ at, close, send, settings }) {
  const [tab, setTab] = useState(null), [l, setL] = useState(null), [err, setErr] = useState(''), [busy, setBusy] = useState(false), load = () => call('gifs').then(setL);
  useEffect(() => { load(); call('fileSettings').then((s) => setTab((t) => t ?? (s.online && s.key ? 'web' : 'own'))); }, []);
  const add = async (files) => { setBusy(true); setErr(''); for (const x of files) try { const f = await ready(x); await call('addGif', f.key, f.w, f.l); } catch (e) { setErr(e.message); } setBusy(false); load(); };
  return <Pop at={at} close={close} cls="emo gifs" label="GIFs"><Seg label="Where from" value={tab} options={[['web', 'Search online'], ['own', 'My GIFs']]} set={setTab} />
    {!tab ? null : tab === 'web' ? <Web send={send} settings={settings} /> : <><div class="gg">{l?.map((g) => <div key={g.id}><button type="button" title={g.name} aria-label={`Send ${g.name}`} onClick={() => send({ gif: g.id })}><img src={url('g', g.id)} alt="" loading="lazy" /></button><IB icon="x" size={14} label={`Remove ${g.name} from my GIFs`} onClick={async () => { await call('dropGif', g.id); load(); }} /></div>)}</div>
      {l && !l.length && <p class="note">Your own collection is empty. Add GIFs from this PC, or use the star on a GIF someone sent.</p>}{err && <p class="err" role="alert">{err}</p>}
      <Choose add={add} accept=".gif,.webp">{(open) => <button type="button" class="btn" disabled={busy} onClick={open}>{busy ? 'Adding…' : 'Add GIFs from this PC'}</button>}</Choose></>}</Pop>;
}
function Web({ send, settings }) {
  const [on, setOn] = useState(null), [q, setQ] = useState(''), [r, setR] = useState(null), [err, setErr] = useState(''), input = useRef();
  useEffect(() => { call('fileSettings').then((s) => setOn(s.online && s.key)); }, []); useEffect(() => input.current?.focus(), [on]);
  useEffect(() => { if (!on) return; let live = true; const t = setTimeout(() => call('searchGifs', q).then((x) => { if (live) { setR(x); setErr(''); } }, (e) => live && setErr(e.message)), q.trim() ? 400 : 0); return () => { live = false; clearTimeout(t); }; }, [q, on]);
  if (on === null) return null;
  if (!on) return <div class="gg-off"><p>Online search is off. When it is on, KLIPY gets the words you search for and your IP address.</p><button type="button" class="btn" onClick={settings}>Open settings</button></div>;
  return <><label class="find"><Icon n="search" s={16} /><input ref={input} value={q} placeholder="Search KLIPY" aria-label="Search KLIPY" onInput={(e) => setQ(e.target.value)} /></label>{err && <p class="err" role="alert">{err}</p>}{r && !r.length && <p class="note">No GIFs found.</p>}<div class="gg">{r?.map((g) => <div key={g.g}><button type="button" title={g.n} aria-label={`Send ${g.n}`} onClick={() => send({ g: g.g, n: g.n, w: g.w, l: g.l })}><img src={g.small} alt="" loading="lazy" /></button></div>)}</div>
    <small class="by">Powered by KLIPY</small></>;
}

/* ---- settings ---- */
const MB = 1024 ** 2, ALL = 10 * 1024 * MB; // the largest file that can be sent, so it means all of them
export function FileSettings() {
  const [s, setS] = useState(null), [key, setKey] = useState(''), [ask, setAsk] = useState(false), put = async (o) => setS(await call('setFileSettings', o));
  useEffect(() => { call('fileSettings').then(setS); }, []);
  if (!s) return null;
  return <><div class="row"><div><strong>Save files to</strong><p class="path">{s.dir}</p></div><button class="btn" onClick={async () => setS(await call('chooseFolder'))}>Change</button></div>
    <div class="row"><div><strong>Get files by themselves up to</strong><p>They then stay available when the sender is offline. {s.auto >= ALL ? 'Every file comes by itself, as long as your disk keeps 10 GB free.' : s.auto ? 'Larger ones wait until you download them. Together they use up to 5 GB.' : 'Now every file waits until you download it.'}</p></div><Seg label="Get files by themselves up to" value={s.auto} options={[[0, 'Never'], [25 * MB, '25 MB'], [100 * MB, '100 MB'], [500 * MB, '500 MB'], [ALL, 'No limit']]} set={(auto) => put({ auto })} /></div>
    <div class="row"><div><strong>Files kept by the app</strong><p>{size(s.used)} used. Freeing space removes what you got from others. Your own files and GIFs stay.</p></div><button class="btn" disabled={!s.used} onClick={async () => setS(await call('clearFiles'))}>Free up space</button></div>
    <label class="row tog"><div><strong>Online GIFs</strong><p>Search GIFs on KLIPY and show the ones friends send from there. KLIPY gets your IP address and the words you search for.</p></div><input type="checkbox" role="switch" checked={s.online} onChange={(e) => put({ online: e.target.checked })} /></label>
    {s.online && !s.ours && <div class="row"><div><strong>KLIPY key</strong><p>{s.key ? 'A key is saved on this PC.' : <>Searching needs a key from a <a href="https://klipy.com/developers" onClick={(e) => { e.preventDefault(); call('open', 'https://klipy.com/developers'); }}>KLIPY developer account</a>. GIFs from friends show without it.</>}</p></div>{s.key ? <button class="btn" onClick={() => put({ key: '' })}>Remove</button> : <button class="btn" onClick={() => setAsk(true)}>Enter key</button>}</div>}
    {ask && <Dialog title="Enter your KLIPY key" onClose={() => setAsk(false)}><Form button="Save key" go={async () => { await put({ key }); setKey(''); setAsk(false); }}><Field label="Key" type="password" value={key} autofocus onInput={(e) => setKey(e.target.value)} /></Form></Dialog>}</>;
}
