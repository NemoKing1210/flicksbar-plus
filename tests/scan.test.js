import test from 'node:test';
import assert from 'node:assert/strict';
import { on } from '../src/core/bus.js';

// Minimal browser surface for the navigation watcher. The scan module only
// touches these globals inside its functions, so importing it first is safe.
globalThis.location = { href: 'https://www.kinopoisk.ru/film/301/' };
globalThis.document = {};
globalThis.history = {
  pushState() {},
  replaceState() {},
};
globalThis.addEventListener = () => {};
globalThis.removeEventListener = () => {};

const {
  scanNow,
  startNavigationWatch,
  stopNavigationWatch,
} = await import('../src/core/scan.js');

test('scanNow announces a scan of the document', () => {
  const seen = [];
  const stop = on('scan', (root) => seen.push(root));
  scanNow();
  stop();
  assert.equal(seen.length, 1);
});

test('a pushState navigation emits navigate once with the new URL', () => {
  startNavigationWatch();

  const seen = [];
  const stop = on('navigate', (href) => seen.push(href));

  globalThis.location.href = 'https://www.kinopoisk.ru/series/464963/';
  globalThis.history.pushState({}, '', '/series/464963/');
  globalThis.history.pushState({}, '', '/series/464963/');

  stop();
  stopNavigationWatch();

  assert.deepEqual(seen, ['https://www.kinopoisk.ru/series/464963/']);
});

test('watching twice does not duplicate navigation events', () => {
  globalThis.location.href = 'https://www.kinopoisk.ru/film/301/';
  startNavigationWatch();
  startNavigationWatch();

  const seen = [];
  const stop = on('navigate', (href) => seen.push(href));

  globalThis.location.href = 'https://www.kinopoisk.ru/film/302/';
  globalThis.history.pushState({}, '', '/film/302/');

  stop();
  stopNavigationWatch();

  assert.deepEqual(seen, ['https://www.kinopoisk.ru/film/302/']);
});
