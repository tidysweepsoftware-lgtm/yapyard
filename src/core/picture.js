// Pictures of people and servers. They come from other PCs, so only small, plain WebP files are let through.
export const PIC = { size: 256, max: 24_000 };
/** True for base64 of a still, lossy WebP of at most 512 x 512. A tiny file could otherwise claim to be huge and fill the memory. */
export function isPicture(raw) {
  if (typeof raw !== 'string' || raw.length < 60 || raw.length > PIC.max || !/^[A-Za-z0-9+/]+={0,2}$/.test(raw)) return false;
  const b = Buffer.from(raw.slice(0, 40), 'base64');
  if (b.toString('latin1', 0, 4) !== 'RIFF' || b.toString('latin1', 8, 16) !== 'WEBPVP8 ' || b[23] !== 0x9d || b[24] !== 0x01 || b[25] !== 0x2a) return false;
  const w = b.readUInt16LE(26) & 0x3fff, h = b.readUInt16LE(28) & 0x3fff; return w > 0 && h > 0 && w <= 512 && h <= 512;
}
