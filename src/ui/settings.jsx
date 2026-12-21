// All settings pages. Voice, video, files and the soundboard keep theirs next to their own code.
import { useEffect, useRef, useState } from 'preact/hooks';
import { Avatar, Dialog, Field, Form, Head, LINUX, Pick, Seg, call, useTrail } from './base.jsx';
import { MODES } from './presence.js';
import { PicEdit } from './pic.jsx';
import { FileSettings, StorageSettings } from './files.jsx';
import { VoiceSettings } from './call.jsx';
import { Connection } from './doctor.jsx';
import { VideoSettings } from './share.jsx';
import { BoardSettings } from './board.jsx';
import { helpers } from './transport.js';
import { now as relay, open } from './relay.js';
import { useRelay } from './relay.jsx';
import { chime } from './voice.js';
import { HowTo } from './howto.jsx';
import { News } from './news.jsx';
import { MyDevices } from './devices.jsx';
import { Reports } from './report.jsx';
import { PrivacyTop } from './privacy.jsx';
import { AppLock, TwoStep } from './security.jsx';

const PAGES = [['Profile'], ['General'], ['Privacy & Security'], ['My devices'], ['Voice', 'Voice and noise'], ['Video', 'Screen share and camera'], ['Soundboard'], ['Notifications'], ['Appearance'], ['Files'], ['Storage'], ['Connection'], ['What’s new'], ['How to'], ['Reports', 'Reports and rules'], ['About']];
const useApp = () => { const [s, setS] = useState(null); useEffect(() => { call('appSettings').then(setS); }, []); return [s, async (o) => setS(await call('setAppSettings', o))]; };
const Tog = ({ t, d, on, set, off }) => <label class="row tog"><div><strong>{t}</strong><p>{d}</p></div><input type="checkbox" role="switch" checked={on} disabled={off} onChange={(e) => set(e.target.checked)} /></label>;
const Row = ({ t, d, children }) => <div class="row"><div><strong>{t}</strong>{d && <p>{d}</p>}</div>{children}</div>;

export function Settings({ v, close, at }) {
  const [page, setPage, back] = useTrail(at ?? 'Profile'), top = useRef(), nav = useRef();
  useEffect(() => { top.current.scrollTop = 0; nav.current.querySelector('.on')?.scrollIntoView({ block: 'nearest' }); }, [page]);
  useEffect(() => { const k = (e) => e.key === 'Escape' && !document.querySelector('dialog[open]') && close(); addEventListener('keydown', k); return () => removeEventListener('keydown', k); }, []);
  return <section class="full" aria-label="Settings"><nav ref={nav}><h2>Settings</h2>{PAGES.map(([p]) => <button class={p === page ? 'on' : ''} aria-current={p === page ? 'page' : undefined} onClick={() => setPage(p)}>{p}</button>)}</nav>
    <div class="pg" ref={top}><Head title={PAGES.find((p) => p[0] === page)?.[1] ?? page} back={back} close={close} what="settings" />
      {{ Profile: () => <Profile v={v} />, 'My devices': () => <MyDevices v={v} />, General: () => <General v={v} />, Voice: () => <VoiceSettings />, Video: () => <VideoSettings />, Soundboard: () => <BoardSettings />, Notifications: () => <Notify v={v} />, Appearance: () => <Looks />, Files: () => <FileSettings />, Storage: () => <StorageSettings />, Connection: () => <Connection />, 'Privacy & Security': () => <Privacy v={v} files={() => setPage('Files')} />, 'What’s new': () => <News version={v.version} />, 'How to': () => <HowTo close={close} second={!!v.profile} />, Reports: () => <Reports />, About: () => <About v={v} reports={() => setPage('Reports')} /> }[page]()}</div></section>;
}

function Profile({ v }) {
  const [name, setName] = useState(v.me.name), [color, setColor] = useState(v.me.color), [status, setStatus] = useState(v.me.status), [saved, setSaved] = useState(false), [ask, setAsk] = useState(false), [last, setLast] = useState(0), dirty = name.trim() !== v.me.name || color !== v.me.color || status.trim() !== v.me.status;
  const [app, put] = useApp(); useEffect(() => { call('lastBackup').then(setLast); }, []);
  return <><div class="narrow"><PicEdit has={!!v.me.pic} round set={(pic) => call('setProfile', { name: v.me.name, color: v.me.color, pic })}><Avatar id={v.me.pub} color={v.me.color} s={88} /></PicEdit><Form button={dirty || !saved ? 'Save' : 'Saved'} go={async () => { await call('setProfile', { name, color, status }); setSaved(true); throw new Error(''); }}><Field label="Display name" value={name} maxlength={40} onInput={(e) => setName(e.target.value)} /><Field label="Status (optional)" value={status} maxlength={60} placeholder="Back at 8" onInput={(e) => setStatus(e.target.value)} /><div class="field"><span>{v.me.pic ? 'Color of your name' : 'Color and face'}</span><Pick value={color} set={setColor} pub={v.me.pub} /></div></Form></div>
    <Row t="How others see you" d="Do not disturb: no notifications and no message sound on your devices, unread numbers still count. Appear offline: others see you as offline, but writing a message or joining a call shows that you are there. Messages and calls work in all of them. People on an older Yapyard see Away and Do not disturb as online. The same on all your devices."><Seg label="How others see you" value={v.me.mode} options={MODES} set={(k) => call('setPresence', k)} /></Row>
    <Row t="Account backup" d={<>Nobody can reset your account. A backup file brings it back when your PC breaks, with your servers, messages and own sounds. Shared files and GIFs are not in it. To use Yapyard on a second PC, add it in My devices. {last ? `Last saved ${new Date(last).toLocaleDateString([], { day: 'numeric', month: 'long', year: 'numeric' })}.` : 'You have none yet.'}</>}><button class="btn" onClick={() => setAsk(true)}>Save backup</button></Row>
    {app && <Tog t="Find my account after a reinstall" d="Keeps a second copy of your account and chats on this PC, outside Yapyard’s own folder. Only your own user on this PC can open it. It does not help when the PC breaks or is lost: for that, save a backup." on={app.safe} set={(safe) => put({ safe })} />}
    {LINUX && <Row t="Account key protection" d={v.protectedKey ? 'Your desktop keyring protects the account key and automatic recovery copy. Local chats still need disk encryption.' : 'Your Linux user permissions protect this file. To use the desktop keyring as well, choose Save backup and enable key protection.'} />}
    {ask && <SaveBackup canProtect={LINUX && !v.protectedKey} close={() => setAsk(false)} done={() => setLast(Date.now())} />}</>;
}
function SaveBackup({ close, done, canProtect }) {
  const [protect, setProtect] = useState(false);
  const [a, setA] = useState(''), [b, setB] = useState(''), [ok, setOk] = useState('');
  return <Dialog title="Save a backup" onClose={close}>{ok ? <><p>Saved as <b>{ok}</b>.</p><p class="note">Keep a copy outside this PC, for example on a USB stick. To use it, open Yapyard on the new PC and choose <b>I have a backup</b>.</p><button class="btn pri" onClick={close}>Done</button></>
    : <Form button="Choose where to save" go={async () => { if (a.length < 8) throw new Error('Use a password with at least 8 characters.'); if (a !== b) throw new Error('The two passwords are different.'); const n = await call('saveBackup', a, protect); if (!n) throw new Error(''); setOk(n); done(); }}><p>Choose a password for the file. Whoever has both can read your chats and act as you. Nobody can reset it, so write it down.</p>
      {canProtect && <Tog t="Protect this account with my Linux keyring" d="Yapyard will verify this backup first. You may need the same desktop session to unlock your account. Gaming mode and older versions may be unable to open it. Keep the backup and password separately." on={protect} set={setProtect} />}
      <Field label="Password" type="password" value={a} autofocus onInput={(e) => setA(e.target.value)} /><Field label="Same password again" type="password" value={b} onInput={(e) => setB(e.target.value)} /></Form>}</Dialog>;
}
/** On the first screen, before there is an account. */
export function Restore({ close }) {
  const [file, setFile] = useState(''), [pw, setPw] = useState(''), [err, setErr] = useState('');
  const choose = async () => { try { const n = await call('openBackup'); if (n) setFile(n); setErr(''); } catch (e) { setErr(e.message); } };
  return <Dialog title="Use a backup" onClose={close}><p>Brings back your account, servers and messages. Yapyard then opens again by itself.</p><Row t={file || 'Backup file'} d={file ? '' : 'It ends in .yapyard-backup.'}><button class="btn" onClick={choose}>{file ? 'Other file' : 'Choose file'}</button></Row>{err && <p class="err" role="alert">{err}</p>}
    {file && <Form button="Bring it back" go={async () => { await call('restoreBackup', pw); await new Promise(() => {}); }}><Field label="Password of the backup" type="password" value={pw} autofocus onInput={(e) => setPw(e.target.value)} /></Form>}
    <p class="note">Is your other PC still working? Then you do not need a backup: it can show you a code in Settings, My devices.</p></Dialog>;
}

function Notify({ v }) {
  const [s, put] = useApp(); if (!s) return null;
  return <><Tog t="Show notifications" d="When a message arrives and Yapyard is not in front. Messages that come together become one." on={s.notify} set={(notify) => put({ notify })} />
    <Tog t="Show the message text" d="Off shows only who wrote and where." on={s.text} off={!s.notify} set={(text) => put({ text })} />
    <Tog t="Message sounds" d="Off means no message makes a sound, in servers and in private messages. Sounds in calls stay." on={s.sound} set={(sound) => put({ sound })} />
    <Tog t="Sound for private messages" d="Two soft notes when someone writes to you, also while Yapyard is open. Off means only the normal sound of a notification." on={s.ping && s.sound} off={!s.sound} set={(ping) => { put({ ping }); if (ping) chime(); }} />
    {v.dms.length > 0 && <><h3 class="gh"><span>Private messages</span></h3>{v.dms.map((x) => <Tog key={x.id} t={x.name} d={s.mute.includes(x.id) ? 'Muted. No notifications.' : 'Notifications are on.'} on={!s.mute.includes(x.id)} off={!s.notify} set={() => put({ quiet: x.id })} />)}</>}
    {v.servers.length > 0 && <><h3 class="gh"><span>Servers</span></h3>{v.servers.map((x) => <Tog key={x.id} t={x.name || 'Joining a server'} d={s.mute.includes(x.id) ? 'Muted. No notifications.' : 'Notifications are on.'} on={!s.mute.includes(x.id)} off={!s.notify} set={() => put({ quiet: x.id })} />)}</>}</>;
}
const UP = { auto: 'Yapyard looks when it starts and then every 24 hours, and downloads new versions by itself. You choose when to restart.', ask: 'Yapyard looks when it starts and then every 24 hours. You choose when to download.', off: 'Yapyard does not look for new versions. You can still check here.' };
/** The next step of an update: download, wait, restart. */
export function UpdateButton({ u }) {
  if (!u.can) return <button class="btn pri" onClick={() => call('updatePage')}>Open download page</button>;
  if (u.st === 'get') return <b role="status">Downloading, {Math.floor(u.part * 100)}%</b>;
  return u.st === 'ready' ? <button class="btn pri" onClick={() => call('installUpdate')}>Restart and update</button> : <button class="btn pri" onClick={() => call('getUpdate')}>{u.st === 'bad' ? 'Try again' : 'Download'}</button>;
}
function General({ v }) {
  const [s, put] = useApp(); if (!s) return null;
  return <>{SHOP ? <Row t="Start with Windows" d="Windows keeps this switch for apps from the Microsoft Store. Open the list and turn on Yapyard there."><button class="btn" onClick={() => call('windowsPage', 'start')}>Open the list</button></Row> : <Tog t={LINUX ? 'Start with my PC' : 'Start with Windows'} d={s.canBoot ? 'Yapyard opens by itself when you sign in to this PC.' : 'Only works in the installed app.'} on={s.boot} off={!s.canBoot} set={(boot) => put({ boot })} />}
    <Tog t="Start quietly" d={s.tray ? 'When it starts by itself, it waits next to the clock and opens no window.' : 'Needs “Keep running when I close the window”.'} on={s.quietly && s.tray} off={(!s.boot && !SHOP) || !s.tray} set={(quietly) => put({ quietly })} />
    <Tog t="Keep running when I close the window" d="Yapyard stays next to the clock, so messages and friends still reach you. Right-click its icon to quit." on={s.tray} set={(tray) => put({ tray })} />
    {SHOP ? <Row t={`Yapyard ${v.version}`} d="From the Microsoft Store, which also brings new versions by itself."><button class="btn" onClick={() => call('windowsPage', 'store')}>Look for updates</button></Row> : <><Row t="Updates" d={UP[s.updates]}><Seg label="Updates" value={s.updates} options={[['auto', 'By itself'], ['ask', 'Ask me'], ['off', 'Off']]} set={(updates) => put({ updates })} /></Row>
    <Row t={`Yapyard ${v.version}`} d={{ look: 'Looking for a new version…', none: 'You have the newest version.', err: v.update.err, idle: 'New versions come from our page on GitHub.' }[v.update.st] ?? `Version ${v.update.version} is available.`}>{['idle', 'none', 'err', 'look'].includes(v.update.st) ? <button class="btn" disabled={v.update.st === 'look'} onClick={() => call('checkUpdate')}>{v.update.st === 'err' ? 'Try again' : 'Check now'}</button> : <UpdateButton u={v.update} />}{(v.update.st === 'err' || (v.update.st === 'bad' && v.update.can)) && <button class="btn" onClick={() => call('updatePage')}>Download page</button>}</Row></>}
    <Tog t="Hardware acceleration" d={`Uses the graphics card to draw the window and for video. Turn it off only if you see flickering or a black window. Off needs more processor power.${s.gpu && s.gpuNow && !s.gpuWorks ? ' It is on, but the graphics card cannot be used right now.' : ''}`} on={s.gpu} set={(gpu) => put({ gpu })} />
    {s.gpu !== s.gpuNow && <Row t="Restart needed" d="This change works after Yapyard opens again. If you are in a call, Yapyard puts you back in it."><button class="btn pri" onClick={() => call('restart')}>Restart now</button></Row>}</>;
}
function Looks() {
  const [s, put] = useApp(); if (!s) return null;
  return <><Row t="Size of everything" d="Text, buttons and pictures."><Seg label="Size of everything" value={s.zoom} options={[[0.9, '90%'], [1, '100%'], [1.1, '110%'], [1.25, '125%']]} set={(zoom) => put({ zoom })} /></Row>
    <Row t="Messages" d="Compact fits more on the screen and leaves out the avatars."><Seg label="Messages" value={s.compact} options={[[false, 'Comfortable'], [true, 'Compact']]} set={(compact) => put({ compact })} /></Row></>;
}
function Privacy({ v, files }) {
  useRelay();
  const [h, setH] = useState(helpers()), [f, setF] = useState(null);
  useEffect(() => { call('fileSettings').then(setF); const t = setInterval(() => setH(helpers()), 1500); return () => clearInterval(t); }, []);
  const [prefs, put] = useApp();
  return <><PrivacyTop v={v} />
    {prefs && <Tog t={LINUX ? 'Hide notification details' : 'Screen privacy'} d={LINUX ? 'Hide names, channels and message text in desktop notifications. Share a single window to keep chats out of view.' : 'Hide names and messages in notifications and ask Windows to exclude Yapyard from screen captures. Some capture tools may still show the window.'} on={prefs.privateScreen} set={(privateScreen) => put({ privateScreen })} />}
    <h3 class="sub">Your account</h3><TwoStep v={v} /><AppLock /><h3 class="sub">Your data</h3><Row t="Usage tracking" d="There is none. This app never reports what you do."><b>None</b></Row>
    <Row t="Your messages" d="They go from PC to PC, encrypted all the way. Everyone in a server keeps a copy of what they may read. No company stores them. Private messages are only on your PCs and on those of the person you write with." />
    <Tog t="Private messages from everyone" d="Anyone you share a server with can write to you. When off, only people you already have a private chat with can." on={v.dm.allow} set={(on) => call('allowDm', on)} />
    {v.dm.blocked.map((p) => <Row key={p.pub} t={`${p.name} is blocked`} d="Their private messages do not reach you."><button class="btn" onClick={() => call('blockPerson', p.pub, false)}>Unblock</button></Row>)}
    <Row t="Who else sees your IP address" d="Whoever you connect to directly can find it out: in Hidden from strangers only your friends, in Direct everyone in your servers. The public helpers below, and websites when your PC loads a link preview or GIF, see it too. Yapyard itself never shows an IP address." />
    <Row t="Public helpers" d="They only help your PC and your friends’ PCs find each other, together with address servers of Cloudflare and Google. They see your IP address, but never your chats."><b>{h.all ? `${h.open} of ${h.all} answering` : 'Not needed yet'}</b></Row>
    <Row t="Online GIFs" d="On by default. Searches go through our own small server, so KLIPY gets only the words. KLIPY gets your IP address when GIFs load. You can turn it off."><button class="btn" onClick={files}>{f?.online ? 'On' : 'Off'}</button></Row>
    <Row t="Link previews" d="On by default. When you write a link, your PC reads that page, so the website gets your IP address. Friends who read your message do not contact it. Playing a video in the chat connects you to YouTube."><button class="btn" onClick={files}>{f?.links ? 'On' : 'Off'}</button></Row>
    {!SHOP && <Row t="Updates" d="To find new versions, Yapyard asks GitHub when it starts and then every 24 hours. GitHub gets your IP address, and nothing about you or your chats. You can turn it off in General." />}
    <Row t="Chats locked on this PC" d={v.chatsLocked ? `On. Your chats are saved encrypted, with a key that ${LINUX ? 'your desktop keyring' : 'Windows'} keeps for your user. A copy of the file alone shows nothing readable. What is locked: messages, names, server settings, file names and private chats. What is not: which server a row belongs to, times and sizes, and files you received, which stay in their own folder. The lock does not help when someone uses your device while you are signed in to it, or against malware running as you. Backups have their own password.` : LINUX ? `Off. Turn on keyring protection under Profile, Save backup, and your chats are locked the next time Yapyard opens. Until then, your Linux user permissions protect them. What is locked: messages, names, server settings, file names and private chats. What is not: which server a row belongs to, times and sizes, and files you received, which stay in their own folder. The lock does not help when someone uses your device while you are signed in to it, or against malware running as you. Backups have their own password.` : `Off: Windows could not keep a key now. Yapyard tries again when it opens.`} />
    <Row t="Your data" d={'Your account key and own sounds, and all chats, are in one folder on this PC. ' + (LINUX ? 'Only your own user can read it.' : 'The key is encrypted for your Windows user.')}><button class="btn" onClick={() => call('showData')}>Open folder</button></Row></>;
}
function About({ v, reports }) {
  return <><Row t={`Yapyard ${v.version}`} d="Free and open source, by TidySweep Software."><button class="btn" onClick={() => call('open', 'https://github.com/tidysweepsoftware-lgtm/yapyard')}>Source code</button></Row>
    <Row t="Something wrong?" d="Tell TidySweep Software about a problem, or about something that breaks the community rules."><button class="btn" onClick={reports}>Reports and rules</button></Row>
    {!v.profile && <Row t="Try it alone" d="Opens a second copy with its own account, so you can chat with yourself. Invite it like a friend."><button class="btn" onClick={() => call('secondCopy')}>Open second copy</button></Row>}
    <Row t="Made with" d="DPDFNet and FastEnhancer for noise canceling, Electron, Trystero, Preact, ONNX Runtime and Koffi."><button class="btn" onClick={() => call('showLicenses')}>Show licenses</button></Row></>;
}
