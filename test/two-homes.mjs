// What people see when their networks do or do not let a direct connection through.
// node test/two-homes.mjs [exe or -] [folder for pictures] [normal | blocked | internet]
// blocked: no direct path works. internet: only paths over the public address, as between two homes (needs a router that can loop back).
import { Copy, finish, step, wait } from './copy.mjs';
const way = process.argv[4] ?? 'blocked', a = new Copy('mara', 9401), b = new Copy('theo', 9402), all = [a, b];
const keep = { normal: 'true', blocked: 'false', internet: "/ typ srflx /.test(l)" }[way];
const HOOK = `(()=>{window.way=${JSON.stringify(way)};window.cands=[];const P=RTCPeerConnection.prototype,sr=P.setRemoteDescription,ai=P.addIceCandidate,ok=l=>!window.way||(${keep});
  P.setRemoteDescription=function(d){(window.pcs??=[]).push(this);if(d?.sdp)d={type:d.type,sdp:d.sdp.split('\\r\\n').filter(l=>{if(!l.startsWith('a=candidate:'))return true;cands.push(l.split(' typ ')[1].split(' ')[0]);return ok(l)}).join('\\r\\n')};return sr.call(this,d)};
  P.addIceCandidate=function(c){const l=c?.candidate;if(l){cands.push(l.split(' typ ')[1].split(' ')[0]);if(!ok(l))return Promise.resolve()}return ai.call(this,c)}})()`;
const start = async (c, name, col) => { await c.open(); await c.cmd('Page.enable'); await c.cmd('Page.addScriptToEvaluateOnNewDocument', { source: HOOK }); await c.cmd('Page.reload'); await c.until('!!window.way&&document.querySelector("#app")?.children.length>0', 15000); await c.type('.field input', name); await c.click(col); await c.click('Continue'); await c.click('Create or join a server'); };
const card = (c) => c.js('document.querySelector(".vcard")?.innerText.replace(/\\n/g," / ")');
await finish(all, async () => {
  await start(a, 'Mara', 'Orange'); await a.type('dialog input', 'Game Night'); await a.enter(); await a.until('!!document.querySelector(".comp")');
  await a.click('Invite people'); const link = await a.js(`new Promise(r=>{const g=()=>{const t=document.querySelector('.inv-t code').textContent.trim();t.length>30?r(t):setTimeout(g,50)};g()})`); await a.click('Close');
  const t = Date.now(); await start(b, 'Theo', 'Green'); await b.click('Join with a link'); await b.type('dialog input', link); await b.enter();
  if (way !== 'blocked') {
    await b.until('!!document.querySelector(".comp")', 60000, 'joined'); step('joined after ms', Date.now() - t); await a.say('hello'); await b.sees('hello', 9000); await b.until('/Direct, /.test(document.querySelector(".vcard").innerText)', 9000);
    step('path used', await b.js(`(async()=>{const l=[];for(const p of window.pcs??[]){const r=[...(await p.getStats()).values()],x=r.find(q=>q.type==='candidate-pair'&&q.nominated&&q.state==='succeeded');if(x)l.push(r.find(q=>q.id===x.localCandidateId)?.candidateType+' to '+r.find(q=>q.id===x.remoteCandidateId)?.candidateType)}return l.join()})()`)); step('paths offered', JSON.stringify(await b.js('cands.reduce((o,x)=>(o[x]=(o[x]??0)+1,o),{})'))); step('cards', await card(a) + ' | ' + await card(b));
    if (/not connect/.test(await card(a) + await card(b))) throw new Error('false alarm');
  } else {
    await b.until('/Looking for someone/.test(document.body.innerText)', 9000); for (const c of all) { await c.until('/could not connect/i.test(document.body.innerText)', 120000, 'a clear message'); step(c.name + ' is told after ms', Date.now() - t); await c.shot('blocked ' + c.name); }
    step('cards', await card(a) + ' | ' + await card(b));
    if (process.argv[5]) { let gone = 0; const n = +process.argv[5]; for (let i = 0; i < n; i += 5) { await wait(5000); for (const c of all) if (!await c.js('/could not connect/i.test(document.body.innerText)')) gone++; } step('seconds blocked', n + ', looks without the message: ' + gone); }
    // The path opens again, for example on another network.
    for (const c of all) await c.js('window.way=""'); const s = Date.now(); await b.until('!!document.querySelector(".comp")', 150000, 'joined afterwards'); step('connects by itself after ms', Date.now() - s); await a.until('/Direct/.test(document.querySelector(".vcard").innerText)', 20000); await wait(5000);
    for (const c of all) if (await c.js('/could not connect/i.test(document.body.innerText)')) throw new Error('message stays'); step('message is gone');
  }
  step('reports', all.map((c) => c.log.filter((l) => /peer-connect-failed/.test(l)).length).join());
});
