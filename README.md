<div align="center">

<img src="docs/icon.png" alt="Yapyard icon: two speech bubbles that say YAP" width="120">

# Yapyard

<a href="https://apps.microsoft.com/detail/9NB8XP0HVWM3"><img src="docs/get-store.svg" alt="Get it from Microsoft Store" width="290"></a> <a href="https://github.com/tidysweepsoftware-lgtm/yapyard/releases/latest/download/Yapyard-x86_64.AppImage"><img src="docs/download-linux.svg" alt="Download for Linux" width="290"></a> <a href="https://github.com/tidysweepsoftware-lgtm/yapyard/releases/latest/download/Yapyard-Android.apk"><img src="docs/download-android.svg" alt="Download for Android" width="290"></a>

**A free, open-source chat app for you and your friends. Your PCs connect directly, without a company in the middle.**

For Windows 10 and 11, Linux and Android · Free · No email or password · No ads, no tracking

[Website](https://tidysweepsoftware.com/apps/yapyard) &nbsp;·&nbsp; [All versions](https://github.com/tidysweepsoftware-lgtm/yapyard/releases)

<img src="docs/in-use.jpg" alt="Yapyard in use: a voice call with four people and two shared screens side by side" width="900">

</div>

## Install

### Windows

1. Press **Get it from Microsoft** above, then **Get** or **Install** in the Microsoft Store. The Store keeps Yapyard up to date.
2. On the first call, Windows may ask about the firewall. Choose **Allow**, so your friends can reach your PC.

Already using the setup from this page? It keeps updating itself. To move to the Store version, save a backup first (Settings, Profile, Save backup) and choose **I have a backup** on its first start, or add it as a new device with the code from Settings, My devices. `Yapyard-Setup.exe` stays in every release for people who need it.

### Linux

1. Press **Download for Linux** above and put the AppImage into a folder of your own. Keep the file, it is the app.
2. Right-click it, open its properties and allow it to run as a program. Or type `chmod +x Yapyard-x86_64.AppImage`.
3. Open it. After the first start it is in your app menu too, and it updates itself.

There are packages as well: [.deb](https://github.com/tidysweepsoftware-lgtm/yapyard/releases/latest/download/Yapyard-amd64.deb) for Ubuntu, Debian and Mint, and [.rpm](https://github.com/tidysweepsoftware-lgtm/yapyard/releases/latest/download/Yapyard-x86_64.rpm) for Fedora and openSUSE. They do not update themselves; Yapyard tells you about a new version.

The Linux version is new. It was used for real calls and screen sharing on Bazzite; other distributions are not tested yet. What is different:

- Your desktop asks which screen or window to share. Computer sound needs PipeWire, which most current distributions have.
- Push to talk works while the Yapyard window is in front, not inside a game.
- Streaming services are not made black for viewers. They must not be shared.

### Android

1. On your phone, press **Download for Android** above and open the file.
2. Android asks once to allow installing apps from your browser. Allow it, then press **Install**.
3. New to Yapyard: choose a name. Already on Yapyard on a PC: press **I use Yapyard on a PC** and type the code from the PC (Settings, My devices, Add a PC).

For Android 8 or newer, phones, tablets, Fold and Flip phones. Yapyard tells you when a new version is here; it installs over the old one and keeps your chats. It is not in Google Play yet.

The Android app is new (version 0.9). It has chat, private messages, calls, watching shared screens, the soundboard and roles. What is different:

- Messages arrive while Yapyard is open, and calls go on with the screen off. There are no push notifications, to save battery.
- The phone cannot share its own screen or camera yet, and cannot import from Discord.

## What it does

- **Text channels** with emoji, reactions, pins, search, pictures, files and GIFs. Edit your messages, and use bold, code blocks, spoilers and ANSI colors.
- **Private messages** between two people who share a server. Only they can read them, and they arrive when both are online.
- **Voice channels** for up to twenty people, with DPDFNet or FastEnhancer noise canceling on your own PC, push to talk, and a volume for yourself, each person and each shared screen.
- **Screen sharing** at 720p, 1080p or 1440p, 30 or 60 fps, with computer sound. Everyone chooses which streams to watch, also several at once. Cameras too. On Windows, paid streaming services like Netflix are black for viewers.
- **Roles, permissions and private channels.** Private text and voice channels are for the roles and people you choose.
- **Your own look:** a profile picture, a status and a picture for each server.
- **Soundboard** with 14 sounds, and room for your own. Add several files at once.
- **Several PCs, one account:** your PC shows a code that works once and for 24 hours. Type it on the other PC, and your servers,
  private chats, messages and what you have read stay the same on both. They sync directly, whenever both are on.
- **Reports and community rules:** report a message, a person, a server or a problem. You read the whole report first and send it as your own email. Yapyard keeps no logs. Everybody agrees to the [community rules](https://tidysweepsoftware.com/rules/yapyard) and the [terms of use](https://tidysweepsoftware.com/terms/yapyard) before the first start.
- **What’s new:** a page in the app that lists what every version brought.
- **Import from Discord:** channels, categories, roles and permissions from a server template link, and up to three months of messages with your own bot.

## Privacy & Security

Since 1.0.20, Yapyard has its own Privacy & Security page in Settings, and every option on it is explained in plain words.

- **Hidden from strangers** (the default): only your friends connect to you directly, so people you don't know in a server never learn your IP address. Their messages still reach you through your friends. You choose on the first start, before anything connects; **Direct** connects everyone, as before. We also recommend a VPN.
- **Friends:** add a friend from their name or profile; once they accept, you connect directly. **Add everyone as friends** asks a whole server at once, **Accept all** answers many requests in one click, and people who join with your invite become your friends.
- **Verify identity:** compare ten groups of digits with a friend to be sure it is really them.
- **2FA:** adding a new device to your account can also need the 6-digit code from Google Authenticator or a similar app, with backup codes.
- **App lock:** a PIN for this device. While it is locked, notifications show no names or text.
- **Chats encrypted on your device:** messages, names, server settings and file names are saved encrypted (AES-256-GCM), with a key that Windows, your Linux keyring (when turned on) or Android Keystore keeps for you. A copy of the database alone shows nothing readable.
- **Disappearing messages:** a timer per chat, 1 hour, 1 day or 7 days after sending. Text and files are erased on every device.
- **Away, Do not disturb or Appear offline:** click your name at the bottom left. Do not disturb stops notifications and sounds of messages; when you appear offline, you still get messages and calls.
- **Safer files and screens:** photos lose hidden details such as location before sending, risky file types are never downloaded by themselves, copied codes leave the clipboard after a minute, and the window can be hidden from screen capture.
- **Flood protection:** a device that sends far more than normal is ignored for 10 minutes.

What it cannot do: stop a screenshot, or make people on an older Yapyard hide you or delete disappearing messages.

> **New app.** It is tested with up to ten copies on one PC, but not yet between many different homes and networks.
> Please report what does not work.

## Good to know

- **Online GIFs come from KLIPY.** It gets your IP address when a GIF loads, and the words you search for. You can turn online GIFs off in Settings, Files.
- **Link previews** are made by the sender's PC, so the website you link to gets your IP address when you write a link. Friends who read your message do not contact it. You can turn this off in Settings, Files.
- **Updates:** the Microsoft Store version is updated by the Store. The other versions ask GitHub for a new version when they start and then every 24 hours. GitHub gets your IP address, and nothing about you or your chats. You can turn this off in Settings, General.
- **Your account is kept twice on your PC.** A locked second copy lies outside Yapyard's own folder, so a reinstall finds you again. Only your
  own user on this PC can open it. You can turn it off in Settings, Profile. To update by hand, run the new setup over the old version.
- **IP addresses are hidden.** Yapyard never shows them. With Hidden from strangers, only friends you trust connect to you directly.
  In Direct mode, a person with special network tools could find the address of someone they are connected to. Only join servers of people you trust.
- **Friends who are offline** get a message when they are online at the same time as someone who already has it.
- **Some strict networks** do not allow direct connections. Yapyard has no servers to fall back on. In a call, two people who
  cannot connect hear and see each other through a friend in the same call who reaches both. That friend's PC gets both anyway.
  Pictures arrive at up to 720p this way and cost the friend up to 3 Mbps of upload each. They can turn that off.
  When a connection fails, it checks the firewall, the router and the network, and fixes what it can: it opens a path in the
  router (UPnP) while you are connected, and offers to allow itself in Windows Firewall.
- **Streaming services:** while you share on Windows, Yapyard reads the titles of your open windows to find them. This stays on your PC.
- **Sharing costs upload for each person watching:** about 14 Mbps at 1440p and 60 fps, 8 at 1080p and 60 fps.
  The app lowers the quality when there is less.

## How it connects

Public [Nostr](https://nostr.com) relays help two PCs find each other. What passes through them is encrypted, and they see your
IP address. After that, messages, files, voice and video go directly between the PCs over WebRTC, which encrypts them on the way.
Every message is signed by its author, and every member's app checks the signatures and the permissions.
The encryption has not been reviewed by outside experts.

## Build it yourself

You need 64-bit Windows 10 or 11, or 64-bit Linux, and [Node.js](https://nodejs.org) 24 or newer.

```powershell
npm ci
npm test            # the tests of the core
npm start           # builds the window and opens the app
npm run installer   # Windows: makes dist\Yapyard-Setup-<version>.exe
npm run linux       # Linux: makes the AppImage, the deb and the rpm
```

| Folder | What is in it |
| --- | --- |
| `src/core` | Accounts, signed messages, permissions, private channels and files. No window, no network. |
| `src/main` | The Electron side: window, storage, tray, notifications and backup |
| `src/ui` | The window, connections, voice and video |
| `noise` | The two noise canceling models and their licenses |
| `sounds` | The standard sounds of the soundboard |
| `ios` | The iPhone app, in development and not ready to use yet |
| `test` | `*.test.js` run with `npm test`. The `*.mjs` files start real copies of the app and let them talk to each other. |

## Help

Found a problem, or have an idea? Open an [issue](https://github.com/tidysweepsoftware-lgtm/yapyard/issues) or write to
tidysweepsoftware@gmail.com. To hear when the download is ready, choose **Watch, Custom, Releases** at the top of this page.
More apps: [tidysweepsoftware.com](https://tidysweepsoftware.com).

## License

Yapyard is free and open source under the [Apache License 2.0](LICENSE).

The license does not cover the recordings in `sounds`. They belong to their owners.

The noise canceling models are unchanged and keep their own licenses: DPDFNet-2 by Ceva (Apache-2.0) and FastEnhancer-S by
AHN Sung Hwan (MIT). It is made with Electron, [Trystero](https://github.com/dmotz/trystero), Preact, ONNX Runtime and Koffi.

Yapyard is an independent app by TidySweep Software. It is not made or supported by Discord.
