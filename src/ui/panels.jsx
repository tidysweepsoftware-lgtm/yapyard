import { there } from './presence.js';
import { VerifyFriend } from './verify.jsx';
// Everything that opens on top of the chat: emoji, pins, search, channels, people, roles, the Discord import.
import { useEffect, useLayoutEffect, useRef, useState } from 'preact/hooks';
import EMOJI from '../../dist-ui/emoji.json';
import { Volume } from './call.jsx';
import { Avatar, Check, TTL, TTL_HELP, Dialog, Field, Form, Head, IB, Icon, Seg, Text, call, dayName, time, tint, useTrail, writer } from './base.jsx';

/* ---- a small window next to the button that opened it ---- */
export function Pop({ at, close, cls = '', label, children, over }) {
  const ref = useRef(), [pos, setPos] = useState({ left: -9999, top: 0 });
  useLayoutEffect(() => {
    if (over) ref.current.showPopover(); // also above a stream in full screen
    const { width: w, height: h } = ref.current.getBoundingClientRect(), up = at.top - h - 8;
    setPos({ left: Math.max(8, Math.min(at.right - w, innerWidth - w - 8)), top: at.below ? Math.max(40, Math.min(at.bottom + 8, innerHeight - h - 8)) : up > 40 ? up : Math.max(40, Math.min(at.bottom + 8, innerHeight - h - 8)) });
  }, []);
  useEffect(() => {
    const f = (e) => { if (e.type === 'keydown' ? e.key === 'Escape' : !ref.current?.contains(e.target) && !e.target.closest('[data-keep]')) close(); };
    addEventListener('mousedown', f); addEventListener('keydown', f); return () => { removeEventListener('mousedown', f); removeEventListener('keydown', f); };
  }, []);
  const still = over ? (e) => e.stopPropagation() : undefined; // a stream below it also listens
  return <section ref={ref} onDblClick={still} onContextMenu={over ? (e) => { e.preventDefault(); e.stopPropagation(); } : undefined} class={`pop ${cls}`} popover={over ? 'manual' : undefined} role="dialog" aria-label={label} style={{ left: pos.left + 'px', top: pos.top + 'px' }}>{children}</section>;
}
/** The menu of a right click. `list` holds [text, what it does, red?]; empty places are left out. */
export function Menu({ x, y, list, close, label }) {
  const ref = useRef(); useEffect(() => { const was = document.activeElement; ref.current.querySelector('button')?.focus(); return () => { if (document.activeElement === document.body) was?.focus?.(); }; }, []);
  return <Pop at={{ top: y, bottom: y - 8, right: x + 220, below: true }} close={close} cls="menu tip" label={label}><div ref={ref} onContextMenu={(e) => e.preventDefault()}>{list.filter(Boolean).map(([t, go, bad]) => <button key={t} class={bad ? 'bad' : ''} onClick={() => { close(); go(); }}>{t}</button>)}</div></Pop>;
}
export const rectOf = (el, below) => { const r = el.getBoundingClientRect(); return { left: r.left, right: r.right, top: r.top, bottom: r.bottom, below }; };

const recent = () => { try { return JSON.parse(localStorage.emoji ?? '[]'); } catch { return []; } };
export function Emoji({ at, pick, close }) {
  const [q, setQ] = useState(''), words = q.toLowerCase().split(/\s+/).filter(Boolean), last = useRef(recent()).current, input = useRef();
  useEffect(() => input.current.focus(), []);
  const groups = words.length ? [['Results', EMOJI.flatMap(([, l]) => l).filter(([, n]) => words.every((w) => n.includes(w)))]] : [...(last.length ? [['Recent', last]] : []), ...EMOJI];
  const take = (e) => { localStorage.emoji = JSON.stringify([e, ...recent().filter((x) => x[0] !== e[0])].slice(0, 16)); pick(e[0]); };
  return <Pop at={at} close={close} cls="emo" label="Emoji"><label class="find"><Icon n="search" s={16} /><input ref={input} value={q} placeholder="Search emoji" aria-label="Search emoji" onInput={(e) => setQ(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && groups[0][1][0]) { e.preventDefault(); take(groups[0][1][0]); } }} /></label>
    <div class="emos">{groups.map(([g, l]) => <div key={g} class="eg"><h4>{g}</h4>{l.length ? <div>{l.map((e) => <button type="button" title={e[1]} aria-label={e[1]} onClick={() => take(e)}>{e[0]}</button>)}</div> : <p class="note">No emoji with that name.</p>}</div>)}</div></Pop>;
}

const Found = ({ srv, m, go }) => { const w = writer(srv, m); return <button class="found" onClick={() => go(m)}><Avatar id={w.id} color={w.color} s={28} /><span><b style={{ color: tint(w) }}>{w.name}</b> <small>{m.channel ? `#${m.channel}, ` : ''}{dayName(m.ts)} {time(m.ts)}</small><p>{m.x === null ? 'Waiting for the text' : m.x || m.f.map((f) => f.n).join(', ')}</p></span></button>; };
export function Pins({ at, srv, close, go }) {
  const [l, setL] = useState(null), key = srv.messages.filter((m) => m.pin).map((m) => m.id).join();
  useEffect(() => { call('pins', srv.id, srv.channel.id).then(setL); }, [key]);
  return <Pop at={at} close={close} cls="res" label="Pinned messages"><h2>Pinned messages</h2>{l && (l.length ? l.map((m) => <Found key={m.id} srv={srv} m={m} go={go} />) : <p class="note">Nothing is pinned in this channel.</p>)}</Pop>;
}
export function Search({ srv, go }) {
  const [q, setQ] = useState(''), [r, setR] = useState(null), box = useRef();
  useEffect(() => { if (!q.trim()) return setR(null); let live = true; const t = setTimeout(() => call('search', srv.id, q).then((x) => live && setR(x)), 180); return () => { live = false; clearTimeout(t); }; }, [q, srv.id]);
  useEffect(() => { setQ(''); const f = (e) => { if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'f') { e.preventDefault(); box.current?.focus(); } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [srv.id]);
  return <><label class="find" data-keep><Icon n="search" s={16} /><input ref={box} value={q} placeholder="Search" aria-label="Search messages" onInput={(e) => setQ(e.target.value)} /></label>
    {r && <Pop at={rectOf(box.current.parentNode, true)} close={() => setQ('')} cls="res" label="Search results"><h2>{r.total === 0 ? 'No messages found' : r.total > r.list.length ? `Newest ${r.list.length} of ${r.total} messages` : r.total === 1 ? '1 message' : `${r.total} messages`}</h2>{r.list.map((m) => <Found key={m.id} srv={srv} m={m} go={(x) => { setQ(''); go(x); }} />)}</Pop>}</>;
}

/* ---- channels ---- */
const Dot = ({ c }) => <i class="rd" style={{ background: c || '#82838c' }} />;
function Who({ label, value, set, roles, people, note, all = 'Everyone' }) {
  const own = roles.filter((r) => r.id !== 'all'), some = value !== null;
  return <fieldset class="who"><legend>{label}</legend><div class="seg"><button type="button" aria-pressed={!some} class={some ? '' : 'on'} onClick={() => set(null)}>{all}</button><button type="button" aria-pressed={some} class={some ? 'on' : ''} onClick={() => set(value ?? [])}>Only some</button></div>
    {some && <div class="checks">{own.length ? own.map((r) => <Check key={r.id} on={value.includes(r.id)} set={(on) => set(on ? [...value, r.id] : value.filter((x) => x !== r.id))}><Dot c={r.color} />{r.name}</Check>) : null}{people.map((m) => <Check key={m.key} on={value.includes(m.key)} set={(on) => set(on ? [...value, m.key] : value.filter((x) => x !== m.key))}><Avatar id={m.pub} color={m.color} s={22} />{m.name}</Check>)}{!own.length && !people.length && <p class="note">Nobody else is in this server yet. You can add people here later.</p>}<p class="note">{note}</p></div>}</fieldset>;
}
export function Channel({ srv, ch, gone, cat, kind, close, done }) {
  const [f, setF] = useState({ name: ch?.name ?? '', cat: ch?.cat ?? cat ?? '', topic: ch?.topic ?? '', see: ch?.see ?? null, talk: ch?.talk ?? null, kind: ch?.kind ?? kind ?? 'text' }), [sure, setSure] = useState(!!gone), put = (k) => (v) => setF((o) => ({ ...o, [k]: v }));
  if (sure) return <Dialog title={`Delete ${ch.kind === 'text' ? '#' : ''}${ch.name}?`} onClose={close}><Form danger button="Delete channel" go={async () => { await call('removeChannel', srv.id, ch.id); done(null); }}><p>The channel and its messages disappear for everyone. This cannot be undone.</p></Form></Dialog>;
  const [ttl, setTtl] = useState(ch?.ttl ?? 0), cats = [...new Set(srv.channels.map((c) => c.cat).filter(Boolean))], voice = f.kind === 'voice', people = srv.members.filter((m) => !m.owner && !m.me), host = srv.owner ? 'You are the host, so you always can.' : 'The host always can.';
  return <Dialog title={ch ? 'Edit channel' : 'Create a channel'} onClose={close}><Form button={ch ? 'Save' : 'Create channel'} go={async () => { const id = await call('saveChannel', srv.id, { ch: ch?.id, ...f }); if (!voice && ttl !== (ch?.ttl ?? 0)) await call('setTtl', srv.id, ch?.id ?? id, ttl); done(id, f.kind); }}>
    {!ch && <Seg label="Kind of channel" value={f.kind} options={[['text', 'Text'], ['voice', 'Voice']]} set={put('kind')} />}
    <Field label="Channel name" value={f.name} maxlength={32} autofocus onInput={(e) => put('name')(e.target.value)} placeholder={voice ? 'Game room' : 'clips'} />
    {!voice && <Field label="Topic (optional)" value={f.topic} maxlength={300} onInput={(e) => put('topic')(e.target.value)} />}
    {!voice && <div class="field"><span>Disappearing messages</span><Seg label="Disappearing messages" value={ttl} options={TTL} set={setTtl} /><small class="hint">{TTL_HELP}</small></div>}
    <Field label="Category (optional)" value={f.cat} maxlength={40} list="cats" onInput={(e) => put('cat')(e.target.value)} /><datalist id="cats">{cats.map((c) => <option value={c} />)}</datalist>
    <Who label={voice ? 'Who can see it' : 'Who can see and read it'} value={f.see} set={put('see')} roles={srv.roles} people={people} note={srv.owner ? host : 'You and the host always can.'} />
    {f.see && voice && <p class="note">Others do not see this channel or who is in it.</p>}{f.see && !voice && <p class="note">Others do not see this channel. Messages here are encrypted, so other members cannot open them.{ch && !ch.see ? ' Messages written before now were already sent to everyone.' : ''}</p>}
    <Who label={voice ? 'Who can join' : 'Who can write'} value={f.talk} set={put('talk')} roles={srv.roles} people={people} note={host} all={f.see ? 'Everyone who sees it' : 'Everyone'} /></Form>
    {ch && <button class="lnk bad" onClick={() => setSure(true)}>Delete this channel</button>}</Dialog>;
}

export function Erase({ srv, m, close }) {
  return <Dialog title="Delete this message?" onClose={close}><Form danger button="Delete message" go={async () => { await call('erase', srv.id, m.id); close(); }}>
    <blockquote>{m.x ? <Text x={m.x.length > 300 ? m.x.slice(0, 300) + '…' : m.x} /> : m.f.map((f) => f.n).join(', ') || 'This message'}</blockquote><p>It is erased from each person’s PC the next time their app is online.{m.f.some((f) => f.id) ? ' Files people saved in their own folders stay there.' : ''}</p></Form></Dialog>;
}

/* ---- people ---- */
export function Person({ srv, pub, close, write, off, block, sure: ask, friend, addFriend }) {
  const m = srv.members.find((x) => x.pub === pub), [err, setErr] = useState(''), [sure, setSure] = useState(ask);
  useEffect(() => { if (!m) close(); }, [!m]);
  if (!m) return null;
  if (sure) return <Dialog title={`Remove ${m.name}?`} onClose={close}><Form danger button={`Remove ${m.name}`} go={async () => { await call('removePerson', srv.id, pub); close(); }}><p>{m.name} gets nothing new from this server, but keeps what is already on their PC.</p><p>All invite links stop working, so they cannot come back with an old one.</p></Form></Dialog>;
  const own = srv.roles.filter((r) => r.id !== 'all'), edit = srv.can.roles && (m.below || m.me), flip = async (id, on) => { setErr(''); try { await call('setRoles', srv.id, pub, on ? [...m.roles, id] : m.roles.filter((r) => r !== id)); } catch (e) { setErr(e.message); } };
  return <Dialog title={m.name} onClose={close}><div class="pers"><Avatar id={pub} color={m.color} s={64} /><div><strong>{srv.dm && !m.me ? m.name : m.owner ? 'Host' : m.me ? 'You' : 'Member'}</strong><small>{there(m)}</small>{m.status && <p>{m.status}</p>}</div></div>{!m.me && <div class="pbtn">{!srv.dm && !off && <button class="btn pri" onClick={() => write(pub)}><Icon n="chat" s={18} />Send message</button>}{friend?.me ? <button class="btn" disabled>{friend.them ? 'Friends ✓' : 'Friend request sent'}</button> : friend?.them ? <button class="btn pri" onClick={() => call('trustPerson', pub, true)}>Accept friend request</button> : <button class="btn" onClick={() => addFriend(m)}><Icon n="friends" s={18} />Add friend</button>}<button class="btn" onClick={() => block(!off, m)}>{off ? 'Unblock private messages' : 'Block private messages'}</button></div>}
    {!m.me && <VerifyFriend key={pub} pub={pub} />}
    {own.length > 0 && <fieldset class="who"><legend>Roles</legend><div class="checks">{(edit ? own : own.filter((r) => m.roles.includes(r.id))).map((r) => <Check key={r.id} on={m.roles.includes(r.id)} disabled={!edit || !r.below} set={(on) => flip(r.id, on)}><Dot c={r.color} />{r.name}</Check>)}{!edit && !m.roles.length && <p class="note">No roles.</p>}</div></fieldset>}
    {!m.me && <Volume pub={pub} />}{srv.can.mute && m.below && !m.me && <label class="row tog"><div><strong>Mute for everyone</strong><p>In all voice channels of this server.</p></div><input type="checkbox" role="switch" checked={m.hush} onChange={async (e) => { setErr(''); try { await call('hush', srv.id, pub, e.target.checked); } catch (x) { setErr(x.message); } }} /></label>}
    {err && <p class="err" role="alert">{err}</p>}{srv.can.remove && m.below && !m.me && <button class="lnk bad" onClick={() => setSure(true)}>Remove from server</button>}</Dialog>;
}

const PERMS = [['Messages', [['send', 'Send messages', ''], ['files', 'Send files and GIFs', ''], ['pin', 'Pin messages', ''], ['delete', 'Delete others’ messages', '']]], ['Voice', [['join', 'Join voice channels', ''], ['share', 'Share screen and camera', ''], ['sound', 'Use the soundboard', ''], ['mute', 'Mute others for everyone, or kick them from a call', 'Only people below them']]], ['Server', [['invite', 'Create invite links', ''], ['channels', 'Manage channels', 'Create, change and delete channels they can read'], ['roles', 'Manage roles', 'Only roles below their own'], ['remove', 'Remove people', 'Only people below them']]]];
const SWATCH = ['', '#f0a868', '#e57373', '#e88fc0', '#b79cf0', '#7fb8f2', '#5fc9c9', '#8fd19e', '#d8c766'];
const SWNAME = ['No color', 'Orange', 'Red', 'Pink', 'Purple', 'Blue', 'Teal', 'Green', 'Yellow'];
export function Roles({ srv, close }) {
  const [id, setId, back] = useTrail(srv.roles.find((r) => r.below)?.id ?? 'all'), r = srv.roles.find((x) => x.id === id) ?? srv.roles.at(-1), [err, setErr] = useState(''), [f, setF] = useState(r), [sure, setSure] = useState(false);
  const was = JSON.stringify([r.id, r.name, r.color, r.perms]);
  useEffect(() => { setF(r); setErr(''); setSure(false); }, [was]);
  useEffect(() => { const k = (e) => e.key === 'Escape' && close(); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  const act = async (fn) => { setErr(''); try { return await fn(); } catch (e) { setErr(e.message); } }, edit = r.below && srv.can.roles, dirty = JSON.stringify([f.id, f.name, f.color, [...f.perms].sort()]) !== JSON.stringify([r.id, r.name, r.color, [...r.perms].sort()]), all = r.id === 'all';
  const own = srv.roles.filter((x) => x.id !== 'all'), at = own.indexOf(r);
  return <section class="full" aria-label="Roles"><nav><h2>Roles</h2>{srv.roles.map((x) => <button key={x.id} class={x.id === r.id ? 'on' : ''} onClick={() => setId(x.id)}><Dot c={x.color} /><span>{x.name}</span><small>{x.n}</small></button>)}<button class="newr" onClick={() => act(async () => setId(await call('saveRole', srv.id, { name: 'New role', perms: [] })))}><Icon n="add" s={16} />New role</button></nav>
    <div class="pg"><Head title={r.name} back={back} close={close} what="roles" />
      {all ? <p class="note">What every member may do. Other roles add to this.</p> : !edit && <p class="note">This role is not below your own, so you cannot change it.</p>}
      {!all && <><div class="narrow"><Field label="Role name" value={f.name} maxlength={40} disabled={!edit} onInput={(e) => setF({ ...f, name: e.target.value })} /></div>
        <div class="row"><strong>Name color</strong><div class="sw" role="radiogroup" aria-label="Name color">{(SWATCH.includes(f.color) ? SWATCH : [...SWATCH, f.color]).map((c, i) => <button type="button" role="radio" disabled={!edit} aria-checked={c === f.color} class={c === f.color ? 'on' : ''} title={SWNAME[i] ?? 'Imported color'} aria-label={SWNAME[i] ?? 'Imported color'} style={{ background: c || 'transparent' }} onClick={() => setF({ ...f, color: c })} />)}</div></div></>}
      {PERMS.map(([g, l]) => <div key={g}><h3 class="gh">{g}</h3>{l.map(([p, n, d]) => <label class="row tog" key={p}><div><strong>{n}</strong>{d && <p>{d}</p>}</div><input type="checkbox" role="switch" checked={f.perms.includes(p)} disabled={!edit || !srv.can[p]} onChange={(e) => setF({ ...f, perms: e.target.checked ? [...f.perms, p] : f.perms.filter((x) => x !== p) })} /></label>)}</div>)}
      {err && <p class="err" role="alert">{err}</p>}
      {edit && <div class="acts"><button class="btn pri" disabled={!dirty} onClick={() => act(() => call('saveRole', srv.id, { role: r.id, name: f.name, color: f.color, perms: f.perms }))}>Save changes</button>
        {!all && <><button class="btn" disabled={at <= 0 || !own[at - 1].below} onClick={() => act(() => call('moveRole', srv.id, r.id, true))}>Move up</button><button class="btn" disabled={at === own.length - 1} onClick={() => act(() => call('moveRole', srv.id, r.id, false))}>Move down</button><button class="btn bad" onClick={() => sure ? act(() => call('removeRole', srv.id, r.id)) : setSure(true)}>{sure ? 'Delete for everyone?' : 'Delete role'}</button></>}</div>}
    </div></section>;
}

/* ---- Discord ---- */
export function Import({ done }) {
  const [link, setLink] = useState(''), [t, setT] = useState(null), [name, setName] = useState(''), [off, setOff] = useState(new Set()), [roles, setRoles] = useState(true);
  if (!t) return <Form key="a" button="Show channels" go={async () => { const r = await call('readDiscord', link); setName(r.name); setT(r); throw new Error(''); }}>
    <Field label="Discord template link" value={link} autofocus onInput={(e) => setLink(e.target.value)} placeholder="https://discord.new/…" />
    <ol class="note"><li>In Discord, open your server’s settings.</li><li>Choose <b>Server Template</b> and make a template.</li><li>Copy its link and paste it here.</li></ol>
    <p class="note">You need to own the Discord server or be able to manage it. No password is needed.</p></Form>;
  const flip = (keys, on) => { const n = new Set(off); for (const k of keys) on ? n.delete(k) : n.add(k); setOff(n); }, cats = [...new Set(t.channels.map((c) => c.cat))], n = t.channels.length - off.size;
  return <Form key="b" button={`Create server with ${n} ${n === 1 ? 'channel' : 'channels'}`} go={async () => done(await call('importDiscord', { name, channels: t.channels.filter((c) => !off.has(c.key)).map((c) => c.key), roles }))}>
    <Field label="Server name" value={name} maxlength={40} onInput={(e) => setName(e.target.value)} />
    <Check on={roles} set={setRoles}>Bring {t.roles.length} {t.roles.length === 1 ? 'role' : 'roles'} with their permissions</Check>
    <div class="tree">{cats.map((c) => { const l = t.channels.filter((x) => x.cat === c), on = l.filter((x) => !off.has(x.key)).length; return <div key={c}><Check on={on > 0} set={(v) => flip(l.map((x) => x.key), v)}><b>{c || 'No category'}</b></Check>{l.map((x) => <Check key={x.key} on={!off.has(x.key)} set={(v) => flip([x.key], v)}><Icon n={x.kind === 'voice' ? 'vol' : x.see ? 'lock' : 'hash'} s={16} />{x.name}{x.see && roles ? <small>private</small> : x.talk && roles ? <small>{x.kind === 'voice' ? 'chosen roles' : 'read only'}</small> : null}</Check>)}</div>; })}</div>
    {!roles && t.channels.some((c) => c.see && !off.has(c.key)) && <p class="note">Without the roles, private channels are only open to you.</p>}
    <p class="note">Messages are not in a template. You can bring them afterwards: open the menu of the new server and choose Bring Discord messages. Members, pictures and custom emoji do not come along.{t.left.length ? ` Also left out: ${t.left.join(', ')}.` : ''}</p></Form>;
}
