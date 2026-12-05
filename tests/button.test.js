import test from 'node:test';
import assert from 'node:assert/strict';
import { installFakeDom, makeElement } from './stubs/fake-dom.mjs';
import { configureLocale } from '../src/i18n/index.js';

installFakeDom();
configureLocale('en');

const { createLinkGroup, findMount } = await import('../src/features/link/button.js');

const options = (overrides = {}) => ({
  href: 'https://kinokino.win/film/301/',
  host: 'kinokino.win',
  openInNewTab: true,
  showSettings: true,
  onSettings: () => {},
  ...overrides,
});

test('createLinkGroup builds a labelled mirror link', () => {
  const group = createLinkGroup(options());

  assert.match(group.node.className, /fp-link-group/);
  assert.equal(group.link.getAttribute('href'), 'https://kinokino.win/film/301/');
  assert.equal(group.link.getAttribute('target'), '_blank');
  assert.equal(group.link.getAttribute('rel'), 'noopener noreferrer');
  assert.equal(group.text.textContent, 'Watch');
  assert.equal(group.link.getAttribute('title'), 'Ctrl+click opens the link in a new tab.');
});

test('the settings gear can be hidden and calls its handler', () => {
  let opened = 0;
  const group = createLinkGroup(options({ onSettings: () => (opened += 1) }));
  assert.equal(group.gear.hidden, false);
  assert.equal(group.gear.getAttribute('aria-label'), 'Flicksbar Plus settings');

  group.gear.dispatchEvent({ type: 'click', preventDefault() {}, stopPropagation() {} });
  assert.equal(opened, 1);

  group.update(options({ showSettings: false }));
  assert.equal(group.gear.hidden, true);
});

test('the settings gear turns the group into a split button', () => {
  const group = createLinkGroup(options());
  assert.equal(group.node.classList.contains('fp-link-group--split'), true);

  group.update(options({ showSettings: false }));
  assert.equal(group.node.classList.contains('fp-link-group--split'), false);
  assert.equal(group.gear.hidden, true);
});

test('update changes href, label and tab behavior', () => {
  const group = createLinkGroup(options());
  group.update(
    options({
      href: 'https://kinokino.red/series/464963/?x=1',
      host: 'kinokino.red',
      openInNewTab: false,
    }),
  );

  assert.equal(group.link.getAttribute('href'), 'https://kinokino.red/series/464963/?x=1');
  assert.equal(group.link.getAttribute('target'), null);
  assert.equal(group.link.getAttribute('rel'), 'noopener noreferrer');
  assert.equal(group.text.textContent, 'Watch');
});

test('findMount prefers the modern buttons container and mounts inside it', () => {
  const container = makeElement('div');
  container.className = 'styles_buttonsContainer__Kcrch';
  const actions = makeElement('div');
  const probes = [];
  const root = {
    querySelector(selector) {
      probes.push(selector);
      if (selector === '[class*="buttonsContainer"]') return container;
      if (selector === '[data-test-id="ContentActions"]') return actions;
      return null;
    },
  };

  assert.deepEqual(findMount(root, { placement: 'auto' }), {
    mode: 'inline',
    anchor: container,
    inside: true,
  });
  assert.equal(probes[0], '[class*="buttonsContainer"]');
});

test('findMount prefers the action container in selector order', () => {
  const actions = makeElement('div');
  const heading = makeElement('h1');
  const root = {
    querySelector(selector) {
      if (selector === '[data-test-id="ContentActions"]') return actions;
      if (selector === 'h1') return heading;
      return null;
    },
  };

  assert.deepEqual(findMount(root, { placement: 'auto' }), {
    mode: 'inline',
    anchor: actions,
    inside: false,
  });
});

test('findMount falls back to the heading and then the floating corner', () => {
  const heading = makeElement('h1');
  const withHeading = {
    querySelector(selector) {
      return selector === 'h1' ? heading : null;
    },
  };
  const empty = { querySelector: () => null };

  assert.deepEqual(findMount(withHeading, { placement: 'auto' }), {
    mode: 'inline',
    anchor: heading,
    inside: false,
  });
  assert.deepEqual(findMount(empty, { placement: 'auto' }), {
    mode: 'floating',
    anchor: null,
    inside: false,
  });
  assert.equal(findMount(empty, { placement: 'inline' }), null);
  assert.deepEqual(findMount(empty, { placement: 'floating' }), {
    mode: 'floating',
    anchor: null,
    inside: false,
  });
});

test('findMount ignores hidden anchors', () => {
  const hidden = makeElement('div');
  hidden.hidden = true;
  const root = { querySelector: () => hidden };
  assert.deepEqual(findMount(root, { placement: 'auto' }), {
    mode: 'floating',
    anchor: null,
    inside: false,
  });
});
