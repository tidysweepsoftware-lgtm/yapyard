// The mailbox: short locked letters (join and trust requests, see core/privacy.js) through the public Nostr helpers that
// already help devices find each other. No connection is made to the other person, so neither side learns an address.
// The helpers see only a locked text under a random-looking label, and a throwaway signing key made for each letter.
// Letters are not kept by the helpers: the other device must be online. The core sends again every minute until it is.
import { defaultRelayUrls } from 'trystero';
import { getRelays } from '@trystero-p2p/core';
import { schnorr } from '@noble/secp256k1';

const hex = (b) => Array.from(b, (x) => x.toString(16).padStart(2, '0')).join('');
const now = () => Math.floor(Date.now() / 1e3);
/** The same kind as the connection library would use for this label: helpers that pass its messages on pass these too. */
const kindOf = (tag) => { let h = 2166136261; for (let i = 0; i < tag.length; i++) h = Math.imul(h ^ tag.charCodeAt(i), 16777619); return (h >>> 0) % 1e4 + 2e4; };
const label = (tag) => 'yapyard-box-' + tag;
let tags = [], got = null; const seen = new Set(), SUB = 'yb' + Math.random().toString(36).slice(2, 10);
/** The 5 helpers the connection library picks for Yapyard, so both sides always share them. Own connections, so the
 *  mailbox also works while no meeting place is joined (Hidden from strangers, nobody trusted yet). */
let urls = [], socks = new Map();
export function setup(appId) { urls = getRelays({ appId }, defaultRelayUrls, 5, true); for (const u of urls) open(u); }

async function event(tag, content) {
  const { secretKey: key, publicKey } = schnorr.keygen(), pubkey = hex(publicKey), x = label(tag);
  const p = { kind: kindOf(x), tags: [['x', x]], created_at: now(), content, pubkey };
  const id = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(JSON.stringify([0, p.pubkey, p.created_at, p.kind, p.tags, p.content]))));
  return JSON.stringify(['EVENT', { ...p, id: hex(id), sig: hex(await schnorr.signAsync(id, key)) }]);
}
function ask(ws) {
  if (!tags.length || ws?.readyState !== 1) return; const x = tags.map(label);
  ws.send(JSON.stringify(['REQ', SUB, { kinds: [...new Set(x.map(kindOf))], '#x': x, since: now() - 60 }]));
}
/** One helper; when it drops, it is tried again after 5 s, then longer, up to 5 minutes. */
function open(url, wait = 5000) {
  let ws; try { ws = new WebSocket(url); } catch { return; } socks.set(url, ws);
  ws.onopen = () => { wait = 5000; ask(ws); };
  ws.onmessage = (e) => {
    try {
      const m = JSON.parse(e.data); if (m[0] !== 'EVENT' || m[1] !== SUB || typeof m[2]?.content !== 'string') return;
      const ev = m[2], tag = tags.find((t) => ev.tags?.some((x) => x[0] === 'x' && x[1] === label(t))); if (!tag || seen.has(ev.id)) return;
      seen.add(ev.id); if (seen.size > 5000) seen.clear(); got?.(tag, ev.content);
    } catch {}
  };
  ws.onclose = () => { if (socks.get(url) === ws) setTimeout(() => open(url, Math.min(wait * 2, 300_000)), wait); };
}
/** For the Connection page and tests: how many of the mailbox helpers are open. */
export const state = () => ({ open: [...socks.values()].filter((w) => w.readyState === 1).length, all: urls.length });

/** Listens to these mailboxes from now on. `fn(tag, text)` gets each letter once. */
export function listen(list, fn) { tags = list.filter((t) => typeof t === 'string'); got = fn; for (const ws of socks.values()) ask(ws); }
/** Posts a letter to every helper that is open. */
export async function post(tag, text) { const m = await event(tag, text); for (const ws of socks.values()) if (ws.readyState === 1) try { ws.send(m); } catch {} }
