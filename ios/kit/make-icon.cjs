// npx electron ../ios/kit/make-icon.cjs (from app): the 1024 pixel icon from app/build/icon.svg. iPhones round the corners themselves and allow no see-through parts.
const { app, BrowserWindow } = require('electron'), fs = require('fs'), path = require('path');
app.whenReady().then(async () => {
  const w = new BrowserWindow({ show: false }); await w.loadURL('about:blank');
  const svg = fs.readFileSync(path.join(__dirname, '../../app/build/icon.svg'), 'utf8').replace('width="512" height="512" rx="116"', 'width="512" height="512"');
  const b64 = await w.webContents.executeJavaScript(`(async()=>{const i=new Image();i.src='data:image/svg+xml;base64,${Buffer.from(svg).toString('base64')}';await i.decode();const c=Object.assign(document.createElement('canvas'),{width:1024,height:1024});c.getContext('2d',{alpha:false}).drawImage(i,0,0,1024,1024);return c.toDataURL('image/png').split(',')[1]})()`);
  fs.writeFileSync(path.join(__dirname, '../ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png'), Buffer.from(b64, 'base64')); app.quit();
});
