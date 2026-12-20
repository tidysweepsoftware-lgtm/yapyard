// "Show me": points at the real buttons, one after the other. Nothing is pressed for the person.
// A step is { at, x }: `at` finds the thing on the screen, `x` says what to do. The last step that can be reached is the one to show,
// so it does not matter where somebody starts, or whether they take a way of their own.
let box = null, ring, words, count, stop, timer = 0, now = null, on = null, gone = 0, moved = new WeakSet();

function make() {
  box = document.createElement('div'); box.className = 'guide'; box.popover = 'manual';
  ring = document.createElement('i'); const card = document.createElement('div'); card.setAttribute('role', 'status');
  words = document.createElement('p'); count = document.createElement('small'); stop = document.createElement('button'); stop.type = 'button'; stop.className = 'btn'; stop.onclick = end;
  card.append(words, count, stop); box.append(ring, card);
}
/** Can it be clicked right now? Something that is covered by a page or a window does not count. */
function reach(el) {
  if (!el?.isConnected || !el.checkVisibility()) return false;
  const hit = () => { const r = el.getBoundingClientRect(), h = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); return !!h && (el.contains(h) || h.contains(el) && h.closest('label') === el || box.lastChild.contains(h)); };
  if (hit()) return true; if (moved.has(el)) return false; moved.add(el); el.scrollIntoView({ block: 'nearest' }); return hit();
}
function look() {
  let i = now.length - 1, el = null; for (; i >= 0; i--) { el = now[i].at(); if (reach(el)) break; }
  if (i < 0) { on = null; if (!gone) gone = Date.now(); if (Date.now() - gone < 1500) return hide(); words.textContent = 'This is not possible here right now. Open a server of your own, or ask its host.'; count.textContent = ''; stop.textContent = 'Close'; return place(null); }
  gone = 0; on = { el, last: i === now.length - 1 }; words.textContent = now[i].x; count.textContent = now.length > 1 ? `Step ${i + 1} of ${now.length}` : ''; stop.textContent = on.last ? 'Done' : 'Stop'; place(el);
}
function place(el) {
  // Beside an open window everything else is switched off, so the words have to live inside it.
  const home = [...document.querySelectorAll('dialog[open]')].at(-1) ?? document.body; if (box.parentNode !== home) { hide(); home.append(box); } if (!box.matches(':popover-open')) box.showPopover();
  const c = box.lastChild, w = c.offsetWidth, h = c.offsetHeight; ring.hidden = !el;
  if (!el) { c.style.left = (innerWidth - w) / 2 + 'px'; c.style.top = (innerHeight - h) / 2 + 'px'; return; }
  const r = el.getBoundingClientRect(), p = 4; Object.assign(ring.style, { left: r.left - p + 'px', top: r.top - p + 'px', width: r.width + 2 * p + 'px', height: r.height + 2 * p + 'px' });
  const g = 14, fit = (v, size, max) => Math.max(8, Math.min(max - size - 8, v)), mid = [fit(r.left + r.width / 2 - w / 2, w, innerWidth), fit(r.top + r.height / 2 - h / 2, h, innerHeight)];
  const [x, y] = r.right + g + w < innerWidth - 8 && r.width < 420 ? [r.right + g, mid[1]] : r.top - g - h > 36 ? [mid[0], r.top - g - h] : r.bottom + g + h < innerHeight - 8 ? [mid[0], r.bottom + g] : [fit(r.left - g - w, w, innerWidth), mid[1]];
  c.style.left = x + 'px'; c.style.top = y + 'px';
}
const hide = () => { if (box?.matches(':popover-open')) box.hidePopover(); };
// The last thing was pressed: the person has arrived.
const press = (e) => { if (on?.last && on.el.contains(e.target)) end(); };
export function end() { clearInterval(timer); removeEventListener('click', press, true); now = on = null; hide(); box?.remove(); }
export function guide(steps) {
  if (!box) make(); if (now) end(); now = steps; gone = 0; moved = new WeakSet(); addEventListener('click', press, true); timer = setInterval(look, 150); setTimeout(() => now && look(), 30);
}
