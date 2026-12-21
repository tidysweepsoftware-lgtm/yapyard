const { contextBridge, ipcRenderer, webUtils } = require('electron');
const on = (ch) => (fn) => ipcRenderer.on(ch, (_e, ...a) => fn(...a));
const stage = async (o) => { const r = await ipcRenderer.invoke('stage', o); if (r.error) throw new Error(r.error); return r.ok; };
contextBridge.exposeInMainWorld('host', {
  linux: process.platform === 'linux',
  call: async (name, ...args) => { const r = await ipcRenderer.invoke('call', name, args); if (r.error) throw new Error(r.error); return r.ok; },
  /** Null when the file has no place on the disk, like a pasted picture. */
  stage: async (file, photo = 'check') => { const p = webUtils.getPathForFile(file); return p ? stage({ file: p, photo }) : null; },
  stageBytes: (bytes, name, photo = 'check') => stage({ bytes, photo, name: String(name) }),
  ready: () => ipcRenderer.invoke('ready'),
  sign: (bytes) => ipcRenderer.invoke('sign', bytes),
  net: (m) => ipcRenderer.send('net', m),
  onNet: on('net'), onChanged: on('changed'), onLink: on('link'), onKey: on('key'), onProtect: on('protect'), onAudio: on('audio'), onHangup: on('hangup'), onFront: on('front'), onGoto: on('goto'), onChime: on('chime'),
});
