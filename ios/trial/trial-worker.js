// The storage test runs where the core runs: in a module worker.
const t = async (f) => { try { return [true, String(await f() ?? '')]; } catch (e) { return [false, `${e?.name}: ${e?.message}`]; } };
const out = {};
out['worker: storage (OPFS)'] = await t(async () => {
  const d = await (await navigator.storage.getDirectory()).getDirectoryHandle('trial', { create: true }), h = await (await d.getFileHandle('a', { create: true })).createSyncAccessHandle();
  h.truncate(0); h.write(new Uint8Array([1, 2, 3, 4]), { at: 0 }); h.flush(); const b = new Uint8Array(4), n = h.read(b, { at: 0 }), s = h.getSize(); h.close();
  if (n !== 4 || b[3] !== 4 || s !== 4) throw new Error(`read ${n}, size ${s}`); const e = await navigator.storage.estimate(); return `room ${Math.round(e.quota / 1e6)} MB`;
});
out['worker: gzip'] = await t(async () => { const z = await new Response(new Blob(['yap'.repeat(100)]).stream().pipeThrough(new CompressionStream('gzip'))).arrayBuffer(), b = await new Response(new Blob([z]).stream().pipeThrough(new DecompressionStream('gzip'))).text(); if (b.length !== 300) throw new Error('wrong'); });
out['worker: keys (P-256, AES)'] = await t(async () => { const k = await crypto.subtle.generateKey({ name: 'ECDSA', namedCurve: 'P-256' }, true, ['sign', 'verify']); await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, k.privateKey, new Uint8Array(8)); const a = await crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt']); await crypto.subtle.encrypt({ name: 'AES-GCM', iv: new Uint8Array(12) }, a, new Uint8Array(8)); });
out['worker: pictures (OffscreenCanvas)'] = await t(async () => { const c = new OffscreenCanvas(8, 8); c.getContext('2d').fillRect(0, 0, 8, 8); const b = await c.convertToBlob({ type: 'image/jpeg' }); return b.type; });
out['worker: WebSocket'] = await t(async () => typeof WebSocket);
postMessage(out);
