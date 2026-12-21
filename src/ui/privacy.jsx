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
    what: 'Only trusted friends connect directly in your servers. Those friends and connection helpers can see your IP.',
    how: ['Messages from other people in your servers still reach you: friends you trust pass them on. In a call, their voices come through a trusted friend in the same call.',
      'Trust goes both ways: you ask, and they say yes. Nothing connects before that.'],
    cost: 'You are online in a server only while someone you trust is online there. Until then, your messages wait and new ones arrive later. Joining a server needs a yes from the person who invited you.',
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
    <Form button="Continue" go={() => call('setPrivacy', { mode: k })}>{upgrade && k === 'hidden' && <p class="note">To start, trust a friend in each server: right-click their name and choose Trust. Until someone you trust says yes, those servers stay quiet.</p>}</Form></div></div>;
}

const state = (p) => p.me && p.them ? 'Trusted. You connect directly.' : p.me ? (p.waiting ? `Asked. The request reaches ${p.name} when their Yapyard is open.` : `Asked. Waiting for ${p.name} to say yes.`) : `${p.name} asks to connect directly with you.`;

/** Settings, Privacy & Security: the top part. The rest of the page (data, GIFs, previews) stays in settings.jsx. */
export function PrivacyTop({ v }) {
  const p = v.privacy, [ask, setAsk] = useState(null), close = () => setAsk(null);
  const people = [...p.people].sort((a, b) => (b.them && !b.me) - (a.them && !a.me) || a.name.localeCompare(b.name)), quiet = v.servers.filter((s) => s.alone);
  return <><h3 class="sub">Who connects to you directly</h3>
    <div class="modes" role="radiogroup" aria-label="How Yapyard connects">{['hidden', 'direct'].map((x) => <Mode k={x} on={p.mode === x} pick={(mode) => mode !== p.mode && setAsk({ t: 'mode', mode })} />)}</div>
    {p.mode === 'hidden' && quiet.length > 0 && <p class="warn" role="status"><Icon n="lock" s={16} /><span>Waiting for a trusted connection in {quiet.map((s) => s.name || 'a server').join(', ')}. Nobody you trust is in {quiet.length > 1 ? 'these servers' : 'this server'}, so nothing arrives there. Right-click someone in the member list and choose Trust.</span></p>}
    <Row t="A VPN" d="A VPN can hide your public IP from peers. Split tunneling or a dropped VPN can expose it. Yapyard does not enforce VPN routing." />
    <h3 class="sub">People you trust</h3>
    {p.asks.map((a) => <Row key={a.pub + a.srv} t={`${a.name} wants to join ${a.server || 'your server'}`} d="They used an invite link of yours. Only let them in if you know them."><div class="pbtn"><button class="btn pri" onClick={() => call('letIn', a.pub, a.srv)}>Let in</button><button class="btn" onClick={() => call('refuseJoin', a.pub, a.srv)}>Refuse</button></div></Row>)}
    {people.length ? people.map((x) => <div class="row pc" key={x.pub}><Avatar id={x.pub} s={32} /><div><strong>{x.name}</strong><p>{state(x)}</p></div>
      {x.them && !x.me ? <div class="pbtn"><button class="btn pri" onClick={() => call('trustPerson', x.pub, true)}>Trust</button><button class="btn" onClick={() => call('trustPerson', x.pub, false)}>Decline</button></div>
        : <button class="btn" onClick={() => setAsk({ t: 'stop', x })}>{x.them ? 'Stop trusting' : 'Take back'}</button>}</div>)
      : <p class="note">Nobody yet. To trust someone, right-click their name in a server and choose Trust. They have to say yes too.</p>}
    <Tog t="Flood protection" d="If one device sends far more messages or connection attempts than normal use ever does, Yapyard stops listening to it for 10 minutes, on this device only. Your app stays fast. This cannot stop an attack on your internet connection itself." on={p.flood !== false} set={(flood) => call('setPrivacy', { flood })} />
    {ask?.t === 'mode' && <Dialog title={`Change to ${MODES[ask.mode].name}?`} onClose={close}><Form button="Change" go={async () => { await call('setPrivacy', { mode: ask.mode }); close(); }}>
      {ask.mode === 'direct' ? <p>Everyone in your servers, and anyone with an invite link to them, can then connect to you directly and see roughly where you are.</p> : <><p>Connections to people you do not trust end now. Servers where nobody you trust is online stay quiet until someone is.</p><p class="note">Anyone who was connected to you before may still know your address from then. That cannot be taken back. It changes when your internet provider gives you a new one, or when you use a VPN.</p></>}</Form></Dialog>}
    {ask?.t === 'stop' && <Dialog title={`${ask.x.them ? 'Stop trusting' : 'Take back the request to'} ${ask.x.name}?`} onClose={close}><Form button={ask.x.them ? 'Stop trusting' : 'Take back'} danger go={async () => { await call('trustPerson', ask.x.pub, false); close(); }}><p>Your direct connection with {ask.x.name} ends now{ask.x.them ? ', and their messages reach you only through other people you trust' : ''}.</p>{ask.x.them && <p class="note">{ask.x.name} was connected to you directly before. What they saw then cannot be taken back.</p>}</Form></Dialog>}</>;
}

/** Shown above the chat while someone waits for an answer: a join with an invite, or a trust request. */
export function Asks({ v, open }) {
  const p = v.privacy; if (!p) return null; const a = p.asks[0], t = !a && p.people.find((x) => x.them && !x.me); if (!a && !t) return null;
  return <div class="upd" role="status"><div><strong>{a ? `${a.name} wants to join ${a.server || 'your server'}` : `${t.name} asks to connect directly with you`}</strong></div>
    <small>{a ? 'They used your invite link. Only let them in if you know them.' : 'Only say yes if you know them.'}</small>
    <div class="pbtn">{a ? <><button class="btn pri" onClick={() => call('letIn', a.pub, a.srv)}>Let in</button><button class="btn" onClick={() => call('refuseJoin', a.pub, a.srv)}>Refuse</button></> : <><button class="btn pri" onClick={() => call('trustPerson', t.pub, true)}>Trust</button><button class="btn" onClick={() => call('trustPerson', t.pub, false)}>Decline</button></>}<button class="btn" onClick={open}>More</button></div></div>;
}

/** The question before trusting someone from a menu. */
export function TrustAsk({ m, close }) {
  return <Dialog title={`Trust ${m.name}?`} onClose={close}><Form button="Ask to trust" go={async () => { await call('trustPerson', m.pub, true); close(); }}>
    <p>You and {m.name} will connect directly once {m.name} says yes. Only trust people you know.</p><p class="note">The request goes as a locked letter. Nothing connects before {m.name} says yes. Messages from people you do not trust reach you through the people you trust.</p></Form></Dialog>;
}
