// The call on screen: the big view, the list under a voice channel, the buttons, and the voice settings.
import { open as shown } from './relay.js';
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Avatar, IB, Icon, LINUX, Seg, call, tint } from './base.jsx';
import { Pop, rectOf } from './panels.jsx';
import * as voice from './voice.js';
import * as video from './video.js';
import { Eye, Offer, ShareDialog, Stage, Stages, StreamMenu, Vid, VideoButtons, useVideo } from './share.jsx';
import { BoardButton, useBoard } from './board.jsx';
import { ping } from './transport.js';

export const useSound = () => { const [, n] = useState(0); useEffect(() => voice.onSound(() => n((x) => x + 1)), []); return voice.now; };
const state = (p) => p.hush ? 'Muted by a moderator' : p.d ? 'Deafened' : p.m ? 'Muted' : '';
const Marks = ({ p, s }) => <>{(p.m || p.hush) && <Icon n="micoff" s={s} />}{p.d && <Icon n="headoff" s={s} />}</>;

const two = (n) => String(n).padStart(2, '0');
export const span = (ms) => { const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; return h ? `${h}:${two(m)}:${two(s % 60)}` : `${two(m)}:${two(s % 60)}`; };
/** How long at least two people have been in the call. */
export function Timer({ from }) {
  const [, n] = useState(0); useEffect(() => { if (!from) return; const t = setInterval(() => n((x) => x + 1), 1000); return () => clearInterval(t); }, [!from]);
  return from ? <time class="timer" role="timer" title="How long this call has been going">{span(Date.now() - from)}</time> : null;
}
export function InChannel({ people, live, open, menu, watch }) {
  const now = useSound();
  return <div class="inv">{people.map((p) => <button key={p.pub} title={state(p) || undefined} onClick={() => open(p.pub)} onContextMenu={(e) => menu(e, p.pub)}><span class={live && now.talking.has(p.pub) ? 'ring' : ''}><Avatar id={p.pub} color={p.color} s={22} /></span><span class="nm">{p.name}</span>{p.c && <Icon n="cam" s={14} />}<Marks p={p} s={14} />{p.s && <span class="shr" title="Watch the stream" onClick={(e) => { if (!watch) return; e.stopPropagation(); watch(p.pub); }}>Sharing</span>}</button>)}</div>;
}
export function MicButtons() {
  useSound(); const { m, d } = voice.set;
  return <><IB icon={m || d ? 'micoff' : 'mic'} label={m || d ? 'Unmute' : 'Mute'} aria-pressed={m || d} class={m || d ? 'off' : ''} onClick={voice.mute} /><IB icon={d ? 'headoff' : 'head'} label={d ? 'Undeafen' : 'Deafen'} aria-pressed={d} class={d ? 'off' : ''} onClick={voice.deafen} /></>;
}
const Noise = () => { const now = useSound(), on = voice.set.noise !== 'off'; return <IB icon="wave" aria-pressed={on} class={on ? 'lit' : ''} label={`Noise canceling is ${!on ? 'off' : now.noise === 'basic' ? 'on, simple' : `on, ${now.noise === 'light' ? 'light' : 'strong'}`}`} onClick={() => voice.change({ noise: on ? 'off' : localStorage.noise ?? 'strong' })} />; };
export function Status({ v, show }) {
  const now = useSound(), [ms, setMs] = useState(null), ids = v.people.filter((p) => !p.me).flatMap((p) => p.ids), key = ids.join();
  useEffect(() => { let live = true; const f = async () => { const l = (await Promise.all(ids.map((id) => ping(v.srv, id)))).filter((x) => x != null); if (live) setMs(l.length ? Math.round(l.reduce((a, b) => a + b) / l.length) : null); }; f(); const t = setInterval(f, 4000); return () => { live = false; clearInterval(t); }; }, [v.srv, key]);
  return <div class={`vcard call ${now.problem ? '' : 'ok'}`} role="status"><button onClick={show} title="Show the call"><strong class="inn"><span>In {v.name}</span><Timer from={v.from} /></strong><small>{now.problem ? 'Listening only' : !ids.length ? v.server : ms == null ? 'Connecting' : `${shown() ? 'Direct' : 'IP addresses hidden'}, ${ms} ms`}</small></button><BoardButton may={!!v.people.find((p) => p.me)?.b} /><Noise /><IB icon="hang" label="Leave voice" class="bad" onClick={voice.leave} /></div>;
}
const Volume = ({ pub, name = 'Volume for you' }) => { useSound(); const v = voice.set.vol[pub] ?? 1; return <label class="vol"><span>{name}</span><input type="range" min="0" max="200" step="5" value={Math.round(v * 100)} aria-label={name} onInput={(e) => voice.volume(pub, e.target.value / 100)} /><b>{Math.round(v * 100)}%</b></label>; };

/** The largest wide tiles that let everyone be seen at once. More people, smaller tiles. */
export function fit(n, w, h, gap = 12) {
  // One or two people get the size of a place for four, so the view does not jump when others join.
  const most = n < 3 ? Math.min(480, Math.max(200, (w - gap) / 2)) : 480; let best = { w: 0, cols: 1 };
  for (let cols = 1; cols <= n; cols++) { const rows = Math.ceil(n / cols), x = Math.min((w - gap * (cols - 1)) / cols, (h - gap * (rows - 1)) / rows * 16 / 9, most); if (x > best.w - 0.5) best = { w: x, cols }; }
  return { w: Math.floor(best.w), h: Math.floor(best.w * 9 / 16), cols: best.cols };
}
function Tiles({ n, low, size, children }) {
  const box = useRef(), [t, setT] = useState(null);
  useLayoutEffect(() => { const f = () => { const { clientWidth: w, clientHeight: h } = box.current; setT(fit(n, w - 1, h)); }; f(); const o = new ResizeObserver(f); o.observe(box.current); return () => o.disconnect(); }, [n]);
  useEffect(() => { if (t) size(t.h); }, [t?.h]);
  return <div class={`tiles ${low ? 'low' : ''}`} ref={box}>{t && <div class={`grid ${t.h < 130 ? 'small' : ''}`} style={{ '--w': t.w + 'px', '--h': t.h + 'px', '--a': Math.round(Math.min(88, t.h * 0.44)) + 'px', width: t.cols * t.w + (t.cols - 1) * 12 + 1 + 'px' }}>{children}</div>}</div>;
}

export function Call({ v, srv, hush }) {
  const now = useSound(), vid = useVideo(), snd = useBoard(), [pop, setPop] = useState(null), [dlg, setDlg] = useState(false), [err, setErr] = useState(''), n = v.people.length, p = pop && v.people.find((x) => x.pub === pop.pub), m = p && srv.members.find((x) => x.pub === p.pub), w = video.watched(), note = now.problem || vid.problem || video.darkWhy() || voice.silent() || now.note, self = v.people.find((x) => x.me), own = vid.screen, [large, setLarge] = useState(false), big = large && own, [ctx, setCtx] = useState(null), of = ctx && v.people.find((x) => x.pub === ctx.pub && x.s);
  const offers = v.people.filter((x) => x.s && !x.me && !w.some((y) => y.pub === x.pub)), open = w.length + (big ? 1 : 0), menu = (e, x) => { e.preventDefault(); e.stopPropagation(); setPop(null); setCtx({ pub: x.pub, x: e.clientX, y: e.clientY, n: e.timeStamp }); };
  useEffect(() => { if (!own) setLarge(false); }, [!own]);
  useEffect(() => () => video.looking(false), []);
  // In full screen only what is inside the stream can be clicked, so its menu lives there.
  const inside = (pub) => w.some((x) => x.pub === pub) || (big && pub === self.pub), sheet = of && <StreamMenu key={ctx.n} p={of} x={ctx.x} y={ctx.y} close={() => setCtx(null)} change={() => setDlg(true)} />;
  const info = (x) => state(x) || (!x.me && !now.linked.has(x.pub) ? 'Connecting' : x.me ? 'You' : x.far ? `Through ${x.by || 'a friend'}` : '');
  const tile = (x) => { const ask = (e) => setPop({ pub: x.pub, at: rectOf(e.currentTarget.querySelector('.av') ?? e.currentTarget) }), cam = x.c && video.camOf(x); return <div key={x.pub} class={`tile ${now.talking.has(x.pub) ? 'talk' : ''} ${cam ? 'cam' : ''}`} onContextMenu={(e) => { if (!x.me) { e.preventDefault(); ask(e); } }}>{cam && <Vid key={cam.id} stream={cam} mirror={x.me} />}<button class="face" disabled={x.me} aria-label={x.name} onClick={ask} data-keep>{!cam && <Avatar id={x.pub} color={x.color} s={88} />}<span class="nm" style={{ color: tint(srv.who[x.pub]) }}><span>{x.name}</span><Marks p={x} s={16} /></span>{!cam && <small>{info(x)}</small>}</button>{snd.on.has(x.pub) && <span class="plays" role="status"><b>{snd.on.get(x.pub).emoji}</b>{snd.on.get(x.pub).name}</span>}{x.s && <span class="tag">Sharing</span>}</div>; };
  return <main class="main"><div class="chead"><Icon n="vol" s={22} /><strong>{v.name}</strong><Timer from={v.from} /><span class="topic">{n === 1 ? 'Only you so far' : `${n} people${shown() ? ', connected directly' : ''}`}</span></div>
    <div class="voice">{note && <p class="vnote" role="alert">{note}</p>}
      {open > 0 && <Stages n={open}>{w.map((x) => <Stage key={x.pub} p={x} menu={menu}>{of?.pub === x.pub && sheet}</Stage>)}{big && <Stage key="own" p={{ ...self, s: [own.h, own.fps], x: !!vid.dark.pic }} own={own.stream} menu={menu} close={() => setLarge(false)}>{of?.me && sheet}</Stage>}</Stages>}{open > 0 && offers.length > 0 && <div class="offers">{offers.map((x) => <Offer key={x.pub} p={x} menu={menu} slim />)}</div>}<Tiles n={n + (open ? 0 : offers.length) + (own && !big ? 1 : 0)} low={open > 0} size={(h) => video.looking(true, h)}>{!open && offers.map((x) => <Offer key={'o' + x.pub} p={x} menu={menu} />)}{v.people.map(tile)}{own && !big && <div key="own" class="tile cam scr" onContextMenu={(e) => menu(e, self)}><Eye pub={self.pub} /><Vid key={own.stream.id} stream={own.stream} />{vid.dark.pic && <p class="blk">Black for viewers</p>}<button class="face" aria-label="Make your stream larger" title="Make larger" onClick={() => setLarge(true)}><span class="nm"><span>Your stream</span></span></button></div>}</Tiles>
      {voice.set.ptt && <p class="vnote soft">{voice.set.key ? `Hold ${voice.set.key.name} to talk` : 'Push to talk is on, but no key is chosen. Choose one in Settings, Voice.'}</p>}{err && <p class="err" role="alert">{err}</p>}
      <div class="ctrls"><MicButtons /><VideoButtons may={srv.can.share} open={() => setDlg(true)} /><Noise /><BoardButton may={srv.can.sound} /><IB icon="hang" label="Leave voice" class="bad" onClick={voice.leave} /></div></div>
    {dlg && <ShareDialog onClose={() => setDlg(false)} />}{of && !inside(of.pub) && sheet}
    {p && !p.me && <Pop key={p.pub} at={pop.at} close={() => setPop(null)} cls="pvol" label={p.name}><h2>{p.name}</h2><Volume pub={p.pub} />{p.s && <Volume pub={'s:' + p.pub} name="Stream volume" />}{srv.can.mute && m?.below && <button class="btn" onClick={async () => { try { await hush(p.pub, !p.hush); setErr(''); } catch (e) { setErr(e.message); } setPop(null); }}>{p.hush ? 'Let them speak again' : 'Mute for everyone'}</button>}{srv.can.mute && m?.below && <button class="btn danger" onClick={async () => { setPop(null); try { await call('kickVoice', srv.id, p.pub); setErr(''); } catch (e) { setErr(e.message); } }}>Kick from call</button>}</Pop>}</main>;
}
export function CallButton({ ch, join }) {
  return <main class="main"><div class="chead"><Icon n="vol" s={22} /><strong>{ch.name}</strong></div><div class="voice mid"><h1>{ch.people.length ? `${ch.people.length} in ${ch.name}` : `Nobody is in ${ch.name}`}</h1><button class="btn pri" disabled={!ch.join} onClick={join}>Join voice</button></div></main>;
}

/* ---- settings ---- */
const Row = ({ t, d, children }) => <div class="row"><div><strong>{t}</strong>{d && <p>{d}</p>}</div>{children}</div>;
const Level = ({ t, d, k }) => { const n = Math.round(voice.set[k] * 100); return <Row t={t} d={d}><span class="lev"><input type="range" min="0" max="200" step="5" value={n} aria-label={t} onInput={(e) => voice.change({ [k]: e.target.value / 100 })} /><b>{n}%</b></span></Row>; };
const Tog = ({ t, d, k }) => <label class="row tog"><div><strong>{t}</strong><p>{d}</p></div><input type="checkbox" role="switch" checked={voice.set[k]} onChange={(e) => voice.change({ [k]: e.target.checked })} /></label>;
const KEYNAMES = { ' ': 'Space', Control: 'Ctrl', Meta: LINUX ? 'Super' : 'Windows' }, MOUSE = { 1: [4, 'Middle mouse button'], 3: [5, 'Mouse button 4'], 4: [6, 'Mouse button 5'] };
export function VoiceSettings() {
  const now = useSound(), [dev, setDev] = useState({ mic: [], out: [] }), [bars, setBars] = useState([[], []]), [why, setWhy] = useState(''), [ask, setAsk] = useState(false), grab = useRef();
  const list = () => voice.devices().then(setDev);
  useEffect(() => { list(); const off = voice.onDevices(list); return () => { off(); voice.test(false); }; }, []);
  useEffect(() => { setWhy(''); if (!now.testing) return; list(); setBars([[], []]); const t = setInterval(() => { const l = voice.levels(); setWhy(voice.silent()); setBars((b) => b.map((x, i) => [...x, l[i]].slice(-56))); }, 70); return () => clearInterval(t); }, [now.testing]);
  useEffect(() => {
    if (!ask) return; const done = (key) => { setAsk(false); if (key) voice.change({ key }); };
    const k = (e) => { e.preventDefault(); e.stopPropagation(); if (e.key === 'Escape') return done(); const vk = e.keyCode; if (vk > 0 && vk < 255) done({ vk, name: KEYNAMES[e.key] ?? (e.code.startsWith('Numpad') ? 'Numpad ' + e.key : e.key.length === 1 ? e.key.toUpperCase() : e.key) }); }, m = (e) => { if (MOUSE[e.button]) { e.preventDefault(); done({ vk: MOUSE[e.button][0], name: MOUSE[e.button][1] }); } else if (!grab.current?.contains(e.target)) done(); };
    addEventListener('keydown', k, true); addEventListener('mousedown', m, true); return () => { removeEventListener('keydown', k, true); removeEventListener('mousedown', m, true); };
  }, [ask]);
  const pick = (k, label) => { const l = dev[k], v = l.some((x) => x.id === voice.set[k]) ? voice.set[k] : ''; return <span class="sel"><select aria-label={label} value={v} onChange={(e) => voice.change({ [k]: e.target.value, [k + 'Name']: e.target.value ? l.find((x) => x.id === e.target.value).name : '' })}>{l.length ? l.map((x) => <option value={x.id}>{x.name}</option>) : <option value="">None found</option>}</select><Icon n="down" s={16} /></span>; };
  const Bars = ({ l, c }) => <div class={`bars ${c}`}>{Array.from({ length: 56 }, (_, i) => { const v = l[i - 56 + l.length] ?? 0; return <i style={{ height: Math.max(3, Math.min(100, (20 * Math.log10(v + 1e-6) + 70) * 1.7)) + '%' }} />; })}</div>;
  return <><Row t="Microphone">{pick('mic', 'Microphone')}</Row><Level t="Microphone volume" d="How loud friends hear you, in every channel." k="micVol" />
    <Row t="Speakers">{pick('out', 'Speakers')}</Row><Level t="Speaker volume" d="How loud calls are for you, in every channel. Friends, shared screens and sounds together." k="outVol" />
    <Row t="Noise canceling" d="Removes keyboard, fans and traffic. Runs on your PC. Strong is cleaner, Light is quicker and uses less power."><Seg label="Noise canceling" value={voice.set.noise} options={[['off', 'Off'], ['light', 'Light'], ['strong', 'Strong']]} set={(noise) => { if (noise !== 'off') localStorage.noise = noise; voice.change({ noise }); }} /></Row>
    <div class="wv"><div><span>Your mic</span><Bars l={bars[0]} c="" /></div><div><span>What friends hear</span><Bars l={bars[1]} c="cl" /></div><div class="wvb"><button class="btn" aria-pressed={now.testing} onClick={() => voice.test(!now.testing)}>{now.testing ? 'Stop the test' : 'Test my mic'}</button><small>{now.testing ? 'You hear yourself live, the way friends hear you. With speakers, turn them down or use headphones. Friends in a call do not hear the test.' : 'Hear yourself live, the way friends hear you.'}</small></div></div>
    {why && <p class="err verr" role="alert">{why}</p>}{(now.problem || now.note) && <p class="err verr" role="alert">{now.problem || now.note}</p>}
    <Tog t="Echo canceling" d="Stops others hearing themselves through your speakers." k="echo" /><Tog t="Level my volume" d="Keeps you equally loud when you lean away." k="level" /><Tog t="Push to talk" d="Your mic only opens while a key is held." k="ptt" />
    {voice.set.ptt && <Row t="Key to hold" d={LINUX ? 'On Linux it works while the Yapyard window is in front, not inside a game.' : 'Also works while a game is in front. Yapyard only checks this one key.'}><button ref={grab} class="btn" onClick={() => setAsk(true)}>{ask ? 'Press a key' : voice.set.key?.name ?? 'Choose a key'}</button></Row>}</>;
}
export { Volume };
