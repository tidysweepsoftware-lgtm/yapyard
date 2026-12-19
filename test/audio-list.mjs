// Prints the microphones and speakers Windows reports, and how long asking takes. Opens nothing.
import { audioNow } from '../src/main/audio.js';
const t = performance.now(); const s = await audioNow(); const first = performance.now() - t; let sum = 0; for (let i = 0; i < 50; i++) { const a = performance.now(); await audioNow(); sum += performance.now() - a; }
console.log(JSON.stringify({ mics: s.mics.map((x) => [x.name, x.mute, x.id === s.mic]), outs: s.outs.map((x) => [x.name, x.mute, x.id === s.out]) }, null, 1), 'first', Math.round(first), 'ms, then', (sum / 50).toFixed(2), 'ms, memory', Math.round(process.memoryUsage().rss / 1e6));
