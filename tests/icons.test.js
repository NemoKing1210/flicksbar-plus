import test from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDom } from './stubs/fake-dom.mjs';

installFakeDom();

const { iconNode } = await import('../src/ui/icons.js');

test('iconNode builds an accessible svg with the requested size', () => {
  const node = iconNode('film', 24);
  assert.equal(node.localName, 'svg');
  assert.equal(node.getAttribute('viewBox'), '0 0 24 24');
  assert.equal(node.getAttribute('width'), '24');
  assert.equal(node.getAttribute('height'), '24');
  assert.equal(node.getAttribute('aria-hidden'), 'true');
  assert.equal(node.children.length, 1);
  assert.equal(node.children[0].localName, 'path');
  assert.ok(node.children[0].getAttribute('d'));
});

test('iconNode returns null for an unknown name', () => {
  assert.equal(iconNode('does-not-exist'), null);
});
