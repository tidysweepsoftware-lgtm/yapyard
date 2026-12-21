// What people see of screen sharing and cameras: the large picture, the pop-up to start sharing, and the settings page.
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import { Avatar, Dialog, IB, Icon, Seg, list } from './base.jsx';
import { Pop } from './panels.jsx';
import { Volume } from './call.jsx';
import * as video from './video.js';
import * as voice from './voice.js';
import { mbps } from './steps.js';

export const useVideo = () => { const [, n] = useState(0); useEffect(() => video.onVideo(() => n((x) => x + 1)), []); return video.now; };
export function Vid({ stream, mirror, size, cls = '' }) {
  const ref = useRef(); useEffect(() => { const v = ref.current; if (v.srcObject !== stream) { v.srcObject = stream; v.play().catch(() => {}); } }, [stream]);
  useEffect(() => () => { if (ref.current) ref.current.srcObject = null; }, []);
  const say = (e) => size?.(e.target.videoHeight); return <video ref={ref} class={`${mirror ? 'mir ' : ''}${cls}`} muted playsinline autoplay disablepictureinpicture onResize={say} onLoadedMetadata={say} />;
}
/** The sound of the shared screen, only for this person. The button silences it and brings it back. */
const silence = (pub, off) => voice.silence('s:' + pub, off);
function Sound({ p, s }) {
  const [, n] = useState(0), k = 's:' + p.pub, v = voice.set.vol[k] ?? 1;
  useEffect(() => { const f = () => n((x) => x + 1), off = voice.onSound(f); s.addEventListener('addtrack', f); s.addEventListener('removetrack', f); return () => { off(); s.removeEventListener('addtrack', f); s.removeEventListener('removetrack', f); }; }, [s]);
  if (!s.getAudioTracks().length) return <span class="ssnd no">Shared without sound</span>;
  return <span class="ssnd"><IB icon={v ? 'vol' : 'volx'} label={v ? 'Turn stream sound off' : 'Turn stream sound on'} aria-pressed={!v} onClick={() => silence(p.pub, v > 0)} /><input type="range" min="0" max="200" step="5" value={Math.round(v * 100)} aria-label="Volume of this screen" onInput={(e) => voice.volume(k, e.target.value / 100)} /><b>{Math.round(v * 100)}%</b></span>;
}
/** How many people watch a stream. Pointing at it says who. */
export function Eye({ pub }) { const l = video.viewers(pub); return <span class="eye" role="img" aria-label={`${l.length} watching`} title={l.length ? `Watching: ${l.map((p) => p.me ? 'You' : p.name).join(', ')}` : 'Nobody is watching yet'}><Icon n="eye" s={16} />{l.length}</span>; }
/** The right-click menu of a stream. For the own one, the sound switch is for everyone who watches. */
export function StreamMenu({ p, x, y, close, change }) {
  const now = useVideo(), [, again] = useState(0); useEffect(() => voice.onSound(() => again((n) => n + 1)), []);
  const own = p.me, on = now.picks.has(p.pub), s = own ? now.screen?.stream : video.screenOf(p), none = own ? !now.screen?.sound : on && !!s && !s.getAudioTracks().length, loud = own ? !now.screen?.quiet : voice.set.vol['s:' + p.pub] !== 0, go = (f) => () => { close(); f(); };
  return <Pop over at={{ top: y, bottom: y - 8, right: x + 280, below: true }} close={close} cls="pvol smenu" label={own ? 'Your stream' : `${p.name}’s stream`}><h2>{own ? 'Your stream' : `${p.name}’s stream`}</h2>
    <label class="row tog"><div><strong>Stream sound</strong>{(none || own) && <p>{!none ? 'For everyone who watches.' : own ? 'Turning it on stops the picture for a moment.' : 'Shared without sound.'}</p>}</div><input type="checkbox" role="switch" checked={loud && !none} disabled={none && !own} onChange={(e) => own ? none ? video.change(null, true) : video.hush(!e.target.checked) : silence(p.pub, !e.target.checked)} /></label>
    {!own && !none && <Volume pub={'s:' + p.pub} name="Stream volume" />}
    {own ? <><button onClick={go(() => { if (document.fullscreenElement) document.exitFullscreen(); change(); })}>Change window or quality</button><button class="bad" onClick={go(() => video.stop('screen'))}>Stop sharing</button></> : on ? <button onClick={go(() => video.unwatch(p.pub))}>Stop watching</button> : <Choice p={p} then={close} long />}</Pop>;
}
/** Watch a stream. While another one is open: instead of it, or beside it. */
export function Choice({ p, then, long }) {
  if (!video.reach(p)) return <span class={long ? 'note' : ''} title="Your network and theirs refuse a direct connection, and nobody in this call can pass the picture on. A friend who is connected to both of you can, with the newest Yapyard.">Not reachable from here</span>;
  const more = video.watched().length > 0, go = (add) => () => { then?.(); video.watch(p.pub, add); };
  if (!more) return <button class={long ? '' : 'btn pri'} onClick={go(false)}>Watch stream</button>;
  return long ? <><button onClick={go(false)}>Watch this one instead</button><button onClick={go(true)}>Watch beside the others</button></> : <><button class="btn pri" title="Watch beside the others" onClick={go(true)}>Add</button><button class="btn" title="Watch this one instead" onClick={go(false)}>Switch</button></>;
}
/** A stream that waits for a click. */
export const Offer = ({ p, menu, slim }) => slim ? <div class="offer" onContextMenu={(e) => menu(e, p)}><Icon n="screen" s={18} /><strong>{p.name}’s stream</strong><Eye pub={p.pub} /><div class="wbt"><Choice p={p} /></div></div> : <div class="tile ask" onContextMenu={(e) => menu(e, p)}><Eye pub={p.pub} /><Icon n="screen" s={34} /><strong>{p.name}’s stream</strong><div class="wbt"><Choice p={p} /></div></div>;
/** The streams that are open, as large as the space allows. */
export function Stages({ n, children }) {
  const box = useRef(), [cols, setCols] = useState(1);
  useLayoutEffect(() => { const f = () => { const { clientWidth: w, clientHeight: h } = box.current; let best = 0, c = 1; for (let i = 1; i <= n; i++) { const r = Math.ceil(n / i), x = Math.min((w - 8 * (i - 1)) / i, (h - 8 * (r - 1)) / r * 16 / 9); if (x > best + 1) { best = x; c = i; } } setCols(c); }; f(); const o = new ResizeObserver(f); o.observe(box.current); return () => o.disconnect(); }, [n]);
  return <div class="stages" ref={box} style={{ gridTemplateColumns: `repeat(${cols},minmax(0,1fr))` }}>{children}</div>;
}
/** One open stream. */
export function Stage({ p, own, close, menu, children }) {
  const box = useRef(), [h, setH] = useState(0), [full, setFull] = useState(false), s = own ?? video.screenOf(p), [, again] = useState(0); useVideo(); useEffect(() => voice.onSound(() => again((x) => x + 1)), []);
  useEffect(() => { const f = () => setFull(document.fullscreenElement === box.current); document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f); }, []);
  useEffect(() => { if (!s) setH(0); }, [s]);
  const turn = () => full ? document.exitFullscreen() : box.current.requestFullscreen().catch(() => {});
  return <div class="stage" ref={box} onDblClick={turn} onContextMenu={(e) => menu(e, p)}><Eye pub={p.pub} />{children}{s && <Vid key={s.id} stream={s} size={setH} />}{p.x ? <p class="wait blk">{own ? `Viewers see a black screen while ${video.now.dark.pic || 'a streaming service'} is open.` : 'Black screen: streaming services cannot be shared.'}</p> : !h && <p class="wait">{own || !p.far ? 'Waiting for the picture' : video.reach(p) ? 'Waiting for the picture through a friend' : 'Nobody in this call can pass this picture on right now'}</p>}
    <div class="cap"><Avatar id={p.pub} color={p.color} s={24} /><strong>{own ? 'Your stream' : `${p.name}’s stream`}</strong>{h > 0 && <b>{h}p {h <= 480 ? 30 : p.s[1]}</b>}{!own && voice.set.vol['s:' + p.pub] === 0 && <span class="quiet" title="You turned this sound off"><Icon n="volx" s={18} /></span>}</div>
    <div class="capr" onDblClick={(e) => e.stopPropagation()}>{s && !own && <Sound p={p} s={s} />}<IB icon="full" label={full ? 'Leave full screen' : 'Full screen'} onClick={turn} />{!full && <IB icon="x" label={own ? 'Make smaller' : 'Stop watching'} onClick={close ?? (() => video.unwatch(p.pub))} />}</div></div>;
}
const Quality = ({ h, fps, set }) => <><div class="qrow"><span>Resolution</span><Seg label="Resolution" value={h} options={[[720, '720p'], [1080, '1080p'], [1440, '1440p']]} set={(x) => set({ h: x })} /></div>
  <div class="qrow"><span>Frame rate</span><Seg label="Frame rate" value={fps} options={[[30, '30 fps'], [60, '60 fps']]} set={(x) => set({ fps: x })} /></div>
  <p class="note">Up to {mbps(h, fps)} Mbps of upload for each viewer. It goes down by itself when a connection is too slow.</p></>;
/** The version from the Store has to be allowed by Windows to leave out its yellow frame (main/frame.js). The list waits for that answer. */
function Looking() { const [late, setLate] = useState(false); useEffect(() => { const t = setTimeout(() => setLate(true), 700); return () => clearTimeout(t); }, []); return late && <p class="note" role="status">{SHOP ? 'If Windows asks about the screenshot border, choose Yes. Then no yellow frame appears around what you share. Windows asks only once.' : 'Looking for your screens and windows.'}</p>; }
/** The list of screens or windows. `cur` is the one that is shared right now. */
const Sources = ({ l, tab, pick, cur, set }) => { const shown = l?.filter((x) => x.screen === tab) ?? []; return <div class="srcs" role="listbox" aria-label="What to share">{shown.map((x) => <button key={x.id} role="option" aria-selected={pick?.id === x.id} class={pick?.id === x.id ? 'on' : ''} onClick={() => set(x)}><span>{x.pic ? <img src={x.pic} alt="" /> : x.black ? <em>Black for viewers</em> : <Icon n="screen" s={30} />}{cur === x.id && <b class="live">Sharing</b>}</span><span class="wn">{x.icon && <img src={x.icon} alt="" />}<span title={x.name}>{x.name}</span></span></button>)}{!l && <Looking />}{l && !shown.length && <p class="note">{tab ? 'No screen was found.' : 'No open window was found. Minimized windows do not show up here.'}</p>}</div>; };
/** Choosing what to share. While sharing, the same window changes the source, the sound or the quality, or stops. */
export function ShareDialog({ onClose }) {
  const now = useVideo(), on = now.screen, cur = on?.source.id, [tab, setTab] = useState(on ? !!on.source.screen : true), [l, setL] = useState(null), [pick, setPick] = useState(on?.source ?? null), [o, setO] = useState({ h: video.set.h, fps: video.set.fps, sound: video.set.sound }), [busy, setBusy] = useState(false);
  const load = () => video.sources().then((x) => { setL(x); setPick((p) => x.find((y) => y.id === p?.id) ?? (video.now.screen ? null : x.find((y) => y.screen)) ?? null); }, () => setL([]));
  useEffect(() => { load(); const t = setInterval(load, on ? 10000 : 4000); return () => clearInterval(t); }, [!on]);
  const turn = (x) => { setTab(x); setPick(l?.find((y) => on ? y.id === cur && y.screen === x : y.screen === x) ?? null); }, swap = async (to, sound) => { setBusy(true); await video.change(to, sound); setBusy(false); if (to && !video.now.problem) onClose(); };
  const portal = l?.[0]?.portal ? l[0] : null;
  if (on) return <Dialog title="You are sharing" onClose={onClose}><div class="shd"><p class="cur">{on.name}</p>{!portal && <><Seg label="What to share" value={tab} options={[[true, 'Whole screen'], [false, 'One window']]} set={turn} /><Sources l={l} tab={tab} pick={pick} cur={cur} set={setPick} /></>}{(now.problem || video.darkWhy()) && <p class="err" role="alert">{now.problem || video.darkWhy()}</p>}
    <label class="row tog"><div><strong>Computer sound</strong><p>{on.sound ? 'Everything this PC plays, without your friends’ voices.' : 'Shared without sound. Turning it on stops the picture for a moment.'}</p></div><input type="checkbox" role="switch" checked={on.sound && !on.quiet} disabled={busy} onChange={(e) => on.sound ? video.hush(!e.target.checked) : swap(null, true)} /></label>
    <Quality h={on.h} fps={on.fps} set={(x) => { video.keep(x); video.quality(x); }} />{now.slow.length > 0 && <p class="note">{list(now.slow)} {now.slow.length > 1 ? 'get' : 'gets'} a smaller picture right now, because the connection or this PC cannot keep up.</p>}
    <div class="acts"><button class="btn bad" onClick={() => { video.stop('screen'); onClose(); }}>Stop sharing</button>{portal ? <button class="btn pri" disabled={busy} onClick={() => swap(portal)}>Share something else</button> : <button class="btn pri" disabled={busy || !pick || pick.id === cur} onClick={() => swap(pick)}>Switch to this</button>}</div></div></Dialog>;
  const go = async () => { setBusy(true); video.keep(o); await video.share(pick, o); setBusy(false); onClose(); };
  return <Dialog title="Share your screen" onClose={onClose}><div class="shd">{portal ? <p class="note">When you press Start sharing, Linux asks which screen or window friends may see. Streaming services such as Netflix must not be shared.</p> : <><Seg label="What to share" value={tab} options={[[true, 'Whole screen'], [false, 'One window']]} set={turn} />
    <Sources l={l} tab={tab} pick={pick} set={setPick} /></>}{pick?.black && <p class="note">{pick.black} cannot be shared. Viewers see a black screen and hear no computer sound. YouTube, Twitch, Bilibili and other free sites can be shared.</p>}
    <Quality {...o} set={(x) => setO({ ...o, ...x })} />
    <label class="row tog"><div><strong>Computer sound</strong><p>Everything this PC plays, without your friends’ voices.</p></div><input type="checkbox" role="switch" checked={o.sound} onChange={(e) => setO({ ...o, sound: e.target.checked })} /></label>
    <div class="acts"><button class="btn pri" disabled={!pick || busy} onClick={go}>Start sharing</button></div></div></Dialog>;
}
export function VideoButtons({ may, open }) {
  const now = useVideo(), no = 'Your roles do not allow sharing';
  return <><IB icon="cam" label={!may ? no : now.cam ? 'Turn camera off' : 'Turn camera on'} disabled={!may} aria-pressed={!!now.cam} class={now.cam ? 'lit' : ''} onClick={() => video.camera()} /><IB icon="screen" label={!may ? no : now.screen ? 'You are sharing. Change or stop' : 'Share your screen'} disabled={!may} aria-pressed={!!now.screen} class={now.screen ? 'lit' : ''} onClick={open} /></>;
}
export function VideoSettings() {
  useVideo(); const s = video.set, [cams, setCams] = useState([]), [try_, setTry] = useState(null), [err, setErr] = useState(''), live = useRef();
  const load = () => navigator.mediaDevices.enumerateDevices().then((l) => setCams(l.filter((d) => d.kind === 'videoinput').map((d) => ({ id: d.deviceId, name: d.label || 'Camera' }))));
  const stop = () => { live.current?.getTracks().forEach((t) => t.stop()); live.current = null; setTry(null); };
  const start = async () => { stop(); setErr(''); try { live.current = await video.openCam(); setTry(live.current); load(); } catch (e) { setErr(video.camWhy(e)); } };
  useEffect(() => { load(); navigator.mediaDevices.addEventListener('devicechange', load); return () => { navigator.mediaDevices.removeEventListener('devicechange', load); stop(); }; }, []);
  const change = (o) => { video.keep(o); if ('cam' in o || 'camH' in o) { video.recam(); if (live.current) start(); } }, cam = cams.some((c) => c.id === s.cam) ? s.cam : cams[0]?.id ?? '';
  return <><h2 class="sh">Screen sharing</h2><div class="row"><div><strong>Resolution</strong><p>What “Start sharing” begins with. You can change it while sharing.</p></div><Seg label="Resolution" value={s.h} options={[[720, '720p'], [1080, '1080p'], [1440, '1440p']]} set={(h) => change({ h })} /></div>
    <div class="row"><div><strong>Frame rate</strong><p>60 is smoother for games. 30 needs less upload.</p></div><Seg label="Frame rate" value={s.fps} options={[[30, '30 fps'], [60, '60 fps']]} set={(fps) => change({ fps })} /></div>
    <label class="row tog"><div><strong>Computer sound</strong><p>Everything this PC plays, without your friends’ voices.</p></div><input type="checkbox" role="switch" checked={s.sound} onChange={(e) => change({ sound: e.target.checked })} /></label>
    <h2 class="sh">Camera</h2><div class="row"><div><strong>Camera</strong></div><span class="sel"><select aria-label="Camera" value={cam} onChange={(e) => change({ cam: e.target.value })}>{cams.length ? cams.map((c) => <option value={c.id}>{c.name}</option>) : <option value="">None found</option>}</select><Icon n="down" s={16} /></span></div>
    <div class="row"><div><strong>Camera quality</strong><p>The most your camera is asked for. Friends get the size they see it in.</p></div><Seg label="Camera quality" value={s.camH} options={[[480, '480p'], [720, '720p'], [1080, '1080p']]} set={(camH) => change({ camH })} /></div>
    <div class="camt">{try_ ? <Vid key={try_.id} stream={try_} mirror /> : <span class="note">Only you see this test.</span>}<button class="btn" disabled={!cams.length} onClick={try_ ? stop : start}>{try_ ? 'Stop test' : 'Test my camera'}</button></div>{err && <p class="err verr" role="alert">{err}</p>}
    <h2 class="sh">Friends who cannot connect</h2><label class="row tog"><div><strong>Pass screens and cameras on</strong><p>Some networks refuse to connect two friends. If you reach both, your PC sends them each other’s picture at up to 720p, three at a time. Each needs up to 3 Mbps of your upload. Voices are always passed on.</p></div><input type="checkbox" role="switch" checked={s.pass} onChange={(e) => video.helping(e.target.checked)} /></label></>;
}
