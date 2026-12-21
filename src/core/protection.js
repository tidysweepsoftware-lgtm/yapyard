import { sha, isPub } from './crypto.js';
import { fileName } from './filekit.js';

// Only pass public keys authenticated by the existing peer protocol.
// Compare all groups over an independent channel. This must not grant direct network trust.
export function safetyNumber(mine, theirs) {
  if (!isPub(mine) || !isPub(theirs) || mine === theirs) throw Error('Two different account keys required');
  const pair = [mine, theirs].sort().join('|');
  return sha('Yapyard/contact/v1|' + pair).subarray(0, 20).toString('hex')
    .toUpperCase().match(/.{4}/g).join(' ');
}

// Compare only after Devices.learn has validated and merged the remote list.
// Never use untrusted names, sender timestamps or a single .find() as the deduplication key.
export function deviceChanges(before, after, localId) {
  const events = [];
  for (const [id, info] of Object.entries(after)) {
    if (id === localId || !/^[\w-]{8}$/.test(id)) continue;
    const was = Object.hasOwn(before, id) ? before[id] : undefined;
    if (!info.gone && !was) events.push({ id, kind: 'added' });
    if (info.gone && was && !was.gone) events.push({ id, kind: 'removed' });
  }
  return events;
}

const programs = new Set(('exe com scr msi msp mst appx appxbundle msix msixbundle application appref-ms dll sys ocx cpl pif bat cmd ps1 ps1xml psm1 psd1 vbs vbe js jse mjs cjs wsf wsh wsc hta reg jar apk apks xapk aab dex sh bash zsh fish py pyw rb pl run appimage desktop deb rpm flatpak flatpakref snap app dmg pkg lnk url webloc scf library-ms search-ms settingcontent-ms chm gadget inf iso img vhd vhdx').split(' '));
const active = new Set(('html htm xhtml svg svgz xml mht mhtml docm dotm xlsm xlam xltm xlsb pptm potm ppam ppsm sldm doc xls ppt rtf').split(' '));
const archives = new Set(('zip 7z rar tar tgz gz bz2 xz zst cab').split(' '));
const photos = new Set(('jpg jpeg jpe jfif png webp avif heic heif hif tif tiff dng cr2 cr3 nef arw raf rw2').split(' '));
const suffix = name => {
  const clean = fileName(name).normalize('NFKC').toLowerCase().replace(/[. ]+$/, '');
  return clean.includes('.') ? clean.split('.').pop().trim() : '';
};

// Heuristics only. No verdict means no warning was triggered, never "safe".
export function attachmentWarning(name, bytes) {
  const ext = suffix(name);
  if (programs.has(ext)) return 'program-or-shortcut';
  if (bytes) {
    const b = Buffer.from(bytes.subarray(0, 12));
    const head = b.toString('latin1');
    if (/^(MZ|\x7fELF|#!|dex\n|\x4c\0\0\0\x01\x14\x02\0)/.test(head)) return 'program-content';
    if (/^(PK\x03\x04|Rar!\x1a\x07|7z\xbc\xaf\x27\x1c)/.test(head) && !/^(docx|xlsx|pptx|odt|ods|odp)$/.test(ext))
      return 'archive';
  }
  if (active.has(ext)) return 'active-document';
  if (archives.has(ext)) return 'archive';
  return null;
}

// Large disk-backed photos currently take the measure-only path. Prompt instead of silently sending.
export function photoDecision(name, detected, canClean) {
  if (['image/jpeg', 'image/png', 'image/webp'].includes(detected)) return canClean ? 'clean' : 'confirm-original';
  if (photos.has(suffix(name)) || detected === 'image/avif' || detected === 'image/heif') return 'confirm-original';
  return 'ordinary';
}

// Store only an opaque ownership token. The native adapter must check ownership when clearing.
// On Android retry when foregrounded if background clipboard access was denied.
export function secretClipboard(adapter, { now = Date.now, schedule = setTimeout, cancel = clearTimeout } = {}) {
  let timer, pending, serial = Promise.resolve();
  const queue = fn => {
    const result = serial.then(fn);
    serial = result.catch(() => {});
    return result;
  };
  function expire(force = false) {
    return queue(async () => {
      if (!pending || (!force && now() < pending.until)) return;
      const result = await adapter.clearIfOwned(pending.token);
      if (result === 'cleared' || result === 'changed') {
        pending = undefined;
        cancel(timer);
      }
      return result;
    });
  }
  return {
    copy(text) {
      return queue(async () => {
        if (typeof text !== 'string' || !text.length) throw Error('Empty copy');
        const token = await adapter.writeSensitive(text);
        if (token == null) throw Error('No clipboard ownership token');
        cancel(timer);
        pending = { token, until: now() + 60000 };
        timer = schedule(() => expire().catch(() => {}), 60000);
      });
    },
    onResume: () => expire(),
    onLock: () => expire(true)
  };
}
