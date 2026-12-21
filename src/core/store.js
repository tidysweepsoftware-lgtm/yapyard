// Everything this PC remembers, in one SQLite file. With a key (at-rest.js) what is in it is locked: the key
// comes from the system's key store, so a copy of the file alone shows no messages, names or settings.
import { DatabaseSync } from 'node:sqlite';
import { atRest, plain } from './at-rest.js';

/** Tells that a database is locked and this app has no key for it, or the wrong one. Nothing may then start anew over it. */
export class LockedStore extends Error {}
const CHECK = 'rest:check', PAGE = 2000;

export class Store {
  /** `key`: 32 bytes when the database is locked, or is to be locked by `lock()`. */
  constructor(file, { key, bytes } = {}) {
    const db = this.db = new DatabaseSync(bytes ? ':memory:' : file);
    // A copy in memory. A database file in WAL form says so in its header, which a copy in memory cannot be.
    if (bytes) { const b = Uint8Array.from(bytes); if (b[18] === 2) b[18] = b[19] = 1; db.deserialize(b); }
    db.exec(`PRAGMA journal_mode=WAL; PRAGMA synchronous=NORMAL; PRAGMA secure_delete=ON;
      CREATE TABLE IF NOT EXISTS kv(k TEXT PRIMARY KEY, v TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS servers(id TEXT PRIMARY KEY, v TEXT NOT NULL);
      CREATE TABLE IF NOT EXISTS events(rx INTEGER PRIMARY KEY AUTOINCREMENT, srv TEXT NOT NULL, id TEXT NOT NULL, feed TEXT NOT NULL,
        seq INTEGER NOT NULL, lam INTEGER NOT NULL, rts INTEGER NOT NULL, p TEXT NOT NULL, s TEXT NOT NULL, UNIQUE(srv,id), UNIQUE(srv,feed,seq));
      CREATE INDEX IF NOT EXISTS ev_order ON events(srv,lam,id);`);
    if (!db.prepare('PRAGMA table_info(events)').all().some((c) => c.name === 'x')) db.exec('ALTER TABLE events ADD COLUMN x TEXT');
    db.exec(`CREATE TABLE IF NOT EXISTS files(id TEXT PRIMARY KEY, size INTEGER NOT NULL, path TEXT NOT NULL, kept INTEGER NOT NULL, type TEXT NOT NULL, list BLOB NOT NULL, saved TEXT);
      CREATE TABLE IF NOT EXISTS gets(id TEXT PRIMARY KEY, v TEXT NOT NULL);`);
    const q = (s) => db.prepare(s);
    this.q = {
      get: q('SELECT v FROM kv WHERE k=?'), set: q('INSERT INTO kv(k,v) VALUES(?,?) ON CONFLICT(k) DO UPDATE SET v=excluded.v'),
      servers: q('SELECT v FROM servers ORDER BY rowid'), putServer: q('INSERT INTO servers(id,v) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET v=excluded.v'),
      add: q('INSERT INTO events(srv,id,feed,seq,lam,rts,p,s,x) VALUES(?,?,?,?,?,?,?,?,?)'),
      all: q('SELECT rx,id,rts,p,x FROM events WHERE srv=? ORDER BY lam,id'),
      after: q('SELECT lam,id,p,s,x FROM events WHERE srv=? AND feed=? AND seq>? ORDER BY seq LIMIT ?'),
      file: q('SELECT * FROM files WHERE id=?'), files: q('SELECT id,size,path,kept FROM files'), dropFile: q('DELETE FROM files WHERE id=?'),
      putFile: q('INSERT OR REPLACE INTO files(id,size,path,kept,type,list,saved) VALUES(?,?,?,?,?,?,?)'),
      gets: q('SELECT v FROM gets ORDER BY rowid'), putGet: q('INSERT INTO gets(id,v) VALUES(?,?) ON CONFLICT(id) DO UPDATE SET v=excluded.v'), dropGet: q('DELETE FROM gets WHERE id=?'),
      text: q('UPDATE events SET x=? WHERE srv=? AND id=? AND x IS NOT ?'),
    };
    // A locked database opens only with its own key. Without one it is not read, and never written over.
    const check = this.q.get.get(CHECK)?.v;
    if (check != null && !key) throw new LockedStore('This database is locked and the key for it is missing.');
    this.c = plain; this.key = null;
    if (check != null) { try { if (atRest(key).untext(check) !== 'yapyard') throw 0; } catch { throw new LockedStore('This is not the key of this database.'); } this.c = atRest(key); this.key = Buffer.from(key); }
    else if (key) this.wanted = Buffer.from(key);
  }
  /** The whole database as bytes, as it is. */
  serialize() { return this.db.serialize ? this.db.serialize() : this.db.bytes(); }
  /** The whole database unlocked, as bytes: for a backup or another device, which locks it again with a key of its own. Nothing unlocked is written to the disk. */
  plainCopy() { const m = new Store(':memory:', { bytes: this.serialize(), key: this.key }); try { m.lock(null, { rebuild: true }); return m.serialize(); } finally { m.close(); } }
  /** True when what is in the database is locked. */
  get locked() { return this.c !== plain; }
  get(k, def) { const r = this.q.get.get(k); return r ? JSON.parse(this.c.untext(r.v)) : def; }
  set(k, v) { this.q.set.run(k, this.c.text(JSON.stringify(v))); }
  /** All plain settings, for a copy. */
  pairs(skip = () => false) { return this.db.prepare('SELECT k,v FROM kv').all().filter((r) => r.k !== CHECK && !skip(r.k)).map((r) => [r.k, JSON.parse(this.c.untext(r.v))]); }
  servers() { return this.q.servers.all().map((r) => JSON.parse(this.c.untext(r.v))); }
  putServer(s) { this.q.putServer.run(s.id, this.c.text(JSON.stringify(s))); }
  addEvent(srv, e) { this.#seen.get(srv)?.m.set(e.id, { p: e.p, x: e.x ?? null }); return Number(this.q.add.run(srv, e.id, this.c.name(e.feed), e.seq, e.lam, e.rts, this.c.text(e.p), e.s, this.c.text(e.x ?? null)).lastInsertRowid); }
  // While events arrive, a server's history is read again and again. Unlocked rows are kept for a few seconds then, not each one unlocked every time.
  #seen = new Map();
  events(srv) {
    const l = this.q.all.all(srv); if (!this.locked) return l;
    let c = this.#seen.get(srv); if (!c) this.#seen.set(srv, c = { m: new Map(), t: null }); clearTimeout(c.t); c.t = setTimeout(() => this.#seen.delete(srv), 15_000); c.t.unref?.();
    return l.map((r) => { let v = c.m.get(r.id); if (!v) c.m.set(r.id, v = { p: this.c.untext(r.p), x: this.c.untext(r.x) }); return { ...r, p: v.p, x: v.x }; });
  }
  setText(srv, id, x) { const v = this.#seen.get(srv)?.m.get(id); if (v) v.x = x ?? null; this.q.text.run(this.c.text(x), srv, id, this.c.text(x)); }
  after(srv, feed, seq, limit) { return this.q.after.all(srv, this.c.name(feed), seq, limit).map((r) => ({ ...r, p: this.c.untext(r.p), x: this.c.untext(r.x) })); }
  #file(r) { return r && { ...r, path: this.c.untext(r.path), ...('type' in r ? { type: this.c.untext(r.type), list: this.c.unblob(r.list), saved: this.c.untext(r.saved) } : {}) }; }
  file(id) { return this.#file(this.q.file.get(id)) ?? null; }
  files() { return this.q.files.all().map((r) => this.#file(r)); }
  putFile(f) { this.q.putFile.run(f.id, f.size, this.c.text(f.path), f.kept ? 1 : 0, this.c.text(f.type), this.c.blob(f.list), this.c.text(f.saved ?? null)); }
  dropFile(id) { this.q.dropFile.run(id); }
  gets() { return this.q.gets.all().map((r) => JSON.parse(this.c.untext(r.v))); }
  putGet(g) { this.q.putGet.run(g.id, this.c.text(JSON.stringify(g))); }
  dropGet(id) { this.q.dropGet.run(id); }
  dropServer(id) {
    this.#seen.delete(id);
    this.tx(() => {
      this.db.prepare('DELETE FROM events WHERE srv=?').run(id);
      this.db.prepare('DELETE FROM servers WHERE id=?').run(id);
      this.db.prepare('DELETE FROM kv WHERE k IN (?,?,?)').run(`read:${id}`, `known:${id}`, `readv:${id}`);
    });
  }
  tx(fn) { this.db.exec('BEGIN'); try { const r = fn(); this.db.exec('COMMIT'); return r; } catch (e) { this.db.exec('ROLLBACK'); throw e; } }
  /** How large the messages are on disk, and giving back the space of what was deleted. */
  bytes() { const n = (p) => Object.values(this.db.prepare('PRAGMA ' + p).get())[0]; return n('page_count') * n('page_size'); }
  shrink() { this.db.exec('PRAGMA wal_checkpoint(TRUNCATE)'); const n = (p) => Object.values(this.db.prepare('PRAGMA ' + p).get())[0]; if (n('freelist_count') * n('page_size') > 2 ** 20) { this.db.exec('VACUUM'); this.db.exec('PRAGMA wal_checkpoint(TRUNCATE)'); } }
  close() { for (const c of this.#seen.values()) clearTimeout(c.t); this.#seen.clear(); this.db.close(); }

  /**
   * Locks everything in the database with `key` (or the key given when it opened), or unlocks it with null. All in one
   * step: when it stops halfway (no space, the app ends), the database stays as it was. Old text is overwritten, and the
   * file is rebuilt when there is room, so the unlocked words do not linger on the disk.
   */
  lock(key = this.wanted, { rebuild = true } = {}) {
    const from = this.c, to = key ? atRest(key) : plain; if (from === plain && to === plain) return;
    const rows = (sql, at, go) => { for (let last = -Infinity; ;) { const l = this.db.prepare(sql).all(last, PAGE); if (!l.length) break; for (const r of l) go(r); last = l[l.length - 1][at]; } };
    this.tx(() => {
      const kv = this.db.prepare('UPDATE kv SET v=? WHERE k=?'); rows('SELECT k,v FROM kv WHERE k>? ORDER BY k LIMIT ?', 'k', (r) => { if (r.k !== CHECK) kv.run(to.text(from.untext(r.v)), r.k); });
      const sv = this.db.prepare('UPDATE servers SET v=? WHERE rowid=?'); rows('SELECT rowid AS n,v FROM servers WHERE rowid>? ORDER BY rowid LIMIT ?', 'n', (r) => sv.run(to.text(from.untext(r.v)), r.n));
      const ev = this.db.prepare('UPDATE events SET feed=?,p=?,x=? WHERE rx=?');
      rows('SELECT rx,p,x FROM events WHERE rx>? ORDER BY rx LIMIT ?', 'rx', (r) => { const p = from.untext(r.p), o = JSON.parse(p); ev.run(to.name(`${o.by}/${o.dev}`), to.text(p), to.text(from.untext(r.x)), r.rx); });
      const fl = this.db.prepare('UPDATE files SET path=?,type=?,list=?,saved=? WHERE id=?');
      rows('SELECT id,path,type,list,saved FROM files WHERE id>? ORDER BY id LIMIT ?', 'id', (r) => fl.run(to.text(from.untext(r.path)), to.text(from.untext(r.type)), to.blob(from.unblob(r.list)), to.text(from.untext(r.saved)), r.id));
      const gt = this.db.prepare('UPDATE gets SET v=? WHERE id=?'); rows('SELECT id,v FROM gets WHERE id>? ORDER BY id LIMIT ?', 'id', (r) => gt.run(to.text(from.untext(r.v)), r.id));
      if (to === plain) this.db.prepare('DELETE FROM kv WHERE k=?').run(CHECK); else this.q.set.run(CHECK, to.text('yapyard'));
    });
    this.c = to; this.key = key ? Buffer.from(key) : null; this.wanted = null; this.#seen.clear();
    try { this.db.exec('PRAGMA wal_checkpoint(TRUNCATE)'); if (rebuild) { this.db.exec('VACUUM'); this.db.exec('PRAGMA wal_checkpoint(TRUNCATE)'); } } catch (e) { console.warn('database rebuild after locking', e.message); }
  }
}
