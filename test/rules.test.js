import test from 'node:test';
import assert from 'node:assert/strict';
import { AGE, DATED, EDITION, HOST, RULES, TERMS, THEN } from '../src/core/rules.js';
import { REASONS, URGENT } from '../src/core/report.js';
test('every rule says what it is about and what is not allowed', () => {
  assert(RULES.length >= 10 && HOST.length && THEN.length && AGE >= 13 && /^\d{4}-\d\d-\d\d$/.test(EDITION) && DATED);
  for (const [t, d, no] of RULES) assert(t && d && no.length >= 2 && no.every((x) => typeof x === 'string' && x), t);
  for (const [t, ps] of TERMS) assert(t && ps.length && ps.every((x) => typeof x === 'string' && x), t);
  assert.equal(new Set(RULES.map((r) => r[0])).size, RULES.length); assert.equal(new Set(TERMS.map((r) => r[0])).size, TERMS.length);
});
test('the urgent reasons are the ones where a person may be in danger', () => assert.deepEqual(URGENT.map((i) => REASONS[i]), ['Harm to a child', 'Threats, violence or terror', 'Someone could harm themselves', 'Blackmail']));
