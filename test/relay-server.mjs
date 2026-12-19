// A small relay (TURN over UDP) and a stand-in for the helper server, only for tests on this PC.
import crypto from 'node:crypto'; import dgram from 'node:dgram'; import http from 'node:http'; import os from 'node:os';
export const lan = Object.values(os.networkInterfaces()).flat().find((a) => a.family === 'IPv4' && !a.internal && !a.address.startsWith('169.254.'))?.address;
const MAGIC = 0x2112a442, REALM = 'test', USER = 'tester', PASS = 'test-pass', KEY = crypto.createHash('md5').update(`${USER}:${REALM}:${PASS}`).digest();
const attr = (t, v) => { const b = Buffer.alloc(4 + Math.ceil(v.length / 4) * 4); b.writeUInt16BE(t, 0); b.writeUInt16BE(v.length, 2); v.copy(b, 4); return b; };
const xor = (ip, port) => { const b = Buffer.alloc(8); b[1] = 1; b.writeUInt16BE(port ^ (MAGIC >>> 16), 2); b.writeUInt32BE((ip.split('.').reduce((n, x) => n * 256 + +x, 0) ^ MAGIC) >>> 0, 4); return b; };
const unxor = (b) => { const n = (b.readUInt32BE(4) ^ MAGIC) >>> 0; return { port: b.readUInt16BE(2) ^ (MAGIC >>> 16), ip: [24, 16, 8, 0].map((s) => (n >>> s) & 255).join('.') }; };
const num = (n) => { const b = Buffer.alloc(4); b.writeUInt32BE(n); return b; };
function reply(type, id, attrs, sign) {
  let body = Buffer.concat(attrs); const head = Buffer.alloc(20); head.writeUInt16BE(type, 0); head.writeUInt32BE(MAGIC, 4); id.copy(head, 8);
  if (sign) { head.writeUInt16BE(body.length + 24, 2); body = Buffer.concat([body, attr(8, crypto.createHmac('sha1', KEY).update(Buffer.concat([head, body])).digest())]); }
  head.writeUInt16BE(body.length, 2); return Buffer.concat([head, body]);
}
export class Relay {
  constructor() { this.up = true; this.helper = true; this.bytes = 0; this.places = new Map(); this.seen = new Set(); }
  async open() {
    this.main = dgram.createSocket('udp4'); this.main.on('message', (m, r) => { if (this.up) try { this.on(m, r); } catch (e) { console.log('relay', e.message); } }); this.main.on('error', () => {});
    await new Promise((r) => this.main.bind(0, lan, r)); this.port = this.main.address().port;
    this.web = http.createServer((q, s) => { s.setHeader('content-type', 'application/json'); if (!this.helper) { s.statusCode = 503; return s.end('{"error":"away"}'); }
      // GIFs go through the real server code, with the key of this PC.
      if (q.url.startsWith('/gifs')) { import('../../server/worker.js').then(async (w) => { const r = await w.default.fetch(new Request('http://helper.test' + q.url), { KLIPY_KEY: process.env.TEST_KLIPY }, { waitUntil() {} }); s.statusCode = r.status; s.end(await r.text()); }).catch((e) => { console.log('gifs', e.message); s.statusCode = 500; s.end('{}'); }); return; } this.asked = (this.asked ?? 0) + 1; s.end(JSON.stringify({ ice: [{ urls: [`turn:${lan}:${this.port}?transport=udp`], username: USER, credential: PASS }], secs: 172800 })); });
    await new Promise((r) => this.web.listen(0, '127.0.0.1', r)); const url = `http://127.0.0.1:${this.web.address().port}`;
    process.env.P2PCHAT_HELP = JSON.stringify({ urls: ['http://127.0.0.1:9', url], hosts: [lan] }); return this; // the first address is dead on purpose
  }
  /** Like a crash: everything that ran through it is gone. */
  off() { this.up = false; for (const p of this.places.values()) p.sock.close(); this.places.clear(); }
  close() { this.off(); this.main.close(); this.web.close(); }
}
Relay.prototype.on = function (m, r) {
  const who = `${r.address}:${r.port}`, p = this.places.get(who), send = (b) => this.main.send(b, r.port, r.address);
  if (m[0] >= 0x40 && m[0] < 0x80) { const peer = p?.chan.get(m.readUInt16BE(0)); if (peer) { this.bytes += m.length; p.sock.send(m.subarray(4, 4 + m.readUInt16BE(2)), peer.port, peer.ip); } return; }
  if (m.length < 20 || m.readUInt32BE(4) !== MAGIC) return;
  const type = m.readUInt16BE(0), id = Buffer.from(m.subarray(8, 20)), a = new Map(), peers = []; let cut = 0;
  for (let i = 20; i + 4 <= m.length;) { const t = m.readUInt16BE(i), n = m.readUInt16BE(i + 2), v = m.subarray(i + 4, i + 4 + n); if (t === 8) cut = i; if (t === 0x12) peers.push(unxor(v)); if (!a.has(t)) a.set(t, v); i += 4 + Math.ceil(n / 4) * 4; }
  if (type === 1) return send(reply(0x101, id, [attr(0x20, xor(r.address, r.port))]));
  if (type === 0x16) { const to = peers[0]; if (p && to && p.allow.has(to.ip)) { this.bytes += m.length; p.sock.send(a.get(0x13), to.port, to.ip); } return; }
  const fail = (code, text) => send(reply(type | 0x110, id, [attr(9, Buffer.concat([Buffer.from([0, 0, Math.floor(code / 100), code % 100]), Buffer.from(text)])), attr(0x14, Buffer.from(REALM)), attr(0x15, Buffer.from('nonce'))]));
  if (!a.has(8)) return fail(401, 'Unauthorized');
  const signed = Buffer.from(m.subarray(0, cut)); signed.writeUInt16BE(cut - 20 + 24, 2); if (!crypto.createHmac('sha1', KEY).update(signed).digest().equals(a.get(8))) return fail(401, 'Wrong');
  const yes = (l = []) => send(reply(type | 0x100, id, l, true));
  if (type === 3) {
    const done = (x) => yes([attr(0x16, xor(lan, x.sock.address().port)), attr(0x20, xor(r.address, r.port)), attr(0x0d, num(600))]); if (p) return done(p);
    const sock = dgram.createSocket('udp4'), x = { sock, allow: new Set(), chan: new Map(), back: new Map() }; sock.on('error', () => {}); this.places.set(who, x);
    sock.on('message', (d, f) => { if (!this.up || !x.allow.has(f.address)) return; this.seen.add(f.port); this.bytes += d.length; const c = x.back.get(`${f.address}:${f.port}`); if (c) { const h = Buffer.alloc(4); h.writeUInt16BE(c, 0); h.writeUInt16BE(d.length, 2); send(Buffer.concat([h, d])); } else send(reply(0x17, id, [attr(0x12, xor(f.address, f.port)), attr(0x13, d)])); });
    return sock.bind(0, lan, () => done(x));
  }
  if (!p) return fail(437, 'No place');
  if (type === 4) { const s = a.get(0x0d)?.readUInt32BE(0); if (s === 0) { p.sock.close(); this.places.delete(who); } return yes([attr(0x0d, num(s ?? 600))]); }
  if (type === 8) { for (const x of peers) p.allow.add(x.ip); return yes(); }
  if (type === 9) { const c = a.get(0x0c).readUInt16BE(0), x = peers[0]; p.allow.add(x.ip); p.chan.set(c, x); p.back.set(`${x.ip}:${x.port}`, c); return yes(); }
  fail(400, 'Unknown');
};
