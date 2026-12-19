// Sits in the microphone's path. Hands sound to the noise canceling thread in steps and plays back what returns.
class Clean extends AudioWorkletProcessor {
  constructor({ processorOptions: { hop } }) {
    super(); this.hop = hop; this.buf = new Float32Array(hop); this.at = 0; this.line = []; this.have = 0; this.pos = 0; this.go = false; this.on = true;
    this.port.onmessage = ({ data }) => { if (data.stop) this.on = false; else { this.out = data.port; this.out.onmessage = ({ data: y }) => { this.line.push(y); this.have += y.length; while (this.have > this.hop * 5) { this.have -= this.line.shift().length - this.pos; this.pos = 0; } }; } };
  }
  process([i], [o]) {
    const x = i[0], y = o[0]; if (!this.out) return this.on;
    for (let k = 0; k < y.length; k++) { this.buf[this.at++] = x ? x[k] : 0; if (this.at === this.hop) { this.out.postMessage(this.buf, [this.buf.buffer]); this.buf = new Float32Array(this.hop); this.at = 0; } }
    // Wait for a little more than one step, so a late answer is not heard as a gap.
    if (!this.go && this.have >= this.hop + 256) this.go = true;
    if (this.go) for (let k = 0; k < y.length; k++) { if (!this.have) { this.go = false; break; } y[k] = this.line[0][this.pos++]; this.have--; if (this.pos === this.line[0].length) { this.line.shift(); this.pos = 0; } }
    return this.on;
  }
}
registerProcessor('clean', Clean);
