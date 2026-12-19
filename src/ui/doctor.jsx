// The connection check as people see it.
import { useEffect, useState } from 'preact/hooks';
import { Icon } from './base.jsx';
import * as doctor from './doctor.js';
import { now as relay } from './relay.js';

export const useDoctor = () => { const [, n] = useState(0); useEffect(() => doctor.onDoctor(() => n((x) => x + 1)), []); return doctor.now; };
const FixButton = () => { const d = useDoctor(), bad = d.v?.list.some((x) => x.k === 'fw' && x.st === 'bad'); return d.v?.fix === 'firewall' ? <button class={`btn ${bad ? 'pri' : ''}`} disabled={d.fixing} onClick={doctor.fix}>{d.fixing ? 'Waiting for Windows' : bad ? 'Fix it' : 'Allow in Windows Firewall'}</button> : null; };
/** The finding and the button, without the details. */
export function Finding() {
  const d = useDoctor(); if (!d.v) return <p role="status">Finding out why…</p>;
  return <div class="why" role="status"><h2>{d.v.head}</h2><p>{d.v.text}</p>{d.note && <p class="soft">{d.note}</p>}<FixButton /></div>;
}
export function Connection() {
  const d = useDoctor(); useEffect(() => { doctor.check(); }, []);
  return <div class="conn"><Finding />{d.v && <ul>{d.v.list.map((x) => <li key={x.k} class={x.st}><i>{x.st === 'ok' ? <Icon n="ok" s={18} /> : '!'}</i><div><strong>{x.t}</strong><p>{x.d}</p></div></li>)}</ul>}
    <button class="btn" disabled={d.busy} onClick={doctor.check}>{d.busy ? 'Checking' : 'Check again'}</button>
    <p class="note">Yapyard checks this by itself when a friend cannot be reached. {relay.off ? 'It asks address servers of Cloudflare and Google how your network looks from outside, the same ones every call uses. If needed, it opens a path in your router (UPnP) while you are connected, and closes it afterwards.' : 'Friends are reached through a relay of Cloudflare, so nobody sees your IP address. Only if you choose to connect without it, Yapyard connects directly and may open a path in your router (UPnP) until it ends.'}</p></div>;
}
