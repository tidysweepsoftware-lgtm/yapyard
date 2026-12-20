// The quick intro: what Yapyard can do, in five pictures. New people see it once after they chose a name. It is also on the How to page.
import { useEffect, useRef, useState } from 'preact/hooks';
import { Avatar, COLORS, IB, Icon } from './base.jsx';

const A = { Mara: ['mara-7', 3], Theo: ['theo-2', 1], Lena: ['lena-5', 2], Nico: ['nico-1', 4] };
const Face = ({ n, s }) => <Avatar id={A[n][0]} color={A[n][1]} s={s} drawn />, Nm = ({ n }) => <b style={{ color: COLORS[A[n][1]] }}>{n}</b>;
const Bar = ({ lit }) => <div class="ibar">{['mic', 'head', 'cam', 'screen', 'wave', 'board', 'hang'].map((n) => <i key={n} class={n === lit ? 'lit' : n === 'hang' ? 'bad' : ''}><Icon n={n} s={18} /></i>)}</div>;

const Talk = () => <div class="sc call"><div class="itiles">{['Mara', 'Theo', 'Lena', 'Nico'].map((n, i) => <div key={n} class={`itile t${i}`}><Face n={n} s={64} /><Nm n={n} /></div>)}</div><Bar lit="wave" /></div>;
/** A made-up game, so no real one is shown. */
const Game = () => <svg viewBox="0 0 480 270" preserveAspectRatio="xMidYMid slice"><defs><linearGradient id="sky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#26355f" /><stop offset=".7" stop-color="#c9735f" /><stop offset="1" stop-color="#f0b274" /></linearGradient></defs><rect width="480" height="270" fill="url(#sky)" /><circle cx="330" cy="150" r="34" fill="#ffe0a8" /><path d="M0 190 90 110l60 60 70-90 90 100 60-50 110 80v90H0z" fill="#3b3658" /><path d="M0 220c80-30 150-10 240-20s160 0 240-25v95H0z" fill="#232338" /><path d="M214 222l10-40h12l10 40zM222 178a8 8 0 1 1 16 0 8 8 0 0 1-16 0z" fill="#0f0f18" /><path d="M236 196l34-16" stroke="#86b0ff" stroke-width="3" stroke-linecap="round" /><rect x="16" y="16" width="120" height="10" rx="5" fill="#0006" /><rect x="16" y="16" width="86" height="10" rx="5" fill="#45c07a" /><rect x="16" y="32" width="120" height="6" rx="3" fill="#0006" /><rect x="16" y="32" width="54" height="6" rx="3" fill="#86b0ff" /></svg>;
const Share = () => <div class="sc call"><div class="istage"><Game /><span><Nm n="Theo" /> 1440p 60 fps</span><em><Icon n="eye" s={15} />3</em></div><div class="itiles low">{['Mara', 'Lena', 'Nico'].map((n, i) => <div key={n} class={`itile t${i}`}><Face n={n} s={34} /></div>)}</div><Bar lit="screen" /></div>;
const Chat = () => <div class="sc chat"><div class="imsg m1"><Face n="Lena" s={36} /><div><Nm n="Lena" /><p>Look where we ended up yesterday</p><div class="ipic"><Game /></div><div class="ire"><span>😂 3</span><span>🔥 2</span></div></div></div><div class="imsg m2"><Face n="Theo" s={36} /><div><Nm n="Theo" /><p><u>@Mara</u> tonight again? Here is the map</p><div class="ifile"><Icon n="file" s={20} /><span><b>map.zip</b><small>48 MB</small></span><Icon n="get" s={18} /></div></div></div><div class="icomp"><Icon n="clip" s={18} /><span>Message #general</span><b>GIF</b><Icon n="smile" s={18} /></div></div>;
const Row = ({ i, t, lock, sub }) => <div class={sub ? 'isub' : 'ich'}>{sub ? <Face n={t} s={20} /> : <Icon n={i} s={18} />}<span>{t}</span>{lock && <Icon n="lock" s={14} />}</div>;
const Place = () => <div class="sc place"><div class="iside"><h4>Game Night</h4><small>Text channels</small><Row i="hash" t="general" /><Row i="hash" t="screenshots" /><Row i="hash" t="secret-plans" lock /><small>Voice channels</small><Row i="vol" t="Lounge" /><Row t="Mara" sub /><Row t="Theo" sub /><Row i="vol" t="Team 2" /></div><div class="iside who"><small>Host</small><Row t="Mara" sub /><small>Moderator</small><Row t="Lena" sub /><small>Members</small><Row t="Theo" sub /><Row t="Nico" sub /></div></div>;
const Pc = ({ n, t }) => <div class="ipc"><div><Face n={n} s={46} /></div><i /><b>{t}</b></div>;
const Own = () => <div class="sc own"><div class="iline"><Pc n="Mara" t="Your PC" /><div class="iwire"><i /><i /><i /><span><Icon n="lock" s={16} /></span></div><Pc n="Theo" t="A friend’s PC" /></div><p class="inone">No company in between</p></div>;

const PAGES = [
  ['Talk', 'Click a voice channel and you are in. No ringing, no waiting.', ['Up to 20 people in one call', 'Noise canceling takes out keyboards and fans', 'Every friend has their own volume', 'A soundboard, also with your own sounds'], Talk],
  ['Share your screen', 'Show a game, a window or the whole screen, up to 1440p at 60 fps.', ['With the sound of the game', 'Change what you share without stopping', 'Turn on your camera as well', 'See how many friends are watching'], Share],
  ['Chat', 'For everything that does not need a call.', ['Pictures, files and GIFs, just drag them in', 'Reactions, mentions and pinned messages', 'YouTube links play right in the chat', 'Private messages between two people'], Chat],
  ['Your own place', 'Make a server for your friends and set it up the way you like.', ['Text and voice channels with your own names', 'Private channels only some can see', 'Roles decide who may do what', 'Copies channels and roles from your Discord server'], Place],
  ['It stays between you', 'Yapyard connects your PCs directly and encrypted.', ['No email, no password, no tracking', 'Your messages are on your PCs, not with a company', 'One account on several PCs, added with a code', 'Friends reach you while Yapyard is open, also beside the clock'], Own],
];
export const askIntro = () => dispatchEvent(new Event('intro'));
export function Intro({ done }) {
  const [n, set] = useState(0), go = useRef(), last = n === PAGES.length - 1, [t, d, l, Scene] = PAGES[n], to = (i) => set(Math.max(0, Math.min(PAGES.length - 1, i)));
  useEffect(() => { go.current?.focus(); }, [n]);
  useEffect(() => { const k = (e) => { if (e.key === 'Escape') done(); else if (e.key === 'ArrowRight') set((x) => Math.min(x + 1, PAGES.length - 1)); else if (e.key === 'ArrowLeft') set((x) => Math.max(x - 1, 0)); }; addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  return <section class="intro" aria-label="What Yapyard can do"><div class="icard"><div class="itext"><div key={n} aria-live="polite"><h1>{t}</h1><p>{d}</p><ul>{l.map((x) => <li key={x}><Icon n="ok" s={17} />{x}</li>)}</ul></div>
    <div class="inav"><div class="dots">{PAGES.map(([p], i) => <button key={p} class={i === n ? 'on' : ''} aria-label={p} aria-current={i === n ? 'step' : undefined} onClick={() => to(i)} />)}</div>{n > 0 && <button class="btn" onClick={() => to(n - 1)}>Back</button>}<button class="btn pri" ref={go} onClick={() => last ? done() : to(n + 1)}>{last ? 'Start' : 'Next'}</button></div></div>
    <div class="iscene" key={t} aria-hidden="true"><Scene /></div><IB icon="x" label="Skip the intro" class="iskip" onClick={done} /></div></section>;
}
