// Finds out why two PCs cannot meet: Windows Firewall, the kind of router, a VPN, or a network that lets nothing through.
// Looking changes nothing. Only fixFirewall() changes something, after Windows itself has asked.
import crypto from 'node:crypto'; import dgram from 'node:dgram'; import dns from 'node:dns/promises'; import os from 'node:os'; import { execFile } from 'node:child_process';
const FW = 'SYSTEM\\CurrentControlSet\\Services\\SharedAccess\\Parameters\\FirewallPolicy';
let reg = null;
async function registry() {
  if (reg) return reg; const k = (await import('koffi')).default, a = k.load('advapi32.dll'), open = a.func('long __stdcall RegOpenKeyExW(int64_t h, str16 sub, uint32_t o, uint32_t sam, _Out_ int64_t *r)'), each = a.func('long __stdcall RegEnumValueW(int64_t h, uint32_t i, void *name, _Inout_ uint32_t *n, void *res, _Out_ uint32_t *type, void *data, _Inout_ uint32_t *size)'), close = a.func('long __stdcall RegCloseKey(int64_t h)');
  return reg = (sub) => { const h = [0], l = {}; if (open(-2147483646, sub, 0, 0x20019, h) !== 0) return l; const name = Buffer.alloc(32768), data = Buffer.alloc(65536); for (let i = 0; i < 20000; i++) { const n = [16383], t = [0], s = [65536], r = each(h[0], i, name, n, null, t, data, s); if (r === 259) break; if (r !== 0) continue; l[name.toString('utf16le', 0, n[0] * 2)] = t[0] === 4 ? data.readUInt32LE(0) : data.toString('utf16le', 0, s[0]).replace(/\0+$/, ''); } close(h[0]); return l; };
}
/** What the rules of Windows Firewall mean for one program. Pure, so it can be tested. */
export function readRules(rules, exe, profiles) {
  if (!profiles.some((p) => p.EnableFirewall !== 0)) return { state: 'off', out: false };
  const path = (s) => s.replace(/%(\w+)%/g, (m, v) => process.env[v] ?? m).toLowerCase(), me = exe.toLowerCase(), got = { all: false, some: false, block: false };
  for (const line of Object.values(rules)) {
    if (typeof line !== 'string' || !/\|App=/i.test(line)) continue; const f = {}; for (const x of line.split('|')) { const i = x.indexOf('='); if (i > 0) (f[x.slice(0, i)] ??= []).push(x.slice(i + 1)); }
    if (f.Active?.[0] !== 'TRUE' || !f.App || path(f.App[0]) !== me) continue; const udp = !f.Protocol || f.Protocol[0] === '17';
    if (f.Action?.[0] === 'Block') { if (udp || f.Protocol[0] === '6') got.block = true; } else if (f.Dir?.[0] === 'In' && udp) { if (!f.Profile) got.all = true; else got.some = true; }
  }
  return { state: got.block ? 'blocked' : got.all ? 'open' : got.some ? 'some' : 'none', out: profiles.some((p) => p.EnableFirewall !== 0 && p.DefaultOutboundAction === 1) };
}
export async function firewall(exe = process.execPath) { if (process.platform !== 'win32') return { state: 'other', out: false }; const r = await registry(); return readRules(r(FW + '\\FirewallRules'), exe, ['StandardProfile', 'PublicProfile', 'DomainProfile'].map((p) => r(`${FW}\\${p}`))); }
const PS = `${process.env.SystemRoot ?? 'C:\\Windows'}\\System32\\WindowsPowerShell\\v1.0\\powershell.exe`, code = (s) => Buffer.from(s, 'utf16le').toString('base64');
const shell = (s, ms = 15000) => new Promise((done) => execFile(PS, ['-NoProfile', '-NonInteractive', '-EncodedCommand', code(s)], { windowsHide: true, timeout: ms }, (e, out) => done({ code: e ? e.code ?? 1 : 0, out: String(out ?? '') })));
/** What runs with the administrator's permission: old rules for this one program go, two that allow it come. */
export const fixScript = (exe, out) => { const p = `'${exe.replace(/['\u2018\u2019\u201a\u201b]/g, '$&$&')}'`, n = "$n=[Environment]::SystemDirectory+'\\netsh.exe'"; return `${n};$p=${p};& $n advfirewall firewall delete rule name=all "program=$p"|Out-Null;$bad=0;foreach($d in ${out ? "'in','out'" : "'in'"}){foreach($t in 'udp','tcp'){& $n advfirewall firewall add rule name=Yapyard "dir=$d" action=allow "program=$p" "protocol=$t" profile=any enable=yes|Out-Null;if($LASTEXITCODE -ne 0){$bad=1}}};exit $bad`; };
export async function fixFirewall(exe = process.execPath) {
  const was = await firewall(exe), inner = code(fixScript(exe, was.out));
  const r = await shell(`try{$x=Start-Process -FilePath '${PS}' -Verb RunAs -WindowStyle Hidden -Wait -PassThru -ArgumentList '-NoProfile','-NonInteractive','-EncodedCommand','${inner}';exit $x.ExitCode}catch{exit 77}`, 180000);
  if (r.code === 77) return 'no'; return ['open', 'some'].includes((await firewall(exe)).state) ? 'done' : 'failed';
}
/** Other firewalls that Windows knows of. */
async function others() { if (process.platform !== 'win32') return []; const r = await shell("Get-CimInstance -Namespace root/SecurityCenter2 -ClassName FirewallProduct -ErrorAction SilentlyContinue|Where-Object{$_.productState -band 0x1000}|ForEach-Object{$_.displayName}", 6000); return r.out.split(/\r?\n/).map((x) => x.trim()).filter(Boolean).slice(0, 3); }

const STUN = [['stun.cloudflare.com', 3478], ['stun.l.google.com', 19302], ['stun1.l.google.com', 19302]];
/** Asks the public address servers that WebRTC uses as well, all from one port. Different answers mean a strict router. */
export async function outside(family = 4, servers = STUN, ms = 2500) {
  const to = (await Promise.all(servers.map(([h, p]) => dns.lookup(h, { family }).then((r) => [r.address, p], () => null)))).filter(Boolean); if (!to.length) return { answers: 0, strict: false, ports: [] };
  return new Promise((done) => {
    const s = dgram.createSocket(family === 6 ? 'udp6' : 'udp4'), ids = to.map(() => crypto.randomBytes(12)), got = new Map(), ts = []; let over = false;
    const end = () => { if (over) return; over = true; ts.forEach(clearTimeout); try { s.close(); } catch {} const l = [...got.values()]; done({ answers: l.length, strict: new Set(l).size > 1, ports: l }); };
    s.on('error', end); s.on('message', (b) => { const i = b.length >= 20 && b.readUInt16BE(0) === 0x0101 ? ids.findIndex((x) => x.equals(b.subarray(8, 20))) : -1; if (i < 0) return; const a = mapped(b); if (a) got.set(i, a); if (got.size === to.length) end(); });
    const ask = () => to.forEach(([h, p], i) => { if (got.has(i)) return; const q = Buffer.alloc(20); q.writeUInt16BE(1, 0); q.writeUInt32BE(0x2112a442, 4); ids[i].copy(q, 8); s.send(q, p, h, () => {}); });
    s.bind(0, () => { ask(); ts.push(setTimeout(ask, 500), setTimeout(ask, 1300)); }); ts.push(setTimeout(end, ms));
  });
}
function mapped(b) { for (let i = 20; i + 4 <= b.length;) { const t = b.readUInt16BE(i), n = b.readUInt16BE(i + 2); if (i + 4 + n > b.length) break; if ((t === 0x20 || t === 1) && n >= 8) { const port = b.readUInt16BE(i + 6) ^ (t === 0x20 ? 0x2112 : 0); return b[i + 5] === 1 ? [...b.subarray(i + 8, i + 12)].map((x, k) => x ^ (t === 0x20 ? [0x21, 0x12, 0xa4, 0x42][k] : 0)).join('.') + ':' + port : 'v6:' + port; } i += 4 + n + (4 - n % 4) % 4; } return null; }
const VPN = /vpn|nordlynx|proton|mullvad|surfshark|wireguard|warp|windscribe|cyberghost|wintun|tap-windows|^(tun|wg|ppp)\d/i;
export const vpn = () => Object.entries(os.networkInterfaces()).find(([n, l]) => VPN.test(n) && l.some((a) => !a.internal && a.family === 'IPv4' && !a.address.startsWith('169.254.')))?.[0] ?? '';
/** Everything at once. No address leaves this function. */
export async function look(router) {
  const [fw, more, v4, v6] = await Promise.all([firewall().catch(() => ({ state: 'unknown', out: false })), others().catch(() => []), outside(4), outside(6).catch(() => ({ answers: 0 })), router.find(true).catch(() => null)]);
  return { firewall: fw.state, others: more, udp: v4.answers > 0 || v6.answers > 0, strict: v4.strict, v6: v6.answers > 0, vpn: vpn(), router: router.state };
}
