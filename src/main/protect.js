// Films and series of streaming services are not for sharing. While you share, this looks at the titles of the open windows: a window
// or screen that shows such a service is paused, and so is the computer sound while one is open and not minimized. Free platforms like YouTube, Twitch and Bilibili are fine.
// Only titles are read, only on this PC, and only while sharing or choosing what to share. Nothing is stored or sent.
const FREE = /^(youtube( (music|studio|kids))?|twitch|bilibili|哔哩哔哩|kick|vimeo|dailymotion|rumble|tiktok( live)?|douyin|抖音|niconico|ニコニコ動画|trovo|dlive|soop|chzzk|facebook|instagram|odysee|vk ?video|rutube)$|[_-](bilibili|哔哩哔哩|抖音|ニコニコ動画)$/i;
const SERVICES = [
  ['Prism Video', /^prism video$/i], // TidySweep's own window for streaming services. Its title never says which one is open, so all of it counts.
  ['Netflix', /^netflix( official site)?$/i], ['Prime Video', /^(amazon )?prime video( for windows)?$|[:,]\s*prime video$/i], ['Disney+', /^(disney ?\+|disney plus)( hotstar)?$/i], ['HBO Max', /^hbo ?max$/i], ['Hulu', /^hulu$/i], ['Paramount+', /^paramount ?(\+|plus)$/i],
  ['Peacock', /^peacock( tv)?$/i], ['Apple TV', /^apple tv ?\+?$/i], ['Crunchyroll', /^(watch on )?crunchyroll$/i], ['discovery+', /^discovery ?\+$/i], ['DAZN', /^dazn$/i], ['Sky', /^sky (go|x|showtime)$|^skyshowtime$/i], ['WOW', /^wow tv$/i], ['YouTube TV', /^youtube tv$/i], ['NOW', /^now tv$/i], ['Channel 4', /^channel 4$/i], ['HIDIVE', /^hidive$/i], ['ADN', /^(adn|animation digital network)$/i], ['Wakanim', /^wakanim(\.tv)?$/i], ['Funimation', /^funimation$/i], ['Tubi', /^tubi( tv)?$/i], ['Pluto TV', /^pluto tv$/i], ['Crave', /^crave$/i], ['Hotstar', /^(jio ?|disney ?\+ ?)?hotstar$/i],
  ['RTL+', /^rtl ?\+$/i], ['Joyn', /^joyn$/i], ['MagentaTV', /^magenta ?tv$/i], ['waipu.tv', /^waipu\.tv$/i], ['Zattoo', /^zattoo$/i], ['CANAL+', /^(my)?canal ?\+?$/i], ['MUBI', /^mubi$/i], ['Viaplay', /^viaplay$/i], ['BBC iPlayer', /^bbc iplayer$/i], ['ITVX', /^itvx$/i],
  ['Rakuten TV', /^rakuten tv$/i], ['VOYO', /^voyo$/i], ['STARZ', /^starz$/i], ['MGM+', /^mgm ?\+$/i], ['fubo', /^fubo ?(tv)?$/i], ['Sling TV', /^sling( tv)?$/i], ['Shudder', /^shudder$/i], ['Movistar Plus+', /^movistar plus ?\+?$/i], ['Filmin', /^filmin$/i],
];
/** Short names that are also ordinary words only count together with a line about films. */
const WORDS = [['NOW', /^now$/i], ['WOW', /^wow$/i], ['Stan', /^stan$/i], ['Netflix', /^netflix [\p{L} ]{3,25}$/iu], ['Paramount+', /^paramount ?\+ [\p{L} ]{3,25}$/iu]];
const FILMS = /(^|[^\p{L}])(watch|stream\w*|movies?|films?|filme|series?|serien|shows?|home)($|[^\p{L}])/iu;
const BROWSER = /^(google chrome|chrome|chromium|mozilla firefox|firefox|microsoft edge|edge|opera|brave|vivaldi|arc|zen browser|librewolf|waterfox|floorp|duckduckgo|yandex browser|thorium)\b/i;
/** Windows of browsers and Store apps. Programs like Explorer, where a folder can be called Netflix, look different to Windows. */
const KIND = /^(Chrome_WidgetWin_\d|Mozilla\w*Class|ApplicationFrameWindow|Windows\.UI\.Core\.CoreWindow|WinUIDesktopWin32WindowClass|OperaWindowClass|WindowsForms10\.Window\..*)$/;

/** The streaming service a window shows, by its title, or ''. A page about a service, like a search or an article, is not one. */
export function service(title, kind) {
  if (!KIND.test(kind)) return '';
  let l = String(title).replace(/[\u200b-\u200f\u202a-\u202e\u2060-\u2069\ufeff]/g, '').replace(/\u00a0/g, ' ').split(/\s+[-–—|•·]\s+/).map((x) => x.trim()).filter(Boolean);
  const at = l.findLastIndex((x) => BROWSER.test(x)), edge = at > 0 && /edge/i.test(l[at]); if (at > 0) l = l.slice(0, at);
  // Edge says "Netflix and 2 more pages - Personal", in the language of Windows.
  const many = (x) => x.replace(/\s+\p{L}{1,5}\s+\d+\s+\p{L}[\p{L}\s]{2,40}$/u, ''), ends = [l.at(-1), ...(edge && l.length > 1 ? [l.at(-2)] : [])].filter(Boolean).map(many);
  if (ends.some((x) => FREE.test(x))) return '';
  for (const [name, re] of SERVICES) if (ends.some((x) => re.test(x))) return name;
  // The front pages put the name first: "HBO Max | Stream Series and Movies", "MUBI: Watch and Discover Movies".
  const first = l[0] ?? ''; if (/^prime video:/i.test(first)) return 'Prime Video'; const [head, rest] = l.length === 2 ? [first, l[1]] : l.length === 1 && first.includes(': ') ? [first.slice(0, first.indexOf(': ')), first.slice(first.indexOf(': ') + 2)] : l.length > 2 && /^(netflix|disney\+|hbo max|joyn|paramount\+)/i.test(first) && FILMS.test(l[1]) ? [first, l[1]] : ['', ''];
  return FILMS.test(rest) ? [...SERVICES, ...WORDS].find(([, re]) => re.test(head))?.[0] ?? '' : '';
}

const cut = (r, c) => { // what is left of r when c lies on top of it
  const l = Math.max(r[0], c[0]), t = Math.max(r[1], c[1]), x = Math.min(r[2], c[2]), b = Math.min(r[3], c[3]); if (l >= x || t >= b) return [r];
  return [[r[0], r[1], r[2], t], [r[0], b, r[2], r[3]], [r[0], t, l, b], [x, t, r[2], b]].filter((q) => q[2] > q[0] && q[3] > q[1]);
};
/** How many pixels of window `i` can be seen on a screen. The list goes from front to back. */
export function shown(l, i, screen) {
  const w = l[i]; if (w.min || w.cloak) return 0; let left = [screen ? [Math.max(w.r[0], screen[0]), Math.max(w.r[1], screen[1]), Math.min(w.r[2], screen[2]), Math.min(w.r[3], screen[3])] : w.r].filter((q) => q[2] > q[0] && q[3] > q[1]);
  for (let n = 0; n < i && left.length; n++) if (!l[n].min && !l[n].cloak && !l[n].thin) left = left.flatMap((q) => cut(q, l[n].r));
  return left.reduce((n, q) => n + (q[2] - q[0]) * (q[3] - q[1]), 0);
}
/** Remembers which service a small always-on-top video window came from, because its own title does not say. */
export class Protect {
  constructor() { this.last = new Map(); this.small = new Map(); }
  /** `pic` and `snd` name the service that stops the picture and the sound. `src` is { win: id } or { screen: [left, top, right, bottom] or null for all }. */
  look(l, src, now = Date.now()) {
    const name = l.map((w) => w.kind === 'ApplicationFrameWindow' && w.cloak ? '' : service(w.title, w.kind)); // closed Store apps leave a hidden window behind
    l.forEach((w, i) => { if (name[i]) this.last.set(w.pid, { name: name[i], at: now }); });
    for (const id of this.small.keys()) if (!l.some((w) => w.id === id)) this.small.delete(id);
    l.forEach((w, i) => { if (name[i] || !w.top || !KIND.test(w.kind) || !w.title) return; if (!this.small.has(w.id)) { const o = this.last.get(w.pid); this.small.set(w.id, o && now - o.at < 5000 ? o.name : ''); } name[i] = this.small.get(w.id); });
    const snd = name.find((n, i) => n && !l[i].min) ?? '', pic = !src ? '' : src.win !== undefined ? name[l.findIndex((w) => w.id === src.win)] ?? '' : name.find((n, i) => n && shown(l, i, src.screen) > 1500) ?? '';
    return { pic, snd };
  }
}

let api = null;
async function load() {
  if (api) return api; const k = (await import('koffi')).default, u = k.load('user32.dll'), d = k.load('dwmapi.dll'), H = 'int64_t';
  const first = u.func(`${H} __stdcall GetTopWindow(${H} h)`), next = u.func(`${H} __stdcall GetWindow(${H} h, uint32_t c)`), vis = u.func(`int __stdcall IsWindowVisible(${H} h)`), min = u.func(`int __stdcall IsIconic(${H} h)`), text = u.func(`int __stdcall GetWindowTextW(${H} h, _Out_ uint8_t *t, int n)`), cls = u.func(`int __stdcall GetClassNameW(${H} h, _Out_ uint8_t *t, int n)`);
  const pid = u.func(`uint32_t __stdcall GetWindowThreadProcessId(${H} h, _Out_ uint32_t *p)`), ex = u.func(`int32_t __stdcall GetWindowLongW(${H} h, int i)`), attr = d.func(`long __stdcall DwmGetWindowAttribute(${H} h, uint32_t a, _Out_ uint8_t *v, uint32_t n)`);
  const buf = Buffer.alloc(1024), str = (f, h) => buf.toString('utf16le', 0, Math.max(0, f(h, buf, 512)) * 2), rect = Buffer.alloc(16), four = Buffer.alloc(4);
  return api = () => {
    const l = []; let h = first(0);
    for (let i = 0; h && i < 5000; i++, h = next(h, 2)) {
      if (!vis(h)) continue; const x = ex(h, -20), p = [0]; pid(h, p); four.writeUInt32LE(0); attr(h, 14, four, 4); rect.fill(0); attr(h, 9, rect, 16);
      l.push({ id: Number(h), title: str(text, h), kind: str(cls, h), pid: p[0], min: !!min(h), cloak: four.readUInt32LE() !== 0, top: !!(x & 8), thin: !!(x & 0x80020), r: [0, 4, 8, 12].map((o) => rect.readInt32LE(o)) });
    }
    return l;
  };
}
/** All open windows from front to back, or an empty list when Windows cannot be asked. */
export const windows = async () => { if (process.platform !== 'win32') return []; try { return (await load())(); } catch (e) { console.error('windows', e.message); return []; } };

const CALM = 1000, p = new Protect(); let timer = null, turn = 0;
/** Looks 20 times a second while something is shared, which takes a tenth of a millisecond each. Answers the first look, then tells about changes. Stopping is immediate, going on waits until the service was gone for a second. */
export async function watchShare(src, changed) {
  const n = ++turn; clearInterval(timer); timer = null; if (!src || process.platform !== 'win32') return { pic: '', snd: '' };
  const seen = { pic: 0, snd: 0 }, look = async () => p.look(await windows(), src()); let was = await look(); if (n !== turn) return was;
  timer = setInterval(async () => {
    const s = await look(), t = Date.now(); if (n !== turn) return; for (const k of ['pic', 'snd']) if (s[k]) seen[k] = t; else if (was[k] && t - seen[k] < CALM) s[k] = was[k];
    if (s.pic !== was.pic || s.snd !== was.snd) changed(was = s);
  }, 50);
  return was;
}
