// The Friends page and Add everyone as friends, in three hidden copies (Direct, so joining with an invite makes friends).
// node test/friends-screen.mjs [exe or -] [folder for pictures]
import { Copy, finish, step } from './copy.mjs';
process.env.P2PCHAT_UNSEEN = '1'; process.env.P2PCHAT_ROUTER = JSON.stringify({ at: 'http://127.0.0.1:9/', client: '127.0.0.1' }); process.env.P2PCHAT_MODE = 'direct';
const a = new Copy('mara', 9741, ['--mute-audio']), b = new Copy('theo', 9742, ['--mute-audio']), c = new Copy('lena', 9743, ['--mute-audio']);
const byText = (sel, t) => `[...document.querySelectorAll(${JSON.stringify(sel)})].find(x=>x.textContent.includes(${JSON.stringify(t)}))`;
const ppl = (p) => p.js(`host.call('privacy').then(v=>v.people.map(x=>x.name+':'+(x.me?1:0)+(x.them?1:0)).sort().join(' '))`);
await finish([a, b, c], async () => {
  await a.open(); await a.type('.field input', 'Mara'); await a.click('Continue'); await a.click('Create or join a server'); await a.type('dialog input', 'Game Night'); await a.enter(); await a.until('!!document.querySelector(".comp")');
  for (const [p, n] of [[b, 'Theo'], [c, 'Lena']]) { await a.click('Invite people'); const link = await a.js(`new Promise(r=>{const g=()=>{const t=document.querySelector('.inv-t code').textContent.trim();t.length>30?r(t):setTimeout(g,50)};g()})`); await a.click('Close');
    await p.open(); await p.type('.field input', n); await p.click('Continue'); await p.click('Create or join a server'); await p.click('Join with a link'); await p.type('dialog input', link); await p.enter(); await p.until('!!document.querySelector(".comp")', 90000, n + ' joined'); }
  await a.until(`host.call('privacy').then(v=>v.people.filter(x=>x.me&&x.them).length===2)`, 20000, 'joiners are friends'); step('joining with the invite made friends: ' + await ppl(a));
  // Theo asks the whole server; Lena gets one request and accepts.
  await b.js('document.querySelector(".shead .sname").click()'); await b.js(`${byText('.menu button', 'Add everyone as friends')}.click()`); await b.until(`!!${byText('dialog button', 'Send friend requests')}`, 4000, 'the question'); await b.shot('f1-add-everyone'); await b.click('Send friend requests');
  await b.until(`!!${byText('.toast', 'Sent 1 friend request')}`, 4000, 'the toast'); step('Theo sent 1 request (Mara is a friend already)');
  await c.until(`!!${byText('.upd', 'sent you a friend request')}`, 20000, 'Lena sees it'); await c.shot('f2-request'); await c.js(`${byText('.upd button', 'Accept')}.click()`);
  await b.until(`host.call('privacy').then(v=>v.people.filter(x=>x.me&&x.them).length===2)`, 20000, 'Theo and Lena friends'); step('accepted: ' + await ppl(b));
  await b.js('document.querySelector(".srv.home").click()'); await b.until(`!!document.querySelector('.main.friends')`, 4000, 'the Friends page'); await b.shot('f3-friends-page'); step('Friends page shows ' + await b.js(`document.querySelectorAll('.friends .row.pc').length`) + ' rows');
});
