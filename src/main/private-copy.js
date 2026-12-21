import { rid, sha } from '../core/crypto.js';
import { secretClipboard } from '../core/protection.js';

const mark = 'electron application/osclipboard;format="application/x-yapyard-clipboard"';
const exclude = 'electron application/osclipboard;format="ExcludeClipboardContentFromMonitorProcessing"';
const digest = text => sha(text.replace(/\r\n/g, '\n')).toString('hex');

// Only inspect text if the clipboard still carries our private marker.
// Clipboard managers may strip metadata or keep independent copies.
export function privateCopy(clipboard, Item) {
  return secretClipboard({
    async writeSensitive(text) {
      if (text.length > 16384) throw Error('Copy too large');
      const marker = rid(16);
      await clipboard.write([new Item({
        'text/plain': text, [mark]: new Blob([marker]),
        ...(process.platform === 'win32' && { [exclude]: new Blob(['1']) })
      })]);
      return { marker, digest: digest(text) };
    },
    async clearIfOwned(token) {
      if (!await clipboard.has(mark)) return 'changed';
      const [item] = await clipboard.read();
      if (!item || !item.types.includes(mark) || await (await item.getType(mark)).text() !== token.marker)
        return 'changed';
      if (digest(await clipboard.readText()) !== token.digest) return 'changed';
      clipboard.clear();
      return 'cleared';
    }
  });
}

// Window tests must not overwrite the owner's system clipboard.
export function testClipboard() {
  let items = [];
  return {
    write: async value => { items = value; },
    read: async () => items,
    readText: async () => (await items[0].getType('text/plain')).text(),
    has: async type => !!items[0]?.types.includes(type),
    clear: () => { items = []; }
  };
}
