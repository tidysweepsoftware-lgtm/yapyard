// Who is in which voice channel. This is live news between copies that are online, never part of a server's history.
// The sound itself goes from window to window. This part decides who may be heard and who may hear.
export const ROOM = 20;
/** A short break, like a lost connection or a restart, does not start the timer of a call again. */
const BREAK = 60_000, LONGEST = 30 * 86400_000;
const oops = (m) => Object.assign(new Error(m), { shown: true });

const shape = (s) => Array.isArray(s) && [720, 1080, 1440].includes(s[0]) && [30, 60].includes(s[1]) ? [s[0], s[1]] : null;
/** Whose streams a person watches. */
const names = (l) => Array.isArray(l) ? [...new Set(l.filter((x) => typeof x === 'string' && x.length <= 100))].slice(0, ROOM) : [];

export class Voice {
  constructor(node) { this.node = node; this.me = null; this.why = ''; }

  /** May this person be in this voice channel at all? */
  may(s, pub, ch) { const c = s.st.channels.get(ch); return !!c && !c.gone && c.kind === 'voice' && s.st.canSee(pub, ch) && s.st.can(pub, 'join') && s.st.allowed(pub, c.talk); }
  /** Everyone in a channel, first come first. The same on every PC, so all agree on who was too late for a full room. */
  all(s, ch) {
    const best = new Map(), add = (pub, v, id) => { const o = best.get(pub); if (o) { if (id) o.ids.push(id); if (v.at <= o.at) return; } best.set(pub, { pub, m: v.m, d: v.d, s: v.s, c: v.c, x: v.x, w: v.w, e: v.e, at: v.at, from: v.from ?? null, ids: o?.ids ?? (id ? [id] : []) }); };
    if (this.me?.srv === s.info.id && this.me.ch === ch) add(this.node.pub, this.me);
    for (const [id, p] of [...s.peers, ...s.far]) if (p.ok && p.voice?.ch === ch && (p.pub !== this.node.pub || !this.me) && this.may(s, p.pub, ch)) add(p.pub, p.voice, id);
    return [...best.values()].sort((a, b) => a.at - b.at || (a.pub < b.pub ? -1 : 1));
  }
  people(s, ch) { return this.all(s, ch).slice(0, ROOM); }

  /** Since when at least two people are in a channel, in the time of this PC. People tell each other how long it has been, because clocks differ. */
  since(s, ch) { const l = this.people(s, ch), t = l.map((p) => p.from).filter(Boolean); return l.length > 1 && t.length ? Math.min(...t) : null; }
  clock(s) {
    const v = this.me; if (v?.srv !== s.info.id) return; const now = this.node.now(), two = this.people(s, v.ch).length > 1, was = v.from;
    if (!two) { if (v.from && !v.alone) { v.alone = now; this.tell(s); } return; }
    if (v.alone && now - v.alone > BREAK) v.from = null; const back = v.alone; v.alone = 0;
    // The longest time counts. Small differences are only the way through the network.
    const first = this.since(s, v.ch); if (!v.from) v.from = first ?? now; else if (first < v.from - 2000) v.from = first;
    if (back || v.from !== was) this.tell(s);
  }
  join(srv, ch, { m = false, d = false } = {}) {
    const s = this.node.need(srv);
    if (!this.may(s, this.node.pub, ch)) throw oops('Your roles do not allow joining this voice channel.');
    if (this.me?.srv === srv && this.me.ch === ch) return;
    if (this.people(s, ch).length >= ROOM) throw oops(`This voice channel is full. It has room for ${ROOM} people.`);
    this.leave(); this.why = '';
    // Later than everyone already here, even when this PC's clock is behind.
    this.me = { srv, ch, m: !!m, d: !!d, s: null, c: false, x: false, w: [], e: [], from: null, alone: 0, at: Math.max(this.node.now(), ...this.all(s, ch).map((p) => p.at + 1)) };
    this.node.devices.call(this.me.at); this.tell(s); this.clock(s); this.node.bridge.look(s); this.node.onChange(srv);
  }
  leave(why = '') {
    const was = this.me; if (!was) return; this.me = null; this.why = why;
    const s = this.node.srv.get(was.srv); if (s) { this.tell(s); this.node.bridge.look(s); }
    this.node.onChange(was.srv);
  }
  /** Asks somebody's app to leave the call. It does so only for a person who may, so this needs no trust. They can join again. */
  async kick(id, who) {
    const s = this.node.need(id); this.node.must(s, 'mute'); const name = s.st.members.get(who)?.name ?? 'This person', ch = () => { for (const c of s.st.channels.values()) if (c.kind === 'voice' && this.people(s, c.id).some((p) => p.pub === who)) return c.id; };
    if (s.st.rank(who) >= s.st.rank(this.node.pub)) throw oops('This person’s role is not below yours.');
    const at = ch(); if (!at) return; for (const [pid, p] of [...s.peers, ...s.far]) if (p.ok && p.pub === who) { if (p.via) this.node.bridge.say(s, pid, p, { k: 'out', ch: at }); else this.node.send(s, pid, { k: 'out', ch: at }); }
    for (let i = 0; i < 30; i++) { await new Promise((r) => setTimeout(r, 100)); if (ch() !== at) return; } throw oops(`${name} is still in the call. Their Yapyard is probably older than 1.0.16.`);
  }
  kicked(s, by, m) {
    const v = this.me; if (v?.srv !== s.info.id || m.ch !== v.ch || by === this.node.pub || !s.st.can(by, 'mute') || s.st.rank(this.node.pub) >= s.st.rank(by)) return;
    this.leave(`${s.st.members.get(by)?.name ?? 'A moderator'} took you out of the call.`);
  }
  state(m, d) { if (!this.me || (this.me.m === !!m && this.me.d === !!d)) return; this.me.m = !!m; this.me.d = !!d; const s = this.node.srv.get(this.me.srv); if (s) this.tell(s); this.node.onChange(this.me.srv); }

  /** A shared screen as [height, frames per second] or null, the camera, and whether the screen is black because of a streaming service. */
  video(s, c, x = false) {
    if (!this.me) throw oops('You are not in a voice channel.'); const srv = this.node.need(this.me.srv);
    if ((s || c) && !srv.st.can(this.node.pub, 'share')) throw oops('Your roles do not allow sharing here.');
    this.me.s = shape(s); this.me.c = !!c; this.me.x = !!this.me.s && !!x; this.tell(srv); this.node.onChange(this.me.srv);
  }

  /** Whose streams are watched here. Everyone in the channel sees it, as the number at the eye. */
  watching(l) {
    const s = this.me && this.node.srv.get(this.me.srv), w = names(l); if (!s || w.join() === this.me.w.join()) return;
    this.me.w = w; this.tell(s); this.node.onChange(this.me.srv);
  }

  /** Who gets this person's own stream. The sender knows it for sure, also for versions that do not say what they watch. */
  seenBy(l) {
    const s = this.me && this.node.srv.get(this.me.srv), e = names(l); if (!s || e.join() === this.me.e.join()) return;
    this.me.e = e; this.tell(s); this.node.onChange(this.me.srv);
  }

  /** Tells people where this person is. Someone who cannot see the channel only learns that they are not in one they can see. */
  tell(s, only) {
    const v = this.me?.srv === s.info.id ? this.me : null;
    for (const [id, p] of [...s.peers, ...s.far]) if (p.ok && (!only || only === id)) {
      const say = v && s.st.canSee(p.pub, v.ch) ? { k: 'v', ch: v.ch, m: v.m, d: v.d, at: v.at, ...(v.s ? { s: v.s, e: v.e, ...(v.x ? { x: true } : {}) } : {}), ...(v.c ? { c: true } : {}), ...(v.w?.length ? { w: v.w } : {}) } : { k: 'v', ch: null }, key = JSON.stringify([say, say.ch && !v.alone && v.from]);
      if (p.told === key || (!p.told && !say.ch)) continue;
      p.told = key; const m = say.ch && v.from && !v.alone ? { ...say, t: Math.max(0, this.node.now() - v.from) } : say; if (p.via) this.node.bridge.say(s, id, p, m); else this.node.send(s, id, m);
    }
  }
  receive(s, peer, v) {
    const ok = typeof v.ch === 'string' && v.ch.length <= 24 && Number.isSafeInteger(v.at) && v.at > 0;
    peer.voice = ok ? { ch: v.ch, m: v.m === true, d: v.d === true, s: shape(v.s), c: v.c === true, x: v.x === true, w: names(v.w), e: Array.isArray(v.e) ? names(v.e) : null, at: v.at, from: Number.isFinite(v.t) && v.t >= 0 && v.t <= LONGEST ? this.node.now() - v.t : null } : null;
    this.check(s); this.clock(s); this.node.bridge.look(s); this.node.onChange(s.info.id);
  }
  /** After any change: still allowed, and still within the room's size? */
  check(s) {
    const v = this.me; if (v?.srv !== s.info.id) return;
    if (!this.may(s, this.node.pub, v.ch)) return this.leave(s.st.channels.get(v.ch)?.gone ? 'This voice channel was deleted.' : 'You can no longer be in this voice channel.');
    if (!this.people(s, v.ch).some((p) => p.pub === this.node.pub)) this.leave(`This voice channel is full. It has room for ${ROOM} people.`);
  }

  /* ---- what the window shows ---- */
  show(s, ch) {
    return this.people(s, ch).map((p) => { const f = p.ids.length && !p.ids.some((id) => s.peers.get(id)?.ok) ? s.far.get(p.ids.find((id) => s.far.has(id))) : null, m = s.st.members.get(p.pub), ok = s.st.can(p.pub, 'share'); return { pub: p.pub, name: m?.name ?? '?', color: m?.color ?? 0, ids: p.ids, m: p.m || p.d, d: p.d, s: ok ? p.s ?? null : null, c: ok && !!p.c, x: ok && !!p.s && !!p.x, w: p.w ?? [], e: p.e ?? null, b: s.st.can(p.pub, 'sound'), hush: !!m?.hush, ...(f ? { far: true, fid: p.ids.find((id) => s.far.has(id)), ways: this.node.bridge.ways(s, p.ids.find((id) => s.far.has(id)), p.pub, ch, f.via), via: f.via, by: s.st.members.get(s.peers.get(f.via)?.pub)?.name ?? '' } : {}), me: p.pub === this.node.pub }; });
  }
  view() {
    const v = this.me, s = v && this.node.srv.get(v.srv); if (!s) return null;
    return { srv: v.srv, ch: v.ch, at: v.at, from: this.since(s, v.ch), name: s.st.channels.get(v.ch)?.name ?? '', server: s.st.name || s.info.name, carry: this.node.bridge.carry(s), people: this.show(s, v.ch) };
  }
}
