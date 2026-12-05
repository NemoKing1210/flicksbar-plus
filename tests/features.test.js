import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getFeatures,
  registerFeature,
  runFeatureHook,
  runHook,
} from '../src/core/features.js';
import { field } from '../src/core/schema.js';

const silenceErrors = () => {
  const original = console.error;
  console.error = () => {};
  return () => {
    console.error = original;
  };
};

test('registerFeature keeps insertion order regardless of the order property', () => {
  registerFeature({ id: 'late', order: 50, fields: { on: field.bool(true) } });
  registerFeature({ id: 'early', order: 1, fields: { on: field.bool(true) } });
  registerFeature({ id: 'middle', order: 20, fields: { on: field.bool(true) } });

  assert.deepEqual(
    getFeatures().map((feature) => feature.id),
    ['early', 'middle', 'late'],
  );
});

test('registerFeature defaults order to 100', () => {
  registerFeature({ id: 'plain', fields: {} });
  assert.equal(getFeatures().find((feature) => feature.id === 'plain').order, 100);
});

test('registerFeature rejects a missing id, missing fields and duplicates', () => {
  assert.throws(() => registerFeature({ fields: {} }), /id/);
  assert.throws(() => registerFeature({ id: 'no-fields' }), /fields/);
  registerFeature({ id: 'twice', fields: {} });
  assert.throws(() => registerFeature({ id: 'twice', fields: {} }), /duplicate/);
});

test('runHook runs every feature and isolates a throwing hook', () => {
  const restore = silenceErrors();
  const calls = [];
  registerFeature({
    id: 'bad-hook',
    order: 1,
    fields: {},
    scan() {
      throw new Error('boom');
    },
  });
  registerFeature({
    id: 'good-hook',
    order: 2,
    fields: {},
    scan(root) {
      calls.push(root);
    },
  });

  try {
    runHook('scan', 'root');
  } finally {
    restore();
  }

  assert.deepEqual(calls, ['root']);
});

test('runFeatureHook targets one feature and swallows its failure', () => {
  const restore = silenceErrors();
  registerFeature({
    id: 'solo',
    fields: {},
    apply() {
      throw new Error('boom');
    },
  });

  try {
    assert.doesNotThrow(() => runFeatureHook('solo', 'apply', {}, null));
    assert.doesNotThrow(() => runFeatureHook('missing', 'apply'));
    assert.doesNotThrow(() => runFeatureHook('solo', 'missing-hook'));
  } finally {
    restore();
  }
});
