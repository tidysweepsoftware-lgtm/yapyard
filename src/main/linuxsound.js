// Computer sound for screen sharing on Linux. Chromium can only take everything that plays, and friends would hear their own voices again.
// So PipeWire gets an extra source, and the sound of every other program is led into it as well. What the person hears does not change, and everything is gone again after sharing.
import { execFile, spawn } from 'node:child_process';
import { clean } from './linux.js';

export const SOURCE = 'Yapyard computer sound';
const IN = 'yapyard-share-in', OUT = 'yapyard-share';
/** Reads the endless answer of `pw-dump -m`: one list after another. */
export class Lists {
  constructor(take) { this.take = take; this.buf = ''; }
  push(s) { this.buf += s; for (let i; (i = this.buf.indexOf('\n]')) >= 0;) { const t = this.buf.slice(0, i + 2); this.buf = this.buf.slice(i + 2); let l; try { l = JSON.parse(t); } catch { continue; } this.take(l); } }
}
/** Which ports have to be connected. `own(pid)` says whether a program is Yapyard itself. Pure, so it can be tested. */
export function wires(all, own) {
  const l = [...all.values()], props = (x) => x.info?.props ?? {}, kind = (x, k) => x.type === 'PipeWire:Interface:' + k;
  const to = l.find((x) => kind(x, 'Node') && props(x)['node.name'] === IN); if (!to) return [];
  const clients = new Map(l.filter((x) => kind(x, 'Client')).map((x) => [x.id, props(x)]));
  const from = l.filter((x) => { const p = props(x); if (!kind(x, 'Node') || p['media.class'] !== 'Stream/Output/Audio' || p['node.name'] === OUT) return false; const c = clients.get(p['client.id']) ?? {}; return ![p['application.process.id'], c['application.process.id'], c['pipewire.sec.pid']].some((n) => n !== undefined && own(Number(n))) && !/^yapyard$/i.test(p['application.process.binary'] ?? c['application.process.binary'] ?? ''); });
  const ports = (node, dir) => l.filter((x) => kind(x, 'Port') && x.info?.direction === dir && props(x)['node.id'] === node.id && !props(x)['port.monitor']).map((x) => ({ id: x.id, ch: props(x)['audio.channel'] ?? '' }));
  const there = new Set(l.filter((x) => kind(x, 'Link')).map((x) => x.info?.['output-port-id'] + '>' + x.info?.['input-port-id'])), ins = ports(to, 'input'), left = ins.find((x) => x.ch === 'FL') ?? ins[0], right = ins.find((x) => x.ch === 'FR') ?? ins[1]; if (!left || !right) return [];
  return from.flatMap((n) => ports(n, 'output').flatMap((p) => /^(FL|SL|RL|FLC)$/.test(p.ch) ? [[p.id, left.id]] : /^(FR|SR|RR|FRC)$/.test(p.ch) ? [[p.id, right.id]] : [[p.id, left.id], [p.id, right.id]])).filter(([a, b]) => !there.has(a + '>' + b));
}

let now = null;
/** Starts or stops the extra source. Answers false where PipeWire or its small tools are missing. */
export async function shareSound(on, own) {
  if (on && now) return true; if (!on) { const n = now; now = null; n?.end(); return true; }
  const env = { ...clean(), LC_ALL: 'C' }, me = { all: new Map(), done: new Set(), t: null, end() { clearTimeout(this.t); for (const p of this.run) p.stdin.end(); } }; me.run = [];
  // `sh` watches this program: after a crash the extra source must not stay. It ends when its input closes.
  const start = (cmd, args, out) => { const p = spawn('/bin/sh', ['-c', '"$@" </dev/null & c=$!; cat >/dev/null; kill $c', 'sh', cmd, ...args], { stdio: ['pipe', out ? 'pipe' : 'ignore', 'ignore'], env }); p.on('error', (e) => console.error('sound', e.message)); p.stdin.on('error', () => {}); me.run.push(p); return p; };
  if (!await has('pw-loopback', env) || !await has('pw-dump', env) || !await has('pw-link', env)) return false;
  start('pw-loopback', ['-c', '2', '-m', '[ FL FR ]', '-i', `{ node.name = ${IN} node.autoconnect = false media.class = Stream/Input/Audio node.description = "Yapyard" node.dont-reconnect = true state.restore-props = false }`, '-o', `{ node.name = ${OUT} media.class = Audio/Source node.description = "${SOURCE}" priority.session = 1 priority.driver = 1 state.restore-props = false }`]);
  now = me; const link = () => { me.t = null; if (now !== me) return; for (const [a, b] of wires(me.all, own)) { const k = a + '>' + b; if (me.done.has(k)) continue; me.done.add(k); execFile('pw-link', [String(a), String(b)], { env }, (e) => { if (e && now === me) setTimeout(() => me.done.delete(k), 500); }); } };
  const lists = new Lists((l) => { for (const x of l) if (x.info) me.all.set(x.id, x); else { me.all.delete(x.id); for (const k of me.done) if (k.split('>').includes(String(x.id))) me.done.delete(k); } me.t ??= setTimeout(link, 60); });
  const dump = start('pw-dump', ['-m', '-N'], true); dump.stdout.setEncoding('utf8'); dump.stdout.on('data', (s) => lists.push(s));
  for (let i = 0; i < 50 && now === me; i++) { if ([...me.all.values()].some((x) => x.info?.props?.['node.name'] === OUT)) return true; await new Promise((r) => setTimeout(r, 100)); }
  if (now === me) { now = null; me.end(); } return false;
}
const has = (cmd, env) => new Promise((r) => execFile('/bin/sh', ['-c', 'command -v "$0"', cmd], { env }, (e) => r(!e)));
