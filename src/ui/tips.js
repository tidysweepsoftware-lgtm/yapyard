// Small explanations over buttons whose picture does not say enough. They are found by the button's name, so a button needs nothing extra.
// A name that says it all ("Send", "Close") gets none, and keeps the plain label of Windows.
const TIPS = [
  [/^Noise canceling is on/, 'Takes keyboard, fan and other background noise out of your microphone. Click to turn it off.'],
  [/^Noise canceling is off/, 'Friends hear the noise around you, like your keyboard or a fan. Click to take it out.'],
  [/^Mute$/, 'Your friends stop hearing you. You still hear them.'],
  [/^Unmute$/, 'Your friends can hear you again.'],
  [/^Deafen$/, 'You hear nobody in the call, and nobody hears you.'],
  [/^Undeafen$/, 'You hear the others again.'],
  [/^Turn camera on$/, 'Shows your camera to everyone in the call.'],
  [/^Share your screen$/, 'Shows your whole screen or one window. Friends choose whether to watch.'],
  [/^Soundboard$/, 'Plays short sounds for everyone in the call.'],
  [/^Leave voice$/, 'Ends the call for you. The others stay in it.'],
  [/^Turn stream sound off$/, 'Only for you. The others still hear it.'],
  [/^Stop watching$/, 'Closes this stream for you. You can watch it again at any time.'],
  [/^Pinned messages$/, 'The messages someone kept, so everyone finds them again.'],
  [/^Pin$/, 'Keeps this message under Pinned messages for everyone.'],
  [/^Invite people$/, 'Makes a link that lets friends join this server.'],
];
export const tipOf = (name) => TIPS.find(([r]) => r.test(name))?.[1];

/** Draws them, above everything: also in dialogs and in full screen. */
export function startTips(wait = 350) {
  const box = document.createElement('div'); box.className = 'tipbox'; box.popover = 'manual'; box.setAttribute('aria-hidden', 'true'); box.append(document.createElement('strong'), document.createElement('span')); document.body.append(box);
  let on = null, timer = 0, watch = 0;
  const hide = () => { clearTimeout(timer); clearInterval(watch); if (box.matches(':popover-open')) box.hidePopover(); };
  const show = () => {
    if (!on?.isConnected || !on.dataset.tip) return; box.children[0].textContent = on.ariaLabel; box.children[1].textContent = on.dataset.tip; box.showPopover();
    const r = on.getBoundingClientRect(), w = box.offsetWidth, h = box.offsetHeight, top = r.top - h - 8; box.style.left = Math.max(8, Math.min(innerWidth - w - 8, (r.left + r.right - w) / 2)) + 'px'; box.style.top = (top < 8 ? r.bottom + 8 : top) + 'px';
    watch = setInterval(() => { if (!on?.isConnected || !on.checkVisibility()) hide(); }, 200);
  };
  const over = (e) => { const b = e.target.closest?.('[data-tip]') ?? null; if (b === on) return; hide(); on = b; if (b) timer = setTimeout(show, wait); };
  addEventListener('pointerover', over); document.documentElement.addEventListener('pointerleave', () => { hide(); on = null; });
  addEventListener('focusin', (e) => { if (e.target.matches?.(':focus-visible')) over(e); }); addEventListener('focusout', () => { hide(); on = null; });
  // After a click the explanation is in the way. It comes back when the mouse returns.
  for (const t of ['pointerdown', 'keydown', 'wheel', 'blur', 'resize']) addEventListener(t, hide, { capture: true, passive: true });
}
