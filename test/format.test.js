// Text styles and color codes in messages.
import { test } from 'node:test'; import assert from 'node:assert/strict'; import { ansi, parse, words } from '../src/core/format.js';
const E = '\x1b', F = '```';
test('color codes become colored parts', () => {
  assert.deepEqual(ansi(`${E}[1;31mred${E}[0m plain ${E}[4;32mgreen${E}[44mblue behind`), [{ b: true, c: 1, x: 'red' }, { x: ' plain ' }, { u: true, c: 2, x: 'green' }, { u: true, c: 2, bg: 4, x: 'blue behind' }]);
  const p = parse(`Login\n${F}ansi\n${E}[1;31m10.0.0.1:99\n${F}\nafter`); assert.equal(p.length, 3); assert.equal(p[0], 'Login'); assert.equal(p[1].lang, 'ansi'); assert.deepEqual(p[1].kids, [{ b: true, c: 1, x: '10.0.0.1:99' }]); assert.equal(p[2], 'after');
  assert.deepEqual(ansi('\\e[33mtyped by hand'), [{ c: 3, x: 'typed by hand' }]); assert.deepEqual(parse(`${F}\n${E}[31mx${F}`)[0].kids, [{ x: `${E}[31mx` }]); // only in ansi blocks
});
test('text styles', () => {
  const b = (t, ...kids) => ({ t, kids });
  assert.deepEqual(parse('a **b** *c* _d_ __e__ ~~f~~ ||g||'), ['a ', b('b', 'b'), ' ', b('i', 'c'), ' ', b('i', 'd'), ' ', b('u', 'e'), ' ', b('s', 'f'), ' ', b('spoiler', 'g')]);
  assert.deepEqual(parse('**bold *both***'), [b('b', 'bold ', b('i', 'both'))]); assert.deepEqual(parse('`**not bold**`'), [{ t: 'code', x: '**not bold**' }]); assert.deepEqual(parse('\\*stars\\*'), ['*', 'stars', '*']);
  assert.deepEqual(parse('# Big\nline\n> one\n> two\nend'), [b('h1', 'Big'), 'line', b('q', 'one\ntwo'), 'end']); assert.deepEqual(parse('see https://a.b/x_y_z_1, ok'), ['see ', { t: 'a', x: 'https://a.b/x_y_z_1' }, ', ok']);
});
test('ordinary text stays as it is', () => {
  for (const x of ['5 * 3 * 2', 'snake_case_name and __init', 'C:\\Games\\new', '2**3', '#general', '>no', 'a | b || c', '``` open', '~5~', 'x\n\ny', '-----']) assert.equal(parse(x).join(''), x, x);
  assert.equal(words(`**Hi** ||secret|| ${F}ansi\n${E}[31mred${F}`), 'Hi (spoiler) red');
});
test('strange text cannot slow the app down', () => {
  for (const x of ['*', '_', '**', '||', '~~', '`', '```', '> ', '# ', '*a', '_a ', '||a|', '**a*', '__a_', '[1;', E + '[', 'http://', '\\']) { const t = performance.now(); parse(x.repeat(4000 / x.length | 0)); const ms = performance.now() - t; assert.ok(ms < 150, `${JSON.stringify(x)} took ${ms} ms`); }
});
