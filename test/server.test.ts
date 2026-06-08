import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import { generate } from '../src/server.js';

test('generates the requested word count', () => {
  const out = generate({ unit: 'words', count: 10 });
  assert.equal(out.split(/\s+/).length, 10);
});

test('starts with Lorem ipsum by default', () => {
  const out = generate({ unit: 'sentences', count: 1 });
  assert.match(out, /^Lorem ipsum dolor/);
});

test('respects start_with_lorem=false', () => {
  const out = generate({ unit: 'words', count: 5, start_with_lorem: false, seed: 1 });
  assert.ok(!out.startsWith('Lorem ipsum'));
});

test('paragraphs separated by blank line', () => {
  const out = generate({ unit: 'paragraphs', count: 3 });
  const paras = out.split('\n\n');
  assert.equal(paras.length, 3);
});

test('seed produces deterministic output', () => {
  const a = generate({ unit: 'sentences', count: 3, seed: 42 });
  const b = generate({ unit: 'sentences', count: 3, seed: 42 });
  assert.equal(a, b);
});

test('different seeds differ', () => {
  const a = generate({ unit: 'paragraphs', count: 2, seed: 1 });
  const b = generate({ unit: 'paragraphs', count: 2, seed: 2 });
  assert.notEqual(a, b);
});

test('rejects out-of-range count', () => {
  assert.throws(() => generate({ unit: 'words', count: 0 }));
  assert.throws(() => generate({ unit: 'words', count: 1000 }));
});

test('rejects non-integer count', () => {
  assert.throws(() => generate({ unit: 'words', count: 2.5 }));
  assert.throws(() => generate({ unit: 'words', count: NaN as unknown as number }));
  assert.throws(() => generate({ unit: 'words', count: undefined as unknown as number }));
});

test('every sentence ends with a period', () => {
  const out = generate({ unit: 'sentences', count: 5 });
  for (const s of out.split(/(?<=\.)\s+/)) {
    assert.match(s, /\.$/);
  }
});
