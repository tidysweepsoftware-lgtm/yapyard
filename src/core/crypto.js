// Keys, signatures and ids. Runs in the main process; the private key never reaches the window.
import crypto from 'node:crypto';

export const b64 = (buf) => Buffer.from(buf).toString('base64url');
export const unb64 = (s) => Buffer.from(String(s), 'base64url');
export const sha = (data) => crypto.createHash('sha256').update(data).digest();
export const rid = (bytes = 12) => b64(crypto.randomBytes(bytes));
/** 16-byte id made from the content itself, so nobody can swap the content. */
export const idOf = (text) => b64(sha(text).subarray(0, 16));

/* ---- a person's key (ECDSA P-256, the type the connection library also checks) ---- */
export function newIdentity() {
  const { privateKey } = crypto.generateKeyPairSync('ec', { namedCurve: 'P-256' });
  return privateKey.export({ format: 'jwk' });
}
export const pubOf = (jwk) => `${jwk.x}.${jwk.y}`;
export const isPub = (p) => typeof p === 'string' && /^[A-Za-z0-9_-]{43}\.[A-Za-z0-9_-]{43}$/.test(p);

export function signer(jwk) {
  const key = crypto.createPrivateKey({ key: jwk, format: 'jwk' });
  return (data) => crypto.sign('sha256', Buffer.from(data), { key, dsaEncoding: 'ieee-p1363' });
}
const keyCache = new Map();
export function verify(pub, data, sig) {
  try {
    if (!isPub(pub)) return false;
    let key = keyCache.get(pub);
    if (!key) {
      const [x, y] = pub.split('.');
      key = crypto.createPublicKey({ key: { kty: 'EC', crv: 'P-256', x, y }, format: 'jwk' });
      if (keyCache.size > 2000) keyCache.clear();
      keyCache.set(pub, key);
    }
    return crypto.verify('sha256', Buffer.from(data), { key, dsaEncoding: 'ieee-p1363' }, unb64(sig));
  } catch { return false; }
}

/** The id Trystero gives the same key. It proves ownership of it for every connection. */
const B62 = '0123456789ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz';
const uidCache = new Map();
export function userIdOf(pub) {
  if (uidCache.has(pub)) return uidCache.get(pub);
  let v = BigInt('0x' + sha(`trystero:uid:v1:${pub}`).toString('hex')) % (62n ** 22n), out = '';
  for (let i = 0; i < 22; i++) { out = B62[Number(v % 62n)] + out; v /= 62n; }
  uidCache.set(pub, out);
  return out;
}

/* ---- invite keys (Ed25519 made from the 16 bytes inside the link) ---- */
const PKCS8 = Buffer.from('302e020100300506032b657004220420', 'hex');
const inviteKey = (seed) => crypto.createPrivateKey({ key: Buffer.concat([PKCS8, sha(Buffer.concat([Buffer.from('invite:'), seed]))]), format: 'der', type: 'pkcs8' });
export const invitePub = (seed) => crypto.createPublicKey(inviteKey(seed)).export({ format: 'jwk' }).x;
export const inviteProof = (seed, srv, who) => b64(crypto.sign(null, Buffer.from(`join|${srv}|${who}`), inviteKey(seed)));
export function checkInvite(pub, srv, who, proof) {
  try {
    const key = crypto.createPublicKey({ key: { kty: 'OKP', crv: 'Ed25519', x: pub }, format: 'jwk' });
    return crypto.verify(null, Buffer.from(`join|${srv}|${who}`), key, unb64(proof));
  } catch { return false; }
}

/* ---- links: version, server id, meeting place, invite seed ---- */
// Since 1.0.20 the link also names the key of the person who made it, after a slash that older versions ignore. In Hidden
// from strangers the joiner asks exactly that person, through the mailbox (privacy.js).
export const makeLink = (srv, topic, seed, by) => `yapyard://join/${b64(Buffer.concat([Buffer.from([1]), unb64(srv), unb64(topic), seed]))}${by ? '/' + by : ''}`;
export function readLink(text) {
  const t = String(text).trim(), m = /(?:yapyard|p2pchat):\/\/join\/([A-Za-z0-9_-]{66})(?:\/([A-Za-z0-9_-]{43}\.[A-Za-z0-9_-]{43}))?(?![\w.-])/i.exec(t) ?? /([A-Za-z0-9_-]{66})(?:\/([A-Za-z0-9_-]{43}\.[A-Za-z0-9_-]{43}))?\/?\s*$/.exec(t); // people paste the whole message they got
  const raw = m && unb64(m[1]);
  if (!raw || raw.length !== 49 || raw[0] !== 1) return null;
  return { srv: b64(raw.subarray(1, 17)), topic: b64(raw.subarray(17, 33)), seed: b64(raw.subarray(33)), by: m[2] ?? null };
}

/* ---- private channels: one key per channel, locked for each reader ---- */
const pubKey = (pub) => { const [x, y] = pub.split('.'); return crypto.createPublicKey({ key: { kty: 'EC', crv: 'P-256', x, y }, format: 'jwk' }); };
export const newKey = () => crypto.randomBytes(32);
export function seal(key, data, about) {
  const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', key, iv).setAAD(Buffer.from(about));
  return b64(Buffer.concat([iv, c.update(data), c.final(), c.getAuthTag()]));
}
export function open(key, box, about) {
  try {
    const raw = unb64(box), d = crypto.createDecipheriv('aes-256-gcm', key, raw.subarray(0, 12), { authTagLength: 16 }).setAAD(Buffer.from(about));
    d.setAuthTag(raw.subarray(-16)); return Buffer.concat([d.update(raw.subarray(12, -16)), d.final()]);
  } catch { return null; }
}
/** The key two people share. Both sides compute the same one from their own private key. */
export function pairKeys(jwk) {
  const mine = crypto.createPrivateKey({ key: jwk, format: 'jwk' }), cache = new Map();
  return (pub) => { if (!cache.has(pub)) cache.set(pub, Buffer.from(crypto.hkdfSync('sha256', crypto.diffieHellman({ privateKey: mine, publicKey: pubKey(pub) }), '', 'p2pchat-pair-1', 32))); return cache.get(pub); };
}
