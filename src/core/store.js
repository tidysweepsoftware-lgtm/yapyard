// Everything this PC remembers, in one SQLite file.
import { DatabaseSync } from 'node:sqlite';

export class Store {
  constructor(file) {
    const db = this.db = new DatabaseSync(file);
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
  }
  get(k, def) { const r = this.q.get.get(k); return r ? JSON.parse(r.v) : def; }
  set(k, v) { this.q.set.run(k, JSON.stringify(v)); }
  servers() { return this.q.servers.all().map((r) => JSON.parse(r.v)); }
  putServer(s) { this.q.putServer.run(s.id, JSON.stringify(s)); }
  addEvent(srv, e) { return Number(this.q.add.run(srv, e.id, e.feed, e.seq, e.lam, e.rts, e.p, e.s, e.x ?? null).lastInsertRowid); }
  events(srv) { return this.q.all.all(srv); }
  setText(srv, id, x) { this.q.text.run(x, srv, id, x); }
  after(srv, feed, seq, limit) { return this.q.after.all(srv, feed, seq, limit); }
  file(id) { return this.q.file.get(id) ?? null; }
  files() { return this.q.files.all(); }
  putFile(f) { this.q.putFile.run(f.id, f.size, f.path, f.kept ? 1 : 0, f.type, f.list, f.saved ?? null); }
  dropFile(id) { this.q.dropFile.run(id); }
  gets() { return this.q.gets.all().map((r) => JSON.parse(r.v)); }
  putGet(g) { this.q.putGet.run(g.id, JSON.stringify(g)); }
  dropGet(id) { this.q.dropGet.run(id); }
  dropServer(id) {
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
  close() { this.db.close(); }
}
