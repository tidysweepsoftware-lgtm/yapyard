// Asks the router to let friends in (UPnP), the way many games do. Only for the ports of connections that are being made,
// only after a connection failed without it, and closed again afterwards.
import dgram from 'node:dgram'; import os from 'node:os';
export const isPrivate = (ip) => /^(10\.|127\.|169\.254\.|192\.168\.|172\.(1[6-9]|2\d|3[01])\.|100\.(6[4-9]|[7-9]\d|1[01]\d|12[0-7])\.|0\.)/.test(ip);
const IP4 = /^(?:(?:25[0-5]|2[0-4]\d|1?\d?\d)(?:\.(?!$)|$)){4}$/, KINDS = ['urn:schemas-upnp-org:device:InternetGatewayDevice:1', 'urn:schemas-upnp-org:device:InternetGatewayDevice:2', 'urn:schemas-upnp-org:service:WANIPConnection:1'];
async function text(url, opt) {
  const r = await fetch(url, { ...opt, redirect: 'error', signal: AbortSignal.timeout(4000) }); let t = '', n = 0; const d = new TextDecoder();
  for await (const b of r.body ?? []) { n += b.length; if (n > 300_000) throw new Error('too much from the router'); t += d.decode(b, { stream: true }); } return { ok: r.ok, t };
}
/** Calls out on every home network this PC is in. The first router that answers wins. */
function shout() {
  const own = Object.values(os.networkInterfaces()).flat().filter((a) => a.family === 'IPv4' && !a.internal && isPrivate(a.address)).map((a) => a.address);
  return new Promise((done) => {
    const socks = [], seen = new Set(), end = (v) => { clearTimeout(t); for (const s of socks) try { s.close(); } catch {} done(v); }, t = setTimeout(() => end(null), 3500); if (!own.length) return end(null);
    for (const ip of own) {
      const s = dgram.createSocket('udp4'); socks.push(s); s.on('error', () => {});
      s.on('message', async (b, from) => { const at = /^location:\s*(\S+)/im.exec(b.toString('latin1'))?.[1]; if (!at || seen.has(at)) return; seen.add(at); try { const u = new URL(at); if (u.protocol !== 'http:' || u.hostname !== from.address || !isPrivate(from.address)) return; const g = await read(u, ip); if (g) end(g); } catch {} });
      s.bind(0, ip, () => { for (const k of KINDS) for (const wait of [0, 700]) setTimeout(() => { try { s.send(`M-SEARCH * HTTP/1.1\r\nHOST: 239.255.255.250:1900\r\nMAN: "ssdp:discover"\r\nMX: 2\r\nST: ${k}\r\n\r\n`, 1900, '239.255.255.250', () => {}); } catch {} }, wait); });
    }
  });
}
async function read(u, client) {
  const { ok, t } = await text(u); if (!ok) return null;
  for (const [, s] of t.matchAll(/<service>([\s\S]*?)<\/service>/g)) {
    const type = /<serviceType>\s*(urn:schemas-upnp-org:service:WAN(?:IP|PPP)Connection:\d)\s*</.exec(s)?.[1], to = /<controlURL>\s*([^<\s]+)\s*</.exec(s)?.[1]; if (!type || !to) continue;
    const c = new URL(to, /<URLBase>\s*(http[^<\s]+)\s*</.exec(t)?.[1] ?? u); if (c.protocol === 'http:' && c.hostname === u.hostname) return { url: c.href, type, client };
  }
  return null;
}
export class Router {
  /** `given` is for the tests: a made-up router at a fixed address. */
  constructor(given = null, seen = async () => null) { this.given = given; this.seen = seen; this.gate = undefined; this.open = new Map(); this.timer = null; this.did = false; this.no = false; }
  async find(again) { if (this.gate === undefined || again) { this.gate = this.given ? await read(new URL(this.given.at), this.given.client).catch(() => null) : await shout().catch(() => null); this.ip = null; if (this.gate) this.ip = await this.address().catch(() => null) ?? await this.seen().catch(() => null); } return this.gate; }
  async ask(act, args = {}) {
    const g = this.gate, body = `<?xml version="1.0"?><s:Envelope xmlns:s="http://schemas.xmlsoap.org/soap/envelope/" s:encodingStyle="http://schemas.xmlsoap.org/soap/encoding/"><s:Body><u:${act} xmlns:u="${g.type}">${Object.entries(args).map(([k, v]) => `<${k}>${v}</${k}>`).join('')}</u:${act}></s:Body></s:Envelope>`;
    const { ok, t } = await text(g.url, { method: 'POST', headers: { 'Content-Type': 'text/xml; charset="utf-8"', SOAPAction: `"${g.type}#${act}"` }, body }); if (!ok) throw Object.assign(new Error('router'), { code: Number(/<errorCode>\s*(\d+)/.exec(t)?.[1] ?? 0) }); return t;
  }
  async address() { const ip = /<NewExternalIPAddress>\s*([\d.]+)\s*</.exec(await this.ask('GetExternalIPAddress'))?.[1]; return ip && IP4.test(ip) ? ip : null; }
  /** Useless when the router itself sits behind another one, as with some providers. */
  get double() { return !!this.ip && !this.given && isPrivate(this.ip); }
  get state() { return { found: !!this.gate, ip: !!this.ip, double: this.double, open: this.open.size, did: this.did, no: this.no }; }
  add(port, out, lease) { return this.ask('AddPortMapping', { NewRemoteHost: '', NewExternalPort: out, NewProtocol: 'UDP', NewInternalPort: port, NewInternalClient: this.gate.client, NewEnabled: 1, NewPortMappingDescription: 'Yapyard', NewLeaseDuration: lease }); }
  /** Opens a port for a while. Gives the address friends can use, or null. */
  async let(port) {
    if (!Number.isInteger(port) || port < 1024 || port > 65535 || this.open.size >= 48) return null; const had = this.open.get(port); if (had) return had;
    await (this.finding ??= this.find().finally(() => { this.finding = null; })); if (!this.gate || !this.ip || this.double) return null;
    let out = port, lease = 7200;
    for (let i = 0; i < 5; i++) try { await this.add(port, out, lease); const r = { ip: this.ip, port: out, lease }; this.open.set(port, r); this.did = true; this.no = false; this.timer ??= setInterval(() => this.renew(), 3600_000); this.timer.unref?.(); return r; }
      catch (e) { if (e.code === 725) lease = 0; else if (e.code === 718 || e.code === 501) out = 20000 + Math.floor(Math.random() * 40000); else { this.no = true; console.warn('router', e.code ?? e.message); return null; } }
    return null;
  }
  renew() { for (const [p, r] of this.open) if (r.lease) this.add(p, r.port, r.lease).catch(() => this.open.delete(p)); }
  async shut(port) { const r = this.open.get(port); if (!r) return; this.open.delete(port); await this.ask('DeletePortMapping', { NewRemoteHost: '', NewExternalPort: r.port, NewProtocol: 'UDP' }).catch(() => {}); }
  /** Closes everything, but never holds up the end of the app. */
  async shutAll() { clearInterval(this.timer); this.timer = null; await Promise.race([Promise.all([...this.open.keys()].map((p) => this.shut(p))), new Promise((r) => setTimeout(r, 1500))]); this.open.clear(); }
}
