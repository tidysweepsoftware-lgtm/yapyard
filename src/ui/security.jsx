// Settings, Privacy & Security: 2FA for adding a device (Google Authenticator or another authenticator app) and the app lock (a PIN).
// The core is in core/devices.js (fa*) and core/lock.js.
import { useEffect, useState } from 'preact/hooks';
import qrcode from 'qrcode-generator';
import { Dialog, Field, Form, Icon, call } from './base.jsx';

const Row = ({ t, d, children }) => <div class="row"><div><strong>{t}</strong>{typeof d === 'string' ? <p>{d}</p> : d}</div>{children}</div>;
const qr = (text) => { const q = qrcode(0, 'M'); q.addData(text); q.make(); return q.createSvgTag({ cellSize: 4, margin: 3, scalable: true }); };
const Codes = ({ list }) => { const [ok, setOk] = useState(false); return <><ol class="backup">{list.map((c) => <li><code>{c}</code></li>)}</ol>
  <div class="acts"><button class="btn" onClick={async () => { await call('copySecret', list.join('\n')); setOk(true); setTimeout(() => setOk(false), 2000); }}>{ok ? 'Copied' : 'Copy all'}</button></div>
  <p class="warn"><Icon n="lock" s={16} /><span>Keep them somewhere safe, away from this device, for example on paper. Each works once. They are shown only now.</span></p></>; };
const digits = (e, set, n = 8) => set(e.target.value.replace(/\D/g, '').slice(0, n));

/** 2FA: an authenticator code is needed whenever a device is added to the account. */
export function TwoStep({ v }) {
  const f = v.devices?.fa ?? { on: false, left: 0, old: [] }, [ask, setAsk] = useState(null), [code, setCode] = useState(''), close = () => { setAsk(null); setCode(''); };
  const start = async () => setAsk({ t: 'on', key: await call('faStart') });
  return <><Row t="2FA (two-factor authentication)" d={<><p>{f.on ? `On. Adding a device to your account needs the 6-digit code from Google Authenticator. ${f.left} of 8 backup codes left.` : 'Off.'}</p><p class="note">Protects your account when someone else gets hold of a code from Add a PC. With 2FA on, adding a new PC or phone also needs the 6-digit code from the Google Authenticator app on your phone. You set it up once by scanning a QR code.</p>{f.on && f.old.length > 0 && <p class="warn"><Icon n="lock" s={16} /><span>{f.old.join(', ')} {f.old.length > 1 ? 'have' : 'has'} an older Yapyard that does not ask for the code. Update {f.old.length > 1 ? 'them' : 'it'}.</span></p>}</>}>
    {f.on ? <div class="pbtn"><button class="btn" onClick={() => setAsk({ t: 'new' })}>New backup codes</button><button class="btn" onClick={() => setAsk({ t: 'off' })}>Turn off</button></div> : <button class="btn pri" onClick={start}>Turn on</button>}</Row>
    {ask?.t === 'on' && <Dialog title="Turn on 2FA" onClose={close}><Form button="Turn on" go={async () => { const list = await call('faConfirm', code); setCode(''); setAsk({ t: 'codes', list }); }}>
      <ol class="steps"><li>On your phone, install <b>Google Authenticator</b> (free, from Google Play or the App Store). Microsoft Authenticator works too.</li><li>Open it, tap <b>+</b>, then <b>Scan a QR code</b>, and point the camera at this code.</li><li>The app now shows <b>Yapyard</b> with a 6-digit code that changes every 30 seconds. Type that code below.</li></ol>
      <div class="qr" dangerouslySetInnerHTML={{ __html: qr(ask.key.link) }} role="img" aria-label="QR code for Google Authenticator" />
      <p class="note">Can’t scan? In the app tap <b>+</b>, then <b>Enter a setup key</b>, and type this key: <code class="key">{ask.key.key}</code></p>
      <Field label="Code" inputmode="numeric" autofocus value={code} onInput={(e) => digits(e, setCode, 6)} /></Form></Dialog>}
    {ask?.t === 'codes' && <Dialog title="Your backup codes" onClose={close}><p>2FA is on. If you lose the phone with Google Authenticator, a backup code works instead of the 6 digits.</p><Codes list={ask.list} /><div class="acts"><button class="btn pri" onClick={close}>I kept them</button></div></Dialog>}
    {ask?.t === 'new' && <Dialog title="New backup codes" onClose={close}><Form button="Make new codes" go={async () => { const list = await call('faBackups', code); setCode(''); setAsk({ t: 'codes', list }); }}><p>The old backup codes stop working.</p><Field label="Code from Google Authenticator, or a backup code" autofocus value={code} onInput={(e) => setCode(e.target.value.slice(0, 20))} /></Form></Dialog>}
    {ask?.t === 'off' && <Dialog title="Turn off 2FA?" onClose={close}><Form button="Turn off" danger go={async () => { await call('faOff', code); close(); }}><p>Then the code from Add a PC is enough to take your account.</p><Field label="Code from Google Authenticator, or a backup code" autofocus value={code} onInput={(e) => setCode(e.target.value.slice(0, 20))} /></Form></Dialog>}</>;
}

/** The app lock: a PIN when Yapyard opens. */
export function AppLock({ phone }) {
  const [l, setL] = useState(null), [ask, setAsk] = useState(null), [pin, setPin] = useState(''), [old, setOld] = useState(''), close = () => { setAsk(null); setPin(''); setOld(''); };
  const load = () => call('lockView').then(setL); useEffect(() => { load(); }, []); if (!l) return null;
  const when = phone ? 'when Yapyard opens and after 5 minutes away' : 'when Yapyard opens';
  return <><Row t="App lock" d={<><p>{l.on ? `On. Yapyard asks for your PIN ${when}.` : 'Off.'}</p><p class="note">Keeps people who pick up your {phone ? 'phone' : 'PC'} out of your chats. While locked, messages still arrive and a call goes on, and notifications show no names or text. The lock is only on this device. The lock itself encrypts nothing. Your chats are encrypted on their own, with a key your system keeps for your user, but anyone signed in as you can open them, so also use the {phone ? 'phone' : 'PC'}’s own lock.</p></>}>
    {l.on ? <div class="pbtn"><button class="btn" onClick={() => call('lockNow')}>Lock now</button><button class="btn" onClick={() => setAsk({ t: 'change' })}>Change PIN</button><button class="btn" onClick={() => setAsk({ t: 'off' })}>Turn off</button></div> : <button class="btn pri" onClick={() => setAsk({ t: 'set' })}>Set a PIN</button>}</Row>
    {(ask?.t === 'set' || ask?.t === 'change') && <Dialog title={ask.t === 'set' ? 'Set a PIN' : 'Change the PIN'} onClose={close}><Form button="Save" go={async () => { await call('setLock', pin, old); close(); load(); }}>
      {ask.t === 'change' && <Field label="Current PIN" type="password" inputmode="numeric" autofocus value={old} onInput={(e) => digits(e, setOld)} />}
      <Field label="New PIN, 4 to 8 digits" type="password" inputmode="numeric" autofocus={ask.t === 'set'} value={pin} onInput={(e) => digits(e, setPin)} />
      <p class="note">If you forget it, the only way back in is removing Yapyard’s data on this device. Your account stays on your other devices, and you can add this one again.</p></Form></Dialog>}
    {ask?.t === 'off' && <Dialog title="Turn off the app lock?" onClose={close}><Form button="Turn off" danger go={async () => { await call('lockOff', pin); close(); load(); }}><Field label="PIN" type="password" inputmode="numeric" autofocus value={pin} onInput={(e) => digits(e, setPin)} /></Form></Dialog>}</>;
}

/** The lock screen. Nothing of the account is on screen until the PIN fits. */
export function Locked({ v }) {
  const [pin, setPin] = useState(''), [wait, setWait] = useState(v.lock.wait);
  useEffect(() => { if (!wait) return; const t = setTimeout(() => setWait((w) => Math.max(0, w - 1000)), 1000); return () => clearTimeout(t); }, [wait]);
  return <div class="hello"><div class="card again"><span class="lockic"><Icon n="lock" s={40} /></span><h1>Yapyard is locked</h1><p>Type your PIN to open it.</p>
    <Form button="Open" go={async () => { try { await call('unlock', pin); } catch (e) { setPin(''); setWait((await call('lockView')).wait); throw e; } }}>
      <Field label="PIN" type="password" inputmode="numeric" autofocus value={pin} disabled={wait > 0} onInput={(e) => digits(e, setPin)} />{wait > 0 && <p class="note" role="status">Too many wrong PINs. Try again in {Math.ceil(wait / 1000)} seconds.</p>}</Form></div></div>;
}
