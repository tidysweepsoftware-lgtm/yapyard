// Talks to Yapyard's small helper server: GIF searches, and passes for the relay that keeps IP addresses hidden.
// The passes are kept for later, so nobody notices when the server is away for a day.
const HOUR = 3600e3, EARLY = 12 * HOUR;
/** The first address belongs to the Cloudflare account and cannot run out. The second one is the own domain. */
/** The relay costs money once many people use it, so it is off for now: people connect directly, like in 1.0.7. Only GIF searches use the server. */
export const RELAY = false;
export const HELP = { urls: ['https://yapyard.yapyard-helper.workers.dev', 'https://yapyard.tidysweepsoftware.com'], hosts: ['turn.cloudflare.com'] };

/** Only relays of the known company are used. Otherwise someone who takes over an address could send everyone through a PC of their own and read their IP addresses. */
export function safeIce(l, hosts = HELP.hosts) {
  return (Array.isArray(l) ? l : []).slice(0, 8).map((s) => ({ urls: [s?.urls].flat().filter((u) => typeof u === 'string' && hosts.includes(/^turns?:([a-z0-9.-]+)(:\d{1,5})?(\?transport=(udp|tcp))?$/i.exec(u)?.[1]?.toLowerCase())).slice(0, 12), username: String(s?.username ?? '').slice(0, 1000), credential: String(s?.credential ?? '').slice(0, 1000) })).filter((s) => s.urls.length && s.username && s.credential);
}

export class Help {
  /** @param o { fetch, load, save, onChange, urls, hosts } load and save keep the pass on this PC */
  constructor(o) { Object.assign(this, { urls: HELP.urls, hosts: HELP.hosts, onChange: () => {}, now: Date.now, ...o }); this.why = ''; this.tries = 0; const p = this.load(); this.kept = p && Number.isFinite(p.until) && Number.isFinite(p.at) ? { at: p.at, until: p.until, ice: safeIce(p.ice, this.hosts) } : null; }
  /** Asks one address after the other until one answers. */
  async ask(path) {
    let last = { error: 'away' };
    for (const url of this.urls) try {
      const r = await this.fetch(url + path, { credentials: 'omit', redirect: 'error', signal: AbortSignal.timeout(8000) }), j = await r.json();
      if (r.ok) return j; last = { error: typeof j?.error === 'string' ? j.error : 'away' };
    } catch { /* the next address */ }
    return last;
  }
  get pass() { const p = this.kept; return p?.ice.length && p.until - this.now() > 5 * 60e3 ? p : null; }
  async renew(force) {
    if (this.busy) return this.busy; if (!force && this.pass && this.now() - this.pass.at < EARLY) return;
    return this.busy = (async () => {
      const j = await this.ask('/pass'), ice = safeIce(j.ice, this.hosts), secs = Math.min(Number(j.secs) || 0, 48 * 3600);
      if (ice.length && secs > 600) { this.kept = { at: this.now(), until: this.now() + secs * 1000, ice }; this.why = ''; this.tries = 0; this.save(this.kept); } else { this.why = j.error ?? 'away'; this.tries++; }
      this.busy = null; this.onChange();
    })();
  }
  /** Soon again at first, then every ten minutes. With a pass in hand there is no hurry. */
  start() { const go = async () => { await this.renew().catch(() => {}); this.timer = setTimeout(go, this.why ? Math.min(20e3 * 2 ** Math.min(this.tries - 1, 5), 600e3) : 600e3); this.timer.unref?.(); }; return go(); }
  stop() { clearTimeout(this.timer); }
  gifs(words) { return this.ask('/gifs' + (words ? '?q=' + encodeURIComponent(words) : '')); }
}
