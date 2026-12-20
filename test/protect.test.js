// Which windows count as a streaming service, and when picture and sound stop.
import test from 'node:test';
import assert from 'node:assert/strict';
import { Protect, service, shown, windows } from '../src/main/protect.js';
const C = 'Chrome_WidgetWin_1', F = 'MozillaWindowClass';
test('titles of streaming services are recognised', () => {
  for (const [t, k, n] of [
    ['Netflix - Google Chrome', C, 'Netflix'], ['Netflix', C, 'Netflix'], ['Home - Netflix - Google Chrome', C, 'Netflix'], ['Netflix — Mozilla Firefox', F, 'Netflix'], ['Netflix – Opera', C, 'Netflix'], ['Netflix - Brave', C, 'Netflix'], ['Netflix', 'ApplicationFrameWindow', 'Netflix'],
    ['Netflix and 3 more pages - Personal - Microsoft\u200b Edge', C, 'Netflix'], ['Netflix und 2 weitere Seiten – Persönlich – Microsoft\u200b Edge', C, 'Netflix'], ['Netflix - Personal - Microsoft\u200b Edge', C, 'Netflix'],
    ['Prime Video: The Boys - Google Chrome', C, 'Prime Video'], ['Amazon.de: Reacher ansehen | Prime Video - Google Chrome', C, 'Prime Video'], ['Andor | Disney+ - Google Chrome', C, 'Disney+'], ['Disney+ | Filme und Serien - Google Chrome', C, 'Disney+'], ['The Last of Us • HBO Max - Google Chrome', C, 'HBO Max'], ['One Piece - Watch on Crunchyroll - Google Chrome', C, 'Crunchyroll'], ['RTL+ - Google Chrome', C, 'RTL+'],['YouTube TV - Google Chrome', C, 'YouTube TV'],
    ['Prism Video', 'WindowsForms10.Window.8.app.0.21b46d2_r3_ad1', 'Prism Video'], ['Prime Video for Windows', 'ApplicationFrameWindow', 'Prime Video'], ['Amazon Prime Video for Windows', 'ApplicationFrameWindow', 'Prime Video'], ['Prime Video', 'WinUIDesktopWin32WindowClass', 'Prime Video'], ['Amazon.com: The Boys - Season 1: Prime Video - Google Chrome', C, 'Prime Video'], ['Prime Video: Watch movies, TV shows, sports, and live TV - Google Chrome', C, 'Prime Video'],
    ['Netflix Germany - Watch TV Shows Online, Watch Movies Online - Google Chrome', C, 'Netflix'], ['Crunchyroll - Google Chrome', C, 'Crunchyroll'], ['Disney+ | Stream Movies, TV Shows, Documentaries & More | U.S. Site - Google Chrome', C, 'Disney+'], ['HBO Max | Stream Series and Movies — Mozilla Firefox', F, 'HBO Max'], ['Paramount+ Deutschland | Filme & TV-Serien online anschauen - Google Chrome', C, 'Paramount+'], ['Skyshowtime | Home - Google Chrome', C, 'Sky'], ['RTL+: Sport, Filme, Serien, Podcasts, Hörbücher, Live-TV - Google Chrome', C, 'RTL+'],
    ['Joyn - Serien, Filme, Sport & Live TV jederzeit streamen - Google Chrome', C, 'Joyn'], ['discovery+ | Stream Real-Life TV Episodes - Google Chrome', C, 'discovery+'], ['MUBI: Watch and Discover Movies - Google Chrome', C, 'MUBI'], ['The best of crime, thriller & dramedy | Viaplay - Google Chrome', C, 'Viaplay'], ['BBC iPlayer - Home - Google Chrome', C, 'BBC iPlayer'], ['NOW - Watch TV, Movies & Live Sports online - Google Chrome', C, 'NOW'], ['Netflix and 2 more pages - Profile 1 - Microsoft\u200b Edge', C, 'Netflix'],
  ]) assert.equal(service(t, k), n, t);
});
test('YouTube, Twitch, articles and other programs are left alone', () => {
  for (const [t, k] of [
    ['Best of Netflix - YouTube - Google Chrome', C], ['Watching trailers | Netflix - Twitch - Google Chrome', C], ['YouTube - Google Chrome', C], ['shroud - Twitch — Mozilla Firefox', F], ['YouTube and 3 more pages - Personal - Microsoft\u200b Edge', C], ['netflix - Google Search - Google Chrome', C], ['Netflix - Wikipedia - Google Chrome', C], ['Netflix raises prices - BBC News - Google Chrome', C],
    ['Prism Video', 'CabinetWClass'], ['Prism Video 1.0.2-Folder', 'CabinetWClass'], ['Invoice', 'WindowsForms10.Window.8.app.0.1'], ['Netflix | watch movies_哔哩哔哩_bilibili - Google Chrome', C], ['Anime stream - Crunchyroll_哔哩哔哩_bilibili - Google Chrome', C], ['bilibili - Google Chrome', C], ['xQc - Kick - Google Chrome', C], ['HBO Max trailer on Vimeo - Google Chrome', C], ['Netflix | Movies - Dailymotion - Google Chrome', C], ['Prime Video review - YouTube - Google Chrome', C], ['Prime Video: is it worth it? - YouTube - Google Chrome', C], ['Amazon.de: Laptop kaufen - Google Chrome', C], ['World of Warcraft - WOW - Google Chrome', C], ['Netflix', 'CabinetWClass'], ['Netflix - Notepad', 'Notepad'], ['#netflix | Raid Crew - Discord', C], ['Yapyard', C], ['Diablo IV', 'Diablo IV Main Window Class'], ['Google Chrome', C], ['', C],
  ]) assert.equal(service(t, k), '', t);
});
const w = (id, title, r, o = {}) => ({ id, title, kind: C, pid: id, min: false, cloak: false, top: false, thin: false, r, ...o }), S = [0, 0, 1000, 1000], N = 'Netflix - Google Chrome';
test('a screen stops only while the service can be seen on it, the sound as long as it is open', () => {
  const p = new Protect(), look = (l, src = { screen: S }) => { const s = p.look(l, src); return [s.pic, s.snd]; }, full = [0, 0, 1000, 1000];
  assert.deepEqual(look([w(1, N, full)]), ['Netflix', 'Netflix']); assert.deepEqual(look([w(2, 'Diablo IV', full), w(1, N, full)]), ['', 'Netflix'], 'covered'); assert.deepEqual(look([w(2, 'Chat', [0, 0, 500, 1000]), w(1, N, full)]), ['Netflix', 'Netflix'], 'half covered');
  assert.deepEqual(look([w(3, 'overlay', full, { thin: true }), w(1, N, full)]), ['Netflix', 'Netflix'], 'an overlay does not hide it'); assert.deepEqual(look([w(1, N, full, { min: true })]), ['', ''], 'minimized'); assert.deepEqual(look([w(1, N, [1000, 0, 2000, 1000])]), ['', 'Netflix'], 'on the other screen'); assert.deepEqual(look([w(1, N, [1000, 0, 2000, 1000])], { screen: null }), ['Netflix', 'Netflix']);
  assert.deepEqual(look([w(1, 'YouTube - Google Chrome', full)]), ['', '']); assert.deepEqual(look([w(4, 'Netflix', full, { kind: 'ApplicationFrameWindow', cloak: true })]), ['', ''], 'a closed Store app');
  assert.equal(shown([w(2, '', [0, 0, 400, 400]), w(1, N, [200, 200, 600, 600])], 1, S), 120000);
});
test('one window: only its own title matters, also after changing the tab', () => {
  const p = new Protect(), net = w(1, N, S), game = w(2, 'Diablo IV', S); assert.deepEqual(p.look([game, net], { win: 2 }), { pic: '', snd: 'Netflix' }); assert.deepEqual(p.look([net, game], { win: 1 }), { pic: 'Netflix', snd: 'Netflix' });
  assert.deepEqual(p.look([w(1, 'YouTube - Google Chrome', S), game], { win: 1 }), { pic: '', snd: '' }); assert.deepEqual(p.look([], { win: 1 }), { pic: '', snd: '' });
});
test('a small video window keeps the service it came from', () => {
  const p = new Protect(), src = { screen: S }, pip = (id) => w(id, 'Picture in picture', [700, 700, 1000, 900], { pid: 1, top: true }); p.look([w(1, N, S)], src, 1000);
  assert.equal(p.look([pip(9), w(1, 'News - Google Chrome', S)], src, 1500).pic, 'Netflix'); assert.equal(p.look([pip(9), w(1, 'News - Google Chrome', S)], src, 90000).pic, 'Netflix', 'also later'); assert.equal(p.look([w(1, 'YouTube - Google Chrome', S)], src, 91000).pic, ''); assert.equal(p.look([pip(10), w(1, 'News - Google Chrome', S)], src, 99000).pic, '', 'from YouTube');
});
test('Windows can be asked, and quickly', { skip: process.platform !== 'win32' }, async () => { await windows(); const t = performance.now(), l = await windows(), ms = performance.now() - t; assert.ok(l.length > 0 && l.every((x) => x.r.length === 4 && x.id)); assert.ok(l.some((x) => KINDLY.test(x.kind))); console.log('windows', l.length, 'ms', ms.toFixed(1)); assert.ok(ms < 100); });
const KINDLY = /\w/;
