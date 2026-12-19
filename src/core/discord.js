// Reads a Discord server template: a public description of a server's channels and roles that its owner made.
// It holds no messages, members, pictures or custom emoji.
import { PERMS } from './server-state.js';

const bit = (n) => 1n << BigInt(n);
const ADMIN = bit(3), SEE = bit(10), SEND = bit(11), CONNECT = bit(20);
const MAP = { send: [11], files: [15], pin: [51, 13], delete: [13], join: [20], share: [9], sound: [42], mute: [22], invite: [0], channels: [4], roles: [28], remove: [1, 2] };
const big = (v) => { try { return BigInt(v ?? 0); } catch { return 0n; } };
const permsOf = (v) => PERMS.filter((p) => v & ADMIN || MAP[p].some((n) => v & bit(n)));

/** The code inside a template link, or null. */
export function templateCode(text) {
  const t = String(text ?? '').trim(), m = /(?:discord\.new\/|discord(?:app)?\.com\/template\/)([A-Za-z0-9-]{2,64})/i.exec(t) ?? /^([A-Za-z0-9]{8,32})$/.exec(t);
  return m ? m[1] : null;
}

export function readTemplate(t) {
  const g = t?.serialized_source_guild;
  if (!g || !Array.isArray(g.channels) || !Array.isArray(g.roles)) return null;
  const roles = g.roles.map((r) => ({ key: String(r.id), name: String(r.name ?? ''), v: big(r.permissions), color: Number(r.color || r.colors?.primary_color) || 0 }));
  const base = roles.find((r) => r.name === '@everyone') ?? roles.find((r) => r.key === '0') ?? { key: '0', v: 0n }, own = roles.filter((r) => r !== base);
  /** What someone with only this role may do in a channel, worked out the way Discord does. */
  const inside = (ch, role) => {
    let v = base.v | (role?.v ?? 0n); if (v & ADMIN) return ~0n;
    for (const k of [base.key, role?.key]) { const o = k && (ch.permission_overwrites ?? []).find((x) => Number(x.type) === 0 && String(x.id) === k); if (o) v = (v & ~big(o.deny)) | big(o.allow); }
    return v;
  };
  const who = (ch, need) => inside(ch, null) & need ? null : own.filter((r) => inside(ch, r) & need).map((r) => r.key);
  const pos = (a, b) => (a.position ?? 0) - (b.position ?? 0), voice = (c) => c.type === 2 || c.type === 13;
  const cats = g.channels.filter((c) => c.type === 4).sort(pos), channels = [], left = new Set();
  for (const cat of [null, ...cats]) for (const c of g.channels.filter((x) => x.type !== 4 && (x.parent_id ?? null) === (cat?.id ?? null)).sort((a, b) => voice(a) - voice(b) || pos(a, b))) {
    if (![0, 2, 5, 13, 15, 16].includes(c.type)) { left.add('some special channels'); continue; }
    if (c.type >= 15) left.add('forum layout (those become text channels)');
    if (c.nsfw) left.add('age limits'); if (c.rate_limit_per_user) left.add('slow mode');
    channels.push({ key: String(c.id), name: String(c.name ?? ''), kind: voice(c) ? 'voice' : 'text', cat: cat ? String(cat.name ?? '') : '', topic: String(c.topic ?? ''), see: who(c, SEE), talk: who(c, voice(c) ? CONNECT : SEND) });
  }
  return {
    name: String(g.name ?? t.name ?? ''), everyone: permsOf(base.v), channels, left: [...left],
    // Template roles come lowest first.
    roles: own.map((r, i) => ({ key: r.key, name: r.name, color: r.color ? '#' + r.color.toString(16).padStart(6, '0') : '', perms: permsOf(r.v), pos: i + 1 })).reverse(),
  };
}
