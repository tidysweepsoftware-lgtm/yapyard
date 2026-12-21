// The first minutes of two new people: the host sees the intro, makes a server and invites, the friend arrives with the copied invitation.
// Every "Show me" is followed to its end by clicking only what it points at. Nothing is shown on the screen or heard.
// node test/first-time.mjs [exe or -] [folder for pictures]
import { Copy, finish, step, wait } from './copy.mjs'; process.env.P2PCHAT_UNSEEN = '1'; process.env.P2PCHAT_ROUTER = JSON.stringify({ at: 'http://127.0.0.1:9/', client: '127.0.0.1' });
const fake = ['--use-fake-device-for-media-stream', '--mute-audio'], a = new Copy('mara', 9771, fake), b = new Copy('theo', 9772, fake), must = (x, m) => { if (!x) throw new Error(m); };
const says = (c) => c.js(`(()=>{const g=document.querySelector('.guide:popover-open');if(!g)return null;const r=g.firstChild.getBoundingClientRect(),w=g.lastChild.getBoundingClientRect();return{x:g.querySelector('p').textContent,n:g.querySelector('small').textContent,b:g.querySelector('button').textContent,ring:!g.firstChild.hidden,cx:r.left+r.width/2,cy:r.top+r.height/2,in:w.left>=0&&w.top>=0&&w.right<=innerWidth&&w.bottom<=innerHeight,apart:w.left>=r.right||w.right<=r.left||w.top>=r.bottom||w.bottom<=r.top}})()`);
const press = async (c, x, y) => { await c.cmd('Input.dispatchMouseEvent', { type: 'mouseMoved', x, y }); for (const type of ['mousePressed', 'mouseReleased']) await c.cmd('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 }); };
/** Follows the pointing ring with a real mouse. `last` false: stops before the final click. */
const follow = async (c, name, { pic, last = true, fill } = {}) => {
  const seen = []; let was = '';
  for (let i = 0; i < 12; i++) {
    let g = null; for (let k = 0; k < 60; k++) { g = await says(c); if (!g && was) break; if (g && g.x !== was) break; await wait(100); } if (!g) break; must(g.x !== was, `${name}: stuck at "${was}"`); await wait(200); g = await says(c); if (!g) break;
    must(g.ring, `${name}: nothing to point at after ${seen.join(' > ')}`); must(g.in && g.apart, `${name}: the words are in a bad place: ${JSON.stringify(g)}`); seen.push(g.n || '1'); was = g.x; if (pic) await c.shot(`${pic} ${i + 1}`);
    if (g.b === 'Done') { if (fill) await fill(); if (last) { await press(c, g.cx, g.cy); await wait(400); must(!await says(c), `${name}: still there after the last click`); } else { await c.js(`document.querySelector('.guide button').click()`); await wait(200); must(!await says(c), name + ': Done does not close it'); } step('Show me: ' + name, seen.join(', ')); return; }
    await press(c, g.cx, g.cy);
  }
  throw new Error(`${name}: never reached its end, ${seen.join(' > ')}`);
};
const clean = async (c) => { await c.js(`document.querySelectorAll('dialog[open]').forEach(d=>d.close())`); await wait(150); await c.js(`document.querySelector('.full .dh [aria-label^="Close"]')?.click()`); await wait(150); };
const show = async (c, topic, o) => { await clean(c); await c.click('How to'); await c.click('Show me: ' + topic); await follow(c, topic, o); };
await finish([a, b], async () => {
  a.tour = true; await a.open(); await a.shot('01 welcome'); await a.type('.field input', 'Mara'); await a.click('Continue'); await a.until('!!document.querySelector(".intro")'); await wait(900);
  for (let i = 1; i <= 6; i++) { await a.shot('01 intro ' + i); must(await a.js(`(()=>{const b=document.querySelector('.icard').getBoundingClientRect(),o=[...document.querySelectorAll('.itext,.iscene,.sc')].filter(e=>e.scrollWidth>e.clientWidth+1||e.scrollHeight>e.clientHeight+1);return !o.length&&b.bottom<=innerHeight})()`), 'the intro does not fit, page ' + i); await a.click(i < 6 ? 'Next' : 'Start'); await wait(700); }
  step('the intro, six pages, the last about privacy'); await a.until('!!document.querySelector(".starts")'); await a.shot('02 start'); step('welcome, then the start page');
  await a.js(`[...document.querySelectorAll('.big')].find(b=>/Make a place/.test(b.textContent)).click()`); await a.type('dialog input', 'Game Night'); await a.enter(); await a.until('!!document.querySelector(".comp")'); await wait(400); await a.shot('03 new server');
  await show(a, 'Invite a friend', { pic: '04 invite' });
  await clean(a);
  await a.click('Invite people'); const text = await a.js(`new Promise(r=>{const g=()=>{const t=document.querySelector('.inv-t code').textContent.trim();t.length>30?r([document.querySelector('.inv-t').innerText,t]):setTimeout(g,50)};g()})`); await clean(a); must(/tidysweepsoftware\.com/.test(text[0]), 'no address of the app');
  await b.open(); await b.type('.field input', 'Theo'); await b.click('Continue'); await b.js(`[...document.querySelectorAll('.big')].find(b=>/invitation/.test(b.textContent)).click()`); await b.shot('05 friend pastes');
  // A text field drops the line breaks of a pasted message. The link has to be found anyway.
  await b.type('dialog input', text[0].replace(/\s*\n\s*/g, '')); await b.enter(); await b.until('!!document.querySelector(".comp")', 90000, 'joined'); step('the friend pasted the whole message and is in');
  await a.until('document.querySelectorAll(".person").length===2', 30000);
  await clean(a); await a.click('How to'); await a.shot('06 how to'); await a.js(`document.querySelector('.pg').scrollTop=9e9`); await a.shot('07 how to, end'); await clean(a);
  await show(a, 'Check your microphone', { pic: '08 mic' }); await wait(600); await show(a, 'Start a call', { last: false }); await a.shot('09 call');
  // The list holds the real windows of this PC. No picture may show them.
  await a.js(`document.head.append(Object.assign(document.createElement('style'),{textContent:'.srcs img,.srcs .wn{visibility:hidden}'}))`);
  await show(a, 'Share your screen or a game', { last: false, pic: '10 share' }); await clean(a); await show(a, 'Play sounds in a call'); await a.js(`document.querySelector('[aria-label="Close soundboard"]')?.click()`);
  for (const t of ['Send pictures, files and GIFs', 'Add a channel, also a private one', 'Let a friend help you', 'Write to one person', 'Use Yapyard on a second PC, or move to a new one', 'Be ready for a broken PC', 'Be there for your friends', 'A friend cannot connect', 'Talk only while you hold a key', 'Join a friend’s server', 'Bring your server from Discord', 'Invite a friend']) await show(a, t, { last: !/Send pictures|Be there|Join a friend|Discord|cannot connect/.test(t) });
  await a.click('Leave voice').catch(() => {}); await a.js(`document.querySelector('.srv.home').click()`); await wait(300); await show(a, 'Share your screen or a game', { last: false }); step('also from the private messages, outside a call');
  await clean(a); await a.click('How to'); await a.click('Show the intro'); await a.until('!!document.querySelector(".intro")', 2000); for (const type of ['keyDown', 'keyUp']) await a.cmd('Input.dispatchKeyEvent', { type, key: 'Escape', code: 'Escape', windowsVirtualKeyCode: 27 }); await wait(300); must(!await a.js('!!document.querySelector(".intro")'), 'Escape'); await a.close(); await a.open(); await a.until('!!document.querySelector(".srv.home")'); await wait(800); must(!await a.js('!!document.querySelector(".intro")'), 'only once'); step('the intro opens from How to, and by itself only once');
  for (const type of ['keyDown', 'keyUp']) await a.cmd('Input.dispatchKeyEvent', { type, key: 'F1', code: 'F1', windowsVirtualKeyCode: 112 }); await a.until('!!document.querySelector(".howto")', 2000, 'F1'); step('F1 opens How to');
});
