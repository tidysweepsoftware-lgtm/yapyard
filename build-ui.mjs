import esbuild from 'esbuild';
import fs from 'node:fs';
// STORE=1 makes the window of the Microsoft Store version, see src/main/shop.js.
const shop = process.env.STORE === '1', define = { SHOP: String(shop) };
fs.mkdirSync('dist-ui', { recursive: true }); fs.rmSync('dist-ui/store', { force: true }); if (shop) fs.writeFileSync('dist-ui/store', 'Microsoft Store');
for (const f of ['index.html', 'style.css']) fs.copyFileSync('src/ui/' + f, 'dist-ui/' + f);
for (const f of ['icon.png', 'tray.png']) fs.copyFileSync('build/' + f, 'dist-ui/' + f);
// Earlier versions had the GIF key in here. Nothing like that may be in the app again.
for (const f of ['klipy.key', 'gifs.bin']) fs.rmSync('dist-ui/' + f, { force: true });
// Windows has no country flags, and the newest emoji may not show on every PC yet.
const groups = JSON.parse(fs.readFileSync('node_modules/unicode-emoji-json/data-by-group.json', 'utf8'));
fs.writeFileSync('dist-ui/emoji.json', JSON.stringify(groups.map((g) => [g.name, g.emojis.filter((e) => +e.emoji_version <= 15.1 && !e.name.startsWith('flag ')).map((e) => [e.emoji, e.name.toLowerCase()])])));
fs.mkdirSync('dist-ui/noise', { recursive: true }); for (const f of fs.readdirSync('noise').filter((n) => !n.startsWith('LICENSE'))) fs.copyFileSync('noise/' + f, 'dist-ui/noise/' + f);
fs.copyFileSync('node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm', 'dist-ui/noise/ort.wasm'); fs.copyFileSync('src/ui/worklet.js', 'dist-ui/worklet.js');
const w = await esbuild.build({ entryPoints: ['src/ui/clean.js'], outfile: 'dist-ui/clean.js', bundle: true, define, format: 'esm', target: 'chrome150', minify: !process.env.PLAIN, legalComments: 'eof', logLevel: 'info', metafile: true, external: ['node:*'] });
const r = await esbuild.build({ entryPoints: ['src/ui/ui.jsx'], outfile: 'dist-ui/ui.js', bundle: true, define, format: 'esm', target: 'chrome150', jsx: 'automatic', jsxImportSource: 'preact', minify: !process.env.PLAIN, legalComments: 'eof', logLevel: 'info', metafile: true });
fs.rmSync('dist-ui/sounds', { recursive: true, force: true }); if (!shop) fs.cpSync('sounds', 'dist-ui/sounds', { recursive: true });
// The licence texts of everything that ends up inside the window's script.
const used = [...new Set([...Object.keys(r.metafile.inputs), ...Object.keys(w.metafile.inputs)].map((f) => f.match(/^node_modules\/(?:@[^/]+\/)?[^/]+/)?.[0]).filter(Boolean)), 'node_modules/unicode-emoji-json', 'node_modules/koffi'].sort();
fs.writeFileSync('dist-ui/licenses.txt', used.map((d) => { const p = JSON.parse(fs.readFileSync(d + '/package.json')), l = fs.readdirSync(d).find((n) => /^licen[cs]e/i.test(n)); // qrcode-generator has its licence only at the top of its source.
  const head = !l && fs.existsSync(d + '/dist/qrcode.mjs') ? (fs.readFileSync(d + '/dist/qrcode.mjs', 'utf8').match(/^(\/\/.*\n)+/)?.[0] ?? '') : '';
  if (!l && !head && !d.endsWith('onnxruntime-web')) console.warn('No licence file: ' + d); return `${p.name} ${p.version} (${p.license})\n\n${l ? fs.readFileSync(d + '/' + l, 'utf8') : head}`; }).concat([['DPDFNet-2 48 kHz noise canceling model by Ceva, Inc. (Apache-2.0), unchanged', 'strong'], ['FastEnhancer-S 48 kHz noise canceling model by AHN Sung Hwan (MIT), unchanged', 'light'], ['ONNX Runtime by Microsoft (MIT)', 'onnxruntime']].map(([t, f]) => t + '\n\n' + fs.readFileSync(`noise/LICENSE-${f}.txt`, 'utf8'))).join('\n\n----------\n\n'));
