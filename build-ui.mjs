import esbuild from 'esbuild';
import fs from 'node:fs';
import { pack } from './src/main/pack.js';
fs.mkdirSync('dist-ui', { recursive: true });
for (const f of ['index.html', 'style.css']) fs.copyFileSync('src/ui/' + f, 'dist-ui/' + f);
for (const f of ['icon.png', 'tray.png']) fs.copyFileSync('build/' + f, 'dist-ui/' + f);
// The key for the online GIF search. It is not in the public source; without it the app asks for one.
for (const f of ['klipy.key', 'gifs.bin']) fs.rmSync('dist-ui/' + f, { force: true }); if (fs.existsSync('build/klipy.key')) fs.writeFileSync('dist-ui/gifs.bin', pack(fs.readFileSync('build/klipy.key', 'utf8').trim())); else console.warn('No build/klipy.key: online GIFs will ask for a key.');
// Windows has no country flags, and the newest emoji may not show on every PC yet.
const groups = JSON.parse(fs.readFileSync('node_modules/unicode-emoji-json/data-by-group.json', 'utf8'));
fs.writeFileSync('dist-ui/emoji.json', JSON.stringify(groups.map((g) => [g.name, g.emojis.filter((e) => +e.emoji_version <= 15.1 && !e.name.startsWith('flag ')).map((e) => [e.emoji, e.name.toLowerCase()])])));
fs.mkdirSync('dist-ui/noise', { recursive: true }); for (const f of fs.readdirSync('noise').filter((n) => !n.startsWith('LICENSE'))) fs.copyFileSync('noise/' + f, 'dist-ui/noise/' + f);
fs.copyFileSync('node_modules/onnxruntime-web/dist/ort-wasm-simd-threaded.wasm', 'dist-ui/noise/ort.wasm'); fs.copyFileSync('src/ui/worklet.js', 'dist-ui/worklet.js');
const w = await esbuild.build({ entryPoints: ['src/ui/clean.js'], outfile: 'dist-ui/clean.js', bundle: true, format: 'esm', target: 'chrome150', minify: !process.env.PLAIN, legalComments: 'eof', logLevel: 'info', metafile: true, external: ['node:*'] });
const r = await esbuild.build({ entryPoints: ['src/ui/ui.jsx'], outfile: 'dist-ui/ui.js', bundle: true, format: 'esm', target: 'chrome150', jsx: 'automatic', jsxImportSource: 'preact', minify: !process.env.PLAIN, legalComments: 'eof', logLevel: 'info', metafile: true });
// The licence texts of everything that ends up inside the window's script.
const used = [...new Set([...Object.keys(r.metafile.inputs), ...Object.keys(w.metafile.inputs)].map((f) => f.match(/^node_modules\/(?:@[^/]+\/)?[^/]+/)?.[0]).filter(Boolean)), 'node_modules/unicode-emoji-json', 'node_modules/koffi'].sort();
fs.writeFileSync('dist-ui/licenses.txt', used.map((d) => { const p = JSON.parse(fs.readFileSync(d + '/package.json')), l = fs.readdirSync(d).find((n) => /^licen[cs]e/i.test(n)); if (!l && !d.endsWith('onnxruntime-web')) console.warn('No licence file: ' + d); return `${p.name} ${p.version} (${p.license})\n\n${l ? fs.readFileSync(d + '/' + l, 'utf8') : ''}`; }).concat([['DPDFNet-2 48 kHz noise canceling model by Ceva, Inc. (Apache-2.0), unchanged', 'strong'], ['FastEnhancer-S 48 kHz noise canceling model by AHN Sung Hwan (MIT), unchanged', 'light'], ['ONNX Runtime by Microsoft (MIT)', 'onnxruntime']].map(([t, f]) => t + '\n\n' + fs.readFileSync(`noise/LICENSE-${f}.txt`, 'utf8'))).join('\n\n----------\n\n'));
