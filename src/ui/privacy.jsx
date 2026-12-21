// Who can see this device's IP address: the first-start choice, the Settings page "Privacy & Security", and the
// questions a person answers (someone wants to join with an invite, someone asks to connect directly). See core/privacy.js.
import { useState } from 'preact/hooks';
import { Avatar, Dialog, Form, Icon, call } from './base.jsx';

const Tog = ({ t, d, on, set }) => <label class="row tog"><div><strong>{t}</strong><p>{d}</p></div><input type="checkbox" role="switch" checked={on} onChange={(e) => set(e.target.checked)} /></label>;
const Row = ({ t, d, children }) => <div class="row"><div><strong>{t}</strong>{d && (typeof d === 'string' ? <p>{d}</p> : d)}</div>{children}</div>;

/** What each way does, how, and what it costs. The same words on the first-start screen and in Settings. */
export const MODES = {
  hidden: {
    name: 'Hidden from strangers',
    what: 'Only your friends connect directly in your servers. Those friends and connection helpers can see your IP.',
    how: ['Messages from other people in your servers still reach you: your friends pass them on. In a call, their voices come through a friend in the same call.',
      'Friends are mutual: you send a friend request and they accept, or you let someone in who joins with your invite. Nothing connects before that.'],
    cost: 'You are online in a server only while one of your friends is online there. Until then, your messages wait and new ones arrive later. Joining a server needs a yes from the person who invited you.',
  },
  direct: {
    name: 'Direct',
    what: 'The fastest way, as in earlier versions of Yapyard.',
    how: ['You connect straight to everyone who is online in your servers.'],
    cost: 'Everyone in your servers connects to you directly, so they can see your address (roughly which town you are in) with network tools. So can anyone with an invite link to one of your servers.',
  },
};
const Mode = ({ k, on, pick }) => { const m = MODES[k]; return <label class={`mode ${on ? 'on' : ''}`}><input type="radio" name="mode" checked={on} onChange={() => pick(k)} /><div><strong>{m.name}{k === 'hidden' && <em> Recommended</em>}</strong><p>{m.what}</p>{m.how.map((x) => <p class="note">{x}</p>)}<p class="note"><b>{k === 'hidden' ? 'Good to know: ' : 'The price: '}</b>{m.cost}</p></div></label>; };

/** First start, and the first start after the update: nothing connects before this is chosen. */
export function ChooseMode({ upgrade }) {
  const [k, setK] = useState('hidden');
  return <div class="hello"><div class="card agree"><h1>How should Yapyard connect you?</h1>
    <p>Like every app that connects people directly, Yapyard has to tell the other side where to reach you. That address (your IP address) can show roughly which town you are in. {upgrade ? 'Until now, everyone in your servers could see it. ' : ''}Choose how Yapyard connects. Nothing connects before you choose, and you can change it any time in Settings, Privacy & Security.</p>
    <div class="modes" role="radiogroup" aria-label="How Yapyard connects">{['hidden', 'direct'].map((x) => <Mode k={x} on={k === x} pick={setK} />)}</div>
    <p class="warn"><Icon n="lock" s={16} /><span>A VPN can hide your public IP if it carries all Yapyard traffic. Check your VPN settings.</span></p>
    <Form button="Continue" go={() => call('setPrivacy', { mode: k })}>{upgrade && k === 'hidden' && <p class="note">To start, add friends in each server: open the server menu and choose Add everyone as friends, or right-click a name and choose Add friend. Until a friend accepts, those servers stay quiet.</p>}</Form></div></div>;
}

const state = (p) => p.me && p.them ? 'Friends. You connect directly.' : p.me ? (p.waiting ? `Friend request sent. It reaches ${p.name} when their Yapyard is open.` : `Friend request sent. Waiting for ${p.name} to accept.`) : `${p.name} sent you a friend request.`;

/** Settings, Privacy & Security: the top part. The rest of the page (data, GIFs, previews) stays in settings.jsx. */
export function PrivacyTop({ v }) {
  const p = v.privacy, [ask, setAsk] = useState(null), close = () => setAsk(null);
  const people = [...p.people].sort((a, b) => (b.them && !b.me) - (a.them && !a.me) || a.name.localeCompare(b.name)), quiet = v.servers.filter((s) => s.alone);
  return <><h3 class="sub">Who connects to you directly</h3>
    <div class="modes" role="radiogroup" aria-label="How Yapyard connects">{['hidden', 'direct'].map((x) => <Mode k={x} on={p.mode === x} pick={(mode) => mode !== p.mode && setAsk({ t: 'mode', mode })} />)}</div>
    {p.mode === 'hidden' && quiet.length > 0 && <p class="warn" role="status"><Icon n="lock" s={16} /><span>Waiting for a trusted connection in {quiet.map((s) => s.name || 'a server').join(', ')}. None of your friends is in {quiet.length > 1 ? 'these servers' : 'this server'}, so nothing arrives there. Open the server menu and choose Add everyone as friends.</span></p>}
    <Row t="A VPN" d="A VPN can hide your public IP from peers. Split tunneling or a dropped VPN can expose it. Yapyard does not enforce VPN routing." />
    <h3 class="sub">Friends</h3>{p.people.filter((x) => x.them && !x.me).length > 1 && <div class="pbtn"><button class="btn pri" onClick={() => call('acceptAll')}>Accept all friend requests</button></div>}
    {p.asks.map((a) => <Row key={a.pub + a.srv} t={`${a.name} wants to join ${a.server || 'your server'}`} d="They used an invite link of yours. Only let them in if you know them."><div class="pbtn"><button class="btn pri" onClick={() => call('letIn', a.pub, a.srv)}>Let in</button><button class="btn" onClick={() => call('refuseJoin', a.pub, a.srv)}>Refuse</button></div></Row>)}
    {people.length ? people.map((x) => <div class="row pc" key={x.pub}><Avatar id={x.pub} s={32} /><div><strong>{x.name}</strong><p>{state(x)}</p></div>
      {x.them && !x.me ? <div class="pbtn"><button class="btn pri" onClick={() => call('trustPerson', x.pub, true)}>Accept</button><button class="btn" onClick={() => call('trustPerson', x.pub, false)}>Decline</button></div>
        : <button class="btn" onClick={() => setAsk({ t: 'stop', x })}>{x.them ? 'Remove friend' : 'Take back'}</button>}</div>)
      : <p class="note">No friends yet. Right-click a name in a server and choose Add friend, or open a server's menu and choose Add everyone as friends. They have to accept too.</p>}
    <Tog t="Flood protection" d="If one device sends far more messages or connection attempts than normal use ever does, Yapyard stops listening to it for 10 minutes, on this device only. Your app stays fast. This cannot stop an attack on your internet connection itself." on={p.flood !== false} set={(flood) => call('setPrivacy', { flood })} />
    {ask?.t === 'mode' && <Dialog title={`Change to ${MODES[ask.mode].name}?`} onClose={close}><Form button="Change" go={async () => { await call('setPrivacy', { mode: ask.mode }); close(); }}>
      {ask.mode === 'direct' ? <p>Everyone in your servers, and anyone with an invite link to them, can then connect to you directly and see roughly where you are.</p> : <><p>Connections to people you do not trust end now. Servers where nobody you trust is online stay quiet until someone is.</p><p class="note">Anyone who was connected to you before may still know your address from then. That cannot be taken back. It changes when your internet provider gives you a new one, or when you use a VPN.</p></>}</Form></Dialog>}
    {ask?.t === 'stop' && <Dialog title={`${ask.x.them ? 'Remove' : 'Take back the friend request to'} ${ask.x.name}${ask.x.them ? ' as a friend' : ''}?`} onClose={close}><Form button={ask.x.them ? 'Remove friend' : 'Take back'} danger go={async () => { await call('trustPerson', ask.x.pub, false); close(); }}><p>Your direct connection with {ask.x.name} ends now{ask.x.them ? ', and their messages reach you only through other people you trust' : ''}.</p>{ask.x.them && <p class="note">{ask.x.name} was connected to you directly before. What they saw then cannot be taken back.</p>}</Form></Dialog>}</>;
}

/** Shown above the chat while someone waits for an answer: a join with an invite, or friend requests. */
export function Asks({ v, open }) {
  const p = v.privacy; if (!p) return null; const a = p.asks[0], ts = a ? [] : p.people.filter((x) => x.them && !x.me), t = ts[0]; if (!a && !t) return null;
  if (ts.length > 1) return <div class="upd" role="status"><div><strong>{ts.length} friend requests</strong></div><small>From {ts.slice(0, 3).map((x) => x.name).join(', ')}{ts.length > 3 ? ` and ${ts.length - 3} more` : ''}. Only accept people you know.</small>
    <div class="pbtn"><button class="btn pri" onClick={() => call('acceptAll')}>Accept all</button><button class="btn" onClick={open}>Review</button></div></div>;
  return <div class="upd" role="status"><div><strong>{a ? `${a.name} wants to join ${a.server || 'your server'}` : `${t.name} sent you a friend request`}</strong></div>
    <small>{a ? 'They used your invite link. Letting them in also makes you friends. Only let them in if you know them.' : 'Friends connect directly. Only accept people you know.'}</small>
    <div class="pbtn">{a ? <><button class="btn pri" onClick={() => call('letIn', a.pub, a.srv)}>Let in</button><button class="btn" onClick={() => call('refuseJoin', a.pub, a.srv)}>Refuse</button></> : <><button class="btn pri" onClick={() => call('trustPerson', t.pub, true)}>Accept</button><button class="btn" onClick={() => call('trustPerson', t.pub, false)}>Decline</button></>}</div></div>;
}

/** The question before sending a friend request from a menu or a profile. */
export function TrustAsk({ m, close }) {
  return <Dialog title={`Add ${m.name} as a friend?`} onClose={close}><Form button="Send friend request" go={async () => { await call('trustPerson', m.pub, true); close(); }}>
    <p>You and {m.name} connect directly once {m.name} accepts. Only add people you know.</p><p class="note">The request goes as a locked letter. Nothing connects before {m.name} accepts. In Hidden from strangers, messages from people who are not your friends reach you through your friends.</p></Form></Dialog>;
}

/** Friend requests to everyone in a server at once. */
export function FriendAll({ s, close, done }) {
  const [n, setN] = useState(null);
  return <Dialog title={`Add everyone in ${s.name} as friends?`} onClose={close}><Form button="Send friend requests" go={async () => { const k = await call('friendServer', s.id); done(k ? `Sent ${k} friend ${k === 1 ? 'request' : 'requests'}.` : 'Everyone here is already your friend or has a request.'); close(); }}>
    <p>Everyone in this server who is not your friend yet gets a friend request. Each of them connects directly to you after they accept, so only do this in a server of people you know.</p><p class="note">They see one notification with Accept all, so it is one click for them too.</p></Form></Dialog>;
}

/** The page of private messages when no chat is open: friends, requests and people waiting to join. */
export function Friends({ v, write, start }) {
  const p = v.privacy, [ask, setAsk] = useState(null), close = () => setAsk(null); if (!p) return null;
  const by = (a, b) => a.name.localeCompare(b.name), req = p.people.filter((x) => x.them && !x.me).sort(by), sent = p.people.filter((x) => x.me && !x.them).sort(by), fr = p.people.filter((x) => x.me && x.them).sort(by);
  const row = (x, btns) => <div class="row pc" key={x.pub}><Avatar id={x.pub} s={36} /><div><strong>{x.name}</strong><p>{state(x)}</p></div><div class="pbtn">{btns}</div></div>;
  return <main class="main friends"><div class="fhead"><h1><Icon n="friends" s={26} /> Friends</h1><button class="btn pri" onClick={start}>New message</button></div>
    <p class="note">{p.mode === 'hidden' ? 'In Hidden from strangers, only your friends connect directly to you. Everyone else reaches you through them.' : 'Friends stay connected directly, also if you change to Hidden from strangers later.'} People who join a server with your invite become your friends when they are let in.</p>
    {p.asks.map((a) => <div class="row pc" key={a.pub + a.srv}><Avatar id={a.pub} s={36} /><div><strong>{a.name} wants to join {a.server || 'your server'}</strong><p>They used your invite link. Letting them in also makes you friends.</p></div><div class="pbtn"><button class="btn pri" onClick={() => call('letIn', a.pub, a.srv)}>Let in</button><button class="btn" onClick={() => call('refuseJoin', a.pub, a.srv)}>Refuse</button></div></div>)}
    {req.length > 0 && <><h3 class="sub">Friend requests ({req.length}){req.length > 1 && <button class="btn pri sm" onClick={() => call('acceptAll')}>Accept all</button>}</h3>{req.map((x) => row(x, <><button class="btn pri" onClick={() => call('trustPerson', x.pub, true)}>Accept</button><button class="btn" onClick={() => call('trustPerson', x.pub, false)}>Decline</button></>))}</>}
    <h3 class="sub">Your friends ({fr.length})</h3>
    {fr.length ? fr.map((x) => row(x, <><button class="btn" onClick={() => write(x.pub)}><Icon n="chat" s={16} />Message</button><button class="btn" onClick={() => setAsk(x)}>Remove</button></>)) : <p class="note">No friends yet. In a server, open its menu and choose Add everyone as friends, or right-click a name and choose Add friend.</p>}
    {sent.length > 0 && <><h3 class="sub">Sent ({sent.length})</h3>{sent.map((x) => row(x, <button class="btn" onClick={() => call('trustPerson', x.pub, false)}>Take back</button>))}</>}
    {ask && <Dialog title={`Remove ${ask.name} as a friend?`} onClose={close}><Form button="Remove friend" danger go={async () => { await call('trustPerson', ask.pub, false); close(); }}><p>Your direct connection with {ask.name} ends now.{p.mode === 'hidden' ? ` Their messages then reach you only through your other friends.` : ''}</p></Form></Dialog>}
  </main>;
}
