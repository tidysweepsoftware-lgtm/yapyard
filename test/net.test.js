// The connection check: what it reads, what it says, and the path in the router.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import dgram from 'node:dgram';
import { fixScript, outside, readRules } from '../src/main/netcheck.js'; import { Router, isPrivate } from '../src/main/router.js'; import { verdict } from '../src/core/verdict.js'; import { fakeRouter } from './fake-router.mjs';
const EXE = 'C:\\Users\\José\\AppData\\Local\\Programs\\Yapyard\\Yapyard.exe', ON = [{ EnableFirewall: 1 }], rule = (o) => 'v2.10|' + Object.entries({ Action: 'Allow', Active: 'TRUE', Dir: 'In', Protocol: '17', App: EXE.toLowerCase(), ...o }).filter(([, v]) => v != null).map(([k, v]) => `${k}=${v}`).join('|') + '|';
test('Windows Firewall rules are read as Windows means them', () => {
  const st = (...l) => readRules(Object.fromEntries(l.map((x, i) => [i, x])), EXE, ON).state;
  assert.equal(st(), 'none'); assert.equal(st(rule({})), 'open'); assert.equal(st(rule({ Profile: 'Public' })), 'some'); assert.equal(st(rule({}), rule({ Action: 'Block', Profile: 'Public' })), 'blocked'); assert.equal(st(rule({ Action: 'Block', Active: 'FALSE' })), 'none');
  assert.equal(st(rule({ App: 'C:\\other.exe', Action: 'Block' })), 'none'); assert.equal(st(rule({ Protocol: '6' })), 'none'); assert.equal(st(rule({ Protocol: null })), 'open'); assert.equal(st(rule({ Dir: 'Out' })), 'none'); assert.equal(st(rule({ Dir: 'Out', Action: 'Block' })), 'blocked');
  process.env.YAPT = 'C:\\Users'; assert.equal(st(rule({ App: EXE.replace('C:\\Users', '%YAPT%') })), 'open'); assert.equal(readRules({}, EXE, [{ EnableFirewall: 0 }]).state, 'off'); assert.equal(readRules({}, EXE, [{ EnableFirewall: 1, DefaultOutboundAction: 1 }]).out, true);
});
test('the script with administrator rights only touches this program', () => {
  const s = fixScript("C:\\Users\\O'Brien\\Yapyard.exe", false); assert.ok(s.includes("$p='C:\\Users\\O''Brien\\Yapyard.exe'")); assert.equal(s.match(/delete rule/g).length, 1); assert.ok(/delete rule name=all "program=\$p"/.test(s)); assert.ok(!s.includes("'out'")); assert.ok(fixScript(EXE, true).includes("'in','out'")); assert.ok(fixScript('C:\\a\u2019;calc\\b.exe', false).includes("'C:\\a\u2019\u2019;calc\\b.exe'"));
});
const base = { online: true, helpers: 3, firewall: 'open', others: [], udp: true, strict: false, v6: false, vpn: '', router: { found: false, double: false, did: false, no: false }, walled: true }, say = (o) => verdict({ ...base, ...o });
test('every case gets one clear next step', () => {
  assert.equal(say({ online: false }).head, 'This PC is offline'); let v = say({ firewall: 'blocked', udp: false }); assert.equal(v.fix, 'firewall'); assert.match(v.head, /Windows Firewall blocks/); assert.equal(v.list.find((x) => x.k === 'fw').st, 'bad');
  assert.match(say({ udp: false, vpn: 'NordLynx' }).text, /hotspot.*NordLynx/); assert.match(say({ helpers: 0 }).head, /helpers/); assert.match(say({ strict: true }).head, /router makes it hard/); assert.match(say({ strict: true }).list.find((x) => x.k === 'rt').d, /UPnP/);
  const r = { found: true, double: false, did: false, no: false }; assert.match(say({ strict: true, router: r }).head, /Opening a path/); assert.match(say({ strict: true, router: { ...r, did: true } }).head, /Your side looks fine/); assert.match(say({ strict: true, router: { ...r, no: true } }).head, /router makes it hard/); assert.match(say({ router: { ...r, double: true }, strict: true }).list.find((x) => x.k === 'rt').d, /several homes/);
  v = say({ firewall: 'none' }); assert.match(v.head, /Your side looks fine/); assert.equal(v.fix, 'firewall'); assert.match(say({ walled: false }).head, /looks fine/); assert.match(say({ others: ['Norton'] }).list.find((x) => x.k === 'fw').d, /Norton is on too/); assert.equal(say({}).fix, null);
});
test('a path in the router: opened, moved when taken, closed again', async () => {
  const f = await fakeRouter({ refuse: (out, port, lease) => lease ? 725 : out === port ? 718 : 0 }), r = new Router({ at: f.at, client: '192.168.1.5' });
  const a = await r.let(50123); assert.equal(a.ip, '203.0.113.7'); assert.notEqual(a.port, 50123); assert.equal(a.lease, 0); assert.equal(f.open.get(a.port).port, 50123); assert.equal((await r.let(50123)).port, a.port); assert.equal(f.open.size, 1);
  assert.equal(await r.let(80), null); assert.equal(await r.let('1;2'), null); await r.let(50124); assert.equal(f.open.size, 2); await r.shut(50123); assert.equal(f.open.size, 1); await r.shutAll(); assert.equal(f.open.size, 0); f.stop();
});
test('a router that says no, or is not there, harms nothing', async () => {
  const f = await fakeRouter({ refuse: () => 606 }), r = new Router({ at: f.at, client: '192.168.1.5' }); assert.equal(await r.let(50123), null); assert.equal(r.state.no, true); assert.equal(f.log.filter((x) => x[0] === 'AddPortMapping').length, 1); f.stop(); const g = new Router({ at: 'http://127.0.0.1:9/x', client: '192.168.1.5' }); assert.equal(await g.let(50123), null); assert.equal(g.state.found, false);
  for (const x of ['10.1.1.1', '192.168.0.1', '172.20.1.1', '100.70.1.1', '127.0.0.1']) assert.ok(isPrivate(x), x); for (const x of ['8.8.8.8', '172.40.1.1', '100.20.1.1', '203.0.113.7']) assert.ok(!isPrivate(x), x);
});
test('a strict router shows by different answers', async () => {
  const server = (port) => new Promise((ok) => { const s = dgram.createSocket('udp4'); s.on('message', (q, r) => { const a = Buffer.alloc(32); a.writeUInt16BE(0x0101, 0); a.writeUInt16BE(12, 2); q.copy(a, 4, 4, 20); a.writeUInt16BE(0x20, 20); a.writeUInt16BE(8, 22); a[25] = 1; a.writeUInt16BE(port ^ 0x2112, 26); [203, 0, 113, 7].forEach((x, i) => { a[28 + i] = x ^ [0x21, 0x12, 0xa4, 0x42][i]; }); s.send(a, r.port, r.address); }); s.bind(0, '127.0.0.1', () => ok(s)); });
  const l = [await server(4000), await server(4000), await server(4001)], at = (s) => ['127.0.0.1', s.address().port]; let r = await outside(4, [at(l[0]), at(l[1])]); assert.deepEqual([r.answers, r.strict, r.ports[0]], [2, false, '203.0.113.7:4000']); r = await outside(4, [at(l[0]), at(l[2])]); assert.equal(r.strict, true); r = await outside(4, [['127.0.0.1', 9]], 300); assert.equal(r.answers, 0); l.forEach((s) => s.close());
});
test('through the relay, the check talks about the relay and not about the router', () => {
  const v = (o) => verdict({ ...base, strict: true, walled: false, relay: 'ok', ...o });
  assert.match(v({}).head, /looks fine/); assert.equal(v({}).fix, null); assert.ok(!v({}).list.some((x) => ['rt', 'fw', 'udp'].includes(x.k))); for (const relay of ['nopass', 'down']) assert.match(v({ relay }).head, /relay is not available/); assert.match(v({ helpers: 0 }).head, /helpers/); assert.match(v({ walled: true }).text, /newest version/); assert.match(v({ relay: null, walled: true }).head, /router/);
});
