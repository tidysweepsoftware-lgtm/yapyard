// What every version brought, newest first. The page What's new shows this list, and release.mjs makes the notes for GitHub from its first entry.
// Write the entry of a version before building it: a test stops a version that has none. Old entries stay for good.
// An entry: v version, d day, t one line for the folded list, note (optional) and the three lists. A line is text, with **bold** as in the chat.
// { x, web: true } is a line that is not true in the version from the Microsoft Store; { x, store: true } one only for it.
export const KINDS = [['new', 'New'], ['better', 'Better'], ['fixed', 'Fixed']];
export const NEWS = [
  { v: '1.0.22', d: '2026-12-21', t: 'Streams between friends work again',
    fixed: ['Between friends on 1.0.20 or 1.0.21, a shared screen or camera stayed black. Voices were not affected.', 'In Privacy & Security, a friend’s profile picture was stretched across the row.'] },
  { v: '1.0.21', d: '2026-12-21', t: 'Friends: one click instead of many trust requests',
    new: ['**Friends:** trust is now a friends list. Send a friend request with **Add friend** on a name or a profile. When it is accepted, you connect directly, also in Hidden from strangers.', '**Add everyone as friends** in a server’s menu sends a friend request to every member at once.', '**Accept all:** when several friend requests wait, one click accepts them all.', 'A **Friends** page at the top of your private messages shows requests, friends and the requests you sent.'],
    better: ['People who join a server with your invite become your friends: in Hidden from strangers when you let them in, in Direct right away.', 'This also counts for everyone who joined with your invite before: after the update you become friends by themselves, once. A friend you remove stays removed.'],
    fixed: [{ x: 'The icon of the Microsoft Store version looked wrong on the taskbar, the desktop and in Start.', store: true }] },
  { v: '1.0.20', d: '2026-12-21', t: 'Privacy & Security: hidden from strangers, 2FA, app lock, encrypted chats',
    new: ['**Privacy & Security** in Settings: choose how Yapyard connects you. **Hidden from strangers** (recommended) connects you directly only to friends you trust; Direct works as before. Every option is explained there.', '**2FA:** adding a new device can also need the 6-digit code from Google Authenticator, with backup codes.', '**App lock:** a PIN for this device. While locked, notifications show no names or text.', '**Your chats are saved encrypted** on this device, with a key that Windows keeps for your user.', '**Disappearing messages:** a timer per chat (1 hour, 1 day or 7 days), counted from when a message is sent.', '**Appear offline:** click your name at the bottom left. Messages and calls still work.', '**Verify identity** in a member’s profile, and trust requests that need a yes from both people.'],
    better: ['Clicking **Sharing** next to a name opens that stream, and joins the call first if you are not in it.', 'Photos you send lose their hidden details (like where they were taken). Risky file types are not downloaded by themselves.', 'The first start explains your security choices, and recommends a VPN.', 'Flood protection: a device that sends far more than normal is ignored for 10 minutes.'],
    fixed: ['After someone left a server, their name and picture stayed in the member list.'] },
  { v: '1.0.19', d: '2026-12-20', t: 'What’s new, and tidier windows',
    new: ['**What’s new:** this page lists what every version brought. It opens with the megaphone at the bottom left, or in Settings. A blue dot on the megaphone means that a new version came since you last looked.'],
    better: ['We looked at every page, window and menu in many sizes, from a small window with 125% text to a large screen, and tidied what did not fit.'],
    fixed: ['In the window “You are sharing”, the buttons stuck to the bottom edge, and the previews were cut off.', 'In a small window, the buttons of a call did not fit, names on the soundboard were cut, and the start page slid over the title bar.', 'Long names of windows are shortened with dots, and a long name of a friend no longer makes the message box tall.', 'A new private chat said “Nobody else is online” although your friend was.', 'The number on the taskbar icon is set again when you minimize Yapyard, so an old number does not stay there.'] },
  { v: '1.0.18', d: '2026-12-20', t: 'Community rules, terms, and Yapyard for Linux',
    new: ['**Yapyard runs on Linux too,** and talks to Yapyard on Windows.', '**Stronger community rules:** twelve rules with examples of what is not allowed, what the host of a server has to do, and what happens when someone breaks them.', '**Terms of use:** who may use Yapyard, who is responsible for what, and what we can and cannot do.', '**One question before the start:** everybody confirms their age and agrees to the rules and terms once on each PC. Yapyard connects to nobody before that.', '**More reasons in a report,** with a reminder to call the police first when someone may be in danger.'] },
  { v: '1.0.17', d: '2026-12-20', t: 'Reports by email',
    new: ['**Report a problem** in Settings, Reports. You write what happened, read the whole report, and send it as your own email. Yapyard keeps no logs and sends nothing by itself.', '**Report a message, a person or a server** with a right click, when something breaks the community rules. The other person is not told.', '**Community rules** in Settings, Reports.'] },
  { v: '1.0.16', d: '2026-12-20', t: 'Your account survives a reinstall',
    new: ['**Your account survives a reinstall.** Yapyard keeps a second, locked copy of your account and chats on your PC. If you remove Yapyard and install it again, it says “Welcome back” and brings everything back. You can turn it off in Settings, Profile.', '**Kick from call** and **Remove from server** are in the menu when you right-click a person, for the host and for roles that may do it. Somebody who was kicked from a call can join again.'],
    better: [{ x: 'The uninstaller asks whether to keep your account on the PC.', web: true }, { x: 'When an update cannot be downloaded, Yapyard tries again by itself and shows a button for the download page.', web: true }] },
  { v: '1.0.15', d: '2026-12-20', t: 'Right-click menus work again',
    fixed: ['The mouse could not press anything in the right-click menus, for example “Leave server”. This came with 1.0.14.'] },
  { v: '1.0.14', d: '2026-12-20', t: 'One account on several PCs',
    new: ['**One account on several PCs.** Open Settings, My devices, and press “Add a PC”. It shows a code that works once and for 24 hours. Type it on the other PC, and your servers, private chats and messages are there too. After that, both stay the same by themselves whenever they are on together.', '**A quick intro** for new people, and a **How to** page: the question mark at the bottom left, or F1. “Show me” points at the real buttons.', '**Small explanations** when you hold the mouse over a button.'],
    better: ['Invitations are a whole message now: where to get Yapyard, how to join, and the link.', 'A clearer start when you have no server yet.'] },
  { v: '1.0.13', d: '2026-12-20', t: 'Soundboard beside the call',
    new: [{ x: '14 new standard sounds for the soundboard. They replace the eight from before.', web: true }, 'The soundboard has a button beside the call at the bottom left, so you can use it from any channel.'],
    better: ['The call timer stays visible next to long channel names.'] },
  { v: '1.0.12', d: '2026-12-19', t: 'Streams and cameras through a friend',
    new: ['Shared screens with their sound, cameras and soundboard sounds now reach people whose networks refuse a direct connection. They go through a friend in the same call, at up to 720p.', 'The friend in the middle passes on up to three pictures. You can turn this off in Settings, Screen share and camera.'],
    better: [{ x: 'Updates try again by themselves, go on where a download stopped, and say what went wrong.', web: true }] },
  { v: '1.0.11', d: '2026-12-19', t: 'Silent voices fixed, calls for 20',
    new: ['Up to 20 people in one voice channel. Before, it was 10.', '**Bring one week to three months of messages from Discord,** with your own bot. Links get their previews.', 'Paid streaming services like Netflix, Prime Video, Disney+ and Crunchyroll are black and silent for viewers when you share your screen on Windows. YouTube, Twitch, Bilibili and other free sites can be shared.'],
    fixed: ['Voices that stayed silent: two people were in the same call and connected, but could not hear each other.', 'People missing from a call: when two networks refuse a direct connection, both now see each other, and their voices go through a friend in the same call.'],
    note: 'This version also holds everything made for 1.0.9 and 1.0.10, which were never released.' },
  { v: '1.0.8', d: '2026-12-19', t: 'Call timer',
    new: ['A timer shows how long a call has been going. It starts when the second person joins and is the same for everyone.'],
    better: ['GIF searches go through our own small server, so the app no longer holds a key. KLIPY gets only the words you search for. GIF pictures still load from KLIPY.'] },
  { v: '1.0.7', d: '2026-12-19', t: 'YouTube in the chat, streams that repair themselves',
    new: ['**YouTube videos play in the chat.** YouTube is only contacted once you press play.', '**Change what you share without stopping.** Click the share button again, pick another window or screen and press “Switch to this”. Your friends keep watching.', '**A soft sound for private messages,** and one switch in Settings, Notifications that turns off the sound of every message.', { x: '**Back in your call after an update:** when you restart for an update during a call, Yapyard joins it again by itself.', web: true }],
    better: ['**A frozen stream repairs itself,** usually within about ten seconds.', 'Messages in the chat you are looking at no longer raise the number of unread messages.', 'Old notifications go away once you have read the message.', 'The eye on your stream also counts friends who still have an older version.'],
    fixed: ['The red number on the taskbar sometimes stayed after everything was read.'] },
  { v: '1.0.6', d: '2026-12-19', t: 'Private messages, and you choose which streams to watch',
    new: ['**Private messages.** Right-click a person and choose “Send message”. Only the two of you can read it. There is no server in between: a message arrives when you are both online.', 'You can close a chat, mute it, or block someone’s private messages.', '**Watch stream:** streams no longer start by themselves. Nothing is sent to people who do not watch.', 'An eye on every stream shows how many people watch it. Point at it to see who.', 'Several people can stream at once, and you can watch them side by side.', 'Right-click a stream to turn its sound off or change its volume, also in full screen.'],
    better: ['Text boxes, microphone meters and the storage bar have a normal width on large screens.'] },
  { v: '1.0.5', d: '2026-12-19', t: 'Settings use the whole window',
    better: ['Settings and Roles use the whole window, with equal margins on both sides.', 'A Back button takes you to the settings page you were on before. The X and Esc close the whole menu.'],
    fixed: ['In small windows, the search box and wide button rows stuck out on the right.'] },
  { v: '1.0.4', d: '2026-12-19', t: 'Link previews, mentions and faster chats',
    new: [{ x: '**Updates from inside the app.** Every update carries our signature, and the app refuses anything else.', web: true }, '**Link previews:** a link shows its title and picture. Only the sender’s PC reads the page.', '**Mentions:** type @ and pick a person, or @everyone.', '**Favorite GIFs:** the star on any GIF puts it in My GIFs.', '**Storage page in Settings:** see what Yapyard uses, remove old files, and choose how much space files may take.', '**Hardware acceleration switch** in Settings, General.'],
    better: ['**Much faster in long chats:** typing and new messages no longer slow down when many messages are loaded.'],
    fixed: ['Files you removed to free space came back after a restart.'] },
  { v: '1.0.3', d: '2026-12-19', t: 'GIF search for everyone',
    new: ['GIF search works at once for everyone, with nothing to set up. The GIFs come from KLIPY, which gets your IP address when a GIF loads. You can turn online GIFs off in Settings, Files.', 'GIFs that friends send show by themselves.'] },
  { v: '1.0.2', d: '2026-12-19', t: 'No IP address on any screen',
    better: ['The soundboard volume shows its percentage.', 'No screen shows an IP address any more. PCs still connect directly, so only join servers of people you trust.'] },
  { v: '1.0.1', d: '2026-12-19', t: 'The first release',
    new: ['Text channels, voice channels, cameras, and screen sharing up to 1440p at 60 fps.', 'Files, GIFs, a soundboard, editing, text styles and colors.', 'Roles, private channels, profile and server pictures, and volume for everything you hear.', 'A connection check that fixes common problems by itself, account backup, and the import of a Discord layout.'] },
];
/** The list as this version shows it. `shop`: the version from the Microsoft Store. */
export const newsFor = (shop) => NEWS.map((e) => ({ ...e, ...Object.fromEntries(KINDS.map(([k]) => [k, (e[k] ?? []).filter((x) => !(shop && x.web) && !(!shop && x.store)).map((x) => x.x ?? x)])) })).filter((e) => KINDS.some(([k]) => e[k].length));
/** The notes of one version for its GitHub page. */
export function notesFor(v) {
  const e = newsFor(false).find((x) => x.v === v); if (!e) return null;
  return [...KINDS.filter(([k]) => e[k].length).map(([k, t]) => `**${t}**\n${e[k].map((x) => '- ' + x).join('\n')}`), e.note, 'Yapyard finds this update by itself, or download `Yapyard-Setup.exe` below. To update by hand, run the new setup over the old version.'].filter(Boolean).join('\n\n') + '\n';
}
