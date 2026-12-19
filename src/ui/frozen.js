// Windows can lose a running screen capture without telling anyone, for example when its capture service crashes. The stream then shows the last picture for ever.
// So the picture that is sent is compared with a fresh look at the same screen or window: when only the fresh one moves on, the capture is started again.
const far = (a, b, limit, many) => { if (a.length !== b.length) return true; let n = 0; for (let i = 0; i < a.length; i++) if (Math.abs(a[i] - b[i]) > limit && ++n >= many) return true; return false; };
export class Frozen {
  /** `frame()` gives the picture that is sent, or null when no new one came. `source()` gives a small fresh look, or null. `repair()` starts the capture again. */
  constructor({ frame, source, repair }) { Object.assign(this, { frame, source, repair }); this.sent = null; this.fresh(); }
  fresh() { this.seen = null; this.hits = this.tries = this.calm = 0; }
  async moved() { const f = await this.frame(); if (!f || (this.sent && !far(f, this.sent, 2, 1))) return false; this.sent = f; this.fresh(); return true; }
  /** One look. Answers how many milliseconds to wait until the next one. */
  async step() {
    if (await this.moved() || !this.sent) return 2000;
    const t = await this.source(); if (!t) return 4000;
    if (!this.seen) { this.seen = t; return 2000; }
    if (!far(t, this.seen, 24, 8)) return Math.min(10000, 2000 + 1000 * this.calm++); // a still screen is fine
    if (await this.moved()) return 2000; // it was only a moment behind
    if (++this.hits < 2) return 1000;
    if (this.tries >= 5) return 10000;
    this.hits = 0; this.seen = null; this.tries++; await this.repair(); return 3000 * this.tries;
  }
}
