// npx electron build/make-icon.cjs  -> icon.ico, icon.png and tray.png from icon.svg and icon-small.svg
// Below 32 pixels the words cannot be read, so the small drawing without words is used there.
const { app, BrowserWindow } = require('electron'), fs = require('fs'), path = require('path');
app.whenReady().then(async () => {
  const w = new BrowserWindow({ show: false }); await w.loadURL('about:blank');
  const src = (n) => 'data:image/svg+xml;base64,' + fs.readFileSync(path.join(__dirname, n)).toString('base64'), out = (n, b) => fs.writeFileSync(path.join(__dirname, n), b);
  const draw = async (n, sizes) => (await w.webContents.executeJavaScript(`(async()=>{const i=new Image();i.src=${JSON.stringify(src(n))};await i.decode();return ${JSON.stringify(sizes)}.map(s=>{const c=document.createElement('canvas');c.width=c.height=s;c.getContext('2d').drawImage(i,0,0,s,s);return c.toDataURL().split(',')[1]})})()`)).map((b) => Buffer.from(b, 'base64'));
  const small = [16, 20, 24], large = [32, 40, 48, 64, 128, 256], sizes = [...small, ...large], pngs = [...await draw('icon-small.svg', small), ...await draw('icon.svg', large)];
  const head = Buffer.alloc(6 + 16 * sizes.length); head.writeUInt16LE(1, 2); head.writeUInt16LE(sizes.length, 4); let at = head.length;
  sizes.forEach((s, i) => { const o = 6 + i * 16; head[o] = head[o + 1] = s % 256; head.writeUInt16LE(1, o + 4); head.writeUInt16LE(32, o + 6); head.writeUInt32LE(pngs[i].length, o + 8); head.writeUInt32LE(at, o + 12); at += pngs[i].length; });
  out('icon.ico', Buffer.concat([head, ...pngs])); out('icon.png', pngs.at(-1)); out('tray.png', (await draw('icon-small.svg', [32]))[0]);
  if (process.argv[2]) { fs.writeFileSync(process.argv[2], (await draw('icon.svg', [512]))[0]); }
  if (process.argv[3]) { const u = pngs.map((b, i) => `<figure><img src="data:image/png;base64,${b.toString('base64')}"><figcaption>${sizes[i]}</figcaption></figure>`).join(''); fs.writeFileSync(process.argv[3], `<style>body{margin:20px;background:#1c1c1c;color:#ccc;font:13px Segoe UI;display:flex;gap:24px;align-items:end}body>div{background:#eee;padding:12px;color:#222;display:flex;gap:24px;align-items:end}figure{margin:0;text-align:center}</style>${u}<div>${u.replace(/<figure>(?!.*<figure>).*/s, '')}</div>`); }
  app.quit();
});
