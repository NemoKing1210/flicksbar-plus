import test from 'node:test';
import assert from 'node:assert/strict';
import { emit, off, on } from '../src/core/bus.js';

test('on subscribes, emit passes arguments and off removes the listener', () => {
  const seen = [];
  const listener = (...args) => seen.push(args);
  const unsubscribe = on('demo', listener);

  emit('demo', 1, 'two');
  off('demo', listener);
  emit('demo', 3);

  assert.deepEqual(seen, [[1, 'two']]);
  unsubscribe();
});

test('the unsubscribe function returned by on removes its own listener', () => {
  let calls = 0;
  const unsubscribe = on('demo', () => {
    calls += 1;
  });
  unsubscribe();
  emit('demo');
  assert.equal(calls, 0);
});

test('a failing listener never blocks the other listeners', () => {
  const original = console.error;
  const errors = [];
  console.error = (...args) => errors.push(args);

  let reached = false;
  on('demo', () => {
    throw new Error('boom');
  });
  on('demo', () => {
    reached = true;
  });

  try {
    emit('demo');
  } finally {
    console.error = original;
  }

  assert.equal(reached, true);
  assert.equal(errors.length, 1);
});

test('emitting an event with no listeners is a no-op', () => {
  assert.doesNotThrow(() => emit('nobody-listens'));
});
