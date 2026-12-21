// One account on several PCs: the page "My devices" and the window where a new PC takes the account over.
import { useEffect, useState } from 'preact/hooks';
import { Check, Dialog, Field, Form, Icon, call } from './base.jsx';

const clock = (t) => { const d = new Date(t), same = d.toDateString() === new Date().toDateString(); return `${same ? 'today' : 'tomorrow'} at ${d.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}`; };
const day = (t) => new Date(t).toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' });
const Bar = ({ part, what }) => <div class="prog" role="progressbar" aria-label={what} aria-valuenow={Math.round(part * 100)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: part * 100 + '%' }} /></div>;

export function MyDevices({ v }) {
  const { list, code } = v.devices, [ask, setAsk] = useState(null), [name, setName] = useState(''), others = list.length > 1, close = () => setAsk(null);
  return <><p class="lead">Use Yapyard on several PCs as the same person. Your servers, private chats, messages and what you have read stay the same on all of them.</p>
    {list.map((d) => <div class="row pc" key={d.id}><span class="avs"><Icon n="pc" s={26} /><i class={`dot ${d.online ? '' : 'off'}`} /></span><div><strong>{d.name}</strong><p>{d.me ? 'This PC' : d.online ? 'Connected now' : 'Not connected now'}. {d.me && !others ? 'Your account is only here.' : `Added on ${day(d.at)}.`}</p></div>{d.me ? <button class="btn" onClick={() => { setName(d.name); setAsk({ t: 'name' }); }}>Rename</button> : <button class="btn" aria-label={`Remove ${d.name}`} onClick={() => setAsk({ t: 'gone', d })}>Remove</button>}</div>)}
    <div class="row"><div><strong>Add another PC</strong><p>This PC shows a code. Type it on the other PC, and your account is there too. Both need to be on for a moment.</p></div><button class="btn pri" onClick={() => { setAsk({ t: 'add', had: list.length }); if (!code) call('addPc'); }}>{code ? 'Show the code' : 'Add a PC'}</button></div>
    {others ? <div class="row"><div><strong>Stop using this PC</strong><p>Takes your account and chats off this PC. They stay on your other PCs.</p></div><button class="btn" onClick={() => setAsk({ t: 'leave' })}>Take off</button></div>
      : <div class="row"><div><strong>Use my account from another PC here</strong><p>You already have Yapyard on another PC and want the same account on this one.</p></div><button class="btn" onClick={() => setAsk({ t: 'use' })}>Enter a code</button></div>}
    {ask?.t === 'add' && <AddPc v={v} had={ask.had} close={close} />}{ask?.t === 'use' && <UsePc v={v} close={close} />}
    {ask?.t === 'name' && <Dialog title="Name of this PC" onClose={close}><Form button="Save" go={async () => { await call('namePc', name); close(); }}><Field label="Name" value={name} maxlength={40} autofocus onInput={(e) => setName(e.target.value)} /></Form></Dialog>}
    {ask?.t === 'gone' && <Dialog title={`Remove ${ask.d.name}?`} onClose={close}><Form button="Remove" danger go={async () => { await call('removePc', ask.d.id); close(); }}><p>{ask.d.online ? 'Your account and chats are deleted from that PC right away.' : 'Your account and chats are deleted from that PC when Yapyard opens there the next time and this PC is on too.'}</p><p class="note">This helps when you stop using a PC. It is no protection when the PC was stolen: whoever keeps it offline still has your chats.</p></Form></Dialog>}
    {ask?.t === 'leave' && <Dialog title="Take your account off this PC?" onClose={close}><Form button="Take it off" danger go={async () => { await call('leavePc'); await new Promise(() => {}); }}><p>Yapyard opens again without an account. Messages that your other PCs do not have yet are lost, so let them connect first.</p></Form></Dialog>}</>;
}

/** The PC that has the account. */
function AddPc({ v, had, close }) {
  const { code, list } = v.devices, [ok, setOk] = useState(false), fresh = list.length > had && list.at(-1);
  const copy = async () => { await call('copySecret', code.x); setOk(true); setTimeout(() => setOk(false), 2000); };
  return <Dialog title="Add a PC" onClose={close}>
    {fresh ? <><p><b>{fresh.name}</b> has your account now. From here on, both stay the same by themselves whenever they are on together.</p><div class="acts"><button class="btn pri" onClick={close}>Done</button></div></>
      : code?.st === 'copy' ? <><p>Copying your account to <b>{code.name}</b>. Keep Yapyard open on both PCs.</p><Bar part={code.part} what="Copied" /></>
      : <><ol class="steps"><li>Open Yapyard on the other PC. <small>Get it at tidysweepsoftware.com/apps/yapyard</small></li><li>Press “I use Yapyard on another PC”.</li><li>Type this code:</li></ol>
        <div class="code"><code>{code?.x ?? '····-····-····-····'}</code><button class="btn" disabled={!code} onClick={copy}>{ok ? 'Copied' : 'Copy'}</button></div>
        <p class="note">{code ? `Works once, until ${clock(code.until)}. Keep this PC on until the other one is done.` : 'The code has ended.'}</p><p class="warn"><Icon n="lock" s={16} /><span>Give this code to nobody. Whoever types it in has your account.</span></p>
        <div class="acts"><button class="btn" onClick={() => call('addPc')}>New code</button>{code && <button class="btn" onClick={() => { call('stopAddPc'); close(); }}>Stop this code</button>}</div></>}</Dialog>;
}

/** The PC that gets the account. */
export function UsePc({ v, close }) {
  const t = v.devices.take, [code, setCode] = useState(''), [sure, setSure] = useState(false), mine = v.servers.length + v.dms.length > 0;
  const stop = () => { if (t && t.st !== 'open' && !(t.st === 'done' && !t.err)) call('dropPc'); close(); }, again = () => { setCode(''); call('dropPc'); };
  // Groups of four, the way the other PC shows them.
  const put = (e) => { const i = e.target, x = i.value.toUpperCase(), end = i.selectionStart === x.length; const f = end ? x.replace(/[^0-9A-Z]/g, '').slice(0, 16).replace(/(.{4})(?=.)/g, '$1-') : x; if (end) i.value = f; setCode(f); };
  return <Dialog title="Use my account from another PC" onClose={stop}>
    {t?.err ? <><p class="err" role="alert">{t.err}</p><button class="btn pri" onClick={again}>Enter another code</button></>
      : t && (t.st === 'otp' || t.st === 'otp-wait') ? <Otp t={t} cancel={again} />
      : t ? <><p role="status">{t.st === 'look' ? 'Looking for your other PC. This can take up to a minute.' : t.st === 'copy' ? 'Copying your account. Keep Yapyard open on both PCs.' : 'Everything is here. Yapyard opens again in a moment.'}</p>{t.st === 'look' ? <div class="spin" /> : <Bar part={t.st === 'copy' ? t.part : 1} what="Copied" />}{t.late && t.st === 'look' && <p class="note">Not found yet. Is Yapyard open on the other PC, and does it still show this code? Yapyard keeps looking.</p>}{(t.st === 'look' || t.st === 'copy') && <div class="acts"><button class="btn" onClick={again}>Cancel</button></div>}</>
      : <><ol class="steps"><li>On your other PC, open <b>Settings</b>, then <b>My devices</b>.</li><li>Press <b>Add a PC</b>.</li><li>Type the code here:</li></ol>
        <Form button="Continue" go={async () => { if (mine && !sure) throw new Error('Tick the box first.'); await call('usePc', code, sure); throw new Error(''); }}><label class="field codein"><span>Code</span><input value={code} autofocus autocomplete="off" spellcheck={false} maxlength={40} placeholder="XXXX-XXXX-XXXX-XXXX" onInput={put} /></label>{mine && <Check on={sure} set={setSure}>Replace the account on this PC. Its servers and chats are deleted for good.</Check>}</Form></>}</Dialog>;
}

/** The account has 2FA on: the other device asks for the authenticator code and checks it itself. */
function Otp({ t, cancel }) {
  const [c, setC] = useState('');
  return <Form button={t.st === 'otp-wait' ? 'Checking…' : 'Continue'} go={async () => { await call('answerPc', c); setC(''); }}>
    <p>Your account has 2FA on. Open Google Authenticator on your phone and type the 6-digit code it shows for Yapyard, or one of your backup codes.</p>
    <Field label="Code" autofocus value={c} disabled={t.st === 'otp-wait'} onInput={(e) => setC(e.target.value.slice(0, 20))} />
    {t.left != null && <p class="err" role="alert">That code does not fit. {t.left} {t.left === 1 ? 'try' : 'tries'} left.</p>}
    <div class="acts"><button type="button" class="btn" onClick={cancel}>Cancel</button></div></Form>;
}
