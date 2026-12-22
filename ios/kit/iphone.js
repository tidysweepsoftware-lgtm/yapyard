// Only on the iPhone, before the app.
addEventListener('touchstart', () => {}, { passive: true }); // without any listener iOS does not show a pressed button as pressed
// iPhones have no key that closes the keyboard: a tap or a swipe outside the text field does it.
addEventListener('touchend', (e) => {
  const f = document.activeElement; if (!f?.matches?.('input,textarea')) return;
  if (!e.target.closest?.('input,textarea,button,label,[role=button],.comp')) f.blur();
}, { passive: true });
// A button that closes a form takes its text field away with the keyboard still open, and then the next field sometimes got no keyboard.
// So the field is let go first. The buttons beside the message box (.comp) keep the keyboard.
addEventListener('click', (e) => { const f = document.activeElement; if (f?.matches?.('input,textarea') && e.target.closest?.('button,[role=button]') && !e.target.closest('.comp')) f.blur(); }, true);

// How the last call went while Yapyard was behind another app or the screen was locked. Kept on this phone only, shown on the page "Calls in the background".
let left = null, tick = 0;
const min = (ms) => { const s = Math.round(ms / 1000); return s < 60 ? s + ' s' : Math.floor(s / 60) + ' min ' + (s % 60) + ' s'; };
const look = () => { const h = window.yap?.voice.health(); if (!left) return; const t = Date.now(); if (t - left.seen > 15000) left.slept += t - left.seen; left.seen = t; if (!h) { left.over ??= t; return; }
  if (h.mic !== 'on') left.mic ??= [t, h.mic]; if (h.mixer !== 'running' || h.player === false) left.sound ??= [t, h.mixer, h.player]; if (!window.yap.voice.now.linked.size) left.alone ??= t; };
addEventListener('visibilitychange', () => {
  if (document.hidden) { if (!window.yap?.voice.health()) return; const t = Date.now(); left = { from: t, seen: t, slept: 0 }; clearInterval(tick); tick = setInterval(look, 2000); return; }
  clearInterval(tick); if (!left) return; const t = Date.now(), l = left; if (t - l.seen > 15000) l.slept += t - l.seen; left = null; const at = (x) => 'stopped after ' + min(x - l.from);
  localStorage.callReport = JSON.stringify({ at: l.from, lines: ['Time away: ' + min(t - l.from), 'Your microphone: ' + (l.mic ? `${at(l.mic[0])} (${l.mic[1]})` : 'on'), 'Sound from friends: ' + (l.sound ? `${at(l.sound[0])} (${l.sound[1]}, ${l.sound[2]})` : 'on'), 'Connection: ' + (l.over ? 'the call ended after ' + min(l.over - l.from) : l.alone ? 'lost after ' + min(l.alone - l.from) : 'on'), 'Yapyard asleep: ' + (l.slept ? min(l.slept) : 'no')] });
}, true);
