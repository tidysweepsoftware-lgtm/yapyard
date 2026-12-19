import assert from 'node:assert/strict'; import test from 'node:test'; import { Help, safeIce } from '../src/main/help.js';
const ice = [{ urls: ['turn:turn.cloudflare.com:3478?transport=udp'], username: 'u', credential: 'c' }], ok = (o, status = 200) => new Response(JSON.stringify(o), { status });
const make = (answer, o = {}) => { const s = { kept: o.kept ?? null, asked: [], t: 1e12 }; s.h = new Help({ urls: ['https://one', 'https://two'], now: () => s.t, load: () => s.kept, save: (p) => { s.kept = p; }, fetch: async (u) => { s.asked.push(u); return answer(u); } }); return s; };
test('only relays of the known company are used', () => {
  const s = (u) => safeIce([{ urls: u, username: 'u', credential: 'c' }]).length;
  assert.equal(s('turn:turn.cloudflare.com:3478?transport=udp'), 1); assert.equal(s(['turns:turn.cloudflare.com:443?transport=tcp']), 1);
  for (const bad of ['turn:evil.example:3478', 'turn:turn.cloudflare.com.evil.example:3478', 'turn:evil.example?x=turn.cloudflare.com', 'stun:turn.cloudflare.com:3478', 'turn:turn.cloudflare.com@evil.example', 'turn:1.2.3.4', 7, null]) assert.equal(s(bad), 0, String(bad));
  assert.deepEqual(safeIce('x'), []); assert.deepEqual(safeIce([null, { urls: 'turn:turn.cloudflare.com' }]), []);
});
test('uses the second address when the first is gone', async () => { const s = make((u) => { if (u.startsWith('https://one')) throw new Error('gone'); return ok({ ice, secs: 172800 }); }); await s.h.renew(); assert.equal(s.asked.length, 2); assert.equal(s.h.pass.ice.length, 1); assert.equal(s.h.why, ''); });
test('a pass of a stranger who took over an address is refused', async () => { const s = make(() => ok({ ice: [{ urls: 'turn:evil.example:3478', username: 'u', credential: 'c' }], secs: 172800 })); await s.h.renew(); assert.equal(s.h.pass, null); assert.equal(s.h.why, 'away'); });
test('a kept pass carries people through an outage, also after a restart', async () => {
  let up = true; const s = make(() => up ? ok({ ice, secs: 172800 }) : ok({ error: 'full' }, 503)); await s.h.renew(); const n = s.asked.length; await s.h.renew(); assert.equal(s.asked.length, n, 'not asked again at once');
  up = false; s.t += 13 * 3600e3; await s.h.renew(); assert.equal(s.h.why, 'full'); assert.ok(s.h.pass); const again = make(() => ok({}, 500), { kept: s.kept }); again.t = s.t; assert.ok(again.h.pass); again.t += 36 * 3600e3; assert.equal(again.h.pass, null);
});
