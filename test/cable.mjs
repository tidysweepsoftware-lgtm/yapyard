// A slow or bad cable between two copies on this PC. Everything the first copy sends over WebRTC passes through here.
import dgram from 'node:dgram';
export const line = { mbps: 0, loss: 0, delay: 0, queue: 250, sent: 0, dropped: 0 }; // 0 = as fast as it goes; queue in ms
const ports = new Map(), socks = [];
async function bind() { const s = dgram.createSocket({ type: 'udp4', recvBufferSize: 4 << 20, sendBufferSize: 4 << 20 }); await new Promise((r) => s.bind(0, '0.0.0.0', r)); s.on('error', () => {}); socks.push(s); return s; }
let free = 0; // when the cable has finished what is already in it
function forward(size, go) {
  if (Math.random() * 100 < line.loss) { line.dropped++; return; } const t = performance.now(); let at = t;
  if (line.mbps) { at = Math.max(t, free); if (at - t > line.queue) { line.dropped++; return; } free = at + size * 8 / (line.mbps * 1000); at = free; }
  line.sent += size; const ms = at - t + line.delay; ms < 1 ? go() : setTimeout(go, ms);
}
/** A port of the cable that leads to this address. */
async function port(ip, p) {
  const key = ip + ':' + p; if (ports.has(key)) return ports.get(key); const front = await bind(), backs = new Map(); ports.set(key, front.address().port);
  front.on('message', async (d, from) => { const k = from.address + ':' + from.port; let b = backs.get(k); if (!b) { b = bind().then((s) => { s.on('message', (x) => line.delay ? setTimeout(() => front.send(x, from.port, from.address), line.delay) : front.send(x, from.port, from.address)); return s; }); backs.set(k, b); } const s = await b; forward(d.length, () => s.send(d, p, ip)); });
  return ports.get(key);
}
const HOOK = (first) => `(()=>{const P=RTCPeerConnection.prototype,sr=P.setRemoteDescription,ai=P.addIceCandidate,ask={};let n=0;window.cableIs=(i,p)=>ask[i](p);
  const one=async c=>{const f=c.split(' ');if(${!first}||!/^udp$/i.test(f[2])||!/^\\d+\\.\\d+\\.\\d+\\.\\d+$/.test(f[4])||f[7]!=='host')return null;const i=++n,p=new Promise(r=>ask[i]=r);cable(JSON.stringify([i,f[4],+f[5]]));f[5]=await p;return f.join(' ')};
  P.setRemoteDescription=async function(d){if(d?.sdp){const o=[];for(const l of d.sdp.split('\\r\\n')){if(l.startsWith('a=candidate:')){const x=await one(l);if(x)o.push(x)}else o.push(l)}d={type:d.type,sdp:o.join('\\r\\n')}}return sr.call(this,d)};
  P.addIceCandidate=async function(c){if(!c?.candidate)return;const x=await one(c.candidate);if(x)return ai.call(this,{candidate:x,sdpMid:c.sdpMid,sdpMLineIndex:c.sdpMLineIndex})}})()`;
/** Call before the copies meet. The first one sends through the cable, and the second only answers. */
export async function plug(a, b) {
  for (const c of [a, b]) {
    if (c === a) { await c.cmd('Runtime.addBinding', { name: 'cable' }); const was = c.ws.onmessage; c.ws.onmessage = (m) => { const d = JSON.parse(m.data); if (d.method === 'Runtime.bindingCalled') { const [i, ip, p] = JSON.parse(d.params.payload); port(ip, p).then((x) => c.js(`cableIs(${i},${x})`)); } else was(m); }; }
    await c.cmd('Page.enable'); await c.cmd('Page.addScriptToEvaluateOnNewDocument', { source: HOOK(c === a) }); await c.cmd('Page.reload'); await new Promise((r) => setTimeout(r, 1500)); await c.until('document.querySelector("#app")?.children.length > 0', 15000);
  }
}
export const unplug = () => socks.forEach((s) => s.close());
