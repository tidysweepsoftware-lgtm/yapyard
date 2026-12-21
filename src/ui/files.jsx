// Files, pictures and GIFs in the chat.
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Dialog, Form, Field, IB, Icon, Seg, call, host } from './base.jsx';
import { stagePicked, allowAttachment, warningText } from './file-privacy.js';
import { Pop } from './panels.jsx';
import { links, player } from '../core/format.js';

export const size = (n) => n < 1024 ? `${n} bytes` : n < 1024 ** 2 ? `${Math.round(n / 1024)} KB` : n < 1024 ** 3 ? `${(n / 1024 ** 2).toFixed(n < 10 * 1024 ** 2 ? 1 : 0)} MB` : `${(n / 1024 ** 3).toFixed(1)} GB`;
const url = (...a) => 'yapfile://f/' + a.map(encodeURIComponent).join('/');
const isGif = (t) => t === 'image/gif' || t === 'image/webp', kind = (t) => (t ?? '').split('/')[0];
/** The size a picture gets in the chat, known before it arrives, so nothing jumps. */
const fit = (f, w = 400, h = 300) => { if (!f.w || !f.l) return {}; const k = Math.min(1, w / f.w, h / f.l); return { width: Math.max(40, Math.round(f.w * k)) + 'px', aspectRatio: `${f.w} / ${f.l}` }; };

/* ---- getting files ready ---- */
const trays = new Map(); let count = 0;
const measure = (src, video) => new Promise((done) => { const t = setTimeout(() => done({}), 4000), end = (w, l) => { clearTimeout(t); done(w && l ? { w, l } : {}); }, e = video ? document.createElement('video') : new Image(); e.onerror = () => end(); if (video) e.onloadedmetadata = () => end(e.videoWidth, e.videoHeight); else e.onload = () => end(e.naturalWidth, e.naturalHeight); e.src = src; });
async function ready(file) {
  const f = await stagePicked(host, file);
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

/** Previews for the links being written. They are read while typing, and sent along with the message. */
export function useLinks(text, on) {
  const map = useRef(new Map()).current, [, draw] = useState(0), alive = useRef(true), free = (c) => { if (c?.key) call('unstage', c.key); };
  useEffect(() => () => { alive.current = false; for (const x of map.values()) { x.gone = true; free(x.card); } map.clear(); }, []);
  const start = () => { for (const u of links(text)) if (!map.has(u)) { const x = { card: null }; map.set(u, x); x.wait = call('linkCard', u).then((c) => { if (x.gone) return free(c); x.card = c; if (alive.current) draw((n) => n + 1); }, () => {}); } };
  useEffect(() => { const now = on ? links(text) : []; for (const [u, x] of map) if (!now.includes(u)) { x.gone = true; free(x.card); map.delete(u); } if (!now.length) return; const t = setTimeout(start, 350); return () => clearTimeout(t); }, [text, on]);
  const cards = () => on ? links(text).map((u) => map.get(u)).filter((x) => x?.card && !x.no).map((x) => x.card) : [];
  return { l: cards(), drop: (c) => { map.get(c.u).no = true; draw((n) => n + 1); }, ready: async () => { if (!on || !links(text).length) return []; start(); await Promise.race([Promise.all([...map.values()].map((x) => x.wait)), new Promise((r) => setTimeout(r, 4000))]); return cards(); }, sent: (l) => { for (const c of l) map.delete(c.u); } };
}
export const LinkTray = ({ t }) => t.l.length > 0 && <div class="tray lt" aria-label="Link previews">{t.l.map((c) => <div key={c.u}>{c.key ? <img src={url('s', c.key)} alt="" /> : <Icon n="file" s={22} />}<span><b title={c.c}>{c.c}</b><small>{c.o || new URL(c.u).hostname}</small></span><IB icon="x" size={16} label="Send without preview" onClick={() => t.drop(c)} /></div>)}</div>;
/** A video link. The play button plays it here, in YouTube's own player; the title opens the browser. YouTube is asked only after the click. One video at a time. */
let quit = null;
function VideoCard({ srv, m, f, act, src, site }) {
  const [on, setOn] = useState(false), [bad, setBad] = useState(false), off = useRef(() => setOn(false)).current, pic = f.id && !bad && f.st === 'here';
  useEffect(() => () => { if (quit === off) quit = null; }, []);
  const play = () => { if (quit !== off) quit?.(); quit = off; setOn(true); };
  return <div class="lcard vid"><small>{site}{on && <IB icon="x" size={16} label="Close video" onClick={off} />}</small><a href={f.u} title={f.u} onClick={(e) => { e.preventDefault(); off(); call('open', f.u); }}><strong>{f.c}</strong></a>
    {on ? <iframe class="lpic" src={src} title={f.c} allow="autoplay; fullscreen; encrypted-media" allowfullscreen sandbox="allow-scripts allow-same-origin allow-popups" /> : pic ? <button type="button" class="lpic" aria-label={'Play ' + f.c} title="Play here" style={fit(f, 400, 260)} onClick={play}><img src={url('m', srv.id, m.id, f.i)} alt="" onError={() => setBad(true)} /><i aria-hidden="true" /></button>
      : <div class="vbt"><button type="button" class="btn pri" onClick={play}>Play video</button>{f.id && !bad && f.st === 'none' && <button type="button" class="btn" onClick={() => act('getFile', m.id, f.i, false)}>Show picture</button>}</div>}</div>;
}
function Card(p) {
  const { srv, m, f, act } = p, [bad, setBad] = useState(false), host = new URL(f.u).hostname.replace(/^www\./, ''), src = player(f.u), site = f.o && !f.o.toLowerCase().startsWith(host) ? `${f.o} · ${host}` : host;
  if (src) return <VideoCard {...p} src={src} site={site} />;
  return <a class="lcard" href={f.u} title={f.u} onClick={(e) => { e.preventDefault(); call('open', f.u); }}><small>{site}</small><strong>{f.c}</strong>
    {f.id && !bad && (f.st === 'here' ? <span class="lpic" style={fit(f, 400, 260)}><img src={url('m', srv.id, m.id, f.i)} alt="" onError={() => setBad(true)} /></span> : f.st === 'none' ? <button type="button" class="btn" onClick={(e) => { e.preventDefault(); e.stopPropagation(); act('getFile', m.id, f.i, false); }}>Show picture</button> : <span class="lpic" style={fit(f, 400, 260)} />)}</a>;
}

/* ---- files inside a message ---- */
function status(f) {
  if (f.err) return f.err;
  if (f.st === 'get') return `${Math.floor(f.part * 100)}% of ${size(f.s)}${f.rate ? `, ${size(f.rate)}/s` : ''}`;
  if (f.st === 'wait') return `${f.part ? Math.floor(f.part * 100) + '% here. ' : ''}Waiting for someone who has it`;
  return f.st === 'queue' ? 'Waiting for other downloads' : size(f.s);
}
function Row({ at, f, own, act }) {
  const busy = f.st !== 'here' && f.st !== 'none', go = (name, ...a) => () => { if (name === 'cancelFile' || allowAttachment(f)) act(name, ...at, ...a); };
  return <div class="file"><Icon n="file" s={24} /><div><strong title={f.n}>{f.n}</strong>{f.warning && <small class="warn">{warningText(f.warning)}</small>}<small class={f.err ? 'warn' : ''}>{own && f.st === 'none' && !f.err ? `${size(f.s)}, no longer on this PC` : status(f)}</small>{busy && <progress max="1" value={f.part} aria-label={`Download of ${f.n}`} />}</div>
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
    if (f.u) return <Card key={f.i} srv={srv} m={m} f={f} act={act} />;
    if (f.g) return <Online key={f.i} f={f} show={online} />;
    const at = [m.id, f.i], k = f.warning || broken[f.i] ? '' : kind(f.t), src = url('m', srv.id, m.id, f.i), bad = () => setBroken((b) => ({ ...b, [f.i]: true })), row = <Row at={at} f={f} own={own} act={act} />;
    if (k === 'image' && f.st === 'here') return <button key={f.i} type="button" class="pic" style={fit(f)} aria-label={`Open ${f.n}`} onClick={() => zoom({ m, i: f.i })}><img src={src} alt={f.n} onError={bad} /></button>;
    if (k === 'image' && f.w && !own) return <div key={f.i} class="pic none" style={fit(f)}><span title={f.n}>{status(f)}</span>{f.st === 'none' ? <button class="btn" onClick={() => act('getFile', ...at, false)}>Show picture</button> : <><progress max="1" value={f.part} aria-label={`Download of ${f.n}`} /><button class="btn" onClick={() => act('cancelFile', ...at)}>Cancel</button></>}</div>;
    if (f.st === 'here' && k === 'video') return <div key={f.i} class="media"><video src={src} controls preload="metadata" style={fit(f, 480, 320)} onError={bad} />{row}</div>;
    if (f.st === 'here' && k === 'audio') return <div key={f.i} class="media"><audio src={src} controls preload="metadata" onError={bad} />{row}</div>;
    return <div key={f.i}>{row}</div>;
  });
}
export const gifOf = (m) => m.f.find((f) => !f.u && (f.g || f.id && f.st === 'here' && isGif(f.t)));
/** One picture, as large as the window allows. */
export function Zoom({ srv, at, act, close }) {
  const ref = useRef(), m = srv.messages.find((x) => x.id === at.m.id), f = m?.f.find((x) => x.i === at.i);
  useEffect(() => { ref.current?.showModal(); }, []); useEffect(() => { if (!f) close(); }, [!f]); if (!f) return null;
  return <dialog ref={ref} class="zoom" aria-label={f.n} onClose={close} onClick={(e) => { if (e.target === ref.current || e.target.tagName === 'FIGURE') ref.current.close(); }}><figure><img src={url('m', srv.id, m.id, f.i)} alt={f.n} /></figure>
    <div><span title={f.n}>{f.n}</span><small>{size(f.s)}</small>{f.saved ? <button class="btn" onClick={() => act('showFile', m.id, f.i)}>Show in folder</button> : <button class="btn" onClick={() => act('saveFile', m.id, f.i)}>Save</button>}<IB icon="x" label="Close" onClick={() => ref.current.close()} /></div></dialog>;
}

/* ---- GIFs ---- */
export function Gifs({ at, close, send, settings }) {
  const [tab, setTab] = useState(null), [l, setL] = useState(null), [err, setErr] = useState(''), [busy, setBusy] = useState(false), [web, setWeb] = useState(false), load = () => call('gifs').then(setL);
  useEffect(() => { load(); call('fileSettings').then((s) => { setWeb(s.online); setTab((t) => t ?? (s.online ? 'web' : 'own')); }); }, []);
  const add = async (files) => { setBusy(true); setErr(''); for (const x of files) try { const f = await ready(x); await call('addGif', f.key, f.w, f.l); } catch (e) { setErr(e.message); } setBusy(false); load(); };
  return <Pop at={at} close={close} cls="emo gifs" label="GIFs"><Seg label="Where from" value={tab} options={[['web', 'Search online'], ['own', 'My GIFs']]} set={(t) => { setTab(t); load(); }} />
    {!tab ? null : tab === 'web' ? <Web send={send} settings={settings} /> : <><div class="gg">{l?.filter((g) => web || !g.g).map((g) => <div key={g.id}><button type="button" title={g.name} aria-label={`Send ${g.name}`} onClick={() => send({ gif: g.id })}><img src={g.g ?? url('g', g.id)} alt="" loading="lazy" /></button><IB icon="x" size={14} label={`Remove ${g.name} from my GIFs`} onClick={async () => { await call('dropGif', g.id); load(); }} /></div>)}</div>
      {l && !l.length && <p class="note">Your own collection is empty. Add GIFs from this PC, or use the star on any GIF.</p>}{!web && l?.some((g) => g.g) && <p class="note">Favorites from KLIPY are hidden while online GIFs are off.</p>}{err && <p class="err" role="alert">{err}</p>}
      <Choose add={add} accept=".gif,.webp">{(open) => <button type="button" class="btn" disabled={busy} onClick={open}>{busy ? 'Adding…' : 'Add GIFs from this PC'}</button>}</Choose></>}</Pop>;
}
function Web({ send, settings }) {
  const [on, setOn] = useState(null), [q, setQ] = useState(''), [r, setR] = useState(null), [err, setErr] = useState(''), [fav, setFav] = useState(new Set()), input = useRef(), favs = () => call('gifs').then((l) => setFav(new Set(l.map((g) => g.id)))); useEffect(() => { favs(); }, []);
  const star = async (g) => { try { await call('keepOnline', { g: g.g, n: g.n, w: g.w, l: g.l }, !fav.has(g.g)); favs(); } catch (e) { setErr(e.message); } };
  useEffect(() => { call('fileSettings').then((s) => setOn(s.online)); }, []); useEffect(() => input.current?.focus(), [on]);
  useEffect(() => { if (!on) return; let live = true; const t = setTimeout(() => call('searchGifs', q).then((x) => { if (live) { setR(x); setErr(''); } }, (e) => live && setErr(e.message)), q.trim() ? 400 : 0); return () => { live = false; clearTimeout(t); }; }, [q, on]);
  if (on === null) return null;
  if (!on) return <div class="gg-off"><p>Online search is off. When it is on, KLIPY gets the words you search for, and your IP address when GIFs load.</p><button type="button" class="btn" onClick={settings}>Open settings</button></div>;
  return <><label class="find"><Icon n="search" s={16} /><input ref={input} value={q} placeholder="Search KLIPY" aria-label="Search KLIPY" onInput={(e) => setQ(e.target.value)} /></label>{err && <p class="err" role="alert">{err}</p>}{r && !r.length && <p class="note">No GIFs found.</p>}<div class="gg">{r?.map((g) => <div key={g.g}><button type="button" title={g.n} aria-label={`Send ${g.n}`} onClick={() => send({ g: g.g, n: g.n, w: g.w, l: g.l })}><img src={g.small} alt="" loading="lazy" /></button><IB icon="star" size={15} class={fav.has(g.g) ? 'lit' : ''} label={fav.has(g.g) ? 'Remove from my GIFs' : 'Add to my GIFs'} onClick={() => star(g)} /></div>)}</div>
    <small class="by">Powered by KLIPY</small></>;
}

/* ---- settings ---- */
const AGES = [[30, '1 month'], [90, '3 months'], [365, '1 year']];
/** What the app keeps on this PC, and how to get the space back. */
export function StorageSettings() {
  const [s, setS] = useState(null), [ask, setAsk] = useState(false), load = () => call('storage').then(setS), put = async (o) => { await call('setStorage', o); load(); }; useEffect(() => { load(); }, []);
  if (!s) return null; const sum = (l) => l.reduce((n, x) => n + x[1], 0), parts = [['Files from others', sum(s.others), 'p1'], ['Copies of files you sent', sum(s.mine), 'p2'], ['My GIFs and pinned files', sum(s.fixed), 'p3'], ['Messages', s.chats, 'p4'], ['Temporary files', s.cache, 'p5']], all = parts.reduce((n, p) => n + p[1], 0);
  return <><div class="stor"><p><strong>{size(all)}</strong> used by Yapyard, {size(s.free)} free on this disk</p><div class="sbar" aria-hidden="true">{parts.map(([n, b, c]) => b > 0 && <i key={n} class={c} style={{ flexGrow: b }} />)}</div><ul>{parts.map(([n, b, c]) => <li key={n}><i class={c} /><span>{n}</span><b>{size(b)}</b></li>)}</ul></div>
    <div class="row"><div><strong>Free up space</strong><p>Removes files from chats on this PC. Messages, your GIFs, pinned files and files saved in your own folders stay.</p></div><button class="btn" onClick={() => setAsk(true)}>Choose what to remove</button></div>
    <div class="row"><div><strong>Remove old files by themselves</strong><p>{s.days ? 'Files from others go when their message is older than this. You can download them again while someone still has them.' : 'Files stay until you remove them.'}</p></div><Seg label="Remove old files by themselves" value={s.days} options={[[0, 'Never'], ...AGES]} set={(days) => put({ days })} /></div>
    {!s.all && <div class="row"><div><strong>Space for files from others</strong><p>When it is full, new files wait until you download them.</p></div><Seg label="Space for files from others" value={s.room} options={[[1, '1 GB'], [5, '5 GB'], [20, '20 GB'], [100, '100 GB']]} set={(room) => put({ room })} /></div>}
    {ask && <FreeUp s={s} close={() => { setAsk(false); load(); }} />}</>;
}
function FreeUp({ s, close }) {
  const [days, setDays] = useState(30), [own, setOwn] = useState(false), end = days ? Date.now() - days * 864e5 : Infinity, n = [...s.others, ...own ? s.mine : []].reduce((k, [ts, b]) => k + (ts < end ? b : 0), s.cache);
  return <Dialog title="Free up space" onClose={close}><Form danger button={`Remove ${size(n)}`} go={async () => { await call('freeSpace', days, own); close(); }}><div class="field"><span>Files older than</span><Seg label="Files older than" value={days} options={[...AGES, [0, 'All files']]} set={setDays} /></div>
    <label class="row tog"><div><strong>Also files I sent</strong><p>Friends who do not have them yet can no longer get them from you.</p></div><input type="checkbox" role="switch" checked={own} onChange={(e) => setOwn(e.target.checked)} /></label><p class="note">Removed files show a download button. They come back only while another member still has them.</p></Form></Dialog>;
}

const MB = 1024 ** 2, ALL = 10 * 1024 * MB; // the largest file that can be sent, so it means all of them
export function FileSettings() {
  const [s, setS] = useState(null), [key, setKey] = useState(''), [ask, setAsk] = useState(false), put = async (o) => setS(await call('setFileSettings', o));
  useEffect(() => { call('fileSettings').then(setS); }, []);
  if (!s) return null;
  return <><div class="row"><div><strong>Save files to</strong><p class="path">{s.dir}</p></div><button class="btn" onClick={async () => setS(await call('chooseFolder'))}>Change</button></div>
    <div class="row"><div><strong>Get files by themselves up to</strong><p>They then stay available when the sender is offline. {s.auto >= ALL ? 'Every file comes by itself, as long as your disk keeps 10 GB free.' : s.auto ? 'Larger ones wait until you download them.' : 'Now every file waits until you download it.'}</p></div><Seg label="Get files by themselves up to" value={s.auto} options={[[0, 'Never'], [25 * MB, '25 MB'], [100 * MB, '100 MB'], [500 * MB, '500 MB'], [ALL, 'No limit']]} set={(auto) => put({ auto })} /></div>
    <label class="row tog"><div><strong>Online GIFs</strong><p>Search GIFs on KLIPY and show the ones friends send from there. Searches go through our own small server. KLIPY gets the words, and your IP address when GIFs load.</p></div><input type="checkbox" role="switch" checked={s.online} onChange={(e) => put({ online: e.target.checked })} /></label>
    <label class="row tog"><div><strong>Link previews</strong><p>When you write a link, your PC reads the page and sends its title and picture along. The website gets your IP address. Friends who read your message do not contact it. Playing a video in the chat connects you to YouTube.</p></div><input type="checkbox" role="switch" checked={s.links} onChange={(e) => put({ links: e.target.checked })} /></label>
    {s.online && <div class="row"><div><strong>Your own KLIPY key</strong><p>{s.key ? 'Saved on this PC. It is used only when our GIF search is not available.' : <>Not needed. Only if you want to search while our GIF search is not available, you can get one from a <a href="https://klipy.com/developers" onClick={(e) => { e.preventDefault(); call('open', 'https://klipy.com/developers'); }}>KLIPY developer account</a>.</>}</p></div>{s.key ? <button class="btn" onClick={() => put({ key: '' })}>Remove</button> : <button class="btn" onClick={() => setAsk(true)}>Enter key</button>}</div>}
    {ask && <Dialog title="Enter your KLIPY key" onClose={() => setAsk(false)}><Form button="Save key" go={async () => { await put({ key }); setKey(''); setAsk(false); }}><Field label="Key" type="password" value={key} autofocus onInput={(e) => setKey(e.target.value)} /></Form></Dialog>}</>;
}
