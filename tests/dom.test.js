import test from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDom, makeElement } from './stubs/fake-dom.mjs';

installFakeDom();

const { debounce, el, isLive, isOwnNode } = await import('../src/utils/dom.js');

test('el creates an element, applies class/text and marks it as our UI', () => {
  const node = el('a', 'fp-button', 'Watch');
  assert.equal(node.localName, 'a');
  assert.equal(node.className, 'fp-button');
  assert.equal(node.textContent, 'Watch');
  assert.equal(node.getAttribute('data-fp-ui'), '');
});

test('el tolerates an empty class and text', () => {
  const node = el('div');
  assert.equal(node.className, '');
  assert.equal(node.textContent, '');
  assert.equal(node.getAttribute('data-fp-ui'), '');
});

test('debounce calls once with the last arguments and can be cancelled', () => {
  const calls = [];
  const run = debounce((value) => calls.push(value), 10);

  run(1);
  run(2);
  run(3);

  return new Promise((resolve) => {
    setTimeout(() => {
      assert.deepEqual(calls, [3]);
      run(4);
      run.cancel();
      setTimeout(() => {
        assert.deepEqual(calls, [3]);
        resolve();
      }, 20);
    }, 20);
  });
});

test('isOwnNode detects our own UI through ancestors', () => {
  const wrapper = el('div');
  const child = makeElement('span');
  wrapper.append(child);
  assert.equal(isOwnNode(child), true);
  assert.equal(isOwnNode(makeElement('span')), false);
});

test('isLive is false for a missing node and true for fake-DOM nodes', () => {
  assert.equal(isLive(null), false);
  assert.equal(isLive(undefined), false);
  assert.equal(isLive({ isConnected: false }), false);
  assert.equal(isLive({ isConnected: true }), true);
  // The unit-test DOM has no `isConnected`; treat it as live.
  assert.equal(isLive(makeElement('div')), true);
});
