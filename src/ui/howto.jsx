// The start page without a server, and the How to page with "Show me".
import { Icon } from './base.jsx';
import { askIntro } from './intro.jsx';
import { guide } from './guide.js';

/* ---- where things are ---- */
const one = (s) => document.querySelector(s), find = (s, re) => [...document.querySelectorAll(s)].find((b) => re.test(b.ariaLabel ?? b.textContent.trim()));
const set = (page, x) => [{ at: () => find('.me .ib', /^Settings$/), x: 'Open the settings.' }, { at: () => find('.full nav button', new RegExp(`^${page}$`)), x }];
// Without an open server, the way starts at the list of servers.
const server = { at: () => one('.shead button.sname') ? null : one('.srv:not(.home,.add,.help,.pm)') ?? one('.srv.add'), get x() { return one('.srv:not(.home,.add,.help,.pm)') ? 'Open your server.' : 'First you need a server. Press the plus.'; } };
const inCall = [server, { at: () => one('.ch[data-kind=voice]>button:not(:disabled)'), x: 'Click a voice channel to join the call.' }, { at: () => one('.vcard.call>button'), x: 'Go back to your call.' }];
const add = { at: () => one('.srv.add'), x: 'Press the plus.' };

export const WAYS = {
  invite: [server, { at: () => find('.shead .ib', /^Invite people$/), x: 'Press the little person with the plus.' }, { at: () => find('dialog .btn', /^(Copy invitation|Copied)$/), x: 'Copy the invitation and send it to your friend. Keep Yapyard open until they are in.' }],
  join: [add, { at: () => find('dialog .seg button', /^Join with a link$/), x: 'Choose this.' }, { at: () => find('dialog .btn', /^Join server$/), x: 'Paste the invitation above, then press this.' }],
  discord: [add, { at: () => find('dialog .seg button', /^From Discord$/), x: 'Choose this.' }, { at: () => find('dialog .btn', /^Show channels$/), x: 'Paste the template link above, then press this.' }],
  alone: [...set('About', 'Choose About.'), { at: () => find('.pg .btn', /^Open second copy$/), x: 'This opens a second Yapyard. Give it another name and invite it like a friend.' }],
  call: [...inCall.slice(0, 2), { at: () => find('.ctrls .ib', /^(Mute|Unmute)$/), x: 'You are in the call. This turns your microphone off and on.' }],
  mic: [...set('Voice', 'Choose Voice.'), { at: () => find('.pg .btn', /^Test my mic$|^Stop the test$/), x: 'Press this and speak. You hear yourself the way friends hear you.' }],
  ptt: [...set('Voice', 'Choose Voice.'), { at: () => find('.pg .tog', /^Push to talk/), x: 'Turn this on. A new row below lets you choose the key.' }],
  share: [...inCall, { at: () => find('.ctrls .ib', /^Share your screen$/), x: 'Press the screen.' }, { at: () => find('dialog .btn', /^Start sharing$/), x: 'Choose a screen or a window above, then press this.' }],
  files: [server, { at: () => one('.ch[data-kind=text]>button'), x: 'Open a text channel.' }, { at: () => find('.comp .ib', /^Add files$/), x: 'Press the paper clip. GIFs and emoji are on the right.' }],
  sounds: [...inCall, { at: () => find('.ctrls .ib', /^Soundboard$/), x: 'Press this and choose a sound. Everyone in the call hears it.' }],
  channel: [server, { at: () => find('.chans h3 .ib', /^Create channel$/), x: 'Press the plus beside “Text channels” or “Voice channels”.' }, { at: () => find('dialog .btn', /^Create channel$/), x: 'Give it a name and choose who can see it. Then press this.' }],
  roles: [server, { at: () => one('.shead button.sname'), x: 'Click the name of your server.' }, { at: () => find('.shead .menu button', /^Roles$/), x: 'Here you choose what each role may do.' }],
  write: [{ at: () => one('.srv.home'), x: 'Open your private messages.' }, { at: () => find('.shead .ib', /^New message$/), x: 'Press the plus and choose a person.' }],
  pc: [...set('My devices', 'Choose My devices.'), { at: () => find('.pg .btn', /^(Add a PC|Show the code)$/), x: 'Press this. It shows a code and tells you what to do on the other PC.' }],
  backup: [...set('Profile', 'Choose Profile.'), { at: () => find('.pg .btn', /^Save backup$/), x: 'Press this, choose a password, and keep the file outside this PC.' }],
  check: [...set('Connection', 'Choose Connection.'), { at: () => find('.conn>.btn', /^(Check again|Checking)$/), x: 'Yapyard says above what is in the way. Press this to look again.' }],
  boot: [...set('General', 'Choose General.'), { at: () => find('.pg .tog', /^Start with (Windows|my PC)/), x: 'Turn this on.' }],
};

/* ---- the How to page ---- */
const TOPICS = [
  ['Start', [
    ['invite', 'Invite a friend', 'Copy the invitation and send it, for example by phone. It tells your friend where to get Yapyard and how to join. Keep Yapyard open until they are in.'],
    ['join', 'Join a friend’s server', 'Copy the whole invitation you got, press the plus on the left, choose “Join with a link” and paste it. Somebody from that server must be online.'],
    ['discord', 'Bring your server from Discord', 'Yapyard copies the channels and roles of a server you manage. Members do not come along, so invite them afterwards.'],
    ['alone', 'Try it without a friend', 'Open a second copy on this PC and chat with yourself.'],
  ]],
  ['Talk', [
    ['call', 'Start a call', 'Click a voice channel. You are in the call at once, and friends join the same way. Up to 20 people fit in one call.'],
    ['mic', 'Check your microphone', 'Hear yourself the way friends hear you. You also choose the microphone and the speakers there.'],
    ['', 'Take out background noise', 'It is on from the start. The button with the sound wave in the call turns it off and on.'],
    ['', 'Make one friend louder or quieter', 'Click their picture in the call and move the slider. It changes only what you hear.'],
    ['ptt', 'Talk only while you hold a key', 'This is called push to talk. ' + (window.host?.linux ? 'On Linux the key works while the Yapyard window is in front.' : 'The key also works while you are in a game.')],
  ]],
  ['Show', [
    ['share', 'Share your screen or a game', 'Join a call and press the screen button. Choose the whole screen or one window, up to 1440p at 60 fps.'],
    ['', 'Watch a friend’s stream', 'When a friend shares, press “Watch stream” in the call. A double click on the picture fills your screen.'],
    ['files', 'Send pictures, files and GIFs', 'Drag them into the chat, paste a picture, or press the paper clip.'],
    ['sounds', 'Play sounds in a call', 'Open the soundboard in the call. You can add sounds of your own.'],
  ]],
  ['Your server', [
    ['channel', 'Add a channel, also a private one', 'Press the plus beside the channels. With “Only some” you choose who can see it.'],
    ['roles', 'Let a friend help you', 'Click their name in the list on the right and tick Moderator. What a moderator may do is under Roles.'],
    ['write', 'Write to one person', 'Right-click their name and choose “Send message”. Only you two can read it.'],
  ]],
  ['Keep it safe', [
    ['pc', 'Use Yapyard on a second PC, or move to a new one', 'Your PC shows a code that works once and for 24 hours. Type it on the other PC, and your servers, private chats and messages are there too. Both stay the same from then on.'],
    ['backup', 'Be ready for a broken PC', 'Nobody can reset your account. Save a backup file and keep it outside this PC. To use it, choose “I have a backup” on the first screen, before you type a name.'],
    ['boot', 'Be there for your friends', 'Friends reach you only while Yapyard runs. It can start together with your PC and wait beside the clock.'],
    ['check', 'A friend cannot connect', 'Both of you need Yapyard open. If it still does not work, Yapyard looks for the cause and often repairs it by itself.'],
  ]],
];
const KNOW = ['There is no company server that keeps your messages. They arrive when you and a friend who has them are online together.', 'Yapyard runs on Windows and Linux. There is no app for phones.', 'Your PCs connect directly. Yapyard shows nobody your IP address, but a person with special network tools could find it. Join only servers of people you trust.', 'If the host leaves a server for good, nobody else can take that place.'];
export function HowTo({ close, second }) {
  return <div class="howto"><div class="row"><div><strong>What Yapyard can do</strong><p>The quick intro, in five pictures.</p></div><button class="btn" onClick={() => { close(); askIntro(); }}>Show the intro</button></div><p>Short answers. “Show me” points at the real buttons, one after the other.</p>
    {TOPICS.map(([g, l]) => <section key={g}><h2>{g}</h2>{l.filter(([way]) => !(second && way === 'alone')).map(([way, t, d]) => <div class="row" key={t}><div><strong>{t}</strong><p>{d}</p></div>{way && <button class="btn" aria-label={`Show me: ${t}`} onClick={() => { close(); guide(WAYS[way]); }}>Show me</button>}</div>)}</section>)}
    <section><h2>Good to know</h2><ul>{KNOW.map((x) => <li key={x}>{x}</li>)}</ul></section></div>;
}

/* ---- no server yet ---- */
export function StartPage({ name, open, help, other }) {
  const Big = ({ icon, t, d, tab }) => <button class="big" onClick={() => open(tab)}><Icon n={icon} s={26} /><span><strong>{t}</strong><small>{d}</small></span></button>;
  return <main class="main mid"><div class="starts"><h1>Hello {name}, how do you want to start?</h1>
    <Big icon="invite" t="I have an invitation" d="A friend sent you a link. Paste it and you are in." tab="join" />
    <Big icon="add" t="Make a place for my friends" d="You get a private server with a chat and a voice channel. Then you invite them." tab="new" />
    <Big icon="get" t="Bring my server from Discord" d="Copies its channels and roles. Your friends join with one link." tab="discord" />
    <button class="big" onClick={other}><Icon n="pc" s={26} /><span><strong>I use Yapyard on another PC</strong><small>Type a code from your other PC, and your servers and chats are here too.</small></span></button>
    <div class="lnks"><button class="lnk" onClick={help}>How does Yapyard work?</button></div></div></main>;
}
