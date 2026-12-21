// The soundboard on screen: the small window in a call, adding a sound, and its settings page.
import { useEffect, useRef, useState } from 'preact/hooks';
import { Dialog, Field, Form, IB, Icon } from './base.jsx';
import { Emoji, Pop, rectOf } from './panels.jsx';
import * as board from './board.js';
import * as voice from './voice.js';

export const useBoard = () => { const [, n] = useState(0); useEffect(() => board.onBoard(() => n((x) => x + 1)), []); return board.now; };
const Loud = () => { useBoard(); return <label class="loud" title="How loud sounds are for you"><Icon n="vol" s={18} /><input type="range" min="0" max="100" step="5" value={Math.round(board.set.vol * 100)} aria-label="Sound volume for you" onInput={(e) => board.keep({ vol: e.target.value / 100 })} /><b>{Math.round(board.set.vol * 100)}%</b></label>; };
const Key = ({ x, go, ...p }) => <button type="button" class="snd1" title={x.name} aria-label={x.name} onClick={go} {...p}><span>{x.emoji}</span><b>{x.name}</b></button>;

export function BoardButton({ may }) {
  const [at, setAt] = useState(null), [add, setAdd] = useState(false), me = voice.people().find((p) => p.me);
  return <><IB icon="board" disabled={!may} label={may ? 'Soundboard' : 'Your roles do not allow the soundboard'} data-keep aria-expanded={!!at} onClick={(e) => { const r = rectOf(e.currentTarget); setAt(at ? null : { ...r, right: (r.left + r.right) / 2 + 180 }); }} />
    {at && may && <Board at={at} hush={me?.hush} close={() => setAt(null)} add={() => { setAt(null); setAdd(true); }} />}{add && <SoundDialog close={() => setAdd(false)} />}</>;
}
function Board({ at, close, add, hush }) {
  const now = useBoard(), [err, setErr] = useState(''), go = (x) => board.play(x).then(() => setErr(''), () => setErr('This sound could not be played.'));
  return <Pop at={at} close={close} cls="board" label="Soundboard"><div class="bh"><h2>Soundboard</h2><IB icon="x" size={18} label="Close soundboard" onClick={close} /></div>
    {hush && <p class="note">A moderator muted you, so others do not hear your sounds.</p>}{err && <p class="err" role="alert">{err}</p>}
    <div class="keys">{[...board.BASIC, ...now.own].map((x) => <Key key={x.id} x={x} go={() => go(x)} disabled={hush} />)}</div>
    <div class="bf"><button type="button" class="btn" onClick={add}><Icon n="add" s={16} />Add sound</button><Loud /></div></Pop>;
}

const clock = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
/** Adds a sound, or changes the name and emoji of one that is there. */
export function SoundDialog({ close, change }) {
  const [buf, setBuf] = useState(null), [from, setFrom] = useState(0), [name, setName] = useState(change?.name ?? ''), [emoji, setEmoji] = useState(change?.emoji ?? '🔊'), [pick, setPick] = useState(null), [err, setErr] = useState(''), [busy, setBusy] = useState(false), file = useRef(), pic = useRef(), now = useBoard(), on = now.on.has('preview');
  useEffect(() => () => board.stop('preview'), []);
  const long = buf && buf.duration > board.LIMIT.s + 0.05, most = buf ? Math.max(0, buf.duration - board.LIMIT.s) : 0;
  // Several files at once become a list. One file has the picture to choose the part from.
  const [many, setMany] = useState(null), [part, setPart] = useState(''), [hears, setHears] = useState(0), set = (n, o) => setMany((l) => l.map((x) => x.n === n ? { ...x, err: '', ...o } : x)), without = (n) => { if (hears === n) board.stop('preview'); setMany((l) => l.length > 1 ? l.filter((x) => x.n !== n) : null); };
  const takeAll = async (files) => { const l = [...files]; if (l.length < 2 && !many) return take(l[0]); if (!l.length) return; setErr(''); setBusy(true); board.stop('preview'); const r = await board.readMany(l, many?.length ?? 0, (i, n) => setPart(`Reading ${i} of ${n}`)); if (r.list.length) { setBuf(null); setMany([...many ?? [], ...r.list]); } setErr(r.bad.join('\n')); setPart(''); setBusy(false); };
  const saveAll = async () => { if (busy) throw new Error('One moment, the files are still being read.'); board.stop('preview'); const n = many.length, left = await board.addMany(many); if (!left.length) return close(); setMany(left); throw new Error(`${n - left.length} of ${n} added. The others are still in the list with the reason.`); };
  const take = async (f) => { if (!f) return; setErr(''); setBusy(true); board.stop('preview'); try { const b = await board.read(f); setBuf(b); setFrom(0); if (!name) setName(board.nameOf(f)); } catch (e) { setErr(e.message); } setBusy(false); };
  useEffect(() => { // the shape of the sound, with the chosen part in blue
    const c = pic.current; if (!c || !buf) return; const g = c.getContext('2d'), d = buf.getChannelData(0), n = 110, a = from / buf.duration, z = (from + board.LIMIT.s) / buf.duration, step = Math.max(1, Math.floor(d.length / n)); let top = 0; const v = Array.from({ length: n }, (_, i) => { let m = 0; for (let k = i * step; k < (i + 1) * step && k < d.length; k += Math.max(1, step >> 9)) m = Math.max(m, Math.abs(d[k])); top = Math.max(top, m); return m; });
    g.clearRect(0, 0, c.width, c.height); v.forEach((m, i) => { const h = Math.max(4, m / (top || 1) * c.height), x = i / n; g.fillStyle = x >= a - 0.004 && x < z ? '#86b0ff' : '#4a4d57'; g.fillRect(x * c.width, (c.height - h) / 2, c.width / n * 0.6, h); });
  }, [buf, from]);
  const hear = () => { if (on) return board.stop('preview'); board.preview({ id: 'new', name, emoji }, board.cut(buf, from)); };
  return <Dialog title={change ? 'Change sound' : many ? 'Add sounds' : 'Add a sound'} onClose={close}><Form button={change ? 'Save' : many?.length > 1 ? `Add ${many.length} sounds` : 'Add sound'} go={async () => { if (many) return saveAll(); if (!change && !buf) throw new Error('Choose a sound file first.'); if (change) await board.change(change.id, { name, emoji }); else await board.add(board.cut(buf, from), name, emoji); close(); }}>
    {!change && <><input ref={file} type="file" hidden multiple accept="audio/*,video/mp4,video/webm,.mp3,.wav,.ogg,.opus,.m4a,.flac" onChange={(e) => { takeAll(e.target.files); e.target.value = ''; }} />
      {many ? <div class="many" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); if (!busy) takeAll(e.dataTransfer.files); }}><ul>{many.map((x) => <li key={x.n}><button type="button" class="emj" data-keep aria-label={`Emoji for ${x.name}`} onClick={(e) => setPick(pick ? null : { ...rectOf(e.currentTarget, true), n: x.n })}>{x.emoji}</button><input value={x.name} maxlength={board.LIMIT.name} aria-label="Name" onInput={(e) => set(x.n, { name: e.target.value })} />
          <IB icon={on && hears === x.n ? 'x' : 'vol'} size={18} label={`${on && hears === x.n ? 'Stop' : 'Listen to'} ${x.name}`} onClick={() => { if (on && hears === x.n) return board.stop('preview'); setHears(x.n); board.preview({ id: 'new', name: x.name, emoji: x.emoji }, x.buf); }} /><IB icon="trash" size={18} label={`Leave out ${x.name}`} onClick={() => without(x.n)} />
          <small>{x.all > board.LIMIT.s + 0.05 ? <>Uses 10 seconds, from {clock(x.from)}<input type="range" min="0" max={x.all - board.LIMIT.s} step="0.1" value={x.from} disabled={busy} aria-label={`Where ${x.name} starts`} onInput={(e) => set(x.n, { from: +e.target.value })} onChange={async (e) => { board.stop('preview'); setBusy(true); try { const y = await board.from(x, +e.target.value); set(x.n, { from: y.from, buf: y.buf }); } catch (er) { setErr(er.message); } setBusy(false); }} /></> : `${x.all.toFixed(1)} seconds`}</small>{x.err && <p class="err" role="alert">{x.err}</p>}</li>)}</ul>
          <button type="button" class="btn" disabled={busy} onClick={() => file.current.click()}>{part || 'Add more files'}</button></div>
        : buf ? <div class="cutb"><canvas ref={pic} width="880" height="112" />{long && <input type="range" min="0" max={most} step="0.1" value={from} aria-label="Where the sound starts" onInput={(e) => { board.stop('preview'); setFrom(+e.target.value); }} />}
        <div><button type="button" class="btn" onClick={hear}>{on ? 'Stop' : 'Listen'}</button><button type="button" class="btn" onClick={() => file.current.click()}>Other file</button><small>{long ? `Uses 10 seconds, from ${clock(from)}` : `${buf.duration.toFixed(1)} seconds`}</small></div></div>
        : <button type="button" class="drop" disabled={busy} onClick={() => file.current.click()} onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); takeAll(e.dataTransfer.files); }}><Icon n="add" /><b>{busy ? part || 'Reading the file' : 'Choose sound files'}</b><small>One or several. Up to 10 seconds of each are used, and you can pick which part.</small></button>}</>}
    {err && <p class="err" role="alert">{err}</p>}
    {!many && <div class="two"><div class="field"><span>Emoji</span><button type="button" class="emj" data-keep aria-label="Choose an emoji" onClick={(e) => setPick(pick ? null : rectOf(e.currentTarget, true))}>{emoji}</button></div><Field label="Name" value={name} maxlength={board.LIMIT.name} onInput={(e) => setName(e.target.value)} placeholder="Our victory song" /></div>}
    {!change && <p class="note">Only add sounds you may use. People in the call get a copy when you play it.</p>}</Form>
    {pick && <Emoji at={pick} pick={(e) => { if (pick.n) set(pick.n, { emoji: e }); else setEmoji(e); setPick(null); }} close={() => setPick(null)} />}</Dialog>;
}

export function BoardSettings() {
  const now = useBoard(), [dlg, setDlg] = useState(null), [sure, setSure] = useState(null);
  return <><label class="row tog"><div><strong>Hear sounds from others</strong><p>Off means you hear nobody’s soundboard, not even in calls you join later.</p></div><input type="checkbox" role="switch" checked={board.set.others} onChange={(e) => board.keep({ others: e.target.checked })} /></label>
    <div class="row"><div><strong>Volume</strong><p>Only for you. Every sound is brought to the same loudness first.</p></div><Loud /></div>
    <div class="row"><div><strong>Your sounds</strong><p>{now.own.length ? `${now.own.length} of ${board.LIMIT.own}. They work in every server where your roles allow it.` : `None yet. ${board.BASIC.length} sounds are always there.`}</p></div><button class="btn" onClick={() => setDlg({})}>Add sound</button></div>
    {now.own.map((x) => <div class="row own" key={x.id}><span class="oe">{x.emoji}</span><strong>{x.name}</strong><div class="acts2">{sure === x.id ? <><button class="btn danger" onClick={() => { setSure(null); board.drop(x.id); }}>Delete</button><button class="btn" onClick={() => setSure(null)}>Keep</button></> : <><button class="btn" onClick={() => board.preview(x)}>Listen</button><button class="btn" onClick={() => setDlg({ x })}>Change</button><IB icon="trash" size={18} label={`Delete ${x.name}`} onClick={() => setSure(x.id)} /></>}</div></div>)}
    {dlg && <SoundDialog change={dlg.x} close={() => setDlg(null)} />}</>;
}
