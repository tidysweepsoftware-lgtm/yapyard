// What people see of screen sharing and cameras: the large picture, the pop-up to start sharing, and the settings page.
import { useEffect, useRef, useState } from 'preact/hooks';
import { Avatar, Dialog, IB, Icon, Seg, list } from './base.jsx';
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
const before = new Map();
function Sound({ p, s }) {
  const [, n] = useState(0), k = 's:' + p.pub, v = voice.set.vol[k] ?? 1;
  useEffect(() => { const f = () => n((x) => x + 1), off = voice.onSound(f); s.addEventListener('addtrack', f); s.addEventListener('removetrack', f); return () => { off(); s.removeEventListener('addtrack', f); s.removeEventListener('removetrack', f); }; }, [s]);
  if (!s.getAudioTracks().length) return <span class="ssnd no">Shared without sound</span>;
  const put = (x) => { if (v > 0) before.set(k, v); voice.volume(k, x); };
  return <span class="ssnd"><IB icon={v ? 'vol' : 'volx'} label={v ? 'Mute this screen' : 'Unmute this screen'} aria-pressed={!v} onClick={() => put(v ? 0 : before.get(k) ?? 1)} /><input type="range" min="0" max="200" step="5" value={Math.round(v * 100)} aria-label="Volume of this screen" onInput={(e) => put(e.target.value / 100)} /><b>{Math.round(v * 100)}%</b></span>;
}
/** The shared screen that is being watched. */
export function Stage({ p, own, close }) {
  const box = useRef(), [h, setH] = useState(0), [full, setFull] = useState(false), s = own ?? video.screenOf(p), [, again] = useState(0); useVideo(); useEffect(() => voice.onSound(() => again((x) => x + 1)), []);
  useEffect(() => { const f = () => setFull(document.fullscreenElement === box.current); document.addEventListener('fullscreenchange', f); return () => document.removeEventListener('fullscreenchange', f); }, []);
  useEffect(() => { if (!s) setH(0); }, [s]);
  const turn = () => full ? document.exitFullscreen() : box.current.requestFullscreen().catch(() => {});
  return <div class="stage" ref={box} onDblClick={turn}>{s && <Vid key={s.id} stream={s} size={setH} />}{!h && <p class="wait">Waiting for the picture</p>}
    <div class="cap"><Avatar id={p.pub} color={p.color} s={24} /><strong>{own ? 'Your screen' : `${p.name}’s screen`}</strong>{h > 0 && <b>{h}p {h <= 480 ? 30 : p.s[1]}</b>}{!own && voice.set.vol['s:' + p.pub] === 0 && <span class="quiet" title="You muted this screen"><Icon n="volx" s={18} /></span>}</div>
    <div class="capr" onDblClick={(e) => e.stopPropagation()}>{s && !own && <Sound p={p} s={s} />}<IB icon="full" label={full ? 'Leave full screen' : 'Full screen'} onClick={turn} />{!full && <IB icon="x" label={own ? 'Make smaller' : 'Stop watching'} onClick={close ?? (() => video.watch(null))} />}</div></div>;
}
const Quality = ({ h, fps, set }) => <><div class="qrow"><span>Resolution</span><Seg label="Resolution" value={h} options={[[720, '720p'], [1080, '1080p'], [1440, '1440p']]} set={(x) => set({ h: x })} /></div>
  <div class="qrow"><span>Frame rate</span><Seg label="Frame rate" value={fps} options={[[30, '30 fps'], [60, '60 fps']]} set={(x) => set({ fps: x })} /></div>
  <p class="note">Up to {mbps(h, fps)} Mbps of upload for each viewer. It goes down by itself when a connection is too slow.</p></>;
/** Choosing what to share. While sharing, the same window changes the quality or stops. */
export function ShareDialog({ onClose }) {
  const now = useVideo(), on = now.screen, [tab, setTab] = useState(true), [l, setL] = useState(null), [pick, setPick] = useState(null), [o, setO] = useState({ h: video.set.h, fps: video.set.fps, sound: video.set.sound }), [busy, setBusy] = useState(false);
  const load = () => video.sources().then((x) => { setL(x); setPick((p) => x.find((y) => y.id === p?.id) ?? x.find((y) => y.screen) ?? null); }, () => setL([]));
  useEffect(() => { if (on) return; load(); const t = setInterval(load, 4000); return () => clearInterval(t); }, [!on]);
  if (on) return <Dialog title="You are sharing" onClose={onClose}><div class="shd"><p>{on.name}{on.sound ? ', with computer sound' : ''}</p>
    <Quality h={on.h} fps={on.fps} set={(x) => { video.keep(x); video.quality(x); }} />{now.slow.length > 0 && <p class="note">{list(now.slow)} {now.slow.length > 1 ? 'get' : 'gets'} a smaller picture right now, because the connection or this PC cannot keep up.</p>}
    <div class="acts"><button class="btn bad" onClick={() => { video.stop('screen'); onClose(); }}>Stop sharing</button></div></div></Dialog>;
  const shown = l?.filter((x) => x.screen === tab) ?? [], go = async () => { setBusy(true); video.keep(o); await video.share(pick, o); setBusy(false); onClose(); };
  return <Dialog title="Share your screen" onClose={onClose}><div class="shd"><Seg label="What to share" value={tab} options={[[true, 'Whole screen'], [false, 'One window']]} set={(x) => { setTab(x); setPick(l?.find((y) => y.screen === x) ?? null); }} />
    <div class="srcs" role="listbox" aria-label="What to share">{shown.map((x) => <button key={x.id} role="option" aria-selected={pick?.id === x.id} class={pick?.id === x.id ? 'on' : ''} onClick={() => setPick(x)}><span>{x.pic ? <img src={x.pic} alt="" /> : <Icon n="screen" s={30} />}</span><span class="wn">{x.icon && <img src={x.icon} alt="" />}{x.name}</span></button>)}{l && !shown.length && <p class="note">{tab ? 'No screen was found.' : 'No open window was found. Minimized windows do not show up here.'}</p>}</div>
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
    <div class="camt">{try_ ? <Vid key={try_.id} stream={try_} mirror /> : <span class="note">Only you see this test.</span>}<button class="btn" disabled={!cams.length} onClick={try_ ? stop : start}>{try_ ? 'Stop test' : 'Test my camera'}</button></div>{err && <p class="err verr" role="alert">{err}</p>}</>;
}
