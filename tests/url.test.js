import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_TARGET,
  buildTargetUrl,
  isTitlePath,
  normalizeTarget,
  targetHostLabel,
  titlePageOf,
} from '../src/features/link/url.js';

test('normalizeTarget adds https and strips path, query and hash', () => {
  assert.equal(normalizeTarget('kinokino.win'), 'https://kinokino.win');
  assert.equal(normalizeTarget('  https://kinokino.win/  '), 'https://kinokino.win');
  assert.equal(
    normalizeTarget('https://kinokino.win/film/301/?utm_source=x#top'),
    'https://kinokino.win',
  );
});

test('normalizeTarget keeps an explicit port and lower-cases the host', () => {
  assert.equal(normalizeTarget('HTTP://KinoKino.WIN:8080'), 'http://kinokino.win:8080');
});

test('normalizeTarget uses http for a bare localhost and https elsewhere', () => {
  assert.equal(normalizeTarget('localhost:5179'), 'http://localhost:5179');
  assert.equal(normalizeTarget('127.0.0.1:8080'), 'http://127.0.0.1:8080');
});

test('normalizeTarget falls back for empty, invalid and non-http values', () => {
  assert.equal(normalizeTarget(''), DEFAULT_TARGET);
  assert.equal(normalizeTarget(null), DEFAULT_TARGET);
  assert.equal(normalizeTarget('   '), DEFAULT_TARGET);
  assert.equal(normalizeTarget('javascript:alert(1)'), DEFAULT_TARGET);
  assert.equal(normalizeTarget('ftp://kinokino.win'), DEFAULT_TARGET);
  assert.equal(normalizeTarget('https://'), DEFAULT_TARGET);
  assert.equal(normalizeTarget('https://user:pass@kinokino.win'), DEFAULT_TARGET);
  assert.equal(normalizeTarget('bad value'), DEFAULT_TARGET);
});

test('normalizeTarget accepts a custom fallback', () => {
  assert.equal(normalizeTarget('', 'https://fallback.test/'), 'https://fallback.test');
});

test('targetHostLabel shows host with port and without www', () => {
  assert.equal(targetHostLabel('https://kinokino.win'), 'kinokino.win');
  assert.equal(targetHostLabel('https://www.kinokino.win'), 'kinokino.win');
  assert.equal(targetHostLabel('http://localhost:5179'), 'localhost:5179');
  assert.equal(targetHostLabel('not a url'), DEFAULT_TARGET.replace('https://', ''));
});

test('isTitlePath accepts film and series root pages with or without a trailing slash', () => {
  assert.deepEqual(isTitlePath('/film/301/'), { kind: 'film', id: '301' });
  assert.deepEqual(isTitlePath('/film/301'), { kind: 'film', id: '301' });
  assert.deepEqual(isTitlePath('/series/464963/'), { kind: 'series', id: '464963' });
  assert.deepEqual(isTitlePath('/series/464963'), { kind: 'series', id: '464963' });
});

test('isTitlePath rejects subpages, other sections and missing ids', () => {
  assert.equal(isTitlePath('/film/301/trailers/'), null);
  assert.equal(isTitlePath('/series/464963/cast/'), null);
  assert.equal(isTitlePath('/name/123456/'), null);
  assert.equal(isTitlePath('/lists/movies/'), null);
  assert.equal(isTitlePath('/film/'), null);
  assert.equal(isTitlePath('/film/abc/'), null);
  assert.equal(isTitlePath('/'), null);
  assert.equal(isTitlePath(''), null);
});

test('titlePageOf parses an absolute Kinopoisk URL', () => {
  assert.deepEqual(titlePageOf('https://www.kinopoisk.ru/series/464963/?foo=1'), {
    kind: 'series',
    id: '464963',
  });
  assert.equal(titlePageOf('https://www.kinopoisk.ru/name/123456/'), null);
  assert.equal(titlePageOf('not a url'), null);
});

test('buildTargetUrl replaces the origin and keeps path, query and hash', () => {
  assert.equal(
    buildTargetUrl('https://www.kinopoisk.ru/film/301/?utm_source=x#trailer', 'https://kinokino.win'),
    'https://kinokino.win/film/301/?utm_source=x#trailer',
  );
  assert.equal(
    buildTargetUrl('https://www.kinopoisk.ru/series/464963/', 'https://kinokino.win'),
    'https://kinokino.win/series/464963/',
  );
  assert.equal(
    buildTargetUrl('https://www.kinopoisk.ru/film/301', 'https://kinokino.win/'),
    'https://kinokino.win/film/301',
  );
  assert.equal(
    buildTargetUrl('https://kinopoisk.ru/film/301/', 'http://localhost:5179'),
    'http://localhost:5179/film/301/',
  );
});

test('buildTargetUrl returns null for an invalid source URL', () => {
  assert.equal(buildTargetUrl('not a url', DEFAULT_TARGET), null);
  assert.equal(buildTargetUrl('javascript:alert(1)', DEFAULT_TARGET), null);
});

test('buildTargetUrl normalizes a raw target and falls back to the default', () => {
  assert.equal(
    buildTargetUrl('https://www.kinopoisk.ru/film/301/', 'kinokino.win/'),
    'https://kinokino.win/film/301/',
  );
  assert.equal(
    buildTargetUrl('https://www.kinopoisk.ru/film/301/', 'ftp://bad'),
    `${DEFAULT_TARGET}/film/301/`,
  );
});
