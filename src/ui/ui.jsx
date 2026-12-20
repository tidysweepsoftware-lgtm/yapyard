import { startTips } from './tips.js';
import { render } from 'preact';
import { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'preact/hooks';
import { Agree, Report, Rules, agreed } from './report.jsx';
import { Avatar, COLORS, Dialog, Field, Form, IB, Icon, Pick, Seg, SrvIcon, Text, call, dayKey, dayName, hash, host, keep, list, picUrl, setFaces, time, tint, writer } from './base.jsx';
import { OldMessages } from './history.jsx';
import { Channel, Emoji, Erase, Import, Person, Menu, Pins, Roles, Search, rectOf } from './panels.jsx';
import { Attached, Choose, Gifs, LinkTray, Tray, Zoom, gifOf, useLinks, useTray } from './files.jsx';
import { Call, CallButton, InChannel, Timer, MicButtons, Status } from './call.jsx';
import { PicEdit } from './pic.jsx';
import { Chats, Empty, Face, HOME, NewMessage, Rail } from './private.jsx';
import { Restore, Settings, UpdateButton } from './settings.jsx';
import * as voice from './voice.js';
import { helpers, walled, ping, startNet, rejoin } from './transport.js';
import * as relay from './relay.js';
import { DirectDialog, RelayCard } from './relay.jsx';
import * as doctor from './doctor.js';
import { Finding, useDoctor } from './doctor.jsx';
import { StartPage } from './howto.jsx';
import { NewsButton, newsRead } from './news.jsx';
import { Intro } from './intro.jsx';
import { UsePc } from './devices.jsx';

const PAGE = 'https://tidysweepsoftware.com/apps/yapyard';
function AddServer({ link, join, tab: first, done, close }) {
  const [tab, setTab] = useState(first ?? (link || join ? 'join' : 'new')), [name, setName] = useState(''), [l, setL] = useState(link ?? ''), [rules, setRules] = useState(false);
  return <Dialog title={{ new: 'Create a server', join: 'Join a server', discord: 'Bring a server from Discord' }[tab]} onClose={close}>
    <Seg label="What to do" value={tab} options={[['new', 'Create'], ['join', 'Join with a link'], ['discord', 'From Discord']]} set={setTab} />
    {tab === 'discord' ? <Import done={done} /> : tab === 'new' ? <Form key="n" button="Create server" go={async () => done(await call('createServer', name))}><Field label="Server name" value={name} maxlength={40} autofocus onInput={(e) => setName(e.target.value)} placeholder="Game Night" /><p class="note">You become the host. You decide who comes in, and you answer for what happens there. <a href="#rules" onClick={(e) => { e.preventDefault(); setRules(true); }}>What a host has to do</a></p></Form>
      : <Form key="j" button="Join server" go={async () => done(await call('join', l))}><Field label="Invitation or link" value={l} autofocus onInput={(e) => setL(e.target.value)} placeholder="Paste it here" /><p class="note">You can paste the whole message your friend sent. Somebody from the server must be online.</p><p class="note">Only use links from people you trust. {relay.open() ? 'Yapyard does not show your IP address, but your PCs connect directly.' : 'Nobody in the server can see your IP address.'}</p></Form>}{rules && <Rules close={() => setRules(false)} />}
  </Dialog>;
}
function Invite({ srv, close }) {
  const [hours, setHours] = useState(24), [link, setLink] = useState(''), [copied, setCopied] = useState(''), [off, setOff] = useState('');
  const make = async (h) => { setHours(h); setLink(''); setCopied(''); setOff(''); setLink(await call('invite', srv.id, h)); };
  useEffect(() => { make(24); }, []);
  // The link stays last, so it is found when the whole message is pasted.
  const letter = `Join me on Yapyard, in “${srv.name}”.\n1. Get the free app: ${PAGE}\n2. Open it, choose “I have an invitation” and paste this whole message.\n${link}`, copy = async (k, x) => { await call('copy', x); setCopied(k); };
  return <Dialog title={`Invite to ${srv.name}`} onClose={close}>
    <p>Send this to a friend, for example by phone or email. They need nothing else.</p>
    <div class="inv-t"><p>{`Join me on Yapyard, in “${srv.name}”.`}</p><ol><li>Get the free app: <b>{PAGE.slice(8)}</b></li><li>Open it, choose “I have an invitation” and paste this whole message.</li></ol><code>{link || ' '}</code></div>
    <div class="acts"><button class="btn pri" disabled={!link} onClick={() => copy('all', letter)}>{copied === 'all' ? 'Copied' : 'Copy invitation'}</button><button class="btn" disabled={!link} onClick={() => copy('link', link)}>{copied === 'link' ? 'Copied' : 'Copy only the link'}</button></div>
    <div class="row"><strong>Link works for</strong><Seg label="Link works for" value={hours} options={[[1, '1 hour'], [24, '1 day'], [0, 'Always']]} set={make} /></div>
    <div class="row"><div><strong>Stop old links</strong><p>{srv.can.remove ? 'Every link made so far stops working.' : 'Every link you made so far stops working.'}</p></div><button class="btn" onClick={async () => { await call('stopInvites', srv.id); setLink(''); setOff(srv.can.remove ? 'Done. No link works now.' : 'Done. None of your links work now.'); }}>Stop all</button></div>
    <p class="note" role="status">{off || 'Keep Yapyard open until your friend is in. Somebody from the server must be online when they join.'}</p>
  </Dialog>;
}
/** What a person may do with a server. The same list under its name and on its icon. */
const srvItems = (s, quiet, pick) => [...(s.out || s.pending ? [] : [s.can.invite && ['Invite people', 'invite'], s.can.channels && ['Create channel', 'channel'], s.can.roles && ['Roles', 'roles'], s.owner && ['Change icon', 'icon'], s.owner && ['Name and icon', 'rename'], s.owner && ['Bring Discord messages', 'old'], [quiet ? 'Turn notifications on' : 'Turn notifications off', 'quiet']]), [s.pending ? 'Stop joining' : s.out ? 'Remove from my list' : 'Leave server', 'leave', true], !s.owner && !s.pending && ['Report server', 'report', true]].filter(Boolean).map(([t, k, bad]) => [t, () => pick(k), bad]);
function Rename({ srv, icon, close }) {
  const [name, setName] = useState(srv.name);
  return <Dialog title="Name and icon" onClose={close}><div class="field"><span>Server icon</span><PicEdit now={icon} has={!!srv.pic} set={(p) => call('setServerPic', srv.id, p)}><SrvIcon x={srv} s={72} /></PicEdit></div><Form button="Save" go={async () => { await call('renameServer', srv.id, name); close(); }}><Field label="Server name" value={name} maxlength={40} autofocus onInput={(e) => setName(e.target.value)} /></Form></Dialog>;
}
function Leave({ srv, close, done }) {
  return <Dialog title={srv.out ? `Remove ${srv.name}?` : srv.pending ? 'Stop joining?' : `Leave ${srv.name}?`} onClose={close}><Form danger button={srv.out ? 'Remove from my list' : srv.pending ? 'Stop joining' : 'Leave server'} go={async () => { await call('leave', srv.id); done(); }}>
    <p>{srv.pending ? 'The server is removed from your list.' : srv.owner ? 'You own this server. If you leave, nobody else can take your place. Its messages are removed from this PC, and this cannot be undone.' : 'Its messages are removed from this PC. You need a new invite link to come back.'}</p></Form></Dialog>;
}

/* ---- chat ---- */
const bare = (t) => t.normalize('NFKD').replace(/\p{M}/gu, '').toLowerCase();
/** The list of people that opens after an @ in the message box. */
function useAt(srv, input, text, put) {
  const [at, setAt] = useState(null), [n, setN] = useState(0), shut = useRef(-1);
  const look = () => { const t = input.current, b = t && t.selectionStart === t.selectionEnd ? /(?:^|[\s(])@([^\s@]*(?: [^\s@]*)?)$/.exec(t.value.slice(0, t.selectionStart)) : null; if (!b) { shut.current = -1; return setAt(null); } const from = t.selectionStart - b[1].length - 1; if (shut.current === from) return setAt(null); setAt({ from, to: t.selectionStart, q: bare(b[1]) }); setN(0); };
  useEffect(look, [text]);
  const l = useMemo(() => { if (!at) return []; const all = [...srv.members.filter((m) => !m.me).map((m) => ({ ...m, k: bare(m.name) })), ...(srv.dm ? [] : [{ pub: '', name: 'everyone', k: 'everyone' }])], a = all.filter((m) => m.k.startsWith(at.q)); return [...a, ...at.q ? all.filter((m) => !a.includes(m) && m.k.includes(at.q)) : []].slice(0, 8); }, [at, srv.members]);
  const close = () => { if (at) shut.current = at.from; setAt(null); }, pick = (m) => { const x = '@' + m.name + ' ', v = input.current.value; shut.current = at.from; setAt(null); put(v.slice(0, at.from) + x + v.slice(at.to).replace(/^ /, ''), at.from + x.length); };
  const onKey = (e) => { if (!at || !l.length || e.isComposing) return false; if (e.key === 'ArrowDown' || e.key === 'ArrowUp') setN((n + (e.key === 'ArrowDown' ? 1 : l.length - 1)) % l.length); else if ((e.key === 'Enter' && !e.shiftKey) || e.key === 'Tab') pick(l[n] ?? l[0]); else if (e.key === 'Escape') close(); else return false; e.preventDefault(); return true; };
  return { look, close, onKey, box: at && l.length > 0 && <div class="ats" role="listbox" aria-label="Mention someone">{l.map((m, i) => <button type="button" key={m.pub} role="option" aria-selected={i === n} class={i === n ? 'on' : ''} onMouseDown={(e) => { e.preventDefault(); pick(m); }} onMouseMove={() => i !== n && setN(i)}>{m.pub ? <Avatar id={m.pub} color={m.color} s={24} /> : <b class="atall">@</b>}<span>{m.name}</span><small>{m.pub ? m.online ? 'Online' : 'Offline' : 'Everyone in this channel'}</small></button>)}</div> };
}
const QUICK = ['👍', '❤️', '😂'];
/** An own message while its text is being changed. */
function Rewrite({ m, done, save }) {
  const ref = useRef(), [x, setX] = useState(m.x), [err, setErr] = useState('');
  useEffect(() => { const t = ref.current; t.focus(); t.setSelectionRange(t.value.length, t.value.length); t.scrollIntoView({ block: 'nearest' }); }, []);
  useLayoutEffect(() => { const t = ref.current; t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 320) + 'px'; }, [x]);
  const go = async () => { if (x.trim() === m.x) return done(); try { await save(x); done(); } catch (e) { setErr(e.message); } };
  return <div class="rew"><textarea ref={ref} rows="1" value={x} aria-label="Edit message" onInput={(e) => setX(e.target.value)} onKeyDown={(e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(); } else if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); go(); } }} />{err && <p class="err" role="alert">{err}</p>}<div><button type="button" class="btn pri" onClick={go}>Save</button><button type="button" class="btn" onClick={done}>Cancel</button><small>Enter saves, Esc cancels</small></div></div>;
}
/** Is someone really looking? The window is in front, or the mouse just moved over it while something else is in front.
    The browser also reports a move when the page changes under a resting mouse, so the place on the screen must be a new one. */
let moved = 0, spot = ''; const looks = () => document.visibilityState === 'visible' && (document.hasFocus() || Date.now() - moved < 4000) && !document.querySelector('.full'); // settings cover the chat
const drafts = { get: (k) => sessionStorage['draft' + k], set: (k, v) => { sessionStorage['draft' + k] = v; }, delete: (k) => sessionStorage.removeItem('draft' + k) };
function Chat({ srv, invite, person, more, less, hit, jump, ask, report, online, settings }) {
  const box = useRef(), input = useRef(), stick = useRef(true), tall = useRef(0), ch = srv.channel, key = srv.id + ch.id, dm = srv.dm, where = dm ? dm.name : '#' + ch.name;
  const [text, setText] = useState(''), [err, setErr] = useState(''), [pop, setPop] = useState(null), shown = useRef(null), tray = useTray(key), [over, setOver] = useState(false), [rew, setRew] = useState(null), [zoom, setZoom] = useState(null);
  const take = (files) => { if (!files.length) return; if (!srv.can.files || !ch.write) return setErr('Your roles do not allow sending files here.'); setErr(tray.l.length + files.length > 10 ? 'A message can have up to 10 files. The rest were left out.' : ''); tray.add(files); input.current?.focus(); };
  useLayoutEffect(() => { setText(drafts.get(key) ?? ''); setErr(''); setPop(null); setZoom(null); setRew(null); stick.current = true; input.current?.focus(); }, [key]);
  // Pictures and downloads change the height. Stay at the newest message while that happens.
  const down = () => { if (stick.current && box.current) box.current.scrollTop = box.current.scrollHeight; }; useLayoutEffect(down);
  useLayoutEffect(() => { const t = input.current; if (t) { t.style.height = 'auto'; t.style.height = Math.min(t.scrollHeight, 180) + 'px'; } }, [text]);
  const act = async (name, ...a) => { try { await call(name, srv.id, ...a); setErr(''); } catch (e) { setErr(e.message); } };
  const act2 = async (...a) => { try { await call(...a); setErr(''); } catch (e) { setErr(e.message); } };
  const card = useLinks(text, !!srv.can.files && ch.write), busy = useRef(false), place = (x, n) => { setText(x); drafts.set(key, x); requestAnimationFrame(() => { input.current?.focus(); input.current?.setSelectionRange(n, n); }); }, ats = useAt(srv, input, text, place);
  const names = srv.members.map((m) => m.name).join('\0'), myName = srv.members.find((m) => m.me)?.name, at = useMemo(() => ({ names: names.split('\0'), me: myName }), [names, myName]);
  const add = (e) => { const t = input.current, a = t.selectionStart ?? text.length, b = t.selectionEnd ?? a, x = text.slice(0, a) + e + text.slice(b); setText(x); drafts.set(key, x); setPop(null); requestAnimationFrame(() => { t.focus(); t.setSelectionRange(a + e.length, a + e.length); }); };
  // Someone who scrolled far up and came back does not need all those old messages any more.
  useEffect(() => { if (stick.current && srv.messages.length > 400) less(); }, [srv.messages.at(-1)?.id]);
  // A message is drawn again only when something in it changed. This keeps typing quick in a long chat.
  const rows = useRef(new Map()), seen = new Map(), row = (id, deps, draw) => { const old = rows.current.get(id), now = old && old.deps.every((x, i) => x === deps[i]) ? old : { deps, node: draw() }; seen.set(id, now); return now.node; };
  useLayoutEffect(() => { rows.current = seen; });
  const last = srv.messages.at(-1)?.id, first = srv.messages[0]?.id;
  useLayoutEffect(() => { const b = box.current; if (stick.current) b.scrollTop = b.scrollHeight; else if (tall.current) b.scrollTop += b.scrollHeight - tall.current; tall.current = 0; }, [key, last, first, srv.delivery?.waiting.length]);
  // Go to a message chosen in search or pins.
  useLayoutEffect(() => {
    if (!hit || shown.current === hit.n) return; const el = box.current.querySelector(`[data-id="${hit.id}"]`); if (!el) return;
    shown.current = hit.n; stick.current = false; el.scrollIntoView({ block: 'center' }); el.classList.remove('hit'); void el.offsetWidth; el.classList.add('hit');
  }, [hit, first, last, key]);
  useEffect(() => {
    const see = () => { if (looks() && stick.current && ch.unread) call('markRead', srv.id, ch.id); }, move = (e) => { const p = e.screenX + ',' + e.screenY, real = e.type === 'wheel' || (spot && p !== spot); spot = p; if (real) { moved = Date.now(); see(); } }, on = [[window, 'focus', see], [document, 'visibilitychange', see], [document, 'pointermove', move], [document, 'wheel', move], [document, 'keyup', see]];
    see(); for (const [t, e, f] of on) t.addEventListener(e, f, { passive: true }); return () => { for (const [t, e, f] of on) t.removeEventListener(e, f); };
  }, [key, last, ch.unread]);
  useEffect(() => { const r = new ResizeObserver(() => { if (stick.current && box.current) box.current.scrollTop = box.current.scrollHeight; }); r.observe(box.current); return () => r.disconnect(); }, []);
  const send = async () => { const x = text, files = tray.files; if (busy.current || tray.busy || (!x.trim() && !files.length)) return; busy.current = true; try { const l = (await card.ready()).slice(0, 10 - files.length); stick.current = true; await call('say', srv.id, ch.id, x, [...files, ...l]); card.sent(l); setErr(''); drafts.delete(key); setText((now) => now === x ? '' : now); tray.clear(); } catch (e) { setErr(e.message); } busy.current = false; };
  const gif = async (g) => { setPop(null); stick.current = true; await act2('say', srv.id, ch.id, '', [g]); input.current?.focus(); };
  const onScroll = () => { const b = box.current; if (!b) return; stick.current = b.scrollHeight - b.scrollTop - b.clientHeight < 60; if (stick.current && ch.unread && looks()) call('markRead', srv.id, ch.id); if (b.scrollTop < 80 && srv.messages.length < srv.total && !tall.current) { tall.current = b.scrollHeight; more(); } };
  const d = srv.delivery;
  const self = srv.members.find((x) => x.me)?.pub, mayEdit = (m) => m.by === self && m.old === undefined && m.x !== null && ch.write, endEdit = () => { setRew(null); input.current?.focus(); };
  // Right click on a message. With marked text the usual Copy menu comes instead.
  const onMsg = (e, m, own) => { if (!getSelection().isCollapsed) return; e.preventDefault(); setPop({ t: 'menu', m: m.id, n: Date.now(), x: e.clientX, y: e.clientY, list: [m.x && ['Copy text', () => navigator.clipboard.writeText(m.x).catch(() => setErr('The text could not be copied.'))], mayEdit(m) && ['Edit message', () => setRew(m.id)], ['Add a reaction', () => setPop({ t: 'react', m: m.id, at: { top: e.clientY, bottom: e.clientY, right: e.clientX + 364 } })], srv.can.pin && [m.pin ? 'Unpin' : 'Pin', () => act('pin', m.id, !m.pin)], (own || srv.can.delete) && ['Delete message', () => ask(m), true], !own && ['Report message', () => report(m), true]] }); };
  const drag = { onDragEnter: (e) => { if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); setOver(true); } }, onDragOver: (e) => { if (e.dataTransfer.types.includes('Files')) e.preventDefault(); }, onDragLeave: (e) => { if (!e.currentTarget.contains(e.relatedTarget)) setOver(false); }, onDrop: (e) => { e.preventDefault(); setOver(false); take([...e.dataTransfer.files]); } };
  return <main class="main" {...drag}>{over && <div class="over">Drop files to send them to {where}</div>}<div class="chead">{dm ? <button class="dmh" title="Show profile" onClick={() => person(dm.pub)}><Face p={dm} s={28} /><strong>{dm.name}</strong></button> : <><Icon n="hash" s={22} /><strong>{ch.name}</strong></>}{ch.see && <span class="lockd" title="Encrypted for chosen roles"><Icon n="lock" s={15} /></span>}<span class="topic" title={dm ? dm.status : ch.topic}>{dm ? dm.online ? dm.status || 'Online' : 'Offline' : ch.topic}</span><IB icon="pin" label="Pinned messages" data-keep onClick={(e) => setPop(pop?.t === 'pins' ? null : { t: 'pins', at: rectOf(e.currentTarget, true) })} /><Search srv={srv} go={jump} /></div>
    <div class="msgs" ref={box} onLoadCapture={down} onLoadedMetadataCapture={down} onScroll={onScroll} tabindex="0" aria-label={`Messages in ${where}`}>
      {!srv.total && !dm && srv.members.length < 2 && srv.can.invite ? <div class="start"><h2>Welcome to {srv.name}</h2><p>This is your own place. Only people you invite can come in.</p><button class="btn pri" onClick={invite}>Invite your friends</button></div> : srv.messages.length === srv.total && <div class="start"><h2>{where}</h2><p>{dm ? `This is the beginning of your private chat with ${dm.name}. Only you two can read it.` : srv.total ? 'This is where the channel begins.' : 'No messages yet. Say something.'}</p></div>}
      {srv.messages.map((m, i) => {
        const p = srv.messages[i - 1], w = writer(srv, m), day = !p || dayKey(p.ts) !== dayKey(m.ts), join = !day && !m.pin && p.by === m.by && p.old === m.old && m.ts - p.ts < 300000, own = m.by === self, edited = m.ed && <small class="ed">(edited)</small>;
        return row(m.id, [m, w.name, w.color, w.tint, w.pic, join, day && dayName(m.ts), own, rew === m.id, pop?.m === m.id, d?.id === m.id ? d : null, srv.can, srv.id, ch.write, online, at], () => <div key={m.id}>{day && <div class="day">{dayName(m.ts)}</div>}<article data-id={m.id} class={`m ${join ? 'join' : ''} ${pop?.m === m.id ? 'act' : ''} ${m.ping ? 'ping' : ''}`} onContextMenu={(e) => onMsg(e, m, own)}>{join ? <time class="side-t">{time(m.ts)}</time> : <Avatar id={w.id} color={w.color} />}<div class="mb">{!join && <header><strong style={{ color: tint(w) }}>{w.name}</strong><time>{time(m.ts)}</time>{w.old && <span class="pinned">from Discord</span>}{m.pin && <span class="pinned"><Icon n="pin" s={13} />Pinned</span>}</header>}{m.x === null ? <p class="soft">This message has not fully arrived yet.</p> : rew === m.id ? <Rewrite m={m} done={endEdit} save={(x) => call('edit', srv.id, m.id, x)} /> : (m.x || m.ed) && <p class={/^[\p{Emoji_Presentation}\p{Extended_Pictographic}\u200d\ufe0f\s]{1,24}$/u.test(m.x) ? 'big' : ''}><Text x={m.x} at={at} />{m.x && edited ? ' ' : ''}{edited}</p>}
          {m.f.length > 0 && <Attached srv={srv} m={m} own={own} act={act} zoom={setZoom} online={online} />}
          {m.re.length > 0 && <div class="re">{m.re.map((r) => <button key={r.e} class={r.mine ? 'on' : ''} aria-pressed={r.mine} title={list(r.who)} onClick={() => act('react', m.id, r.e)}><span>{r.e}</span>{r.n}</button>)}</div>}
          {d?.id === m.id && d.others > 0 && <small class="wait">{!d.waiting.length ? dm ? 'Delivered' : 'Delivered to everyone' : d.waiting.length === d.others ? `Waiting for ${list(d.waiting)}. It is sent when you are both online.` : `Delivered to ${d.others - d.waiting.length}. Waiting for ${list(d.waiting)}.`}</small>}</div>
          <div class="tools">{QUICK.map((e) => <button type="button" class="ib qk" title={`React with ${e}`} aria-label={`React with ${e}`} onClick={() => act('react', m.id, e)}>{e}</button>)}<IB icon="smile" size={18} label="Add a reaction" data-keep onClick={(e) => setPop({ t: 'react', m: m.id, at: rectOf(e.currentTarget) })} />{mayEdit(m) && <IB icon="pen" size={18} label="Edit message" onClick={() => setRew(m.id)} />}{gifOf(m) && <IB icon="star" size={18} class={gifOf(m).fav ? 'lit' : ''} label={gifOf(m).fav ? 'Remove from my GIFs' : 'Add to my GIFs'} onClick={() => act('keepGif', m.id, gifOf(m).i, !gifOf(m).fav)} />}{srv.can.pin && <IB icon="pin" size={18} class={m.pin ? 'lit' : ''} label={m.pin ? 'Unpin' : 'Pin'} onClick={() => act('pin', m.id, !m.pin)} />}{(own || srv.can.delete) && <IB icon="trash" size={18} label="Delete message" onClick={() => ask(m)} />}</div></article></div>);
      })}</div>
    {err && <p class="err pad" role="alert">{err}</p>}
    {!ch.write ? <p class="comp shut">Only chosen roles can write here.</p> :
    <div class="compw">{ats.box}<Tray t={tray} /><LinkTray t={card} /><form class="comp" onSubmit={(e) => { e.preventDefault(); send(); }}>{srv.can.files && <Choose add={take}>{(open) => <IB icon="clip" label="Add files" onClick={open} />}</Choose>}<textarea ref={input} rows="1" aria-label={`Message ${dm ? dm.name : ch.name}`} placeholder={`Message ${where}`} value={text} onPaste={(e) => { const d = e.clipboardData; if (d.files.length && !d.getData('text/plain')) { e.preventDefault(); take([...d.files]); } }} onInput={(e) => { setText(e.target.value); drafts.set(key, e.target.value); }} onClick={ats.look} onBlur={ats.close} onKeyDown={(e) => { if (ats.onKey(e)) return; if (e.key === 'Enter' && !e.shiftKey && !e.isComposing) { e.preventDefault(); send(); } else if (e.key === 'ArrowUp' && !text) { const m = srv.messages.findLast(mayEdit); if (m) { e.preventDefault(); setRew(m.id); } } }} />{srv.can.files && <button type="button" class="ib gifb" title="GIFs" aria-label="GIFs" data-keep onClick={(e) => setPop(pop?.t === 'gif' ? null : { t: 'gif', at: rectOf(e.currentTarget) })}>GIF</button>}<IB icon="smile" label="Emoji" data-keep onClick={(e) => setPop(pop?.t === 'emoji' ? null : { t: 'emoji', at: rectOf(e.currentTarget) })} /><IB icon="send" label="Send" type="submit" class="snd" disabled={tray.busy || (!text.trim() && !tray.files.length)} /></form></div>}
    {pop?.t === 'menu' && <Menu key={pop.n} x={pop.x} y={pop.y} list={pop.list} label="Message" close={() => setPop(null)} />}{pop?.t === 'pins' && <Pins at={pop.at} srv={srv} close={() => setPop(null)} go={(m) => { setPop(null); jump(m); }} />}{pop?.t === 'gif' && <Gifs at={pop.at} close={() => setPop(null)} send={gif} settings={() => { setPop(null); settings(); }} />}{zoom && <Zoom srv={srv} at={zoom} act={act} close={() => setZoom(null)} />}{pop?.t === 'emoji' && <Emoji at={pop.at} pick={add} close={() => setPop(null)} />}{pop?.t === 'react' && <Emoji key={pop.m} at={pop.at} pick={(e) => { act('react', pop.m, e); setPop(null); }} close={() => setPop(null)} />}</main>;
}

function Link({ srv, help }) {
  const [s, setS] = useState({ ms: null, h: helpers(), w: 0 });
  const ok = srv.peers.filter((p) => p.ok), key = ok.map((p) => p.id).join();
  useEffect(() => { let live = true; const f = async () => { const ms = ok[0] ? await ping(srv.id, ok[0].id) : null; if (live) setS({ ms, h: helpers(), w: Math.max(0, walled(srv.id) - (srv.far ?? 0)) }); }; f(); const t = setInterval(f, 4000); return () => { live = false; clearInterval(t); }; }, [srv.id, key, srv.far]);
  const my = srv.members.find((m) => m.me)?.pub, n = new Set(ok.map((p) => p.pub).filter((p) => p !== my)).size, own = ok.length && !n, alone = srv.members.length < 2 && !srv.pending;
  const [a, b, cls] = n ? [`Connected to ${n} ${n === 1 ? 'person' : 'people'}`, s.w ? `${s.w} more online, but not reachable` : (relay.open() ? 'Direct' : 'IP addresses hidden') + (s.ms != null ? `, ${s.ms} ms` : '') + (srv.far ? `. ${srv.far} more through a friend` : ''), 'ok'] : s.w ? ['Could not connect', 'A network is in the way. Still trying', ''] : own ? ['Connected to your other PC', alone ? 'Invite a friend to start' : 'Nobody else is online', 'ok'] : !s.h.open ? ['Connecting', 'Trying to reach the public helpers', ''] : alone ? ['Ready', 'Invite a friend to start', ''] : srv.dm?.online ? ['Ready', 'Connects with the first message', ''] : ['Nobody else is online', 'Connects by itself when they are', ''];
  const d = useDoctor(), bad = s.w > 0 || (!n && !s.h.open && doctor.trouble()), head = bad && d.v ? d.v.head : null;
  return <div class={`vcard ${cls}`} role="status"><strong>{a}</strong><small>{!n && head ? head : b}</small>{bad && <button class="btn" onClick={help}>{d.v?.list.some((x) => x.k === 'fw' && x.st === 'bad') ? 'Fix it' : 'See why'}</button>}</div>;
}

/** While joining: waiting for anyone, or a friend is there and the networks do not let the two PCs meet. */
function Joining({ srv }) {
  const [w, setW] = useState(0); useEffect(() => { const f = () => setW(walled(srv)), t = setInterval(f, 2000); f(); return () => clearInterval(t); }, [srv]);
  const d = useDoctor(); return <><div class="spin" />{w || Date.now() < d.until ? <><h1>Your friend is online, but you could not connect yet</h1><Finding /></> : <><h1>Looking for someone online</h1><p>At least one member must have the app open. You can leave this running.</p></>}</>;
}

/** Yapyard was removed and installed again, and the account is still on this PC. */
function Back({ me, fresh }) {
  const [sure, setSure] = useState(false), n = me.servers;
  return <div class="hello"><div class="card again"><Avatar id={me.pub} color={me.color} s={72} src={me.pic ? picUrl(me.pic) : ''} /><h1>Welcome back, {me.name}</h1><p>Your account is still on this PC{n ? `, with ${n === 1 ? 'one server' : n + ' servers'}` : ''}. Yapyard opens again by itself.</p>
    <Form button="Use my account" go={async () => { await call('useSafe'); await new Promise(() => {}); }} /><button class="lnk" onClick={() => setSure(true)}>Start with a new account</button></div>
    {sure && <Dialog title="Start with a new account?" onClose={() => setSure(false)}><Form danger button="New account" go={fresh}><p>Friends then see you as another person, and have to invite you again. Your old account, {me.name}, is deleted from this PC for good.</p></Form></Dialog>}</div>;
}
function Welcome(p) {
  const [me, setMe] = useState(); useEffect(() => { call('safeFound').then((m) => setMe(m ?? null), () => setMe(null)); }, []);
  return me === undefined ? <div class="hello" /> : me ? <Back me={me} fresh={() => setMe(null)} /> : <FirstTime {...p} />;
}
function FirstTime({ v, pub, invited }) {
  const [old, setOld] = useState(''), [name, setName] = useState(''), [color, setColor] = useState(hash(pub) % 8), [pic, setPic] = useState(null);
  return <div class="hello"><div class="card"><div class="hi"><strong>{invited ? 'You are invited to Yapyard' : 'Welcome to Yapyard'}</strong><p>{invited ? 'Choose a name, and the next step takes you to your friend.' : 'Chat, call and share your screen with friends. It goes straight from PC to PC, and no company keeps your messages.'}</p></div><PicEdit has={!!pic} set={setPic} round add="Use your own picture"><Avatar id={pub} color={color} s={72} src={pic ? picUrl(pic) : ''} /></PicEdit><h1>What should friends call you?</h1><p>No email and no password. Your account is made on this PC.</p>
    <Form button="Continue" go={async () => { localStorage.intro = '1'; newsRead(); await call('setProfile', { name, color, pic }); }}><Field label="Display name" value={name} maxlength={40} autofocus onInput={(e) => setName(e.target.value)} /><div class="field"><span>Avatar</span><Pick value={color} set={setColor} pub={pub} /></div></Form><button class="btn also" onClick={() => setOld('pc')}>I use Yapyard on another PC</button><button class="lnk" onClick={() => setOld('file')}>I have a backup</button></div>{old === 'file' && <Restore close={() => setOld('')} />}{old === 'pc' && <UsePc v={v} close={() => setOld('')} />}</div>;
}

/** The little red number on the taskbar button. */
function badge(n) {
  const c = document.createElement('canvas'), g = c.getContext('2d'); c.width = c.height = 32; g.fillStyle = '#d0353a'; g.beginPath(); g.arc(16, 16, 16, 0, 7); g.fill(); g.fillStyle = '#fff'; g.font = `700 ${n > 9 ? 18 : 22}px "Segoe UI"`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n > 99 ? '99' : n, 16, 17); return c.toDataURL('image/png');
}

function App({ link, back }) {
  const [v, setV] = useState(null), [dlg, setDlg] = useState(link ? { t: 'add', link } : null), [menu, setMenu] = useState(false), [tip, setTip] = useState(null), [hit, setHit] = useState(null), [room, setRoom] = useState(null), [say, setSay] = useState(''), [later, setLater] = useState(''), [intro, setIntro] = useState(null);
  const at = useRef({ srv: localStorage.srv ?? null, ch: JSON.parse(localStorage.ch ?? '{}'), limit: 100 });
  at.current.room = room;
  const load = async () => { const a = at.current, r = await call('view', a.srv, a.ch[a.srv], a.limit); if (!r.server && a.srv !== HOME && r.servers.length) { a.srv = r.servers[0].id; return load(); } voice.sync(r.voice); if (r.voiceWhy) { setSay(r.voiceWhy); setRoom(null); } setFaces(r); r.home = a.srv === HOME || !!r.server?.dm; setV((old) => ({ ...keep(old, r) })); };
  // `room` is the voice channel on screen. A click joins it, or shows it when already inside.
  const enter = async (srv, c) => { setSay(''); setRoom({ srv, ch: c.id }); try { await voice.join(srv, c.id); } catch (e) { setSay(e.message); setRoom(null); } await load(); };
  const jump = async (m) => { const a = at.current; await go(undefined, m.ch); a.limit = Math.max(a.limit, (await call('back', a.srv, m.id)) + 60); await load(); setHit({ id: m.id, n: Date.now() }); };
  const go = (srv, ch) => { const a = at.current; setRoom(null); setSay(''); if (srv !== undefined) a.srv = srv; if (ch) a.ch[a.srv] = ch; a.limit = 100; localStorage.srv = a.srv ?? ''; localStorage.ch = JSON.stringify(a.ch); setMenu(false); return load(); };
  useEffect(() => { load().then(() => { try { const [srv, ch] = sessionStorage.voice ? JSON.parse(sessionStorage.voice) : back ?? []; if (ch) setTimeout(() => voice.join(srv, ch).catch((e) => setSay('You could not go back to your call. ' + e.message)), 1500); } catch {} }); host.onChanged(() => { load().catch((e) => console.error('screen', e?.stack ?? e)); }); host.onLink((l) => setDlg({ t: 'add', link: l })); host.onChime((srv) => { if (!(at.current.srv === srv && !at.current.room && looks())) voice.chime().catch((e) => console.warn('chime', e.message)); }); host.onGoto((srv, ch) => { setDlg(null); go(srv, ch); }); }, []);
  useEffect(() => { const n = v && [...v.servers, ...v.dms].reduce((s, x) => s + x.unread, 0); document.title = n ? `(${n}) Yapyard` : 'Yapyard'; }, [v]);
  const un = v && [...v.servers, ...v.dms].reduce((n, x) => n + (v.look.mute.includes(x.id) ? 0 : x.unread), 0) || 0; // A message that is read at once, because the chat is open, never reaches the taskbar.
  useEffect(() => { if (!v) return; if (!un) return void call('badge', 0, null); const t = setTimeout(() => call('badge', un, badge(un)), 400); return () => clearTimeout(t); }, [un, !v]); useEffect(() => { document.body.classList.toggle('compact', !!v?.look.compact); }, [v?.look.compact]);
  /** A right click on a server icon. The server on screen changes only when something is chosen that needs it. */
  const right = async (e, x) => { e.preventDefault(); const r = e.currentTarget.getBoundingClientRect(), { server } = await call('view', x.id, undefined, 1); setMenu(false); if (server) tipAt(r.right + 10, r.top, server.name || 'Server', srvItems(server, v.look.mute.includes(server.id), (t) => choose(server, t))); };
  const tipAt = (x, y, label, list) => { setMenu(false); setTip({ x, y, label, list, n: Date.now() }); };
  /** The same for a channel and for the heading above channels. */
  const onChannel = (e, x) => { e.preventDefault(); const voiced = x.kind === 'voice', inside = v.voice?.ch === x.id; tipAt(e.clientX, e.clientY, x.name, [voiced ? x.join && [inside ? 'Show the call' : 'Join voice', () => enter(v.server.id, x)] : ['Open', () => go(undefined, x.id)], inside && ['Leave voice', voice.leave], x.unread > 0 && ['Mark as read', () => call('markRead', v.server.id, x.id)], v.server.can.channels && ['Edit channel', () => setDlg({ t: 'channel', ch: x })], v.server.can.channels && ['Delete channel', () => setDlg({ t: 'channel', ch: x, gone: true }), true]]); };
  const onHeading = (e, g) => { if (!v.server.can.channels) return; e.preventDefault(); tipAt(e.clientX, e.clientY, g.title, [['Create channel', () => setDlg({ t: 'channel', cat: g.cat, kind: g.kind })]]); };
  const person = (pub) => setDlg({ t: 'person', pub });
  /** Reports to TidySweep Software. A private chat has no name of its own. */
  const tellOn = (about) => setDlg({ t: 'report', about }), where = (x) => x?.dm ? { server: 'private chat' } : { server: x?.name ?? '', srv: x?.id };
  /** Private chats. */
  const write = async (pub) => { try { const id = await call('openDm', pub); setDlg(null); await go(id); } catch (e) { setDlg(null); setSay(e.message); } }, isOff = (pub) => v.dm.blocked.some((x) => x.pub === pub), block = async (pub, on) => { const here = s?.dm?.pub === pub; await call('blockPerson', pub, on); if (on && here) await go(HOME); };
  const shut = async (d) => { await call('closeDm', d.id); if (at.current.srv === d.id) await go(HOME); };
  const onDm = (e, d) => { e.preventDefault(); const quiet = v.look.mute.includes(d.id); tipAt(e.clientX, e.clientY, d.name, [d.unread > 0 && ['Mark as read', () => call('markRead', d.id, 'dm')], [quiet ? 'Turn notifications on' : 'Turn notifications off', () => call('setAppSettings', { quiet: d.id })], ['Close chat', () => shut(d)], ['Block private messages', () => setDlg({ t: 'block', p: d }), true], ['Report person', () => tellOn({ kind: 'person', name: d.name, pub: d.pub, server: 'private chat' }), true]]); };
  const onPerson = (e, m) => { e.preventDefault(); if (m.me) return person(m.pub); const off = isOff(m.pub); tipAt(e.clientX, e.clientY, m.name, [!off && ['Send message', () => write(m.pub)], ['Show profile', () => person(m.pub)], off ? ['Unblock private messages', () => block(m.pub, false)] : ['Block private messages', () => setDlg({ t: 'block', p: m }), true], v.server?.can.mute && m.below && inCall(m.pub) && ['Kick from call', () => call('kickVoice', v.server.id, m.pub).catch((x) => setSay(x.message)), true], v.server?.can.remove && m.below && ['Remove from server', () => setDlg({ t: 'person', pub: m.pub, out: true }), true], ['Report person', () => tellOn({ kind: 'person', name: m.name, pub: m.pub, ...where(v.server) }), true]]); };
  const choose = async (srv, t) => { setMenu(false); setTip(null); if (t === 'report') return tellOn({ kind: 'server', ...where(srv) }); if (t === 'quiet') return call('setAppSettings', { quiet: srv.id }); if (srv.id !== at.current.srv) await go(srv.id); setDlg({ t: t === 'icon' ? 'rename' : t, icon: t === 'icon' }); };
  useEffect(() => { const f = (e) => { if (e.key === 'F1' && !document.querySelector('dialog[open]')) { e.preventDefault(); if (v?.ready) setDlg({ t: 'settings', at: 'How to', n: Date.now() }); } }; addEventListener('keydown', f); return () => removeEventListener('keydown', f); }, [v?.ready]);
  useEffect(() => { if (!menu) return; const f = (e) => { if (e.type === 'keydown' ? e.key === 'Escape' : !e.target.closest('.shead')) setMenu(false); }; addEventListener('mousedown', f); addEventListener('keydown', f); return () => { removeEventListener('mousedown', f); removeEventListener('keydown', f); }; }, [menu]);
  useEffect(() => { const f = () => setIntro(true); addEventListener('intro', f); return () => removeEventListener('intro', f); }, []);
  const s = v?.server; if (!v) return null;
  const tour = intro ?? !!localStorage.intro, close = () => setDlg(null), D = tour ? null : dlg?.t, howTo = () => setDlg({ t: 'settings', at: 'How to' });
  const bar = <div class="tbar">{s?.name || (v.home ? 'Private messages' : 'Yapyard')}{v.profile ? ` (${v.profile})` : ''}</div>;
  if (!v.ready) return <>{bar}<Welcome v={v} pub={v.me.pub} invited={!!dlg?.link} /></>;
  const inCall = (pub) => s?.channels.find((c) => c.people?.some((p) => p.pub === pub))?.name, sharing = (pub) => s?.channels.some((c) => c.people?.some((p) => p.pub === pub && p.s));
  const here = s && room?.srv === s.id && !s.pending && !s.out ? s.channels.find((c) => c.id === room.ch) : null, shown = here?.id;
  // Channels without a heading of their own are split into text and voice.
  const cats = s ? [...new Set(s.channels.map((c) => c.cat))] : [], groups = cats.flatMap((c) => c ? [{ key: c, cat: c, title: c, list: s.channels.filter((x) => x.cat === c) }] : ['text', 'voice'].map((kind) => ({ key: kind, cat: '', kind, title: kind === 'text' ? 'Text channels' : 'Voice channels', list: s.channels.filter((x) => !x.cat && (x.kind === 'voice') === (kind === 'voice')) })))
    .filter((g) => g.list.length || (g.kind === 'voice' && s.can.channels && !s.channels.some((x) => x.kind === 'voice')));
  return <>{bar}{tour && <Intro done={() => { localStorage.removeItem('intro'); setIntro(false); }} />}<div class="body" inert={tour}>
    <nav class="servers" aria-label="Servers"><Rail v={v} on={v.home} go={go} menu={onDm} />{v.servers.map((x) => <button class={`srv ${x.id === s?.id ? 'on' : ''}`} title={x.name || 'Joining a server'} aria-label={(x.name || 'Joining a server') + (x.unread ? `, ${x.unread} unread` : '')} onClick={() => go(x.id)} onContextMenu={(e) => right(e, x)}><SrvIcon x={x} />{x.unread > 0 && <em>{x.unread > 99 ? '99+' : x.unread}</em>}</button>)}<button class="srv add" title="Create or join a server" aria-label="Create or join a server" onClick={() => setDlg({ t: 'add' })}><b><Icon n="add" /></b></button><div class="foot"><NewsButton open={() => setDlg({ t: 'settings', at: 'What’s new' })} /><button class="srv help" title="How to (F1)" aria-label="How to" onClick={howTo}><b><Icon n="help" s={22} /></b></button></div></nav>
    {say && <p class="toast" role="alert">{say}<IB icon="x" size={16} label="Close message" onClick={() => setSay('')} /></p>}<aside class="side">{v.home && <div class="shead"><strong class="sname">Private messages</strong><IB icon="add" label="New message" onClick={() => setDlg({ t: 'write' })} /></div>}{s && !v.home && <div class="shead"><button class="sname" aria-expanded={menu} onClick={() => setMenu(!menu)}><strong>{s.name || 'Joining…'}</strong><Icon n="down" s={16} /></button>{s.can.invite && !s.out && !s.pending && <IB icon="invite" label="Invite people" onClick={() => setDlg({ t: 'invite' })} />}
      {menu && <div class="menu">{srvItems(s, v.look.mute.includes(s.id), (t) => choose(s, t)).map(([t, go, bad]) => <button key={t} class={bad ? 'bad' : ''} onClick={go}>{t}</button>)}</div>}</div>}
      {v.home ? <Chats v={v} open={s?.id} go={go} menu={onDm} shut={shut} /> : <div class="chans">{s && !s.pending && !s.out && groups.map((g) => <div key={g.key}><h3 onContextMenu={(e) => onHeading(e, g)}><span>{g.title}</span>{s.can.channels && <IB icon="add" size={16} label="Create channel" onClick={() => setDlg({ t: 'channel', cat: g.cat, kind: g.kind })} />}</h3>{g.list.map((x) => <div key={x.id}><div data-kind={x.kind} class={`ch ${x.id === (shown ?? s.channel?.id) ? 'on' : ''} ${x.unread ? 'un' : ''}`} onContextMenu={(e) => onChannel(e, x)}><button disabled={x.kind === 'voice' && !x.join} title={x.kind === 'voice' && !x.join ? 'Your roles do not allow joining' : undefined} onClick={() => x.kind === 'voice' ? enter(s.id, x) : go(undefined, x.id)}><Icon n={x.kind === 'voice' ? 'vol' : x.see ? 'lock' : 'hash'} s={18} /><span>{x.name}</span>{x.kind === 'voice' && x.see && <i class="plock" title="Private"><Icon n="lock" s={14} /></i>}{x.unread > 0 && <em title={x.pings ? 'You were mentioned' : undefined}>{x.pings ? '@ ' : ''}{x.unread > 99 ? '99+' : x.unread}</em>}</button>{s.can.channels && <IB icon="gear" size={15} label={`Edit ${x.name}`} onClick={() => setDlg({ t: 'channel', ch: x })} />}<Timer from={x.from} />{x.people?.length > 0 && <small>{x.people.length}</small>}</div>{x.people?.length > 0 && <InChannel people={x.people} live={v.voice?.ch === x.id} open={person} menu={(e, pub) => { const m = s.members.find((y) => y.pub === pub); if (m) onPerson(e, m); else e.preventDefault(); }} />}</div>)}</div>)}</div>}
      {['new', 'ready', 'bad'].includes(v.update.st) && later !== v.update.version + v.update.st && <div class="upd" role="status"><div><strong>Yapyard {v.update.version}</strong><IB icon="x" size={14} label="Later" onClick={() => setLater(v.update.version + v.update.st)} /></div><small>{v.update.st === 'ready' ? v.voice ? 'Ready to install. Afterwards Yapyard puts you back in your call.' : 'Ready to install. Takes a few seconds.' : v.update.err ?? 'A new version is available.'}</small><UpdateButton u={v.update} />{v.update.st === 'bad' && v.update.can && <button class="lnk" onClick={() => call('updatePage')}>Open download page</button>}</div>}<RelayCard ask={() => setDlg({ t: 'direct' })} />{v.voice ? <Status v={v.voice} show={() => { const { srv, ch } = v.voice; go(srv).then(() => setRoom({ srv, ch })); }} /> : s && !s.out && <Link srv={s} help={() => setDlg({ t: 'settings', at: 'Connection' })} />}<div class="me"><Avatar id={v.me.pub} color={v.me.color} s={34} /><div><strong>{v.me.name}</strong><small title={v.me.status || undefined}>{v.me.status || 'Online'}</small></div><MicButtons /><IB icon="gear" label="Settings" onClick={() => setDlg({ t: 'settings' })} /></div></aside>
    {!s && v.home ? <Empty start={() => setDlg({ t: 'write' })} /> : !s ? <StartPage name={v.me.name} open={(tab) => setDlg({ t: 'add', tab })} help={howTo} other={() => setDlg({ t: 'usepc' })} />
      : s.out ? <main class="main mid"><h1>You are no longer in {s.name}</h1><p>Someone who manages this server removed you. What you already had stays on this PC until you remove the server.</p><button class="btn pri" onClick={() => setDlg({ t: 'leave' })}>Remove from my list</button></main>
      : s.pending ? <main class="main mid">{s.problem ? <><h1>{s.problem === 'old' ? 'This invite link has expired' : 'This invite link does not work'}</h1><p>Ask your friend for a new link.</p><button class="btn pri" onClick={() => setDlg({ t: 'add', join: true })}>Use another link</button></> : <Joining srv={s.id} />}</main>
      : here ? (v.voice?.ch === here.id ? <Call v={v.voice} srv={s} hush={(pub, on) => call('hush', s.id, pub, on)} /> : <CallButton ch={here} join={() => enter(s.id, here)} />)
      : s.channel ? <Chat srv={s} invite={() => setDlg({ t: 'invite' })} person={person} online={v.online} settings={() => setDlg({ t: 'settings', at: 'Files' })} hit={hit} jump={jump} ask={(m) => setDlg({ t: 'erase', m })} report={(m) => { const w = writer(s, m); tellOn({ kind: 'message', name: w.name, pub: w.old ? '' : m.by, msg: m.id, at: m.ts, text: m.x ?? '', files: m.f.map(() => 1), ...where(s) }); }} more={() => { at.current.limit += 200; load(); }} less={() => { at.current.limit = 100; load(); }} /> : <main class="main mid"><h1>No channels yet</h1><p>{s.can.channels ? 'Create one to start talking.' : 'Someone who manages channels can create one.'}</p></main>}
    {s && !s.dm && !s.pending && !s.out && <aside class="members" aria-label="Members">{[['Host', (m) => m.owner], ...s.roles.filter((r) => r.id !== 'all').map((r) => [r.name, (m) => !m.owner && m.online && m.roles[0] === r.id]), ['Members', (m) => !m.owner && m.online && !m.roles.length], ['Offline', (m) => !m.owner && !m.online]].map(([n, f]) => { const l = s.members.filter(f); return l.length > 0 && <><h3><span>{n}</span></h3>{l.map((m) => <button class={`person ${m.online ? '' : 'off'}`} key={m.pub} onClick={() => person(m.pub)} onContextMenu={(e) => onPerson(e, m)}><span class="avs"><Avatar id={m.pub} color={m.color} s={32} /><i class={`dot ${m.online ? '' : 'off'}`} /></span><span><b style={{ color: tint(m) }}>{m.name}</b><small title={m.status || undefined}>{m.me ? m.status || 'You' : (sharing(m.pub) ? 'Sharing screen' : inCall(m.pub) ? `In ${inCall(m.pub)}` : m.online ? m.status || 'Online' : 'Offline')}</small></span></button>)}</>; })}</aside>}
  </div>
    {tip?.list.some(Boolean) && <Menu key={tip.n} {...tip} close={() => setTip(null)} />}
    {D === 'add' && <AddServer link={dlg.link} join={dlg.join} tab={dlg.tab} close={close} done={(id) => { close(); go(id); }} />}
    {D === 'invite' && s && <Invite srv={s} close={close} />}{D === 'rename' && <Rename srv={s} icon={dlg.icon} close={close} />}
    {D === 'channel' && <Channel srv={s} ch={dlg.ch} gone={dlg.gone} cat={dlg.cat} kind={dlg.kind} close={close} done={(id, kind) => { close(); id && kind !== 'voice' ? go(undefined, id) : load(); }} />}
    {D === 'person' && s && <Person sure={!!dlg.out} srv={s} pub={dlg.pub} close={close} write={write} off={isOff(dlg.pub)} block={(on, p) => on ? setDlg({ t: 'block', p }) : block(dlg.pub, false)} />}{D === 'report' && <Report key={dlg.about.msg ?? dlg.about.pub ?? 's'} about={dlg.about} close={close} block={dlg.about.pub && !isOff(dlg.about.pub) ? () => setDlg({ t: 'block', p: dlg.about }) : null} />}{D === 'write' && <NewMessage close={close} write={write} />}{D === 'block' && <Dialog title={`Block ${dlg.p.name}?`} onClose={close}><Form danger button="Block" go={async () => { await block(dlg.p.pub, true); close(); }}><p>You get no more private messages from {dlg.p.name}, and your chat is hidden. Servers you share stay as they are. {dlg.p.name} is not told.</p><p>You can undo this in Settings, Privacy.</p></Form></Dialog>}{D === 'roles' && s && <Roles srv={s} close={close} />}{D === 'erase' && s && <Erase srv={s} m={dlg.m} close={close} />}
    {D === 'usepc' && <UsePc v={v} close={close} />}{D === 'old' && s && <OldMessages key={s.id} srv={s} close={close} />}{D === 'direct' && <DirectDialog close={close} />}{D === 'leave' && <Leave srv={s} close={close} done={() => { close(); go(null); }} />}{D === 'settings' && <Settings key={dlg.n} v={v} at={dlg.at} close={close} />}</>;
}

// Nobody is contacted before this: the app starts to connect only with `ready`.
if (!agreed()) await new Promise((done) => render(<><div class="tbar">Yapyard</div><Agree done={done} /></>, document.getElementById('app')));
const info = await host.ready();
startTips(); startNet(info); relay.start(rejoin); doctor.start();
// A file dropped beside the chat must not replace the app.
for (const t of ['dragover', 'drop']) addEventListener(t, (e) => e.preventDefault());
render(<App link={info.link} back={info.call} />, document.getElementById('app'));
