import test from 'node:test';
import assert from 'node:assert/strict';
import { field, defaultsOf, normalizeField, normalizeFields } from '../src/core/schema.js';

test('defaultsOf builds a fresh object from the field map', () => {
  const fields = {
    enabled: field.bool(true),
    mode: field.enum(['auto', 'inline'], 'auto'),
    title: field.string('hello'),
    target: field.origin('https://kinokino.win'),
  };
  assert.deepEqual(defaultsOf(fields), {
    enabled: true,
    mode: 'auto',
    title: 'hello',
    target: 'https://kinokino.win',
  });
});

test('normalizeFields drops unknown keys and repairs invalid values', () => {
  const fields = {
    enabled: field.bool(true),
    mode: field.enum(['auto', 'inline'], 'auto'),
    title: field.string('hello', { maxLength: 5 }),
    target: field.origin('https://kinokino.win'),
  };
  assert.deepEqual(
    normalizeFields(fields, {
      enabled: 'yes',
      mode: 'inline',
      title: '  long title  ',
      target: 'kinokino.red/film/1/',
      unknown: 42,
    }),
    {
      enabled: true,
      mode: 'inline',
      title: 'long ',
      target: 'https://kinokino.red',
    },
  );
});

test('normalizeFields treats missing and non-object input as empty', () => {
  const fields = { enabled: field.bool(false), title: field.string('x') };
  assert.deepEqual(normalizeFields(fields, null), { enabled: false, title: 'x' });
  assert.deepEqual(normalizeFields(fields, []), { enabled: false, title: 'x' });
  assert.deepEqual(normalizeFields(fields, 'nope'), { enabled: false, title: 'x' });
});

test('bool accepts only a real boolean', () => {
  const spec = field.bool(true);
  assert.equal(normalizeField(spec, false), false);
  assert.equal(normalizeField(spec, 0), true);
  assert.equal(normalizeField(spec, null), true);
});

test('enum accepts only one of the listed values', () => {
  const spec = field.enum(['a', 'b'], 'a');
  assert.equal(normalizeField(spec, 'b'), 'b');
  assert.equal(normalizeField(spec, 'c'), 'a');
  assert.equal(normalizeField(spec, 1), 'a');
});

test('string trims, truncates and rejects non-strings', () => {
  const spec = field.string('fallback', { maxLength: 4 });
  assert.equal(normalizeField(spec, '  abcdef  '), 'abcd');
  assert.equal(normalizeField(spec, 42), 'fallback');
});

test('origin normalizes hosts, discards paths and falls back to its default', () => {
  const spec = field.origin('https://kinokino.win');
  assert.equal(normalizeField(spec, 'kinokino.red'), 'https://kinokino.red');
  assert.equal(normalizeField(spec, 'http://localhost:5179/title/1'), 'http://localhost:5179');
  assert.equal(normalizeField(spec, 'ftp://nope'), 'https://kinokino.win');
  assert.equal(normalizeField(spec, ''), 'https://kinokino.win');
});

test('the origin default is itself normalized', () => {
  assert.equal(field.origin('kinokino.win/').default, 'https://kinokino.win');
  assert.equal(field.origin('nonsense').default, 'https://kinokino.win');
});
