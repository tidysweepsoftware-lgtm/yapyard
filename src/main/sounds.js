// This person's own soundboard sounds, kept as small files.
import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
const oops = (m) => Object.assign(new Error(m), { shown: true }), clean = (s, n) => [...String(s ?? '').replace(/\p{C}/gu, '').trim()].slice(0, n).join('');
export class Sounds {
  constructor(store, dir) { this.store = store; this.dir = dir; }
  list() { return this.store.get('sounds', []); }
  file(id) { if (!this.list().some((x) => x.id === id)) throw oops('This sound was deleted.'); return path.join(this.dir, id); }
  data(id) { return new Uint8Array(fs.readFileSync(this.file(id))); }
  add({ name, emoji }, bytes) {
    const l = this.list(), b = Buffer.from(bytes ?? []); name = clean(name, 24); if (!name) throw oops('Enter a name for the sound.');
    if (!b.length || b.length > 400_000) throw oops('This sound is too long.'); if (l.length >= 48) throw oops('There is room for 48 sounds. Delete one first.');
    // The name comes from the content, so friends who already have it do not fetch it again.
    const id = crypto.createHash('sha256').update(b).digest('base64url').slice(0, 20); if (l.some((x) => x.id === id)) throw oops('You already have this sound.');
    fs.mkdirSync(this.dir, { recursive: true }); fs.writeFileSync(path.join(this.dir, id), b); this.store.set('sounds', [...l, { id, name, emoji: clean(emoji, 8) || '🔊' }]); return id;
  }
  change(id, { name, emoji }) { name = clean(name, 24); if (!name) throw oops('Enter a name for the sound.'); this.store.set('sounds', this.list().map((x) => x.id === id ? { id, name, emoji: clean(emoji, 8) || x.emoji } : x)); }
  drop(id) { const f = this.file(id); this.store.set('sounds', this.list().filter((x) => x.id !== id)); fs.rmSync(f, { force: true }); }
}
