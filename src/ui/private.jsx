// Private chats: the button above the servers, the list of chats, and choosing someone to write to.
import { useEffect, useState } from 'preact/hooks';
import { Avatar, Dialog, IB, Icon, call, dayKey, list, setFace, time } from './base.jsx';

export const HOME = 'private'; // what is open when no chat is chosen yet
const many = (n) => n > 99 ? '99+' : n;
export const Face = ({ p, s = 32 }) => <span class="avs"><Avatar id={p.pub} color={p.color} s={s} /><i class={`dot ${p.online ? '' : 'off'}`} title={p.online ? 'Online' : 'Offline'} /></span>;
const when = (t) => { if (!t) return ''; const d = new Date(t); return dayKey(t) === dayKey(Date.now()) ? time(t) : Date.now() - t < 6 * 864e5 ? d.toLocaleDateString([], { weekday: 'short' }) : d.toLocaleDateString([], { day: 'numeric', month: 'short' }); };

/** Above the servers. People with unread messages show up right below it. */
export function Rail({ v, on, go, menu }) {
  const n = v.dms.reduce((s, d) => s + d.unread, 0);
  return <><button class={`srv home ${on ? 'on' : ''}`} title="Private messages" aria-label={'Private messages' + (n ? `, ${n} unread` : '')} onClick={() => go(HOME)}><b><Icon n="chat" s={22} /></b></button>
    {v.dms.filter((d) => d.unread > 0).slice(0, 5).map((d) => <button key={d.id} class="srv pm" title={d.name} aria-label={`${d.name}, ${d.unread} unread`} onClick={() => go(d.id)} onContextMenu={(e) => menu(e, d)}><Avatar id={d.pub} color={d.color} s={44} /><em>{many(d.unread)}</em></button>)}<hr /></>;
}
export function Chats({ v, open, go, menu, shut }) {
  const req = (v.privacy?.people ?? []).filter((x) => x.them && !x.me).length + (v.privacy?.asks.length ?? 0);
  return <div class="chans dms"><div class={`dm fr ${!open || open === HOME ? 'on' : ''}`}><button onClick={() => go(HOME)}><span class="fic"><Icon n="friends" s={22} /></span><span><b>Friends</b></span>{req > 0 && <em class="cnt">{many(req)}</em>}</button></div>{v.dms.map((d) => <div key={d.id} class={`dm ${d.id === open ? 'on' : ''} ${d.unread ? 'un' : ''}`} onContextMenu={(e) => menu(e, d)}><button onClick={() => go(d.id)}><Face p={d} s={36} /><span><b>{d.name}</b><small>{d.last || (d.online ? d.status || 'Online' : 'Offline')}</small></span>{d.unread > 0 ? <em>{many(d.unread)}</em> : <time>{when(d.ts)}</time>}</button><IB icon="x" size={14} label={`Close the chat with ${d.name}`} onClick={() => shut(d)} /></div>)}
    {!v.dms.length && <p class="note">No private chats yet.</p>}</div>;
}
export function NewMessage({ close, write }) {
  const [l, setL] = useState(null), [q, setQ] = useState(''), f = (t) => t.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
  useEffect(() => { call('people').then((r) => { for (const p of r) setFace(p.pub, p.pic); setL(r); }); }, []);
  if (!l) return null; const hits = l.filter((p) => f(p.name).includes(f(q.trim())));
  return <Dialog title="New message" onClose={close}>{l.length ? <><form onSubmit={(e) => { e.preventDefault(); if (hits[0]) write(hits[0].pub); }}><label class="field"><span>To</span><input autofocus autocomplete="off" value={q} placeholder="Name" onInput={(e) => setQ(e.target.value)} /></label></form>
    <div class="ppl">{hits.map((p) => <button key={p.pub} class="person" onClick={() => write(p.pub)}><Face p={p} /><span><b>{p.name}</b><small>{list(p.servers)}</small></span></button>)}{!hits.length && <p class="note">Nobody with this name.</p>}</div></>
    : <p>You can write to everyone you share a server with. Join a server or invite a friend first.</p>}</Dialog>;
}
export const Empty = ({ start }) => <main class="main mid"><h1>Private messages</h1><p>Only you and the other person can read them. They go straight from PC to PC, and arrive when you are both online.</p><button class="btn pri" onClick={start}>New message</button></main>;
