// Sits in the microphone's path. Hands sound to the noise canceling thread in steps and plays back what returns.
class Clean extends AudioWorkletProcessor {
  constructor({ processorOptions: { hop, phone } }) {
    super(); this.hop = hop; this.buf = new Float32Array(hop); this.at = 0; this.line = []; this.have = 0; this.pos = 0; this.go = false; this.on = true; this.gaps = 0; this.margin = 256; this.phone = !!phone;
    this.port.onmessage = ({ data }) => { if (data.stop) this.on = false; else { this.out = data.port; this.out.onmessage = ({ data: y }) => { this.line.push(y); this.have += y.length; while (this.have > this.hop * 5) { this.have -= this.line.shift().length - this.pos; this.pos = 0; } }; } };
  }
  process([i], [o]) {
    const x = i[0], y = o[0]; if (!this.out) return this.on;
    for (let k = 0; k < y.length; k++) { this.buf[this.at++] = x ? x[k] : 0; if (this.at === this.hop) { this.out.postMessage(this.buf, [this.buf.buffer]); this.buf = new Float32Array(this.hop); this.at = 0; } }
    // Wait for a little more than one step, so a late answer is not heard as a gap. Phones only: they run the sound in big
    // chunks, and the answer cannot come back inside one, so each gap makes this margin larger, up to three steps (about
    // 30 ms more delay), until the voice flows. On a PC it stays as it always was.
    if (!this.go && this.have >= this.hop + this.margin) this.go = true;
    if (this.go) for (let k = 0; k < y.length; k++) { if (!this.have) { this.go = false; if (this.phone) { this.gaps++; this.margin = Math.min(this.margin + 256, this.hop * 3); } break; } y[k] = this.line[0][this.pos++]; this.have--; if (this.pos === this.line[0].length) { this.line.shift(); this.pos = 0; } }
    // Phones, every two seconds: how often the cleaned voice ran dry. Each time is a gap the others hear as choppy, robotic
    // sound, also when the average speed looks fine.
    if (this.phone && (this.blocks = (this.blocks ?? 0) + 1) === 750) { this.port.postMessage({ gaps: this.gaps, full: this.margin >= this.hop * 3 }); this.gaps = 0; this.blocks = 0; }
    return this.on;
  }
}
registerProcessor('clean', Clean);
