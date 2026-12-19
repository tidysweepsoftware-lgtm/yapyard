// Windows notifications. Messages that arrive together become one, so coming online after a day is one note and not fifty.
const list = (a) => a.length < 2 ? a.join('') : a.length > 3 ? `${a[0]}, ${a[1]} and ${a.length - 2} others` : `${a.slice(0, -1).join(', ')} and ${a.at(-1)}`;
export class Notes {
  /** `prefs()` gives { notify, text, sound, mute }, `away()` says whether the window is out of sight, `show(note)` puts it on screen. */
  constructor({ prefs, away, show, ms = 900 }) { Object.assign(this, { prefs, away, show, ms }); this.wait = new Map(); }
  add(srv, name, msgs) {
    const p = this.prefs(); if (!msgs.length || !p.notify || p.mute.includes(srv) || !this.away()) return;
    const w = this.wait.get(srv) ?? { name, l: [] }; w.l.push(...msgs); clearTimeout(w.t); this.wait.set(srv, w); w.t = setTimeout(() => { this.wait.delete(srv); if (this.away()) this.show(this.make(srv, w)); }, this.ms); w.t.unref?.();
  }
  make(srv, { name, l }) {
    const { text, sound } = this.prefs(), m = l.at(-1), chans = [...new Set(l.map((x) => x.channel))], people = [...new Set(l.map((x) => x.name))], at = { srv, ch: m.ch, silent: !sound };
    // Private messages have their own soft sound, so Windows stays quiet.
    if (m.dm) return { ...at, silent: !sound || !!this.prefs().ping, title: m.name, body: l.length > 1 ? `${l.length} new messages` + (text ? `. ${m.text.slice(0, 160)}` : '') : text ? m.text.slice(0, 180) : 'New private message' };
    if (l.length === 1) return { ...at, title: m.ping ? `${m.name} mentioned you in ${name}` : `${m.name} in ${name}`, body: text ? `#${m.channel}: ${m.text.slice(0, 180)}` : `New message in #${m.channel}` };
    const ping = l.findLast((x) => x.ping); if (ping) return { ...at, ch: ping.ch, title: `${ping.name} mentioned you in ${name}`, body: `${l.length} new messages` + (text ? `. #${ping.channel}: ${ping.text.slice(0, 140)}` : '') };
    return { ...at, title: name, body: `${l.length} new messages from ${list(people)} in ${chans.length > 1 ? `${chans.length} channels` : '#' + chans[0]}` };
  }
}
