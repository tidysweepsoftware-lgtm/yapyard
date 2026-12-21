// Hidden from strangers with real app copies and the real public helpers (no relay). Mara makes a server. Theo joins with
// her link: a locked letter asks her, nothing connects before her yes. Eve has a copy of the same link: Mara refuses, and
// Eve must never receive a single address of anyone. Never prints an address.
import { Copy, finish, step, wait } from './copy.mjs';
const a = new Copy('mara', 9761, ['--mute-audio']), b = new Copy('theo', 9762, ['--mute-audio']), c = new Copy('eve', 9763, ['--mute-audio']);
for (const x of [a, b, c]) x.mode = 'hidden';
// Everything the other side sends about where it can be reached, word for word.
const spy = `(()=>{if(window.lines)return;window.lines=[];const read=(t)=>{for(const l of String(t).split(/\\r?\\n/))if(/^(a=)?candidate:|^[co]=/.test(l))lines.push(l)};const P=RTCPeerConnection.prototype,s=P.setRemoteDescription,c=P.addIceCandidate;P.setRemoteDescription=function(d){read(d?.sdp);return s.apply(this,arguments)};P.addIceCandidate=function(x){read(x?.candidate);return c.apply(this,arguments)}})()`;
const kinds = async (x) => { const l = await x.js('lines'); const out = { all: l.filter((y) => y.includes('candidate:')).length, relay: 0, shown: 0, behind: 0 }; for (const y of l) { if (/typ relay/.test(y)) { out.relay++; if (!/raddr (0\.0\.0\.0|::) rport 0/.test(y) && /raddr/.test(y)) out.behind++; } else if (mine.some((m) => y.toLowerCase().includes(m)) || /typ (host|srflx|prflx)/.test(y)) out.shown++; } return out; };
const name = async (x, n) => { await x.open(); await x.js(spy); await x.type('.field input', n); await x.click('Continue'); }, join = async (x, link) => { await x.click('Create or join a server'); await x.click('Join with a link'); await x.type('dialog input', link); await x.enter(); };
const must = (ok, t, x = '') => { if (!ok) throw new Error(t + ' ' + JSON.stringify(x)); step(t, x ? JSON.stringify(x) : ''); };
await finish([a, b, c], async () => {
  await name(a, 'Mara'); await a.click('Create or join a server'); await a.type('dialog input', 'Game Night'); await a.enter(); await a.until('!!document.querySelector(".comp")');
  await a.click('Invite people'); const link = await a.js(`new Promise(r=>{const g=()=>{const t=document.querySelector('.inv-t code').textContent.trim();t.length>30?r(t):setTimeout(g,50)};g()})`); await a.click('Close');
  must(/\/[A-Za-z0-9_-]{43}\.[A-Za-z0-9_-]{43}/.test(link), 'the link names the person who made it');
  await name(b, 'Theo'); await join(b, link); await b.until('/Waiting for a yes/.test(document.body.innerText)', 15000, 'Theo waits'); await b.shot('h1 waiting');
  must((await kinds(b)).all === 0 && (await kinds(a)).all === 0, 'nothing connected before the yes');
  await a.until('/Theo wants to join/.test(document.body.innerText)', 150000, 'the letter reaches Mara through the public helpers'); await a.shot('h2 asked'); step('Mara is asked');
  await a.click('Let in'); await b.until('!!document.querySelector(".comp")', 120000, 'Theo is let in'); step('Theo is in');
  await a.say('hello Theo'); await b.sees('hello Theo', 30000); await b.say('hi Mara'); await a.sees('hi Mara', 30000); step('they talk');
  await name(c, 'Eve'); await join(c, link); await a.until('/Eve wants to join/.test(document.body.innerText)', 150000, 'Eve asks too'); await a.click('Refuse'); step('Mara refuses Eve');
  await wait(30000); const k = await kinds(c); must(k.all === 0, 'Eve, with a copied link, received no address of anyone', k);
  must(!(await c.js('!!document.querySelector(".comp")')), 'and is not in');
  await b.say('Eve cannot read this'); await a.sees('Eve cannot read this', 30000); await a.shot('h3 after');
});
