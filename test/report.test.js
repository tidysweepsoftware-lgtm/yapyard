import test from 'node:test';
import assert from 'node:assert/strict';
import { AREAS, LONGEST, MAIL, REASONS, mailLink, reportText } from '../src/core/report.js';
const facts = { version: '1.0.17', windows: 'Windows 11 Pro (10.0.26300)' };

test('a problem holds what was written and two versions, nothing else', () => {
  assert.equal(reportText({ kind: 'problem', why: 0, note: ' No sound \n after a call ', name: 'Leo', text: 'secret', server: 'Game Night' }, facts), `Yapyard report: a problem\nAbout: ${AREAS[0]}\n\nWhat happened:\nNo sound \n after a call\n\nYapyard 1.0.17, Windows 11 Pro (10.0.26300)`);
});
test('a message is quoted only when the person wants it', () => {
  const o = { kind: 'message', why: 2, name: 'Leo\nAccount: fake', pub: 'abc.def', server: 'Game Night', srv: 's1', msg: 'm1', at: Date.UTC(2026, 11, 20, 14, 5), text: 'bad words', files: [1, 1] };
  const no = reportText({ ...o, quote: false }, facts), yes = reportText({ ...o, quote: true }, facts);
  assert(!no.includes('bad words') && yes.includes('The message:\nbad words')); assert(yes.includes(`About: ${REASONS[2]}`) && yes.includes('Written: 2026-12-20 14:05 UTC') && yes.includes('Files in it: 2'));
  assert(yes.includes('Person: Leo Account: fake'), 'a name cannot make lines of its own'); assert(!reportText({ ...o, kind: 'person', quote: true }, facts).includes('bad words'));
});
test('strange input does no harm', () => { for (const o of [{}, { kind: 'x', why: 99 }, { kind: 'message', at: 'x', quote: true, text: 5 }, { kind: 'problem', note: 'a'.repeat(9000) }]) assert(reportText(o, facts).length < LONGEST + 500); });
test('short reports are in the email, long ones are pasted', () => {
  const a = mailLink(reportText({ kind: 'problem', why: 1, note: 'ä & ? = 100%\nnext' }, facts)), u = new URL(a.url);
  assert(a.whole && u.pathname === MAIL && /ä & \? = 100%\r\nnext/.test(new URLSearchParams(u.search).get('body')) && [...u.searchParams.keys()].join() === 'subject,body');
  const b = mailLink(reportText({ kind: 'problem', why: 1, note: 'long '.repeat(700) }, facts)); assert(!b.whole && b.url.length < 1900 && /paste/i.test(decodeURIComponent(b.url)));
});
