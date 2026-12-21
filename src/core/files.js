// Sending and getting files, straight between people. A message names each file by its fingerprint. Whoever has
// the file can pass it on, every piece is checked when it arrives, and a stopped download goes on where it was.
//   net.data(srv, peerId, r, bytes) sends one answer. It resolves when the connection can take the next one.
import fs from 'node:fs';
import fsp from 'node:fs/promises';
import path from 'node:path';
import { attachmentWarning, photoDecision } from './protection.js';
import { rid, sha } from './crypto.js';
import { MAX_FILE, MAX_FILES, PIECE, cleanPhoto, fileId, fileName, pieces, readCard, readEntries, sniff } from './filekit.js';

const MB = 2 ** 20, COPY = 100 * MB, KEEP = 5 * 2 ** 30, SPARE = 10 * 2 ** 30, WINDOW = 4, ACTIVE = 3, WEEK = 7 * 864e5, QUIET = 120_000;
const oops = (m) => Object.assign(new Error(m), { shown: true });
const isGif = (t) => t === 'image/gif' || t === 'image/webp';

export class Files {
  constructor({ node, dir, saveDir = () => dir, auto = () => 25 * MB, days = () => 0, room = () => KEEP }) {
    Object.assign(this, { node, store: node.store, dir, saveDir, auto, days, room });
    this.staged = new Map(); this.jobs = new Map(); this.asked = new Map(); this.skip = new Set(node.store.get('skip', [])); this.failed = new Map(); this.seen = new Map(); this.closed = false;
    if (dir) fs.mkdirSync(dir, { recursive: true });
  }
  /** Called once the servers are loaded: goes on with stopped downloads and clears leftovers. */
  start() {
    if (!this.dir) return;
    for (const g of this.store.gets()) if (!this.here(g.id)) this.begin(g);
    const known = new Set([...this.store.files().map((f) => path.basename(f.path)), ...[...this.jobs.keys()].map((k) => k + '.part')]);
    for (const f of fs.readdirSync(this.dir)) if (!known.has(f)) fs.rmSync(path.join(this.dir, f), { force: true });
    this.sweep(); this.tidy(); this.timer = setInterval(() => this.tick(), 10_000); this.timer.unref?.();
  }
  async stop() { this.closed = true; clearInterval(this.timer); clearTimeout(this.sweeping); for (const t of this.told?.values() ?? []) clearTimeout(t); for (const j of this.jobs.values()) await j.fh?.close().catch(() => {}); }
  tell(srv) { this.told ??= new Map(); if (!this.told.has(srv)) this.told.set(srv, setTimeout(() => { this.told.delete(srv); if (!this.closed) this.node.onChange(srv); }, 250)); }

  /* ---- what is on this PC ---- */
  here(id) {
    const c = this.seen.get(id); if (c && Date.now() - c.at < 3000) return c.row;
    let row = this.store.file(id); if (row) try { if (fs.statSync(row.path).size !== row.size) row = null; } catch { row = null; }
    if (this.seen.size > 5000) this.seen.clear();
    this.seen.set(id, { at: Date.now(), row }); return row;
  }
  put(id, row) { this.store.putFile({ id, ...row }); this.seen.delete(id); this.failed.delete(id); }
  used() { return this.store.files().reduce((n, f) => n + (f.kept ? f.size : 0), 0); }
  /** Is there room to get a file by itself? All of them together stay under 5 GB. With no limit, some of the disk stays free. */
  fits(size) {
    let due = size; for (const j of this.jobs.values()) if (!j.manual) due += j.size;
    if (this.auto() < MAX_FILE) return this.used() + due < this.room();
    try { const d = this.disk(this.dir); return d.bavail * d.bsize - due > SPARE; } catch { return false; }
  }
  disk(dir) { return fs.statfsSync(dir); }
  entry(srv, m, i, pub = this.node.pub) {
    const s = this.node.srv.get(srv), r = s?.st.byId.get(m);
    return r && !r.del && s.st.canSee(pub, r.ch) ? this.node.body(s, r)?.f[i] ?? null : null;
  }
  need(srv, m, i) { const f = this.entry(srv, m, i); if (!f?.h) throw oops('This file was deleted.'); return f; }
  show(f, i) {
    if (!f) return null; if (f.g) return { i, ...f, fav: this.gifs().some((g) => g.id === f.g) }; if (!f.h) return { i, ...f };
    const row = this.here(f.h), j = this.jobs.get(f.h), t = row ? row.type : f.t;
    const warning = t === 'application/x-yapyard-program' ? 'program-content' : attachmentWarning(f.n);
    return { i, n: f.n, s: f.s, t, ...(warning && { warning }), fav: isGif(t) && this.gifs().some((g) => g.id === f.h), w: f.w, l: f.l, ...(f.u && { u: f.u, c: f.c, o: f.o }), id: f.h, st: row ? 'here' : !j ? 'none' : !j.src.size ? 'wait' : j.on ? 'get' : 'queue', part: j ? (f.s ? j.done / f.s : 1) : 0, rate: j?.on ? j.rate : 0, saved: !!row && !row.kept || !!row?.saved && fs.existsSync(row.saved), err: this.failed.get(f.h) ?? '' };
  }

  /* ---- getting ready to send ---- */
  /** Takes a file from the disk, or bytes that were pasted. Small ones are copied, so the original can be moved later. */
  async stage({ file, bytes, name, photo }) {
    let size, type, data = bytes && Buffer.from(bytes), st;
    if (!data) {
      try { st = await fsp.stat(file); } catch { throw oops('This file could not be opened.'); }
      if (!st.isFile()) throw oops('Folders cannot be sent. Put the folder in a zip file first.');
    }
    size = data ? data.length : st.size; name = fileName(name ?? path.basename(file));
    if (size > MAX_FILE) throw oops('Files can be up to 10 GB.');
    const key = rid(6), tmp = path.join(this.dir, key + '.tmp'); let at = file, list;
    try {
      if (data || size <= COPY) {
        data ??= await fsp.readFile(file); type = sniff(data); if (photo === 'check' && photoDecision(name, type, true) === 'confirm-original') return { needsOriginal: true };
        if (photo !== 'original') data = cleanPhoto(data, type, photo === 'check');
        if (!data) return { needsOriginal: true };
        size = data.length;
        list = Buffer.concat(Array.from({ length: pieces(size) }, (_, n) => sha(data.subarray(n * PIECE, (n + 1) * PIECE))));
        await fsp.writeFile(tmp, data); at = tmp;
      } else {
        [type, list] = await this.measure(file, size);
        if (photo === 'check' && photoDecision(name, type, false) === 'confirm-original') return { needsOriginal: true };
      }
    } catch (e) { await fsp.rm(tmp, { force: true }); throw e.shown ? e : oops(e.code === 'ENOSPC' ? 'There is not enough space on this PC.' : 'This file could not be read. Another program may be using it.'); }
    const id = fileId(size, list), have = this.here(id);
    if (!have) { if (at === tmp) await fsp.rename(tmp, at = path.join(this.dir, id)); this.put(id, { size, path: at, kept: at !== file, type, list }); } else if (at === tmp) await fsp.rm(tmp, { force: true });
    const out = { key, id, name, size, type }; this.staged.set(key, out); return { ...out, stays: !have && at === file };
  }
  async measure(file, size) {
    const fh = await fsp.open(file), list = [], buf = Buffer.alloc(PIECE); let type = '';
    try {
      for (let n = 0; n < pieces(size); n++) { const want = Math.min(PIECE, size - n * PIECE), { bytesRead } = await fh.read(buf, 0, want, n * PIECE); if (bytesRead !== want) throw new Error('changed'); if (!n) type = sniff(buf); list.push(sha(buf.subarray(0, want))); }
    } finally { await fh.close(); }
    return [type, Buffer.concat(list)];
  }
  unstage(key) { if (this.staged.delete(key)) this.sweepSoon(); }
  /** The lines that go into a message, from staged files, saved GIFs and online GIFs. */
  entries(l) {
    if (!Array.isArray(l)) return []; if (l.length > MAX_FILES) throw oops(`A message can have up to ${MAX_FILES} files.`);
    return l.map((f) => {
      if (f.g) return { g: f.g, n: f.n, w: f.w, l: f.l };
      const card = readCard(f); if (card && !f.key) return card;
      const x = f.gif ? this.gifs().find((g) => g.id === f.gif) : this.staged.get(f.key); if (!x || !this.here(x.id)) { if (x?.g) return { g: x.g, n: x.name, w: x.w, l: x.l }; throw oops('A file is no longer there. Take it out and add it again.'); }
      return { n: x.name, s: x.size, h: x.id, t: x.type, w: x.w ?? f.w, l: x.l ?? f.l, ...card };
    });
  }
  sent(l) { for (const f of l ?? []) if (f.key) this.staged.delete(f.key); }

  /* ---- own GIFs ---- */
  gifs() { return this.store.get('gifs', []); }
  addGif({ id, name, size, type, w = 0, l = 0 }) {
    if (!isGif(type)) throw oops('Only GIF and WebP pictures can be added here.');
    const all = this.gifs(); if (!all.some((g) => g.id === id)) this.store.set('gifs', [{ id, name, size, type, w, l }, ...all]);
  }
  addStaged(key, w, l) { const f = this.staged.get(key); if (!f) return; try { this.addGif({ ...f, w, l }); } finally { this.unstage(key); } }
  /** An online GIF: only its address is kept. */
  keepOnline(o) { const f = readEntries([o], 1)[0]; if (!f?.g) throw oops('This GIF cannot be added.'); const all = this.gifs(); if (!all.some((g) => g.id === f.g)) this.store.set('gifs', [{ id: f.g, g: f.g, name: f.n, size: 0, type: 'image/webp', w: f.w, l: f.l }, ...all]); }
  async keepGif(srv, m, i) {
    const on = this.entry(srv, m, i); if (on?.g) return this.keepOnline(on);
    const f = this.need(srv, m, i), row = this.here(f.h); if (!row) throw oops('This GIF has not arrived yet.');
    if (!row.kept) { const to = path.join(this.dir, f.h); await fsp.copyFile(row.path, to); this.put(f.h, { ...row, path: to, kept: true, saved: row.path }); }
    this.addGif({ id: f.h, name: f.n, size: f.s, type: row.type, w: f.w, l: f.l });
  }
  dropGif(id) { this.store.set('gifs', this.gifs().filter((g) => g.id !== id)); this.sweepSoon(); }

  /* ---- asking for a file ---- */
  /** `save` puts it in the person's own folder. Otherwise the app keeps it for showing in the chat. */
  get(srv, m, i, save) {
    const f = this.need(srv, m, i); if (this.skip.delete(f.h)) this.saveSkip(); this.failed.delete(f.h);
    if (!this.here(f.h) && !this.jobs.has(f.h)) this.begin({ id: f.h, size: f.s, srv, m, i, name: f.n, to: save ? this.saveDir() : '', manual: true });
    this.tell(srv);
  }
  cancel(srv, m, i) { const f = this.need(srv, m, i), j = this.jobs.get(f.h); this.skip.add(f.h); this.saveSkip(); if (j) this.drop(j); this.tell(srv); }
  /** Gets files up to the chosen size by itself, so they stay available when the sender is offline. */
  want(s, r) {
    if (!this.dir || !this.auto() || !r.f || r.del || r.by === this.node.pub || !s.st.canSee(this.node.pub, r.ch) || (this.days() && r.ts < this.node.now() - this.days() * 864e5)) return;
    (this.node.body(s, r)?.f ?? []).forEach((f, i) => { if (f?.h && !['program-or-shortcut', 'active-document'].includes(attachmentWarning(f.n)) && f.s <= this.auto() && !this.jobs.has(f.h) && !this.skip.has(f.h) && !this.failed.has(f.h) && !this.here(f.h) && this.fits(f.s)) this.begin({ id: f.h, size: f.s, srv: s.info.id, m: r.id, i, name: f.n, to: '' }); });
  }
  wantNew(s) { if (this.dir && this.auto()) for (const r of s.st.byId.values()) if (r.f && (r.o ? r.at : r.ts) > this.node.now() - WEEK) this.want(s, r); }

  begin(g) {
    const n = pieces(g.size), j = { ...g, list: g.list ? Buffer.from(g.list, 'base64') : null, part: g.part ?? (g.to ? this.free(g.to, g.name) + '.part' : path.join(this.dir, g.id + '.part')), state: new Uint8Array(n), low: 0, left: n, done: 0, rate: 0, src: new Map(), bad: new Set(), on: false, busy: 0, at: Date.now() };
    this.jobs.set(g.id, j); this.save(j); this.ask(j); if (!n || j.list) this.run(j).then(() => this.tell(j.srv), (e) => this.fail(j, e));
  }
  save(j) { if (j.manual) this.store.putGet({ id: j.id, size: j.size, srv: j.srv, m: j.m, i: j.i, name: j.name, to: j.to, manual: true, part: j.part, list: j.list?.toString('base64') }); }
  ask(j, only) { j.at = Date.now(); const s = this.node.srv.get(j.srv); if (s) for (const [id, p] of s.peers) if (p.ok && (!only || only === id) && !j.src.has(id) && !j.bad.has(p.pub)) this.node.send(s, id, { k: 'fh', m: j.m, i: j.i }); }
  peerReady(s, peerId) { for (const j of this.jobs.values()) if (j.srv === s.info.id) this.ask(j, peerId); this.wantNew(s); }
  peerLeave(srv, peerId) { for (const j of this.jobs.values()) if (j.srv === srv && j.src.has(peerId)) this.lose(j, peerId); }
  allLeft() { for (const j of this.jobs.values()) for (const p of [...j.src.keys()]) this.lose(j, p); }
  lose(j, peerId) {
    j.src.delete(peerId);
    for (const [r, a] of this.asked) if (a.j === j && a.peerId === peerId) { this.asked.delete(r); if (a.n >= 0) { j.state[a.n] = 0; j.low = Math.min(j.low, a.n); } else j.listing = false; }
    if (!j.src.size) { j.on = false; j.rate = 0; this.tell(j.srv); }
    this.kick();
  }
  kick() { let n = 0; for (const j of this.jobs.values()) if (j.on) n++; for (const j of this.jobs.values()) { if (!j.on && j.src.size && n < ACTIVE) { j.on = true; n++; } if (j.on) this.run(j).catch((e) => this.fail(j, e)); } }
  tick() {
    const now = Date.now(); if (now - this.tidied > 3600e3) this.tidy();
    for (const a of [...this.asked.values()]) { const p = a.j.src.get(a.peerId); if (p && now - Math.max(a.at, p.at) > QUIET) this.lose(a.j, a.peerId); }
    for (const j of this.jobs.values()) if (!j.src.size && now - j.at > 25_000) this.ask(j);
  }
  async run(j) {
    if (j.busy) return; j.busy = 1;
    try {
      if (!j.fh) {
        await fsp.mkdir(path.dirname(j.part), { recursive: true });
        const old = await fsp.stat(j.part).catch(() => null), d = await fsp.statfs(path.dirname(j.part));
        if (d.bavail * d.bsize < j.size - (old?.size ?? 0) + 50 * MB) throw oops('There is not enough space on this PC.');
        j.fh = await fsp.open(j.part, old ? 'r+' : 'w+'); if (this.jobs.get(j.id) !== j) return void j.fh.close();
      }
      if (!j.left) return await this.finish(j);
      if (j.list && !j.checked) await this.recheck(j);
    } finally { j.busy = 0; }
    if (this.jobs.get(j.id) !== j || this.closed) return;
    if (!j.left) return this.finish(j);
    if (!j.list) { if (!j.listing) { const p = [...j.src.keys()][0]; if (p) { j.listing = true; this.request(j, p, -1); } } return; }
    for (const [peerId, p] of j.src) while (p.out < WINDOW) { while (j.low < j.state.length && j.state[j.low]) j.low++; if (j.low >= j.state.length) return; j.state[j.low] = 1; this.request(j, peerId, j.low); }
  }
  /** Looks at what an earlier, stopped download already brought. */
  async recheck(j) {
    const b = Buffer.alloc(PIECE), { size } = await j.fh.stat();
    for (let n = 0; n < j.state.length && n * PIECE < size; n++) { const want = Math.min(PIECE, j.size - n * PIECE), { bytesRead } = await j.fh.read(b, 0, want, n * PIECE); if (bytesRead === want && sha(b.subarray(0, want)).equals(j.list.subarray(n * 32, n * 32 + 32))) { j.state[n] = 2; j.left--; j.done += want; } }
    j.checked = true;
  }
  request(j, peerId, n) { const r = rid(9), p = j.src.get(peerId), s = this.node.srv.get(j.srv); if (!s) return; p.out++; p.at = Date.now(); this.asked.set(r, { j, peerId, n, at: Date.now() }); this.node.send(s, peerId, { k: 'fq', r, m: j.m, i: j.i, n }); }

  /** An answer arrived. Only pieces this PC asked this person for are looked at. */
  async data(srv, peerId, r, bytes) {
    const a = this.asked.get(r); if (this.closed || !a || a.peerId !== peerId || a.j.srv !== srv) return; this.asked.delete(r);
    const { j, n } = a, p = j.src.get(peerId); if (p) { p.out--; p.at = Date.now(); }
    const b = Buffer.from(bytes.buffer ?? bytes, bytes.byteOffset ?? 0, bytes.byteLength);
    const bad = () => { j.bad.add(this.node.srv.get(srv)?.peers.get(peerId)?.pub); if (n >= 0) { j.state[n] = 0; j.low = Math.min(j.low, n); } else j.listing = false; this.lose(j, peerId); };
    if (n < 0) {
      if (b.length !== pieces(j.size) * 32 || fileId(j.size, b) !== j.id) return bad();
      j.list = Buffer.from(b); j.listing = false; this.save(j); return this.kick();
    }
    if (b.length !== Math.min(PIECE, j.size - n * PIECE) || !sha(b).equals(j.list.subarray(n * 32, n * 32 + 32))) return bad();
    this.run(j).catch((e) => this.fail(j, e));
    try { await j.fh.write(b, 0, b.length, n * PIECE); } catch (e) { return this.fail(j, e); }
    if (this.jobs.get(j.id) !== j) return;
    j.state[n] = 2; j.left--; j.done += b.length;
    const now = Date.now(); j.mark ??= { at: now, done: j.done }; if (now - j.mark.at > 1000) { const v = (j.done - j.mark.done) / (now - j.mark.at) * 1000; j.rate = j.rate ? j.rate * 0.6 + v * 0.4 : v; j.mark = { at: now, done: j.done }; }
    this.tell(srv); if (!j.left) await this.run(j).catch((e) => this.fail(j, e));
  }
  free(dir, name) { const e = path.extname(name), b = name.slice(0, name.length - e.length); const held = new Set([...this.jobs.values()].map((j) => j.part)), used = (p) => fs.existsSync(p) || fs.existsSync(p + '.part') || held.has(p + '.part'); let p = path.join(dir, name); for (let i = 2; used(p); i++) p = path.join(dir, `${b} (${i})${e}`); return p; }
  async finish(j) {
    if (j.ended || this.closed) return; j.ended = true;
    const list = j.list ?? Buffer.alloc(0); if (fileId(j.size, list) !== j.id) throw new Error('wrong file');
    const head = Buffer.alloc(64), { bytesRead } = await j.fh.read(head, 0, 64, 0); await j.fh.sync(); await j.fh.close(); j.fh = null;
    const bytes = head.subarray(0, bytesRead);
    const program = attachmentWarning('', bytes) === 'program-content';
    // An unexpected program stays in the internal cache until explicitly saved.
    const kept = !j.to || (program && !attachmentWarning(j.name));
    const own = j.part.slice(0, -5), to = kept ? path.join(this.dir, j.id) : fs.existsSync(own) ? this.free(j.to, j.name) : own;
    try { await fsp.rename(j.part, to); }
    catch (e) {
      if (e.code !== 'EXDEV' || !kept) throw e;
      await fsp.copyFile(j.part, to); await fsp.rm(j.part);
    }
    if (!kept) await this.mark(to);
    this.put(j.id, { size: j.size, path: to, kept, type: program ? 'application/x-yapyard-program' : sniff(bytes), list });
    this.jobs.delete(j.id); this.store.dropGet(j.id); this.node.onChange(j.srv); this.kick();
  }
  /** Windows then knows the file came from someone else and warns before running programs. */
  async mark(to) { if (process.platform !== 'win32') return; try { await fsp.writeFile(to + ':Zone.Identifier', '[ZoneTransfer]\r\nZoneId=3\r\n'); } catch {} }
  fail(j, e) { if (this.jobs.get(j.id) !== j || this.closed) return; if (!e.shown) console.error('download', e); this.failed.set(j.id, e.shown ? e.message : e.code === 'ENOSPC' ? 'There is not enough space on this PC.' : 'The file could not be saved. Try again.'); this.drop(j, !!e.shown || e.code === 'ENOSPC'); this.tell(j.srv); }
  drop(j, keep) {
    this.jobs.delete(j.id); this.store.dropGet(j.id); for (const [r, a] of this.asked) if (a.j === j) this.asked.delete(r);
    (async () => { await j.fh?.close().catch(() => {}); if (!keep || !j.to) await fsp.rm(j.part, { force: true }).catch(() => {}); })(); this.kick();
  }
  /** Where a file is in the person's own folders. */
  place(srv, m, i) { const row = this.here(this.need(srv, m, i).h); return row && (row.kept ? row.saved : row.path); }
  /** Copies a file the app keeps into the person's own folder. Returns where it is. */
  async saveCopy(srv, m, i) {
    const f = this.need(srv, m, i), row = this.here(f.h); if (!row) throw oops('This file has not arrived yet.');
    if (!row.kept) return row.path; if (row.saved && fs.existsSync(row.saved)) return row.saved;
    const dir = this.saveDir(); await fsp.mkdir(dir, { recursive: true }); const to = this.free(dir, f.n);
    try { await fsp.copyFile(row.path, to); } catch { throw oops('The file could not be saved. Check the folder in Settings.'); }
    const s = this.node.srv.get(srv), own = s?.st.byId.get(m)?.by === this.node.pub; if (!own) await this.mark(to);
    this.put(f.h, { ...row, saved: to }); this.node.onChange(srv); return to;
  }

  /* ---- handing files to others ---- */
  receive(s, peerId, peer, m) {
    if (m.k === 'fy') { const j = [...this.jobs.values()].find((x) => x.srv === s.info.id && x.m === m.m && x.i === m.i); if (j && !j.src.has(peerId) && !j.bad.has(peer.pub)) { j.src.set(peerId, { out: 0, at: Date.now() }); this.kick(); this.tell(j.srv); } return; }
    if (m.k === 'fx') { const a = this.asked.get(m.r); if (a?.peerId === peerId && a.j.srv === s.info.id) this.lose(a.j, peerId); return; }
    const f = typeof m.m === 'string' && Number.isInteger(m.i) ? this.entry(s.info.id, m.m, m.i, peer.pub) : null, row = f?.h && this.here(f.h);
    if (m.k === 'fh') return void (row && this.node.send(s, peerId, { k: 'fy', m: m.m, i: m.i }));
    if (m.k !== 'fq' || typeof m.r !== 'string' || m.r.length > 24) return;
    const no = () => this.node.send(s, peerId, { k: 'fx', r: m.r });
    if (!row || !Number.isInteger(m.n) || m.n < -1 || m.n >= pieces(row.size) || (peer.queue ?? 0) >= 12) return no();
    // Two lines per person: one piece on its way while the next one is read.
    peer.queue = (peer.queue ?? 0) + 1; peer.lines ??= [Promise.resolve(), Promise.resolve()]; const at = peer.turn = ((peer.turn ?? 0) + 1) % 2;
    peer.lines[at] = peer.lines[at].then(async () => {
      if (!s.peers.has(peerId) || !peer.ok || !this.entry(s.info.id, m.m, m.i, peer.pub)) return no();
      if (m.n < 0) return this.node.net.data(s.info.id, peerId, m.r, Buffer.from(row.list));
      const b = Buffer.alloc(Math.min(PIECE, row.size - m.n * PIECE)), fh = await fsp.open(row.path); let got; try { got = (await fh.read(b, 0, b.length, m.n * PIECE)).bytesRead; } finally { await fh.close(); }
      // The original was changed after it was sent. Forget it, so nobody gets something else.
      if (got !== b.length || !sha(b).equals(Buffer.from(row.list.subarray(m.n * 32, m.n * 32 + 32)))) { this.store.dropFile(f.h); this.seen.delete(f.h); this.tell(s.info.id); return no(); }
      return this.node.net.data(s.info.id, peerId, m.r, b);
    }).catch(no).finally(() => { peer.queue--; });
  }

  /* ---- tidying up ---- */
  sweepSoon() { if (!this.dir) return; clearTimeout(this.sweeping); this.sweeping = setTimeout(() => this.sweep(), 500); this.sweeping.unref?.(); }
  /** Removes the app's own copies of files no message uses any more. Files in the person's folders are never touched. */
  sweep() {
    const used = new Map(); for (const s of this.node.srv.values()) for (const r of s.st.byId.values()) if (r.f && !r.del) (this.node.body(s, r)?.f ?? []).forEach((f, i) => { if (f?.h && !used.has(f.h)) used.set(f.h, { srv: s.info.id, m: r.id, i }); });
    const keep = new Set([...used.keys(), ...this.gifs().map((g) => g.id), ...[...this.staged.values()].map((f) => f.id)]);
    for (const j of [...this.jobs.values()]) { const at = used.get(j.id); if (!at) this.drop(j); else if (!this.entry(j.srv, j.m, j.i)) { for (const p of [...j.src.keys()]) this.lose(j, p); Object.assign(j, at); this.save(j); this.ask(j); } }
    for (const f of this.store.files()) if (!keep.has(f.id)) this.forget(f);
  }
  forget(f) { this.store.dropFile(f.id); this.seen.delete(f.id); if (f.kept && path.dirname(f.path) === path.resolve(this.dir)) fs.rmSync(f.path, { force: true }); }
  /** The app's own copies by kind, each with the time of the newest message that uses it. Files in pinned messages and saved GIFs are never removed. */
  usage() {
    const at = new Map(), gifs = new Set(this.gifs().map((g) => g.id)), out = { others: [], mine: [], fixed: [] };
    for (const s of this.node.srv.values()) for (const r of s.st.byId.values()) if (r.f && !r.del) for (const f of this.node.body(s, r)?.f ?? []) if (f?.h) { const x = at.get(f.h) ?? { ts: 0 }; x.ts = Math.max(x.ts, r.ts); if (r.by === this.node.pub) x.mine = true; if (r.pin) x.pin = true; at.set(f.h, x); }
    const ready = new Set([...this.staged.values()].map((f) => f.id));
    for (const f of this.store.files()) if (f.kept) { const x = at.get(f.id); out[gifs.has(f.id) || ready.has(f.id) || x?.pin ? 'fixed' : x?.mine ? 'mine' : 'others'].push({ ...f, ts: x?.ts ?? 0 }); }
    return out;
  }
  /** Frees space: files that came from others go, and with `own` also the copies of sent ones. Only those older than `days`. They do not come back by themselves. */
  clear({ days = 0, own = false } = {}) {
    const u = this.usage(), end = days ? this.node.now() - days * 864e5 : Infinity; let n = 0;
    for (const f of [...u.others, ...own ? u.mine : []]) if (f.ts < end) { this.forget(f); this.skip.add(f.id); n += f.size; }
    if (n) { this.saveSkip(); this.node.onChange(); } return n;
  }
  saveSkip() { this.store.set('skip', [...this.skip].slice(-20_000)); }
  /** Removes old files by itself, when the person asked for that. */
  tidy() { this.tidied = Date.now(); if (this.days()) this.clear({ days: this.days() }); }
  /** Where the window may read a file from, with the type found in the file itself. */
  source(kind, ...a) {
    const id = kind === 'm' ? this.entry(a[0], a[1], Number(a[2]))?.h : kind === 's' ? this.staged.get(a[0])?.id : kind === 'g' ? this.gifs().find((g) => g.id === a[0])?.id : null, row = id && this.here(id);
    return row && row.type ? row : null;
  }
}
