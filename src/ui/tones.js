// The sounds everyone has. They lie in the folder "sounds" and were chosen by the owner, see HANDOVER.md.
// Below them are the eight that versions before 1.0.13 have. They are only played when a friend with such a version presses one.
const RATE = 48000;
async function draw(seconds, fn) { const c = new OfflineAudioContext(2, Math.ceil(seconds * RATE), RATE); fn(c); return level(await c.startRendering()); }
/** Brings every sound to about the same loudness, also ones that friends send. */
export function level(b) {
  let peak = 0, sum = 0, n = 0; const ch = Array.from({ length: b.numberOfChannels }, (_, i) => b.getChannelData(i));
  for (const d of ch) for (let i = 0; i < d.length; i++) { if (!Number.isFinite(d[i])) d[i] = 0; const a = Math.abs(d[i]); if (a > peak) peak = a; }
  for (const d of ch) for (let i = 0; i < d.length; i++) if (Math.abs(d[i]) > peak / 30) { sum += d[i] * d[i]; n++; }
  if (!n) return b; const g = Math.min(0.13 / Math.sqrt(sum / n), 0.85 / peak); for (const d of ch) for (let i = 0; i < d.length; i++) d[i] *= g; return b;
}
const noise = (c, s) => { const b = c.createBuffer(1, Math.ceil(s * RATE), RATE), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; return b; };
const env = (c, t, up, hold, down, v) => { const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + up); g.gain.setValueAtTime(v, t + up + hold); g.gain.exponentialRampToValueAtTime(v / 1000, t + up + hold + down); g.gain.linearRampToValueAtTime(0, t + up + hold + down + 0.005); return g; };
const filter = (c, type, f, q = 0.7) => { const x = c.createBiquadFilter(); x.type = type; x.frequency.value = f; x.Q.value = q; return x; };
const osc = (c, type, f, t, end, to) => { const o = c.createOscillator(); o.type = type; o.frequency.setValueAtTime(f, t); o.connect(to); o.start(t); o.stop(end); return o; };
function hit(c, buf, t, f, q, down, v, pan = 0) { const s = c.createBufferSource(), p = c.createStereoPanner(); s.buffer = buf; p.pan.value = pan; s.connect(filter(c, 'bandpass', f, q)).connect(env(c, t, 0.001, 0, down, v)).connect(p).connect(c.destination); s.start(t, Math.random() * 0.5, down + 0.05); }
/** A brass-like note: bright at the start, then softer. */
function brass(c, f, t, len, v, bend = 0, wob = 0) {
  const g = env(c, t, 0.03, len, 0.12, v), lp = filter(c, 'lowpass', 500, 1.5); lp.frequency.setValueAtTime(400, t); lp.frequency.linearRampToValueAtTime(f * 7, t + 0.07); lp.frequency.linearRampToValueAtTime(f * 4, t + 0.07 + len); lp.connect(g); g.connect(c.destination);
  for (const d of [-5, 5]) { const o = osc(c, 'sawtooth', f, t, t + len + 0.3, lp); o.detune.value = d; if (bend) o.frequency.linearRampToValueAtTime(f * bend, t + len); if (wob) { const l = c.createOscillator(), a = c.createGain(); l.frequency.value = 5.5; a.gain.setValueAtTime(0, t); a.gain.linearRampToValueAtTime(wob, t + 0.35); l.connect(a).connect(o.detune); l.start(t); l.stop(t + len + 0.3); } }
}
const load = async (id) => level(await new OfflineAudioContext(2, 1, RATE).decodeAudioData(await (await fetch(new URL(`sounds/${id}.mp3`, location.href))).arrayBuffer()));
export const BASIC = [
  ['running', 'Why you running?', '🏃'], ['nani', 'Nani', '😲'], ['mission-failed', 'Mission failed', '❌'], ['explosion', 'Explosion', '💥'],
  ['fireball', 'Fireball', '🔥'], ['digging', 'Digging a hole', '⛏️'], ['run-away', 'Run away, little girl', '🐺'],
  ['im-dead', 'That’s it, I’m dead', '💀'], ['me-lord', 'Yes, me lord', '👑'], ['more-work', 'More work', '🔨'], ['guess-i-can', 'I guess I can', '🤷'],
  ['uwu', 'UwU', '🥺'], ['yee', 'Yee', '🤠'], ['music', 'Music', '🎵'],
].map(([id, name, emoji]) => ({ id, name, emoji, make: () => load(id) }));
export const OLD = [
  ['airhorn', 'Airhorn', '📯', 1.9, (c) => { for (const [t, l] of [[0, 0.13], [0.22, 0.13], [0.44, 1.15]]) { const g = env(c, t, 0.012, l, 0.1, 0.3), bp = filter(c, 'peaking', 1500, 0.8); bp.gain.value = 9; bp.connect(g); g.connect(c.destination); for (const f of [440, 523, 659, 880]) { const o = osc(c, 'sawtooth', f * 0.96, t, t + l + 0.2, bp); o.frequency.linearRampToValueAtTime(f, t + 0.04); o.frequency.setValueAtTime(f, t + l); o.frequency.linearRampToValueAtTime(f * 0.93, t + l + 0.1); } } }],
  ['drumroll', 'Drum roll', '🥁', 3.1, (c) => { const b = noise(c, 1); for (let t = 0, i = 0; t < 1.75; t += 0.042, i++) { const v = 0.12 + t * 0.26 + (i % 2 ? 0 : 0.05); hit(c, b, t, 2200, 0.6, 0.07, v); const g = env(c, t, 0.001, 0, 0.06, v * 0.7); osc(c, 'triangle', 190, t, t + 0.1, g); g.connect(c.destination); } const s = c.createBufferSource(), h = filter(c, 'highpass', 4200), g = env(c, 1.8, 0.002, 0, 1.2, 0.5); s.buffer = b; s.loop = true; s.connect(h).connect(g).connect(c.destination); s.start(1.8); s.stop(3.05); const k = env(c, 1.8, 0.002, 0, 0.28, 0.9), o = osc(c, 'sine', 130, 1.8, 2.2, k); o.frequency.exponentialRampToValueAtTime(48, 1.95); k.connect(c.destination); }],
  ['trombone', 'Sad trombone', '🎺', 3.2, (c) => { [[233.1, 0.36], [220, 0.36], [207.7, 0.36], [196, 1.35]].reduce((t, [f, l], i) => { brass(c, f, t, l, 0.35, i === 3 ? 0.94 : 0.985, i === 3 ? 45 : 0); return t + l + 0.1; }, 0); }],
  ['crickets', 'Crickets', '🦗', 3.4, (c) => { for (const [t0, f, v, pan] of [[0, 4400, 0.5, -0.3], [0.85, 4400, 0.5, -0.3], [1.2, 4850, 0.22, 0.5], [1.7, 4400, 0.5, -0.3], [2.05, 4850, 0.22, 0.5], [2.55, 4400, 0.5, -0.3]]) for (let i = 0; i < 4; i++) { const t = t0 + i * 0.062, g = env(c, t, 0.012, 0.012, 0.03, v), p = c.createStereoPanner(); p.pan.value = pan; osc(c, 'sine', f, t, t + 0.07, g); osc(c, 'sine', f * 1.02, t, t + 0.07, g); g.connect(p).connect(c.destination); } }],
  ['applause', 'Applause', '👏', 3.6, (c) => { const b = noise(c, 1); for (let i = 0; i < 620; i++) { const t = Math.random() * 3.3, v = Math.min(1, t / 0.35) * Math.min(1, (3.45 - t) / 1.3); hit(c, b, t, 800 + Math.random() * 1700, 1.4, 0.018 + Math.random() * 0.03, v * (0.15 + Math.random() * 0.35), Math.random() * 1.6 - 0.8); } }],
  ['ding', 'Ding', '🔔', 2, (c) => { for (const [k, v, d] of [[1, 0.5, 1.7], [2.01, 0.2, 1], [2.76, 0.16, 0.7], [5.4, 0.09, 0.3]]) { const g = env(c, 0, 0.002, 0, d, v); osc(c, 'sine', 1174.7 * k, 0, d + 0.1, g); g.connect(c.destination); } }],
  ['bonk', 'Bonk', '🏏', 0.6, (c) => { const g = env(c, 0, 0.001, 0.01, 0.2, 0.9), o = osc(c, 'triangle', 620, 0, 0.3, g); o.frequency.exponentialRampToValueAtTime(230, 0.05); o.frequency.exponentialRampToValueAtTime(170, 0.22); g.connect(c.destination); hit(c, noise(c, 1), 0, 1500, 1.2, 0.03, 0.9); }],
  ['victory', 'Victory', '🏆', 2.5, (c) => { [392, 523.3, 659.3].forEach((f, i) => brass(c, f, i * 0.13, 0.09, 0.3)); brass(c, 784, 0.39, 0.2, 0.3); brass(c, 659.3, 0.68, 0.09, 0.25); for (const [f, v] of [[784, 0.3], [659.3, 0.2], [523.3, 0.2], [261.6, 0.22]]) brass(c, f, 0.83, 1.15, v, 0, 18); }],
].map(([id, name, emoji, s, fn]) => ({ id, name, emoji, make: () => draw(s, fn) }));
