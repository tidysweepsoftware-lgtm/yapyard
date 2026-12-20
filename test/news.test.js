import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { KINDS, NEWS, newsFor, notesFor } from '../src/core/news.js';
import { newer } from '../src/main/update.js';
const { version } = JSON.parse(fs.readFileSync(new URL('../package.json', import.meta.url)));
test('the newest entry is the version being built', () => assert.equal(NEWS[0].v, version, 'write an entry for this version in src/core/news.js'));
test('every entry is complete, newest first, each version once', () => {
  NEWS.forEach((e, i) => {
    assert(e.t && /^\d{4}-\d\d-\d\d$/.test(e.d) && !Number.isNaN(Date.parse(e.d)), e.v); const l = KINDS.flatMap(([k]) => e[k] ?? []); assert(l.length, e.v + ' says nothing');
    for (const x of l) { const t = x.x ?? x; assert(typeof t === 'string' && t.trim() === t && t, e.v); assert.equal((t.match(/\*\*/g) ?? []).length % 2, 0, t); }
    assert.equal(new Set(l.map((x) => x.x ?? x)).size, l.length, e.v); for (const k of Object.keys(e)) assert(['v', 'd', 't', 'note', 'new', 'better', 'fixed'].includes(k), `${e.v}: ${k}`);
    if (i) { assert(newer(NEWS[i - 1].v, e.v), e.v); assert(NEWS[i - 1].d >= e.d, e.v); }
  });
});
test('the Store version leaves out what it does not have, and no version disappears', () => {
  const s = JSON.stringify(newsFor(true)), w = JSON.stringify(newsFor(false)); assert(/14 new standard sounds/.test(w) && !/14 new standard sounds|uninstaller|Updates from inside/.test(s)); assert.equal(newsFor(true).length, NEWS.length);
});
test('the notes for GitHub come from the same entry', () => { const n = notesFor(version); for (const x of newsFor(false)[0].new) assert(n.includes('- ' + x)); assert.equal(notesFor('9.9.9'), null); });
