// A call through the relay, with voice and camera, and its timer. node test/call-timer.mjs [exe or -] [folder for pictures]
import { Copy, finish, step, wait } from './copy.mjs'; import { Relay } from './relay-server.mjs';
const relay = await new Relay().open(), MIC = ['--mute-audio', '--use-fake-device-for-media-stream'], a = new Copy('mara', 9751, MIC), b = new Copy('theo', 9752, MIC);
const secs = (c, sel) => c.js(`(()=>{const t=document.querySelector(${JSON.stringify(sel + ' .timer')})?.textContent;return t?t.split(':').reduce((n,x)=>n*60+ +x,0):null})()`);
await finish([a, b], async () => {
  // What this PC itself says about where it is, before anything could filter it.
  const pcs = `(()=>{window.pcs=[];const P=RTCPeerConnection.prototype,s=P.setLocalDescription;P.setLocalDescription=function(){pcs.push(this);return s.apply(this,arguments)}})()`, told = `(()=>{const l=pcs.flatMap(p=>(p.localDescription?.sdp??'').split('\\r\\n').filter(x=>/^a=candidate:|^c=/.test(x)));return {relay:l.filter(x=>/typ relay/.test(x)).length,other:l.filter(x=>/typ (host|srflx|prflx)/.test(x)).length,local:l.filter(x=>/\\.local/.test(x)).length}})()`;
  for (const [c, x] of [[a, 'Mara'], [b, 'Theo']]) { await c.open(); await c.js(pcs); await c.type('.field input', x); await c.click('Continue'); }
  await a.click('Create or join a server'); await a.type('dialog input', 'Game Night'); await a.enter(); await a.until('!!document.querySelector(".comp")'); await a.click('Invite people'); const link = await a.js(`new Promise(r=>{const g=()=>{const t=document.querySelector('.inv-t code').textContent.trim();t.length>30?r(t):setTimeout(g,50)};g()})`); await a.click('Close');
  await b.click('Create or join a server'); await b.click('Join with a link'); await b.type('dialog input', link); await b.enter(); await b.until('!!document.querySelector(".comp")', 60000, 'joined'); await a.until('/Theo/.test(document.querySelector(".members").textContent)', 15000);
  await a.click('Lounge'); await wait(4000); if (await a.js('!!document.querySelector(".timer")')) throw new Error('runs while alone'); step('no timer while alone'); await b.until('/Mara/.test(document.querySelector(".inv")?.textContent)', 10000); await b.click('Lounge');
  for (const c of [a, b]) await c.until('sound.now.linked.size===1', 60000, 'hearing each other through the relay'); step('voice goes through the relay');
  await wait(5000); for (const sel of ['.ch', '.chead', '.vcard']) { const x = await secs(a, sel), y = await secs(b, sel); if (x == null || x < 4 || x > 60 || Math.abs(x - y) > 1) throw new Error(`${sel}: ${x} and ${y}`); step('same time on both PCs, ' + sel, `${x} ${y}`); }
  const was = relay.bytes; await a.click('Turn camera on'); await b.until('[...document.querySelectorAll(".tile video")].some(v=>v.videoWidth>0&&!v.paused)', 30000, 'the camera at the friend'); await wait(4000); step('camera through the relay, bytes', relay.bytes - was); await b.shot('t1 call');
  for (const c of [a, b]) { const t = await c.js(told); if (!t.relay || t.other || t.local) throw new Error('told more than the relay ' + JSON.stringify(t)); step(c.name + ' tells only places of the relay, also in a call', JSON.stringify(t)); }
  await b.click('Leave voice'); await a.until('!document.querySelector(".timer")', 10000, 'the timer ends'); step('ends when one is left');
});
