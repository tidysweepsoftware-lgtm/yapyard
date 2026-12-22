// Only on the iPhone, before the app.
addEventListener('touchstart', () => {}, { passive: true }); // without any listener iOS does not show a pressed button as pressed
// iPhones have no key that closes the keyboard: a tap or a swipe outside the text field does it.
addEventListener('touchend', (e) => {
  const f = document.activeElement; if (!f?.matches?.('input,textarea')) return;
  if (!e.target.closest?.('input,textarea,button,label,[role=button],.comp')) f.blur();
}, { passive: true });
